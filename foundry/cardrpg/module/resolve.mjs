/**
 * Resolving an action, in the order the rules give (core-rules 5):
 *
 *   1. Base value      -- the item's line for the verb
 *   2. Card modifier   -- any bonus on the card half
 *   3. Features        -- permanent modifiers
 *   4. Conditions      -- temporary modifiers
 *   5. Fate            -- one draw, applied
 *   6. Target defenses -- armor, then Block, never below 0
 *
 * Steps 1-3 are what the tray folds into a card face; 4-6 need a target, so they happen here.
 *
 * This is also where the bonus-group cap is enforced for real: one action may take at most one
 * bonus from each group, so same-group bonuses compete rather than stacking.
 */

import { opposed, allied } from "./sides.mjs";
import { CARDRPG } from "./config.mjs";
import { postResult } from "./chat-result.mjs";
import {
  isShaft, keepForQuiver, loadWeapons, spendShot, unloaded, usableEquipment, wornQuiver, reloads, inFight,
  equipmentSlots
} from "./equipment.mjs";
import { applyCondition, renewConditions } from "./conditions.mjs";
import { healthFloor, previewHarm } from "./health.mjs";
import { burnRelief, takeBurnRelief, inUseItem } from "./once.mjs";
import { doseRisk, takeDose, toxicity } from "./challenges/toxicity.mjs";
import { applyHarm, resolveWound, roomForInjury } from "./harm.mjs";
import { dyingState } from "./dying.mjs";
import { afflictionKeyFor } from "./afflictions.mjs";
export { DROPPED, injuryCategoriesTaken, openInjuryCategories, resolveInjury, resolveWound, roomForInjury }
  from "./harm.mjs";
import {
  MINOR_GODS, ROSTER, VARIANTS, NATURAL_WEAPONS, NPC_GEAR, ITEMS, FEATURES, TRANSFORMATIONS,
  INJURIES
} from "./content.mjs";
import { expandRoster } from "./monsters.mjs";
/* Ground phase 1: a square can declare cover, the way a token already could. Phase 4: a trap is
 * a saving throw, so what walking into one COSTS is this file's business -- ground says which
 * squares are trapped and how to take one off the map. */
/* And phase 5 [2026-12-04]: a trap whose burst leaves ground behind lays it through the same
 * door a card does -- `layGround` -- and `imposeGround` is what makes the figure standing in
 * the new cloud breathe it now rather than at the start of their next turn. */
import { groundFor, trapsAt, clearZone, layGround, layStepGround, imposeGround } from "./ground.mjs";
import { slateCounts, steeledAgainst } from "./grants.mjs";
/*
 * **The trigger runner, and this is a deliberate import cycle.**  [BUILT 2026-12-02]
 *
 * `triggers.mjs` takes `resolveCondition`, `liftCondition` and `resolveGearEffect` from this file,
 * and this file takes `runTriggers` from it. Said plainly because the alternative was to pretend
 * otherwise: the two halves of a trigger genuinely live on both sides -- a document is lending's
 * business and a condition is the resolver's -- and every binding is read **inside a function
 * body**, long after both modules have finished evaluating, which is the case ES modules handle.
 *
 * The suite is what holds that claim down rather than this comment: both files are on
 * `LOADS_ANYWHERE`, so a cycle that did not resolve would fail the import loop rather than wait to
 * be found in a world. The dependency rule this project writes down is about the **decks** layer
 * not reaching back into the resolver, and that one is untouched.
 */
import { runMoment, runTriggers } from "./triggers.mjs";
import { squaresBetween, isAdjacent, stepBlocked, swapPositions, displacing, freeStep } from "./board.mjs";
import { caughtNow } from "./surprise.mjs";
import { askOwner } from "./tactic-asks.mjs";
import { noteHelp, noteRecast } from "./obediences.mjs";
import { ruleSlate } from "./rule-slates.mjs";
import { extensionFor, extraFor, inHand } from "./extended-group.mjs";
import { isMounted } from "./mount-link.mjs";
import { movedThisTurn, noteMoved } from "./moved.mjs";
import {
  attackTactics, castsInMelee, cannotTarget, sparedByOwnBlast, noteAttacked, conditionSaveTactics,
  liesTwice, bluntedReactions, calledUp, heldInPlace, keepsOff, bindsOwnRemoval, reachesAnyAlly, hasRule, ruleName, cupBearer,
  steadyMind
} from "./tactic-rules.mjs";
/* Re-exported so a probe that holds the resolver holds these too. */
export { movedThisTurn, noteMoved };
import { slateData } from "./setup.mjs";
import { carriedBonus, itemMeets } from "./data/fields.mjs";
import { askForHelp, checkScope, skillToolBonus } from "./checks.mjs";
import {
  drawFate, deckOf, uprightCards, discardCards, cardName, addFateCards, moveRandom, move,
  /* A Read is an order, so it needs the top of a stack and a way to put cards back in one -- and
   * a deck that HAS an order, which is what orderDeck repairs. */
  topOf, reorderTop, orderDeck,
  /* A reaction is a card played, so it costs stamina (core-rules 8). */
  spendStamina,
  available,
  applyFear, removeCard, intruderStack, allStacks, harmCardData, critStacks, trapStacks,
  deadIntent,
  addFateCards as addFate,
  catchBreath, canCatchBreath
} from "./decks.mjs";
import { BY_HAND, SHAKES, drinkDraught, draughtsOn } from "./draughts.mjs";

/* -------------------------------------------- */
/*  What the kit has to be                      */
/* -------------------------------------------- */

/**
 * **The one test of what the kit has to be, which now lives a layer down.**
 *
 * `itemMeets` is declared beside the two schema fields it reads -- `bonusField`'s `requiresTag` and
 * `ItemSlateData.tags` -- because the actor model needs it too and **the resolver imports the actor
 * model**, so the actor model cannot import the resolver. The long note is over the function in
 * data/fields.mjs, with the TypeError that made the case.
 *
 * It is re-exported here because this is where every caller has always got it, and where it is
 * declared is nobody else's business.
 */
export { itemMeets };

/**
 * What a requirement reads as, on a face and in the warning when nothing qualifies.
 *
 * The field is the printed text now, so this is the only place the words live -- which is the point
 * of moving "Ranged." off the card: one sentence, generated from the thing the engine checks.
 */
export function requireText(requires) {
  const bits = [];
  if (requires?.tag) bits.push(requires.tag);
  if (requires?.bothHands) bits.push("both hands");
  if (requires?.offHand) bits.push("no Heavy weapon in hand");
  if (requires?.mounted) bits.push("a mount");
  return bits.join(", ");
}

/**
 * **A Heavy weapon in your hands**, which rules out an off-hand Strike entirely (rules review B11):
 * not only as the off-hand weapon, which `requires.tag: "light"` already refuses, but beside it.
 */
export function heldHeavy(actor) {
  return (actor?.items ?? []).find(i => i.type === "item" && i.system?.equipped
    && i.system.equippedSlot === "hands" && itemMeets(i, { tag: "heavy" })) ?? null;
}

/* -------------------------------------------- */
/*  Bare hands                                  */
/* -------------------------------------------- */

/**
 * **What a Strike uses when nothing is left to use.**  [BUILT 2026-11-22]
 *
 * equipment.md has had the row since the catalogue was written -- *Bare hands, Light, Melee, 1* --
 * and nothing in the engine had ever read it. `resolveAttack` refused a Strike with no item at all,
 * which made two true sentences contradict each other: the rules say an unarmed specialist strikes
 * for 1, and the game said *nothing equipped can strike*.
 *
 * **It is not a document, because you do not own your hands.** An Item would appear in the Items
 * deck, take a slot, carry a weight, be unequippable, and need writing into every world that
 * already exists. What bare hands are is the ABSENCE of a weapon, so they are a profile the
 * resolver falls back to, frozen so nothing can batter or edit them.
 *
 * **Light on purpose**, and that is the whole balance of it: Strong is +1 on a *heavy* Strike, so
 * the fist gets nothing from it.
 *
 * **Strike 0.**  **[RULED 2026-12-11]** Rules review B15: a fist does nothing the fate card does
 * not, so an untrained punch is a draw and nothing else. The `bare` tag is what *Bare-Knuckle* (the
 * Street Fighter's feature) reads to make it 1, through the same `requiresTag` bonus Strong uses --
 * so there is no second path for it, and a sword is never touched by it.
 *
 * It carries no `valueFor`, so `resolveAttack` falls through to the printed line -- which is right,
 * since the thing `valueFor` exists for is a weapon that has been battered down, and a fist is not
 * a thing that breaks.
 */
export const BARE_HANDS = Object.freeze({
  id: "bare-hands",
  name: "Bare hands",
  type: "item",
  system: Object.freeze({
    tags: new Set(["light", "melee", "bare"]),
    verbs: Object.freeze({ strike: Object.freeze({ value: 0, range: 1 }) }),
    availableVerbs: Object.freeze(["strike"]),
    allowedSlots: Object.freeze(["hands"]),
    /* Equipped and in the hands, because that is exactly where they are. The slot matters: a
     * `worn` or `stows` slot would have made the fist a thing that gives nothing from there. */
    equipped: true,
    equippedSlot: "hands",
    group: "",
    drained: false,
    isTwoHanded: false
  })
});

/* -------------------------------------------- */
/*  Bonuses                                     */
/* -------------------------------------------- */

/*
 * One per group, best first -- or two, where an **extended group** the actor holds admits the pair
 * for this use (extended-group.mjs). `source` is the slate a bonus came from, for its tags; it is
 * dropped from what is returned, which is printed and stored.
 */
function capBonusGroups(candidates, { actor = null, use = "" } = {}) {
  const groups = new Map();
  const applied = [];
  const blocked = [];
  const bare = ({ source, ...bonus }) => bonus;
  for (const bonus of candidates.sort((a, b) => b.value - a.value)) {
    if (bonus.group && groups.has(bonus.group)) {
      const held = groups.get(bonus.group);
      const ext = held.length === 1 && actor
        ? extensionFor(actor, bonus.group, use, [held[0].source ?? null, bonus.source ?? null]) : null;
      if (ext) {
        held.push(bonus);
        applied.push({ ...bare(bonus), extended: ext.slate.name });
        continue;
      }
      blocked.push(bare(bonus));
      continue;
    }
    if (bonus.group) groups.set(bonus.group, [bonus]);
    applied.push(bare(bonus));
  }
  return { total: applied.reduce((sum, bonus) => sum + bonus.value, 0), applied, blocked };
}

/**
 * **The second item an action reads, through an extended group.**  **[BUILT 2026-12-27]**
 *
 * An item's own Strike and Defend lines are in the Tool group (core-rules 5), so a Strike swings one
 * weapon and a Defend, Parry or Block reads one item -- unless the actor holds an extended group
 * for that use whose tags admit the pair. Then the best other item in hand adds its own line.
 *
 * **It adds only what it could have done alone**: in use, not Drained, meeting the reaction's own
 * tag (a Block needs a shield), and for a Strike reaching as far as the weapon it joins, not
 * Disarmed and not a weapon that must be loaded -- one Strike spends one shot.
 *
 * **And not one an earlier half of this turn already used.**  **[RULED 2026-12-27]** A weapon
 * serves one Strike a turn (the tray's `#claimed`), and the one that joins a Strike has served it.
 * `spent` is what earlier halves took, the tray's answer; a Followup passes none, because it swings
 * the primary's weapons again -- the pair, the second blade with the first.
 */
export function lineExtra(actor, use, item, { needsTag = "", ranged = false, spent = null } = {}) {
  const verb = use === "strike" ? "strike" : "defend";
  if (!actor || !item || (item.system?.verbs?.[verb]?.value ?? null) === null) return null;
  const reach = i => actor.system?.rangeOnLine?.(i.system.verbs.strike, i, "strike") ?? i.system.verbs.strike?.range ?? 1;
  const all = actor.items?.contents ?? [...(actor.items ?? [])];
  const candidates = all.filter(i => i.type === "item" && inHand(i) && !i.system.drained && !spent?.has?.(i.id)
    && (!needsTag || i.system.tags?.has?.(needsTag))
    && (verb !== "strike" || (!reloads(i) && disarmedOf(actor) !== i.id
      && !(i.system.tags?.has?.("mounted") && !isMounted(actor)) && reach(i) >= reach(item))));
  return extraFor(actor, {
    group: CARDRPG.lineGroup, use, main: item, candidates,
    worth: i => (i.system.valueFor?.(verb) ?? i.system.verbs?.[verb]?.value ?? 0)
      + (verb === "defend" ? rangedGuard(i, ranged) : 0)
  });
}

/**
 * Collect the feature and tool bonuses that apply to this action, then keep **one per group**.
 *
 * Ungrouped bonuses all apply: a group caps stacking between bonuses of the same kind, and a slate
 * with no group isn't making a capped contribution in the first place.
 *
 * **`using` is the staged stack, and it is what makes the stack mean something.**  [WIRED 2026-11-22]
 *
 * This function used to read the whole character: every feature it owned, every turn, whatever the
 * tray was showing. The tray meanwhile drew a stack of the features bearing on the half you had
 * staged and gave each one a cross to take it out -- and the cross did nothing at all, because the
 * set it wrote to never left the tray. **A control that cannot fail is worse than no control**: it
 * tells the player a decision is theirs and then makes it for them, and the chat card afterwards
 * reports a bonus they thought they had declined.
 *
 * So the caller may now name which features are in play. `null` means *every feature this actor
 * owns*, which is what an NPC, a macro and a replayed flag all want: they have no stack, and a
 * creature's bonuses are simply true. A **Set** -- including an empty one -- means *these and no
 * others*, and an empty Set is the honest answer for the second of two Strikes in one turn, which
 * is why it must not be read as *no opinion*.
 *
 * **It filters features alone.** An item's bonus is already gated by being equipped and out of a
 * stowing slot, and the slots that carry bonuses are mostly `worn` -- a ring, a cloak, a pendant --
 * which never enter a stack at all. Filtering items by the stack would have silently switched off
 * every worn bonus in the game.
 *
 * Conditions are never filtered, for the reason the tray gives them no cross: a condition is done
 * to you, it has a duration, and declining it is not a move (core-rules 7).
 *
 * @param {Set<string>|null} [options.using]  The feature ids the staged half is using, or null.
 * @returns {{total: number, applied: object[], blocked: object[]}}
 */
export function collectBonuses(actor, verb, item, { using = null } = {}) {
  const candidates = [];

  /*
   * **A condition can carry a bonus**, and that is where a spell's goes.
   *
   * The Graven line used to be a `bonus` on the spell slate: standing, invisible and unremovable,
   * with nothing on the token to say it was there. Applied as a condition it shows, it has a
   * duration, and it ends however that condition ends.
   *
   * The group is the condition's own key, so two tattoos granting the same verb cap each other the
   * way two rings do -- a bonus group caps bonuses to one action (core-rules 5), and a creature
   * wearing its whole school's ink is exactly the case that needs capping.
   */
  for (const c of actor.system.activeConditions ?? []) {
    const bonus = c.bonus;
    if (!bonus?.value || bonus.verb !== verb) continue;
    /* Through the same predicate a slate's bonus and a card step both use, rather than reading the
     * tags again here: a tag requirement asked two ways is a tag requirement nobody can change. */
    if (bonus.requiresTag && !itemMeets(item, { tag: bonus.requiresTag })) continue;
    candidates.push({
      name: game.i18n.localize(CARDRPG.conditions[c.key]?.label ?? c.key),
      group: c.key,
      value: bonus.value
    });
  }

  for (const slate of actor.items) {
    const bonus = slate.system.bonus;
    if (!bonus?.value || bonus.verb !== verb) continue;
    /* **A feature contributes because it is in the stack, not because it is owned.** Items are
     * exempt: see the note above. */
    if (using && slate.type === "feature" && !using.has(slate.id)) continue;
    // "Only equipped items can be used" (core-rules 4). Features are never out of play, so the
    // test is for items alone -- without it a ring granted its bonus from the bottom of the pack,
    // which six new worn slots would have made a great deal worse.
    if (slate.type === "item" && !usableEquipment(slate)) continue;

    // A Drained slate gives nothing until it recharges.
    if (slate.system.drained) continue;
    // A tag requirement is about the item in hand, not the feature -- the same question a card
    // step asks, so it goes through the same predicate rather than testing the tags again here.
    if (bonus.requiresTag && !itemMeets(item, { tag: bonus.requiresTag })) continue;

    candidates.push({
      name: slate.name,
      value: bonus.value,
      group: slate.system.group || null,
      source: slate
    });
  }
  /*
   * **[RULED 2026-12-25] Loaded Before the Bell**: the Musketeer's first Strike of a fight with a
   * reload weapon is +2, in the training group. `spendShot` records the fight a shot was spent in.
   */
  if (verb === "strike" && reloads(item) && inFight(actor)
    && actor.items.some(s => s.type === "feature" && s.name === "Loaded Before the Bell" && !s.system.drained)
    && actor.getFlag?.("cardrpg", "firstShot") !== game.combat?.id) {
    candidates.push({ name: "Loaded Before the Bell", value: 2, group: "training" });
  }

  return capBonusGroups(candidates, { actor, use: verb });
}

/**
 * Feature bonuses to a skill check: step 3 of skill-rules 2.
 *
 * **The step existed and could never contribute anything.** `resolveCheck` called
 * `collectBonuses(actor, approach, item)`, and that function matches on `bonus.verb` -- whose
 * schema `choices` are the six core verbs. The six verbs and the six approaches are **disjoint
 * vocabularies**, so `bonus.verb === "wits"` is not merely false today, it is unreachable: no
 * document can ever hold it. Step 3 returned 0 for every check ever made, and the chat line that
 * prints `features +N` could never print one.
 *
 * An item's skill line lives in `bonus.approach` (data/items.mjs), which is the field this reads.
 * **Features only**: the items an attempt uses come in through their own term, one per group
 * (selection.mjs, `contribute`), and counting equipped items here would pay a lockpick twice.
 *
 * Bonus groups still cap it, the same way they cap an attack's: one bonus per group, best first.
 */
export function collectSkillBonuses(actor, approach) {
  if (!actor || !approach) return { total: 0, applied: [], blocked: [] };
  const candidates = [];
  for (const slate of actor.items) {
    if (slate.type !== "feature") continue;
    const bonus = slate.system.bonus;
    if (!bonus?.value) continue;
    if (bonus.approach !== approach && bonus.approach !== "any") continue;
    if (slate.system.drained) continue;
    candidates.push({ name: slate.name, value: bonus.value, group: slate.system.group || null, source: slate });
  }
  /* [RULED 2026-12-25] A potion drunk for the scene, through its own group like any bonus. */
  for (const d of draughtsOn(actor)) {
    if (d.value && d.approach === approach) candidates.push({ name: d.name, value: d.value, group: d.group ?? null });
  }

  return capBonusGroups(candidates, { actor, use: approach });
}

/* -------------------------------------------- */
/*  Advantage                                   */
/* -------------------------------------------- */

/**
 * **A step that applies the acting creature's OWN condition, resolved into an ordinary step.**
 * **[BUILT 2026-12-01]**
 *
 * `signature: { condition, intensity, duration }` has been in the NPC schema and authored on eight
 * creatures since the bestiary was built, and **nothing anywhere read it**: `applyVariant` copied
 * it from a base to a variant and that was the end of the chain. So *Envenom* -- *Strike; on a hit
 * it carries whatever you carry* -- resolved to a plain Strike, and the one field in the game named
 * `signature` was this project's signature defect.
 *
 * **The card says what, the creature says how hard**, which is core-rules 9's own split: a card is
 * a shape and the creature supplies the numbers. So the condition, its intensity and its duration
 * all come off the creature, and what the card keeps is the part that is the card's -- `resist`,
 * `dc`, and whether the condition rides on a verb or IS the action.
 *
 * Returns the step unchanged when there is nothing to substitute, so every caller can run it
 * blind.
 */
export function signatureStep(step, actor) {
  if (!step?.signature) return step;
  const sig = actor?.system?.signature;
  if (!sig?.condition) return step;
  return {
    ...step,
    condition: sig.condition,
    ...(sig.intensity === null || sig.intensity === undefined ? {} : { intensity: sig.intensity }),
    duration: sig.duration ?? 1
  };
}

/**
 * **Ground made of your element carries its condition.**  **[RULED 2026-12-13]**
 *
 * The same move `signatureStep` makes: substituted once, before the step resolves, so the zone
 * `layStepGround` builds holds the condition and `imposeGround` hands it on. A caster with no
 * element lays plain ground. Burning, the one valued condition among the five, burns at 1.
 */
export function elementStep(step, actor) {
  if (!step?.ground?.ofElement) return step;
  const element = actor?.system?.element ?? "";
  const condition = CARDRPG.elements[element]?.condition;
  if (!condition) return step;
  return { ...step, ground: { ...step.ground, condition }, intensity: step.intensity ?? 1 };
}

/**
 * **How many of the attacker's side stand next to a target**, the attacker not counted: *Swarm*.
 * [RULED 2026-12-26] By token rather than by actor, because a pack of goblins is several tokens of
 * one actor. A defeated figure does not crowd anybody, and an unplaced fight counts nobody.
 */
export function alliesBeside(actor, target) {
  if (!actor || !target || !globalThis.canvas?.ready) return 0;
  return canvas.tokens.placeables.filter(t => {
    const who = t.actor;
    if (!who || !allied(t, actor) || who.uuid === actor.uuid || who.uuid === target.uuid) return false;
    if ((who.system.health?.value ?? 1) <= 0) return false;
    return isAdjacent(t, target);
  }).length;
}

/**
 * **Who covers this figure with a Shield Wall**: the name of a creature on its side, beside it,
 * that carries the tactic, or null. [RULED 2026-12-26] Never the figure itself.
 */
export function shieldWalled(target) {
  if (!target || !globalThis.canvas?.ready) return null;
  const wall = canvas.tokens.placeables.find(t => {
    const who = t.actor;
    return who && who.uuid !== target.uuid && allied(t, target)
      && (who.system.tactics ?? []).includes("shieldWall") && (who.system.health?.value ?? 1) > 0
      && isAdjacent(t, target);
  });
  return wall?.actor?.name ?? null;
}

/**
 * **Whether this figure has yet to act in the fight**: the first round, later in the order than
 * whoever is acting now. [RULED 2026-12-26] What an Ambusher reads.
 */
export function notYetActed(target) {
  const combat = globalThis.game?.combat;
  if (!combat?.started || combat.round !== 1 || !target) return false;
  const tokenId = target.token?.id ?? target.getActiveTokens?.()[0]?.id ?? null;
  const index = combat.turns.findIndex(c => c.actor?.uuid === target.uuid || (tokenId && c.tokenId === tokenId));
  return index > (combat.turn ?? 0);
}

/** Does this figure carry any opening right now? What *One Opening* reads. [BUILT 2026-12-27] */
export function anyOpening(actor) {
  return (actor?.system?.activeConditions ?? []).some(c => CARDRPG.openings.includes(c.key));
}

/**
 * **What a thief can take off a figure**  **[RULED 2026-12-27]**: *Up the Sleeve*. An item the
 * target carries -- in its hands, on its back or belt, or in its pack -- and not one it wears or
 * one that is its own body (a `natural` weapon). The thief chooses among them.
 */
export function stealable(target) {
  const slots = equipmentSlots(target);
  return (target?.items ?? []).filter(item => item.type === "item"
    && !itemMeets(item, { tag: "natural" })
    && !CARDRPG.slots[slots.get(item.id)]?.worn);
}

/**
 * **Take one of them.** It goes into the thief's pack, unequipped, and leaves the target: a held
 * weapon taken is a weapon the target no longer has. `choose` picks without a dialog, for a probe.
 * @returns {Promise<Item|null>} the item as the thief now holds it, or null.
 */
export async function stealItem(actor, target, { choose = null } = {}) {
  const pool = stealable(target);
  const say = content => ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p>${content}</p></div>` });
  const esc = foundry.utils.escapeHTML;
  if (!pool.length) {
    await say(`<strong>${esc(actor.name)}</strong> finds nothing on ${esc(target.name)} worth taking.`);
    return null;
  }
  let item = choose ? pool.find(choose) ?? null : pool.length === 1 ? pool[0] : null;
  if (!item && !choose) {
    const id = await foundry.applications.api.DialogV2.wait({
      window: { title: "Up the Sleeve" },
      content: `<p>Take one thing ${esc(target.name)} carries.</p>`,
      buttons: pool.map(i => ({ action: i.id, label: i.name })),
      rejectClose: false
    });
    item = pool.find(i => i.id === id) ?? null;
  }
  if (!item) return null;
  const data = item.toObject();
  delete data._id;
  foundry.utils.mergeObject(data, { "system.equipped": false, "system.equippedTo": "" });
  const [taken] = await actor.createEmbeddedDocuments("Item", [data]);
  await item.delete();
  await say(`<strong>${esc(actor.name)}</strong> takes <em>${esc(item.name)}</em> off `
    + `${esc(target.name)}. It is in their pack now.`);
  return taken ?? null;
}

/** Does this actor carry that condition right now? The one test every combo clause runs. */
export function carries(actor, key) {
  if (!key || !actor) return false;
  return (actor.system.activeConditions ?? []).some(c => c.key === key);
}

export function effectMagnitude(step, value, target) {
  return carries(target, step.doubleWhen) ? value * 2 : value;
}

export function meetsTargetRequirement(target, step) {
  return !step.requiresTarget?.length || step.requiresTarget.some(key => carries(target, key));
}

export function targetRequirementText(step) {
  const conditions = step.requiresTarget.map(key => game.i18n.localize(CARDRPG.conditions[key].label));
  return `Only against ${conditions.join(" or ")} targets`;
}

/**
 * Cast a prepared spell.
 *
 * Nothing cast a spell before this. `prepared`, `slotCost` and `effect` have all existed since the
 * data model was written, and the only thing that ever read `effect` was the validator -- so the
 * audit's largest gap, *a spell that costs Health to cast*, was a price on an action that did not
 * happen. The price is the smaller half of this.
 *
 * The effect goes through `resolveAttack` when it has a value to deal, because the slate answers
 * `verbs.cast` like an item would (data/items.mjs). Everything else -- a condition, a heal, a
 * shake -- is the same step shape a card half uses, so the caller resolves it with the same code
 * that resolves a card. One step vocabulary, two kinds of document.
 *
 * @returns {boolean} whether it was cast, so the caller knows not to resolve the effect
 */
/** A preparation spends Focus once per added copy. Removing one never refunds it. */
export async function payToPrepare(actor, slate) {
  const cost=slate.system.cost?.focus ?? 0;
  if (!cost) return true;
  if (actor.system.focus.value<cost) {
    ui.notifications.warn("Preparing "+slate.name+" needs "+cost+" Focus.");
    return false;
  }
  await actor.update({"system.focus.value":actor.system.focus.value-cost});
  return true;
}

/* -------------------------------------------- */
/*  What a spell costs                          */
/* -------------------------------------------- */

/**
 * **How a scaled price works itself out.**  [BUILT 2026-11-21]
 *
 * `cost.scale` has been a field with three values and a dropdown in the spell sheet since the
 * variable prices came out of prose, and **nothing read it**: five spells carry one, and every one
 * of them was charged the bare number beside it. *The Last Drop* asks half of what you have left
 * and took one Health; *Valtor's Own* asks your whole hand and took a single card; *The Shield
 * Line* bills a Health a man and charged one for a line of four.
 *
 * Two rules, and the shape of the table is the finding: **one of them multiplies the amount and
 * the other replaces it.** `perAlly` is *this much, per man covered*, so the number on the card is
 * a rate. `wholeHand` is not a rate at all -- the card's `1` beside it is the schema's minimum and
 * means nothing, because the amount IS whatever you are holding. Writing it as a multiplier would
 * have made *Valtor's Own* strain one card. (A third, `halfCurrent`, replaced the amount the same
 * way for *The Last Drop* until that card took a flat 2 Health on 2026-12-13.)
 *
 * **A scale never creates a price the card did not write.** Zero stays zero whatever the rule says,
 * which is what lets one scale sit beside four currencies and charge only the one the card names.
 *
 * `perAlly` counts off the board, so a fight nobody has placed charges nothing -- the same bargain
 * `alliesOf` makes everywhere else. The price prints in chat either way, so a table playing without
 * tokens can see what it was not charged for.
 */
const COST_SCALES = {
  perAlly: (base, actor, step) => base * alliesCovered(actor, step).length,
  wholeHand: (_base, actor) => deckOf(actor, "actionHand")?.cards?.size ?? 0
};

/** One amount, scaled. An unknown scale charges the bare number rather than nothing. */
export function scaledCost(base, { scale = "", actor = null, step = {} } = {}) {
  const n = Math.max(0, Math.trunc(base ?? 0));
  if (!n) return 0;
  const rule = COST_SCALES[scale];
  return rule ? Math.max(0, Math.trunc(rule(n, actor, step))) : n;
}

/**
 * **Which deck a spell's Taint goes into, read off what kind of spell it is.**
 *
 * core-rules 8 splits Taint in two: **body** taint is poison and disease and rides in the action
 * deck, **mind** taint is dark magic and horrors and rides in the skill deck. A spell's own price
 * lands on exactly that line, and the slate already knows which side it is on -- `kind` is
 * `miracle` or `formula`, derived from the Way that taught it (graph.mjs).
 *
 * So a god's price is paid in the body and a formula's in the head: The Purple's priests taste the
 * rot, and Demonology's borrowed hand costs the caster's mind. No new field, no list of schools in
 * the engine, and the spells that charge it come out right.
 */
export function taintFlavour(slate) {
  return slate?.system?.kind === "miracle" ? "body" : "mind";
}

/** The purses a cast is paid out of, in the order the message says them. */
const PURSES = [
  ["health", n => `${n} Health`],
  ["taint", (n, price) => `${n} ${price.flavour} Taint`],
  ["strain", n => `Burn ${n}`]
];

/**
 * **What casting this costs, right now**, as one answer for the three readers who need it: the
 * payment, the chat line, and the card in the spell pile.
 *
 * It has to be *right now* rather than a stored number, because two of the three scales depend on
 * the state of the table -- how many allies are standing beside you, how many cards are in your
 * hand. That is also why the spell card works it out on every render: a player watching their line
 * form watches *The Shield Line* get dearer, which is the rule the card prints.
 *
 * `wilds` is in here and is never scaled. specializations.md prices Shadow Magic at *a Wild card
 * per spell cast*, which is per cast and not per anything else.
 */
export function spellPrice(actor, slate) {
  const cost = slate?.system?.cost ?? {};
  const step = slate?.system?.effect ?? {};
  const scale = cost.scale || "";
  const of = base => scaledCost(base, { scale, actor, step });
  /*
   * **A god's price on every miracle, read off the vow's slate.**  **[RULED 2026-12-27]** Valtor's
   * Obedience adds Burn 1 to what a miracle prints, and Vax's makes a miracle cost at least 1
   * Health. Both are prices, so they are paid rather than warned of, and the price names them.
   */
  const miracle = slate?.system?.kind === "miracle";
  const burnVow = miracle ? ruleSlate(actor, "miracleBurn") : null;
  const bloodVow = miracle ? ruleSlate(actor, "miracleHealth") : null;
  return {
    scale,
    flavour: taintFlavour(slate),
    health: bloodVow ? Math.max(1, of(cost.health)) : of(cost.health),
    taint: of(cost.taint),
    strain: of(cost.strain) + (burnVow ? 1 : 0),
    vows: [burnVow, bloodVow].filter(Boolean).map(vow => vow.name),
    wilds: Math.max(0, Math.trunc(slate?.system?.wilds ?? 0)),
    /* Until you sleep, except where the formula says for good (core-rules 6). */
    wildsStay: !!slate?.system?.wildsStay,
    /* The bare numbers too, so a price that scales to nothing can still print its rule. */
    base: {
      health: Math.max(0, Math.trunc(cost.health ?? 0)),
      taint: Math.max(0, Math.trunc(cost.taint ?? 0)),
      strain: Math.max(0, Math.trunc(cost.strain ?? 0))
    }
  };
}

/** What a cast takes between all four purses. Nothing, for a spell that charges nothing. */
export function priceTotal(price) {
  return (price?.health ?? 0) + (price?.taint ?? 0) + (price?.strain ?? 0) + (price?.wilds ?? 0);
}

/**
 * **The price in words, once**, for the chat line and for the card that is about to be clicked.
 *
 * Two renderings of one price is how a card comes to promise something the payment does not take.
 * This is the same list in both places, and the only difference is that chat wraps each phrase in
 * bold.
 *
 * A scaled price names its rule as well as its number -- *2 Health (per ally affected)* -- because
 * the number alone is unaccountable: a player charged 2 for a spell whose card says 1 wants to be
 * told why, and a GM reading the log wants to be able to check it. **And a scale that comes to
 * nothing prints its rule anyway**, off the bare amount, so the spell pile says *1 Health (per ally
 * affected)* for a line with nobody in it rather than saying the spell is free.
 */
export function priceWords(price) {
  const phrase = price?.scale
    ? ` (${game.i18n.localize(CARDRPG.costScales[price.scale] ?? price.scale)})`
    : "";
  const counted = (price?.health ?? 0) + (price?.taint ?? 0) + (price?.strain ?? 0);
  const words = [];
  for (const [purse, say] of PURSES) {
    const n = !counted && price?.scale ? (price.base?.[purse] ?? 0) : (price?.[purse] ?? 0);
    if (n) words.push(say(n, price) + phrase);
  }
  if (price?.wilds) {
    words.push(`${price.wilds} Wild ${price.wilds === 1 ? "card" : "cards"} into the fate deck`);
  }
  return words;
}

/**
 * **Burn: a price paid in cards, asked for in one place.**  [BUILT 2026-11-21]
 *
 * Burn is *discard that many OTHER cards from your hand* (core-rules 1208), and the hand is the
 * action hand whether a card half printed the cost or a miracle did. The tray has asked for those
 * cards since card halves were built; `cost.strain` on a spell was read by nothing, so Valtor's
 * three miracles -- *Burn 2, and the whole line moves at once* -- cost a priest nothing at all.
 *
 * Moved out of the tray rather than copied, which is the only reason this is a shared function: a
 * second dialog asking the same question would be a second set of rules about what may be spent,
 * and the pair would drift the way this project's hand-spelled vocabularies always have.
 *
 * **The hand is counted before anything is asked**, and a hand too thin refuses rather than
 * part-paying. **Nothing is charged until the picking is done**, because the dialog can be backed
 * out of and a half-paid cost is not a cost.
 *
 * One card per prompt, so the dialog cannot be answered wrongly -- there is no way to tick three
 * boxes when the bill is two, and backing out of any prompt cancels the lot.
 *
 * **`agreed` is for a bill the payer has already said yes to**, and it exists because the two
 * callers are not in the same position. A spell is clicked off a card that prints its price, so
 * *Valtor's Own* asking a player to choose four cards out of four, one at a time, would be calling
 * a formality a decision. A turn's Burn is printed on cards already staged and this dialog is the
 * only place it can still be refused -- so the tray does NOT pass it, and a hand with exactly
 * enough in it is asked exactly as it always was. Writing the shortcut in unconditionally is the
 * kind of quiet change to a working path that this suite exists to catch.
 *
 * @returns {Promise<string[]|null>} the card ids to discard, or null if it cannot or will not be
 *   paid -- in which case this has already said why.
 */
export async function askStrain(actor, owed,
  { exclude = [], what = "this", advice = "", agreed = false } = {}) {
  const want = Math.max(0, Math.trunc(owed ?? 0));
  if (!want) return [];
  const skip = new Set(exclude);
  const hand = deckOf(actor, "actionHand");
  const spare = (hand?.cards?.contents ?? []).filter(c => !skip.has(c.id));
  if (spare.length < want) {
    ui.notifications.warn(`Burn ${want} for ${what}: your hand holds `
      + `${spare.length} other card${spare.length === 1 ? "" : "s"}.${advice ? ` ${advice}` : ""}`);
    return null;
  }
  /* Nothing to choose between, for a payer who has already agreed: the bill is everything that
   * could pay it, and a prompt with one button is not a question. */
  if (agreed && spare.length === want) return spare.map(c => c.id);

  const left = [...spare];
  const picked = [];
  for (let i = 1; i <= want; i++) {
    const chosen = await foundry.applications.api.DialogV2.wait({
      window: { title: `Burn ${want}` },
      content: `<div class="cardrpg"><p>Discard a card from your hand to pay for ${what} `
        + `(${i} of ${want}). It goes to the discard and comes back when the deck reshuffles.</p></div>`,
      buttons: [
        ...left.map(c => ({ action: c.id, label: cardName(c) })),
        { action: "cancel", label: "Don't play", callback: () => null }
      ],
      modal: true,
      rejectClose: false
    });
    if (!chosen) return null;
    picked.push(chosen);
    left.splice(left.findIndex(c => c.id === chosen), 1);
  }
  return picked;
}

/**
 * **One preparation spent** (rules review C8): a copy while another is left, the whole slate once
 * the last one goes. Every cast and every spell reaction spends through this, so a spell prepared
 * twice is cast twice and then drains like any other.
 */
export function spendPreparation(slate, extra = {}) {
  const used = (slate.system.copiesUsed ?? 0) + 1;
  return used < (slate.system.copies ?? 1)
    ? { "system.copiesUsed": used }
    : { "system.drained": true, "system.copiesUsed": 0, ...extra };
}

/** Describe the long rests still needed before a spent spell is available again. */
export function spellRecoveryText(slate) {
  const remaining = slate.system.nightsOf ? Math.max(1, slate.system.nightsLeft ?? 0) : 1;
  return `Available after ${remaining} more long rest${remaining === 1 ? "" : "s"}.`;
}

/**
 * **Pay for casting a prepared spell: four currencies, and three of them were collected by
 * nothing.**  [FIXED 2026-11-21]
 *
 * `cost.health` was charged and `wilds` was charged. `cost.taint`, `cost.strain` and `cost.scale`
 * were read by no code path at all -- so the spells that say they taint their caster did not, the
 * three that strain a deck did not, and the five whose price scales were charged the rate instead
 * of the bill. Found by asking each entry of the audit's gap map to name the thing in the ENGINE
 * that makes its claim true, which is a question the map had never been asked from that side.
 *
 * **Everything affordable is checked before anything is taken.** The order was already this way for
 * Health against Wilds, with the reason written beside it; it matters more now that there are four
 * purses and one of them opens a dialog. A caster who cannot cover the Burn must not have spent
 * the Health, and one who backs out of the dialog must not have spent anything.
 *
 * @returns {boolean} whether it was cast, so the caller knows not to resolve the effect
 */
export async function payToCast(actor, slate, { targets = [] } = {}) {
  /*
   * **A ritual is read out of the book, so the book is not a refusal for one.**
   * **[FIXED 2026-11-27]**
   *
   * `prepared` is *in your head and ready to say*, and the whole of what a ritual is not: it is
   * overnight work off a page, and `neverPrepared` is the timing table saying so. Three documents
   * already said *a ritual is never prepared and never cast* -- the content, the levelling audit
   * and this file's own neighbour -- while this line refused every one of them, and the only
   * reason nothing noticed is that `outsideBudget` made preparing a ritual **free**, so the
   * sentence was false in a way that still let a player through.
   *
   * It is the exemption and not the whole gate: `drained` below still holds, because a night's
   * work done is done.
   */
  if (!slate?.system?.prepared && !slate?.system?.outsideBudget) {
    ui.notifications.warn(`${slate?.name ?? "That spell"} is in your book, not in your head.`);
    return false;
  }
  /*
   * **And a spell already cast.**  **[RULED 2026-11-24]**
   *
   * Beside the one above because it is the same question one state along: *prepared* stopped
   * meaning *castable* the day a cast began spending the preparation. The tray greys the card and
   * refuses the click too, which is the better message and the earlier refusal -- but this is the
   * door every cast comes through, and a gate that lives only in the window is a gate a macro
   * walks round.
   */
  if (slate.system.drained) {
    ui.notifications.warn(`${slate.name} is spent. ${spellRecoveryText(slate)}`);
    return false;
  }
  /*
   * **A free hand, which is the other half of what a prepared spell costs (core-rules 4).**
   *
   * `needsFreeHand` is true of every spell slate by construction -- that is what makes it a spell
   * rather than a wand -- and it is asked rather than assumed so a slate that one day says
   * otherwise is obeyed. The exemptions are derived on the actor: the two rings, and a god whose
   * gift is that the weapon in your hand is the holy symbol.
   *
   * Refused here rather than warned about, because this is the gate a prepared spell is paid at
   * and an unpayable cost is not a cast. A player holding a sword and a shield who wants to cast
   * has a Ready to spend, which is the decision the rule exists to create.
   */
  if (slate.system.needsFreeHand && !actor?.system?.castsFreehanded
    && (actor?.system?.handsFree ?? 0) < 1) {
    ui.notifications.warn(`${actor?.name ?? "You"} has no hand free to cast `
      + `${slate.name} with. A prepared spell is gestured, and both hands are full.`);
    return false;
  }

  /*
   * **The whole bill, worked out once.** The card in the spell pile prints this same object, so
   * what a player was shown before clicking and what they are charged afterwards cannot differ.
   */
  /**
   * **A cast consumes the preparation.**  **[RULED 2026-11-24]**
   *
   * Casting a prepared spell cost **nothing but its own price**: no card half, no stamina, no
   * count. `strength` is a slot cost, so slots bound how many spells you HOLD and nothing bound
   * how often you cast one -- and **117 of the 147 spells in the content print no price at all**,
   * so for most of the list a cast was free and unlimited, on your turn, inside a two-halves
   * budget everybody else obeys.
   *
   * So the preparation is the cost. The spell stays in your head and in its slot, spent, and a
   * **long rest** is what puts it back. That is the engine's own vocabulary rather than a new
   * field: `drained` is *Spent* for a thing that was never in your hand, which is exactly what
   * core-rules says a spell reaction spends, and Ward Magic has drained a slate this way since it
   * was built.
   *
   * **The slot stays occupied**, which is the whole of what makes the rest matter: a spell that
   * merely left your head would free its slot and could be prepared again on the spot, and the
   * long rest would mean nothing.
   *
   * **Here, and after every refusal.** A cast refused for an unaffordable price, a full pair of
   * hands or a declined Burn charges nothing and so consumes nothing -- every one of those
   * returns above. A cast that is WARDED does consume it, for the reason the ward's own note
   * gives: *Unmake* stops a spell from resolving, not from being cast, so the price is gone
   * either way.
   */
  /*
   * **And a ritual books its nights on the way out.**  **[BUILT 2026-11-27]**
   *
   * Every spell drains when it is cast and a long rest puts it back. A ritual drains the same way
   * and comes back `nights` rests later instead of one, which is the whole of what its price in
   * time buys: the three nights *The Long Calling* takes are three nights the party spends, and
   * the engine is the thing that remembers.
   *
   * Written here rather than in the tray because this is the door every cast comes through --
   * `nightsOf` is 0 for anything that is not a ritual, so the field is simply not set on the 140
   * spells it has no business being on.
   */
  const nights = slate.system.nightsOf;
  const consume = async () => {
    /* [RULED 2026-12-26] The Eternal God's gift: his miracle cast on a fellow believer is not
     * spent, and the chat names the slate that kept it (ruled 2026-12-27). */
    const kept = solidarity(actor, slate, targets);
    if (!kept) {
      await slate.update(spendPreparation(slate, nights > 1 ? { "system.nightsLeft": nights } : {}));
    } else {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p><em>${kept.name}</em>: ${slate.name} stays prepared.</p></div>`
      });
    }
    /*
     * **`cast` fires here, for the reason the note above gives about this being the door every
     * cast comes through.** Hung off one of the two return paths instead, it would have fired on
     * some casts and not others -- and the one it would have missed is the free cast, which is the
     * commonest kind. A warded spell fires it too, on the ward's own argument: *Unmake* stops a
     * spell resolving, not being cast.
     */
    await runMoment(actor, "cast", { targets: [actor] });
    await purpleTaste(actor, slate);
    await noteRecast(actor, slate);
  };

  const price = spellPrice(actor, slate);
  /* The early return is about the chat line -- a spell that charges nothing says nothing -- so
   * the preparation is spent on the way past it rather than only on the priced road. */
  if (!priceTotal(price)) {
    await consume();
    return true;
  }

  /*
   * You may not kill yourself casting. The floor is 1 rather than 0 because 0 Health is
   * Unconscious (core-rules 8) and a spell that knocks its own caster out before it resolves is a
   * rule nobody wrote -- so the cost is refused, not survived.
   *
   * Checked BEFORE any price is paid, because a refused cast must charge nothing: a caster who
   * cannot afford the Health would otherwise have bought the Wilds and not the spell.
   */
  const health = actor.system.health?.value ?? 0;
  if (price.health && health - price.health < 1) {
    ui.notifications.warn(`${slate.name} costs ${price.health} Health and you have ${health}. `
      + "That is not a price, it is a death.");
    return false;
  }

  /*
   * **The cards are chosen before any price is paid, and the choosing can be refused.** Nothing is
   * excluded: a prepared spell is not in your hand, so unlike a card half it cannot be asked to
   * pay for itself.
   */
  /* [RULED 2026-12-27] Tinker's Thimble takes one card off the first Burn of a fight or scene. */
  const relief = burnRelief(actor, price.strain ?? 0);
  const strained = (price.strain ?? 0) - relief > 0
    ? await askStrain(actor, price.strain - relief, {
      what: slate.name,
      advice: "Draw first, or cast something cheaper.",
      /* Clicking a card that prints `Burn 4 (your whole hand)` is the agreement. */
      agreed: true
    })
    : [];
  if (strained === null) return false;

  /* The names while the cards are still in the hand: they are about to be somewhere else. */
  const names = strained
    .map(id => cardName(deckOf(actor, "actionHand")?.cards?.get(id)))
    .filter(name => name && name !== "?");

  if (price.health) await actor.update({ "system.health.value": health - price.health });
  /* There is no refusal for a Wild. It cannot kill you; it only makes you less sure of yourself. */
  const added = price.wilds
    ? await addFateCards(actor, {
      special: "wild", count: price.wilds, untilRest: !price.wildsStay, source: slate.name
    })
    : 0;
  /*
   * **Quietly**, because `resolveTaint` announces a Tainting and this is a price. The cards, the
   * pile and the flavour are its business and the wording is not: one message per casting, and
   * *Caster: Tainting 1* above *Caster pays 1 body Taint* would read as the spell having gone off
   * on the person who cast it.
   */
  if (price.taint) {
    await resolveTaint(actor, {
      amount: price.taint, target: actor, flavour: price.flavour, source: slate.name,
      school: slate.system?.source ?? "", quiet: true
    });
  }
  if (strained.length) await discardCards(actor, strained);
  if (relief) await takeBurnRelief(actor);

  /*
   * One message for all four, because four messages would read as four castings. A spell that
   * charges nothing says nothing -- the early return above -- so this only ever prints a real
   * price.
   */
  /* No "for good" in the wording: only one formula's Wilds are, and the message would be making
   * a promise about the other six that the rules do not make. */
  const paid = priceWords({ ...price, wilds: added })
    .map(word => `<strong>${word}</strong>`).join(" and ");
  await consume();
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> pays ${paid} `
      + `for <em>${slate.name}</em>`
      + (price.vows?.length ? `, as <em>${price.vows.join("</em> and <em>")}</em> asks` : "") + ".</p>"
      + (names.length ? `<p>Out of the hand: <em>${names.join("</em>, <em>")}</em>.</p>` : "")
      + `<p class="cr-note">The preparation is spent: <em>${slate.name}</em> is in your head `
      + "and used up until a long rest.</p></div>"
  });
  return true;
}

/* -------------------------------------------- */
/*  The edge                                    */
/* -------------------------------------------- */

/**
 * **The claim: a player says this one should be easier, and the table can see them say it.**
 * [BUILT 2026-11-14]
 *
 * skill-rules 2 is explicit that *a good plan, a clever use of the environment, or a fitting
 * background grants advantage*, and skill-rules 7 that know-how and features *apply if they fit
 * the situation*. That is deliberately a conversation and not a table of modifiers -- the game's
 * whole know-how system is a loose bag of tags you argue from, not a skill list you look up.
 *
 * The software had no lever for any of it. `advantageFor` knew six rules it could prove from the
 * canvas and the conditions, the GM's call carried a mode for skill checks, and there was no third
 * way to make a draw advantaged at all: a player with *Trained: the knife* and a good reason could
 * say so out loud and then watch a normal draw happen anyway.
 *
 * So the claim is **state on the actor**, not an argument to a function:
 *
 * - **A player sets it on their own character**, which is the usual case and the one that needs no
 *   permission: they own the actor, and the thing they are doing is announcing a reason.
 * - **A GM sets it on anyone**, through the same control on whichever HUD they are looking at --
 *   which is how a refusal is expressed, and how disadvantage is handed out at all.
 * - **It is one claim, not a stack.** Advantage does not stack with itself anywhere in this game,
 *   and a claim is one more source of the same single advantage rather than a second one; it goes
 *   through `advantageFor` precisely so that the cancel rule holds over it too. A player claiming
 *   advantage while Heckled still draws normally, and the chat card says why.
 * - **It carries its reason and who set it**, and the reason is printed with the result. That is
 *   the whole of the accountability: nothing here asks the GM's permission in advance, and nothing
 *   needs to, because a claim nobody can see is the only kind that could be abused.
 * - **It is spent by the action it was claimed for**, like a target or a staged half. A claim that
 *   survived its own turn would be a permanent buff written in a UI control.
 *
 * A flag rather than a schema field, and that is not laziness: both actor models would need it,
 * it is cleared within the turn it is set, and nothing derived depends on it. The one thing it
 * must be is **visible to every client**, which a flag is and an application's own state is not.
 */
const EDGE = "edge";

/** The claim standing on this actor right now, or null. */
export function readEdge(actor) {
  const claim = actor?.getFlag?.("cardrpg", EDGE);
  const mode = Math.sign(Number(claim?.mode) || 0);
  if (!mode) return null;
  return { mode, reason: String(claim?.reason ?? ""), by: String(claim?.by ?? "") };
}

/**
 * Set it, or clear it when the mode is 0 -- because *normal* is the absence of a claim rather than
 * a third kind of one, and storing it would leave a flag on every actor who ever thought about it.
 */
export async function setEdge(actor, mode, reason = "") {
  if (!actor) return null;
  const want = Math.sign(Number(mode) || 0);
  if (!want) return clearEdge(actor);
  return actor.setFlag("cardrpg", EDGE, {
    mode: want,
    /* Trimmed, because this is printed in chat beside a result and a paragraph is not a reason. */
    reason: String(reason ?? "").trim().slice(0, 120),
    by: game.user?.name ?? ""
  });
}

/** Spend it. Called by whatever resolved the action it was claimed for. */
export async function clearEdge(actor) {
  if (!actor?.getFlag?.("cardrpg", EDGE)) return null;
  return actor.unsetFlag("cardrpg", EDGE);
}

/**
 * **How a claim reads in the chain**, which is the same sentence wherever it is printed: what was
 * claimed, why, and by whom. Written once because the attack card and the check card both print
 * it and two spellings of an accountability record is one spelling too many.
 */
export function edgeLine(claim) {
  if (!claim) return "";
  const what = claim.mode > 0 ? "advantage" : "disadvantage";
  return `${what} claimed${claim.reason ? `: ${claim.reason}` : ""}`
    + `${claim.by ? ` (${claim.by})` : ""}`;
}

/**
 * **What an actor's own conditions do to their draw**, whatever they are drawing for.
 * [SPLIT 2026-11-15]
 *
 * This was six lines inside `advantageFor`, and `advantageFor` is called from exactly one place:
 * `resolveAttack`. So **Heckled -- whose entire text is *you draw fate with disadvantage* --
 * did nothing whatsoever to a skill check.** A character could be heckled mid-negotiation and
 * their Presence check would not notice, which is the one check the condition exists to spoil.
 * conditions.md says of it *the fate draw reads it, the same way Invisible is read*, and the fate
 * draw read it on one of the two occasions a fate card is drawn.
 *
 * Pulled out rather than copied, because a copy is how this gets out of step again: a condition
 * added to the config with one of these flags has to reach both halves of the game or neither.
 *
 * **It reads the flags and not the keys**, which is the rule the combat side already followed and
 * the reason this is a two-line change rather than a special case for Heckled.
 *
 * **And `approach`, which is the third flag that paragraph said would be needed.**
 * [2026-11-15] Reading `grantsAdvantage` on the check side made **Invisible good at all six
 * approaches**, which is not a consistent reading of the condition so much as the strongest
 * condition in the game arriving by accident: being unseen does nothing for recalling a
 * genealogy or forcing a door. It helps the one approach that is about not being seen, so the
 * config narrows it (`advantageOn`) and the caller says which approach is being asked about.
 *
 * An attack asks about **no** approach and is not narrowed, which is both how combat worked
 * before this and the honest reading: a Strike is not a Shadow check.
 *
 * **Disadvantage is never narrowed.** Heckled says *you draw fate with disadvantage* with no
 * qualification, and a condition that spoils a draw spoils whatever the draw was for. The
 * asymmetry is in the conditions rather than in this function: one of them names where it helps
 * and the other does not name where it hurts.
 *
 * @param {Actor} actor
 * @param {object} [options]
 * @param {string} [options.approach]  the approach of the check, or omitted for an attack
 * @returns {{advantage: boolean, disadvantage: boolean, labels: string[]}}
 */
export function conditionSway(actor, { approach = "", save = false } = {}) {
  const out = { advantage: false, disadvantage: false, labels: [] };
  for (const key of (actor?.system.activeConditions ?? []).map(c => c.key)) {
    const cfg = CARDRPG.conditions[key];
    if (!cfg?.grantsAdvantage && !cfg?.drawsWithDisadvantage && !cfg?.disadvantageOn?.length) continue;
    /*
     * **A condition that names where it helps does not help anywhere else, and an attack is
     * anywhere else.**  **[CHANGED 2026-11-28]**
     *
     * This used to read `|| !approach`, so a list narrowed a **check** and reached every attack in
     * the game -- and the comment said why: *no approach is an attack, which no list has ever
     * applied to.* That was true of the only list there was until Invisible stopped being an
     * attack bonus. Invisible is `advantageOn: ["shadow"]`, which is a sentence about sneaking
     * past a guard, and under the old reading it also meant *and you swing better while unseen*,
     * which nothing has ever printed.
     *
     * No list still reaches everything, so Heckled's disadvantage is untouched: it is declared
     * with `drawsWithDisadvantage` and names no approaches, because a heckle does not say where
     * it hurts.
     */
    const reaches = !cfg.advantageOn?.length
      || (!!approach && cfg.advantageOn.includes(approach));
    const helps = !!cfg.grantsAdvantage && reaches;
    /* [RULED 2026-12-27] A condition that names where it hurts (Burdened: Agility and Shadow). */
    const hurts = !!cfg.drawsWithDisadvantage
      || (!!approach && !(cfg.checksOnly && save) && (cfg.disadvantageOn ?? []).includes(approach));
    if (helps) out.advantage = true;
    if (hurts) out.disadvantage = true;
    /* A condition that is not reaching this check is not a reason for anything, so it is not
     * printed as one: the chain beside a result lists what moved the number. */
    if (helps || hurts) {
      out.labels.push(game.i18n.localize(cfg.label ?? key));
    }
  }
  return out;
}

/**
 * Work out advantage. Two sources of advantage still give one, and advantage and disadvantage
 * cancel -- so this returns a mode, never a stack.
 *
 * `when` is a half's combo clause (data/cards.mjs): if its opening is on the target and it promises
 * advantage, that is one more source of the same single advantage, not a second one.
 *
 * @returns {{mode: number, reasons: string[]}}
 */
export function advantageFor(actor, target, {
  ranged = false, area = false, cast = false, when = null, ignoresCover = false, afterMove = 0, verb = ""
} = {}) {
  const reasons = [];
  let advantage = false;
  let disadvantage = false;
  /* [BUILT 2026-12-30] What the attacker's and the target's Tactics say (tactic-rules.mjs). */
  const tactics = attackTactics(actor, target, { ranged, area, cast, verb });
  if (tactics.advantage.length) { advantage = true; reasons.push(...tactics.advantage); }
  if (tactics.disadvantage.length) { disadvantage = true; reasons.push(...tactics.disadvantage); }
  if (tactics.ignoresCover) ignoresCover = true;

  const conditionsOf = a => (a?.system.activeConditions ?? []).map(c => c.key);
  const targetConditions = conditionsOf(target);

  /* **[RULED 2026-12-13] Fighting from a saddle you were never taught to sit.** */
  if (isMounted(actor) && !(actor.system.trainings ?? []).includes("riding")) {
    disadvantage = true;
    reasons.push("fighting from the saddle without riding");
  }

  // Melee Strikes against a Prone target have advantage.
  if (!ranged && targetConditions.includes("prone")) {
    advantage = true;
    reasons.push("target is Prone");
  }
  /*
   * What the attacker's own conditions do to their draw, from the config flags rather than by key.
   * Invisible granted advantage through a hardcoded `includes("invisible")` until Heckled needed
   * the other half of the same idea and found nowhere to declare it. `conditionSway` is now that
   * declaration, and a check reads the same one.
   */
  const sway = conditionSway(actor);
  if (sway.advantage) advantage = true;
  if (sway.disadvantage) disadvantage = true;
  reasons.push(...sway.labels.map(label => `attacking while ${label}`));
  /*
   * A feature granting advantage against anyone carrying an opening. Unlike the `when` clause
   * below, this reads ANY opening -- it is the Thief's whole claim, and the reason the Thief is the
   * node a party sets up *for* rather than one that sets up for itself.
   */
  if (!advantage && targetConditions.some(key => CARDRPG.openings.includes(key))) {
    const slate = (actor?.items ?? []).find(i =>
      i.type === "feature" && i.system.advantage?.vsOpening);
    if (slate) {
      advantage = true;
      reasons.push(`${slate.name}: the target carries an opening`);
    }
  }
  /* [BUILT 2026-12-27] *The Lance*: advantage once you have Moved far enough this turn. */
  if (afterMove && movedThisTurn(actor) >= afterMove) {
    advantage = true;
    reasons.push(`Moved ${afterMove} or more first`);
  }
  if (when?.advantage && when.needs && carries(target, when.needs)) {
    advantage = true;
    const label = game.i18n.localize(CARDRPG.conditions[when.needs]?.label ?? when.needs);
    reasons.push(`target is ${label}`);
  }

  /*
   * Ranged, Area or **any offensive Cast** while an enemy is adjacent. Adjacency needs the canvas,
   * so this is the GM's call when tokens aren't placed -- the tray offers a manual override.
   *
   * **[WIDENED 2026-12-11]** A Cast reaching this function is a Cast at somebody (rules review C6):
   * one that draws fate draws it with disadvantage here, and one that only lays a condition gives
   * its target advantage on the save instead (`resolveCondition`'s `cast`).
   */
  /* [RULED 2026-12-27] The Firing Step: the Musketeer's ranged attacks never take this penalty. */
  if ((ranged || area || cast) && !(ranged && actor?.system?.pointBlank)
      && !(cast && castsInMelee(actor)) && actorHasAdjacentEnemy(actor)) {
    disadvantage = true;
    reasons.push(cast && !ranged && !area ? "casting with an enemy adjacent"
      : "ranged or area with an enemy adjacent");
  }

  /*
   * Cover (core-rules 11). The advantage table has cited it since the first draft and nothing read
   * it, which is why Moth-wing Fletching could promise to ignore something that did not exist.
   *
   * It is a DECLARED state, not a line traced across the canvas: cover from figures would change
   * the disadvantage on every ranged attack in the game. So the GM marks it, the way they mark
   * Prone, and `false` by default moves no measured number.
   *
   * **[CORRECTED 2026-11-28] This used to add *and every win rate this project has published was
   * measured without it*, which was false when it was written.** `has_cover` has been in
   * `sim/combat_sim.py` since its first commit, asked on one side: a goblin archer whose line
   * crosses another goblin shoots at disadvantage. Cover from figures is therefore in **every
   * published figure** for the monsters' shots, and switching it off costs the hero 5.2 points
   * against 2 spears and 2 bows. What was genuinely absent is the HERO's half, and that is what
   * the simulator's `cover_both_ways` now holds -- off by default, and worth nothing to any
   * published scenario, because the hero swings a sword in all of them.
   *
   * None of that changes what this engine does. The sentence was wrong about the measurements,
   * not about the rule.
   *
   * **[2026-11-16] And a square can declare it now, which is the same kind of statement.** Ground
   * phase 1: a zone whose properties include `cover` covers whoever is standing in it, and *Wall
   * of the Sphere* is the card that has been asking for exactly that since it was written. It is
   * still declared rather than traced -- somebody put the wall there and somebody walked behind it
   * -- so it moves no measured number by itself either, and the two sources are one disadvantage
   * rather than two, the way every other pair in this function is.
   *
   * The reason says which, because *target is in cover* with nothing visible on the token is the
   * kind of result a table stops trusting.
   */
  const covered = groundFor(target).effects.has("cover");
  /* [RULED 2026-12-26] Shield Wall: a creature with the tactic covers the allies beside it. */
  const walled = !covered && !target?.system?.cover && shieldWalled(target);
  const inCover = !!target?.system?.cover || covered || walled || !!tactics.cover;
  if ((ranged || area) && inCover && !ignoresCover) {
    disadvantage = true;
    reasons.push(walled ? `target is behind ${walled}'s Shield Wall`
      : tactics.cover && !covered && !target?.system?.cover ? `target is in cover: ${tactics.cover}`
      : covered && !target?.system?.cover ? "target is standing in cover" : "target is in cover");
  }
  if (inCover && ignoresCover) reasons.push(tactics.ignoresCover ? `cover ignored: ${tactics.ignoresCover}` : "cover ignored");

  /*
   * **[RULED 2026-12-26] A creature's tactics that are a draw**, core-rules 9: Pack Tactics on a
   * Strike with an ally beside the target, and an Ambusher against a figure that has not acted
   * yet this fight. The rest of the table's tactics are the GM's.
   */
  const creature = actor?.system?.tactics ?? [];
  if (target && !cast && creature.includes("packTactics") && alliesBeside(actor, target) > 0) {
    advantage = true;
    reasons.push("Pack Tactics: an ally is beside the target");
  }
  if (target && creature.includes("ambusher") && notYetActed(target)) {
    advantage = true;
    reasons.push("Ambusher: the target has not acted yet");
  }

  /*
   * **And what somebody said out loud**, which is the only source here that the engine cannot
   * prove. It is folded in at the end and through the same two booleans as everything above it,
   * so the two rules that govern every other source govern it too: a second advantage is still
   * one advantage, and a claim against a condition that already gives disadvantage cancels.
   */
  const claim = readEdge(actor);
  if (claim) {
    if (claim.mode > 0) advantage = true; else disadvantage = true;
    reasons.push(edgeLine(claim));
  }
  /* The Running Commentary goes last: it takes away whatever advantage everything else gave. */
  if (advantage && tactics.cancels) {
    advantage = false;
    reasons.push(`advantage taken away: ${tactics.cancels}`);
  }

  if (advantage && disadvantage) {
    return { mode: 0, reasons: [...reasons, "advantage and disadvantage cancel"] };
  }
  return { mode: advantage ? 1 : disadvantage ? -1 : 0, reasons };
}

/**
 * Everyone standing next to this actor, by Chebyshev distance on the placed tokens.
 *
 * Empty when nothing is placed, which is deliberate: an unplaced fight has no geometry, and a rule
 * that needs geometry should do nothing rather than guess.
 */
/**
 * **Which way a figure is pointing, as one of the eight.**
 *
 * The token's rotation rounded to the nearest eighth of a turn. Rotation is a free angle and a
 * facing is one of eight, so the rounding is the whole of the conversion -- and it is done here
 * rather than stored, because a stored facing is a second copy of the thing the player just
 * turned, and the two would disagree the first time somebody dragged a token.
 */
export function facingOf(actor) {
  const token = actor?.getActiveTokens?.()[0];
  if (!token) return null;
  const eighth = Math.round(((token.document?.rotation ?? token.rotation ?? 0) % 360) / 45) % 8;
  return Object.keys(CARDRPG.facings)[(eighth + 8) % 8] ?? "n";
}

/**
 * **Is the line to that square stopped by something solid?**
 *
 * **[BUILT 2026-11-09]** The one place in this game where the grid is asked about a wall, and the
 * reason it is asked here and nowhere else is worth writing down.
 *
 * Cover is **declared**, deliberately: `advantageOn` says why -- tracing a line past every figure
 * would move the disadvantage on every ranged attack in the game, and every win rate this project
 * has published was measured without it. None of that applies to a wall. A full obstacle is not
 * cover at all and carries no disadvantage: *it blocks the line, and you cannot target through it*
 * (core-rules 11), which is a gate rather than a modifier, so it moves no measured number -- a
 * shot that cannot happen was never in the simulation.
 *
 * And that rule has been in the book since cover was written, enforced by nothing, because until
 * now **every** ranged attack in this game was aimed by a player who could see the wall. A held
 * shot is the first and only thing that picks its own target, so it is the first place the engine
 * has ever needed to know.
 *
 * `sight` is the right restriction and not an approximation of one: a window blocks movement and
 * not sight, and you can shoot through a window; a curtain blocks sight and not movement, and you
 * cannot shoot through a curtain. Walls carry no `shot` channel because sight already is one.
 *
 * **No backend, no wall knowledge, and the shot is allowed.** A scene with no walls drawn and a
 * headless run look identical from here, and refusing on both would make the card do nothing in
 * the common case rather than the rare one.
 */
function lineBlocked(from, to) {
  const backend = CONFIG?.Canvas?.polygonBackends?.sight;
  if (!backend?.testCollision || !from || !to) return false;
  try {
    return !!backend.testCollision(from, to, { type: "sight", mode: "any" });
  } catch (err) {
    console.warn("CardRPG | no wall test available for a held shot", err);
    return false;
  }
}

export function tokenLineBlocked(source, target) {
  const size = canvas.grid.size;
  const centre = token => ({ x: token.x + token.width * size / 2, y: token.y + token.height * size / 2 });
  return lineBlocked(centre(source), centre(target));
}

/**
 * **Forced movement: a push, a pull or a throw.**  [BUILT 2026-11-16] core-rules 11.
 *
 * The rule has been written out for a long time and nothing could do it: `forcedMove` and
 * `forceMove` appeared nowhere in this module, which left eight Tactics and a card waiting on a
 * primitive that did not exist. What section 11 says, and what this does:
 *
 * - **A stated number of squares in a straight line.** The direction is taken from where the two
 *   figures are standing, so nobody chooses a path: positive shoves away from the mover, negative
 *   pulls toward. Chebyshev, like every other distance in this game, so a diagonal is one square.
 * - **The moved does not spend Move**, which falls out of this not touching anybody's Move at all.
 * - **It cannot push a figure into a wall or another figure. It stops in the last square it can
 *   reach.** Walked one square at a time for exactly that: the stop is a real position and not a
 *   refusal, so a push into a crowd moves what it can and says how far it got.
 * - **It ignores difficult ground**, which costs nothing to honour because difficult ground is a
 *   multiplier on Foundry's ruler and this does not use the ruler.
 * - **It IS movement for everything that cares.** The token is updated, so `updateToken` fires and
 *   the arrival machinery runs on it exactly as it does for a drag -- a Sidestep can answer being
 *   shoved next to somebody, a held shot can answer a figure shoved into a lane, and ground takes
 *   hold under wherever it lands. That is section 11's *it can set off a Sidestep*, and it is free.
 *
 * **And `immovable` is the one thing that refuses it**, which is the Ironclad's Tactic finally
 * holding both halves: *forced movement never moves you, and difficult ground costs you nothing.*
 *
 * @returns {{moved: number, why: string}} how far it actually went, and why it stopped
 */
export async function forceMove(mover, target, squares = 1, { token = null, from = null } = {}) {
  const want = Math.trunc(squares ?? 0);
  if (!mover || !target || !want) return { moved: 0, why: "nothing to do" };
  if (!canvas?.ready) return { moved: 0, why: "no map" };
  /* **[RULED 2026-12-13] A push or a pull throws a rider first**, and then moves them from where
   * they landed. Imported here rather than at the top: mounts.mjs reads the resolver. */
  if (isMounted(target)) {
    const { throwRider } = await import("./mounts.mjs");
    await throwRider(target, "shoved out of the saddle");
  }
  /*
   * **The token, when the caller knows which one.**  [FIXED 2026-11-16]
   *
   * Asking an ACTOR for its tokens is ambiguous the moment it has two, and five goblins off one
   * actor is the ordinary case rather than the exotic one -- so a push resolved this way shoved
   * whichever token came back first, which could be anywhere on the board. It is the only thing
   * in this game where that ambiguity is fatal: damage lands on an actor and is the same wherever
   * it is standing, and a push is *about* where it is standing.
   *
   * Caught by a probe reading *the edge of the map* for a push into open ground -- it had moved a
   * different goblin, three hundred squares away, into the edge.
   */
  /*
   * **And read off the DOCUMENT, never off the placeable.**  [FIXED 2026-11-16]
   *
   * A Token placeable reports `x: 0, y: 0` until the canvas has drawn it, so a figure that has
   * just been placed or has just finished moving answers the wrong position -- and this routine's
   * entire input is two positions. Measured: a document at 500,400 beside a placeable at 0,0, in
   * the same breath. The document is the truth and the placeable is a view of it that is allowed
   * to be a frame behind.
   */
  const asDoc = t => t?.document ?? t ?? null;
  const standing = asDoc(from)
    ?? asDoc(mover.getActiveTokens?.().find(t => t.controlled))
    ?? asDoc(mover.getActiveTokens?.()[0]);
  const shoved = asDoc(token) ?? asDoc(target.getActiveTokens?.()[0]);
  if (!standing || !shoved) return { moved: 0, why: "not on the map" };
  if (target.system?.immovable) return { moved: 0, why: `${target.name} cannot be moved` };
  /* [BUILT 2026-12-30] The Line, The Line of Vax, Nobody Falls Beside You, The Still Point. */
  const held = heldInPlace(target);
  if (held) return { moved: 0, why: held };

  const size = canvas.grid.size;
  const toward = Math.sign(want);
  const sign = n => (n === 0 ? 0 : n > 0 ? 1 : -1);
  const dx = sign(shoved.x - standing.x) * toward * size;
  const dy = sign(shoved.y - standing.y) * toward * size;
  /* Nose to nose with nothing between them: there is no line to push along. */
  if (!dx && !dy) return { moved: 0, why: "no direction to move in" };

  const scene = canvas.dimensions;
  /* Also off the documents, for the reason above: a placeable that has not caught up would sit at
   * 0,0 and make the top-left corner of the map permanently occupied. */
  const taken = canvas.tokens.placeables
    .map(t => t.document)
    .filter(d => d && d.id !== shoved.id)
    .map(d => `${d.x},${d.y}`);
  const middle = (x, y) => ({ x: x + size / 2, y: y + size / 2 });

  let x = shoved.x;
  let y = shoved.y;
  let moved = 0;
  let why = "";
  for (let i = 0; i < Math.abs(want); i++) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx + size > (scene?.width ?? Infinity)
      || ny + size > (scene?.height ?? Infinity)) { why = "the edge of the map"; break; }
    if (taken.includes(`${nx},${ny}`)) { why = "another figure"; break; }
    if (stepBlocked(middle(x, y), middle(nx, ny))) { why = "a wall"; break; }
    x = nx;
    y = ny;
    moved++;
  }
  if (moved) await shoved.update({ x, y }, { cardrpgForced: true });
  return { moved, why };
}

function checkTradePlaces(source, target, step) {
  const scene = canvas?.scene;
  if (!scene || !source?.actor || !target?.actor || source.id === target.id
      || source.parent !== scene || target.parent !== scene
      || scene.tokens.get(source.id) !== source || scene.tokens.get(target.id) !== target) {
    return { reason: "Select one other figure on this scene." };
  }
  if (source.level !== target.level || target.hidden || carries(target.actor, "invisible")) {
    return { reason: "Trade Places needs a visible figure on your level." };
  }
  const distance = squaresBetween(source, target);
  const range = step.range ?? 1;
  if (distance === null || distance > range) {
    return { reason: `Trade Places reaches ${range} squares.` };
  }
  if (tokenLineBlocked(source, target)) {
    return { reason: "A wall blocks sight for Trade Places." };
  }
  if (source.actor.system.immovable || target.actor.system.immovable) {
    return { reason: "Immovable prevents either figure from trading places." };
  }
  const updates = swapPositions(source, target);
  return updates ? { source, target, updates } : { reason: "Both figures need space at their destinations." };
}

/** Keep the exact targeted token, even when a linked actor has several on the map. */
export function planTradePlaces(actor, step, targets) {
  if (!game.user.isGM) return { reason: "Ask the GM to cast Trade Places from your tray." };
  if (!canvas?.ready || canvas.grid.type !== CONST.GRID_TYPES.SQUARE) {
    return { reason: "Trade Places needs a scene with a square grid." };
  }
  const selected = [...game.user.targets];
  const target = targets.length === 1 && selected.length === 1 && selected[0].actor?.uuid === targets[0].uuid
    ? selected[0].document : null;
  const acting = game.combat?.started ? game.combat.combatant?.token : null;
  const tokens = actor.getActiveTokens(false, true);
  const source = acting?.actor?.uuid === actor.uuid ? acting
    : actor.getActiveTokens().find(token => token.controlled)?.document ?? (tokens.length === 1 ? tokens[0] : null);
  return checkTradePlaces(source, target, step);
}

/** Resolve the save before moving either figure. A Partial holds both positions. */
export async function resolveTradePlaces(actor, step, plan) {
  let { source, target, updates, reason } = checkTradePlaces(plan.source, plan.target, step);
  if (reason) return ui.notifications.warn(reason);
  const escape = foundry.utils.escapeHTML;
  const say = content => ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p>${content}</p></div>`
  });
  if (opposed(target, actor)) {
    const opening = harderSave(step, need => carries(target.actor, need));
    const {outcome}=await makeSave(target.actor,saveTargets(step,opening,{might:3,agility:4}),"Trade Places",
      {partial:"Hold your position",failure:"Swap places"});
    await say(escape(target.name)+(outcome==="fail" ? " swaps places." : " holds position."));
    if (outcome !== "fail") return false;
    // The positions and terrain may have changed while the save and chat were resolving.
    ({ updates, reason } = checkTradePlaces(source, target, step));
    if (reason) return ui.notifications.warn(reason);
  }
  await source.parent.updateEmbeddedDocuments("Token", updates, { ...displacing(updates), cardrpgPlaced: true });
  await say(`<strong>${escape(source.name)}</strong> swaps places with <strong>${escape(target.name)}</strong>.`);
  return true;
}

/**
 * **Is that square inside the ground this actor is watching?**
 *
 * Four questions, and all four have to be yes: the weapon reaches that far, the square is in
 * front rather than beside or behind, there is nothing solid in between, and there is a weapon
 * that can be loosed at all.
 *
 * The arc test is on the ANGLE and not on a shape of squares, because a shape has to be written
 * out once per facing and the diagonals would be written differently from the orthogonals -- which
 * is four chances to get it wrong and no way to notice. One angle comparison is the same rule in
 * all eight directions, and `CARDRPG.watchArc` is the only number in it.
 *
 * Distance is Chebyshev, the same measure `neighbours` uses, so a range of 3 means the same thing
 * here as it does everywhere else in this game.
 */
export function watches(actor, point, item) {
  const token = actor?.getActiveTokens?.()[0];
  if (!token || !canvas?.ready || !point) return false;
  /*
   * **The reach the character actually has, not the one printed on the weapon.**
   * **[FIXED 2026-12-06]**
   *
   * This read `verbs.strike.range` straight off the item while every other reader in the game
   * asks `rangeOnLine`, which adds what the character is carrying. So *Good Aim* took a
   * Shortbow's Strike from 6 to 8 and left its **Overwatch** at 6: the same bow, two reaches,
   * depending on whose turn it was. A derived number read raw in one place is the whole of that
   * bug, and the gate below -- *is this weapon long enough to hold ground at all* -- was being
   * asked of the wrong figure too.
   */
  const reach = actor.system.rangeOnLine?.(item?.system?.verbs?.strike, item, "strike") ?? 0;
  if (reach < (CARDRPG.reactions.overwatch.needsRange ?? 2)) return false;
  /* An empty crossbow watches nothing. **[RULED 2026-12-12]** */
  if (unloaded(actor, item)) return false;

  const size = canvas.grid.size;
  const dx = (point.x - token.x) / size;
  const dy = (point.y - token.y) / size;
  /* **[2026-11-21]** `squaresBetween` rather than a third Chebyshev written out by hand. The
   * offsets stay, because the arc below needs the DIRECTION and not the distance: one is a bearing
   * and the other is a number of squares, and only the number was duplicated. */
  const away = squaresBetween(token, { x: point.x, y: point.y, width: 1, height: 1 });
  if (away === null || away < 1 || away > reach) return false;

  const facing = CARDRPG.facings[facingOf(actor)];
  if (!facing) return false;
  /* Screen angles: y grows downward, so north is -y and the angle runs clockwise from it. */
  const bearing = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
  const off = Math.abs(((bearing - facing.angle + 540) % 360) - 180);
  if (off > CARDRPG.watchArc / 2) return false;

  /*
   * Last, because it is the only test here that asks the canvas to trace anything, and the three
   * cheap ones have already thrown out all but a handful of squares.
   *
   * Centre to centre, and for a figure larger than a square that is the centre of the square it
   * entered rather than of the whole creature -- which is inside the creature either way.
   */
  return !lineBlocked(token.center, { x: point.x + size / 2, y: point.y + size / 2 });
}

export function neighbours(actor) {
  const token = actor?.getActiveTokens?.()[0];
  if (!token || !canvas?.ready) return [];
  /* **[2026-11-21]** The Chebyshev used to be written out here, capped at 1. It is `isAdjacent`
   * now (board.mjs), which is the same measure every range in the book is read with -- and the
   * reason to move it is that this function and `watches` each had their own copy of it, which is
   * two places for *a diagonal is one square* to stop being true. */
  return canvas.tokens.placeables
    .filter(other => other !== token && other.actor && isAdjacent(token, other))
    .map(t => t.actor);
}

/** Chebyshev adjacency on the placed tokens, if there are any. */
function actorHasAdjacentEnemy(actor) {
  return neighbours(actor).some(other => opposed(other, actor));
}

/* -------------------------------------------- */
/*  Strike and Cast                             */
/* -------------------------------------------- */

/**
 * Lift: remove one named condition outright, whatever its duration (core-rules 7).
 *
 * **Whatever its duration since 2026-12-11** (rules review B13): Lift was only the keyword for a
 * condition with no duration to spend, which left a card that should simply end Grappled spending
 * a Shake Off on it instead. An opening and Unconscious still cannot be lifted -- the one is the
 * clock other cards are waiting on, the other is your Health.
 *
 * Shake Off spends duration and these have none, so they needed the other keyword. For a fate
 * condition that means two things at once -- the marker comes off the character AND the temporary
 * card comes out of the fate deck -- and doing only the first would leave a Miss in the deck that
 * nothing would ever account for.
 */
/*
 * Renamed from `resolveLift`, which collided with the Cutpurse's Signature. This removes a
 * CONDITION; that card steals a CARD. The published card keeps the name it is printed with and the
 * function takes the one that says what it does -- the same cure `range`/`reach` needed.
 */
export async function liftCondition(actor, { target, key }) {
  if (!target || !(CARDRPG.liftable(key) || CARDRPG.shakeable(key))) {
    ui.notifications.warn(`${target?.name ?? "That target"} has nothing of that kind to lift.`);
    return null;
  }
  const conditions = (target.system.toObject().conditions ?? []).map(c => ({ ...c }));
  if (!conditions.some(c => c.key === key)) return null;
  const bound = bindsOwnRemoval(actor, target, conditions.find(c => c.key === key));
  if (bound) {
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> cannot lift it: <em>${bound}</em>.</p></div>` });
    return null;
  }

  const label = game.i18n.localize(CARDRPG.conditions[key]?.label ?? key);
  await target.update({ "system.conditions": conditions.filter(c => c.key !== key) });

  // The card it put in the fate deck goes with it.
  let pulled = 0;
  const which = CARDRPG.conditions[key]?.temporaryFate;
  if (which) {
    for (const stack of ["fate", "fateDiscard"]) {
      const deck = deckOf(target, stack);
      const spoiled = (deck?.cards ?? []).filter(c =>
        c.type === "fate" && c.system.temporary && c.system.special === which
      );
      for (const card of spoiled) {
        await card.delete();
        pulled++;
      }
    }
  }

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${label} <strong>lifted</strong>`
      + (pulled ? `, and ${pulled} temporary card out of the fate deck` : "") + `.</p></div>`
  });
  return { key, pulled };
}

/**
 * Tainting N: N Taint cards into a deck the target plays from (core-rules 8). This is how **poison**
 * works, and how disease and corruption do -- the rules have said so since they were written and
 * nothing applied it.
 *
 * `fast` is the whole dial, and it is one word rather than a second mechanic:
 *
 * - **slow** (the default) puts the card in the **discard**, so it comes round at a moment nobody
 *   chose. That is a venom working while you fight.
 * - **fast** puts it in the **hand**, where it resolves at once: 1 damage past armor, and a hand one
 *   card short. That is a dose that drops you now.
 *
 * `flavour` decides which deck, and the rules already set the split: **body** taint (poison,
 * disease) goes in the action deck, **mind** taint (dark magic, horrors) in the skill deck.
 */
/**
 * **A Wound, which is the one card the rules named and nothing ever made.**  **[BUILT 2026-11-07]**
 *
 * Everything else about a Wound has existed for a long time: the card type and its one-field data
 * model, the sheet count, the upright filter that refuses to let one react, the deck limits that
 * exclude it, the tray's own sentence for it, the prune that cannot take it, and a back in the art
 * brief. Two rules in core-rules 8 say when one arrives -- **5 or more damage from a single hit,
 * after armor**, and **dropping to 0 Health** -- and no code path made one, so a mechanic that was
 * finished in seven places did nothing at all.
 *
 * **An NPC cannot be wounded, and the guard for that is the data rather than a type check.**
 * A Wound is a dead card in *your action discard pile*, and core-rules 3 draws NPC intent **one
 * card per type** -- *one for all the goblins*. So an NPC's deck belongs to its species while a
 * Wound belongs to an individual, and putting one in would make hurting a single goblin degrade
 * every goblin on the board. There is nowhere to put it, which is why asking `deckOf` is the whole
 * of the check: a creature with no action discard of its own is a creature that cannot hold one.
 *
 * *Cleave to the Bone* used to move the threshold **for you**, as the attacker, when no creature
 * could hold a Wound. **[RULED 2026-12-13]** It confuses a wounded creature's kind instead
 * (`confuseTheKind`), and the threshold is the same for everybody.
 */
/**
 * **What a critical hit did, drawn rather than assumed.**
 *
 * A Critical doubled and that was the whole of it. Doubling is the right common answer and a poor
 * only answer, because it scales backwards against the defence a critical ought to beat: against
 * four points of armour a doubled Strike of 3 gets **2** through, so the card whose entire purpose
 * is *this one gets through* was flattest exactly where it should have been sharpest.
 *
 * Four of the ten faces still double. The rest apply Exposed, Off Balance or Halted, or draw two
 * others -- all mechanisms the game already had, which is the test a new deck has to pass.
 *
 * **Attacks only.** A Critical on a check or a heal still simply doubles: `FateCardData#apply` is
 * untouched and this is a layer over the attack path. A Lore check that drew *Thrown Off* would
 * be a deck reaching somewhere it has no business.
 *
 * **No deck is no error.** A world built before this deck existed, or a GM who would rather not
 * use it, gets the old behaviour: `doubles` is what the absence of a card means, so the rule
 * degrades to the rule it replaced rather than to nothing.
 *
 * Returns `{ doubles, faces, lines, riders }` -- what the caller needs to total the damage, what
 * to print, and the condition steps to apply **once the damage is done**.
 *
 * **The riders are returned rather than applied, which is the one ordering rule here.** They used
 * to land inside this function, before `resolveAttack` read the target's armour, so *The Weak Spot*
 * stripped the armour off the very hit that found the gap: the card both gave up its doubling and
 * collected the whole benefit immediately, on one target, once. That made the crit deck the only
 * thing in the game that applied a condition before its own damage -- the tray applies a step's
 * `condition` after `resolveAttack` returns, and an arrow's row at `hit` lands at the bottom of it
 * -- so this was an exception nobody had argued for.
 *
 * Landing it afterwards makes the condition faces a **trade** instead of a discount: give up the
 * double now, and the next attack on that target meets no armour. That only became worth drawing
 * when `duration: 1` started meaning *through my next turn* (combat.mjs, `turnJustEnded`); under
 * the old clock the condition expired before the attacker could use it, and the face would have
 * been a gift to whoever moved next.
 */
export async function drawCritEffect(actor) {
  const { deck, discard } = critStacks();
  if (!deck || !discard) return { doubles: true, faces: [], lines: [], riders: [] };

  const faces = [];
  const take = async () => {
    if (!available(deck).length) {
      const back = [...discard.cards.contents].map(c => c.id);
      if (back.length) await move(discard, deck, back);
      await deck.shuffle({ chatNotification: false });
    }
    const [card] = await moveRandom(deck, discard, 1);
    return card ?? null;
  };

  const first = await take();
  if (!first) return { doubles: true, faces: [], lines: [], riders: [] };
  /*
   * **Two others, so it cannot find itself.** One loop rather than a recursion rule, and the same
   * decision the fate deck makes about a Wild: the strange face does not compound.
   */
  if (first.system.draws > 0) {
    for (let i = 0; i < first.system.draws; i++) {
      const next = await take();
      if (!next) break;
      if (next.system.draws > 0) { i--; continue; }
      faces.push(next);
    }
  } else {
    faces.push(first);
  }

  const lines = [];
  const riders = [];
  let doubles = false;
  for (const face of faces) {
    if (face.system.doubles) doubles = true;
    lines.push(`<strong>${face.name}</strong> &mdash; ${face.system.text}`);
    const step = face.system.effect;
    /* A rider is anything the face does that is not arithmetic on this blow: a condition, or one
     * of the gear effects. `effect` is a full step, which the schema chose precisely so a face
     * wanting a different KIND of effect would not need it widened -- and two faces now want one. */
    if (step?.condition || step?.verb) riders.push(step);
  }
  return { doubles, faces, lines, riders };
}

/**
 * **A thrown weapon leaves your hand.**  **[RULED 2026-12-27]** It was thrown every turn and still
 * held, which arrows get away with because nobody counts arrows -- but a thrown weapon *is* the
 * weapon. So a thrown one goes out of use, and a Ready takes it back up (it is put among the
 * things you carry rather than tracked to a square). **A Brace is the exception**: a Light knife
 * is one of several you carry, uncounted like arrows, so the Dagger throws as it was measured. A
 * consumable is spent by its own rule and is not this.
 */
export function leavesTheHand(item) {
  const tags = item?.system?.tags;
  return item?.type === "item" && !!tags?.has?.("thrown") && !tags.has("brace") && !tags.has("consumable");
}
export async function throwAway(actor, items = []) {
  const gone = items.filter((item, n) => item && items.indexOf(item) === n && leavesTheHand(item)
    && actor?.items?.get?.(item.id));
  if (!gone.length) return [];
  await actor.updateEmbeddedDocuments("Item", gone.map(item => ({ _id: item.id, "system.equipped": false })));
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p>${gone.map(i => i.name).join(" and ")} `
      + `${gone.length > 1 ? "are" : "is"} thrown and out of ${actor.name}'s hand: a \u21c4 Ready takes `
      + `${gone.length > 1 ? "each" : "it"} back up.</p></div>` });
  return gone;
}

/**
 * **A Kite Shield's Block against a ranged hit.**  **[RULED 2026-12-26]** It prints *Defend 3 against
 * Ranged* on a Defend 2, so against a ranged hit its Block and its Block reaction count one more.
 */
export function rangedGuard(item, ranged) {
  return ranged && item?.name === "Kite Shield" ? 1 : 0;
}

/**
 * **The item a Parry or a Block reads: the best one in hand.**  **[FIXED 2026-12-27]** It was the
 * first equipped item with a Defend line, so a dagger held ahead of a sword parried for the dagger
 * and a buckler ahead of a tower shield blocked for the buckler. A tie keeps the first, so the
 * order a player equipped things still decides between equals.
 */
export function bestDefender(equipped, rule = {}, ranged = false) {
  let best = null, bestValue = 0;
  for (const i of equipped ?? []) {
    const value = i.system?.verbs?.defend?.value ?? 0;
    if (value <= 0 || (rule.needsTag && !i.system.tags?.has?.(rule.needsTag))) continue;
    const worth = value + rangedGuard(i, ranged);
    if (worth > bestValue) { best = i; bestValue = worth; }
  }
  return best;
}

/**
 * **The Eternal God's gift.**  **[RULED 2026-12-26]** His miracles cast on a brother or sister in
 * faith -- another character who holds Solidarity -- keep their preparation. Read off the gift's
 * slate rather than the node (ruled 2026-12-27), and it answers with that slate so the chat can
 * name it; false when it does not apply.
 */
export function solidarity(actor, slate, targets = []) {
  const gift = ruleSlate(actor, "solidarity");
  if (!gift || slate?.system?.source !== "The Eternal God") return false;
  return targets.some(t => (t?.actor ?? t) !== actor && ruleSlate(t?.actor ?? t, "solidarity")) ? gift : false;
}

/**
 * **The Purple's obedience.**  **[RULED 2026-12-26]** The first miracle you cast each fight gives
 * you 1 Body Taint: a god's price is paid in the body (`taintFlavour`).
 */
export async function purpleTaste(actor, slate) {
  const fight = globalThis.game?.combat;
  const vow = ruleSlate(actor, "firstMiracleTaints");
  if (!fight?.started || !vow || slate?.system?.kind !== "miracle") return false;
  if (actor.getFlag?.("cardrpg", "purpleTaste") === fight.id) return false;
  await actor.setFlag("cardrpg", "purpleTaste", fight.id);
  await resolveTaint(actor, { amount: 1, target: actor, flavour: "body", source: vow.name });
  return true;
}

export async function resolveTaint(actor,
  /* `quiet` is for a price rather than an effect: `payToCast` says what a cast cost in one line of
   * its own, and a second message announcing Tainting on the caster would read as the spell having
   * gone off on them. The cards, the pile and the flavour are still this function's business. */
  { amount = 1, target, flavour = "body", fast = false, source = "", school = "", quiet = false,
    bound = false }) {
  if (!target) return null;
  /* [RULED 2026-12-31] The Cup Passes: Taint dealt to an ally beside a priest of the Purple is the
   * priest's. Asked first, so every check below is the priest's. */
  const bearer = bound ? null : cupBearer(target, actor);
  if (bearer) {
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: bearer }),
      content: `<div class="cardrpg"><p><strong>${bearer.name}</strong> takes the Taint meant for `
        + `<strong>${target.name}</strong> (<em>${ruleName("cupPasses")}</em>).</p></div>` });
    target = bearer;
  }
  // Taint has an effect only when the card is drawn.
  fast = false;
  if (target.type==="npc" && flavour==="body" && !await (await import("./decks/stacks.mjs")).privateDeck(target)) return null;
  const which = flavour === "mind" ? "skillDiscard" : "actionDiscard";
  const stack = deckOf(target, which);
  if (!stack && !(target.type==="npc" && flavour==="mind")) {
    ui.notifications.warn(`${target.name} has no ${which} to be tainted in.`);
    return null;
  }

  const n = Math.max(1, amount);
  /*
   * **The family is stamped now, because now is the only time the school is in hand.** A spell's
   * card says *Grave Chill* and the school is *Necromancy*. The school first, then
   * the thing's own name, then whoever dealt it -- which is how a Goblin Shaman's dose is
   * recognised when the card it played was only called *Rattle*.
   */
  const affliction = afflictionKeyFor(school, source, actor?.name);
  const extra=target.getFlag?.("cardrpg","intruders")??[];
  const before=target.type==="character" ? (target.system.taint?.total??0)
    : allStacks(target).flatMap(d=>available(d)).filter(c=>c.type==="taint").length+extra.filter(c=>c.type==="taint").length;
  if (target.type==="npc" && flavour==="mind") {
    await target.setFlag("cardrpg","intruders",[...extra,...Array.from({length:n},()=>({
      id:foundry.utils.randomID(),type:"taint",name:"Mind Taint",bound,source
    }))]);
  } else await stack.createEmbeddedDocuments("Card",
    Array.from({ length: n }, () =>
      harmCardData("taint", { source: source || actor?.name || "", flavour, affliction, bound })));

  const dealt = 0;
  if (!quiet) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong>: Tainting <strong>${n}</strong> `
        + `&mdash; ${n} ${flavour} Taint into the ${fast ? "hand" : "discard"}`
        + (dealt ? `, resolving at once for <strong>${dealt}</strong> past armour` : "")
        + `.</p></div>`
    });
  }
  if (before !== null && before + n >= CARDRPG.defaults.afflictedAt &&
      !target.system.conditions.some(c=>c.key==="signsOfCorruption")) {
    await target.update({"system.conditions":[...target.system.toObject().conditions,{key:"signsOfCorruption"}]});
    await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:target}),
      content:"<p>Signs of Corruption appear. They remain until healed.</p>"});
  }
  return { amount: n, flavour, fast, dealt };
}

/**
 * **A formula's price in your head: bound Taint, paid when it is learned.**  **[BUILT 2026-12-13]**
 *
 * Necromancy's price (way-cards 3.4): *every formula costs a bound Taint (mind) card, permanently
 * -- a hole in the deck you play from that no cure lifts*. Counted against what is already bound to
 * this formula, so Character Repair re-granting a lost slate does not charge twice. Into the skill
 * discard, as any slow mind Taint goes, and through `resolveTaint`, so the third one adds
 * Signs of Corruption like any other.
 */
export async function bindTaintFor(actor, spell) {
  const n = spell?.bindsTaint ?? 0;
  if (!actor || n <= 0) return 0;
  const held = allStacks(actor).flatMap(stack => stack.cards.contents)
    .filter(card => card.type === "taint" && card.system.bound && card.system.source === spell.name).length;
  const owed = n - held;
  if (owed <= 0) return 0;
  const paid = await resolveTaint(actor, { amount: owed, target: actor, flavour: "mind",
    source: spell.name, school: spell.source ?? "", quiet: true, bound: true });
  if (!paid) return 0;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> learns <em>${spell.name}</em>, `
      + `and pays for it: ${owed} bound Taint (mind), which no cure lifts.</p></div>`
  });
  return owed;
}

/**
 * Fear N: N Fear cards into the target's action deck (core-rules 8).  **[BUILT 2026-11-08]**
 *
 * **The same two dials as Tainting, because it is the same mechanism:** how many, and which pile.
 * Slow puts them in the discard, where they come round at a moment nobody chose; fast puts them
 * straight into the hand, where they resolve at once and move you now. A shriek is fast and a
 * haunting is slow, and those are the same card in a different pile.
 *
 * **Dealt by a keyword and not by a card**, which is also Tainting's model: core-rules 8 says you
 * gain Fear from sources with `terrify`, the source says how much, and this is the GM's tool for
 * saying it. That is why nothing new went into the card pools to carry it -- `terrify` already
 * exists as a capability, the Goblin Shaman already has it, and a second vocabulary entry for the
 * same idea would be the dropdown-only value this project keeps digging out of its own history.
 *
 * **Action deck only.** A Fear card moves you, and the skill deck is not drawn in a fight. Mind
 * Taint can live in the skill deck because damage does not care where you are standing; this does.
 */
/**
 * **How many cards actually land, once the figure has shrugged off what it can.**
 * **[BUILT 2026-12-05]**
 *
 * `Math.max(1, amount)` is written in the three routines that deal an intruder by an amount --
 * Fear, Doubt and the shared one behind Rage, Compulsion and Confusion -- and a rule about *fewer
 * cards* has to reach all three or it is a rule about whichever one somebody remembered. So the
 * floor and the shrug are one line, asked in one place.
 *
 * **Zero is a real answer**, which is what `Math.max(1, ...)` exists to forbid for an amount: a
 * dose of nothing is a mistake in content, and a dose of one that a feature refuses is the feature
 * working. The floor is applied first and the shrug after it, so the two rules do not fight.
 */
function dosesOf(target, kind, amount, dealer = null) {
  const asked = Math.max(1, amount);
  /* [RULED 2026-12-31] The Empty Cell takes one card off a mind's dose another figure deals. */
  const cell = steadyMind(target, dealer, kind);
  const shrugged = steeledAgainst(target?.items, kind) + cell;
  return { asked, shrugged, n: Math.max(0, asked - shrugged), why: cell ? ruleName("emptyCell") : "" };
}

/** The line a refused intruder prints, because nothing happening needs saying out loud. */
async function sayShrugged(actor, target, what, why = "") {
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${what} &mdash; `
      + `<strong>shrugged off</strong>${why ? ` (<em>${why}</em>)` : ""}. No card is dealt.</p></div>`
  });
}

export async function resolveFear(actor, { amount = 1, target, fast = false, source = "" }) {
  if (!target) return null;
  const which = intruderStack("fear", fast);
  const stack = deckOf(target, which);
  if (!stack) {
    ui.notifications.warn(`${target.name} has no ${which} to be frightened into.`);
    return null;
  }

  const { n, shrugged, why } = dosesOf(target, "fear", amount, actor);
  if (!n) {
    await sayShrugged(actor, target, `Fear ${shrugged === 1 ? "1" : shrugged}`, why);
    return { amount: 0, fast, shrugged };
  }
  const made = await stack.createEmbeddedDocuments("Card",
    Array.from({ length: n }, () => harmCardData("fear", { source })));

  /*
   * Fast fear resolves on arrival, for the reason fast Taint does: the card's own text fires "when
   * drawn", and a card put into a hand was never drawn. Resolving it here keeps that text true
   * instead of adding a case to it. Each one moves you a square and then goes to the discard, so
   * two doses are two squares -- and the second is measured from where the first one left you.
   */
  let moved = 0;
  if (fast) {
    for (const card of made) {
      await applyFear(target, card);
      /* Spent the moment it resolves, and out of the game rather than into the discard: core-rules
       * 8 gives Fear no removal line because it needs none. */
      await removeCard(target, card);
      moved++;
    }
  }

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: Fear <strong>${n}</strong> `
      + `&mdash; ${n} into the ${fast ? "hand" : "discard"}`
      + (moved ? `, resolving at once` : "")
      + `.</p></div>`
  });
  return { amount: n, fast, moved };
}

/**
 * Doubt N: N Doubt cards into the target's skill deck (core-rules 8).  **[BUILT 2026-11-08]**
 *
 * **Fear's other half, under the same keyword.** `terrify` deals both, and which one depends on
 * what the source attacks: a shriek puts Fear in your legs, a thing you cannot unsee puts Doubt in
 * your head. That is the split `tainting` already draws between body and mind, read on a different
 * pair of decks -- and it is the reason neither needed a keyword of its own.
 *
 * **It has no effect, and that is deliberate.** A Doubt does nothing when drawn: it is dead, it
 * takes one of four slots, and it goes when the scene does. What makes it expensive is the deck it
 * is in. The action deck launders itself every Catch Breath; the skill discard comes back only on a
 * rest (skill-rules 1), so a dose bought here is paid for across a session rather than a fight.
 */
async function moveRandomSkill(target,playable) {
  const {discardSkillCards}=await import("./decks.mjs");
  const card=playable[Math.floor(Math.random()*playable.length)];
  await discardSkillCards(target,[card.id]);
}

export async function resolveDoubt(actor, { amount = 1, target, fast = false, source = "" }) {
  if (!target) return null;
  const which = intruderStack("doubt", fast);
  const stack = deckOf(target, which);
  if (!stack && target.type!=="npc") {
    ui.notifications.warn(`${target.name} has no ${which} to be shaken in.`);
    return null;
  }

  const { n, shrugged, why } = dosesOf(target, "doubt", amount, actor);
  if (!n) {
    await sayShrugged(actor, target, "Doubt", why);
    return { amount: 0, fast, shrugged };
  }
  if (target.type==="npc") {
    const extra=target.getFlag("cardrpg","intruders")??[];
    await target.setFlag("cardrpg","intruders",[...extra,...Array.from({length:n},()=>({
      id:foundry.utils.randomID(),type:"doubt",name:"Doubt",fast,source
    }))]);
    if (fast) await (await import("./challenges/saves.mjs")).monsterHand(target);
  } else for (let i=0;i<n;i++) {
    let destination=stack;
    if (fast && stack.cards.size>=target.system.skillHandSize.max) {
      const playable=stack.cards.filter(c=>c.type==="skill");
      if (playable.length) await moveRandomSkill(target,playable);
      else destination=deckOf(target,"skillDiscard");
    }
    await destination.createEmbeddedDocuments("Card",[harmCardData("doubt",{source})]);
  }

  /*
   * Nothing resolves on arrival, fast or slow, because a Doubt has nothing to resolve. `fast` still
   * means something: it puts the card in the hand the player is holding NOW, which costs them this
   * scene instead of a later one.
   */
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: Doubt <strong>${n}</strong> `
      + `&mdash; ${n} into the skill ${fast ? "hand" : "discard"}.</p></div>`
  });
  return { amount: n, fast };
}

/**
 * One routine for every intruder that has nothing to resolve on arrival.  **[BUILT 2026-11-08]**
 *
 * Rage, Compulsion and Confusion differ in what they do when they are DRAWN, which is the table's
 * business in decks.mjs, and not at all in how they are dealt: N cards of one kind into the stack
 * the table names, slow into the discard or fast into the hand. So they share this, and each gets a
 * named wrapper below for the GM to call -- the wrappers are one line each because the difference
 * between them is genuinely one word.
 *
 * Fear and Taint keep their own routines because they resolve on arrival when dealt fast, and that
 * is a real difference rather than a parameter.
 */
async function dealIntruder(actor, kind, { amount = 1, target, fast = false, source = "" }) {
  if (!target) return null;
  const which = intruderStack(kind, fast);
  const stack = deckOf(target, which);
  if (!stack) {
    ui.notifications.warn(`${target.name} has no ${which} for a ${kind}.`);
    return null;
  }

  const { n, shrugged, why } = dosesOf(target, kind, amount, actor);
  /* Named by the builder, so the capitalisation rule is in one place rather than two. */
  if (!n) {
    await sayShrugged(actor, target, harmCardData(kind, { source }).name, why);
    return { amount: 0, fast, kind, shrugged };
  }
  const made = Array.from({ length: n }, () => harmCardData(kind, { source }));
  const name = made[0].name;
  await stack.createEmbeddedDocuments("Card", made);

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${name} `
      + `<strong>${n}</strong> &mdash; ${n} into the ${fast ? "hand" : "discard"}.</p></div>`
  });
  return { amount: n, fast, kind };
}

/** Rage N: strikes the nearest ally within reach when drawn (core-rules 8). */
export async function resolveRage(actor, options) {
  return dealIntruder(actor, "rage", options);
}

/** Compulsion N: dead cards that also forbid Catch Breath while held (core-rules 8). */
export async function resolveCompulsion(actor, options) {
  return dealIntruder(actor, "compulsion", options);
}

/**
 * Confusion N: into an NPC **type's** deck, where it will be drawn as that type's intent.
 *
 * The target is the type rather than the individual, and that is the point: core-rules 3 draws
 * intent one card per type, so this is the one thing you can put in a monster's deck that the
 * sharing does not ruin. A Wound could not go there because a wound belongs to a body; a plan
 * belongs to a species.
 */
export async function resolveConfusion(actor, options) {
  return dealIntruder(actor, "confusion", options);
}

/**
 * **One Confusion into a creature's KIND's deck**, for *Cleave to the Bone*.  **[RULED 2026-12-13]**
 *
 * Not `resolveConfusion`, for two reasons. That deals into a discard, and a creature's discard
 * comes back only when its deck runs out, so a Confusion there would wait out the fight; this goes
 * into the deck it draws from. And the wounded individual has just stepped onto a deck of its own
 * (`privateDeck`), so its kind's deck is the base actor's, which is the one the rest of the
 * species still shares.
 */
export async function confuseTheKind(actor, taker) {
  const kind = taker?.isToken ? (taker.token?.baseActor ?? null) : taker;
  const deck = kind ? deckOf(kind, "action") : null;
  if (!deck) return false;
  const { n } = dosesOf(kind, "confusion", 1);
  if (!n) {
    await sayShrugged(actor, kind, harmCardData("confusion").name);
    return false;
  }
  await deck.createEmbeddedDocuments("Card",
    [harmCardData("confusion", { source: "Cleave to the Bone" })]);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${kind.system.kind || kind.name}</strong> loses `
      + "the thread: <strong>Confusion 1</strong> into its deck (<em>Cleave to the Bone</em>).</p>"
      + "</div>"
  });
  return true;
}

/**
 * Hex N: N permanent **Miss** cards into the target's fate deck (core-rules 6).
 *
 * **It is not a new kind of card, and finding that out is most of what this is.** The fate deck has
 * no hand and no slots, so nothing in it can be *dead* -- an intruder there has to be a fate card
 * with a bad face, and the game already has one: a Miss, which makes the action do nothing and then
 * reshuffles, so it stays. `addFateCards` has dealt them since the fate deck was built.
 *
 * The fate deck has also had a priced intruder in it the whole time. Shadow Magic's entire cost is
 * *a Wild card per cast, until you sleep* (core-rules 6), which is this mechanism bought
 * willingly. A Hex is that transaction with the consent removed, and it needed no new vocabulary,
 * no new subtype and no new resolution path -- only a name for the GM to call it by.
 */
export async function resolveHex(actor, { amount = 1, target, source = "a hex" } = {}) {
  if (!target) return null;
  const n = Math.max(1, amount);
  // The source is what makes it liftable: a dealt Miss has one and the deck's own Miss does not.
  const made = await addFate(target, { special: "miss", count: n, temporary: false, source });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: Hex <strong>${n}</strong> `
      + `&mdash; ${made} permanent Miss ${made === 1 ? "card" : "cards"} shuffled into the fate `
      + `deck. Only a cure or an Unbinding takes one out.</p></div>`
  });
  return { amount: made };
}

/* -------------------------------------------- */
/*  Permanent injuries                         */
/* -------------------------------------------- */

/**
 * **A Cleansing: the one thing that takes Taint back out.**  **[BUILT 2026-11-24]**
 *
 * core-rules 8 names two ways Taint leaves -- *a cure: priest magic, a rare potion or a special
 * item* and *a **Cleansing**: a downtime challenge (Lore, Progress 4) with a healer or a temple* --
 * and **neither had an engine path**. So Taint only ever accumulated: it survives rests by rule,
 * and nothing in the game could remove one card of it. A character three Taint deep was Afflicted
 * for the rest of the campaign, which is not the rule, it is the absence of one.
 *
 * `liftInjury` is the shape this follows and the reason it is shaped that way: **the challenge is
 * played at the table and this is what happens when it is won.** Challenges are not in the engine
 * -- a GM runs the Progress and Pressure tracks -- so what the engine owes the arrangement is the
 * part a human would get wrong: finding every card, in whichever pile it drifted to, and leaving
 * the bound ones alone.
 *
 * **Bound Taint is the exception and it is now a live one.** *Taint an obligation put in your deck
 * is not a sickness, and neither a cure nor Cleansing lifts it* -- the `bound` flag has carried
 * that sentence since it was written and nothing read it, because the thing it was an exception to
 * did not exist. It does now, so the flag means what it says.
 *
 * **Everything by default, because the rules put no number on it.** A Cleansing is a downtime
 * challenge with Pressure 4 against a cure that is a potion; what it buys is being clean. An
 * `amount` is there for a partial -- a cure, which is the other road and takes what it takes.
 *
 * @param {Actor} actor
 * @param {object} [opts]
 * @param {number|null} [opts.amount] How many to take; null is all of them.
 * @param {string} [opts.how] What did it, for the line -- a Cleansing, or the cure that was drunk.
 * @returns {Promise<{taken: number, bound: number}>}
 */
export async function resolveCleansing(actor, { amount = null, how = "a Cleansing" } = {}) {
  if (!actor) return { taken: 0, bound: 0 };

  /* Every pile, because Taint travels: it is dealt into a discard, swept into the deck at the end
   * of a fight and drawn into a hand after that. One pile would find about a third of it. */
  const found = [];
  let bound = 0;
  for (const stack of allStacks(actor)) {
    // Dealt cards have a drawn home record. Cleanse the active copy once.
    for (const card of available(stack)) {
      if (card.type !== "taint") continue;
      if (card.system.bound) { bound++; continue; }
      found.push(card);
    }
  }

  const extras=actor.type==="npc" ? actor.getFlag("cardrpg","intruders")??[] : [];
  for (const card of extras) {
    if (card.type!=="taint") continue;
    if (card.bound) bound++;
    else found.push(card);
  }
  const take = amount === null ? found.length : Math.max(0, Math.min(amount, found.length));
  if (amount !== null) for (let i=0;i<take;i++) {
    const j=i+Math.floor(Math.random()*(found.length-i));
    [found[i],found[j]]=[found[j],found[i]];
  }
  const chosen=found.slice(0,take);
  for (const card of chosen) if (!extras.includes(card)) await removeCard(actor,card);
  if (chosen.some(c=>extras.includes(c))) {
    await actor.setFlag("cardrpg","intruders",extras.filter(c=>!chosen.includes(c)));
  }
  // A full Cleansing heals the sign even when bound Taint remains.
  if (amount === null && actor.system.conditions?.some(c=>c.key==="signsOfCorruption")) {
    await actor.update({"system.conditions":actor.system.toObject().conditions.filter(c=>c.key!=="signsOfCorruption")});
  }

  /*
   * Said even when it took nothing, because *there was none to take* and *the ritual did not work*
   * are the same silence otherwise -- and the bound count is the half a player most needs, since
   * it is the one number a second Cleansing will not change.
   */
  const left = bound
    ? ` <strong>${bound}</strong> bound Taint stay${bound === 1 ? "s" : ""}: an obligation put `
      + "it there, and only what the obligation names takes it back."
    : "";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> is cleansed by ${how}: `
      + (take
        ? `<strong>${take}</strong> Taint out of the decks.`
        : "there was none a cleansing could reach.")
      + `${left}</p></div>`
  });
  return { taken: take, bound };
}

/**
 * Put a named injury on a character, with its cap and its teeth.
 *
 * **The teeth are the interesting part.** Five of the fourteen injuries own **intruder cards**
 * and one owns a **permanent Miss**, and dealing those is what makes a permanent condition
 * something that happens to you rather than a number you subtract. It is also how a curse comes
 * to be enforced at all: equipment.md 11 has an `[OPEN]` saying nothing in the engine can make
 * you keep a curse's bargain, and a bargain written as a card in your deck keeps itself.
 *
 * Everything dealt here carries the injury's name as its `source`, which is the only reason
 * `liftInjury` can take back exactly what was dealt and nothing else.
 */
export async function applyInjury(actor, which, { cause = "", healsIn = 0, target = actor } = {}) {
  const def = typeof which === "string" ? INJURIES.find(i => i.name === which) : which;
  if (!def || !target) {
    ui.notifications.warn(`No injury named "${which}".`);
    return null;
  }
  if (!roomForInjury(target, def.category)) {
    const cat = CARDRPG.injuryCategories[def.category];
    const label = game.i18n.localize(cat.label);
    ui.notifications.warn(`${target.name} already carries ${cat.cap} ${label}. That is the cap.`);
    return null;
  }

  const doc = slateData(def, "injury");
  const [slate] = await target.createEmbeddedDocuments("Item", [{
    ...doc,
    system: { ...doc.system, category: def.category, healsIn, cause }
  }]);

  if (def.takes?.fateMiss) {
    await resolveHex(actor, { amount: def.takes.fateMiss, target, source: def.name });
  }
  if (def.intruder?.kind) {
    await dealIntruder(actor, def.intruder.kind, {
      amount: def.intruder.amount ?? 1, target, source: def.name
    });
  }

  const ritual = slate.system.liftedBy;
  const lasts = healsIn ? `Heals after ${healsIn} days of rest.` : "<strong>Permanent.</strong>";
  const lift = ritual ? `Lifted by a ${ritual}.` : "No ritual lifts it.";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: `
      + `<strong>${def.name}</strong> &mdash; ${slate.system.text}</p>`
      + `<p>${lasts} ${lift}</p></div>`
  });
  return slate;
}

/**
 * Lift an injury, which is what a completed ritual does.
 *
 * A recipe Challenge records the result on the board. The GM chooses which eligible injury to
 * lift after success. This takes back the cards that injury dealt.
 *
 * **A permanent obligation refuses, and that refusal is the point.** Bound Taint has had this asymmetry
 * since it was written -- *neither a cure nor Cleansing lifts it; the obligation names the one
 * thing that does* -- and it is what keeps four rituals from turning into a laundry service. A
 * `ritual` of `null` in config is how a category says so, and this is the line that reads it.
 */
export async function liftInjury(actor, injury) {
  if (!actor || injury?.type !== "injury") return false;
  const ritual = injury.system.liftedBy;
  /*
   * **A lasting injury heals on its own, and the category has nothing to say about it.**
   *
   * Only a **permanent** injury needs a ritual, and this guard used to ask the category alone --
   * which meant a *lasting* obligation could never be removed by anything at all. It would have
   * sat on the sheet past its fourteen days of rest, refusing, because the one path that takes
   * cards back out was gated on a question about permanence it never asked.
   *
   * This is also the only removal path there is, deliberately: whatever the reason an injury
   * leaves, the cards it dealt have to leave with it, and one exit is how that stays true.
   */
  if (injury.system.permanent && !ritual) {
    ui.notifications.warn(`${injury.name} is a permanent obligation: no ritual lifts it. `
      + "The one who is owed says what does.");
    return false;
  }
  const how = ritual && injury.system.permanent
    ? ritual
    : `${injury.system.healsIn} days of rest`;

  // The intruder cards it owns, wherever they ended up: hand, discard or deck.
  let pulled = 0;
  const kind = injury.system.intruder?.kind;
  if (kind) {
    for (const stack of allStacks(actor)) {
      for (const card of [...(stack?.cards ?? [])]) {
        if (card.type !== kind || card.system.source !== injury.name) continue;
        await removeCard(actor, card);
        pulled++;
      }
    }
  }

  // And the permanent Misses, which is why a fate card carries a source at all.
  let unhexed = 0;
  if (injury.system.takes?.fateMiss) {
    for (const stack of [deckOf(actor, "fate"), deckOf(actor, "fateDiscard")]) {
      for (const card of [...(stack?.cards ?? [])]) {
        if (card.system.source !== injury.name) continue;
        await card.delete();
        unhexed++;
      }
    }
  }

  const name = injury.name;
  await injury.delete();
  const cards = pulled ? ` ${pulled} ${kind} card${pulled === 1 ? "" : "s"} gone.` : "";
  const misses = unhexed ? ` ${unhexed} Miss gone from the fate deck.` : "";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong>: `
      + `<strong>${how}</strong> lifts <strong>${name}</strong>.${cards}${misses}</p></div>`
  });
  return true;
}

/**
 * Corrode N: take N off the target's armor until it is repaired (core-rules 8).
 *
 * It eats the equipped body slate rather than the actor's armor number, so the loss follows the
 * armour when it is taken off, and a repair is a reset rather than a guess.
 *
 * **Permanent and cumulative, floored at 0, and it never destroys anything.** What it takes is
 * capped at what is left, so `corroded` cannot pass the printed `armor` and `armorNow` cannot go
 * negative. A breastplate at armour 0 is still a breastplate: it fills its slot, it weighs what it
 * weighed, and `resolveRepair` brings it back. Gear here is **spent, not deleted** -- an item that
 * vanished at 0 would make a 10 g flask of acid the cheapest way to delete 300 g of plate, and
 * would leave the repair skill nothing to repair.
 *
 * `resolveBlunt` is the same routine one printed number over. The two are kept apart because an
 * item can carry an `armor` and a `strike` at once.
 */
export async function resolveCorrode(actor, { amount = 1, target }) {
  if (!target) return null;
  const armour = target.items?.find(i =>
    i.type === "item" && i.system.equipped && i.system.equippedSlot === "body" && i.system.armor > 0
  );
  if (!armour) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> has no armour to eat.</p></div>`
    });
    return null;
  }

  const before = armour.system.armorNow;
  const eaten = Math.min(before, Math.max(1, amount));
  await armour.update({ "system.corroded": (armour.system.corroded ?? 0) + eaten });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${armour.name} armour `
      + `${before} &rarr; <strong>${before - eaten}</strong>, until it is repaired.</p></div>`
  });
  return { item: armour.name, before, now: before - eaten };
}

/**
 * **Which weapon takes it, when more than one is in hand: the best one, and a tie goes to the
 * first.**
 *
 * Armour needed no such rule -- one body slot, one answer -- but hands are not like that: a hero
 * may be holding a sword and an axe, or a sword and a shield that strikes. So this is a rule and
 * not an accident, and it is **automatic**: no prompt, no dialog, nothing to answer mid-attack.
 *
 *  - **The best weapon**, because *weakest* or *random* would let anybody opt out of the effect by
 *    carrying a knife, and an effect you can dodge by owning junk is not an effect. Best means the
 *    highest value it strikes for **now**, so a sword already battered below the axe behind it
 *    stops being the one that takes the next hit.
 *  - **A tie goes to the first**, in the order the actor's own items come in, which is stable
 *    across a session and across clients. `reduce` with a strict `>` is what keeps it there: the
 *    first weapon to hold the highest value is never displaced by a later equal one.
 *
 * It considers what is EQUIPPED and strikes for something: a weapon in a pack is not in the blow's
 * way, and one already battered to 0 has nothing left to take.
 *
 * **It was a prompt for about an hour.** The attacker choosing had an argument -- this is damage
 * being done, and the client resolving the attack is the attacker's -- but a dialog in the middle
 * of resolving a hit is a dialog on every critical, and the answer it was asking for is one a rule
 * can give. A deterministic rule is also a testable one, which a prompt is not.
 */
export function bestWeapon(weapons) {
  return weapons.reduce(
    (best, w) => ((w.system.valueFor("strike") ?? 0) > (best.system.valueFor("strike") ?? 0)
      ? w : best),
    weapons[0] ?? null);
}

/**
 * Blunt N: take N off what the target's weapon strikes for, until it is repaired (core-rules 8).
 *
 * `resolveCorrode` for the other printed number, and everything true of that is true here: the
 * loss lives on the **item**, so it follows the weapon when it changes hands; it is permanent and
 * cumulative; what it takes is capped at what is left, so nothing goes negative; and a weapon at
 * strike 0 is still a weapon. It is a club with no weight behind it until somebody mends it.
 */
export async function resolveBlunt(actor, { amount = 1, target, item = null }) {
  if (!target) return null;
  const weapons = (target.items ?? []).filter(i =>
    usableEquipment(i) && (i.system.valueFor?.("strike") ?? 0) > 0);
  const weapon = item ?? bestWeapon(weapons);
  if (!weapon) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> has nothing in hand `
        + `left to blunt.</p></div>`
    });
    return null;
  }

  const before = weapon.system.valueFor("strike");
  const taken = Math.min(before, Math.max(1, amount));
  await weapon.update({ "system.blunted": (weapon.system.blunted ?? 0) + taken });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    /* `tableName`, not `name`: a chat line is baked by one client and read by everybody, so an
     * unidentified weapon has to announce itself as what the table can see. See `tableName`. */
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${weapon.system.tableName} strikes for `
      + `${before} &rarr; <strong>${before - taken}</strong>, until it is repaired.</p></div>`
  });
  return { item: weapon.name, before, now: before - taken };
}

/**
 * **The effects a step can carry that are not conditions**, behind one name, because callers keep
 * arriving: a card half played from the tray, a critical's rider inside `resolveAttack`, and now a
 * weapon's own `rider` and a piece of ammunition's `shot`.
 *
 * One mapping rather than four switches. The alternative was a `case` list in the tray and an `if`
 * chain in the resolver -- the same decision written twice, drifting the moment a third effect
 * arrives, which is this project's commonest defect in its original form.
 *
 * **Tainting joined it on 2026-12-02 and that is why the name no longer says gear.** It was the
 * tray's own `case`, which made the tray the only thing in the game that could put Taint in a
 * deck: `resolveAttack`'s rider block read `shot.condition` and nothing else, so **an arrow with a
 * tainting step did nothing at all** -- the field was declared, the content could express it, and
 * the one path that fires on a hit did not look. Moving it here gives the tray one fewer branch
 * and gives a hit three effects instead of two. (That block is gone now: an arrow's step is a
 * trigger row, and the runner has always dispatched both doors.)
 *
 * `fast` is read off the step's prose, which is where the two doses are written: *fast* means the
 * card goes into the hand rather than the discard, so it costs the turn you are in rather than the
 * next time round. That reading was the tray's and it travels with the rule.
 */
export async function resolveGearEffect(actor, { step, target, source = "", school = "" }) {
  const amount = step.param ?? 1;
  if (step.verb === "corrode") return resolveCorrode(actor, { amount, target });
  if (step.verb === "blunt") return resolveBlunt(actor, { amount, target });
  /* [RULED 2026-12-26] A gear row that heals: The Hungry Blade on a kill. Flat, as a potion is. */
  if (step.verb === "heal") return resolveHeal(actor, { amount, target, source, flat: true });
  if (step.verb === "tainting") {
    return resolveTaint(actor, {
      amount, target, fast: /fast/i.test(step.text ?? ""), source, school
    });
  }
  return null;
}

/**
 * Repair N: put N back on one item, which is what Corrode and Blunt had no inverse for.
 *
 * **It was promised in prose for a long time before anything could do it.** A Repair Kit and a
 * Smith's Hammer both grant *armour and its repair*; The Mended Seam is a ritual to *repair one
 * item overnight, including corroded armour*; and that ritual's own `needs` line read *repairing an
 * item, which Corrode has no inverse for*. Three pieces of content describing a mechanism, and the
 * mechanism was the missing half.
 *
 * **[2026-11-09] And a repair is an ACTION rather than downtime** (core-rules 8), so this is
 * reached in play. The two tools stopped promising a flat point overnight when that changed: what
 * they are for is the check, which is what their `bonus` was always describing.
 *
 * Armour first, then the strike, because a character who has had both eaten wants the defence
 * back before the damage -- and because one call per point keeps *clears 1* meaning one thing.
 * Returns what moved, or null when there was nothing to mend.
 */
export async function resolveRepair(actor, { item, amount = 1, which = "" } = {}) {
  if (!item) return null;
  const take = (field, printed, now) => {
    const spent = item.system[field] ?? 0;
    if (!spent) return null;
    const back = Math.min(spent, Math.max(1, amount));
    return { field, back, from: now, to: now + back, printed };
  };
  const armour = which === "blunted" ? null
    : take("corroded", item.system.armor ?? 0, item.system.armorNow ?? 0);
  const edge = which === "corroded" || armour ? null
    : take("blunted", item.system.verbs?.strike?.value ?? 0, item.system.valueFor?.("strike") ?? 0);
  const fix = armour ?? edge;
  if (!fix) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${item.name}</strong> has nothing wrong with `
        + `it.</p></div>`
    });
    return null;
  }

  await item.update({ [`system.${fix.field}`]: (item.system[fix.field] ?? 0) - fix.back });
  const what = fix.field === "corroded" ? "armor" : "strike";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> mends <strong>${item.name}`
      + `</strong>: ${what} ${fix.from} &rarr; <strong>${fix.to}</strong>`
      + `${fix.to >= fix.printed ? ", as it was printed" : ""}.</p></div>`
  });
  return { item: item.name, ...fix };
}

/** Repair consumes an approach card. A paid success restores one point. */
export async function resolveRepairCheck(actor,{item,dc=CARDRPG.difficulties.normal}={}) {
  if (!actor || !item?.system?.needsRepair || item.parent?.id!==actor.id) return null;
  const gm=game.users.activeGM;
  if (!gm) return ui.notifications.warn("Connect a GM to start a repair.");
  if (!gm.isSelf) return gm.query("cardrpg.repairRequest",{actor:actor.id,item:item.id},{timeout:120000});
  const {chooseCast}=await import("./challenges/gm.mjs");
  const {staged}=await import("./challenges/runtime.mjs");
  const objective="Repair "+item.name;
  return chooseCast({objective,allowed:0,consequence:"The damage remains.",
    stages:[{goal:objective,deck:"fixed/"+JSON.stringify({lore:dc-1,wits:dc}),modifier:0}]},
    [actor.id],null,{pause:staged()?.id,repair:{owner:actor.id,item:item.id}});
}

/**
 * The condition a Shake Off reaches: the **last** shakeable one put on the target, narrowed to
 * `only` when the card names one (rules review B13). `null` when there is nothing to shake.
 *
 * Stored conditions keep the order they landed in, and a re-application renews in place, so the
 * end of the list is the newest. Derived entries (down, Burdened, a tattoo) are never shakeable.
 */
export function lastShakeable(target, only = null) {
  return (target?.system?.activeConditions ?? target?.system?.conditions ?? [])
    .filter(c => CARDRPG.shakeable(c.key) && (!only || c.key === only)).at(-1) ?? null;
}

/**
 * Shake Off N: take N off one condition's duration, and remove it at 0 (core-rules 7).
 *
 * **The last shakeable condition, not a choice** (rules review B13): `lastShakeable` names it and
 * the caller passes its key. What is left over after it ends is lost -- N never carries on to the
 * next condition. Everything else here is arithmetic.
 *
 * A targeted counter -- a spell that answers one named condition and nothing else -- is this with
 * the caller's list already narrowed to one key, so there is no second mechanism for it.
 *
 * @returns {Promise<{key: string, was: number, now: number, gone: boolean}|null>}
 */
export async function resolveShake(actor, { amount = 1, target = actor, key, all = false }) {
  const conditions = (target.system.toObject().conditions ?? []).map(c => ({ ...c }));
  const found = conditions.find(c => c.key === key);
  if (!found || !CARDRPG.shakeable(key)) {
    ui.notifications.warn(`${target.name} has nothing of that kind to shake off.`);
    return null;
  }
  /* [BUILT 2026-12-30] The Terms Are Binding: not by the bound figure's own hand. */
  const bound = bindsOwnRemoval(actor, target, found);
  if (bound) {
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> cannot shake it: <em>${bound}</em>.</p></div>` });
    return null;
  }
  await noteHelp(actor, target, "help shaking a condition");

  const label = game.i18n.localize(CARDRPG.conditions[key]?.label ?? key);
  const was = found.duration ?? 1;
  const now = all ? 0 : Math.max(0, was - Math.max(1, amount));
  const gone = now === 0;

  await target.update({
    "system.conditions": gone ? conditions.filter(c => c !== found)
      : conditions.map(c => (c === found ? { ...c, duration: now } : c))
  });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong>: ${label} `
      + (gone ? "<strong>ends</strong>" : `${was} &rarr; <strong>${now}</strong>`) + `</p></div>`
  });
  return { key, was, now, gone };
}

/**
 * Everything within reach: equipped in a slot that is free to grab from (core-rules 4).
 *
 * Reach is the belt rule and the rules lean on it twice -- a shaft on your belt rides the Strike,
 * and a stopper on your belt answers a hit -- so it is one function rather than the same filter
 * written out wherever something needs grabbing.
 */
/* -------------------------------------------- */
/*  Conjuration and shape                       */
/* -------------------------------------------- */

/** Every creature the roster can produce, by name: what a conjuration or a form may name. */
export function creaturesByName() {
  return new Map(expandRoster(ROSTER, VARIANTS).map(c => [c.name, c]));
}

/** The minor gods by name, which is the other thing a conjuration may name. */
export function godsByName() {
  return new Map(MINOR_GODS.map(g => [g.name, g]));
}

/** Legacy single-creature action. Printed spells use the GM control service before paying. */
export async function resolveConjure(actor, {step}) {
  const name=step.conjure?.creature;
  if (!name || !game.user.isGM || !creaturesByName().has(name)) {
    ui.notifications.warn("Select a named creature with the GM.");
    return false;
  }
  const { pickSquare, squaresBetween } = await import("./board.mjs");
  const point=await pickSquare();
  if (!point || step.range && squaresBetween(actor,point)>step.range) return false;
  const { manifest } = await import("./challenges/control.mjs");
  await manifest(name,point,{source:actor.name,combat:game.combat?.id,planar:false,
    until:step.duration ? game.combat.round+step.duration:null});
  return true;
}

/** The transformations, by name. */
export function transformationsByName() {
  return new Map(TRANSFORMATIONS.map(t => [t.name, t]));
}

/** Every slate the content tables know, by name, with the document type it becomes. */
function slatesByName() {
  const out = new Map();
  for (const [list, type] of [
    [ITEMS, "item"], [NPC_GEAR, "item"], [NATURAL_WEAPONS, "item"], [FEATURES, "feature"]
  ]) {
    for (const entry of list) if (!out.has(entry.name)) out.set(entry.name, { entry, type });
  }
  return out;
}

/**
 * Does one of the player's own slates fall inside a transformation's quarantine?
 *
 * A filter rather than a list, for the same reason the intent pool is a filter: a list would have
 * to be revisited every time somebody writes an item, and **a bird has no hands whatever is in the
 * shop**. `slots`, `tags` and `kinds` select items by what they are; `features` names features,
 * because there are few enough to say.
 */
export function quarantines(filter, slate) {
  const q = filter ?? {};
  if (slate.type === "feature") return (q.features ?? []).includes(slate.name);
  if (slate.type !== "item") return false;
  return (q.slots ?? []).includes(slate.system.slot)
    || (q.tags ?? []).some(t => (slate.system.tags ?? []).includes(t));
}

const FORM_FLAG = "transformation";

/**
 * **Put a transformation on: add its cards, take the player's own away.**
 *
 * The second half is what makes it a transformation rather than a bonus. A form that only adds is
 * a costume -- you become a bird and keep your sword -- so each one names a filter of your own
 * content that goes out of play while you wear it.
 *
 * **Quarantine is movement, not a flag.** A `quarantined` boolean would have to be respected by
 * every place that reads a slate, and there are more than ten of those across combat, grants,
 * resolution, the sheets and the tray; one of them would have been missed, which is the defect
 * this project keeps finding. Taking the slate off the actor makes it unusable everywhere at once
 * with no new reader anywhere, and its data is kept on the actor so that *put back* is literal.
 *
 * What a transformation still does not touch: your **Health** and your **conditions**. A bear that
 * has forgotten it was poisoned is a way out of a condition that no card should hand over free.
 */
export async function resolveShape(actor, { step }) {
  const name = step.shape?.transformation ?? "";
  if (!name) return ui.notifications?.warn("This shape names no transformation.");
  const form = transformationsByName().get(name);
  if (!form) return ui.notifications?.warn(`No transformation called ${name}.`);
  if (actor.getFlag("cardrpg", FORM_FLAG)) {
    return ui.notifications?.warn(`${actor.name} is already transformed. End that one first.`);
  }

  /* --- what it gives. Items and features are slates; cards are dealt below. */
  const known = slatesByName();
  const missing = [...(form.grants?.items ?? []), ...(form.grants?.features ?? [])]
    .filter(n => !known.has(n));
  if (missing.length) {
    return ui.notifications?.error(`${name} grants content that does not exist: ${missing.join(", ")}`);
  }
  const added = [];
  for (const n of [...(form.grants?.items ?? []), ...(form.grants?.features ?? [])]) {
    const src = known.get(n);
    const data = slateData(src.entry, src.type);
    added.push({
      ...data,
      system: { ...data.system, ...(src.type === "item" ? { equipped: true } : {}) },
      flags: { cardrpg: { [FORM_FLAG]: name } }
    });
  }

  /* --- what it takes, which the CARD says rather than the form: the quarantine is a step field so
   *     that it can be ticked in the sheet, and so that a gentler version of the same body can
   *     exist. Kept whole on the actor, because restoring it is the other half. */
  const filter = step.shape?.quarantine ?? {};
  const taken = actor.items.filter(i => quarantines(filter, i));
  const kept = taken.map(i => i.toObject());

  await actor.setFlag("cardrpg", FORM_FLAG, {
    name, until: step.duration ?? null, slates: kept
  });
  if (added.length) await actor.createEmbeddedDocuments("Item", added);
  if (taken.length) {
    await actor.deleteEmbeddedDocuments("Item", taken.map(i => i.id));
  }

  /* --- and the cards, which move rather than being deleted: a card is a document the player owns
   *     and a pile is where this game already puts one it is not using. */
  const moved = await quarantineCards(actor, filter);

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> becomes <em>${name}</em>`
      + `${step.duration ? ` for ${step.duration} round${step.duration === 1 ? "" : "s"}` : ""}.`
      + `${form.blurb ? ` ${form.blurb}` : ""}</p>`
      + `<p>Gained: ${added.length ? added.map(a => a.name).join(", ") : "nothing"}. `
      + `Quarantined: ${[...taken.map(i => i.name), ...moved].join(", ") || "nothing"}.</p>`
      + `<p>Your deck, Health and conditions are your own still. `
      + `End it with <code>game.cardrpg.endTransformation(actor)</code>.</p></div>`
  });
  return true;
}

/** The player's own action cards the step names, moved to the quarantine pile. */
async function quarantineCards(actor, filter) {
  const names = filter.cards ?? [];
  if (!names.length) return [];
  const shelf = deckOf(actor, "quarantine");
  if (!shelf) {
    ui.notifications?.warn("No quarantine pile on this actor; its cards stay in play.");
    return [];
  }
  const moved = [];
  for (const which of ["actionHand", "action"]) {
    const stack = deckOf(actor, which);
    /*
     * **`available`, not `cards`, and `move`, not `pass`.**  **[FIXED 2026-11-28]**
     *
     * A card in hand leaves a **shadow** behind: Foundry keeps the original in its home deck and
     * marks it drawn -- `if (card.isHome && to.type !== "deck") fromUpdate.push({ drawn: true })`.
     * So the action deck always lists the originals of everything the player is holding, and this
     * loop visits the hand first and the deck second.
     *
     * Reading `stack.cards` therefore found each held card **twice**, and the second was not a
     * second copy to quarantine. Three things went wrong with it and only the first was visible:
     * `pass` refuses a drawn card out of a deck **for the whole call**, so a transformation whose
     * list named a card in hand threw and took the whole transformation with it; the shadow was
     * flagged `transformation` before that, and `endTransformation` sweeps the **shelf**, so the
     * flag would have been left on a card that never moved; and it was counted, so the chat card
     * reported a quarantine of two where one card went.
     *
     * `available` is the predicate that answers *is it really there* -- the same one `move`,
     * `topOf` and `moveRandom` use -- so the shadow is not flagged, not counted and not moved.
     */
    const hits = available(stack).filter(c => names.includes(c.name));
    for (const card of hits) {
      await card.setFlag("cardrpg", FORM_FLAG, which);
      moved.push(card.name);
    }
    if (hits.length) await move(stack, shelf, hits.map(c => c.id));
  }
  return moved;
}

/**
 * **Take it off: the added cards go, the quarantined ones come back.**
 *
 * The exact reverse, and written beside its other half on purpose. A mechanism that adds in one
 * place and removes in another is one that will eventually add more than it removes, and what is
 * left behind is a player quietly holding a bird's mouth and their own sword.
 *
 * A quarantined card goes back to the stack it came from, which is why the stack's name was
 * written onto the card rather than assumed: a card taken from a hand belongs in that hand, and
 * putting everything back in the deck would shuffle somebody's turn away.
 */
export async function endTransformation(actor) {
  const worn = actor.getFlag("cardrpg", FORM_FLAG);
  if (!worn) return ui.notifications?.info(`${actor.name} is not transformed.`);

  const added = actor.items.filter(i => i.getFlag("cardrpg", FORM_FLAG));
  if (added.length) await actor.deleteEmbeddedDocuments("Item", added.map(i => i.id));
  if (worn.slates?.length) await actor.createEmbeddedDocuments("Item", worn.slates);

  const shelf = deckOf(actor, "quarantine");
  const returned = [];
  for (const card of [...(shelf?.cards ?? [])]) {
    const home = deckOf(actor, card.getFlag("cardrpg", FORM_FLAG) || "action");
    if (!home) continue;
    returned.push(card.name);
    await card.unsetFlag("cardrpg", FORM_FLAG);
    /* The same door on the way back. The shelf is a pile so `pass` would not have refused it,
     * but one mover means one set of rules about `drawn` and `reserved`. */
    await move(shelf, home, [card.id]);
  }

  await actor.unsetFlag("cardrpg", FORM_FLAG);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> is themselves again`
      + ` (<em>${worn.name}</em> ends).</p>`
      + `<p>Returned: ${[...(worn.slates ?? []).map(s => s.name), ...returned].join(", ")
        || "nothing"}.</p></div>`
  });
  return true;
}

/* -------------------------------------------- */

export function withinReach(actor) {
  return (actor?.items ?? []).filter(i =>
    i.type === "item"
    && i.system.equipped
    && CARDRPG.slots[i.system.equippedSlot]?.freeEquip
  );
}

/** Can this slate be used at all? A value to it, or words saying what using it does. */
export function isUsable(item) {
  const line = item?.system?.verbs?.use;
  return (line?.value ?? null) !== null || !!line?.text;
}

/**
 * Magical ammunition within reach, for a weapon that takes any (core-rules 4).
 *
 * Ordinary ammunition is not here because it is not tracked at all -- a quiver is kilograms and a
 * bow simply works.
 */
export function reachableAmmo(actor, weapon) {
  if (!weapon?.system?.ammo) return [];
  /* A worn quiver puts every shaft you carry within reach, not two (equipment.md 9.11). */
  const reach = new Set(withinReach(actor));
  if (wornQuiver(actor)) {
    for (const i of actor.items) if (i.type === "item" && isShaft(i)) reach.add(i);
  }
  return [...reach].filter(i => i.system.isAmmunition && i.system.suits(weapon));
}

/**
 * Pull the shooter to the target (the Grapnel Bolt). The only thing in the catalogue that moves
 * the person firing, which is why it gets a hook rather than a step: every step targets the target.
 */
async function pullShooterTo(actor, target) {
  const token = actor?.getActiveTokens?.()[0];
  const to = target?.getActiveTokens?.()[0];
  if (!token || !to) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> is pulled to a square `
        + `adjacent to the target. <em>No tokens placed -- the GM moves it.</em></p></div>`
    });
    return;
  }

  const size = canvas.grid.size;
  const squares = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      squares.push({ x: to.x + dx * size, y: to.y + dy * size });
    }
  }
  // You cannot land on anybody: enemies block, and an ally's square is not a square you share.
  const taken = new Set(canvas.tokens.placeables
    .filter(t => t.id !== token.id)
    .map(t => `${t.x},${t.y}`));
  const free = squares.filter(sq => !taken.has(`${sq.x},${sq.y}`));
  if (!free.length) {
    ui.notifications.info("Nowhere adjacent to land -- the line is wasted.");
    return;
  }

  // The nearest free one, so the pull is the shortest trip that gets you there.
  const away = sq => Math.max(Math.abs(sq.x - token.x), Math.abs(sq.y - token.y));
  const best = free.reduce((a, b) => (away(b) < away(a) ? b : a));
  await token.document.update({ x: best.x, y: best.y }, { cardrpgPlaced: true });
}

/* -------------------------------------------- */
/*  Reactions                                   */
/* -------------------------------------------- */

/*
 * **A creature reacts too, out of a budget rather than a hand.**  **[RULED 2026-12-25]**
 *
 * It holds no hand and no stamina, so it cannot pay a card. It pays a **reaction** instead: one a
 * round, one more for an Elite or boss, and one more while its revealed intent holds one back
 * (*Set and Wait*). What it reacts with is its gear, read by the same rules a player's card is:
 * a Parry off anything that defends, a Block off a shield, a Counter off a reach weapon. The
 * doctrine that decides is the player's -- a serious hit, or an arrival -- so nothing new is chosen.
 */
export function creatureReactionBudget(actor) {
  const d = CARDRPG.defaults;
  const id = actor?.system?.decks?.intent;
  const intent = id ? game.cards?.get(id) : null;
  const held = intent?.getFlag?.("cardrpg", "revealed")
    ? intent.cards.contents[0]?.system?.holdsReaction ?? 0 : 0;
  return (d.npcReactions ?? 1) + (actor?.system?.elite ? d.eliteReactions ?? 1 : 0) + held;
}
export function creatureReactionsUsed(actor) {
  const mark = actor?.getFlag?.("cardrpg", "reacted");
  const combat = game.combat;
  return mark && mark.combat === (combat?.id ?? null) && mark.round === (combat?.round ?? 0)
    ? mark.used ?? 0 : 0;
}
function creatureReactions(actor, trigger, { melee = false, off, equipped }) {
  if (creatureReactionsUsed(actor) >= creatureReactionBudget(actor)) return [];
  const options = [];
  for (const [key, rule] of Object.entries(CARDRPG.reactions)) {
    if (rule.spell || rule.trigger !== trigger || off.has(key) || (rule.melee && !melee)) continue;
    if (key === "parry" || key === "block") {
      const item = bestDefender(equipped, rule, !melee);
      const joined = item ? lineExtra(actor, key, item, { needsTag: rule.needsTag, ranged: !melee }) : null;
      if (item) options.push({ key, creature: true, item, joined: joined?.item.name ?? "",
        reduce: item.system.verbs.defend.value + (joined?.value ?? 0) });
    } else if (key === "counter") {
      const item = equipped.find(i => countersWith(i, rule));
      if (item) options.push({ key, creature: true, item, reduce: 0, hits: item.system.verbs.strike.value });
    } else if (key === "bodyguard" && (actor.system.tactics ?? []).includes("bodyguard")) {
      /* [BUILT 2026-12-27] A creature Bodyguard takes the blow that would drop an adjacent ally. */
      options.push({ key, creature: true, reduce: 0 });
    } else if (key === "sidestep" && (actor.system.tactics ?? []).includes("sniper")) {
      /* [BUILT 2026-12-27] A Sniper steps out of reach of whoever arrives next to it. */
      options.push({ key, creature: true, reduce: 0, param: 1 });
    }
  }
  /* The best answer first, because the budget may pay for only one of them. */
  return options.sort((a, b) => (b.reduce ?? 0) - (a.reduce ?? 0));
}
async function spendCreatureReaction(actor, choice) {
  if (!canReact(actor) || actor.system.blockedReactions?.has(choice.key)) return null;
  const used = creatureReactionsUsed(actor);
  if (used >= creatureReactionBudget(actor)) return null;
  await actor.setFlag("cardrpg", "reacted",
    { combat: game.combat?.id ?? null, round: game.combat?.round ?? 0, used: used + 1 });
  return choice;
}

/*
 * A reach weapon, answering with its own Strike line -- the only reaction that deals damage.
 * Both ends of the band matter: long enough to be a reach weapon at all, and still able to
 * hit the square next to you, which is where the enemy has just arrived. A Pike is reach 3
 * from 2, so it cannot; its own card has said "useless adjacent" all along.
 */
function countersWith(item, rule) {
  const strike = item.system.verbs?.strike;
  if ((strike?.value ?? null) === null) return false;
  return (strike.reach ?? 1) >= (rule.needsReach ?? 1) && (strike.reachMin ?? 1) <= 1;
}

/*
 * **The Standing Guard: once a round, a ward that answers a Cast is free.**  **[RULED 2026-12-25]**
 *
 * The Ward Magic Tactic read *one extra reaction each round, usable only to answer a Cast*, and a
 * character has no reactions to count -- every upright card may answer -- so it granted nothing.
 * What it gives now is the price: the first ward against a Cast each round costs **no card and no
 * stamina**. It still spends the preparation, so the Tactic never casts a ward twice.
 */
export const STANDING_GUARD = "The Standing Guard";
export function standingGuardReady(actor) {
  if (!actor?.system?.heldTactics?.some?.(t => t.name === STANDING_GUARD)) return false;
  const mark = actor.getFlag?.("cardrpg", "standingGuard");
  const combat = globalThis.game?.combat;
  return !(mark && mark.combat === (combat?.id ?? null) && mark.round === (combat?.round ?? 0));
}
async function spendStandingGuard(actor, choice) {
  if (!canReact(actor) || actor.system.blockedReactions?.has(choice.key) || !standingGuardReady(actor)) return null;
  const slate = choice.slate && (actor.items ?? []).find(item => item.id === choice.slate.id);
  if (!readyReactionSpell(slate) || slate.system.reaction !== choice.key) return null;
  await actor.setFlag("cardrpg", "standingGuard",
    { combat: game.combat?.id ?? null, round: game.combat?.round ?? 0 });
  await slate.update(spendPreparation(slate));
  return choice;
}

/**
 * **The Potion of the Quick Hand, for the same reason.**  **[RULED 2026-12-25]**
 *
 * It read *one extra reaction this round*, and a character's reactions are not counted, so it was
 * a 110-gold bottle of nothing. What it gives now is a price: **every reaction you take this round
 * costs no stamina**. The card is still spent, because the card is the act, and a ward still spends
 * its preparation. **[RULED 2026-12-25, revised]** It first kept one reaction's card as well; the
 * whole round's stamina is the version that was kept.
 */
export function quickHandReady(actor) {
  const mark = actor?.getFlag?.("cardrpg", "quickHand");
  const combat = globalThis.game?.combat;
  return !!mark && mark.combat === (combat?.id ?? null) && mark.round === (combat?.round ?? 0);
}

function canReact(actor) {
  /* [BUILT 2026-12-31] A figure caught by a surprise answers nothing until the surprise round ends. */
  return !!actor?.system && !actor.system.noReactions && !actor.system.exhausted && !caughtNow(actor);
}

function readyReactionSpell(slate) {
  return slate?.type === "spell" && slate.system.prepared && !slate.system.drained
    && !slate.system.reserved;
}

/**
 * What this actor may react with against one trigger (core-rules 3).
 *
 * Every option is a card and a number: the card that will be spent, and what it is worth against
 * this hit. Legality is read rather than assumed -- Stunned takes every reaction, Plate takes the
 * Sidestep, a Parry answers melee only, a Block wants a shield -- so none of it is a case here.
 *
 * **There is no Brace.**  **[RULED 2026-12-11]** Every action card prints one of eight reactions,
 * and a card whose reaction cannot answer *this* trigger -- a Parry against an arrow, a Block with
 * no shield -- is simply **kept**: it stays upright in the hand, unspent, exactly as a card turned
 * sideways does. The floor that used to sit under every card is gone because no card needs it.
 *
 * @returns {object[]} `{key, card, item?, reduce, heal?}`
 */
export function reactionsFor(actor, trigger, { melee = false, against = "", eligibleSpell = null,
  attacker = null, mover = null } = {}) {
  // Stunned and Unconscious take every reaction: "you can't play reactions" has no exception, which
  // is why this is tested here and not through `blockedReactions`, which names what gear takes.
  if (!canReact(actor)) return [];
  if (globalThis.game?.combat?.started && actor.getFlag?.("cardrpg","working")?.ritual) return [];
  const off = actor.system.blockedReactions ?? new Set();
  const equipped = (actor.items ?? []).filter(i =>
    usableEquipment(i));
  if (actor.type === "npc") return creatureReactions(actor, trigger, { melee, off, equipped });

  const options = [];
  const upright = uprightCards(actor);

  /*
   * The spell book first, because a reaction spell is not in your hand and cannot be turned
   * sideways: it is prepared or it is not, and a drained one has already answered something this
   * fight. There is no Brace fallback here -- a spell that cannot fire simply does not, where a
   * card that cannot fire is still a card.
   *
   * **[RULED 2026-12-05] And it costs a card, because a cast costs a card.**
   *
   * core-rules 4 is one sentence: *in a fight, a prepared spell is cast off a card half printed
   * ✦ Cast*, at a price of **the card, the half, and the preparation** -- and then it excuses a
   * reaction spell from all three, on an argument that reaches only one of them: *it costs no half
   * because it was never in your hand to play. It fires on a trigger, and a trigger is not a turn.*
   *
   * That is sound about the **half** and says nothing about the card or the stamina, which have
   * nothing to do with whose turn it is. A card reaction already pays exactly that way -- the card
   * but not the half, because `costs` holds `primary` and `secondary` only -- so the consistent
   * price for a reaction cast is **the card and the preparation**. `spendReaction` used to return
   * before the discard and before the stamina, so three prices were waived where the text argued
   * for one.
   *
   * **Any upright card pays**, which is the Brace ruling one verb over: the game already holds that
   * any card in your hand can answer a hit, and *the card is the act, the spell is the quality of
   * the answer.* It also restores the control the automatic policy relies on -- *turn the card
   * sideways and it is never offered* -- which a free reaction spell never had.
   *
   * **A caster with an empty hand has no wards**, and that is the rule read from the other side: no
   * card in your hand is dead, and no card in your hand is also no answer.
   */
  const wards = [];
  for (const slate of actor.items ?? []) {
    if (!readyReactionSpell(slate)) continue;
    const rule = slate.system.reaction ? CARDRPG.reactions[slate.system.reaction] : null;
    if (!rule?.spell || rule.trigger !== trigger || off.has(slate.system.reaction)) continue;
    /* One option and not one per card: every card pays the same price, so which card is spent is
     * not a decision worth offering. */
    wards.push(slate);
  }
  /*
   * **Highest priority first, which is what decides when two wards could both answer.**
   * **[BUILT 2026-12-05]**
   *
   * Every spell path takes the first option, so without this the answer was document order -- the
   * order the slates happened to be created in. `reactionPriority` is unique across the book
   * (data/items.mjs says why), so this is a total order and the same two wards always resolve the
   * same way.
   *
   * **A card apiece, and the surplus is not offered.** One reaction fires per trigger today, so
   * binding every option to the same card would be harmless *now* and wrong the moment anything
   * grants a second reaction -- which Ward Magic's own *The Standing Guard* is written to do. Two
   * options sharing one card would see the second discard a card already gone, and a ward that
   * pays nothing is the asymmetry this price was added to remove. So the i-th ward is paid for by
   * the i-th upright card, and a caster fires as many wards as they have cards to spend.
   */
  /*
   * **A ward that cannot answer this does not take a card first.**  **[FIXED 2026-12-06]**
   *
   * The pairing below hands the i-th ward the i-th upright card, and `against` names what the
   * question is: the condition that just landed. Filtering afterwards -- which is where this
   * started -- meant a caster holding **one** card and two wards had the narrow one take the only
   * card and then be dropped for naming the wrong condition, while the general ward that *could*
   * have answered was never offered at all. Eligible, affordable, and silently absent.
   *
   * A ward naming no condition answers anything, which is what makes it the dear one.
   */
  const eligible = wards.filter(slate => (!against || !slate.system.wardsCondition
    || slate.system.wardsCondition === against) && (!eligibleSpell || eligibleSpell(slate)));
  eligible.sort((a, b) => (b.system.reactionPriority ?? 0) - (a.system.reactionPriority ?? 0));
  /* *The Standing Guard*: the first ward against a Cast each round needs no card (below). */
  const guarded = trigger === "cast" && standingGuardReady(actor) ? 1 : 0;
  eligible.forEach((slate, i) => {
    const free = i < guarded;
    const paid = free ? null : upright[i - guarded];
    if (!free && !paid) return;
    options.push({
      key: slate.system.reaction, slate, card: paid, reduce: 0, guard: free,
      heal: slate.system.effect?.param ?? 0
    });
  });

  for (const card of upright) {
    const key = card.system?.reaction || "";
    const rule = key ? CARDRPG.reactions[key] : null;
    const live = !!rule && rule.trigger === trigger && !off.has(key) && !(rule.melee && !melee);
    let printed = null;

    if (live && (key === "parry" || key === "block")) {
      // The item is the value: a Parry is worth your weapon's Defend line and a Block your shield's,
      // nothing more. **[RULED 2026-12-11]** The Block used to add one "for being a shield", so one
      // Wooden Shield blocked 2 as a stance and 3 as a reaction; now every Block reads the same
      // number off the item, and with no shield equipped there is nothing to read and the card is kept.
      const item = bestDefender(equipped, rule, !melee);
      /* [RULED 2026-12-27] A Block card that prints its own number blocks that much, shield or
       * not: the Gorget of the Turned Blade's card is the first. With a shield too, the better. */
      const own = key === "block" ? (card.system.reactionParam ?? 0) : 0;
      /* [BUILT 2026-12-27] And a second item's line, through an extended group. */
      const joined = item ? lineExtra(actor, key, item, { needsTag: rule.needsTag, ranged: !melee }) : null;
      const shield = item ? item.system.verbs.defend.value + rangedGuard(item, !melee) + (joined?.value ?? 0) : 0;
      if (item || own) printed = { key, card, item: own > shield ? null : item, reduce: Math.max(own, shield),
        joined: own > shield ? "" : joined?.item.name ?? "" };
    } else if (live && key === "use") {
      /* [FIXED 2026-12-25] Only what heals answers a hit, best first. It took the first usable thing
       * on the belt, so an Antidote ahead of the potion answered nothing and a Firepot burned you. */
      const belt = withinReach(actor).filter(i => isUsable(i) && (i.system.verbs.use.value ?? 0) > 0
        && !i.system.verbs.use.area && !i.system.borrowedDawn)
        .sort((a, b) => b.system.verbs.use.value - a.system.verbs.use.value)[0];
      if (belt) printed = { key, card, item: belt, reduce: 0, heal: belt.system.verbs.use.value ?? 0 };
    } else if (live && key === "overwatch") {
      const needs = card.system.reactionWhen?.needs;
      /*
       * A weapon that can be loosed, answering with its own Strike line -- the same shape as
       * `counter`, and for the same reason: a held shot is the weapon's shot, not the card's. The
       * card chose the moment and the weapon decides what arrives.
       */
      const item = equipped.find(i => {
        const strike = i.system.verbs?.strike;
        const range = actor.system.rangeOnLine?.(strike, i, "strike") ?? strike?.range ?? 0;
        return (strike?.value ?? null) !== null && range >= (rule.needsRange ?? 2);
      });
      if (item && (!needs || carries(mover, needs))) {
        printed = { key, card, item, reduce: 0, hits: item.system.verbs.strike.value };
      }
    } else if (live && key === "counter") {
      const item = equipped.find(i => countersWith(i, rule));
      if (item) printed = { key, card, item, reduce: 0, hits: item.system.verbs.strike.value };
    } else if (live) {
      // `valued` reactions carry a number the card printed; the rest are worth one of themselves.
      const when = card.system.reactionWhen;
      const reduce = key === "bodyguard" && carries(attacker, when?.needs) ? when.reduce ?? 0 : 0;
      printed = { key, card, reduce, param: rule.valued ? (card.system.reactionParam ?? 1) : 1 };
    }

    /* Nothing printed could answer -- wrong trigger, no shield, a drawback took it -- so the card
     * is kept. A failed save is answered by a prepared Endure ward and by nothing in the hand. */
    /* [BUILT 2026-12-27] And what the card does to the attacker when it fires (*Play to the
     * Crowd*), copied off now: the card is in the discard by the time the blow has landed. */
    const inflicts = card.system.reactionInflicts;
    if (printed && inflicts?.condition) printed.inflicts = { condition: inflicts.condition,
      duration: inflicts.duration ?? 1 };
    if (printed) options.push(printed);
  }

  /*
   * **A reaction the Tactic grants, paid like a ward.**  **[RULED 2026-12-13]** The Archer's
   * Overwatch is the reaction without a card that prints it: so it takes the card a ward spell
   * takes -- any upright card in hand -- and never one already answering this trigger with its
   * own row, which would spend one card twice. Same weapon test as a printed Overwatch.
   */
  const spoken = new Set(options.map(o => o.card?.id));
  const spare = upright.filter(card => !spoken.has(card.id));
  for (const key of actor.system.grantedReactions ?? []) {
    const rule = CARDRPG.reactions[key];
    if (!rule || rule.trigger !== trigger || off.has(key) || (rule.melee && !melee)) continue;
    const paid = spare.shift();
    if (!paid) break;
    if (key === "overwatch") {
      const item = equipped.find(i => {
        const strike = i.system.verbs?.strike;
        const range = actor.system.rangeOnLine?.(strike, i, "strike") ?? strike?.range ?? 0;
        return (strike?.value ?? null) !== null && range >= (rule.needsRange ?? 2);
      });
      if (item) options.push({ key, card: paid, item, reduce: 0, hits: item.system.verbs.strike.value,
        granted: true });
      else spare.unshift(paid);
    }
  }
  return options;
}

/**
 * Which reaction fires, now that nobody is asked (core-rules 3).
 *
 * Reactions resolve automatically, so this is the policy -- and the threshold is **two events the
 * rules already name** rather than a tuned number: a reaction fires when it stops a **Wound**
 * (core-rules 8) or stops you being **dropped**. Nothing else is worth a card.
 *
 * That gate is the whole difference between automation and a hand emptied by round two. Spending a
 * card to shave one point off a scratch is legal, and five enemies landing five scratches would
 * legally cost a whole hand; it also makes a reaction the least interesting thing in the game. The
 * rule is "react when the hit is serious", and the rules already define serious twice.
 *
 * A player who disagrees has the only control that matters and it is not a setting: **turn the card
 * sideways** and it is never offered. That is what lets this function stay greedy rather than
 * clever -- it never has to guess whether you would rather have kept a card.
 */
/**
 * **Is answering this worth a card? One question, asked in four places.**  **[BUILT 2026-12-05]**
 *
 * The doctrine is `chooseReaction`'s and it does not change: *a reaction fires when it stops a
 * **Wound** (core-rules 8) or stops you being **dropped**. Nothing else is worth a card.* Two
 * events the rules already name rather than a tuned number, which is the whole difference between
 * automation and a hand emptied by round two.
 *
 * **What changed is that it was written four times in three shapes.** `chooseReaction` held the
 * pair; `deflectHit` re-derived it as a one-line `serious`; `redirectHit` kept the lethal half
 * alone; and the three reaction-spell paths had no gate whatever and spent `options[0]` on the
 * first thing that qualified -- which began costing a **card** the day a reaction cast started
 * paying like every other cast. This project's own suite is emphatic about this shape: *the four
 * results are written twice, which is why they are constants.*
 *
 * **It returns the reason, not a boolean**, for two reasons. The reason is already what the chat
 * line prints (`because`), and it lets a caller take **part** of the doctrine without re-deriving
 * it: a Bodyguard steps in front of a lethal blow and not a scratch, so it asks for
 * `"stops the drop"` by name. A boolean would have made that a second threshold.
 *
 * `reduce` is what the answer would take off. A redirect takes the whole blow, so it passes
 * `incoming`; a Parry passes its item's Defend.
 *
 * **[OPEN] The condition half is not here yet, and that is deliberate.** A condition that takes
 * your **turn** (`blocksTurn`) or your **reactions** (`blocksReactions`) is the same kind of
 * rules-named event and would extend this to a saving throw against a condition -- but nothing
 * calls it yet, and an arm nothing can enter reads exactly like one that passes. It lands with the
 * condition Brace, which wants a price for a halved Stunned first (sim/, and `combat_sim.py` does
 * not model one).
 */
/**
 * **What a condition costs the figure carrying it, in the two currencies the doctrine knows.**
 * **[BUILT 2026-12-06]**
 *
 * Read off the config flags and nothing else, so a new condition is a row in that table and not a
 * branch here -- the same decision `FOE_READABLE` makes in the simulator and `conditionSway` makes
 * for the fate draw.
 *
 *  - **turns**, because `blocksTurn` is a turn and `blocksSecondary` or `blocksReactions` is half
 *    of one. Halted carries all three and is counted once, as a whole turn: a turn that does not
 *    happen has no halves in it and no reactions in it, which is why its config says so.
 *  - **damage**, because a valued condition that ticks is a Wound paid in instalments. Burning 3
 *    for two rounds is six, and six is past the Wound line.
 *
 * Both multiply by the duration, which is the whole reason a Partial is worth anything: halving
 * the duration halves both numbers.
 */
export function conditionCost(c) {
  if (!c?.key) return { turns: 0, damage: 0 };
  const def = CARDRPG.conditions[c.key] ?? {};
  const rounds = Math.max(1, c.duration ?? 1);
  const perTurn = def.blocksTurn ? 1 : (def.blocksSecondary || def.blocksReactions) ? 0.5 : 0;
  return {
    turns: perTurn * rounds,
    /* **`damagePerTurn`, which is what the condition table calls it.**  **[FIXED 2026-12-06]**
     * This read `def.damage`, a key no condition declares, so the whole damage arm answered 0 and
     * neither a Brace nor a ward could ever fire against **Burning** or **Poisoned** -- the two
     * conditions this half of the doctrine exists for. The pin beside it checked the turns line
     * and not this one, which is how a table-reader with the wrong key passes a table-reading
     * check. */
    damage: def.damagePerTurn ? Math.max(0, c.value ?? 1) * rounds : 0
  };
}

export function worthAnswering({ incoming = 0, health = 0, reduce = 0, floor = 0, hit = true,
  condition = null, leaves = null } = {}) {
  /*
   * **The condition half, which was left out on purpose until something could enter it.**
   * **[BUILT 2026-12-06]**
   *
   * The doctrine does not change and must not: *a reaction fires when it stops a Wound or stops
   * you being dropped*, two events the rules name rather than a number somebody tuned. What was
   * missing was a way to say what a **condition** costs in those terms, and `conditionCost` is
   * that -- so this arm asks the same question of a different currency.
   *
   * **A turn is the third event and it is the rules' own unit**, not a new threshold: Halted is
   * *the whole turn does not happen*, and a reaction that gives a turn back is worth a card by
   * the same arithmetic that makes stopping a Wound worth one. Anything less than a turn is a
   * scratch, which is what the damage arm already says about two points.
   *
   * `leaves` is what would still land after the reaction -- the Partial a Brace converts to, or
   * nothing at all for a ward. Measuring the difference rather than the condition is what stops a
   * card being spent to turn Dazed (2) into Dazed (1) for half a turn.
   */
  if (condition) {
    const was = conditionCost(condition);
    const after = conditionCost(leaves);
    if (was.turns - after.turns >= 1) return "gives the turn back";
    if (was.damage >= CARDRPG.defaults.woundAt
      && was.damage - after.damage >= CARDRPG.defaults.woundAt / 2) {
      return "stops a Wound's worth";
    }
    return "";
  }
  if (incoming <= 0) return "";
  const before = previewHarm(health, incoming, floor);
  const after = previewHarm(health, incoming - reduce, floor);
  if (before.dropped && !after.dropped) return "stops the drop";
  /* Any source, not only a hit (2026-12-11): five at once is a Wound whatever it came from. */
  if (before.dealt >= CARDRPG.defaults.woundAt && after.dealt < CARDRPG.defaults.woundAt) {
    return "stops a Wound";
  }
  return "";
}

export function chooseReaction(options, { incoming = 0, health = 0, floor = 0,
  hit = true, condition = null } = {}) {
  if (!options?.length) return null;
  /*
   * **The condition arm, which is the same policy in the other currency.**  **[BUILT 2026-12-06]**
   *
   * One chooser and not two, for the reason this function's own note gives: the doctrine is a
   * policy and a second copy of a policy is a policy that drifts. Each option says what it
   * `leaves` -- nothing for a ward, the Partial for a Brace -- and `worthAnswering` compares the
   * two. Ordering is by how much was taken off, in turn-equivalents, so a ward that stops the
   * whole thing outranks a Brace that halves it without either of them being named here.
   */
  if (condition) {
    const was = conditionCost(condition);
    const scored = [];
    for (const option of options) {
      const because = worthAnswering({ condition, leaves: option.leaves ?? null });
      if (!because) continue;
      const after = conditionCost(option.leaves ?? null);
      const worth = (was.turns - after.turns)
        + (was.damage - after.damage) / CARDRPG.defaults.woundAt;
      scored.push({ ...option, worth, because });
    }
    if (!scored.length) return null;
    return scored.reduce((a, b) => (b.worth > a.worth ? b : a));
  }
  if (incoming <= 0) return null;
  const lethal = incoming >= health;

  const scored = [];
  for (const option of options) {
    if (option.key === "use") {
      /*
       * A stopper answers the hit AFTER this one, never this one: it is drunk once the blow has
       * landed, and a blow that drops you leaves you Unconscious and Wounded before the cork is
       * out (core-rules 8). So the trigger is "you could not take another like that" -- which
       * needs no threshold of its own, because the hit you just took is the measure.
       */
      const heal = option.heal ?? 0;
      if (!lethal && heal > 0 && health - incoming < incoming) {
        scored.push({ ...option, worth: heal, because: "could not take another" });
      }
      continue;
    }
    const reduce = option.reduce ?? 0;
    const because = worthAnswering({ incoming, health, reduce, floor, hit });
    if (because) scored.push({ ...option, worth: reduce, because });
  }
  if (!scored.length) return null;
  return scored.reduce((a, b) => (b.worth > a.worth ? b : a));
}

/**
 * **Is this hit serious?** The handbook's own word for the one hit a defensive reaction answers:
 * one that would deal a **Wound** or **drop** you, measured on what would actually be lost. Returns
 * the reason, or "" for a scratch.  **[RULED 2026-12-11]** (chapter 9 over chapter 8).
 */
export function seriousHit({ incoming = 0, health = 0, floor = 0 } = {}) {
  if (incoming <= 0) return "";
  const harm = previewHarm(health, incoming, floor);
  if (harm.dropped) return "it would drop you";
  if (harm.dealt >= CARDRPG.defaults.woundAt) return "it would Wound you";
  return "";
}

/**
 * **Every reaction that answers the hit fires, and they stack.**  **[RULED 2026-12-11]**
 *
 * It used to be one reaction per trigger -- the best -- and Parry and Brace never stacked. Now a
 * serious hit is answered by **every** upright card whose printed reaction can reduce it, and the
 * reductions add: a Parry for the sword's Defend and a Block for the shield's, from two cards, take
 * both off. The control that matters is unchanged and is still not a setting: **turn a card
 * sideways and it is never offered.**
 *
 * The gate stays the handbook's: a defensive reaction answers a **serious** hit, one that would
 * Wound or drop you, and a scratch spends nothing. A **Use** is not a reduction -- it is drunk after
 * the blow -- so it keeps its own test, and one fires at most, since one belt item is drunk once.
 */
export function chooseReactions(options, { incoming = 0, health = 0, floor = 0, anyHit = false, halved = false } = {}) {
  if (!options?.length || incoming <= 0) return [];
  let chosen = [];
  /* [RULED 2026-12-29] *The Crowd Wants Blood*: an adjacent attacker's every hit is answered. */
  const because = seriousHit({ incoming, health, floor }) || (anyHit ? "the crowd wants blood" : "");
  if (because) {
    for (const option of options) {
      if (option.key === "use" || CARDRPG.reactions[option.key]?.kind !== "reduce") continue;
      if ((option.reduce ?? 0) > 0) chosen.push({ ...option, because });
    }
  }
  /*
   * **[RULED 2026-12-31] Halved, a card that would take off nothing is kept.** The reductions add up
   * and the sum is halved, rounded down, so a lone 1 is worth nothing: the smallest go back to the
   * hand while leaving them out does not lower the half.
   */
  const total = list => list.reduce((sum, option) => sum + (option.reduce ?? 0), 0);
  if (halved && chosen.length) {
    const kept = [...chosen].sort((a, b) => (b.reduce ?? 0) - (a.reduce ?? 0));
    for (let i = kept.length - 1; i >= 0; i--) {
      const without = total(kept) - (kept[i].reduce ?? 0);
      if (Math.floor(without / 2) === Math.floor(total(kept) / 2)) kept.splice(i, 1);
    }
    chosen = chosen.filter(option => kept.includes(option));
  }
  /* Judged on what still gets through once the reductions have fired: a potion is drunk against
   * the blow you actually took, not the one your shield already stopped. */
  const through = incoming - (halved ? Math.floor(total(chosen) / 2) : total(chosen));
  const drink = chooseReaction(options.filter(option => option.key === "use"),
    { incoming: through, health, floor });
  if (drink) chosen.push(drink);
  return chosen;
}

/**
 * Spend the card. A reaction always goes to the **discard**, never to the Spent pile: `costs` holds
 * `primary` and `secondary` only, so a card printed Spent on a half is still only discarded when it
 * answers a hit -- which means a reaction is the cheap way out of an expensive card, and core-rules 3 says so.
 */
/**
 * **What a reaction cast cost, for the line that reports it.**  **[BUILT 2026-12-05]**
 *
 * A reaction spell pays the preparation **and a card** now, and a player who is not told which card
 * went has to count their hand to find out. One phrase, so the four lines that report one of these
 * say it the same way -- and it is empty for a card reaction, where the card is already the subject
 * of the sentence.
 */
function paidWith(choice) {
  if (choice?.guard) return " (free, by The Standing Guard)";
  const card = choice?.slate && choice?.card ? cardName(choice.card) : "";
  return card ? ` (${card} spent)` : "";
}

/**
 * **A Tactic's reaction, paid like any reaction.**  **[BUILT 2026-12-31]** One upright card from the
 * hand and the stamina a reaction costs -- the price *Never Cornered* and *Never Leave Them* print.
 * The first upright card goes, as it does for the Archer's Overwatch.
 */
export async function payTacticReaction(actor) {
  const [card] = canReact(actor) ? uprightCards(actor) : [];
  if (!card) return null;
  /* Through `spendReaction`, so a Tactic's answer pays exactly what a printed one does. */
  return (await spendReaction(actor, { key: "tactic", card })) ? card : null;
}

/**
 * **[BUILT 2026-12-31] Never Cornered**: once a round, an Acrobat who is attacked may Move 1 as a
 * reaction before the damage is worked out. A step out of the attacker's reach makes the attack
 * miss them; a step that stays in reach is only a card spent.
 */
async function neverCornered(actor, target, reach) {
  if (!hasRule(target, "neverCornered") || !actor || !opposed(actor, target) || !canReact(target)) return null;
  const combat = globalThis.game?.combat;
  if (!combat?.started) return null;
  const mark = `${combat.id}:${combat.round}`;
  if (target.getFlag?.("cardrpg", "cornered") === mark || !uprightCards(target).length) return null;
  const token = target.getActiveTokens?.(false, true)?.[0];
  if (!token) return null;
  const square = await askOwner(target, { kind: "square",
    prompt: `${ruleName("neverCornered")}: click a free square beside ${target.name} to step before `
      + `${actor.name}'s blow lands. Escape stands.` });
  if (!square || !freeStep(token, square)) return null;
  const card = await payTacticReaction(target);
  if (!card) return null;
  await target.setFlag("cardrpg", "cornered", mark);
  await token.update({ x: square.x, y: square.y }, { cardrpgPlaced: true });
  const away = squaresBetween(actor, { x: square.x, y: square.y, width: token.width, height: token.height,
    parent: token.parent });
  const escaped = away !== null && reach !== null && away > reach;
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong> steps aside, spending `
      + `<em>${cardName(card)}</em> (<em>${ruleName("neverCornered")}</em>)`
      + (escaped ? `: out of ${actor.name}'s reach, and the attack misses.` : ", and is still within reach.")
      + "</p></div>" });
  return { escaped, away, reach, card };
}

/**
 * **[BUILT 2026-12-31] Never Leave Them**: when an ally beside a Bodyguard walks away, the Bodyguard
 * may Move 1 as a reaction to follow, paid with any upright card. A walk only: a shove or the
 * engine's own placing is not an ally leaving.
 */
export async function followAlly(mover, from, to) {
  if (!mover || !from || !to || !canvas?.ready || !game.combat?.started) return [];
  const size = canvas.grid.size;
  const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / size <= 1;
  const followed = [];
  for (const placed of canvas.tokens.placeables) {
    const doc = placed.document;
    const who = placed.actor;
    if (!doc || !who || who.id === mover.id || !hasRule(who, "neverLeave") || !allied(placed, mover)) continue;
    if ((who.system?.health?.value ?? 0) <= 0 || !canReact(who) || !uprightCards(who).length) continue;
    if (!near(doc, from) || near(doc, to)) continue;
    const square = await askOwner(who, { kind: "square",
      prompt: `${ruleName("neverLeave")}: click a free square beside ${who.name} to follow ${mover.name}. Escape stays.` });
    if (!square || !freeStep(doc, square)) continue;
    const card = await payTacticReaction(who);
    if (!card) continue;
    await doc.update({ x: square.x, y: square.y }, { cardrpgPlaced: true });
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: who }),
      content: `<div class="cardrpg"><p><strong>${who.name}</strong> follows ${mover.name}, spending `
        + `<em>${cardName(card)}</em> (<em>${ruleName("neverLeave")}</em>).</p></div>` });
    followed.push(who);
  }
  return followed;
}

export async function spendReaction(actor, choice) {
  if (choice?.creature) return spendCreatureReaction(actor, choice);
  if (choice?.guard) return spendStandingGuard(actor, choice);
  if (!choice?.card || !canReact(actor)
    || actor.system.blockedReactions?.has(choice.key)
    || !uprightCards(actor).some(card => card.id === choice.card.id)) return null;

  const slate = choice.slate && (actor.items ?? []).find(item => item.id === choice.slate.id);
  if (choice.slate && (!readyReactionSpell(slate) || slate.system.reaction !== choice.key)) return null;

  // The card may already have moved. Neither the preparation nor stamina is spent without it.
  if (!(await discardCards(actor, [choice.card.id])).length) return null;
  if (slate) await slate.update(spendPreparation(slate));
  /* The Potion of the Quick Hand: no reaction this round costs stamina (above). */
  if (quickHandReady(actor)) choice.quick = true;
  else await spendStamina(actor, 1);
  return choice;
}

/**
 * Redirection, step one of two (core-rules 3): a Bodyguard takes a hit meant for an adjacent ally.
 *
 * It fires when the hit **would drop** the ally, which is the same named event the reduction policy
 * uses and the only defensible automatic reading -- an engine that threw itself in front of every
 * scratch would kill the bodyguard for nothing by round two. Among those who could, the first in
 * **initiative order** takes it, which is the order core-rules 3 already gives this step.
 */
/**
 * **The blow moved onto one of the attacker's own**, which is The Grey's whole register.
 *
 * The same slot `redirectHit` uses, and deliberately so: substituting the taker is already how
 * this engine expresses *somebody else takes this*, and everything downstream recomputes against
 * whoever that turns out to be -- armour, Block, the Wound threshold and the reaction the new
 * taker gets to make for themselves. A redirect that patched the damage afterwards would have had
 * to repeat all four.
 *
 * **Gated on the blow being serious**, the same way a bodyguard is. A reaction resolves by itself
 * (core-rules 3), and a prepared spell spent on a scratch is a slot spent on nothing -- so this
 * fires when the hit would Wound or drop, which is what the handbook already promises of every
 * reaction.
 *
 * **The victim has to be the attacker's neighbour, not the target's.** You are moving the
 * attacker's arm, so the blow goes where that arm can reach, and what it finds there is one of
 * their own side.
 */
async function deflectHit(attacker, target, incoming) {
  if (incoming <= 0) return null;
  /* A redirect takes the whole blow, so `reduce` is the blow -- and either half of the doctrine
   * is reason enough to move somebody else's arm (`worthAnswering`). */
  if (!worthAnswering({ incoming, reduce: incoming,
    health: target?.system?.health?.value ?? 0, floor: healthFloor(target) })) return null;

  const options = reactionsFor(target, "hit")
    .filter(o => CARDRPG.reactions[o.key]?.kind === "redirect");
  if (!options.length) return null;

  const victim = neighbours(attacker)
    .find(who => who.id !== target.id && who.id !== attacker?.id && allied(who, attacker));
  if (!victim) return null;

  const option = options[0];
  if (!await spendReaction(target, option)) return null;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong> moves `
      + `${attacker?.name ?? "the attacker"}'s arm with `
      + `<em>${option.slate?.name ?? "a word"}</em>${paidWith(option)}: `
      + `<strong>${victim.name}</strong> takes it instead, and neither of them understands what `
      + "happened.</p></div>"
  });
  return { actor: victim, from: target };
}

export async function redirectHit(attacker, target, incoming) {
  /* **The lethal half only**, which is what *the ally is about to be dropped* means and is why
   * this asks for one reason by name rather than for any. `worthAnswering` holds the doctrine; a
   * Bodyguard holds an opinion about which part of it is worth a body. */
  if (worthAnswering({ incoming, reduce: incoming,
    health: target?.system?.health?.value ?? 0, floor: healthFloor(target) }) !== "stops the drop") return null;
  /* [RULED 2026-12-27] Help a vow refuses is not given by itself: an ally's automatic Bodyguard or
   * Mend passes over whoever holds Vulpet's Obedience. A card an ally chooses to play still lands,
   * and `noteHelp` names the breach. */
  if (ruleSlate(target, "refusesHelp")) return null;

  const order = game.combat?.turns ?? [];
  const place = who => {
    const at = order.findIndex(t => t.actor?.id === who.id);
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };

  /*
   * **A bodyguard is adjacent; a mend reaches as far as it is printed.**  **[FIXED 2026-12-06]**
   *
   * This searched `neighbours(target)` for both, because it was written for the bodyguard -- and
   * folding `mend` in on 2026-12-05 silently gave every mend spell a range of **1**. *Breath of
   * the Spirit*'s whole text is *heal an ally 3, **at any range, ignoring cover** -- the spirit
   * drifts through all the air, so distance is not a question for it*, and distance was the only
   * question being asked of it. The one formula in the game written to answer from across the
   * room could only answer from beside the bed.
   *
   * So the reach is asked **per option** rather than per searcher, and each kind answers for
   * itself: a `redirect` steps in front of the blow, which is adjacency by construction, and
   * anything else reaches as far as its own step says.
   *
   * `away === null` is an unplaced fight, and it stays *no* rather than becoming yes-everywhere:
   * that was `neighbours`' rule here before and it is `squaresBetween`'s own -- a rule that needs
   * geometry does nothing when there is none rather than guessing.
   */
  const redirects = option => CARDRPG.reactions[option.key]?.kind === "redirect";
  const reaches = (option, away) => {
    if (away === null || away <= 0) return false;
    if (redirects(option)) return away === 1;
    return away <= (option.slate?.system?.effect?.range ?? 1);
  };
  const canMend = slate => {
    const step = slate.system.effect;
    if (step?.verb === "heal") return step.param > 0 && target.system.health.value < target.system.health.max;
    if (step?.verb === "shake") return !!lastShakeable(target, step.condition);
    return !!step?.condition && !hasSave(step);
  };
  const allies = canvas?.ready
    ? canvas.tokens.placeables.map(t => t.actor).filter(who => who
      && who.id !== target.id && who.id !== attacker?.id && allied(who, target))
    : [];
  const guards = [...new Map(allies.map(who => [who.id, who])).values()]
    .flatMap(who => {
      const away = squaresBetween(who, target);
      // Text-only reactions can still be adjudicated at the table. Automatic reactions spend
      // resources only for effects the engine can apply.
      const options = reactionsFor(who, "allyHit", {
        attacker,
        eligibleSpell: slate => canMend(slate)
          && reaches({ key: slate.system.reaction, slate }, away)
      }).filter(o => o.slate || reaches(o, away));
      // When one guard holds both cards, use the smaller hit before breaking ties by hand order.
      options.sort((a, b) => (b.reduce ?? 0) - (a.reduce ?? 0));
      return options.map(option => ({ who, option }));
    })
    // Redirection takes precedence across allies. Initiative orders allies within each kind.
    .sort((a, b) => Number(redirects(b.option)) - Number(redirects(a.option))
      || place(a.who) - place(b.who));

  for (const { who, option } of guards) {
    const choice = await spendReaction(who, option);
    if (!choice) continue;
    if (!option.slate) {
      await noteHelp(who, target, "an Interpose");
      return { actor: who, for: target, card: choice.creature ? "a reaction" : cardName(choice.card),
        reduce: choice.reduce };
    }

    const step = option.slate.system.effect;
    const amount = step?.param ?? 0;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: who }),
      content: `<div class="cardrpg"><p><strong>${who.name}</strong> answers for ${target.name} `
        + `with <em>${option.slate.name}</em>${paidWith(option)}.</p></div>`
    });

    let did = null;
    if (step?.verb === "heal") {
      did = await resolveHeal(who, { amount, target, source: option.slate.name, flat: true });
    } else if (step?.verb === "shake") {
      did = await resolveShake(who, { amount, target, key: lastShakeable(target, step.condition)?.key });
    } else {
      did = await resolveCondition(who, { step, target });
    }
    // Mend changes the original target's state before the strike lands.
    return { actor: null, answered: who, for: target, with: option.slate.name, did };
  }
  return null;
}

/**
 * Sidestep: an enemy that **ends its move** next to you hands you one (core-rules 11).
 *
 * It neither redirects nor reduces -- you step out of reach and the Strike that was coming finds
 * nobody -- so it resolves at its own trigger, outside the two-step order, and it has no damage to
 * measure itself against. The square is **random among the legal ones**: free, and out of the reach
 * of the enemy that arrived, because a step that leaves you adjacent spends a card for nothing.
 */
export async function sidestep(actor, enemy, option) {
  /* One card or several: several Sidesteps are one step, as far as their numbers add up to. */
  const options = (Array.isArray(option) ? option : [option]).filter(Boolean);
  if (!options.length) return null;

  const token = actor.getActiveTokens()[0];
  const from = enemy?.getActiveTokens?.()[0];
  if (!token || !from || !canvas?.ready) return null;

  const size = canvas.grid.size;
  /*
   * **Where the documents say, not where the pictures are.**  **[FIXED 2026-12-27]** An arrival is
   * answered from the `updateToken` hook, and a placeable's own x and y can still show the square
   * the enemy left: a Sniper measured its way out from there and, now and then, stepped to a
   * square still beside the enemy. The live suite caught it about one run in three.
   */
  const at = token.document ?? token;
  const them = from.document ?? from;
  const taken = new Set(canvas.tokens.placeables
    .filter(t => t.id !== token.id)
    .map(t => `${t.document?.x ?? t.x},${t.document?.y ?? t.y}`));

  // How far: one square a card unless the card printed a number (`Roll With It`: Sidestep 2).
  const span = options.reduce((sum, o) => sum + Math.max(1, o.param ?? 1), 0);
  const legal = [];
  for (let dx = -span; dx <= span; dx++) {
    for (let dy = -span; dy <= span; dy++) {
      if (!dx && !dy) continue;
      const sq = { x: at.x + dx * size, y: at.y + dy * size };
      if (taken.has(`${sq.x},${sq.y}`)) continue;
      const away = Math.max(Math.abs(sq.x - them.x), Math.abs(sq.y - them.y)) / size;
      if (away <= 1) continue;              // still in its reach: the card would buy nothing
      legal.push(sq);
    }
  }
  if (!legal.length) return null;           // cornered, and the card stays in hand

  const to = legal[Math.floor(Math.random() * legal.length)];
  const paid = [];
  for (const one of options) {
    const choice = await spendReaction(actor, one);
    if (choice) paid.push(choice);
  }
  if (!paid.length) return null;
  await token.document.update({ x: to.x, y: to.y }, { cardrpgPlaced: true });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> sidesteps `
      + `${enemy.name}${span > 1 ? ` ${span} squares` : ""}, spending `
      + `${paid.map(c => `<em>${c.creature ? "a reaction" : cardName(c.card)}</em>`).join(" and ")}. The reach is broken.</p></div>`
  });
  return { card: paid[0].creature ? "a reaction" : cardName(paid[0].card),
    cards: paid.map(c => c.creature ? "a reaction" : cardName(c.card)), to };
}

/**
 * Counter: an enemy that ends its move next to you takes your Strike (*Set Spear*, way-cards 3.2).
 *
 * It shares a flat Strike with Overwatch -- the item's Strike line,
 * armour and Block off it, and no fate draw, because **no reaction draws fate** (core-rules 3). The
 * documents already speak this way where they are specific: a Trapmaker's trap deals "your Strike
 * value" and a Duellist's Parry "also Strikes for 1".
 *
 * **A reaction's damage is not itself a trigger.** Nothing is offered against this hit -- the
 * arriving enemy does not Parry it -- because a reaction answering a reaction never ends, and a
 * rule is a better floor than a recursion counter.
 */
async function reactionStrike(actor, enemy, option, halved = "") {
  const choice = await spendReaction(actor, option);
  if (!choice) return null;
  await spendShot(actor, option.item);
  const armor = enemy.system.armor ?? 0;
  const block = enemy.system.blockNow ?? enemy.system.block ?? 0;
  /* [RULED 2026-12-31] Close Enough to Touch: a Strike The Grey's arrival sets off deals half. */
  const full = Math.max(0, (option.hits ?? 0) - armor - block);
  const damage = halved ? Math.floor(full / 2) : full;
  const { dealt, dropped } = await applyHarm(enemy, damage,
    { hit: true, update: block ? spentBlock(enemy) : {} });
  return { armor, block, dealt, dropped, card: choice.creature ? "a reaction" : cardName(choice.card) };
}

export async function counter(actor, enemy, option, { halved = "" } = {}) {
  if (!option || !enemy) return null;
  /* [RULED 2026-12-27] An Invisible enemy cannot be targeted, by a set spear either. */
  if (unseenBy(actor, enemy)) {
    await holdsFire(actor, enemy, option);
    return null;
  }

  const result = await reactionStrike(actor, enemy, option, halved);
  if (!result) return null;
  const { armor, block, dealt, dropped, card } = result;

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> sets against `
      + `${enemy.name} with ${option.item.name}, spending <em>${card}</em>: `
      + `${option.hits}`
      + (armor ? ` &minus; ${armor} armour` : "")
      + (block ? ` &minus; ${block} Block` : "")
      + (halved ? `, halved (<em>${halved}</em>)` : "")
      + ` = <strong>${dealt}</strong> damage`
      + (dropped ? ` &mdash; <strong>down</strong>` : "")
      + `.</p></div>`
  });
  return { card, dealt };
}

/**
 * **An arrival is answered by every card that can answer it.**  **[RULED 2026-12-11]**
 *
 * It used to be one reaction, chosen in an order. Now every upright card whose reaction answers
 * an arrival fires -- but *answers* is read honestly, because three answers undo each other:
 *
 *  1. **Every Counter strikes**, because the enemy is next to you the moment it arrives, and two
 *     set spears are two blows. If they drop it, nothing else is needed and nothing else is spent.
 *  2. **Every Sidestep steps, as one step**: their distances add, so two Sidestep 1 cards carry you
 *     two squares. Stepping out of reach denies the attack that was coming.
 *  3. **One Heckle**, and only if you did not step away: a spoiled draw on an attack that no longer
 *     reaches you is a card spent for nothing, and two disadvantages are still one.
 */
export async function answerArrival(actor, enemy, { halved = "" } = {}) {
  const options = reactionsFor(actor, "arrival", { mover: enemy });
  if (!options.length) return null;
  const answered = [];

  for (const set of options.filter(o => o.key === "counter")) {
    if ((enemy?.system?.health?.value ?? 0) <= 0) break;
    const struck = await counter(actor, enemy, set, { halved });
    if (struck) answered.push(struck);
  }
  if (enemy && (enemy.system?.health?.value ?? 0) <= 0) return answered[0] ?? null;

  const steps = options.filter(o => o.key === "sidestep");
  const stepped = steps.length ? await sidestep(actor, enemy, steps) : null;
  if (stepped) return answered[0] ?? stepped;

  const heckling = options.find(o => o.key === "heckle");
  const heckled = heckling ? await heckle(actor, enemy, heckling) : null;
  return answered[0] ?? heckled ?? null;
}

/**
 * **A held shot, loosed at whoever walked into the ground being watched.**
 *
 * Overwatch and Counter share the damage calculation. Neither draws fate or triggers a reply.
 */
export async function overwatchShot(actor, enemy, option, { halved = "" } = {}) {
  if (!option || !enemy) return null;

  const result = await reactionStrike(actor, enemy, option, halved);
  if (!result) return null;
  const { armor, block, dealt, dropped, card } = result;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> was watching that ground: `
      + `${enemy.name} walks into it and takes ${option.item.name}, spending `
      + `<em>${card}</em>: ${option.hits}`
      + (armor ? ` &minus; ${armor} armour` : "")
      + (block ? ` &minus; ${block} Block` : "")
      + (halved ? `, halved (<em>${halved}</em>)` : "")
      + ` = <strong>${dealt}</strong> damage`
      + (dropped ? ", <strong>down</strong>" : "")
      + ".</p></div>"
  });
  return { card, dealt };
}

/**
 * The first eligible watcher in initiative answers the enemy's entry with one shot.
 * A selective card takes priority over an ordinary watch card in the same hand.
 */
export async function answerWatch(mover, point, from = null, { halved = "", skip = null } = {}) {
  if (!mover || !canvas?.ready) return null;
  const order = game.combat?.turns ?? [];
  const place = who => {
    const at = order.findIndex(t => t.actor?.id === who.id);
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };
  const watchers = canvas.tokens.placeables
    .map(placed => placed.actor)
    .filter(who => who && who.id !== mover.id && opposed(who, mover))
    .flatMap(who => {
      /* Every Overwatch card in the hand fires, selective ones first (`reactionWhen`). */
      const options = reactionsFor(who, "watch", { mover });
      /* A Tactic's shot is paid with any card, so the payer's own `reactionWhen` says nothing. */
      const selective = o => !o.granted && !!o.card.system.reactionWhen?.needs;
      options.sort((a, b) => Number(selective(b)) - Number(selective(a)));
      return options.map(shot => ({ who, shot }));
    })
    /*
     * Entering the lane, not standing in it. A watcher who covered the square the mover came from
     * has already had their moment: one shot answers one approach, and a figure crossing a long
     * lane would otherwise be shot at every step of it.
     */
    /* [RULED 2026-12-27] `skip`: watchers who already answered this move, further back along it. */
    .filter(({ who, shot }) => shot && !skip?.has?.(who.id)
      && watches(who, point, shot.item)
      && !(from && watches(who, from, shot.item)))
    .sort((a, b) => place(a.who) - place(b.who));
  if (!watchers.length) return null;
  /* **Every watcher, every card.**  **[RULED 2026-12-11]** It was the first watcher's one shot. */
  let first = null;
  const blind = new Set();
  for (const { who, shot } of watchers) {
    if ((mover.system?.health?.value ?? 0) <= 0) break;
    /* [RULED 2026-12-27] An Invisible mover is not shot at: said once for the move, nothing spent. */
    if (unseenBy(who, mover)) {
      if (!blind.has(who.id)) await holdsFire(who, mover, shot);
      blind.add(who.id);
      skip?.add?.(who.id);
      continue;
    }
    const fired = await overwatchShot(who, mover, shot, { halved });
    if (fired) skip?.add?.(who.id);
    first ??= fired;
  }
  return first;
}


/**
 * A Cast is being made. Anyone on the other side who has a ward prepared may stop it.
 *
 * **The event site is the whole of this gap.** `reactionsFor` has taken a trigger since it was
 * written, so `cast` cost one line of config; what did not exist was a moment to raise it from,
 * and that moment only came into being when a spell became castable. Five documents asked for "a
 * trigger" over this project's life and every one of them was asking for a place, not a mechanism.
 *
 * No range test, and that is Ward Magic's coin rather than an oversight: specializations.md prices
 * this school in **Spent**, a card gone for the fight whether or not anything comes. A warder who
 * also had to stand next to the caster would be paying twice.
 *
 * *You may only learn a ward against magic that has already been used on you* is a LEARNING
 * condition, not a runtime one -- the GM fills a warder's book by casting at the party -- so the
 * engine does not test it. It is printed on the card, where the table reads it.
 *
 * @returns {object|null} the ward that fired, so the caller knows the Cast does not resolve
 */
export async function answerCast(caster, spellName) {
  if (!caster || !canvas?.ready) return null;

  for (const placed of canvas.tokens.placeables) {
    const who = placed.actor;
    if (!who || who.id === caster.id || !opposed(placed, caster)) continue;
    const options = reactionsFor(who, "cast");
    if (!options.length) continue;

    const choice = await spendReaction(who, options[0]);
    if (!choice) continue;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: who }),
      content: `<div class="cardrpg"><p><strong>${who.name}</strong> unmakes `
        + `<em>${spellName}</em> with <em>${choice.slate?.name ?? "a ward"}</em>`
        + `${paidWith(choice)}. It does not resolve.</p></div>`
    });
    return { actor: who, ward: choice.slate?.name ?? "a ward" };
  }
  return null;
}

/**
 * Heckle: the arriving enemy draws fate with disadvantage until your next turn.
 *
 * Like the counter, it draws no fate of its own and nothing answers it (core-rules 3). Unlike the
 * counter it deals no damage, which is why it sits ahead of one in the order: a spoiled draw is
 * worth more to a figure trying not to be Wounded than a Strike is.
 */
export async function heckle(actor, enemy, option) {
  const existing = (enemy.system.toObject().conditions ?? []).map(c => ({ ...c }));
  if (existing.some(c => c.key === "heckled")) return null;
  if (!await spendReaction(actor, option)) return null;
  await enemy.update({
    "system.conditions": [...existing, { key: "heckled", duration: 1, creatorId: actor.id }]
  });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> heckles `
      + `<strong>${enemy.name}</strong>: it draws fate with disadvantage.</p></div>`
  });
  return { key: "heckle", card: option.card };
}

/* -------------------------------------------- */
/*  Read N                                      */
/* -------------------------------------------- */

/**
 * **Whose fate deck a Read may look at.**  [BUILT 2026-11-22]
 *
 * One rule per value of `CARDRPG.readDecks`, in a table for the reason `COST_SCALES` and
 * `ALLY_REACH` are: the vocabulary lives in config, so a fourth kind of Read is a line there and a
 * line here, and a value with no rule is visibly missing rather than quietly nothing.
 *
 * **`other` is the restriction, not a filter for tidiness.** A Divinator may never read their own
 * deck (specializations.md) and every card in the game that writes this field is a Divination
 * formula, so the rule belongs in the value the card chose rather than in engine code that would
 * have to remember whose school it was serving.
 */
const READ_DECKS = {
  other: (actor) => fateStacksInFight().filter(f => f.stack.id !== fateIdOf(actor)),
  target: (actor, targets) => targets.map(fateOf).filter(f => f),
  /* Everyone the step covers, through the one routine that answers that for a price and a heal:
   * *The Open Book* says `everyAlly`, and a Divinator is never among their own allies for this
   * purpose because they may not read themselves -- the vocabulary got that right by accident and
   * `selfAndAllies` is the value that would have been wrong. */
  all: (actor, targets, step) => {
    const covered = alliesCovered(actor, step);
    return (covered.length ? covered : targets).map(fateOf).filter(f => f);
  }
};

/** An actor's fate deck, with the name to print beside it. */
function fateOf(who) {
  const stack = who ? deckOf(who, "fate") : null;
  return stack ? { stack, whose: who.name, id: who.id } : null;
}

/** The id of an actor's fate deck, for keeping your own out of a list. */
function fateIdOf(who) {
  return who?.system?.decks?.fate ?? null;
}

/**
 * Every fate deck in the fight, one entry per deck.
 *
 * **Deduped by the deck, not by the figure**: a creature's fate deck is shared across its variants
 * and across every goblin of that type (core-rules 6), so eight goblins are one deck and offering
 * eight identical choices would be offering the same deck eight times.
 */
function fateStacksInFight() {
  const seen = new Map();
  for (const combatant of game.combat?.combatants ?? []) {
    const who = combatant.actor;
    const found = fateOf(who);
    if (!found || seen.has(found.stack.id)) continue;
    seen.set(found.stack.id, {
      ...found,
      /* An NPC is read as its TYPE, which is what a shared deck means. */
      whose: who.type === "npc" ? (who.system.kind || who.name) : who.name
    });
  }
  return [...seen.values()];
}

/**
 * **Read N: look at the top N cards of one fate deck and put them back in any order** (core-rules
 * 6).  [BUILT 2026-11-22]
 *
 * The field `readDeck` sat in the schema naming whose deck, read by nothing, while the two cards
 * whose Read is the whole action wrote `verb: "foresee"` -- a different keyword, which looks at an
 * NPC type's intent card. So *The Reading* said *three cards down somebody else's luck* and
 * revealed one enemy's intent instead, its `param: 3` ignored, declaring `needs: []`.
 *
 * Every rule in this function is core-rules 6's own:
 *
 * - **Read 1 is just looking.** "Looking at one card and putting it back is just looking, so the
 *   cheap version needs no keyword of its own" -- so no dialog opens, because an order of one is
 *   not a decision. That is the same bargain the whole-hand Burn takes.
 * - **A short deck reads what is there.** Fewer than N cards left is not a failure.
 * - **Who knows: you do.** The cards are whispered to the player and the GM, and saying what you
 *   saw is a decision at the table. The chat line the others see says a Read happened and not what
 *   it found.
 * - **The reshuffle is the fence**, which needs no code: a Miss or a Critical already reshuffles,
 *   so an arranged order survives until the first swing card. That sentence is also the reason the
 *   fate draw had to come off the top before any of this could mean anything.
 */
export async function resolveRead(actor, { step = {}, targets = [] } = {}) {
  const n = Math.max(1, Math.trunc(step.read ?? 0));
  if (!n) return [];
  /* A Read with no deck named is a card that was written wrong rather than a player who did
   * something wrong, so it says so plainly instead of guessing at a deck. The suite refuses the
   * combination too, so this is the backstop and not the check. */
  const rule = READ_DECKS[step.readDeck ?? ""];
  if (!rule) {
    ui.notifications?.warn("This Read does not say whose fate deck it looks at.");
    return [];
  }
  const found = rule(actor, targets, step);
  if (!found.length) {
    ui.notifications?.info(step.readDeck === "target"
      ? "Target whose fate deck you are reading."
      : "No fate deck here to read.");
    return [];
  }

  /*
   * One deck is read, unless the card says every deck it covers. *The Open Book* reads two cards
   * down each ally's deck and that is the whole of its 4; *The Reading* reads one deck of several
   * and the player chooses which, because choosing the deck is the decision the card buys.
   */
  const decks = step.readDeck === "all" ? found : [await pickDeck(found)];
  const done = [];
  for (const deck of decks.filter(d => d)) {
    const read = await readOneDeck(actor, deck, n);
    if (read) done.push(read);
  }
  return done;
}

/** Which deck, when a card leaves it to the player. One deck needs no dialog. */
async function pickDeck(found) {
  if (found.length === 1) return found[0];
  const pick = await foundry.applications.api.DialogV2.wait({
    window: { title: game.i18n.localize("CARDRPG.Read.Title") },
    content: `<div class="cardrpg"><p>Whose fate deck do you read?</p></div>`,
    buttons: [
      ...found.map(f => ({ action: f.stack.id, label: f.whose })),
      { action: "cancel", label: "None", callback: () => null }
    ],
    modal: true,
    rejectClose: false
  });
  return found.find(f => f.stack.id === pick) ?? null;
}

/**
 * One deck, read and arranged.
 *
 * The order comes back as a number per card rather than as drag-and-drop, which is a dialog this
 * project can check: **the picked order is the order they go back in**, ties broken by where they
 * already were, so a player who sets two cards to the same slot gets a legal order rather than an
 * error. A Read is not allowed to fail because the form was filled in oddly.
 */
async function readOneDeck(actor, { stack, whose }, n) {
  /* A Read arranges an order, so there has to BE one: a deck whose cards all share a sort has no
   * top to look at and `reorderTop` would redeal one value over itself. See `orderDeck`, and the
   * measurement that found this -- every deck in the live world held a single sort value. */
  await orderDeck(stack);
  const seen = topOf(stack, n);
  if (!seen.length) {
    ui.notifications?.info(`${whose}'s fate deck has nothing left to read.`);
    return null;
  }
  const esc = foundry.utils.escapeHTML;
  const names = seen.map(card => esc(cardName(card)));

  let order = seen.map(c => c.id);
  /* Read 1 is just looking (core-rules 6), so the dialog that arranges an order does not open. */
  if (seen.length > 1) {
    const slots = seen.map((card, k) => `<li><label>`
      + `<select name="slot" data-card="${card.id}">`
      + seen.map((_, j) => `<option value="${j}"${j === k ? " selected" : ""}>${j + 1}</option>`)
        .join("")
      + `</select> ${esc(cardName(card))}</label></li>`).join("");
    const picked = await foundry.applications.api.DialogV2.wait({
      window: { title: `${game.i18n.localize("CARDRPG.Read.Title")} ${seen.length}` },
      content: `<div class="cardrpg cr-read"><p class="cr-note">`
        + `The top of ${esc(whose)}'s fate deck, top first. Number them however you want them to `
        + `come off: 1 is the next card drawn.</p>`
        + `<ul class="cr-read__cards">${slots}</ul></div>`,
      buttons: [
        { action: "set",
          label: "Put them back",
          /* `querySelectorAll`, not `form.elements.slot`: one select of that name hands back the
           * element rather than a list, which is the trap the Sift dialog records -- and a Read 2
           * has two, so this one would have survived it and a Read of 1 never opens. */
          callback: (ev, button) => [...button.form.querySelectorAll('select[name="slot"]')]
            .map(sel => ({ id: sel.dataset.card, slot: Number(sel.value) })) },
        { action: "keep", label: "Leave them", callback: () => null }
      ],
      modal: true,
      rejectClose: false
    });
    if (Array.isArray(picked)) {
      const was = new Map(order.map((id, k) => [id, k]));
      order = picked.slice()
        .sort((a, b) => a.slot - b.slot || was.get(a.id) - was.get(b.id))
        .map(p => p.id);
      await reorderTop(stack, order);
    }
  }

  /* Who knows: you do. The whisper carries the cards and their order; the open line says only that
   * a Read happened, so the table learns what the player chooses to tell them. */
  const inOrder = order.map(id => esc(cardName(stack.cards.get(id) ?? { name: "?" })));
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: ChatMessage.getWhisperRecipients("GM").concat(game.user.id),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> reads `
      + `<strong>${seen.length}</strong> off <strong>${esc(whose)}</strong>'s fate deck: `
      + `${inOrder.join(", ")}</p></div>`
  });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> reads `
      + `<strong>${seen.length}</strong> off <strong>${esc(whose)}</strong>'s fate deck.</p></div>`
  });
  return { whose, names, order };
}

/**
 * Foresee: look at one NPC type's intent card for this round (core-rules 6).
 *
 * The card stays face down. It is whispered, because the rules are explicit that *who knows* is a
 * decision at the table and not a rule -- the player learns it and says what they like.
 */
export async function resolveForesee(actor, kind) {
  const intent = kind ? deckOf(kind, "intent") : null;
  const card = intent?.cards.contents[0];
  if (!card) {
    ui.notifications.info(game.i18n.localize("CARDRPG.Foresee.Nothing"));
    return null;
  }
  const name = card.faces?.[0]?.name ?? card.name;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: ChatMessage.getWhisperRecipients("GM").concat(game.user.id),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> foresees `
      + `<strong>${kind.system.kind || kind.name}</strong>: ${name}</p></div>`
  });
  return name;
}

/**
 * Resolve an attack against one target, and report every step so the arithmetic is auditable.
 *
 * Fate is drawn **once per action, not per target** -- an Area draws once and applies the same
 * result to everyone it hits, so a Critical doubles for all of them and a Miss wastes the lot.
 *
 * `ammo` is one piece of magical ammunition nocked onto this Strike (core-rules 4). It costs no
 * half of its own, it must suit the weapon, its `shot` step folds into this one, and it is **gone
 * whether the shot lands or misses**. `payload` is the potion a Hollow Bolt carries.
 */
/**
 * What a target's defences come to against one step (core-rules 4, *Going through, and going
 * round*; core-rules 5 step 6).
 *
 * **Pure, exported and taking numbers rather than an Actor**, so the arithmetic can be exercised
 * without a world, a deck, a token or a fate draw. The three ways through a defence are each one
 * line of maths and the lines are easy to get wrong in the same direction -- `ignores` is
 * SUBTRACTED from armour and can be out-armoured, the two booleans count a defence as zero, and
 * neither kind has ever come off the other's defence. Grepping the resolver proves the source
 * says that; only running it proves it is true.
 *
 * @param {object}  o
 * @param {number}  o.armor    what the target is wearing
 * @param {number}  o.block    what the target has raised
 * @param {number}  o.pierce   `ignores N`, summed from the line, the step and the shot
 * @param {object}  o.step     the step being resolved
 * @param {object?} o.when     its combo clause, when it has one
 * @param {boolean} o.opening  whether this target actually carries that opening
 */
export function defencesAgainst({
  armor = 0, block = 0, pierce = 0, step = {}, when = null, opening = false
} = {}) {
  const pierced = !!(step.ignoresArmour || (opening && when?.ignoresArmour));
  const rounded = !!(step.ignoresBlock || (opening && when?.ignoresBlock));
  return {
    // `ignores N` comes off armour and never off Block: a bolt finds a gap in plate, it does not
    // get past a raised shield.
    armor: pierced ? 0 : Math.max(0, armor - pierce),
    block: rounded ? 0 : block,
    pierced, rounded
  };
}

/**
 * **A turn that does not happen refuses the actions in it** (core-rules 7, Halted).
 *
 * `noTurn` and `noSecondary` have existed on both actor models since conditions did, and **nothing
 * read either of them**. The tray greyed the halves out by testing `blocksTurn` on the config entry
 * directly, which is the UI being helpful rather than the rule being true: a macro, a chat command
 * or any second caller resolved a Halted actor's whole turn without a word. That is this project's
 * commonest finding wearing a new hat -- a getter nothing asks -- and the fix is a reader, here.
 *
 * **The warning names the condition that did it** rather than saying "you cannot do that". A player
 * whose turn silently refuses assumes a bug; one told *Halted: the whole turn does not happen* knows
 * the rule and can argue with it.
 *
 * Returns **true when the action is refused**, so a call site reads as a guard clause:
 *
 *     if (refusesAction(actor, { what: "a strike" })) return null;
 *
 * `half` is optional because most callers neither know it nor need it: the turn-wide ban needs no
 * half. Pass it where it is known and the **secondary** ban arrives with it -- Dazed, and Halted
 * again, which carries `blocksSecondary` precisely so a reader that only knew `blocksTurn` would
 * not grey out the wrong thing. That is the one rule here that depends on which half is in play,
 * and `noSecondary` had no reader either.
 */
export function refusesAction(actor, { half = null, what = "that" } = {}) {
  const system = actor?.system;
  if (!system) return false;
  const named = key => CARDRPG.conditions[key]
    ? (game.i18n?.localize(CARDRPG.conditions[key].label) ?? key) : key;
  /* Which condition to blame, read off the flag rather than a name: Unconscious stops a turn too,
   * and a message hard-coded to Halted would lie about it. */
  const blame = flag => (system.activeConditions ?? [])
    .map(c => c.key).find(key => CARDRPG.conditions[key]?.[flag]);

  if (system.noTurn) {
    ui.notifications?.warn(`${actor.name} is ${named(blame("blocksTurn"))}: the whole turn does `
      + `not happen, so ${what} cannot be played.`);
    return true;
  }
  if (half === "secondary" && system.noSecondary) {
    ui.notifications?.warn(`${actor.name} is ${named(blame("blocksSecondary"))} and loses the `
      + `secondary half, so ${what} cannot be played there.`);
    return true;
  }

  /*
   * **And a creature that drew a dead card instead of a plan.**  **[BUILT 2026-12-01]**
   *
   * A character's Wound costs a card out of a hand of five and the turn goes on around it. A
   * creature has no hand: it has one intent card, which is the whole of its turn, so a Wound that
   * comes round as that card costs the turn. There is nothing else for it to play.
   *
   * **Here, and not only in the tray.** A Wound card has no `sequence`, so the tray renders no
   * step rows for it and there is nothing to grey out -- but the off-card Strike button is built
   * from the creature's GEAR and would have offered a goblin its spear with a Wound face up in
   * front of it. The rule has to live where every path passes, which is this function, for exactly
   * the reason it was written: *the tray greyed the halves out by testing the config entry
   * directly, which is the UI being helpful rather than the rule being true*.
   *
   * It discards on its own, with no clause anywhere: `drawIntents` sweeps last round's intent into
   * the discard before this round's is drawn, so the Wound leaves after the round it cost and
   * comes back when the deck next runs out. *Can't be played. Discard at the end of your turn* is
   * the Wound's printed line, and for a creature the engine was already saying it.
   */
  const dead = deadIntent(actor);
  if (dead) {
    ui.notifications?.warn(`${actor.name} drew ${dead.name} as its intent: a creature holds no `
      + `hand, so a dead card costs it the turn. ${what} cannot be played this round.`);
    return true;
  }
  return false;
}

/**
 * **Who an ally-targeting step is for.**  [BUILT 2026-11-21]
 *
 * Allies are figures of the same KIND, which is the same test `neighbours` makes from the other
 * side: a character's allies are the other characters and a goblin's are the other goblins. It is
 * crude and it is the game's own line -- there are two sides on this board and nothing in the rules
 * has ever needed a third.
 *
 * **The caster is not among them**, and the vocabulary is what decides that rather than me:
 * `alliesInRange` is *Every ally in range* and `selfAndAllies` is *You and allies in range*, and
 * the second value only exists because the first excludes you.
 *
 * `within` counts squares, Chebyshev, through `squaresBetween`. An ally nobody has placed is left
 * out rather than guessed at, which is `neighbours`' rule and for its reason: an unplaced fight has
 * no geometry, and a step that needs geometry should do nothing rather than invent some.
 */
export function alliesOf(actor, { within = null } = {}) {
  if (!actor || !canvas?.ready) return [];
  const mine = actor.type;
  const out = [];
  for (const token of canvas.tokens?.placeables ?? []) {
    const other = token.actor;
    if (!other || other.id === actor.id || !allied(token, actor)) continue;
    if (within !== null) {
      const away = squaresBetween(actor, token.document ?? token);
      if (away === null || away > within) continue;
    }
    if (!out.includes(other)) out.push(other);
  }
  return out;
}

export function alliedMoveAmount(ally, distance) {
  const system = ally.system;
  const moveIcon = CARDRPG.verbs.move.icon;
  if (system.noTurn || !(system.health?.value > 0)
      || (system.activeConditions ?? []).some(c => CARDRPG.conditions[c.key]?.blocks?.includes(moveIcon))) return 0;
  return system.moveAsPlayed?.(distance).played ?? distance;
}

/** Give one ally a voluntary Move. Their player moves the token as with any other Move. */
async function offerAlliedMove(actor, targets, distance) {
  const options = alliesOf(actor)
    .filter(ally => targets.some(target => isAdjacent(ally, target)))
    .map(ally => ({ ally, played: alliedMoveAmount(ally, distance) }))
    .filter(({ played }) => played > 0);
  if (!options.length) return;

  const allyId = options.length === 1 ? options[0].ally.id : await foundry.applications.api.DialogV2.wait({
    window: { title: "Cover an ally's Move" },
    content: "<p>Which ally will take the step?</p>",
    buttons: [
      ...options.map(({ ally, played }) => ({ action: ally.id, label: `${ally.name} · Move ${played}` })),
      { action: "cancel", label: "Skip", callback: () => null }
    ],
    rejectClose: false
  });
  const selected = options.find(({ ally }) => ally.id === allyId);
  if (!selected) return;

  const { ally, played } = selected;
  const escape = foundry.utils.escapeHTML;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${escape(ally.name)}</strong> may immediately `
      + `<strong>Move ${played}</strong> under ${escape(actor.name)}’s covering shot.</p></div>`
  });
}


/**
 * **The vocabulary's three ally-naming values, each with the reach it means.** [BUILT 2026-11-21]
 *
 * Two readers want this set for unrelated reasons -- a heal wants to know whose Health to mend, and
 * `perAlly` wants to know how many men the caster is being billed for -- and they are the same
 * question. Asking it twice is how *The Shield Line* would come to cover a different line than it
 * charges for.
 *
 * `adjacentAllies` is `alliesInRange` with the reach written into the name, which is why it is a
 * value and not a second field. `alliesInRange` takes its number from `range`, or from `area` for
 * the two miracles that say *every ally within 2* as an area -- the step puts the number in
 * whichever field its shape wanted, and both mean the same distance here.
 *
 * `everyAlly` has no reach at all, which is `null` rather than a large number: a party split across
 * a building is still a party.
 */
const inRange = step => step.range ?? step.area ?? 1;
const ALLY_REACH = {
  everyAlly: () => null,
  adjacentAllies: () => 1,
  alliesInRange: inRange
};

/**
 * **Which side an aura faces, and how far it carries.**  **[BUILT 2026-12-03]**
 *
 * This is the `{ side, reach }` pair `aurasReaching`'s own note asked for by name, and it arrives
 * for the reason that note set: **content asked.** *The Wolf Peak Censer* is an aura pointed at
 * the people standing next to you rather than at the people standing with you, and until it was
 * written there was nothing on the far side of the branch.
 *
 * **The reach halves are the step table's own functions**, not copies of them: an aura within 2
 * and a step within 2 measure the same thing, and the day that arithmetic changes it should change
 * once. What an aura adds is the side, which a step does not need because a step is aimed by
 * whoever played it.
 *
 * **Three keys and not nine.** `everyAlly` is absent on its own stated grounds -- its reach is
 * `null`, *a party split across a building is still a party*, and a thing with no radius is a
 * grant rather than an aura. The five that **pick** somebody (`self`, `oneAlly`, `oneEnemy` and
 * the two single-target shapes) are absent because an aura picks nobody. `everyone` is absent
 * because nothing asks for it yet, which is the same rule that kept this whole table out of the
 * file until today.
 */
const AURA_REACH = {
  adjacentAllies: { side: "ally", reach: ALLY_REACH.adjacentAllies },
  alliesInRange: { side: "ally", reach: inRange },
  /*
   * **And the one that includes the man holding it.**  **[RULED 2026-12-03]**
   *
   * The note above this table used to argue `selfAndAllies` away: *a bonus to yourself is the
   * `bonus` field one line up, and the whole point of the second field is that it is for other
   * people.* That was true of the **Company Standard** and it is not true in general, because an
   * aura and a bonus field differ in three ways that matter:
   *
   *  - an aura gives the bearer the **condition**, which shows on the token and reads as Rallied
   *    to everybody at the table;
   *  - it caps by the **condition's own key**, so two standards do not stack, where two `bonus`
   *    fields cap by their bonus group;
   *  - and it is **renewed by standing there**, so it ends when the thing is dropped rather than
   *    when the sheet is recomputed.
   *
   * *Marshal's Field Colours* wants all three of those for the Marshal as well as the line, and
   * saying so with a `bonus` field would have given him the number without the word.
   */
  selfAndAllies: { side: "ally", reach: inRange, bearer: true },
  enemiesInRange: { side: "enemy", reach: inRange }
};

/** Which allies a step covers. Nobody, for a step that names no allies. */
export function alliesCovered(actor, step = {}) {
  const reach = ALLY_REACH[step.targets ?? ""];
  /* [BUILT 2026-12-30] Where the Air Goes: a heal or a help reaches any ally, whatever the range. */
  return reach ? alliesOf(actor, { within: reachesAnyAlly(actor) ? null : reach(step) }) : [];
}

/* -------------------------------------------- */
/*  Auras                                       */
/*  (see `auraField`, data/fields.mjs)          */
/* -------------------------------------------- */

/**
 * **Whose aura is over this square**, which is `groundFor` asked of figures instead of regions.
 * **[BUILT 2026-12-02]**
 *
 * Fifty-four character tactics are prose in a string map and nineteen of them describe a standing
 * radius effect; this is the field they were waiting for, and `auraField` carries the argument for
 * its shape. **An aura is `imposeGround` with the anchor moved** -- a condition on whoever is in
 * reach, one round at a time, renewed at the start of their own turn and gone by their next one if
 * they walked out -- so the only genuinely new thing here is the question, which is the inverse of
 * the ground's: not *what am I standing in* but *whose aura am I standing in*.
 *
 * **There is no second reach table.** `ALLY_REACH` above already maps a target value to the reach
 * it means, and reading an aura through it rather than through a table of its own settles three
 * things at once:
 *
 *  - `adjacentAllies` is `alliesInRange` at 1 **here as well as there**, decided in one place;
 *  - `everyAlly` excludes itself, because its reach is `null` for its own stated reason (*a party
 *    split across a building is still a party*) and **an aura with no radius is not an aura** --
 *    it is a grant, and `grants` is the field for those;
 *  - every other value is absent from that table and so cannot be an aura either, which is right:
 *    `self`, `oneAlly` and `oneEnemy` **pick somebody** and an aura picks nobody, and
 *    `selfAndAllies` would put the condition on the man holding the standard -- a bonus to
 *    yourself is the `bonus` field one line up, and the whole point of the second field is that it
 *    is for other people.
 *
 * So every aura in the game reaches **allies**, and the side test is the kind test. The
 * enemy-facing half is not here for the reason `FeatureSlateData` has no `aura` field: no content
 * asks for one, and a branch nothing reaches is the thing this project digs out rather than ships.
 * When content does ask, this becomes the {side, reach} pair that `ALLY_REACH` is half of already
 * -- and until then the validator refuses a content value this cannot read, rather than ignoring
 * it in silence.
 *
 * Exported because it answers a question and changes nothing, and two readers want that: the pass
 * below, and anything that wants to *show* a player why they are Rallied. The same split
 * `groundFor` and `groundChips` already make.
 *
 * **An emitter that is down emits nothing.** `(health.value ?? 1) <= 0` is `downedConditions`' own
 * test, said here rather than read off `activeConditions` because this runs for every token on the
 * board once per figure per turn. A man face down is not leading anybody; his standard is on the
 * floor beside him.
 */
export function aurasReaching(actor) {
  if (!actor || !canvas?.ready) return [];
  const out = [];
  for (const token of canvas.tokens?.placeables ?? []) {
    const emitter = token.actor;
    if (!emitter) continue;
    if ((emitter.system?.health?.value ?? 1) <= 0) continue;
    /* **Your own slates are in this loop now**, for the one target value that wants them: the
     * self-skip used to sit here, and whether a standard reaches its bearer is the row's business
     * rather than the figure's -- the same reason the side test moved down. */
    const bearing = emitter.id === actor.id;
    /* **Sides are kinds**, which is the game's own line and the one `alliesOf` draws from the
     * other side. Asked per aura rather than per figure now: whether a standard reaches you
     * depends on which way it points, so the test cannot be made before reading the row. */
    const sameSide = emitter.id === actor.id || allied(emitter, actor);
    for (const slate of emitter.items ?? []) {
      const aura = slate.system?.aura;
      if (!aura?.condition || !(aura.condition in CARDRPG.conditions)) continue;
      /* The one rule about which slates count, unchanged: a feature is simply true, an item has to
       * be equipped, a spell does its work when cast. An unequipped standard rallies nobody. */
      if (!slateCounts(slate)) continue;
      const rule = AURA_REACH[aura.targets];
      if (!rule) continue;
      if (bearing) {
        if (!rule.bearer) continue;
      } else if (rule.side === "ally" ? !sameSide : sameSide) continue;
      const reach = rule.reach(aura);
      if (reach === null || reach === undefined) continue;
      /* Chebyshev, through the one measure in this game. An unplaced figure is left out rather than
       * guessed at, which is `alliesOf`'s rule and for its reason: an unplaced fight has no
       * geometry, and something that needs geometry should do nothing rather than invent some. */
      const away = squaresBetween(actor, token.document ?? token);
      if (away === null || away > reach) continue;
      out.push({ emitter, slate, aura });
    }
  }
  return out;
}

/** Renew conditions from auras in reach at the start of the affected actor's turn. */
export async function imposeAuras(actor) {
  if (!actor?.update) return [];
  const effects = aurasReaching(actor).map(({ aura }) => {
    const bonus = carriedBonus(aura.bonus);
    return { key: aura.condition, value: aura.value, bonus };
  });
  return renewConditions(actor, effects);
}

/**
 * **Who a heal lands on.**  [FIXED 2026-11-21]
 *
 * The heal case healed **the caster**, always, and ignored the step's `targets` -- which is right
 * for eight of the ten heals in the game and wrong for the two that name somebody: *Out of Barren
 * Ground* is `alliesInRange` within 2 and *The Orchard* is `everyAlly`. Brendan's own Signature
 * healed the priest and nobody else.
 *
 * Found while wiring `delay`, which the same two cards carry, and fixed here rather than in the
 * delayed path alone: one of the two routes honouring the field and the other not would be worse
 * than neither doing so.
 *
 * Everything else still means the caster, which is what saying nothing has always meant -- and
 * *everything else* is now read off the one table rather than by naming two of the three values
 * here, which is what left `adjacentAllies` healing the caster instead of the line.
 */
export function healTargets(actor, step = {}) {
  return ALLY_REACH[step.targets ?? ""] ? alliesCovered(actor, step) : [actor];
}

/* -------------------------------------------- */
/*  Steps that happen later                     */
/* -------------------------------------------- */

/** Where a booked step waits. A flag, because it is state about one fight and not about a character. */
const DUE = "due";

/**
 * **A step that happens on a later turn, booked instead of resolved.**  [BUILT 2026-11-21]
 *
 * `delay` has been a field since the slate schema was written, documented as *`2` is at the start
 * of your second turn after this*, and **nothing read it.** Five steps carry one. Two of them have
 * a verb the engine performs, so they resolved **immediately** -- *Out of Barren Ground* is a
 * strength-5 Signature that heals two turns later and it healed now -- and the other three
 * announced themselves in chat two, three and four turns early. The delay was not merely unbuilt;
 * it was silently dropped, and the card looked like it had worked.
 *
 * **The clock is the caster's own turns**, which is what the field says and also the only clock
 * that cannot drift: counting rounds would have had a figure's delay expire early or late depending
 * on where they sit in the initiative order, and counting real turns needs the order to be stable,
 * which it is not. Each of the caster's turns takes one off; at nought it is due.
 *
 * **Booked with its targets as ids**, because two turns is long enough for a token to be deleted
 * and an actor that is gone when it comes due should be skipped rather than thrown over.
 */
export async function bookDelayed(actor, { step = {}, targets = [], source = null } = {}) {
  const turns = Math.max(1, Math.trunc(step.delay ?? 0));
  if (!turns) return false;
  const booked = {
    name: source?.name ?? "",
    verb: step.verb ?? "",
    param: step.param ?? null,
    text: step.text ?? "",
    targets: step.targets ?? "",
    range: step.range ?? null,
    who: targets.map(t => t?.id).filter(Boolean),
    turnsLeft: turns
  };
  const queue = [...(actor.getFlag?.("cardrpg", DUE) ?? []), booked];
  await actor.setFlag("cardrpg", DUE, queue);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong>: `
      + `${booked.name ? `<em>${booked.name}</em> is ` : ""}booked for the start of `
      + `${turns === 1 ? "their next turn" : `their turn in ${turns}`}.</p></div>`
  });
  return true;
}

/**
 * **The verbs a booked step can perform by itself when it comes due**, and it is one.
 *
 * Deliberately a list of one rather than a general dispatcher. The step dispatcher lives in the
 * tray, where it belongs -- it needs the hand, the staged halves and the equipped items -- and a
 * second copy of it here, running two turns later with none of that in scope, would be the kind of
 * duplication this project keeps paying for. So what the clock performs is what needs nothing but
 * an actor and a number, and everything else is announced in its own words at the right moment,
 * for a person to perform. That is the same division ground makes for a shape nobody can place.
 */
const DUE_VERBS = {
  heal: async (actor, booked) => {
    const who = healTargets(actor, booked);
    /* `(healer, { target })`, so the line in chat is spoken by whoever cast it rather than by the
     * person being mended -- which matters most for the card that mends somebody else. */
    for (const target of who.length ? who : [actor]) {
      await resolveHeal(actor, { amount: booked.param ?? 0, target, source: booked.name });
    }
    return who.map(t => t.name).join(", ") || actor.name;
  }
};

/**
 * **One of the caster's turns has started: take one off everything booked, and resolve what is
 * due.**
 *
 * Called from `onTurnStart`, which is once per turn, GM-only and already the clock for conditions
 * and recharges -- so a booked step ticks on exactly the same beat as everything else that waits.
 */
export async function resolveDue(actor) {
  const queue = actor?.getFlag?.("cardrpg", DUE) ?? [];
  if (!queue.length) return 0;
  const keep = [];
  let fired = 0;
  for (const booked of queue) {
    const left = (booked.turnsLeft ?? 1) - 1;
    if (left > 0) {
      keep.push({ ...booked, turnsLeft: left });
      continue;
    }
    fired++;
    const perform = DUE_VERBS[booked.verb];
    const did = perform ? await perform(actor, booked) : "";
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p>${booked.name ? `<em>${booked.name}</em>` : "A step"} comes `
        + `due for <strong>${actor.name}</strong>`
        + `${booked.verb ? `: ${booked.verb}${booked.param ? ` ${booked.param}` : ""}` : ""}`
        + `${did ? ` on ${did}` : ""}`
        + `${booked.text ? ` &mdash; ${booked.text}` : ""}.</p></div>`
    });
  }
  await actor.setFlag("cardrpg", DUE, keep);
  return fired;
}

/** Nothing is owed across a fight, so the queue goes when the fight does. */
export async function clearDue(actor) {
  if ((actor?.getFlag?.("cardrpg", DUE) ?? []).length) await actor.setFlag("cardrpg", DUE, []);
}

/* -------------------------------------------- */
/*  A state of your own that a step waits on    */
/* -------------------------------------------- */

/**
 * **`whileState`: the gate on a step, and what the engine can see of it.**  [BUILT 2026-11-22]
 *
 * Nine values over eleven steps, a dropdown on the step sheet, a column in the schema document,
 * and **no reader anywhere** -- so *The Empty Deck* said *you cannot be harmed at all* and the
 * engine neither knew when that was true nor ever stopped it being claimed when it was false.
 * Four cards declared the gap in words (*a rule that reads your own hand being empty*, *empty
 * hands as a state the engine can read*) while the field above those words read as the answer.
 *
 * **Six of the nine values are a question about the actor and nothing else**, which is the whole
 * reason the field is worth having: hand size, draw pile, both hands, deck size, who is standing
 * near. The other three were an *upkeep* -- a secondary spent every round to keep a thing
 * standing -- which is not a state the engine can read but a price it would have to collect, and
 * those four cards carry their rule in prose now with the gap named. A table of six is the field;
 * a table of nine was the field plus a wish.
 *
 * The rules live in a table rather than a switch for the reason `COST_SCALES` and `ALLY_REACH`
 * do: the vocabulary is in `config.mjs`, so a tenth state should be a line of config and a line
 * here, and a value with no rule is then visibly missing rather than quietly false.
 */
const WHILE_STATES = {
  handEmpty: actor => withSize(actor, "actionHand", n => n === 0),
  /*
   * `handsUsed`, not `handsFree === 2`: capacity is a derived number that a lost hand and *The
   * Hand Given* are both meant to change, and *both hands are empty* is a statement about what is
   * in them. Asking for two free hands would have made the one-handed character uncastable on the
   * school written for giving a hand up.
   */
  handsEmpty: actor => (actor?.system?.handsUsed ?? null) === null
    ? null : actor.system.handsUsed === 0,
  oneCard: actor => withSize(actor, "actionHand", n => n === 1),
  handAndDeckEmpty: actor => {
    const hand = withSize(actor, "actionHand", n => n === 0);
    const pile = withSize(actor, "action", n => n === 0);
    return hand === null || pile === null ? null : hand && pile;
  },
  /*
   * **The deck's own floor, and the label used to name a number the rules forbid.**
   *
   * `CARDRPG.While.ThinDeck` read *10 cards or fewer* and `actionDeckMin` is **12**, so the state
   * could not hold for any legal character: wiring the label faithfully would have built a card
   * that never works. The floor is the authority -- the label was written against an older one --
   * so thin means *pruned as far as the rules allow*, which a sixteen-card starter reaches by
   * giving up four cards. That is a real price for a real discount, which is what the card says
   * it is buying.
   */
  thinDeck: actor => {
    const deck = actor?.system?.actionDeck;
    return deck?.min ? deck.size <= deck.min : null;
  },
  /*
   * The only one that asks the board rather than the sheet, so it is the only one that can be
   * asked when there is no board. Off the canvas `alliesOf` finds nobody, and nobody near is what
   * this state means -- true by accident rather than by measurement, which is the right way round:
   * a priest of Vulpet alone in a corridor with no scene loaded is alone.
   */
  noAllyNear: actor => alliesOf(actor, { within: 2 }).length === 0
};

/**
 * A pile's size, or `null` when this actor has no such pile -- a creature has no hand.
 *
 * **Through `available`, not `cards.size`.**  A card dealt out of a deck stays in the deck flagged
 * `drawn`, and the copy in your hand is the real one, so a draw pile's `cards.size` is the deck's
 * whole printed contents and not the number of cards left to draw -- it would have made *hand and
 * draw pile both empty* a state that can never hold, on the one card in the game built on it. The
 * helper that knows this has existed since the first deal and says so in its own comment; the live
 * probe is what found that this was not using it.
 */
function withSize(actor, which, ask) {
  const id = actor?.system?.decks?.[which];
  const stack = id ? game.cards?.get(id) : null;
  return stack ? ask(available(stack).length) : null;
}

/**
 * **Does that state hold for this actor right now?** `true`, `false`, or `null` for *cannot say*.
 *
 * The third answer is not fastidiousness. These states are read off a player's hands and piles,
 * and a creature has neither -- it owns a deck and a discard and no hand at all. Folded into
 * `false` it would make every gated spell refuse itself in an NPC's hands; folded into `true` it
 * would make every one of them always on. Unreadable is its own answer, and the two callers treat
 * it differently: the card prints the gate without greying it, and the cast is not refused.
 */
export function stateHolds(actor, which) {
  const rule = WHILE_STATES[which];
  if (!actor || !rule) return null;
  const held = rule(actor);
  return held === null || held === undefined ? null : !!held;
}

/** The phrase off the vocabulary, which is the card's own words and not a second wording. */
export function stateWords(which) {
  const key = CARDRPG.whileStates[which];
  return key ? (game.i18n?.localize(key) ?? which) : "";
}

/**
 * **Is this spell's state not the state you are in?**
 *
 * Beside `refusesTiming` and shaped like it, and called from the same three lines of the tray for
 * the same reason: these steps have no effect at all while their state is false -- *you cannot be
 * harmed*, *you may Strike with no item* -- so a cast made outside the state is a slot and a
 * price paid for nothing. The timing increment settled where that guard goes; this one only adds
 * the third question.
 *
 * Refused on `false` alone. `null` means the engine cannot see this actor's hand, and a guard that
 * fires on *I do not know* is a guard that stops the game over its own blind spot.
 */
export function refusesState(actor, slate, { what = "that" } = {}) {
  const which = slate?.system?.effect?.whileState ?? "";
  if (!which) return false;
  if (stateHolds(actor, which) !== false) return false;
  ui.notifications?.warn(`${slate.name} only does anything ${stateWords(which).toLowerCase()}: `
    + `${what} would cost you the slot and do nothing.`);
  return true;
}

/**
 * **Is this the wrong moment for this spell?**  [BUILT 2026-11-21]
 *
 * Beside `refusesAction` and shaped like it -- warn, and return true -- because it is the same kind
 * of answer at the same point in a turn: something about the state of play means this cannot be
 * cast, and the player is told which thing.
 *
 * The rule is read off `CARDRPG.timings` rather than written here. Four values, two flags, and the
 * flags are the two things the engine can honestly know: whether a fight is running and whose turn
 * it is. A fifth timing arrives as a line of config, not as a case in here.
 *
 * **`started`, not merely existing.** A combat document created and not begun is not a fight, and
 * *before the fight* is precisely the window between those two -- gating on the document's
 * existence would have made the two cards that want it uncastable at the one moment they are for.
 */
/**
 * **A \u2726 Cast half's gifts, folded onto the spell's own effect.**  **[RULED 2026-11-26]**
 *
 * One rule, and it is the whole of what makes a pair of cards readable without a lawyer:
 * **a Cast half can make a spell better and never different.**
 *
 * So each field folds the way its own arithmetic already folds elsewhere in this engine. `mod`
 * **adds**, because two modifiers on one action have added since the first card half was played.
 * `range` and `ignores` take the **greater** and the **sum** respectively, which is exactly what
 * `verbLine` and a step's `ignores` already do one level down -- a bodkin on a crossbow is both
 * things at once. The three straight-throughs are **or**, which is a boolean's greater-of.
 *
 * What is deliberately NOT here is anything that would change the spell instead of improving it.
 * `area` and `areaKind` would turn a bolt into a blast, `condition` would make a card's rider
 * into a different spell's effect, and `targets` would point a miracle at somebody the player
 * who prepared it never chose. A card wanting any of those should print it as a **second step on
 * the same half**, where it resolves beside the cast and reads as its own line -- which is how
 * *The Arm Across* gives Block and how *The Writ* names the guilty.
 *
 * **A card half with no gifts returns the effect untouched**, same object and all, so a plain
 * \u2726 Cast is not a cast through a filter.
 */
export function castWith(effect, step) {
  if (!effect) return effect;
  const better = {};
  if (step.mod) better.mod = (effect.mod ?? 0) + step.mod;
  if (step.range && step.range > (effect.range ?? 0)) better.range = step.range;
  if (step.ignores) better.ignores = (effect.ignores ?? 0) + step.ignores;
  for (const through of ["ignoresArmour", "ignoresBlock", "ignoresCover"]) {
    if (step[through] && !effect[through]) better[through] = true;
  }
  return Object.keys(better).length ? { ...effect, ...better } : effect;
}

/**
 * **What bars this spell's timing right now**, as the key of the rule that bars it.
 * **[BUILT 2026-11-26]**
 *
 * Pulled out of `refusesTiming`, which warned and returned a boolean and was therefore unusable by
 * anybody who needed the answer without the sentence. A ✦ Cast half offers a **menu** of what you
 * may cast, and a menu is a face: one listing a ritual in the middle of a fight promises what the
 * resolver will refuse, which is the defect this file keeps a standing rule about. `stateHolds` is
 * `refusesState`'s half of the same split and has always been separate; this is the other one.
 *
 * @returns {string} "" when the moment allows it, otherwise the barring rule's own flag.
 */
export function timingBars(actor, slate) {
  const timing = slate?.system?.effect?.timing ?? "";
  const rule = timing ? CARDRPG.timings[timing] : null;
  if (!rule) return "";
  const fight = game.combat?.started ? game.combat : null;
  if (rule.notInFight && fight) return "notInFight";
  if (rule.notOnYourTurn && fight && fight.combatant?.actor?.id === actor?.id) {
    return "notOnYourTurn";
  }
  return "";
}

export function refusesTiming(actor, slate, { what = "that" } = {}) {
  const bars = timingBars(actor, slate);
  if (!bars) return false;
  const timing = slate?.system?.effect?.timing ?? "";
  const label = game.i18n?.localize(CARDRPG.timings[timing]?.label) ?? timing;

  if (bars === "notInFight") {
    ui.notifications?.warn(`${slate.name} is ${label}: ${what} cannot happen while the fight `
      + "is on.");
    return true;
  }
  ui.notifications?.warn(`${slate.name} is a ${label}: it answers somebody else's turn, and `
    + "this one is yours.");
  return true;
}

/**
 * **Everything standing in an area's footprint**  **[BUILT 2026-11-27]**
 *
 * core-rules 11: *Area X — hits the target square and all squares within X of it*, and the icon
 * table says what "hits" covers: a **Blast** catches *everyone in the area — enemies, allies and
 * you, if you're in it*, where an **Aimed** area catches *only your enemies*.
 *
 * None of that happened. An area was targeted by hand, `area` was read for exactly one thing — the
 * disadvantage a ranged or area attack takes with an enemy adjacent — and nothing computed a
 * footprint. So a player simply did not target themselves or their party, the sentence cost
 * nothing, and the difference between the cheap icon and the dear one was decoration. It was found
 * from the other side: `sim/combat_sim.py` had the same hole, and charging a caster for their own
 * Blast cost the Caster starter deck 1.3 points of win rate
 * (../../../sim/analysis-2026-11-27.md).
 *
 * **The aim point is the first target**, which is the smallest change that makes the rule real: the
 * player still picks a creature, and the area is measured from the square that creature is in.
 * Picking an empty square would want its own targeting UI and is the next thing this asks for.
 *
 * Returns `null` rather than an empty list when there is no canvas to measure on, so a caller can
 * tell "nothing is in it" from "nothing can be measured" and leave the hand-picked targets alone.
 */
export function areaTargets(aim, size, { aimed = false, actor = null, point = null } = {}) {
  const hub = point ? { ...point, width: 0, height: 0 } : aim?.getActiveTokens?.()[0];
  if (!hub || !canvas?.ready) return null;
  const out = new Map();
  for (const token of canvas.tokens.placeables) {
    if (!token.actor) continue;
    const away = squaresBetween(hub, token);
    if (away === null || away > size) continue;
    /* Aimed spares your own side, and the caster is on it. A Blast spares nobody. */
    if (aimed && actor && (token.actor === actor || allied(token, actor))) continue;
    if (!out.has(token.actor) || away < out.get(token.actor)) out.set(token.actor, away);
  }
  /*
   * Aimed at a square there is no chosen figure, and the first one caught is the one the advantage
   * read and the fate draw come off. So it is the nearest to the square, not whoever the scan met
   * first. Aimed at a token, the order is left as it was: the token is first by the caller's hand.
   */
  const caught = [...out.keys()];
  return point ? caught.sort((a, b) => out.get(a) - out.get(b)) : caught;
}

/**
 * **Is this attack a shot, or a blow?**  **[FIXED 2026-12-12]**
 *
 * A reach of more than one square made an attack ranged, decided from the item alone. That is
 * right for a bow and wrong for a weapon with two modes: a Dagger is `range 3 thrown` and tagged
 * `melee`, and stabbing the goblin beside you is not throwing at it. Read as a throw it took
 * the ranged-in-melee disadvantage, could not be Parried, and lost the advantage against a
 * Prone target (equipment.md, *a thrown weapon has two modes*).
 *
 * So a weapon tagged both `melee` and `thrown` is a **stab when its target is adjacent** and a
 * throw when the target is further away. The target is the first one, which is how the
 * resolver already settles ranged-in-melee and advantage: one draw, decided from where it was aimed.
 * A step that names its own range (*a thrown knife card*) is a throw wherever the target stands, and
 * with no board to measure the item decides as before.
 */
export function isRangedAttack(actor, { item = null, line = null, step = {}, target = null } = {}) {
  const reach = !!(line?.range && line.range > 1) || !!(step?.range && step.range > 1);
  if (!reach || (step?.range && step.range > 1)) return reach;
  const tags = item?.system?.tags;
  const tagged = tag => (typeof tags?.has === "function" ? tags.has(tag) : (tags ?? []).includes?.(tag));
  if (!tagged("melee") || !tagged("thrown")) return reach;
  const mine = actor?.getActiveTokens?.()[0];
  const theirs = target?.getActiveTokens?.()[0] ?? target?.token?.object ?? null;
  if (!mine || !theirs) return reach;
  return !isAdjacent(mine, theirs);
}

/**
 * **Invisible ends when you attack an enemy.**  **[RULED 2026-12-27]** core-rules 7: *ends early if
 * you Strike or Cast at an enemy.* Taken off once the draw is made, so the attack it was hiding
 * still lands as aimed -- and nothing after it can.
 */
async function revealOnAttack(actor, verb, targets) {
  if (verb !== "strike" && verb !== "cast") return;
  const stored = actor?.system?.toObject?.().conditions ?? [];
  if (!stored.some(c => c.key === "invisible")) return;
  if (!targets.some(t => t && t.id !== actor.id && opposed(t, actor))) return;
  await actor.update({ "system.conditions": stored.filter(c => c.key !== "invisible") });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> attacks, and is no longer `
      + "Invisible.</p></div>"
  });
}

/** The item a Disarmed took from this figure, or "" (core-rules 7). */
/**
 * **What a Disarm can knock away**  **[RULED 2026-12-27]**: the weapon in hand that Strikes, and
 * never a `natural` one -- a dragon does not drop its teeth. `null` when there is nothing, and then
 * the Disarmed does not land.
 */
export function disarmable(target) {
  return (target?.items?.contents ?? [...(target?.items ?? [])]).find(i => i.type === "item"
    && i.system.equipped && i.system.equippedSlot === "hands"
    && (i.system.verbs?.strike?.value ?? null) !== null && !itemMeets(i, { tag: "natural" })) ?? null;
}

export function disarmedOf(actor) {
  return (actor?.system?.conditions ?? []).find(c => c.key === "disarmed")?.item ?? "";
}

/**
 * **Invisible to this figure.**  **[RULED 2026-12-27]** Spiritualism's Tactic and the Silvered Head
 * hear an Invisible enemy within their reach (`seesInvisible`). One reading, so an attack and a
 * reaction shot -- an Overwatch, a Counter -- cannot disagree about who can be seen.
 */
export function unseenBy(actor, target) {
  if (!carries(target, "invisible")) return false;
  const listening = actor?.system?.seesInvisible ?? 0;
  return !(listening > 0 && (squaresBetween(actor, target) ?? Infinity) <= listening);
}

/** A reaction shot held because its mark cannot be seen: said, and nothing is spent. */
async function holdsFire(actor, enemy, option) {
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> holds `
      + `${option?.item?.name ?? "the reaction"}: <strong>${enemy.name}</strong> is Invisible, `
      + "and a reaction does not reach what it cannot see. Nothing is spent.</p></div>"
  });
}

/**
 * **Whoever put a condition there, as the figure on the board.**  **[BUILT 2026-12-27]**
 *
 * The token the condition kept, when it kept one. Otherwise the figure that actor is, when only one
 * of it is placed, and the actor itself when none is; a pack that shares the id and kept no token
 * names nobody, because guessing which goblin it was would accuse the wrong one.
 */
export function causeOf(condition) {
  const token = condition?.creatorToken ? globalThis.fromUuidSync?.(condition.creatorToken) : null;
  if (token?.actor) return token.actor;
  const id = condition?.creatorId;
  if (!id) return null;
  const placed = (globalThis.canvas?.tokens?.placeables ?? []).filter(t => t.actor?.id === id);
  if (placed.length === 1) return placed[0].actor;
  return placed.length ? null : (game.actors?.get(id) ?? null);
}

/**
 * **An accusation: whoever put this condition there is Judged (1).**  **[BUILT 2026-12-27]**
 * *Steady the Hand*. Only an enemy is accused; the line says so when there is nobody to accuse.
 */
export async function accuse(actor, condition) {
  const cause = causeOf(condition);
  if (!cause || cause === actor || !opposed(actor, cause)) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> accuses nobody: whoever `
        + "put it there is not an enemy on the field.</p></div>"
    });
    return null;
  }
  return resolveCondition(actor, { step: { condition: "judged", duration: 1 }, target: cause });
}

/** Who compelled this figure, as an actor, or null. */
export function compellerOf(actor) {
  const id = (actor?.system?.conditions ?? []).find(c => c.key === "compelled")?.creatorId;
  return id ? (game.actors?.get(id) ?? null) : null;
}

export async function resolveAttack(actor, {
  verb = "strike", item, mod = 0, targets = [], step = {}, ammo = null, payload = null,
  using = null, aimAt = null, plain = false, spent = null
}) {
  if (refusesAction(actor, { what: `a ${verb}` })) return null;
  if (step.damageFromConditions && targets.length !== 1) {
    ui.notifications.warn("Select one target.");
    return null;
  }
  const line = item?.system.verbs?.[verb];
  if (!line || line.value === null) {
    ui.notifications.warn(`${item?.name ?? "That item"} has no ${verb} line.`);
    return null;
  }
  if (step.requiresTarget?.length) {
    targets = targets.filter(target => meetsTargetRequirement(target, step));
    if (!targets.length) {
      ui.notifications.warn(`${targetRequirementText(step)}.`);
      return null;
    }
  }

  /*
   * Suitability is the one rule ammunition has that is not about effect, and it is checked here
   * rather than in the picker: a nock that reaches the resolver from a macro or a replayed flag
   * has to meet the same rule as a nock that came from a click.
   */
  if (ammo && !ammo.system.suits(item)) {
    ui.notifications.warn(`${ammo.name} does not suit ${item.name}.`);
    return null;
  }
  /*
   * **An empty reload weapon does not shoot.**  **[RULED 2026-12-12]** The tray refuses a
   * character's turn before a card is paid; this is the backstop for every other road here. A
   * creature never plays a Ready, so the Strike its intent called for loads the weapon instead.
   */
  /* **[RULED 2026-12-13] A Lance is a horse's weight**, and without the horse it is not a Strike. */
  if (verb === "strike" && item?.system?.tags?.has?.("mounted") && !isMounted(actor)) {
    ui.notifications.warn(`${item.name} needs a mount.`);
    return null;
  }
  /* [RULED 2026-12-27] Disarmed takes the Strike of the item it knocked away, and no other. */
  if (verb === "strike" && item && disarmedOf(actor) === item.id) {
    ui.notifications.warn(`${actor.name} is Disarmed of ${item.name}: it cannot Strike with it.`);
    return null;
  }
  if (verb === "strike" && unloaded(actor, item)) {
    if (actor.type !== "character") {
      await loadWeapons(actor, [item], { say: " instead of shooting" });
      return null;
    }
    ui.notifications.warn(`${item.name} is not loaded. A \u21c4 Ready loads it.`);
    return null;
  }
  const shot = ammo ? ammo.system.shot : null;
  const effect = ammo?.system.shotEffect ?? "";

  // Read the original target before Fate and reactions alter the attack.
  const base = step.damageFromConditions
    ? (targets[0].system.activeConditions?.length ?? 0)
    : (item.system.valueFor?.(verb) ?? line.value);
  /* `plain`: a number printed on a card nobody chose to play (a Rage), which no feature, item or
   * condition of the attacker's adds to. */
  const bonuses = plain ? { total: 0, applied: [], blocked: [] }
    : collectBonuses(actor, verb, item, { using });
  /* [BUILT 2026-12-27] A second weapon, through an extended group: it adds its own Strike line. */
  const joined = plain || step.damageFromConditions || verb !== "strike" ? null : lineExtra(actor, "strike", item, { spent });
  const before = base + (joined?.value ?? 0) + mod + (shot?.mod ?? 0) + bonuses.total;

  const ranged = isRangedAttack(actor, { item, line, step, target: targets[0] ?? null });
  const areaSize = Number(line.area || step.area || shot?.area || 0);
  const area = !!areaSize;
  /* Blast is the default and the cheap one (core-rules 11); Aimed spares your side. */
  /* [RULED 2026-12-27] The Discriminating Wand: your Blasts count as Aimed. Read at the attack, so
   * a blast that heals or helps still reaches your own side. */
  const aimed = (step.areaKind ?? line.areaKind ?? shot?.areaKind ?? "blast") === "aimed"
    || (area && inUseItem(actor, "Discriminating Wand"));
  /*
   * **The aim point, kept before the footprint replaces the target list.** `advantageFor` settles
   * from the first target and there is only one draw, so the square the player picked has to
   * survive being widened.
   */
  /* **Or a square, for an area.**  **[RULED 2026-12-12]** `aimAt` is the top-left of the square
   * the player picked; with it there is no aimed figure, and the footprint is measured from the
   * square. Without an area a square is nothing to aim at, and it is ignored. */
  const square = area && aimAt ? aimAt : null;
  const aim = square ? null : (targets[0] ?? null);
  /*
   * **Invisible stops a single target being picked.**  **[RULED 2026-11-28]**
   *
   * conditions.md has printed *Enemies can't target you* since there were conditions, and for all
   * that time the engine did something else instead: `grantsAdvantage` handed the invisible figure
   * advantage on its own attacks and nothing anywhere stopped one being targeted. It was the one
   * condition whose written effect and implemented effect were different things, and the clause
   * beside it is what settles which of the two is right -- *ends early if you Strike or Cast*
   * only makes sense for a condition you are hiding behind. A purely offensive Invisible that
   * expires the moment you attack spends itself on the attack it was buying.
   *
   * **The area is the exception and it is the rule's own** (core-rules 7): *Invisible needs an
   * area, not a target, because there is no other way to reach it.* So this guard asks `area`
   * rather than refusing outright, and a Blast still finds whoever is standing in it.
   *
   * **Before the fate draw and before anything is paid**, which is the same reason `refusesAction`
   * sits where it does: a refused attack must cost nothing.
   */
  /*
   * **And `seesInvisible` is the permission that buys past it.** The *Silvered Head* is 90 gold
   * for *you may target an Invisible enemy you have seen this fight*, and until this guard existed
   * there was nothing for it to permit -- the note on the shot-effect switch below said so in as
   * many words, and said the field was data rather than prose *the day that question is answered*.
   * Refusing the target without reading it would have made the item worse than useless: a piece
   * the engine actively blocked.
   */
  const seesInvisible = effect === "seesInvisible";
  if (!area && !seesInvisible) {
    /* `carries` and not a local reader: `conditionsOf` is scoped inside `advantageFor`, and
     * reaching for it here would have been a ReferenceError that only fires on a real attack --
     * which `node --check` cannot see and a live probe can. */
    /* [RULED 2026-12-27] Spiritualism's Tactic: within its reach, an Invisible enemy is not. */
    const unseen = targets.find(t => unseenBy(actor, t));
    if (unseen) {
      ui.notifications?.warn(`${unseen.name} is Invisible and cannot be targeted. `
        + "An area reaches them; a single target does not.");
      return null;
    }
    /* [BUILT 2026-12-30] At Home in the Dark refuses a target outright. */
    const refused = targets.map(t => cannotTarget(actor, t, { verb })).find(Boolean);
    if (refused) {
      ui.notifications?.warn(refused);
      return null;
    }
  }
  if (areaSize) {
    const caught = areaTargets(aim, areaSize, { aimed, actor, point: square });
    if (caught) targets = caught.filter(target => meetsTargetRequirement(target, step));
    /* [BUILT 2026-12-30] The Sphere Holds: your own Blast spares you, and only you. */
    if (caught && !aimed && sparedByOwnBlast(actor)) {
      const me = actor?.getActiveTokens?.()[0]?.actor ?? actor;
      targets = targets.filter(target => target !== me && target.id !== actor.id);
    }
  }
  /*
   * **Which row in the footprint is the caster, and it is not an `===` on what was passed in.**
   *
   * `areaTargets` hands back `token.actor`, which is the right thing to damage -- for an
   * **unlinked** token that is the token's own synthetic actor and not the base one. So a caster
   * whose token is unlinked would never have matched the actor this function was called with, and
   * *your own Blast ignores your armour* would have been a rule that fired only for linked tokens.
   * Found by a live probe: the footprint came back *Starter Warrior, Goblin, Goblin* and the
   * identity test on the hero was still false.
   */
  const myself = actor?.getActiveTokens?.()[0]?.actor ?? actor;

  /*
   * The combo clause. `advantage` has to be settled before the draw and there is only one draw, so
   * like the ranged-in-melee rule it is decided from the first target -- the existing compromise,
   * not a new one. `mod` is settled per target AFTER the draw, because an Area may catch one Wet
   * goblin and one dry one and they must not take the same damage.
   */
  const when = step.when?.needs ? step.when : null;

  // One draw for the whole action, aimed where the player aimed it.
  const first = aim ?? targets[0] ?? null;
  const { mode, reasons } = advantageFor(actor, first, {
    ranged, area, cast: verb === "cast", when, ignoresCover: effect === "ignoresCover",
    afterMove: step.advantageAfterMove ?? 0, verb
  });
  const fate = await drawFate(actor, step.noDamage ? 0 : before, mode,
    { why: item ? `${verb} with ${item.name}` : verb });
  /* Nobody Remembers Your Face: the first enemy to attack is spent the moment it draws. */
  await noteAttacked(actor, targets);
  /* The shot is gone the moment it is drawn for, hit or miss. */
  if (verb === "strike") await spendShot(actor, item);
  /* [RULED 2026-12-27] And so is a thrown weapon that is not one of a brace, hit or miss. */
  if (verb === "strike" && ranged) await throwAway(actor, [item, joined?.item]);
  /* Spent by the action it was claimed for. The reason is already in `reasons`, so the record
   * survives the claim. */
  await clearEdge(actor);
  /* [BUILT 2026-12-31] The Call's advantage is spent by the attack it helped. */
  if (calledUp(actor) && reasons.some(reason => reason.includes(ruleName("theCall")))) {
    await actor.setFlag("cardrpg", "calledUp", null);
  }
  await revealOnAttack(actor, verb, targets);
  // A Miss is a shot that went wide: nothing arrives, so nothing the piece promised arrives either.
  const missed = fate.used?.system.special === "miss";
  // A control attack draws Fate as usual. On contact, only the card's stated effect lands.
  if (step.noDamage) {
    const action = game.i18n.localize(CARDRPG.verbs[verb]?.label ?? verb);
    await postResult({ outcome: missed ? "Miss" : "Hit", tone: missed ? "bad" : "good", title: action,
      who: actor.name, headline: missed ? "Nothing lands" : "No damage: the card's effect lands",
      lines: [targets.length ? "Against " + targets.map(t => t.name).join(", ") : "No target"] },
      { fate: fate.used, actor });
    return { fate, rows: [], bonuses, missed, nocked: null, caught: targets };
  }
  /*
   * **A Critical always gets at least one point through.**
   *
   * The rule exists because of a count: **15 of the roster's 112 creatures could not hurt a
   * character in Plate at all** -- not on a Critical, not ever. A Scrip's Nip is 1, doubled to 2,
   * against four points of armour; a Townsfolk's Dagger is 2, doubled to 4, against four. An
   * encounter built from any of them was unlosable, which is not a difficulty setting, it is the
   * absence of a fight.
   *
   * It is a **floor on the Critical and nothing else**, which is what makes it cheap: a goblin's
   * spear is 3, doubled to 6, and already gets 2 through four points of armour -- so the floor
   * never fires in any published encounter and changes none of their numbers. It fires exactly
   * where the attack was too small to matter, which is exactly where the problem was.
   *
   * It also keeps armour doing its job. Nineteen of twenty faces are still stopped dead; what
   * changes is that the one card whose whole purpose is *this one gets through* now does.
   */
  const critical = fate.used?.system.special === "crit";
  /*
   * **One draw per action, like the fate draw it hangs off** (core-rules 6). An Area attack that
   * crits draws one critical card and every target gets the same answer, which is the rule fate
   * already follows and the only one that keeps a Blast legible.
   *
   * The conditions it carries land on the **first** target, because a card that stripped the armour
   * off *everyone it hit* would be a different and much larger card -- more so now that Exposed
   * takes armour to 0 rather than down by 2. The faces are printed either way.
   */
  const crit = critical
    ? await drawCritEffect(actor)
    : { doubles: true, faces: [], lines: [], riders: [] };
  /*
   * **And the undoubled figure, which the deck may send us back to.**
   *
   * `fate.result` has the doubling baked in by `FateCardData#apply`, and that is right for a check
   * and a heal -- only an attack asks the deck what the critical did. So a face that is not
   * *Full Force* resolves at the value the attack would have had, and the card's own
   * effect is what it bought instead.
   */
  const landed = critical && !crit.doubles ? before : fate.result;

  const rows = [];
  const coveredTargets = [];
  for (const target of targets) {
    // `ignores N armor` comes off the armour, never off Block: a crossbow bolt finds a gap in
    // plate, it does not get past a raised shield (core-rules 5 keeps the two separate).
    const pierce = (line.ignores ?? 0) + (step.ignores ?? 0) + (shot?.ignores ?? 0);
    /*
     * **And the two total forms, which say what a number cannot.**
     *
     * `ignoresArmour` is not `ignores: 99` with better manners. A number is SUBTRACTED, so it can
     * be out-armoured and it reads as a quantity somebody chose; this is armour counted as zero
     * whatever the target happens to be wearing, which is what *Bring It Down* means when it says
     * a door's armour does not apply to a thing swung at a door.
     *
     * Both exist on the combo clause as well, because the openings are where they belong:
     * *Between the Plates* goes through plate only against a target it has Marked, and the gap it
     * names is the Mark. A flag that could only be unconditional would have made that card either
     * always-on or still prose.
     */
    const against = who => {
      const opening = !!(when && carries(who, when.needs));
      /*
       * **Your own Blast ignores your armour**  **[RULED 2026-11-27]**
       *
       * You set it off and you are standing inside it rather than facing it, so there is no front
       * to put a coat between. It exists because the half of the Blast rule that is supposed to
       * deter you was switched off exactly where it was needed: a caster in **Plate** took
       * `max(0, 2 - 4)` from their own Fire Wand, which is **nothing**, so the best-armoured
       * caster in the game could stand in their own fire for free.
       *
       * **Narrow on purpose.** An ally caught in it keeps their coat, and nothing an area does to
       * an enemy changes -- so this does not become a universal armour bypass competing with the
       * eight items that buy `ignores N armor` and pay for it.
       */
      const ownBlast = !!areaSize && !aimed && (who === myself || who === actor);
      const hadArmor = ownBlast ? 0 : (who.system.armor ?? 0);
      const held = who.system.blockNow ?? who.system.block ?? 0;
      /* [RULED 2026-12-26] A Kite Shield in hand: a Block counts one more against a ranged hit.
       * [RULED 2026-12-27] Two add, as everything outside a bonus group does. */
      const hadBlock = held > 0 && ranged
        ? held + (who.items?.contents ?? [...(who.items ?? [])]).filter(i => usableEquipment(i))
          .reduce((sum, i) => sum + rangedGuard(i, true), 0)
        : held;
      const { armor, block, pierced, rounded } =
        defencesAgainst({ armor: hadArmor, block: hadBlock, pierce, step, when, opening });
      const combo = (opening ? (when.mod ?? 0) : 0)
        + (step.perAdjacentAlly ? step.perAdjacentAlly * alliesBeside(actor, who) : 0);
      /*
       * **A Miss deals nothing, and the combo bonus was getting past it.**  **[FIXED 2026-12-06]**
       *
       * `apply` returns 0 for a Miss, so `landed` is 0 -- and this line then added the opening's
       * bonus to it. *Hammerblow* against an Off-Balance target dealt **2 on a drawn Miss**, which
       * is the one face in the deck whose whole meaning is that the blow did not land.
       *
       * The reaction block below already says the rule in writing -- *a Miss costs the defender
       * nothing; `incoming` is 0 on a Miss, which is the whole of that rule* -- and it was true of
       * every attack without an opening, which is most of them. A modifier is a modifier to
       * damage, and on a Miss there is no damage to modify.
       */
      /* [BUILT 2026-12-27] *One Opening*: doubled against an open or unaware target, before
       * armour and Block. A Full Force critical already doubled it, and is the same doubling. */
      const doubled = !!step.doubleOnOpening && (anyOpening(who) || notYetActed(who))
        && !(critical && crit.doubles);
      const got = missed ? 0 : Math.max(0, (landed + combo) * (doubled ? 2 : 1) - armor - block);
      return { armor, block, combo, pierced, rounded, hadArmor, hadBlock, doubled,
        /* The floor is on the total, after armour and Block, so a Critical is never shrugged off
         * entirely however the target is defended. */
        incoming: critical ? Math.max(1, got) : got };
    };

    /*
     * Reactions, in the two steps core-rules 3 gives, and both AFTER the draw: a reduction fires on
     * a serious hit, so a Miss costs the defender nothing -- `incoming` is 0 on a Miss, which is the
     * whole of that rule.
     *
     * 1. REDIRECTION changes who is being hit, so it goes first; the original target is never
     *    asked to spend a card against a blow an ally has already taken for them.
     */
    /*
     * **A deflect comes before a bodyguard**, because they answer the same blow from opposite
     * sides: a bodyguard steps in front of it and a deflect sends it somewhere else entirely.
     * Nobody has to step in front of a blow that is no longer arriving.
     */
    /* [BUILT 2026-12-31] Never Cornered: the Acrobat may step before the blow lands, and a step
     * out of the attacker's reach makes it miss them. */
    if (!missed && against(target).incoming > 0) {
      const stepped = await neverCornered(actor, target, step.range ?? actor.system.rangeOnLine?.(line, item, verb) ?? 1);
      if (stepped?.escaped) {
        rows.push({ name: target.name, armor: 0, block: 0, combo: 0, dealt: 0, away: stepped.away,
          reach: stepped.reach, beyond: false, pierced: 0, rounded: 0, opening: null, doubled: false,
          down: false, wound: false, guard: null, reactions: [], escaped: ruleName("neverCornered") });
        continue;
      }
    }
    const sent = missed ? null : await deflectHit(actor, target, against(target).incoming);
    /* [RULED 2026-12-31] The Charge and The Drum Does Not Stop: every reaction answering this
     * Strike reduces half as much. A modifier, not a wall, so the Bodyguard may still step in. */
    const blunted = verb === "strike" && !missed ? bluntedReactions(actor, target) : "";
    const guard = (missed || sent) ? null
      : await redirectHit(actor, target, against(target).incoming);
    const taker = sent?.actor ?? guard?.actor ?? target;
    if (!missed && when?.allyMove && taker.system.health.value > 0
        && opposed(taker, actor) && carries(taker, when.needs)) {
      coveredTargets.push(taker);
    }

    // 2. REDUCTION, to whoever is the target now. A blow a Bodyguard took is the Bodyguard's: the
    //    original target is not asked, and the Bodyguard has spent the card that stepped in.
    const { armor, block, combo, pierced, rounded, hadArmor, hadBlock, incoming, doubled } = against(taker);
    /*
     * **A step that goes round Block is not offered a shield to go round.**
     *
     * The option is filtered rather than the reduction zeroed afterwards, and the difference is
     * the defender's hand: paying the chosen reaction spends its card, so leaving Block in the list
     * would turn it sideways for nothing and the player would never learn why. Parry is left
     * alone on purpose -- this ignores Block, and a Parry is not a Block.
     */
    /* And the drummer's own guard: a Valtor priest's reactions reduce half as much as well, and so
     * does an answer from a figure carrying an opening the Inquisitor put there (Nobody Lies
     * Twice). Known before the reactions are chosen, so a card that would take off nothing stays. */
    const halving = [blunted, hasRule(taker, "drum") ? `${ruleName("drum")}: ${taker.name} keeps no guard` : "",
      liesTwice(taker, actor)].filter(Boolean);
    const halve = n => halving.length ? Math.floor(n / 2) : n;
    const answers = reactionsFor(taker, "hit", { melee: !ranged, attacker: actor })
      .filter(option => !(rounded && option.key === "block"));
    const chosen = (missed || guard?.actor)
      ? []
      : chooseReactions(answers,
        { incoming, health: taker.system.health.value, floor: healthFloor(taker),
          anyHit: !!taker.system.anyHitReacts && !!actor && isAdjacent(actor, taker),
          halved: halving.length > 0 });
    const spent = [];
    for (const option of chosen) {
      const paid = await spendReaction(taker, option);
      if (paid) spent.push(paid);
    }
    const reduced = halve(spent.filter(r => r.key !== "use").reduce((sum, r) => sum + (r.reduce ?? 0), 0));
    if (halving.length && (spent.some(r => r.key !== "use") || guard?.actor)) {
      await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p>Every reaction that answers it reduces half as much: `
          + `<em>${halving.join("; ")}</em>.</p></div>` });
    }

    const damage = Math.max(0, incoming - (guard?.actor ? halve(guard.reduce ?? 0) : reduced));

    // A Defend secondary or reaction covers one attack, so it is spent whatever it stopped; a
    // primary holds until the start of the defender's next turn and is cleared there instead.
    const { dealt, dropped, woundReason, wounded } = await applyHarm(taker, damage, {
      hit: true,
      update: block ? spentBlock(taker) : {}
    });
    /* *Cleave to the Bone*: the wound is the individual's, the lost round is its kind's. */
    if (wounded && taker.type === "npc"
      && actor.items?.some(i => i.type === "feature" && i.system.woundsConfuse)) {
      await confuseTheKind(actor, taker);
    }
    if (!missed && when?.remove && CARDRPG.shakeable(when.needs) && carries(taker, when.needs)) {
      await resolveShake(actor, { target: taker, key: when.needs, all: true });
    }
    /* [RULED 2026-12-26] A weapon that answers a kill: a creature this blow dropped is dead (core-rules 8),
     * and the fight remembers it for a blade whose obligation is to be fed. */
    if (!missed && item && dropped && taker.type === "npc") {
      await runTriggers(actor, item, "kill", { targets: [actor] });
      /* [FIXED 2026-12-27] Fed by its own kills only: the flag names the blade that killed, so a
       * bow's kill no longer spares the Hungry Blade's bearer. */
      if (game.combat?.id) await actor.setFlag("cardrpg", `kills.${item.id}`, game.combat.id);
    }
    /* [RULED 2026-12-31] No Second Thought: an enemy your Strike drops lets you Move 1 at once.
     * Said rather than moved, the way a covering shot's step is: the player moves the token. */
    if (!missed && dropped && verb === "strike" && hasRule(actor, "secondThought") && opposed(taker, actor)
        && (actor.system.health?.value ?? 0) > 0) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p><strong>${actor.name}</strong> drops ${taker.name} and may `
          + `<strong>Move 1</strong> at once (<em>${ruleName("secondThought")}</em>).</p></div>`
      });
    }

    /*
     * **How far away it was, and how far the blow reaches.**  **[BUILT 2026-11-24]**
     *
     * Range is **deliberately not enforced** -- the engine does not know about the rope, the ledge
     * or the thing the table has agreed about -- and the suite pins that absence so it cannot be
     * added by accident. What was missing is the other half of a deliberate non-rule: **somebody
     * has to be told.** The HUD has warned the player since distance could be measured (a chip
     * reading `3/1`, marked out of reach), and the chat card said nothing at all -- so a GM reading
     * the log could not see that a Strike with a reach of 1 had just killed something three squares
     * off. The one person who has to adjudicate it was the one person not told.
     *
     * Measured against the target that was actually hit rather than the first, because an Area
     * catches several at different distances and the near one does not excuse the far one.
     */
    const away = squaresBetween(actor, taker);
    const reach = step.range ?? actor.system.rangeOnLine?.(line, item, verb) ?? 1;

    rows.push({
      name: taker.name, armor, block, combo, dealt,
      /* `null` when there is no geometry to measure -- an unplaced fight has no distance, and a
       * guess would be worse than the silence this replaces. */
      away, reach,
      beyond: away !== null && reach !== null && away > reach,
      /* What was gone through, and how much of it: a defence that silently did not apply looks
       * exactly like a defence the target never had. */
      pierced: pierced ? hadArmor : 0,
      rounded: rounded ? hadBlock : 0,
      /* [FIXED 2026-12-27] What the bonus came from. It read `when.needs` whatever it was, and a
       * Swarm's bonus has no `when`: the row threw, and the strike with it. */
      opening: combo ? [when && carries(taker, when.needs)
          ? game.i18n.localize(CARDRPG.conditions[when.needs]?.label ?? when.needs) : "",
        step.perAdjacentAlly && alliesBeside(actor, taker) ? "allies beside" : ""]
        .filter(Boolean).join(", ") || null : null,
      doubled,
      down: dropped,
      wound: !!woundReason,
      guard: guard?.actor ? { name: guard.actor.name, forName: target.name, card: guard.card,
        reduce: guard.reduce } : null,
      halved: halving.length > 0, reducedBy: reduced,
      reactions: spent.map(reaction => ({ key: reaction.key,
        card: reaction.creature ? "a reaction" : cardName(reaction.card),
        reduce: reaction.key === "use" ? 0 : (reaction.reduce ?? 0),
        item: reaction.item?.name ?? null, because: reaction.because }))
    });

    /*
     * A stopper is drunk once the blow has landed, which is what makes Use a real alternative to
     * reducing rather than a second reduction: you take the hit in full and answer the next one.
     */
    const drink = spent.find(reaction => reaction.key === "use");
    if (!dropped && drink?.item) {
      await resolveUse(taker, { item: drink.item, target: taker, flat: true });
    }
    /*
     * **A reaction that answers the attacker as well.**  **[BUILT 2026-12-27]** *Play to the
     * Crowd* Blocks and Compels whoever hit you, with no save: the blow has landed, so there is
     * nothing left to dodge. The attacker, not a bodyguard's, and only while it is standing.
     */
    /*
     * **[RULED 2026-12-29] *Never Where You Looked*: a miss is an opening.** An enemy whose attack
     * on the Thief drew a Miss or dealt nothing is Off-Balance until the end of the Thief's next
     * turn, which is the Thief's own clock and what *The Opening* cashes.
     */
    if (taker.system.missOpens && (missed || dealt === 0) && actor && opposed(actor, taker)
        && (actor.system.health?.value ?? 0) > 0) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: taker }),
        content: `<div class="cardrpg"><p><strong>${taker.name}</strong> was never where `
          + `${actor.name} looked: <em>Never Where You Looked</em>.</p></div>`
      });
      await resolveCondition(taker, { step: { condition: "offBalance", duration: 1 }, target: actor, creatorId: taker.id });
    }
    for (const reaction of spent) {
      if (!reaction.inflicts?.condition || !actor || (actor.system.health?.value ?? 0) <= 0) continue;
      await resolveCondition(taker, { step: { condition: reaction.inflicts.condition,
        duration: reaction.inflicts.duration }, target: actor, creatorId: taker.id });
    }
  }

  /*
   * Spend the piece. It goes before anything it does, and unconditionally: core-rules 4 says gone
   * whether the shot lands or misses, and spending it first means a hook that throws cannot hand
   * a magic arrow back. Everything the card and the hooks still need is copied off it here.
   */
  const nocked = ammo
    ? { name: ammo.name, line: ammo.system.shotLine, effect, missed, mod: shot?.mod ?? 0 }
    : null;
  /*
   * **And its trigger rows, copied off with everything else.**  **[BUILT 2026-12-02]**
   *
   * The piece is spent *before* anything it does, for the reason the note above gives -- so by the
   * time its rows land the document is **gone**, and handing `runTriggers` a deleted document
   * would be leaning on a ghost that happens to still be in memory. This is the same copy the
   * chat card gets, two fields wider: `system` so the runner can read the rows, and `id` so a
   * condition can still say which piece put it there.
   *
   * **Charges on a spent piece are a no-op, and that is the right answer.** The stand-in has no
   * `update`, and `spendCharge` refuses anything it cannot write: you do not count charges on an
   * arrow, you count arrows.
   */
  const spentPiece = ammo
    ? { id: ammo.id, name: ammo.name, system: ammo.toObject().system }
    : null;
  if (ammo) {
    await keepForQuiver(actor, ammo);
    await ammo.delete();
  }

  /*
   * **`crit` and `landed` travel with the rest of it.**  **[FIXED 2026-11-14]**
   *
   * They did not, and the card has been throwing since the critical deck was wired up: both are
   * locals of this function, `attackCard` read them as free names, and a `ReferenceError` in an
   * un-awaited chat post is the quietest failure there is -- the damage had already been applied,
   * so the fight looked right and the message simply never arrived.
   *
   * Found by running an attack rather than by reading one. Nothing in fifteen thousand lines of
   * source checking could see it: the names are spelled correctly, they exist forty lines above,
   * and the function reads perfectly.
   */
  await attackCard(actor, {
    verb, item, base, joined, mod, bonuses, fate, mode, reasons, rows, nocked, crit, landed
  });

  /*
   * **The First's gift.**  **[BUILT 2026-12-27]** *His miracles return what they take*: the Health
   * a miracle of his drains from its targets comes back to the caster, as much as it took. Read off
   * the gift's slate, so the sheet says it and a priest who renounces him stops healing.
   */
  if (verb === "cast" && item?.system?.source === "The First") {
    const gift = ruleSlate(actor, "drainReturns");
    const drained = rows.reduce((sum, row) => sum + (row.dealt ?? 0), 0);
    if (gift && drained > 0) await resolveHeal(actor, { amount: drained, source: gift.name, flat: true });
  }

  /*
   * **What the hit carries besides its number.**  **[BUILT 2026-12-02]**
   *
   * Two documents and they are the two halves of an attack: the **weapon** and the **ammunition**.
   * A sword that taints and an arrow that taints are the same rule read off two slates, and since
   * 2026-12-02 they are written the same way too -- **one trigger row at `hit`** apiece -- so
   * both go through the one runner.
   *
   * **This block used to hold a copy of that runner**, three lines reading `shot.condition` and
   * `shot.verb` and dispatching to the same two doors `runTriggers` dispatches to. The copy was
   * what made `shot` a whole `stepField` while four of its fields were the only ones the attack
   * itself read; splitting those out left the copy with nothing to do. `shotField` carries the
   * numbers, and they are read far above, before any of this.
   *
   * After the damage, which is the ordering rule the crit deck's riders are held to for its
   * reason: a condition that landed first would be resolved against armour the target no longer
   * had.
   */
  /*
   * **What the hit carries besides its number**, which is two sources and one runner.
   *
   * The weapon's own triggers at `hit`, and the ammunition's `shot` -- still its own field, because
   * a shot carries numbers the attack reads above (`mod`, `area`, `ignores`) as well as an effect,
   * and splitting those is a separate job. Every target, which is the ruling: *at hit either
   * affects all targets, possibly with a save, or self.*
   *
   * After the damage, which is the ordering rule the crit deck's riders are held to and for its
   * reason: a condition that landed first would be resolved against armour the target no longer
   * had.
   */
  if (!missed) {
    if (item) await runTriggers(actor, item, "hit", { targets });
    /* Called with the copy rather than swept for, on two counts: a nocked arrow is **not
     * equipped**, so `runMoment` would pass it over -- `slateCounts` doing its job -- and by now
     * the piece is spent, so the copy is the only one of it left. */
    if (spentPiece) await runTriggers(actor, spentPiece, "hit", { targets });
  }

  /*
   * **A swing happened, hit or miss**, which is the half `hit` cannot say.
   *
   * The weapon's own `hit` goes first because it is the most specific thing in the room -- one
   * item, one landed blow -- and these two are about everything either side is carrying.
   *
   * **`defend` is the only moment that fires on somebody else's gear**, and that is the whole
   * point of it: a cloak that answers whoever strikes you cannot be written as a `hit` on the
   * cloak, because the cloak did not hit anybody. Its targets are the attacker, so a step on that
   * row aims back the way the blow came.
   */
  await runMoment(actor, "attack", { targets });
  /*
   * **And the arrow at `attack` as well as at `hit`**, for the reason it needs both: every other
   * slate in the game answers a moment through `runMoment`, which sweeps what you are wearing, so
   * a GM writing `at: "attack"` on a piece of ammunition would otherwise get a row that validates,
   * saves, shows on the sheet and never fires. The two swing moments are the two an arrow can be
   * at; a row at `equip` on an arrow is still a no-op, and that one is honest -- an arrow is never
   * worn, and the moment select has no way to know which slate it is on.
   */
  if (spentPiece) await runTriggers(actor, spentPiece, "attack", { targets });
  for (const target of targets) await runMoment(target, "defend", { targets: [actor] });

  /*
   * **The critical deck's rider, here with every other condition an attack carries.**
   *
   * On the FIRST target, which is the rule the deck was written with: a face that stripped the
   * armour off everything it hit would be a different and much larger card. And after the damage,
   * which is the whole of the change -- the hit that found the gap is resolved against the armour
   * the target was actually wearing, and the gap is what the NEXT attack walks through.
   */
  for (const step of crit.riders ?? []) {
    if (!first) break;
    if (step.condition) await resolveCondition(actor, { step, target: first });
    else await resolveGearEffect(actor, { step, target: first });
  }

  /*
   * **And the weapon's own rows at `crit`, beside the deck's.**  **[BUILT 2026-12-03]**
   *
   * *Reaver's Edge* has printed *on a Critical, Corrode 1* since it was written and nothing
   * anywhere did it: `corrode` and `blunt` existed on two faces of the critical deck -- *The Armour Gives*
   * and *The Weapon Gives* -- and on nothing else in the game. The moment that was missing is this
   * one, and the content for it was already in the catalogue at 1300 gold.
   *
   * **The first target, which is the deck's rule rather than the trigger list's.** A `hit` row
   * reaches everything the swing hit; this one reaches the figure the critical was against,
   * because a critical is one blow that found one gap. The deck's riders have been held to that
   * since they were written, on card balance, and an item beside them gets the same reading.
   */
  if (critical && first) {
    if (item) await runTriggers(actor, item, "crit", { targets: [first] });
    if (spentPiece) await runTriggers(actor, spentPiece, "crit", { targets: [first] });
  }

  if (!missed) {
    switch (effect) {
      // Whatever you hit drinks it: one potion, delivered at range, and spent in the delivering.
      case "carriesPotion":
        if (payload) await resolveUse(actor, { item: payload, target: first });
        break;
      case "pullsShooter":
        await pullShooterTo(actor, first);
        break;
      /*
       * `ignoresCover` was settled before the draw, in advantageFor -- and so is `seesInvisible`,
       * which is settled before the target list is even read.  **[CLOSED 2026-11-28]**
       *
       * This note used to say `seesInvisible` does nothing on purpose, because Invisible handed
       * the attacker advantage rather than stopping a target and there was nothing for a
       * permission to permit. That open question is answered: Invisible refuses a single target
       * now, and the one piece that says otherwise is read where the refusal is made. **No shot
       * effect is inert any more.**
       */
      default:
        break;
    }
  }

  if (coveredTargets.length) await offerAlliedMove(actor, coveredTargets, when.allyMove);
  return { fate, rows, bonuses, missed, nocked, caught: targets };
}

/** A reaction's name, including the one that is never printed on a card. */
function reactionName(key) {
  return game.i18n.localize(CARDRPG.reactions[key]?.label ?? key);
}

/** The chat card. Shows the whole chain, because a hidden calculation is an unauditable one. */
async function attackCard(actor, info) {
  const { verb, item, base, joined, mod, bonuses, fate, mode, reasons, rows, nocked, crit, landed } = info;

  const chain = [`${item.name} ${verb} <strong>${base}</strong>`];
  if (joined) chain.push(`${joined.item.name} +${joined.value} (${joined.ext.slate.name})`);
  if (mod) chain.push(`card ${mod > 0 ? "+" : ""}${mod}`);
  // A shot that adds a number has to say so in the chain, like everything else that does.
  if (nocked?.mod) chain.push(`${nocked.name} ${nocked.mod > 0 ? "+" : ""}${nocked.mod}`);
  for (const bonus of bonuses.applied) {
    chain.push(`${bonus.name} +${bonus.value}` + (bonus.extended ? ` (${bonus.extended})` : ""));
  }

  const modeLabel = mode > 0 ? " with advantage" : mode < 0 ? " with disadvantage" : "";
  // The special's own name, from config, so a fourth one needs no case here -- Wild needed none.
  const special = fate.used?.system.special;
  const fateLabel = fate.used
    ? (special
      ? game.i18n.localize(CARDRPG.fateSpecials[special]?.label ?? special)
      : (fate.used.system.value > 0 ? `+${fate.used.system.value}` : String(fate.used.system.value)))
    : "—";

  const parts = [
    `<p>${chain.join(" &middot; ")}</p>`,
    `<p>Fate${modeLabel}: <strong>${fateLabel}</strong> &rarr; ${fate.result}</p>`
  ];

  /*
   * **What the critical deck said, printed whether it doubled or not.**
   *
   * A face that is not *Full Force* changes the number the attack resolves at, so the
   * line has to say both: what was drawn, and that the hit was not doubled. A total that silently
   * stopped being double would be the one thing a player reads and cannot account for.
   */
  if (crit.lines.length) {
    parts.push(`<p>Critical: ${crit.lines.join("<br>")}</p>`);
    if (!crit.doubles) parts.push(`<p class="cr-note">Not doubled: ${landed}.</p>`);
  }

  if (reasons.length) parts.push(`<p class="cr-note">${reasons.join("; ")}</p>`);

  /*
   * The piece, said out loud. It is gone by the time this posts, so the card is the only record
   * that it was ever nocked -- and a spent magic arrow the table never saw spent is the surest way
   * to an argument about whether it had been.
   */
  if (nocked) {
    parts.push(`<p>Nocked: <strong>${nocked.name}</strong>`
      + (nocked.line ? ` &mdash; ${nocked.line}` : "")
      + `</p>`);
    parts.push(`<p class="cr-note">`
      + (nocked.missed ? "The shot went wide; the piece is spent anyway." : "The piece is spent.")
      + `</p>`);
  }

  // A blocked bonus is worth showing: it teaches the group rule better than any tooltip.
  if (bonuses.blocked.length) {
    parts.push(`<p class="cr-note">Not applied, same group already used: `
      + bonuses.blocked.map(b => `${b.name} (${b.group})`).join(", ") + `</p>`);
  }

  for (const row of rows) {
    /* [BUILT 2026-12-31] A target that stepped out of reach was never hit. */
    if (row.escaped) {
      parts.push(`<p><strong>${row.name}</strong> is out of reach: the ${verb} misses them `
        + `(<em>${row.escaped}</em>).</p>`);
      continue;
    }
    /*
     * Redirection first, because it changed who the rest of the line is about. A reaction nobody
     * was asked about still has to be read: automatic is not the same as hidden, and a card spent
     * out of a player's hand without a line in the log is a card they will swear they still had.
     */
    if (row.guard) {
      parts.push(`<p><strong>${row.guard.name}</strong> steps in front of `
        + `${row.guard.forName}, spending <em>${row.guard.card}</em>`
        + (row.guard.reduce ? ` and reducing the transferred damage by ${row.guard.reduce}` : "")
        + `.</p>`);
    }

    parts.push(`<p><strong>${row.name}</strong>: ${fate.result}`
      + (row.combo ? ` ${row.combo > 0 ? "+" : "&minus;"} ${Math.abs(row.combo)} (${row.opening})` : "")
      + (row.doubled ? " &times; 2 (an opening)" : "")
      + (row.armor ? ` &minus; ${row.armor} armour` : "")
      /* Said out loud, because 0 armour and armour ignored subtract the same and mean different
       * things -- and the second one is the card doing what it promised. */
      + (row.pierced ? ` (${row.pierced} armour ignored)` : "")
      + (row.block ? ` &minus; ${row.block} Block` : "")
      + (row.rounded ? ` (${row.rounded} Block ignored)` : "")
      /* [RULED 2026-12-31] Halved reductions say what they were halved from. */
      + (row.halved
        ? ((row.reactions ?? []).some(r => r.reduce) ? ` &minus; ${row.reducedBy} (half of `
          + (row.reactions ?? []).filter(r => r.reduce).map(r => `${r.reduce} ${reactionName(r.key)}`).join(" + ")
          + ")" : "")
        : (row.reactions ?? []).filter(r => r.reduce)
        .map(r => ` &minus; ${r.reduce} ${reactionName(r.key)}`).join(""))
      + ` = <strong>${row.dealt}</strong> damage`
      + (row.wound ? ` &mdash; <em>a Wound</em>` : "")
      + (row.down ? ` &mdash; <strong>down</strong>` : "") + `</p>`);

    for (const reaction of row.reactions ?? []) {
      parts.push(`<p class="cr-note">${reactionName(reaction.key)} `
        + `&mdash; <em>${reaction.card}</em> spent`
        + (reaction.item ? ` with ${reaction.item}` : "")
        + `; ${reaction.because}.</p>`);
    }

    /*
     * **The hint, and it is a hint rather than a refusal.** The wording says who decides: it
     * resolved, and whether it should have is the table's call. Phrased the same way the HUD's own
     * tip is, so the player who was warned before clicking and the GM who reads the log afterwards
     * are reading one sentence rather than two.
     */
    if (row.beyond) {
      parts.push(`<p class="cr-note">Out of reach: <strong>${row.name}</strong> is `
        + `${row.away} ${row.away === 1 ? "square" : "squares"} away and this ${verb} reaches `
        + `${row.reach}. It resolved anyway &mdash; nothing stops you playing it, and the engine `
        + "does not know about the rope.</p>");
    }
  }

  /* A softened card is the one case where the number does not follow from the card on the table,
   * so it says so where the number is printed (decks/fate.mjs). */
  if (fate.softened) {
    parts.push(`<p class="cr-note">${fate.used?.name ?? "The card"} read as `
      + `<strong>&plusmn;0</strong>.</p>`);
  }
  if (fate.reshuffled) parts.push(`<p class="cr-note">Fate deck reshuffled.</p>`);
  if (fate.temporary) parts.push(`<p class="cr-note">${fate.temporary} temporary fate card removed.</p>`);

  /*
   * **Outcome first**  [CHANGED 2026-12-24]: *Hit*, *Miss* or *Critical* in large type, then the
   * damage each target took, and the chain above underneath for anyone auditing it
   * (chat-result.mjs). A blow with nobody targeted resolves too, and says the GM places it.
   */
  const missed = fate.used?.system.special === "miss";
  const critical = fate.used?.system.special === "crit";
  const harm = row => `${row.dealt} damage to ${row.name}` + (row.wound ? " \u00b7 a Wound" : "")
    + (row.down ? " \u00b7 down" : "");
  const headline = missed ? "No damage"
    : !rows.length ? `${landed} damage \u00b7 no target`
    : rows.length === 1 ? harm(rows[0])
    : `${rows.reduce((sum, row) => sum + row.dealt, 0)} damage to ${rows.length} targets`;
  await postResult({
    outcome: missed ? "Miss" : critical ? "Critical" : "Hit",
    tone: missed ? "bad" : critical ? "great" : "good",
    title: `${item.name} \u00b7 ${verb}`, who: actor.name, headline,
    workHtml: parts.join(""),
    notes: [!rows.length && !missed ? "Nobody was targeted: the GM says what it hits." : ""]
  }, { fate: fate.used, actor, badge: missed ? "" : !rows.length ? `${landed} damage`
    : rows.length === 1 ? `${rows[0].dealt} damage` : headline });
}

/* -------------------------------------------- */
/*  Defend, Heal, Use                           */
/* -------------------------------------------- */

/**
 * Defend gives Block X. Played as a primary it holds against every attack until your next turn;
 * as a secondary or a reaction it covers one attack only.
 */
export async function resolveDefend(actor, { item, half = "primary", spent = null }) {
  if (refusesAction(actor, { half, what: "a Defend" })) return null;
  const own = item?.system.verbs?.defend?.value;
  if (!own) {
    ui.notifications.warn(`${item?.name ?? "That item"} has no defend line.`);
    return null;
  }
  /* [BUILT 2026-12-27] A second item's Defend line, through an extended group. */
  const joined = lineExtra(actor, "defend", item, { spent });
  const value = own + (joined?.value ?? 0);

  // [RULED 2026-12-27] Blocks add, each for as long as it was played to last (addBlock).
  const { block, once, lasting } = await addBlock(actor, value, { lasting: half === "primary", action: true });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> defends with `
      + `${item.system.tableName}`
      + (joined ? ` and ${joined.item.system.tableName ?? joined.item.name} (${joined.ext.slate.name})` : "")
      + `: +${value}, Block <strong>${block}</strong>`
      + blockLasts(block, once) + `</p></div>`
  });
  return { block, persists: lasting, once };
}

/**
 * **Blocks add.**  **[RULED 2026-12-27]** Only a bonus group caps stacking (core-rules 5), and Block
 * is in none, so every Block you are given adds to the one you hold. It used to be *the highest
 * wins*, with *The Wall* the Guardian's one exception; the exception is now the rule.
 *
 * **Each part keeps its own duration**, which is why one stored number became two: `block` is the
 * whole of it and `blockOnce` the part that goes after the next attack. A Defend primary of 3 and a
 * secondary of 2 meet the next attack with 5 and every attack after it with 3 -- summing into one
 * number with one duration would have had to lie in one direction or the other.
 *
 * *The Wall* (Guardian) now says how long: every Block your own **actions** raise on you lasts
 * until the start of your next turn, so a Defend secondary holds like a primary.  **[RULED
 * 2026-12-27]** `action` is that filter: a Defend and a card printing Block pass it, and nothing
 * else does -- a reaction answers the hit it meets and never stands, and Block an ally gave you
 * is the ally's to time.
 *
 * **Block given by somebody else lasts until the start of the giver's next turn**  **[RULED
 * 2026-12-27]**, because that is what every card printing it says. It used to go when the
 * holder's own turn started, so an ally who acted straight after the giver lost it at once.
 * `from` is the giver's uuid; the part is kept in `blockGiven` so the giver's turn can take back
 * exactly what it gave (`blockGivenEnds`), and the holder's own turn leaves it (`blockAtOwnTurn`).
 */
export async function addBlock(actor, amount = 0, { lasting = false, action = false, from = "" } = {}) {
  const add = Math.max(0, amount);
  const block = (actor.system.block ?? 0) + add;
  if (from && from !== whoseBlock(actor) && add) {
    const blockGiven = [...(actor.system.blockGiven ?? []).map(p => ({ from: p.from, amount: p.amount })), { from, amount: add }];
    await actor.update({ "system.block": block, "system.blockGiven": blockGiven });
    return { block, once: actor.system.blockOnce ?? 0, lasting: true, given: true };
  }
  const lasts = lasting || (action && theWall(actor));
  const once = Math.min(block, (actor.system.blockOnce ?? 0) + (lasts ? 0 : add));
  await actor.update({ "system.block": block, "system.blockOnce": once });
  return { block, once, lasting: lasts };
}

/** Who a Block is told apart by: the uuid, so two tokens of one creature are two givers. */
export const whoseBlock = actor => actor?.uuid ?? actor?.id ?? "";

/** What a figure's own turn leaves of its Block: its own goes, Block others gave it stays. */
export function blockAtOwnTurn(actor) {
  const me = whoseBlock(actor);
  const kept = (actor?.system?.blockGiven ?? []).filter(p => p.from && p.from !== me && p.amount > 0)
    .map(p => ({ from: p.from, amount: p.amount }));
  return { "system.block": kept.reduce((n, p) => n + p.amount, 0), "system.blockOnce": 0, "system.blockGiven": kept };
}

/** And what a giver's turn leaves of the Block it gave `holder`: it lasted until now. */
export function blockGivenEnds(holder, giver) {
  const parts = holder?.system?.blockGiven ?? [];
  const ending = parts.filter(p => p.from === giver).reduce((n, p) => n + (p.amount ?? 0), 0);
  if (!parts.some(p => p.from === giver)) return {};
  const once = holder.system.blockOnce ?? 0;
  return { "system.block": Math.max(once, (holder.system.block ?? 0) - ending),
    "system.blockGiven": parts.filter(p => p.from !== giver).map(p => ({ from: p.from, amount: p.amount })) };
}

/** *The Wall*: the Guardian's Signature, read wherever a Block is raised on its holder. */
export function theWall(actor) {
  return !!actor?.items?.some?.(i => i.type === "feature" && i.name === "The Wall" && !i.system.drained);
}

/** What an attack leaves of a Block it met: the one-shot part goes, the lasting part stays. */
export function spentBlock(actor) {
  const once = actor?.system?.blockOnce ?? 0;
  /* [RULED 2026-12-27] Off-Balance kept the one-shot part out of this hit, so it is not spent on it. */
  if (once <= 0 || actor?.system?.blockZeroed) return {};
  return { "system.block": Math.max(0, (actor.system.block ?? 0) - once), "system.blockOnce": 0 };
}

/** How long a Block reads in chat, said in the order a player meets it. */
function blockLasts(block, once) {
  const lasting = block - once;
  if (!once) return ` against every attack until the start of their next turn.`;
  if (!lasting) return ` against the next attack.`;
  return ` against the next attack, then ${lasting} against every attack until the start of their next turn.`;
}

/**
 * Give Block to the people standing with you (core-rules 5).
 *
 * **It adds to what they hold**  **[RULED 2026-12-27]**, settled by `addBlock` exactly as the
 * holder's own Defend is: a card that hands an ally Block 1 beside their Block 3 leaves them 4,
 * and the part it adds lasts until the giver's next turn, as every card printing this says.
 *
 * `radius` is in squares, 1 being adjacent, measured the way everything else is: Chebyshev on the
 * placed tokens. An unplaced fight has no geometry, so nothing happens rather than something
 * guessed -- the same choice `neighbours` makes and for the same reason.
 *
 * Allies only, and that needs no field: Block is protection, and there is no card in the game that
 * protects an enemy. `includeSelf` is false by default because every one of these is printed as
 * *every ally* -- the caster is covered by their own Defend, not by their own order.
 *
 * @returns {object[]} who got it and what they ended up holding, for the chat line
 */
/**
 * **A printed Block with no reach is your own.**  **[FIXED 2026-12-27]**
 *
 * *Shed the Blow* and *Turn the Blow* print **Block 2** and nothing else, and the case that read
 * them sent every Block step to `grantBlock`, which covers allies and never the holder: a Shade
 * with nobody beside them played their defensive primary and was told nobody was close enough to
 * cover. The design note on the card says what it is for -- *the soak a shield gives without the
 * shield* -- so a Block step with no `area` goes on whoever plays it, and one with an `area` goes
 * on the allies within it, as before.
 *
 * **One attack, as the card's note says**: *one-shot where Shield Up is persistent.* It adds to a
 * Block already held, which keeps its own duration (`addBlock`, **[RULED 2026-12-27]**).
 */
export async function raiseOwnBlock(actor, amount = 0) {
  if (!actor || amount <= 0) return null;
  const { block, once, lasting } = await addBlock(actor, amount, { action: true });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> raises Block by ${amount}: `
      + `<strong>${block}</strong>${blockLasts(block, once)}</p></div>`
  });
  return { block, persists: lasting, once };
}

export async function grantBlock(actor, { amount = 0, radius = 1, includeSelf = false } = {}) {
  if (!actor || amount <= 0) return [];
  const token = actor.getActiveTokens?.()[0];
  if (!token || !canvas?.ready) return [];

  const size = canvas.grid.size;
  const within = canvas.tokens.placeables.filter(other => {
    if (!other.actor) return false;
    if (other === token) return includeSelf;
    if (!allied(other, actor)) return false;        // allies are your own side
    const dx = Math.abs(other.x - token.x) / size;
    const dy = Math.abs(other.y - token.y) / size;
    return Math.max(dx, dy) <= radius;
  });

  const given = [];
  for (const other of within) {
    /* Until the start of the giver's next turn, which is what every card printing this says. */
    const { block } = await addBlock(other.actor, amount, { lasting: true, from: whoseBlock(actor) });
    given.push({ actor: other.actor, block });
  }
  return given;
}

/** Ordinary healing draws fate. A healing reaction uses its printed amount. */
export async function resolveHeal(actor, { amount, target = actor, source = "", flat = false }) {
  if (!flat && refusesAction(actor, { what: "a heal" })) return null;
  if (dyingState(target) === "dead") return null;
  const fate = flat ? null : await drawFate(actor, amount, 0,
    { why: source ? `heal with ${source}` : "heal" });
  const healed = Math.min(flat ? amount : fate.result,
    target.system.health.max - target.system.health.value);
  /* Vulpet's priest may not accept a Heal; it lands, and the table hears what it broke. */
  await noteHelp(actor, target, "a Heal");
  await target.update({ "system.health.value": target.system.health.value + healed });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> heals `
      + `${target === actor ? "themselves" : target.name}${source ? ` with ${source}` : ""}: `
      + `${amount} &rarr; <strong>${healed}</strong></p></div>`
  });
  return { healed, fate };
}

/** Use a belt consumable. Consumed items are deleted when spent. */
export async function resolveUse(actor, { item, target = actor, flat = false, stagedDose = false }) {
  if (!flat && refusesAction(actor, { what: `using ${item?.name ?? "that"}` })) return null;
  const line = item?.system.verbs?.use;
  if (!line) {
    ui.notifications.warn(`${item?.name ?? "That item"} has no use line.`);
    return null;
  }

  let result = null;
  if (item.system.borrowedDawn && target.getFlag?.("cardrpg","pendingSave")) {
    ui.notifications.warn("Finish the save first."); return false;
  }
  if (item.system.borrowedDawn) {
    return drinkBorrowedDawn(item, target, stagedDose);
  }
  if (item.system.quickHand) {
    await target.setFlag("cardrpg", "quickHand",
      { combat: game.combat?.id ?? null, round: game.combat?.round ?? 0 });
  }
  /* [RULED 2026-12-25] What a drunk potion does, and a bottle that would do nothing is kept. */
  const shake = SHAKES[item.name];
  const found = shake ? lastShakeable(target, shake.only) : null;
  if (shake && !found) {
    ui.notifications.warn(`${target.name} has nothing ${item.name} can shake off.`);
    return null;
  }
  const breath = item.name === "Draught of Second Breath";
  if (breath && !canCatchBreath(target)) {
    ui.notifications.warn(`${target.name} has no breath to catch.`);
    return null;
  }
  if (item.name==="Cleansing Draught") {
    result = await resolveCleansing(target,{amount:1,how:item.name});
  } else if (shake) {
    result = await resolveShake(actor, { amount: shake.amount, target, key: found.key });
  } else if (breath) {
    result = await catchBreath(target);
  } else if (await drinkDraught(target, item.name) || !line.value) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> uses `
        + `${item.system.tableName}`
        + (line.text ? `: ${line.text}` : "")
        + (BY_HAND.includes(item.name) ? ". The GM applies it." : "") + `</p></div>`
    });
  } else if (line.value) {
    result = await resolveHeal(actor, { amount: line.value, target, source: item.name, flat });
    if (!result) return null;
  }

  /*
   * **An area on the use line reaches everything in it**, the same way an attack's does and
   * through the same function.  **[BUILT 2026-12-03]**
   *
   * A **Firepot** is *Blast 1 at range 3*, and a row that landed its Burning on the aimed figure
   * alone would under-deliver a printed rule -- which is why it stayed prose until this existed.
   * `areaTargets` is the attack's own expansion: every token within the size, and a **blast
   * spares nobody**, which is what equipment.md says about this one in particular (*blast hits
   * everyone in the area, allies included*).
   *
   * It answers `null` with no canvas or no token, and then the aimed figure is the whole list --
   * the same fallback the attack takes, and the reason a use works in a world with no scene.
   */
  const spread = Number(line.area || 0);
  let caught = [target];
  if (spread) {
    const inArea = areaTargets(target, spread, { aimed: line.areaKind === "aimed", actor });
    if (inArea?.length) caught = inArea;
  }

  /* What using it sets off, before it is spent: a consumable that triggers on use and is then
   * deleted would otherwise be a consumable whose trigger never ran. */
  await runTriggers(actor, item, "use", { targets: caught });

  if (item.system.consumed) await item.delete();
  return result;
}

// One condition on the drinker, irrespective of which bottle or owner supplied the dose.
const drinking = new Set();
async function drinkBorrowedDawn(item, actor, stagedDose) {
  const run = game.scenes?.active?.getFlag("cardrpg", "obstacle")?.challenge;
  const participating = run?.mode === "staged" && run.who.includes(actor?.id) && !run.won && !run.lost;
  if (participating && (!stagedDose || !game.users.activeGM?.isSelf || run.pending)) {
    ui.notifications.warn("Drink between tests from the Skill tray.");
    return null;
  }
  if (actor?.type !== "character" || !actor.isOwner || actor.system.rest.tokens >= actor.system.rest.max
    || !item.parent?.items.has(item.id) || !item.system.consumed || drinking.has(actor.uuid)) {
    ui.notifications.warn("Choose a character you control with room for a token and an unused bottle.");
    return null;
  }
  if (!["fate", "fateDiscard", "skillDiscard", "actionDiscard"].every(slot => deckOf(actor, slot))
    || ![...available(deckOf(actor, "fate")), ...available(deckOf(actor, "fateDiscard"))].length) {
    ui.notifications.warn("Set up the drinker's decks first.");
    return null;
  }
  drinking.add(actor.uuid);
  try {
    const conditions = takeDose(actor.system.toObject().conditions);
    const level = toxicity(conditions);
    await item.delete();
    await actor.update({ "system.conditions": conditions, "system.rest.tokens": actor.system.rest.tokens + 1 });
    const { used, softened } = await drawFate(actor, 0, 0, { why: "Draught of Borrowed Dawn" });
    const risk = doseRisk(level, softened ? {value:0} : used.system);
    if (risk.taint) await resolveTaint(actor, { target: actor, flavour: "mind", source: item.name, quiet: true });
    if (risk.wound) await resolveWound(actor, { reason: item.name });
    const side = risk.wound ? "Mind Taint and a Wound" : risk.taint ? "Mind Taint" : "no side effect";
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
      content: '<div class="cardrpg">Borrowed Dawn · +1 token · Toxicity ' + level + ' · ' + side + '</div>' });
    return { level, ...risk };
  } finally {
    drinking.delete(actor.uuid);
  }
}

/* -------------------------------------------- */
/*  Conditions                                  */
/* -------------------------------------------- */

/**
 * Which of the four results a check produced (skill-rules 2).
 *
 * **A band, not a threshold**, and it is pulled out here because that makes it the one piece of the
 * check that can be asked a question offline: four results, two of them read off the fate card and
 * two off the margin. A Critical comes from the CARD and not from the total -- the document says
 * *Critical drawn* -- so a crit that still falls short is a success with a bonus rather than a near
 * miss, which is the same reading `FateCardData.apply` gives it in combat.
 */
/**
 * **A check reads its fate card twice as loudly as combat does** (skill-rules 2).
 *
 * The fate deck is sharply peaked: eight of its twenty cards are a flat nought, so a draw moved a
 * check's total by 0.89 on average and the numbers on a character decided almost everything. One
 * point of card, tool, push or help was worth 21 points of success chance, and a check two below
 * its difficulty succeeded one time in ten.
 *
 * Doubling the card on a check -- and only on a check -- gets the swing to **1.79** without
 * touching a single card, which matters because **the same twenty cards resolve combat damage**
 * (hud-spec 4.3): reshaping the deck would have widened a Strike's spread by half as much again,
 * against a combat model measured on this one. A multiplier here is a skill-side change that stays
 * on the skill side.
 *
 * Miss and Critical are untouched at 5% each and the mean stays at nought, so the ladder of 3, 5,
 * 7 and 9 still means what it meant.
 */
export const CHECK_SWING = 2;

/**
 * **What a trained hand cannot do, which is fumble the thing it has done ten thousand times.**
 * [BUILT 2026-11-15]
 *
 * A training was worth exactly one thing before this: it lifted the cap on a tool that named it.
 * That is a real reward and it is a narrow one -- it needs an object, and **ten of the sixteen
 * trainings a node can teach reach no object at all**. Nine of those ten never will: riding,
 * oratory, sleight of hand and the rest are *practices*, and there is no catalogue entry for
 * having done a thing for years. They were rewards that moved no number anywhere.
 *
 * A floor needs no object. On a check your training covers, the card you play **counts as at
 * least 2** -- so a training is worth most on the hand you did not want, which is the right shape
 * for competence. It is not a bonus and it does not stack with one: it cannot lift a 2 or a 3, so
 * a specialist's good hand plays exactly as it did and only their bad hand changes.
 *
 * **Two, and not three.** Three would make a trained character's every card their best card and
 * the deck stop mattering; two removes the disaster -- holding nothing but a 1 for the approach
 * that was called -- without touching the ceiling. The deck is still the thing you build.
 *
 * It does not rescue an improvised check. Drawing from an empty deck is fatigue (skill-rules 1),
 * and having once been taught something is not a card in your hand.
 */
export const SKILL_FLOOR = 2;

/**
 * **What the drawn card is worth to a check or a save.**  **[BUILT 2026-12-01]**
 *
 * `(value ?? 0) * CHECK_SWING`, and nought for a Critical or a Miss because those are decided by
 * the band rather than by arithmetic. Written out in two places and about to be written in a
 * third, which is the moment the suite refused it: *the four results are written twice, which is
 * why they are constants* -- and a constant read in three places by hand is the shape this file
 * has notes about under four different names.
 *
 * It takes the card rather than the two fields, so a caller cannot read the special for one purpose
 * and the value for another.
 */
/*
 * **[FIXED 2026-12-05] A softened card was worth its printed value here.**
 *
 * *No Worse Than That* says *your -2 fate card reads as ±0*, with no qualifier, and `drawFate`
 * applied that to the number **it** returns -- which is the one number a check and a save do not
 * use. Both recompute from the card through this function, so the feature worked on damage and
 * healing and did nothing whatever on a check or a saving throw. The same shape as *Good Aim*
 * promising a reach it could not reach: printed text ahead of the engine.
 *
 * The flag is a parameter rather than a lookup because this function is deliberately ignorant of
 * actors -- it takes a card and returns a number -- and `drawFate` has already done the asking.
 */
/**
 * **The fate card as a check or save line prints it**: `+1 ×2 = +2`, the special's own label for
 * a Miss or a Critical, `+0` for a blank, and a dash when nothing was drawn. One function, because
 * the skill check printed the doubling and the saves printed the bare face, and a table reading
 * `+1` on a save had no way to know it had counted as two (rules review C10).
 */
export function fateWorth(used, swing) {
  if (!used) return "\u2014";
  const special = used.system?.special ?? "";
  if (special) return used.system?.label ?? special;
  const value = used.system?.value ?? 0;
  const signed = n => `${n >= 0 ? "+" : ""}${n}`;
  return value ? `${signed(value)} \u00d7${CHECK_SWING} = ${signed(swing)}` : signed(value);
}

export function swingOf(used, softened = false) {
  const special = used?.system?.special ?? "";
  if (special) return 0;
  return softened ? 0 : (used?.system?.value ?? 0) * CHECK_SWING;
}

export function checkOutcome(margin, special = "") {
  if (special === "crit") return "critical";
  if (special === "miss") return "fail";
  return margin >= 0 ? "success" : "fail";
}

function checkDrawMode(advantage, disadvantage) {
  return Number(Boolean(advantage)) - Number(Boolean(disadvantage));
}

import { saveTargets, hasSave, harderSave } from "./challenges/approaches.mjs";
/* A trap that prints no save of its own is dodged or slipped: Agility 3 or Shadow 4. */
const TRAP_SAVES = Object.freeze({ agility: 3, shadow: 4 });
/** Draw and score one check or save. The caller supplies the score and the consequences. */
async function makeSave(...args) {
  return (await import("./challenges/saves.mjs")).makeSave(...args);
}

export async function resolveFateCheck(actor, { score, dc, mode = 0, why = "" }) {
  const { used, softened = false } = await drawFate(actor, score, mode, { why, doubled: true });
  const special = used?.system?.special ?? "";
  const swing = swingOf(used, softened);
  // Unlike damage, a check keeps negative totals and lets the special decide the outcome.
  const result = score + swing;
  const margin = result - dc;
  return { used, softened, special, swing, result, margin, outcome: checkOutcome(margin, special) };
}

/**
 * Resolve a skill check (skill-rules 2), which nothing has ever done.
 *
 * The whole skill side was written out in full and never built: six approaches, four difficulties,
 * four results, tools, training, push and help -- and not one line of code. This is the arithmetic
 * that document specifies, in the order it specifies:
 *
 *   1. the card's value for this approach
 *   2. the item's bonus, as printed (core-rules 5, *Bonus groups*)
 *   3. feature bonuses, through the same `collectBonuses` an attack uses
 *   4. push: a second card of the SAME approach adds its value
 *   5. help: +1 from an ally, +2 when their card shares the approach
 *   6. one fate card, with advantage or disadvantage
 *
 * **The four results are a band, not a threshold**, and that is the part worth getting right: a
 * Partial is one or two below, a Fail is three or more below OR a Miss, and a Critical is the fate
 * card rather than the total. The document gives the odds those bands produce; the bands are what
 * the engine owes it.
 *
 * `improvise` is the empty-deck case: value 0 with disadvantage, so a character with nothing left
 * can still act (skill-rules 1, Fatigue).
 *
 * @returns {object} `{ total, dc, result, margin }`
 */
export async function resolveCheck(actor, {
  approach, dc = CARDRPG.difficulties.normal, card = null, push = null, help = null,
  item = null, mode = 0, improvise = false, training = "", useEdge = false, scope = checkScope()
} = {}) {
  if (!actor || !approach) return null;
  /* A check is an action of the turn like any other. An ANSWER to somebody else's check is not,
   * and `answerCheck` does not come through here. */
  if (refusesAction(actor, { what: "a check" })) return null;

  const printed = improvise ? 0 : (card?.system?.worth?.(approach) ?? null);
  if (printed === null && !improvise) {
    ui.notifications.warn(
      `${cardName(card) || "That card"} is not a ${game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach)} card.`);
    return null;
  }

  /*
   * **The floor, and the table decides whether it applies.**  [BUILT 2026-11-15]
   *
   * `training` is a claim, not a lookup. The engine can tell whether a character HOLDS a training
   * -- the tray only offers the ones on `learned.trainings` -- and it cannot tell whether
   * *lockpicks* covers the lock in front of them, because that is a sentence about the fiction.
   * So the arithmetic is the engine's and the question is the GM's, which is the same split the
   * tool already works under: *Shadow +2 (locks and mechanisms)* is chosen automatically and
   * stays clearable, because it is not a bonus to every Shadow check.
   *
   * The claim is printed under the result in the words the player chose, for the reason the note
   * below it gives: a claim the table cannot see is the only kind that could be abused.
   */
  const floored = !improvise && !!training && printed < SKILL_FLOOR;
  const base = floored ? SKILL_FLOOR : printed;

  /* An item helps with the approach it names and adds what it prints. The untrained cap went with
   * training (2026-12-25): practice is a skill tag now, and a tag earns advantage, never a number. */
  const { value: toolBonus } = skillToolBonus(actor, item, approach);

  /* Push: a second card of the same approach. A wild serves, which is what a wild is for. */
  const pushed = push?.system?.worth?.(approach) ?? 0;

  /*
   * Step 3, which until now read `bonus.verb` against an approach and so could never answer. See
   * `collectSkillBonuses`: the verb and approach vocabularies do not overlap, and the schema will
   * not let them.
   */
  const features = collectSkillBonuses(actor, approach);
  /*
   * **The help is priced from the ally's card, not handed in as a number.**  **[BUILT 2026-12-06]**
   *
   * skill-rules 2: *+1, or +2 if their card has the same approach*. `help` is the claim -- which
   * ally, and which of their cards -- so the figure is derived here and a player cannot claim the
   * two by choosing it from a dropdown. A claim with no card in it is worth nothing, which is
   * what an unanswered Help is.
   */
  const helper = await askForHelp(actor, help, approach, scope);
  const helped = helper?.bonus ?? 0;
  const before = base + toolBonus + pushed + helped + features.total;

  /* Why the draw was what it was, printed under the result the way an attack prints its own. */
  const reasons = [];
  if (training) {
    reasons.push(`trained in ${training}`
      + (floored ? `, so the card counts as ${SKILL_FLOOR}` : ""));
  }
  /*
   * **The card's own clause, claimed rather than applied.**  [BUILT 2026-11-15]
   *
   * A skill card's `edge` is prose -- *ask the GM one yes-or-no question about the scene* -- and
   * nothing in an engine resolves that. It never needed to. What it needed was to be **said at
   * the moment it is claimed**, in front of the person who rules on it, instead of sitting on a
   * card face hoping somebody reads it.
   *
   * So this changes no number and is not meant to. It puts the sentence in the chat line beside
   * the result, which is where the GM is already looking.
   *
   * Not to be confused with `readEdge`, which is this game's OTHER edge: the advantage a player
   * argues for. Two things wear the word -- the rules call a skill card's clause its Edge and the
   * HUD control is labelled Disadvantage / Normal / Advantage -- so they never collide in front
   * of a player, only here.
   */
  const clause = card?.system?.edge ?? "";
  if (clause) reasons.push(`${useEdge ? "edge claimed" : "this card's edge"} \u2014 ${clause}`);

  /*
   * **The GM's call and the player's claim, settled the same way a combat draw settles them.**
   *
   * A call can print *advantage* (skill-rules 2 step 1) and a player can claim one from a tag they
   * can argue for (skill-rules 7), and the two meet here. Not summed: advantage does not stack, so
   * two of them is one, and one of each cancels -- the same arithmetic `advantageFor` does for
   * combat, written out rather than borrowed because that function is about targets and cover and
   * has nothing to say about a check.
   *
   * Improvising still overrules both. Drawing from an empty deck is not a circumstance anybody
   * argues their way out of (skill-rules 1, Fatigue).
   */
  const claimed = readEdge(actor);
  if (claimed) reasons.push(edgeLine(claimed));
  /*
   * **And the third source: what the character is carrying.**  [BUILT 2026-11-15] Heckled says
   * *you draw fate with disadvantage* and this is the other place fate is drawn. See
   * `conditionSway`, which both halves of the game now read.
   */
  const carried = conditionSway(actor, { approach });
  reasons.push(...carried.labels.map(label => `checking while ${label}`));
  /*
   * **Two booleans, like the combat side**, rather than the signed sum this used to take.
   *
   * With two sources the two spellings agree and the sum was the shorter one. With three they
   * part company: `sign(1 + 1 - 1)` is **advantage**, which would let a call and a claim outvote
   * a condition -- and *advantage does not stack* is the rule, so two of a thing cannot outweigh
   * one of the other. Any advantage and any disadvantage cancel, however many of each there are.
   */
  const up = Math.sign(mode) > 0 || claimed?.mode > 0 || carried.advantage;
  const down = Math.sign(mode) < 0 || claimed?.mode < 0 || carried.disadvantage;
  if (up && down) reasons.push("advantage and disadvantage cancel");
  const draw = improvise ? -1 : checkDrawMode(up, down);
  const { used, softened, special, swing, result, margin, outcome: rolledOutcome } =
    await resolveFateCheck(actor, {
      score: before, dc, mode: draw,
      why: `${game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach)} check`
        + (improvise ? ", improvised" : "")
    });
  /* Spent by the check it was claimed for, the same way an attack spends it. */
  await clearEdge(actor);


  await runMoment(actor, "check", { targets: [actor] });
  let bargain = null;
  if (rolledOutcome === "fail" && !improvise && special !== "miss") {
    const held = await answerCheck(actor);
    bargain = held;
  }
  let paid = false;
  // A token adds a modifier after the draw, never a success by itself: it is offered only when
  // the boost reaches the difficulty, and what it buys is a Partial.
  const boost = CARDRPG.defaults.tokenBoost;
  if (!bargain && rolledOutcome==="fail" && special!=="miss" && !improvise && actor.system.rest?.tokens>0
    && margin + boost >= 0) {
    const accept = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Failed check" }, rejectClose:false, defaultYes:false,
      content: `<p>Spend one token for +${boost}? That reaches the difficulty: success with a possible consequence.</p>`
    });
    if (accept && actor.system.rest.tokens>0) {
      await actor.update({"system.rest.tokens":actor.system.rest.tokens-1});
      paid = true;
    }
  }
  const outcome = bargain || paid ? "partial" : rolledOutcome;

  const esc = value => foundry.utils.escapeHTML(value);
  const label = {
    critical: "Critical", success: "Success", partial: "Partial", fail: "Fail"
  }[outcome];
  const chain = [
    `${game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach)} ${base}`
    + (floored ? ` (printed ${printed}, trained)` : ""),
    ...(toolBonus ? [`${item.name} +${toolBonus}`] : []),
    ...(pushed ? [`push +${pushed}`] : []),
    /* Named, because *+1 from an ally* with no ally in it is the bonus without the sentence,
     * and the sentence is the thing the table agreed to. */
    ...(helped ? [`help +${helped} (${esc(helper.allyName)}: ${esc(helper.cardName)})`] : []),
    ...(features.total ? [`features +${features.total}`] : []),
    /* The one term that is about the card rather than the character, and the one case where the
     * number does not follow from the face on the table. */
    ...(softened ? [`${used.name} read as ±0`] : []),
    ...(improvise ? ["improvising, with disadvantage"] : [])
  ];

  /*
   * **The outcome is stamped on the message**, which is how a challenge track moves.
   *
   * A scene flag is the GM's to write and a player resolves their own check, so the result cannot
   * record itself where it happens. It travels as a flag on the message instead, and the one client
   * that may write the scene picks it up (checks.mjs `registerCheckHooks`). That also keeps this
   * function ignorant of challenges, which is right: a check is a check whether one is running.
   */
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    /*
     * **And WHO, because a group check owes a twist per person.**  [2026-11-15] The outcome alone
     * could move a track, which is all one boolean on the challenge ever needed. A ledger of
     * debts needs the character, and the speaker is not it: a speaker is a display name that a
     * GM can override and that carries no id back to an actor.
     */
    /*
     * **The helper travels with the result**, because the GM's client is the one that settles it:
     * a card in somebody else's hand is not the acting player's to move, and the hook that
     * already records a challenge track and a twist debt is the one client that may. The same
     * arrangement, for the same reason, and no socket layer to maintain.
     */
    flags: { cardrpg: { outcome, checkScope: scope, who: actor.id, whoName: actor.name,
      ...(helped ? { helper: helper.ally, helperName: helper.allyName } : {}) } },
    content: `<div class="cardrpg"><p>${chain.join(" &middot; ")}</p>`
      + `<p>Fate${draw > 0 ? " with advantage" : draw < 0 ? " with disadvantage" : ""}`
      + `: <strong>${used ? (special || fateWorth(used, swing)) : "\u2014"}</strong>`
      + ` &rarr; ${result} against ${dc}</p>`
      + `<p><strong>${label}</strong>`
      + (outcome === "partial" ? " &mdash; you succeed. The GM may add a consequence."
        : "")
      + (outcome === "fail" ? " &mdash; the situation changes." : "")
      + `</p>`
      /* The claim, under the result, in the words whoever made it chose. A claim the table
       * cannot see is the only kind that could be abused. */
      + (reasons.length ? `<p class="cr-note">${reasons.join("; ")}</p>` : "")
      + (helper?.how ? `<p class="cr-note">${esc(helper.how)}</p>` : "")
      + `</div>`
  });

  return { total: result, dc, result: outcome, margin, ...(bargain ? { held: bargain } : {}) };
}

/**
 * A check has failed. Anyone on this actor's side with a pact prepared may hold it to the bargain.
 *
 * Unlike the other three triggers this one answers somebody's **own** failure rather than an
 * attack, so the scan is over allies including the actor: a priest may spend their own pact on
 * their own failed check, which is what *once per pact per fight* is counting.
 */
export async function answerCheck(actor) {
  if (!actor || !canvas?.ready) return null;

  for (const placed of canvas.tokens.placeables) {
    const who = placed.actor;
    if (!who || (who.id !== actor.id && !allied(placed, actor))) continue;
    const options = reactionsFor(who, "check");
    if (!options.length) continue;

    const choice = await spendReaction(who, options[0]);
    if (!choice) continue;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: who }),
      content: `<div class="cardrpg"><p><strong>${who.name}</strong> holds `
        + `${who.id === actor.id ? "their own" : `${actor.name}'s`} failure to the bargain with `
        + `<em>${choice.slate?.name ?? "a pact"}</em>${paidWith(choice)}: it becomes a `
        + `<strong>Partial</strong>.</p></div>`
    });
    return { actor: who, pact: choice.slate?.name ?? "a pact" };
  }
  return null;
}

/**
 * **What a sprung trap turned out to be, drawn rather than assumed.**  **[BUILT 2026-12-03]**
 *
 * A trap took its damage straight out of Health. It was the last path in the game by which
 * something reached a player with no card anywhere -- the region outline was drawn before the
 * session and nothing was played, turned over or read out -- and the principle it failed is the
 * table's: *nothing affects a player that is not a card.*
 *
 * **One face, and no recursion.** The critical deck's *Both* draws two others; nothing here does,
 * because a trap is one event and a face that compounded would be a second trap in the same
 * square. So this is `drawCritEffect` with the loop taken out.
 *
 * **No deck is no error**, which is the rule the critical deck set: a world built before this deck
 * existed, or a GM who would rather not use it, gets the old behaviour -- damage, the save, and no
 * card. The absence degrades to the rule this replaced rather than to nothing.
 *
 * Returns `{ face, line, rider }`: the card for the caller to keep, the sentence to print, and the
 * step to apply **if the save failed outright**. The rider is returned rather than applied for
 * `drawCritEffect`'s ordering reason and one of its own: whether it lands at all depends on an
 * outcome this function has not seen.
 */
export async function drawTrapEffect() {
  const { deck, discard } = trapStacks();
  if (!deck || !discard) return { face: null, line: "", rider: null };

  if (!available(deck).length) {
    const back = [...discard.cards.contents].map(c => c.id);
    if (back.length) await move(discard, deck, back);
    await deck.shuffle({ chatNotification: false });
  }
  const [face] = await moveRandom(deck, discard, 1);
  if (!face) return { face: null, line: "", rider: null };

  const step = face.system.effect;
  return {
    face,
    line: `<strong>${face.name}</strong> &mdash; ${face.system.text}`,
    rider: (step?.condition || step?.verb) ? step : null
  };
}

/**
 * **Walking into a trap.**  **[CHANGED 2026-12-01]**
 *
 * It used to take the zone's damage off and delete the region, with no draw and nothing to resist.
 * Two rules were missing from that, and both of them were written on the cards:
 *
 * - **A trap is resisted**, a save of Agility 3 or Shadow 4 unless it prints its own. A Partial
 *   halves the damage -- the same band and the same constants as every other save, because a
 *   fourth copy of the four results is what this file has notes about.
 * - **A trap does not always spring once.** *Set* is *the first enemy to enter* and *Spoil the
 *   Ground* is *a trap now, **and stays** one*: the zone's `once` says which, and only a one-time
 *   trap is taken off the map.
 *
 * **It springs whether or not it catches you**, which is what *the first to enter* means: you set
 * it off and jumped clear. So a dodged one-time trap is still spent -- otherwise a good save would
 * leave the trap armed for the next figure, and the card would be worth more against a nimble enemy
 * than a clumsy one.
 *
 * **And a third rule arrived with the trap deck [2026-12-03]: a sprung trap plays a card.** The
 * damage and the save were already the zone's and the figure's; what nobody could point at was the
 * trap itself. `drawTrapEffect` turns one face over -- *what it did to you* rather than *what kind
 * of trap it was* -- and the face is drawn whether or not it catches you, for the reason above: the
 * thing was what it was before you jumped. What the save decides is how much of it lands.
 *
 * **The card's teeth reach you only on a full failure.** A Partial has always halved the damage and
 * now also means the mechanism missed you, which keeps the save's four results four things rather
 * than three and a half. The rider lands AFTER the damage, which is the ordering rule the critical
 * deck's riders are held to.
 *
 * The damage meets no armour and that is unchanged: a zone's damage never has. What it meets now is
 * a saving throw, which is the thing it never had.
 */
export async function springTraps(actor, point) {
  const token = actor?.getActiveTokens?.()[0];
  const scene = token?.scene ?? canvas?.scene;
  if (!scene || !actor) return [];
  const arrival = point ?? token?.center;
  const traps = trapsAt(scene, arrival);
  if (!traps.length) return [];

  const sprung = [];
  for (const { region, ground } of traps) {
    /* **`toll` and not `hurt`.**  **[RENAMED 2026-12-06]** `hurt` is the engine's one place Health
     * goes down and is imported at the top of this file; a local of that name shadowed it here, so
     * the call below reached a number instead. The offline suite passed -- it greps source --
     * and the live suite threw `hurt is not a function` on two probes. A local that shadows an
     * import is the one collision a reader cannot see from either end. */
    const toll = Math.max(0, ground.damage ?? 0);
    /*
     * **The trigger is not the effect, and this is the line where they part.**
     * **[BUILT 2026-12-04]**
     *
     * The region's squares are what sets the thing off; `burst` is how far the going-off reaches
     * around whoever set it off. A bear trap is `0` -- the jaws have one ankle -- and a jar of gas
     * is `1`, nine squares of it, from one square to tread on. Everything in this catalogue was a
     * three-by-three trigger before the two could differ, because that was the only footprint the
     * engine could place without asking a person to draw it.
     *
     * Through `areaTargets`, which is the game's one answer to *who is near here* and already
     * spares nobody for a Blast: a trap is not aimed, so friends in the nine squares are in them.
     */
    // The destination is known before Foundry finishes animating the triggering token.
    const nearby = ground.burst > 0 ? areaTargets(actor, ground.burst, { point: arrival }) : null;
    const inBurst = new Set([actor, ...(nearby ?? [])]);
    /*
     * **The face is turned over whatever the save did**, because the trap was what it was before
     * you jumped -- *unless the trap already says what it is.*  **[RULED 2026-12-03]**
     *
     * The deck exists because a GM's region had nothing the table could point at: a line drawn
     * before the session, and damage out of nowhere. A zone that names a **condition** or a
     * **catches** is not that trap. Somebody wrote what it does, on a card or on an item slate
     * that is still in the player's pouch -- *Set* slows, a **Choke Jar** poisons, a **Bear Trap**
     * holds -- and that is the thing to point at.
     *
     * Two things speaking for one trap is not a richer trap, it is a contradiction: the faces are
     * mechanical by design -- a loop on an ankle, a dropped blade, a strap gone -- and *It Keeps
     * the Blade* drawn on a cloud of gas would be the deck describing a trap nobody set. So the
     * deck answers for the traps nobody answered for, which is every trap it was written for:
     * *Spoil the Ground* names no condition, and neither does a region a GM ticks `trap` onto.
     *
     * **One face for the whole burst**, which is the critical deck's own rule about a Blast: one
     * card, and every figure it caught gets the same answer. Two faces for one trap going off
     * would be two traps.
     */
    const speaks = !!ground.condition || !!ground.catches;
    const { face, line, rider } = speaks
      ? { face: null, line: "", rider: null }
      : await drawTrapEffect();

    /* One saving throw each, because a figure two squares from the pot is not the figure who
     * trod on it -- and the four results are four results for each of them. */
    const rows = await Promise.all([...inBurst].map(async figure=>{
      const {approach,score,dc,used,swing,result,outcome}=await makeSave(figure,
        saveTargets({saves:ground.saves},null,TRAP_SAVES),"Trap",
        {partial:"Half damage and avoid capture",failure:"Take "+toll+" damage"});
      const clear = outcome === "critical" || outcome === "success";
      let partial = outcome === "partial";

      /*
       * **A failed trap save is not answered from the hand.**  **[RULED 2026-12-11]**
       *
       * A Brace used to turn the Fail into a Partial here. There is no Brace now: a failed save is
       * answered by a prepared **Endure** ward and by nothing else, which makes answering a save the
       * casters' part of the party -- and a trap's failure is damage, which no ward names.
       */
      const damage = clear ? 0 : (partial ? Math.floor(toll / 2) : toll);
      const dealt = damage > 0 ? (await applyHarm(figure, damage)).dealt : 0;

      /*
       * **The face's teeth, after the damage and only on a full failure.**
       *
       * After, for the critical deck's reason: a rider that landed first would change the numbers
       * of the blow it belongs to -- *A Strap Gone* would strip the armour off the very hit that
       * found the buckle, except that a zone's damage meets no armour, which is exactly why the
       * ordering has to be a rule rather than an accident that happens to be harmless here.
       *
       * On a failure only, because a Partial already says the mechanism half missed. The trap is
       * the creator of what it writes, which `resolveCondition` handles by counting the affected
       * figure as the creator when there is nobody (core-rules 7) -- a trap has no actor behind it.
       */
      if (rider && !clear && !partial) {
        if (rider.condition) await resolveCondition(figure, { step: rider, target: figure });
        else await resolveGearEffect(figure, { step: rider, target: figure });
      }

      /*
       * **And the trap's own teeth, which are the authored half of the same rule.**
       * **[BUILT 2026-12-03]**
       *
       * `catches` is a face somebody wrote: a snare holds, a hush stone silences. It lands exactly
       * where a drawn face's rider lands -- after the damage, on a full failure, never on a
       * Partial -- because it IS that rider, with an author instead of a shuffle. A zone carrying
       * one draws nothing, which `speaks` says above.
       */
      if (ground.catches && !clear && !partial) {
        await resolveCondition(figure, {
          step: { condition: ground.catches, duration: 2 }, target: figure
        });
      }

      const named = game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach);
      const says = clear ? "and is clear of it"
        : partial ? `and takes <strong>${dealt}</strong>, half of it`
          : `and takes <strong>${dealt}</strong>`;
      return (`<p><strong>${figure.name}</strong> resists with ${named} ${score}`
        + `${used ? ` ${fateWorth(used, swing)}` : ""} = ${result} against ${dc}: ${says}.`
        + `${ground.catches
          ? (clear || partial ? " It does not close on them."
            : ` It closes: <strong>${game.i18n.localize(
              CARDRPG.conditions[ground.catches]?.label ?? ground.catches)}</strong>.`)
          : ""}</p>`);
    }));

    /*
     * **And what the going-off LEAVES, which is the other half of a burst.**  **[BUILT 2026-12-04]**
     *
     * A jar of gas is one square to tread on and nine squares of gas afterwards, so a trap that
     * names a `condition` lays a second zone over its burst when it springs. That zone is ordinary
     * ground -- no save avoids what a square is, and the turn tick renews it -- and `lasts` is its
     * own clock rather than the trigger's: the wax holds for three rounds from the moment it breaks,
     * not from the moment it was set down.
     *
     * `imposeGround` is called on each figure afterwards because they are already standing in it:
     * the arrival that sprang the trap has happened, and waiting for the next turn tick would let
     * the figure who broke the jar walk out of the cloud before breathing any of it.
     */
    if (ground.condition && ground.burst > 0) {
      /*
       * **`game.combat?.round` without the `?? null`, deliberately.** That exact phrase is counted
       * by a pin -- *every writer of a condition record stamps the round*, and there are three of
       * them -- and this is not a writer of a condition record. It is a zone's clock. Spelling it
       * the other way keeps the pin counting what it means rather than what it matches.
       */
      const now = game.combat?.round;
      const lasts = ground.lasts ?? 0;
      await layGround(scene, {
        shape: "adjacent",
        effects: (ground.effects ?? []).filter(key => key !== "trap"),
        damage: null,
        condition: ground.condition,
        intensity: ground.intensity ?? null,
        origin: arrival,
        radius: ground.burst,
        until: lasts > 0 && Number.isInteger(now) ? now + lasts - 1 : null,
        by: ground.by ?? "",
        name: `${game.i18n.localize(CARDRPG.conditions[ground.condition]?.label
          ?? ground.condition)} (${ground.by || "a trap"})`
      });
      for (const figure of inBurst) {
        const square = figure === actor ? { ...arrival, width: 0, height: 0, parent: scene } : null;
        await imposeGround(figure, square);
      }
    }

    const stays = ground.once === false
      ? "The square is still a trap."
      : "The square is clear now.";
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> walks into `
        + `${ground.by ? `<strong>${ground.by}</strong>'s trap` : "a trap"}`
        + `${toll > 0 ? "" : ", and it springs"}`
        + `${inBurst.size > 1 ? `, and it catches <strong>${inBurst.size}</strong>` : ""}.</p>`
        /*
         * **The face, and whether it reached anybody.** Printed even when it did not, because the
         * card is the answer to *what was that* -- and a player who reads what they got out of the
         * way of has learned what the square was for.
         */
        + (line ? `<p>${line}</p>` : "")
        + rows.join("")
        /* And when the trap spoke for itself, the line says so rather than going quiet: the
         * condition is the square's and lands whether or not the blast caught anybody, which is
         * the one thing about a gas cloud a player has to be told twice. */
        + (ground.condition
          ? `<p class="cr-note">The square itself is `
            + `<strong>${game.i18n.localize(CARDRPG.conditions[ground.condition]?.label
              ?? ground.condition)}</strong>, which no save avoids.</p>`
          : "")
        + `<p class="cr-note">${stays}</p></div>`
    });
    if (ground.once !== false) await clearZone(scene, region.id);
    /* The card itself stays in the trap discard, face up, which is where the table can find it. */
    void face;
    sprung.push(region.id);
  }
  return sprung;
}

/**
 * Put a condition on a target (core-rules 7).
 *
 * How it lands depends on whether the condition IS the action or rides on one:
 *
 * - A step with save difficulties or a legacy resistance asks for a card and Fate.
 *   On an ordinary failure a token buys the lesser condition or halves the duration.
 * - Without one, it simply lands. The attack it rode in on already drew fate, and drawing again to
 *   say the same thing twice is how a turn gets slow.
 *
 * Unconscious is never applied this way: it means 0 Health and nothing else (core-rules 8).
 */
/*
 * **`creatorId` is an argument now, defaulting to the actor.**  **[BUILT 2026-12-02]**
 *
 * Every caller but one means *the figure who did this*, which is what the tick reads: a condition
 * counts down on its creator's turn (combat.mjs). The one that means something else is a **cursed
 * item**, where the thing that did it is the **slate**, not the hand holding it -- so taking the
 * blade off can lift the curse the blade put on you and leave alone an identical curse somebody
 * else cast. The provenance question `lentBy` answers for a document, answered here for a
 * condition, by the field that was already carrying it for the Graven line.
 */
export async function resolveCondition(actor, {
  step, target, creatorId = null, announce = true, cast = false, poisonCaster = null
}) {
  const key = step.condition;
  if (!key || !target) return null;
  if (key === "unconscious") {
    ui.notifications.warn("Unconscious comes from 0 Health, not from an effect.");
    return null;
  }
  /* [RULED 2026-12-25] An item's immunity refuses the condition outright: nothing lands, no save. */
  const keeper = target.system?.immunities?.get?.(key);
  if (keeper) {
    const item = target.items?.get(keeper);
    const k = String(keeper);
    const by = item?.name
      ?? (k.startsWith("condition:") ? game.i18n.localize(CARDRPG.conditions[k.slice(10)]?.label ?? k.slice(10))
        : /^(draught|tactic):/.test(k) ? k.replace(/^\w+:/, "") : "an item");
    if (announce) await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> cannot be `
        + `${game.i18n.localize(CARDRPG.conditions[key]?.label ?? key)}: `
        + `<em>${by}</em> keeps it off.</p></div>`
    });
    return null;
  }
  /* [BUILT 2026-12-30] Alone and Unafraid, Past Caring: kept off while they hold. */
  const shrugged = keepsOff(target, key);
  if (shrugged) {
    if (announce) await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> cannot be `
        + `${game.i18n.localize(CARDRPG.conditions[key]?.label ?? key)}: <em>${shrugged}</em>.</p></div>`
    });
    return null;
  }
  /*
   * **[RULED 2026-12-25] Steady refuses one Dazed a fight.** It printed *you don't become Dazed*
   * and nothing read it. It is an active slate, so the refusal drains it, and the fight's end
   * turns it upright again with every other combat-boundary slate.
   */
  const steady = key === "dazed"
    ? target.items?.find?.(i => i.type === "feature" && i.name === "Steady" && !i.system.drained) : null;
  if (steady) {
    await steady.update({ "system.drained": true });
    if (announce) await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> is not Dazed: `
        + `<em>Steady</em> holds, once this fight.</p></div>`
    });
    return null;
  }

  const label = key => game.i18n.localize(CARDRPG.conditions[key]?.label ?? key);
  // "Burning 3 (2)" for a valued condition, "Dazed (1)" for the rest.
  const named = c =>
    `${label(c.key)}${c.value === undefined || c.value === null ? "" : ` ${c.value}`} (${c.duration})`;
  const full = Math.max(1, step.duration ?? 1);
  // Intensity rides along untouched by a Partial: a partial burn is a SHORTER burn, not a cooler
  // one, which keeps the one saving-throw rule covering both numbers.
  const valued = CARDRPG.conditions[key]?.valued;
  // `?? 1` keeps every existing card at 1, and Math.max(0, ...) lets a card print 0 on purpose.
  const intensity = valued ? Math.max(0, effectMagnitude(step, step.intensity ?? 1, target)) : null;
  // Tested against null, not for truthiness: Poisoned 0 is a value, and 0 is falsy.
  /*
   * And the bonus the step grants, carried on the instance rather than read off the config: two
   * tattoos are both Graven and grant different things. `creatorId` is the precedent -- a condition
   * has been able to hold data since Compelled needed to remember who compelled.
   *
   * **Through `carriedBonus`, which is the copy itself.**  **[CENTRALISED 2026-12-01]** The three
   * fields were written out here as well as in both of the schemas they travel between, so this
   * was the third place a fourth field would have had to be added and the one place nothing would
   * have complained about: a key the destination schema does not declare is dropped in silence,
   * and a key this line does not copy never gets as far as being dropped. It lives beside
   * `bonusField` because what it has to agree with is the shape, not the resolution.
   */
  const bonus = carriedBonus(step.bonus);
  const carried = bonus ? { bonus } : {};
  let landed = {
    key, duration: full, ...(intensity === null ? {} : { value: intensity }), ...carried,
    ...(step.pactGod ? { pact: step.pactGod } : {})
  };
  let line;

  if (hasSave(step)) {
    const when = harderSave(step, need => carries(target, need));
    const crowded = cast && target !== actor && !castsInMelee(actor) && actorHasAdjacentEnemy(actor);
    /* [RULED 2026-12-31] A hostile condition is an attack the Tactics see, read on the save
     * (`conditionSaveTactics`): the attacker's advantage hurts it, the target's own helps it. */
    const hostile = target !== actor && opposed(target, actor);
    const sway = hostile ? conditionSaveTactics(actor, target, { cast }) : { helps: [], hurts: [], notes: [] };
    const helped = crowded || sway.helps.length > 0, hurt = sway.hurts.length > 0;
    const leaning = helped === hurt ? 0 : helped ? 1 : -1;
    const tacticLines = [...sway.helps, ...sway.hurts, ...sway.notes];
    if (tacticLines.length && announce) await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong>'s save against `
        + `${label(key)}: <em>${tacticLines.join("; ")}</em>.</p></div>`
    });
    const {score,dc,approach:chosen,carried,draw,used,swing,result,outcome}=await makeSave(target,
      saveTargets(step,when),label(key),{
        advantage:leaning, failure:label(key),
        partial:step.lesser ? label(step.lesser) : full>1 ? "Halve the duration" : "Avoid the effect"
      });
    /* Fagar's first attacker can be the one who cast at them. */
    if (hostile) await noteAttacked(actor, [target]);
    let answered = "";
    const lessen = () => step.lesser
      ? {
        key: step.lesser, duration: Math.max(1, step.lesserDuration ?? full),
        ...(intensity !== null && CARDRPG.conditions[step.lesser]?.valued ? { value: intensity } : {})
      }
      : (Math.floor(full / 2)
        ? {
          key, duration: Math.floor(full / 2),
          ...(intensity === null ? {} : { value: intensity })
        }
        : null);

    if (outcome === "critical" || outcome === "success") landed = null;
    else if (outcome === "partial") {
      /*
       * Partial: half the duration, or the lesser condition if one is printed.
       *
       * **And the lesser carries its own duration.**  **[BUILT 2026-12-01]**
       *
       * It inherited the greater's, which makes the rule's own printed example impossible to
       * express: core-rules 7 offers *Grappled (2), or Slowed (1) on a partial*, and this would
       * have given Slowed (2) -- a partial success handing out a condition that lasts exactly as
       * long as the failure would have. `lesserDuration` is the number beside the name, and it
       * falls back to the greater's, so every step that prints only a name keeps what it had.
       *
       * Clamped at 1 for the same reason `full` is: a lesser condition exists to make a Partial
       * bite on a short condition, so one that landed for 0 rounds would be the dead branch this
       * field was added to kill.
       */
      landed = lessen();
    }
    /*
     * If the save fails and the player takes the effect, a prepared ward may block it.
     * The save still failed. The ward pays its own reaction cost.
     */
    else if (landed) {
      const spellOf = o => !!CARDRPG.reactions[o.key]?.spell;
      /*
       * **A ward that names a condition answers that one and no other**, which is what *immunity
       * to a named condition* means and the only shape under which a cheap one is honest: a
       * formula against fire is not a formula against everything. A ward that names none is the
       * general answer and is priced as one.
       *
       * **Asked of `reactionsFor` rather than filtered after it.**  **[FIXED 2026-12-06]** The
       * cards are handed out in there, so a ward dropped out here had already taken one -- and
       * a caster holding a single card lost the general ward to a narrow one that could not
       * answer. Eligibility has to be decided before the paying, not after.
       */
      const held = chooseReaction(
        reactionsFor(target, "save", { against: landed.key })
          .map(o => ({ ...o, leaves: spellOf(o) ? null : lessen() })),
        { condition: landed });
      if (held && await spendReaction(target, held)) {
        landed = held.leaves ?? null;
        answered = `<em>${held.slate?.name ?? "a ward"}</em>${paidWith(held)} was ready for it, so `;
      }
    }

    const approach = game.i18n.localize(CARDRPG.approaches[chosen]?.label ?? chosen);
    const why = when
      ? ` (${game.i18n.localize(CARDRPG.conditions[when.needs]?.label ?? when.needs)})`
      : "";
    /* What moved the draw, named rather than implied: a save that quietly drew two cards and
     * kept the better one is a result a table stops trusting. The cancel is printed too, because
     * *nothing happened* and *two things happened and undid each other* are different sentences. */
    const swayed = carried.labels.length
      ? ` \u2014 ${draw > 0 ? "advantage" : draw < 0 ? "disadvantage" : "advantage and disadvantage cancel"}`
        + ` (${carried.labels.join(", ")})`
      : "";
    line = `resists with ${approach} ${score}${used ? ` ${fateWorth(used, swing)}` : ""} `
      + `= ${result} against ${dc}${why}${swayed}: `
      + (answered ? `${answered}` : "")
      + (landed ? `<strong>${named(landed)}</strong>` : "<strong>nothing</strong>");
  } else {
    line = `<strong>${named(landed)}</strong>`;
  }

  /* [RULED 2026-12-27] A Disarm on a figure whose only weapon is its own body lands nothing. */
  if (landed?.key === "disarmed" && !disarmable(target)) {
    line += " &mdash; but nothing in their hands can be knocked away";
    landed = null;
  }

  if (landed) {
    const stored = target.system.toObject?.().conditions ?? target.system.conditions ?? [];
    /*
     * **[RULED 2026-12-29] Steady takes the next Dazed, the one Poisoned carries too.** A fresh
     * poison still lands and still hurts; only its Dazed half is refused, once a fight. A poison
     * renewed on top of one already dazing you is not a new Dazed, so Steady keeps its turn.
     */
    const carriesDazed = (CARDRPG.conditions[landed.key]?.carries ?? []).includes("dazed");
    const alreadyDazing = stored.some(c => c.key === landed.key && !c.steadied);
    const holds = carriesDazed && !alreadyDazing && !target.system.immuneTo?.(landed.key)
      ? target.items?.find?.(i => i.type === "feature" && i.name === "Steady" && !i.system.drained) : null;
    if (holds) {
      await holds.update({ "system.drained": true });
      landed = { ...landed, steadied: true };
      line += " &mdash; <em>Steady</em> holds: it does not Daze them, once this fight";
    }
    const { conditions, cancelled } = applyCondition(stored, landed, {
      creatorId: creatorId ?? actor.id,
      creatorToken: creatorId ? "" : (actor.token?.uuid ?? actor.getActiveTokens?.()[0]?.document?.uuid ?? ""),
      round: game.combat?.round ?? null
    });
    /* [RULED 2026-12-27] Disarmed records what it knocked away: the weapon in hand that Strikes. */
    const disarm = landed.key === "disarmed" ? conditions.find(c => c.key === "disarmed") : null;
    if (disarm && !disarm.item) {
      disarm.item = disarmable(target)?.id ?? "";
    }
    if (cancelled.length) {
      line += ` &mdash; and ${cancelled.map(label).join(" and ")} cancel it. Neither lands.`;
      landed = null;
    } else {
      /* A direct Fate condition shuffles a temporary card into the target's deck (core-rules 6). */
      const fateCard = CARDRPG.conditions[landed.key]?.temporaryFate;
      if (fateCard) {
        const went = await addFateCards(target, { special: fateCard, temporary: true });
        const label = game.i18n.localize(CARDRPG.fateSpecials[fateCard].label);
        line += went
          ? ` &mdash; a temporary ${label} joins the fate deck`
          : " &mdash; but there is no fate deck to shuffle it into";
      }
    }
    if (poisonCaster && landed?.key==="poisoned") {
      const current=conditions.find(c=>c.key==="poisoned");
      if (current) (current.poisonCasts??=[]).push({id:foundry.utils.randomID(),caster:poisonCaster,
        creatorId:creatorId??actor.id,round:game.combat?.round??null,duration:landed.duration});
    }
    await target.update({ "system.conditions": conditions });
    if (step.ground?.shape && cancelled.includes(step.ground.onCancel)) {
      const { region, named } = await layStepGround(actor, step, { at: target });
      line += region ? ` Their square provides <strong>${named}</strong> until the caster’s next turn.`
        : ` Place <strong>${named}</strong> in their square until the caster’s next turn.`;
    }
  }

  if (announce) await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong> ${line}</p></div>`
  });
  return landed;
}

/* -------------------------------------------- */
/*  Cards that resolve as they are dealt        */
/* -------------------------------------------- */

/**
 * Rage: Strike the nearest ally within reach, or nobody.
 *
 * **The target is a rule, not a choice.** The nearest standing ally within the swing's reach, by
 * `squaresBetween`, and the lowest Health of any tied -- so a GM cannot aim it at the cleric. That
 * is the whole of what makes this a card rather than a table argument, and the tie-break matters
 * more than it looks: ties are common on a square grid.
 *
 * **[RULED 2026-12-13] Allies only, and only in reach.** It used to be *the nearest creature, ally
 * or enemy*, at any distance, and the party simulator found that card was not a curse: half its
 * swings were a free Strike at a foe, and a party with one won as often as a party without
 * (sim/analysis-2026-12-13f.md). Allies anywhere cost about 8 points a card; allies in reach about
 * 2.5 to 4.5, and staying out of reach is a choice with a price of its own.
 * An ally is the game's own line, `alliesOf`: a figure of the same kind. One at 0 Health is passed
 * over -- the fury wants a fight, not an execution.
 *
 * It goes through `resolveAttack`, so it is a real Strike: fate is drawn, armour applies, and the
 * target may react to it exactly as to any other hit. An ally can Block their friend's swing, which
 * is both correct and the reason this is survivable.
 *
 * **It lives here rather than in decks.mjs, which is what broke the import cycle.** It used to sit
 * beside `applyTaint` and `applyFear` and reach back for `resolveAttack` through a deferred
 * `import()` -- deliberate, documented, and still a cycle: decks could not be read without reading
 * the resolver. The other two belong where they were, because what they do is damage and a square;
 * this one draws fate, meets armour and offers the target a reaction, which is resolution. It was
 * the only reason the two modules pointed at each other.
 *
 * `refill` takes it as a handler from its one caller, so the deck module still decides WHEN a
 * drawn card resolves and no longer needs to know what this one does.
 */
export async function applyRage(actor, card) {
  const say = text => ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> draws <em>${card.name}</em>: `
      + `${text}</p></div>`
  });

  const token = actor?.getActiveTokens?.()[0];
  if (!token || !canvas?.ready) {
    await say(`Strike ${CARDRPG.defaults.rageStrike} the nearest ally within reach. <em>No token `
      + `placed &mdash; the GM resolves it.</em>`);
    return null;
  }

  const swing = rageSwing();
  const reach = swing.system.verbs.strike.range;
  const health = a => a.system?.health?.value ?? 0;
  const near = alliesOf(actor, { within: reach }).filter(a => health(a) > 0);
  if (!near.length) {
    await say("no ally within reach. The fury passes, and the card goes to the discard.");
    return null;
  }
  const away = a => squaresBetween(actor, a) ?? Infinity;
  const victim = near.reduce((a, b) => {
    const d = away(b) - away(a);
    if (d < 0) return b;
    if (d > 0) return a;
    return health(b) < health(a) ? b : a;     // the rule's tie-break, not a preference
  });

  await say(`a Strike ${CARDRPG.defaults.rageStrike} at <strong>${victim.name}</strong> &mdash; `
    + `the nearest ally within reach.`);
  return resolveAttack(actor, { verb: "strike", item: swing, targets: [victim], plain: true });
}

/**
 * **What a Rage swings: the card's own number, and nothing of yours.**  [RULED 2026-12-13]
 *
 * It used to be the first item on the sheet with a Strike line, equipped or not -- so a character
 * holding a longsword could rage with the dagger in their pack, decided by the order the items were
 * created in. The ruling went further than *the weapon in your hands*: the swing is **Strike N**,
 * N a rules number (`rageStrike`, 4), and no weapon, feature, item or condition adds to it. The
 * weapon is a rule for the same reason the target is -- nobody chose to swing -- and a fixed number
 * means one Rage card costs the same whoever a Goad gives it to, which is what lets it be priced.
 *
 * A profile like `BARE_HANDS`, built when it is drawn rather than at import, because the number is
 * the world's and is only settled at init. Melee and nothing else: `plain` already keeps every
 * bonus off it, and no tag is there to be matched by one.
 */
export function rageSwing() {
  return Object.freeze({
    id: "rage-swing",
    name: "Rage",
    type: "item",
    system: Object.freeze({
      tags: new Set(["melee"]),
      verbs: Object.freeze({ strike: Object.freeze({ value: CARDRPG.defaults.rageStrike, range: 1 }) }),
      availableVerbs: Object.freeze(["strike"]),
      allowedSlots: Object.freeze(["hands"]),
      equipped: true,
      equippedSlot: "hands",
      group: "",
      drained: false,
      isTwoHanded: false
    })
  });
}
