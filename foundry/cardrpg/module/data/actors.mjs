/**
 * Actor data models.
 *
 * The governing principle (foundry/actor-schema.md): store the minimum, derive the rest. Carried
 * weight, encumbrance, max health, armour, hand size, deck size and exhaustion are all computed from
 * cards and slates. Store any of them and they go stale the moment a slate moves.
 */

import { CARDRPG } from "../config.mjs";
import { costsSecondary } from "../conditions.mjs";
import { usableEquipment } from "../equipment.mjs";
import { available } from "../decks.mjs";
import { isMounted, mountOf } from "../mount-link.mjs";
import { draughtsOn, draughtSum } from "../draughts.mjs";
import {
  ownedIds, grantsOf, levelOf, titleOf, tacticsOf, waysOf, frontier, elementOf,
  refusedTagsOf
} from "../graph.mjs";
/* The one place the grant sum lives, in a module with no Foundry global so the validator can ask
 * it rather than read it. */
import { sumGrants, slateCounts, CHARACTER_GRANTS, NPC_GRANTS } from "../grants.mjs";

/*
 * **The states a standing spell's immunity waits on**, read off the sheet's own derived numbers.
 * The tray's `stateHolds` (resolve.mjs) asks the same questions of hands and piles; this asks only
 * what the data model already knows by the time immunities are derived. A state not listed here
 * holds no immunity, which is the safe way round: a spell that keeps nothing off is a spell that
 * says so on the GM's table.
 */
const STANDING_STATES = { "": () => true, handsEmpty: system => system.handsUsed === 0 };
const standsFor = (system, which) => !!STANDING_STATES[which]?.(system);
import { fields, pick, oneOf, bonusField, itemMeets, bonusFits } from "./fields.mjs";

/* -------------------------------------------- */
/*  Shared                                      */
/* -------------------------------------------- */

/**
 * A condition instance. The creator is load-bearing: the duration ticks at the **end** of the
 * creator's turn, or the victim's if the creator has left combat (core-rules 7).
 *
 * **`duration: 1` means *through my next turn*.** It used to mean *through the turn after this
 * one*, which ticked at the start of the creator's turn and so expired before the creator could
 * ever act on it -- a brute set a target Exposed and the Exposed was gone by the time the brute
 * swung again, so the only creature who could use the setup was somebody else. The clock now
 * starts when the creator's turn ends and stops when their next one does.
 */
function conditionField() {
  return new fields.ArrayField(new fields.SchemaField({
    key: oneOf(CARDRPG.conditions, { required: true }),
    duration: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * Intensity, for the conditions whose config says `valued`. Null everywhere else, and the tray
     * prints it only when it is there -- so most tokens still show one number.
     *
     * The floor is 0, not 1, because Poisoned 0 is a real rung: the nausea with no damage behind it.
     * A valued condition is free to have a bottom rung that does nothing but its side effect.
     */
    value: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    poisonCasts: new fields.ArrayField(new fields.SchemaField({
      id:new fields.StringField(), caster:new fields.StringField(), creatorId:new fields.StringField(),
      round:new fields.NumberField({integer:true,nullable:true,initial:null}),
      duration:new fields.NumberField({integer:true,min:1})
    })),
    creatorId: new fields.StringField({ required: false, blank: true, initial: "" }),
    /* [BUILT 2026-12-27] **The token that put it there**, when it was a figure on the board: five
     * goblins share one actor id, and an accusation (*Steady the Hand*) needs the one it was. */
    creatorToken: new fields.StringField({ required: false, blank: true, initial: "" }),
    /*
     * **The round it was applied in, which is what makes *starts after my turn* implementable.**
     *
     * The tick fires when the creator's turn ends, and the turn it was applied on is a turn that
     * ends -- so without this the condition would tick the instant it landed and a `duration: 1`
     * would never survive to be used. Compared against the round of the turn that just finished,
     * not against the current round: a creator acting last in the order sees the round number
     * change before the tick runs.
     *
     * Null outside combat, where there are no turns to count and nothing ticks anyway.
     */
    round: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * **Whose loan this is**, for an Imbued that a pact put there.  **[RULED 2026-12-13]** When it
     * ends, that god takes its price (`collectPact`). Blank on every other condition.
     */
    pact: new fields.StringField({ required: false, blank: true, initial: "" }),
    /* **The item a Disarmed knocked away** (ruled 2026-12-27): its Strike is what is lost. */
    item: new fields.StringField({ required: false, blank: true, initial: "" }),
    /* [BUILT 2026-12-31] **The miracle an Upkeep holds up**, and the enemy type The Planted Word
     * named, whose figures cannot react while it stands (conditions.mjs `silencedBy`). */
    holds: new fields.StringField({ required: false, blank: true, initial: "" }),
    silences: new fields.StringField({ required: false, blank: true, initial: "" }),
    /* **Steady took this instance's Dazed** (ruled 2026-12-29): a Poisoned that still hurts and
     * costs no secondary. Kept when the poison is renewed, because it is the same dose. */
    steadied: new fields.BooleanField({ initial: false }),
    /*
     * **A bonus this instance of the condition carries.**
     *
     * The second thing a condition has been able to hold: `creatorId` was the first, and the
     * conditions document names it as the precedent -- *Compelled stores who compelled*. A tattoo
     * grants +2 Strike with Heavy items and another grants +2 Strike flat, and both are Graven, so
     * the payload cannot live on the config.
     */
    /*
     * The same call a card step's bonus makes, because the two are the ends of one wire rather
     * than two look-alikes: `carriedBonus` copies the four fields across at resolve time.
     * **[CENTRALISED 2026-12-01]** Written out here until then -- and written out with nothing
     * validating any of the three, so this instance could carry `verb: "nonsense"` and the schema
     * had no opinion. The factory's `pick` has one.
     */
    bonus: bonusField()
  }));
}

/**
 * **A pool with the base stored and the max derived**: Health, and stamina, which work the same
 * way. `base` is what levelling and gear move, `value` is what is left right now, and `max` is
 * derived so that a grant can never be baked into the stored number and counted twice.
 *
 * It was called `healthField` until stamina needed the same shape on 2026-11-12, and a function
 * named for one of its two callers is a name that will mislead the third.
 */
function poolField(base) {
  return new fields.SchemaField({
    value: new fields.NumberField({ required: true, integer: true, min: 0, initial: base }),
    base: new fields.NumberField({ required: true, integer: true, min: 1, initial: base })
  });
}

/* -------------------------------------------- */
/*  Character                                   */
/* -------------------------------------------- */

/**
 * **How many things a slot really holds, for either kind of actor.**
 *
 * Shared for the same reason `blockedReactionsOf` is: the tray's `#makeRoom` equips gear onto
 * whatever actor it was handed, and a monster is one of those. A method on the character model
 * alone would have thrown the first time a GM put a sword in a troll's hand.
 */
/**
 * **The injuries on this actor.** All of them bite.
 *
 * One list, asked by all four readers below. It used to filter out whatever *Adapted* had switched
 * off, which was the reason the list existed at all -- a question four readers had to ask the same
 * way or one of them would have been reading a number the sheet said was gone. **[2026-11-12]**
 * *Adapted* is retired and a prune removes the injury instead, so there is nothing to filter and
 * the list is kept for the one job it still does: four readers, one definition of *injury*.
 */
function bitingInjuries(system) {
  return [...(system.parent?.items ?? [])].filter(s => s.type === "injury");
}

/**
 * **Whether a condition has switched a defence off**, for either kind of actor.
 *
 * Shared for the reason `blockedReactionsOf` is: a monster's armour is cut by Exposed exactly as
 * a character's is, and the NPC model derives its own `armor`. A getter on the character alone
 * would have subtracted `undefined` on every creature in the game -- not a wrong number but a
 * **NaN**, which would have shown as an empty armour box and stopped every comparison silently.
 * That is the third time this pair of models has needed the same answer in two places.
 *
 * **A boolean, because Exposed and Off-Balance zero the defence rather than reducing it.** That
 * retires the question this routine used to answer -- how deep, and whether two sources add. They
 * cannot add past nothing, so the rule that the highest applies is now true for free, which is one
 * fewer sentence a player has to be told and one fewer place for it to drift.
 */
function zeroedBy(system, flag) {
  for (const c of system.activeConditions ?? []) {
    if (CARDRPG.conditions[c.key]?.[flag]) return true;
  }
  return false;
}

/**
 * **0 Health is Unconscious, and it is derived rather than stored.**  **[BUILT 2026-11-22]**
 *
 * core-rules 8 says Unconscious *means 0 Health and lasts until treated*, and config.mjs has said
 * so in a comment beside the condition since it was written -- `noDuration`, because combat.mjs
 * used to clear it at the end of a fight and a downed character stood up for free. `resolveCondition`
 * refuses to apply it and says why: *Unconscious comes from 0 Health, not from an effect.*
 *
 * **And nothing ever applied it.** The one condition in the game whose trigger is written into the
 * rules three times was the one condition no code path could produce: a character at 0 Health had
 * a Wound, an injury draw, and nothing on their sheet saying they were down. Reactions kept firing
 * off a body.
 *
 * Derived is what makes it true in both directions without a single write. A heal takes it off,
 * because the number it is read from went up; a GM typing a health value into the sheet is as
 * good as a blow; and nothing can leave a stale Unconscious on somebody who is standing, which is
 * exactly the failure a stored copy of a derived fact produces.
 *
 * Shared between the two models rather than written out twice, which is this file's own lesson
 * about `noReactions` -- that one was two identical getters and injuries were added to one of them.
 */
function downedConditions(system) {
  if ((system.health?.value ?? 1) > 0) return [];
  const keys = system.conditions?.some(condition => condition.key === "prone")
    ? ["unconscious"] : ["unconscious", "prone"];
  return keys.map(key => ({ key, duration: null, creatorId: "" }));
}

function slotCapacityOf(system, slot) {
  const base = CARDRPG.slots[slot]?.capacity;
  if (base === null || base === undefined) return base;
  if (slot !== "hands") return base;
  let lost = 0;
  for (const slate of bitingInjuries(system)) lost += slate.system.takes?.handSlots ?? 0;
  /* [RULED 2026-12-29] And a hand given up for good (The Hand Given), which holds nothing again. */
  /* One hand, however many teachings ask for it: Nothing At All gives up the hand The Hand Given did. */
  if ([...(system.parent?.items ?? [])].some(held => held.type === "feature"
    && (held.system.givenHand || held.system.costsHand))) lost += 1;
  return Math.max(0, base - lost);
}

/**
 * **Reactions switched off right now (core-rules 3), for either kind of actor.**
 *
 * This getter was written out **twice**, identically, once in each actor model -- which is the
 * defect this project keeps finding, and the reason to fix it here rather than later is that
 * injuries are the third thing that can take a reaction away. Adding them to one copy and not
 * the other would have left a maimed character reacting on their own sheet and not in a fight,
 * and every check would still have passed. The DEAD set in combat_sim.py was the same lesson in
 * another language on the same day.
 *
 * Three sentences that must not share a field, and now visibly do not:
 *
 * - a **condition** takes all of them (Stunned, Unconscious);
 * - **worn gear** takes the ones it names, and a stowed thing takes nothing -- Plate in the pack
 *   is luggage;
 * - an **injury** takes the ones it names and there is nothing to take off, which is what makes
 *   it an injury. `firstRoundOnly` is the one dial on that: *Shattered nerves* blocks only in
 *   round 1, so the hero who survives the opening keeps their reactions for the rest of it.
 */
/**
 * **How far a printed line really reaches, which nothing has ever worked out.**
 *
 * **[FOUND IN CODE 2026-11-08]** `bonus.range` has been a field on the item and feature schemas
 * since tools were built, and **no code has ever read it**. `collectBonuses` skips a bonus with
 * no `value` on its first line, and only ever sums `value` -- so **Good Aim**, a shipped feature
 * whose entire text is *"+2 range on Ranged and Thrown items"*, has done nothing at all since the
 * day it was written. The sheet and the tray print `l.range` straight off the item.
 *
 * It came to light from the other direction: *Lost Eye* is *"range -2 with a ranged weapon"*, and
 * writing it as a negative `bonus.range` would have been the same nothing with a minus sign.
 *
 * This is the same defect as `bonus.approach` on a feature, one field along: **the field existed
 * and the reader did not.** Range is never *enforced* by the engine -- figures are pushed around
 * by hand, like Move -- so what a modifier to it can change is the number printed on the line,
 * which is exactly where the player reads it. That makes this the counterpart of `movePlayed`.
 *
 * Floored at 1: a ranged line that reaches zero squares is not a weapon, and two lost eyes is
 * not a thing the cap allows anyway.
 */
/**
 * **Which printed fate values read as a plain card for this figure.**  **[BUILT 2026-12-05]**
 *
 * core-rules 6's *later idea: some features or level-ups replace weak fate cards with better ones*,
 * and the one feature that does it softens the **-2** (data/items.mjs has the measurement and the
 * two refusals). A Set of printed values, because that is what the reader compares against and
 * because a value can never name a Miss -- the Miss is `special` and its printed value is 0, which
 * is the same 0 eight ordinary cards carry.
 *
 * **Derived rather than written into the deck**, which is the same law `permanentConditions` obeys
 * one getter along: a feature is simply true. So a prune hands the -2 its teeth back and the deck
 * on the table is the deck in the data.
 *
 * Gated on `slateCounts`, so a ring that lends the feature works and one in your pack does not --
 * and `drained` is skipped, the way every other slate-walking reader skips it.
 */
function fateSoftenedOf(system) {
  const out = new Set();
  for (const slate of system.parent?.items ?? []) {
    const softens = slate.system?.fate?.softens;
    if (softens === null || softens === undefined) continue;
    if (!slateCounts(slate) || slate.system.drained) continue;
    out.add(softens);
  }
  return out;
}

/**
 * **The reach of one verb line, after everything the character carries.**
 *
 * **`verb` is an argument because the line cannot say which one it is.**  **[FIXED 2026-12-06]**
 *
 * A verb line is a `SchemaField` under a named key -- `verbs.strike`, `verbs.cast` -- so the
 * object handed in here knows its range and not its name. This function compared the **bonus's**
 * verb against the literal `"strike"` and never asked what the LINE was, so a slate that lengthens
 * a Strike lengthened a **Cast** as well: *Good Aim* took a Fire Wand from 4 to 6, on a feature
 * whose text is *+2 range on Ranged and Thrown items*.
 *
 * Every caller already knows the verb -- four read it out of the key they are iterating and the
 * fifth is resolving a step that names one -- so nothing had to be discovered to pass it. There is
 * no default on purpose: a caller that forgets is a caller this stops, where a default of
 * `"strike"` would have silently reproduced the bug for the next one.
 *
 * A ranged Strike uses a ranged or thrown weapon. A printed range alone also matches bare hands,
 * whose fallback Strike has a range of one.
 */
function rangeOnLine(system, line, item, verb) {
  const base = line?.range ?? null;
  if (base === null) return null;
  if (verb === "strike" && !itemMeets(item, { tag: "ranged" })
    && !itemMeets(item, { tag: "thrown" })) return base;
  let n = 0;
  const slates = [...(system.parent?.items ?? [])];
  for (const slate of slates) {
    const bonus = slate.system?.bonus;
    if (!bonus?.range || !verb || bonus.verb !== verb) continue;
    /* Equipped-or-standing, the same law grants.mjs encodes: a ring in the pack grants nothing. */
    if (slate.type === "item" && !usableEquipment(slate)) continue;
    if (slate.system.drained) continue;
    /*
     * The tag is about the weapon the line belongs to, not the slate carrying the bonus.
     *
     * **[FIXED 2026-12-05] It read the tags by hand, and a Set has no `.includes`.**
     *
     * It asked the tag set for `.includes`, which a `SetField` has not got -- a Set answers `.has`
     * -- so the line threw a **TypeError**, and it threw for every slate in the game that carries
     * a `bonus.range` **with a tag on it**, which is *Good Aim* and *Lost Eye*. So the
     * printed reach of a bow was unreadable in the tray of anybody holding either: the repair of
     * 2026-11-08 gave `bonus.range` its first reader and the reader could not run.
     *
     * It is `itemMeets` now, which is the rule this file was the last place to break: *through the
     * one predicate, not read off the tags a second time.* The resolver's own copy of that mistake
     * was found by a break test and is grepped against; the grep read the resolver only, and this
     * is the site it could not see. It reads both now.
     */
    if (!bonusFits(bonus, item)) continue;
    n += bonus.range;
  }
  /* [RULED 2026-12-26] The Far-sight Monocle doubles a Ranged item's range, after every bonus. */
  const far = verb === "strike" && itemMeets(item, { tag: "ranged" }) && inUse(system, "Far-sight Monocle");
  return Math.max(1, base + n) * (far ? 2 : 1);
}

/** True while an item of this name is in use: equipped where it works, not stowed. */
function inUse(system, name) {
  return [...(system?.parent?.items ?? [])].some(i => i.type === "item" && i.name === name && usableEquipment(i));
}

/** How much a condition takes off a Move after halving. The highest applies; they do not add. */
function moveReductionOf(system) {
  let worst = 0;
  for (const c of system.activeConditions ?? []) {
    if (CARDRPG.conditions[c.key]?.reducesMove) worst = Math.max(worst, c.value ?? 1);
  }
  return worst;
}

/** How much an injury takes off a Move, which is a different subtraction with a different floor. */
function injuryMoveReductionOf(system) {
  let worst = 0;
  for (const slate of bitingInjuries(system)) {
    worst = Math.max(worst, slate.system.takes?.move ?? 0);
  }
  return worst;
}

/**
 * **A printed Move as it actually plays, and the sentence that says why it changed.**
 *
 * In order, and the order is the rule: the **injury** first, which can never take you below 1
 * square; then **halved** if a condition halves it; then the **condition's** own reduction, which
 * can take you to 0. A leg that healed wrong is not the same sentence as a leg frozen to the
 * ground, and before they were the same subtraction.
 *
 * **Shared between the two models, and it carries its reasons now.**  [2026-11-14] A card face
 * read `Move 0 (was 1)` and that is a readout with the cause cut off: it told the player a number
 * had been taken away and not what took it, so the only way to find out was to count conditions
 * by hand. The arithmetic already knows -- every branch below is a named condition or a named
 * injury -- so it says so, and the face puts the sentence in a tooltip rather than printing a
 * parenthesis it has no room for.
 *
 * A monster can be Frozen and a monster can be Slowed, so this is `(system, printed)` like every
 * other shared answer in this file rather than a method on the character alone.
 */
function moveAsPlayed(system, printed, { unladen = false, standsUp = true } = {}) {
  /*
   * **[RULED 2026-12-13] From the saddle, the horse adds to the card**: the card's number and what
   * the horse carries on top of it (`carries`), and what is wrong with the horse is what slows
   * it. It was the horse's whole Move first, and the simulation found every Move 1 secondary a
   * ride across the field and a horse worth twice a point of armour (sim/analysis-2026-12-13
   * 11), so the card's number counts again.
   */
  const horse = system.parent && isMounted(system.parent) ? mountOf(system.parent) : null;
  if (horse && printed > 0) {
    const bonus = horse.system.carries ?? 0;
    const carried = moveAsPlayed(horse.system, printed + bonus, { unladen });
    return { ...carried, printed,
      why: [`${horse.name} carries you ${bonus} further`, ...carried.why] };
  }
  const why = [];
  const named = key => game.i18n.localize(CARDRPG.conditions[key]?.label ?? key);

  /* [RULED 2026-12-25] A potion drunk for the fight: Stone stops every Move, the Hare adds to one. */
  const drunk = draughtsOn(system.parent);
  /* [BUILT 2026-12-29] Crewing an emplaced gun: while it is in your hands you go nowhere. */
  const gun = printed > 0 ? [...(system.parent?.items ?? [])].find(i => i.type === "item"
    && i.system?.emplaced && i.system.equipped && i.system.equippedSlot === "hands") : null;
  if (gun) return { printed, played: 0, why: [`${gun.name}: your Move is 0 while you crew it`] };
  if (printed > 0 && drunk.some(d => d.moveZero)) {
    const stone = drunk.find(d => d.moveZero);
    return { printed, played: 0, why: [`${stone.name}: your Move is 0`] };
  }
  const quick = printed > 0 ? drunk.reduce((n, d) => n + (d.move ?? 0), 0) : 0;
  /* [RULED 2026-12-27] Boots of the Longer Step: your Move values are +2. */
  const stride = printed > 0 && inUse(system, "Boots of the Longer Step") ? 2 : 0;
  const start = printed + quick + stride;
  if (quick) why.push(`${drunk.find(d => d.move)?.name ?? "A potion"} adds ${quick}`);
  if (stride) why.push(`Boots of the Longer Step add ${stride}`);

  /* Read off the conditions and the injuries rather than off the character's getters, so a
   * monster -- which can be Frozen and can lose a leg -- gets the same answer from the same
   * function instead of a second copy of it three hundred lines down. */
  const injury = injuryMoveReductionOf(system);
  const injured = start > 0 && injury ? Math.max(1, start - injury) : start;
  if (injured !== start) {
    const slate = [...(system.parent?.items ?? [])]
      .find(s => s.type === "injury" && (s.system.takes?.move ?? 0) === injury);
    why.push(`${slate?.name ?? "An injury"} takes ${injury} off a Move, never below 1`);
  }

  /* [RULED 2026-12-26] A Tower Shield in hand halves your Move, as Slowed does; two halvings are one. */
  /* [BUILT 2026-12-27] An unladen Move (*Shoulder the Load*) is not halved by the load itself:
   * Burdened and Overloaded are the weight you carry, and that card carries it. */
  const halving = k => CARDRPG.conditions[k]?.halvesMove && !(unladen && CARDRPG.conditions[k]?.derived);
  const tower = inUse(system, "Tower Shield");
  const halves = tower || (system.activeConditions ?? []).some(c => halving(c.key));
  const halved = halves ? Math.floor(injured / 2) : injured;
  if (halved !== injured) {
    const key = (system.activeConditions ?? []).map(c => c.key).find(halving);
    why.push(key ? `${named(key)} halves your Move` : "The Tower Shield halves your Move");
  }

  const cut = moveReductionOf(system);
  const played = Math.max(0, halved - cut);
  if (played !== halved) {
    const worst = (system.activeConditions ?? [])
      .filter(c => CARDRPG.conditions[c.key]?.reducesMove)
      .sort((a, b) => (b.value ?? 1) - (a.value ?? 1))[0];
    why.push(`${named(worst?.key)} takes ${cut} more off it`);
  }

  /* [BUILT 2026-12-31] **Prone: standing up costs Move 1**, out of the first Move you play while
   * down, and only a Move with a square to spare can pay it. `standsUp` says this one stands you up,
   * so the board takes Prone off when it resolves (tray.mjs) and a second staged Move is not
   * charged twice. Stored conditions only: the Prone a fall to 0 adds is not one a Move can end. */
  if (standsUp && played > 0 && (system.conditions ?? []).some(c => c.key === "prone")) {
    why.push(`${named("prone")}: standing up takes 1`);
    return { printed, played: played - 1, why, standsUp: true };
  }
  return { printed, played, why };
}

function blockedReactionsOf(system) {
  const blocked = new Set();
  if (system.noReactions) return new Set(Object.keys(CARDRPG.reactions));
  /* A condition may take a reaction by name, as Grappled takes the Sidestep. */
  for (const c of system.activeConditions ?? []) {
    for (const key of CARDRPG.conditions[c.key]?.takesReactions ?? []) blocked.add(key);
  }
  const round = game.combat?.round ?? 0;
  for (const slate of bitingInjuries(system)) {
    if (slate.system.firstRoundOnly && round > 1) continue;
    for (const key of slate.system.blocksReactions ?? []) blocked.add(key);
  }
  for (const slate of system.parent?.items ?? []) {
    if (!usableEquipment(slate)) continue;
    for (const key of slate.system.blocksReactions ?? []) blocked.add(key);
  }
  return blocked;
}

export class CharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const d = CARDRPG.defaults;
    return {
      health: poolField(d.startingHealth),

      /*
       * **Stamina: how many cards you may play in a fight** (core-rules 8), and **nothing to do
       * with the size of your deck** -- that sentence was the rule until 2026-11-12 and is now the
       * defect the split exists to fix.
       *
       * Every card played costs 1, as a primary, a secondary or a reaction, and whether it is
       * discarded or Spent. Nothing that was not played costs anything. The deck cycles for free
       * while this lasts; at 0 the draw pile is discarded and only a breath is left.
       */
      stamina: poolField(d.stamina),
      focus: poolField(d.focus),

      // Transient: cleared at the start of your turn. Blocks add (core-rules 4); `blockOnce` is
      // the part of `block` that goes after the next attack, the rest holds until your turn.
      block: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      blockOnce: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /* [RULED 2026-12-27] The parts of `block` somebody else gave, each until the start of its
       * giver's next turn (resolve.mjs, `addBlock`). */
      blockGiven: new fields.ArrayField(new fields.SchemaField({
        from: new fields.StringField({ required: true, blank: true, initial: "" }),
        amount: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      })),
      /*
       * Standing behind something (core-rules 11): ranged attacks against this figure have
       * disadvantage. Declared by the GM rather than traced across the canvas -- see advantageFor
       * in resolve.mjs for why automatic cover from figures is deliberately not computed.
       */
      cover: new fields.BooleanField({ initial: false }),

      cash: new fields.SchemaField({
        gold: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      rest: new fields.SchemaField({
        tokens: new fields.NumberField({ required: true, integer: true, min: 0, initial: d.restTokens }),
        max: new fields.NumberField({ required: true, integer: true, min: 0, initial: d.restTokens })
      }),

      // Only the base is stored; bonus, max and the carried total are derived.
      carry: new fields.SchemaField({
        base: new fields.NumberField({ required: true, integer: true, min: 0, initial: d.carryLimit })
      }),

      handSize: new fields.SchemaField({
        base: new fields.NumberField({ required: true, integer: true, min: 1, initial: d.handSize })
      }),
      /* The other hand (skill-rules 1), stored as a base the same way so levelling and the sheet
       * can both move it. [2026-12-13] It was one world constant every character shared. */
      skillHandSize: new fields.SchemaField({
        base: new fields.NumberField({ required: true, integer: true, min: 1, initial: d.skillHandSize })
      }),

      /*
       * How much formula strength you may have prepared at once (core-rules 4). Stored as a base
       * like carry and deck size, because levelling raises it and features may too. Zero for
       * anyone who has never taken a Way of Mind or Way of Faith node, which is most characters.
       */
      spellSlots: new fields.SchemaField({
        base: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      // The Cards documents this character plays from. Copies of an actor share these ids, which is
      // how NPCs of one type come to share a deck -- see npc below.
      /**
       * **The weapon and the formula this character reaches for without being asked.**
       *
       * Two ids, at most one of each, and the thing they are for is a tray that does not have to
       * ask: staging a Strike should put a weapon in the stack and staging a Cast should put a
       * formula there, without a second click whose answer is the same every turn of the game.
       *
       * **It is a preference and not a rule**, which is the whole of why it lives here rather than
       * anywhere the engine reads. `resolveAttack` still takes the item it is handed and `itemFor`
       * still works out what can serve a verb; nothing downstream knows this field exists. A
       * default that silently changed what an action *did* would be a rule written in a settings
       * panel, which is the worst place to keep one.
       *
       * Blank is a real answer. A character holding two swords and preferring neither should be
       * asked, because for them it is a decision every turn rather than a formality.
       */
      defaults: new fields.SchemaField({
        weapon: new fields.StringField({ required: false, blank: true, initial: "" }),
        spell: new fields.StringField({ required: false, blank: true, initial: "" })
      }),

      decks: new fields.SchemaField({
        action: new fields.DocumentIdField(),
        actionHand: new fields.DocumentIdField(),
        actionDiscard: new fields.DocumentIdField(),
        actionSpent: new fields.DocumentIdField(),
        fate: new fields.DocumentIdField(),
        fateDiscard: new fields.DocumentIdField(),
        /*
         * Each committed card costs one Focus. Recycle the discard when the draw pile runs out.
         */
        skill: new fields.DocumentIdField(),
        skillHand: new fields.DocumentIdField(),
        skillDiscard: new fields.DocumentIdField(),
        /*
         * **Where a quarantined card waits.** A transformation takes some of the player's own cards
         * out of play and gives them back when it ends, and "gives back" is movement rather than a
         * flag -- a flag on a card would have to be respected by every place that offers one.
         *
         * It is a pile and not a deck, so it gets no back: nothing is ever drawn from it and
         * nobody looks at it face down. It is a shelf.
         */
        quarantine: new fields.DocumentIdField()
      }),

      conditions: conditionField(),

      /*
       * The levelling graph, and the whole of it: rules/leveling.md 9 says a character stores only
       * the list of node ids they own, and that level, title, frontier and every reward derive from
       * that list. Ordered, because the order they were taken in is the only record of the route.
       *
       * **No `pending` counter.**  [RETIRED 2026-11-13] There was one, with a pair of GM buttons
       * on the sheet to feed it, and both are gone by decision: section 2 says *the GM says when*
       * and then *no experience points, no thresholds, **no tracking***, so a number on the
       * milestone was the one kind of bookkeeping the rules had refused. See `takeNode`.
       */
      nodes: new fields.ArrayField(new fields.StringField()),

      way: pick(CARDRPG.ways),
      background: new fields.StringField({ required: false, blank: true, initial: "" }),

      // Structured, because training changes a number: an untrained user caps a tool bonus at +1.
      skillTags: new fields.ArrayField(new fields.StringField()),
      trainings: new fields.ArrayField(new fields.StringField()),
      // Prose, because know-how names a situation no engine can evaluate.
      knowHow: new fields.ArrayField(new fields.StringField()),
      /*
       * Languages, which are binary the way a training is: you read Reversed or you do not. Stored
       * here as well as derived from the graph because a background gives what you grew up with
       * (rules/backgrounds.md) and the graph gives what you studied.
       */
      languages: new fields.ArrayField(new fields.StringField()),
      /* [BUILT 2026-12-30] Pacts, written once: *God: favour*, one each (pacts.mjs `callPacts`). */
      pacts: new fields.ArrayField(new fields.StringField()),

      biography: new fields.HTMLField(),
      appearance: new fields.HTMLField(),

      // GM tier: data on a character that its own player must not see (actor-schema 7.1).
      gmNotes: new fields.HTMLField()
    };
  }

  /* -------------------------------------------- */

  /** Everything computed. Runs again whenever a slate or card moves. */
  prepareDerivedData() {
    const d = CARDRPG.defaults;
    const slates = this.parent.items;

    /*
     * --- what features and worn items grant
     *
     * A feature is simply true; an item has to be EQUIPPED, which is what makes a ring that grants
     * a spell slot a thing you can take off (rules/equipment.md 9.2). Items were excluded here
     * until the magic items were written, so a granting item silently granted nothing.
     */
    const grants = sumGrants(slates, CHARACTER_GRANTS);

    /*
     * --- and what the levelling graph grants
     *
     * The same accumulator, deliberately: a node granting Health is summed by the line that sums a
     * ring granting Health. This is where leveling.md 9's promise is kept or broken -- nothing is
     * copied onto the sheet, so a node definition corrected tomorrow fixes every character who
     * took it and there is nothing to migrate.
     */
    const owned = ownedIds(this.parent);
    const fromNodes = grantsOf(owned);
    /* **[RULED 2026-12-13]** The element sworn to, which your Sphere ground is made of. */
    this.element = elementOf(owned);
    /* **[RULED 2026-12-13]** What the nodes refuse to use: the Duellist's shield. */
    this.refuses = refusedTagsOf(owned);
    /* [RULED 2026-12-29] *you will never hold a shield again* (The Hand Given), refused the way a
     * Duellist's node refuses one: carried is fine, held is not. */
    const given = this.parent?.items?.find?.(i => i.type === "feature" && i.system?.givenHand);
    if (given) this.refuses.shield ??= given.name;
    for (const k of Object.keys(grants)) grants[k] += fromNodes[k] ?? 0;

    this.level = levelOf(owned);
    /* [RULED 2026-12-31] Every title held, and every one's Tactic: a specialization node is a node
     * like any other. The slates are kept on the sheet by `syncProjectedSlates` (ruled 2026-12-27). */
    this.title = titleOf(owned);
    this.heldTactics = tacticsOf(owned);
    this.waysOwned = waysOf(owned);
    this.frontier = frontier(owned);
    /* Trainings and know-how are additive rather than overwritten: a background gives some and the
     * graph gives more (leveling 4, "the skill side"), and the stored ones stay editable. */
    this.learned = {
      skillTags: [...new Set([...this.skillTags,...fromNodes.skillTags])],
      trainings: [...new Set([...this.trainings, ...fromNodes.trainings])],
      knowHow: [...this.knowHow, ...fromNodes.knowHow],
      recipes: [...new Set(fromNodes.recipes)].sort(),
      /* Deduped like a training and for the same reason: two nodes may teach one tongue, and
       * knowing Imperial twice is knowing Imperial. */
      languages: [...new Set([...this.languages, ...fromNodes.languages])].sort(),
      // Older grant keys both deliver independent Mastery feature items.
      masteries: [...fromNodes.masteries, ...fromNodes.expertise].sort()
    };

    this.taint = this.#countCards("taint");
    this.showSigns = this.conditions.some(c=>c.key==="signsOfCorruption");
    this.wounds = this.#countCards("wound").total;

    // --- health
    this.health.max = Math.max(1,
      this.health.base + grants.health);
    this.health.value = Math.min(this.health.value, this.health.max);

    /*
     * --- stamina (core-rules 8). Same two lines as Health, because it is the same shape: a pool
     * whose max is derived and whose value is clamped into it, so a node that grants stamina is
     * summed by the line that sums a node granting Health.
     *
     * **A point of this is worth about two points of Health** and the stat does not flatten as it
     * rises ([../../../sim/analysis-2026-11-12.md](../../../sim/analysis-2026-11-12.md) §3), so
     * nothing should ever grant two at once.
     */
    this.focus.max = Math.max(1, this.focus.base + fromNodes.focus);
    this.focus.value = Math.min(this.focus.value, this.focus.max);
    /* Focus held by unused Poison copies (decks/play.mjs `reservedFocus`): shown, never stored. */
    this.focus.reserved = [...(this.parent?.items ?? [])].reduce((n, s) => n
      + (s.type === "spell" && s.system?.cost?.focus && s.system.prepared && !s.system.drained
        ? s.system.cost.focus * Math.max(0, (s.system.copies ?? 1) - (s.system.copiesUsed ?? 0)) : 0), 0);
    this.stamina.max = Math.max(1, this.stamina.base + grants.stamina);
    this.stamina.value = Math.min(this.stamina.value, this.stamina.max);

    // --- rest tokens. The stored max is the base, as health's is; a node may add to it (section 4).
    /* [RULED 2026-12-27] Pilgrim's Shoes: one more token while you wear them, which a long rest
     * restores with the others. */
    this.rest.max = this.rest.max + fromNodes.restTokens + (inUse(this, "Pilgrim's Shoes") ? 1 : 0);
    this.rest.tokens = Math.min(this.rest.tokens, this.rest.max);

    /*
     * --- spell slots
     * Measured in formula strength, not in spells: a strength-3 formula fills three. `used` is
     * derived from the prepared slates, so nothing can drift out of step with what is on the sheet,
     * and over-preparation shows as a negative `free` rather than being silently refused here --
     * the sheet is where that is reported, as it is for deck size.
     */
    /*
     * **[RULED 2026-12-25] Slots from an item, and a slot taken away, sit outside the limit.** The
     * limit below exists so that slots from several Ways do not add up; a Pale Crown or a Reliquary
     * Band is not a Way, and a 5000 g crown that did nothing at the cap was a rule nobody meant. A
     * penalty (Shaken Faith) is outside it for the same reason from the other side: the limit caps
     * what you build, not what you lose.
     */
    const outsideLimit = [...slates].reduce((n, slate) => {
      if (!slateCounts(slate)) return n;
      const v = slate.system?.grants?.spellSlots ?? 0;
      return n + (slate.type === "item" || v < 0 ? v : 0);
    }, 0);
    this.spellSlots.max = this.spellSlots.base + grants.spellSlots - outsideLimit;
    /*
     * **And the limit, which levelling raises.**  **[RULED 2026-12-12]** way-cards 1.4: slots add
     * up across Ways, so the budget stops at a limit of its own -- three, and one more for each
     * casting title owned. A crossing buys more lists to prepare from; the budget grows only with
     * the titles that are about casting.
     */
    this.spellSlots.limit = d.spellSlotLimit + (fromNodes.slotLimit ?? 0);
    this.spellSlots.max = Math.max(0, Math.min(this.spellSlots.max, this.spellSlots.limit) + outsideLimit);
    /*
     * And the one grant that is not addition: The First's Obedience caps the budget for good, so
     * the cap is applied after everything that raises it, an item included. Nothing else in the
     * game does this, which is why it is a line here rather than a mechanism.
     */
    if (fromNodes.slotCap !== null) {
      this.spellSlots.max = Math.min(this.spellSlots.max, fromNodes.slotCap);
    }
    this.spellSlots.used = slates
      .filter(i => i.type === "spell")
      .reduce((n, i) => n + (i.system.slotCost ?? 0), 0);
    this.spellSlots.free = this.spellSlots.max - this.spellSlots.used;

    // --- hand size and deck limits
    /*
     * **Hand size is capped** (core-rules 2, leveling 4).  **[RULED 2026-11-12]**
     *
     * `wanted` is kept because a grant that silently does nothing is this project's signature
     * defect: a character holding *Quick*, the *Crown of the Quiet Mind* and the node would be
     * over the cap by one, and the sheet has to be able to say which. The cap applied quietly
     * would make one of the three a reward that reads correctly and changes no number -- the exact
     * failure `sumGrants` exists to have fixed once.
     */
    const wanted = this.handSize.base + grants.handSize + draughtSum(this.parent, "handSize");
    this.handSize.max = Math.min(d.handSizeMax, wanted);
    this.handSize.cap = d.handSizeMax;
    this.handSize.wasted = Math.max(0, wanted - this.handSize.max);
    /* The skill hand, by the same three lines and for the same reason: a grant the cap eats is
     * said out loud rather than quietly changing nothing. */
    const wantedSkill = this.skillHandSize.base + grants.skillHandSize;
    this.skillHandSize.max = Math.min(d.skillHandSizeMax, Math.max(1, wantedSkill));
    this.skillHandSize.cap = d.skillHandSizeMax;
    this.skillHandSize.wasted = Math.max(0, wantedSkill - this.skillHandSize.max);
    /*
     * **A floor and no ceiling.**  **[2026-12-11]** The deck had a maximum of 20 that features
     * could raise. Nothing in the graph ever raised it, the engine never enforced it, and the
     * measured cost of a big deck -- your best cards come round less often -- is the brake it was
     * standing in for. What stops a deck drifting upward now is Way of Oblivion (leveling 6a).
     * The floor stays, because a deck of nothing is not a deck.
     */
    /* [RULED 2026-12-29] A deck kept small on purpose (Nothing At All) is its own floor. */
    const kept = Math.min(...[...(this.parent?.items ?? [])]
      .filter(held => held.type === "feature" && held.system?.deckSize)
      .map(held => held.system.deckSize));
    this.actionDeck = {
      min: Number.isFinite(kept) ? Math.min(d.actionDeckMin, kept) : d.actionDeckMin,
      kept: Number.isFinite(kept) ? kept : null,
      // Wounds and Taint don't count toward the floor, so a wound never makes a deck illegal.
      size: this.#countCards("action").total
    };

    /*
     * --- armour, from every WORN slot, after anything that has eaten it
     *
     * `worn` rather than `=== "body"`: a helmet in the head slot contributed nothing whatever it
     * said, which made five of the ten slots unusable for armour and is why nothing had ever been
     * written for cloak, head, neck, fingers or feet (rules/equipment.md 5).
     */
    /*
     * **Exposed comes off here, not in the resolver**, so the number on the sheet is the number
     * the attack will meet. A defence that is quietly worse than it looks is the worst kind of
     * rule, and this is the same decision `movePlayed` makes about a card's printed Move.
     */
    /*
     * **Ink and body armour do not add: the higher counts.**  **[RULED 2026-12-29]** The armour a
     * feature grants is Tattoo Magic's ink, worn in the skin, and plate over it was armour on
     * armour: 8 and more, past every Strike the bestiary has. Helms, potions and the Ironclad still
     * add. `armorOverlap` is what the rule took, so the sheet can say so.
     */
    const worn = slates.filter(i => i.type === "item" && CARDRPG.slots[i.system.equippedSlot]?.worn);
    const armourOf = list => list.reduce((n, i) => n + (i.system.armorNow ?? i.system.armor ?? 0), 0);
    const body = armourOf(worn.filter(i => i.system.equippedSlot === "body"));
    const elsewhere = armourOf(worn.filter(i => i.system.equippedSlot !== "body"));
    this.armorOverlap = Math.min(Math.max(0, grants.armor), body);
    this.armor = this.armorZeroed ? 0 : Math.max(0, Math.max(grants.armor, body) + elsewhere
      + draughtSum(this.parent, "armor"));
    /* [RULED 2026-12-29] Worn armour's Block against the first attack of a round (`armorBlock`). */
    this.wornBlock = worn.reduce((n, i) => n + (i.system.armorBlock ?? 0), 0);

    /*
     * --- hands, and whether one of them is free
     *
     * **[BUILT 2026-11-09] A prepared spell needs a free hand, and nothing checked.**
     * `needsFreeHand` has been a getter on the spell slate since the slate was written, returning
     * `true` with a comment saying it was *stated for the resolver to read* -- and the resolver
     * never read it. So the rule core-rules 4 spends a table on, the rule that makes a shield cost
     * a caster something and makes the staff a worse hand than the wand, was a rule the engine did
     * not have. Two rings and a god's gift sold an exemption from it.
     *
     * A free hand means an **empty** one, so this is capacity less what is held: `slotCapacity`
     * rather than `CARDRPG.slots`, because a hand an injury has taken is not a hand. A stowed
     * weapon is on your back and not in your fist, which `equippedSlot` already distinguishes.
     *
     * An implement needs no special case and gets none: a staff is two hands and leaves none, a
     * wand is one and leaves one, which is exactly what the rules table says.
     */
    const inHand = slates.filter(i => i.type === "item" && i.system.equippedSlot === "hands");
    this.handsUsed = inHand.reduce((n, i) => n + (i.system.isTwoHanded ? 2 : 1), 0);
    this.handsFree = Math.max(0, (this.slotCapacity("hands") ?? 0) - this.handsUsed);
    /*
     * And who is excused the rule: the two rings that say so, a god sworn to whose gift is that
     * their symbol is the weapon already in your hand, and the two schools whose Tactic is that
     * their magic is not held -- Tattoo Magic, which wears it, and the Half-mage, whose one trick
     * is cast with a blade in the other fist.
     */
    this.castsFreehanded = fromNodes.freehandCast
      || inHand.some(i => i.system.castsFreehanded)
      || slates.some(i => i.type === "item" && i.system.equipped
        && CARDRPG.slots[i.system.equippedSlot]?.worn && i.system.castsFreehanded);

    /*
     * --- armour again, for the one feature that reads the encumbrance tier
     *
     * This has to come after the tier is known, which is why it is not up with the armour sum: the
     * Ironclad adds armour only while Overloaded, and Overloaded is itself derived from weight.
     */
    this.overloadedArmor = 0;

    /*
     * **The other casting rule a node can set aside, and the first exemption from a condition.**
     *
     * Tattoo Magic's Tactic: *Silenced does not stop you -- your spells are on your skin, not in
     * your mouth*. **Exempt is not dispelled**: the condition is still on them, still ticks, still
     * answers somebody else's dispel. It simply blocks nothing.
     *
     * Which condition a flag lifts is `config.mjs`'s to say, beside the block itself, so the rule
     * is findable from the condition rather than hardcoded in a getter -- that is why the three
     * getters below this one exist at all. But the flag is read **by name** here and not as
     * `this[c.setAsideBy]` where it is used: a dynamic read is invisible to the derived-value
     * audit in validate.mjs, which found this and said so, and a derived value nothing can be
     * shown to read is a claim nothing tests. So the lookup happens once, here, and what the
     * getter consults is a set of condition keys.
     */
    this.castsSilenced = fromNodes.castsSilenced;
    /* [RULED 2026-12-27] The Firing Step: ranged attacks with no ranged-in-melee penalty. */
    this.pointBlank = !!fromNodes.pointBlank;
    /* [RULED 2026-12-27] Something Is Always Listening: an Invisible enemy this near is targeted. */
    this.seesInvisible = fromNodes.seesInvisible ?? 0;
    /* [RULED 2026-12-29] The Crowd Wants Blood and Never Where You Looked. */
    this.anyHitReacts = !!fromNodes.anyHitReacts;
    this.missOpens = !!fromNodes.missOpens;
    /* [BUILT 2026-12-30] The Tactics the engine plays by name, read in tactic-rules.mjs. */
    this.tacticRules = [...(fromNodes.rules ?? [])];
    /*
     * **The ground this character does not feel.**  [2026-11-16] Ground phase 4. Read by
     * `groundFor` in ground.mjs, which is the one place that answers what a square is doing to
     * somebody -- so an exemption reaches the resolver, the HUD and anything later without any of
     * them knowing it exists.
     */
    this.ignoresGround = [...(fromNodes.ignoresGround ?? [])];
    /* [RULED 2026-12-26] Marching Boots: difficult ground costs you what open ground does. */
    if (inUse(this, "Marching Boots") && !this.ignoresGround.includes("difficult")) this.ignoresGround.push("difficult");
    /* And whether a push moves them: read by `forceMove` in resolve.mjs, which is the only
     * thing in the game that moves a figure somebody else decided to move. */
    this.immovable = !!fromNodes.immovable || draughtsOn(this.parent).some(d => d.immovable)
      /* [RULED 2026-12-27] And a condition that holds you in place (Anchored, *The Line Holds*). */
      || (this.conditions ?? []).some(c => CARDRPG.conditions[c.key]?.immovable);
    /* The reactions a Tactic grants rather than a card prints: read by `reactionsFor`. */
    this.grantedReactions = [...(fromNodes.reactions ?? [])];
    const setAside = { castsSilenced: this.castsSilenced };
    this.exemptFrom = new Set(Object.entries(CARDRPG.conditions)
      .filter(([, c]) => c.setAsideBy && setAside[c.setAsideBy]).map(([key]) => key));
    /* [RULED 2026-12-25] What an item in use keeps off you, and which item: the Immune condition. */
    this.immunities = new Map();
    for (const item of slates) {
      if (item.type !== "item" || !usableEquipment(item)) continue;
      for (const key of item.system.immune ?? []) if (!this.immunities.has(key)) this.immunities.set(key, item.id);
    }
    /* And what a potion keeps off you for the fight: the keeper is the potion's name, the bottle being gone. */
    for (const d of draughtsOn(this.parent)) {
      for (const key of d.immune ?? []) if (!this.immunities.has(key)) this.immunities.set(key, "draught:" + d.name);
    }
    /* And what a Tactic keeps off you (The Empty Cell's Heckled and Compelled): the keeper is the Tactic that names it. */
    for (const key of fromNodes.immune ?? []) {
      const keeper = this.heldTactics.find(t => t.immune.includes(key));
      if (!this.immunities.has(key)) this.immunities.set(key, "tactic:" + (keeper?.name ?? "a Tactic"));
    }
    /* [RULED 2026-12-27] And what a feature keeps off you (*The Whole Skin*), what a prepared
     * spell keeps off you while its state holds (*Nothing to Carry*, both hands empty), and what
     * a condition keeps off you (Anchored). The keeper is the slate's id, or the condition's key.
     * A spell grants nothing standing (`slateCounts`), and this is the one thing it may: an
     * immunity its own text says is standing, held while it is prepared and its state is true. */
    for (const slate of slates) {
      const keeps = slate.system?.immune ?? [];
      if (!keeps.length) continue;
      if (slate.type === "spell") {
        if (!slate.system.prepared || !standsFor(this, slate.system.effect?.whileState ?? "")) continue;
      } else if (slate.type !== "feature" || !slateCounts(slate)) continue;
      for (const key of keeps) if (!this.immunities.has(key)) this.immunities.set(key, slate.id);
    }
    for (const c of this.conditions ?? []) {
      for (const key of CARDRPG.conditions[c.key]?.keepsOff ?? []) {
        if (!this.immunities.has(key)) this.immunities.set(key, "condition:" + c.key);
      }
    }
    for (const key of this.immunities.keys()) this.exemptFrom.add(key);

    // --- carried weight and encumbrance
    this.carry.bonus = grants.carry + draughtSum(this.parent, "carry");
    this.carry.max = this.carry.base + this.carry.bonus;
    // Everything you own is on you: equipped, or in the pack. There is nowhere else to put it.
    /* [BUILT 2026-12-29] Except what is emplaced: the Culverin stands on the field, not on you. */
    const gear = slates
      .filter(i => i.type === "item" && !i.system.emplaced)
      .reduce((n, i) => n + (i.system.weight ?? 0), 0);
    this.carry.value = gear + Math.floor(this.cash.gold / d.goldPerKilo);
    this.encumbrance = CharacterData.encumbranceTier(this.carry.value, this.carry.max);
    /* [RULED 2026-12-27] An immunity to a load state is an immunity to what it costs: the Mantle of
     * the Unburdened. Never Overloaded, whatever you carry, is never past
     * Burdened -- and never Burdened as well is unburdened. */
    if (["overloaded", "immobile"].includes(this.encumbrance) && this.exemptFrom.has("overloaded")) {
      this.encumbrance = "burdened";
    }
    if (this.encumbrance === "burdened" && this.exemptFrom.has("burdened")) this.encumbrance = "unburdened";
    /*
     * **Overloaded costs 2 stamina** (core-rules 4, 8), and it is applied here rather than beside
     * the pool because `encumbrance` is not known until carry is derived, forty lines further
     * down than Health.
     *
     * It reads exactly like the afflicted Health penalty above, and that is the point: a derived
     * cost for a derived state. It used to be `setOverloaded` moving two random cards into the
     * Spent pile on a transition -- thirty lines, a flag, a world setting and a branch in `rest`
     * -- which measured at **nothing** once a card nobody played stopped costing anything.
     */
    if (["overloaded", "immobile"].includes(this.encumbrance)) {
      this.stamina.max = Math.max(1, this.stamina.max - d.overloadedStamina);
      this.stamina.value = Math.min(this.stamina.value, this.stamina.max);
    }
    if (["overloaded", "immobile"].includes(this.encumbrance)) {
      this.overloadedArmor = slates.filter(i => i.type === "feature")
        .reduce((n, i) => Math.max(n, i.system.armor?.whileOverloaded ?? 0), 0);
      if (!this.armorZeroed) this.armor += this.overloadedArmor;
    }

    // --- exhaustion is a stamina fact, so it is derived too
    const hand = this.#deck("actionHand");
    const draw = this.#deck("action");
    // A card flagged `drawn` is out in the hand, not in the pile, so it is not counted here --
    // otherwise the draw bar reads full while the deck has nothing left to give.
    const left = available(draw).length;
    /*
     * **[2026-11-12] It used to be `the draw pile is empty and the hand is under two`**, which was
     * the right reading while the deck was the stamina. The deck cycles for free now, so an empty
     * draw pile means only that the discard is about to become one -- and a hero can hold a full
     * hand with nothing left to spend on it.
     *
     * [RULED 2026-12-28] Each card costs 1 Stamina and you cannot spend what you do not have, so
     * there is no Exhausted: at **zero** there is nothing but a breath.
     */
    this.outOfStamina = this.stamina.value <= 0;

    this.deckCounts = {
      draw: left,
      hand: hand?.cards.size ?? 0,
      discard: this.#deck("actionDiscard")?.cards.size ?? 0,
      spent: this.#deck("actionSpent")?.cards.size ?? 0,
      fate: available(this.#deck("fate")).length,
      fateDiscard: this.#deck("fateDiscard")?.cards.size ?? 0
    };

    // Chance the next fate draw is a swing. Miss and Critical both reshuffle, so between
    // reshuffles the deck always still holds exactly one of each: 2/k with k cards left.
    this.fateSwing = this.deckCounts.fate > 0
      ? Math.min(1, 2 / this.deckCounts.fate)
      : null;
  }

  /* -------------------------------------------- */

  /**
   * Three tiers, where the limit is its name. Over double you can't pick it up at all.
   * @returns {"unburdened"|"burdened"|"overloaded"|"immobile"}
   */
  static encumbranceTier(carried, max) {
    if (carried <= max) return "unburdened";
    if (carried <= max * 1.5) return "burdened";
    if (carried <= max * 2) return "overloaded";
    return "immobile";
  }

  /**
   * Conditions, including the ones nobody applies: two the encumbrance tier computes, and the ink.
   *
   * **A feature whose step applies a permanent condition IS that condition.** It is derived rather
   * than applied, and that is the whole reason the Graven line can be a feature at all: there is no
   * grant-time hook to forget to run, nothing to clean up when the feature is deleted, and no way
   * for the document and the condition to disagree about whether the tattoo is there. A tattoo is
   * on you because the tattoo is on you.
   *
   * The gate is the condition's own `permanent` flag, not the step's timing. A feature that applied
   * a TIMED condition would need something to apply it at a moment, and a moment is what a feature
   * does not have -- so only a permanent one is derived, which gives that flag a second job beyond
   * telling the removal table there is no answer.
   *
   * `creatorId` is the feature's own id, so two tattoos are two conditions and the sheet can say
   * which is which. They share a group -- the condition's key -- so their bonuses cap each other.
   */
  get activeConditions() {
    /* Being down comes first, because it is the first thing true of you. */
    const list = [...downedConditions(this), ...this.conditions.map(c => ({ ...c }))];
    if (this.encumbrance === "burdened") list.push({ key: "burdened", duration: null, creatorId: "" });
    if (this.encumbrance === "overloaded" || this.encumbrance === "immobile") {
      list.push({ key: "overloaded", duration: null, creatorId: "" });
    }
    for (const [against, creatorId] of this.immunities ?? []) {
      list.push({ key: "immune", duration: null, creatorId, against });
    }
    for (const slate of this.parent?.items ?? []) {
      if (slate.type !== "feature") continue;
      const step = slate.system?.effect;
      if (!step?.condition || !CARDRPG.conditions[step.condition]?.permanent) continue;
      list.push({
        key: step.condition, duration: null, creatorId: slate.id,
        ...(step.bonus?.value
          ? { bonus: { verb: step.bonus.verb ?? "", value: step.bonus.value,
            requiresTag: step.bonus.requiresTag ?? "", prohibitedTag: step.bonus.prohibitedTag ?? "" } }
          : {})
      });
    }
    return list;
  }

  /** Icon keys switched off right now, by condition or by an item drawback. */
  get blockedIcons() {
    const blocked = new Set();
    for (const c of this.activeConditions) {
      /* A condition this character is exempt from blocks nothing: `exemptFrom`, derived above. */
      if (this.exemptFrom?.has(c.key)) continue;
      for (const icon of CARDRPG.conditions[c.key]?.blocks ?? []) blocked.add(icon);
    }
    return blocked;
  }

  /*
   * The three conditions below used to be hardcoded by key in the tray, or not implemented at all,
   * while config.mjs carried flags for them that nothing read. These make the flags the truth, the
   * way `blocks` already is: a new condition that costs a secondary needs a config entry and
   * nothing else.
   */

  /** True when an immunity waives this condition, or the condition it carries (Poisoned's Dazed). */
  immuneTo(key) {
    if (!this.immunities?.size) return false;
    return this.immunities.has(key) || (CARDRPG.conditions[key]?.carries ?? []).some(k => this.immunities.has(k));
  }

  /** True while a condition costs you your secondary (Dazed). */
  get noSecondary() {
    /* `steadied`: Steady took this instance's Dazed (ruled 2026-12-29), so it costs no secondary. */
    return this.activeConditions.some(c => CARDRPG.conditions[c.key]?.blocksSecondary && costsSecondary(c) && !this.immuneTo(c.key)
      && !c.steadied);
  }

  /** True while a condition costs you the whole turn (Halted). */
  get noTurn() {
    return this.parent?.flags?.cardrpg?.control?.spell === "Possession" || this.activeConditions.some(c => CARDRPG.conditions[c.key]?.blocksTurn);
  }

  /** True while a condition costs you your reactions (Stunned, Unconscious). */
  get noReactions() {
    return this.activeConditions.some(c => CARDRPG.conditions[c.key]?.blocksReactions)
      || this.parent?.flags?.cardrpg?.control?.spell === "Possession"
      || draughtsOn(this.parent).some(d => d.noReactions);
  }

  /**
   * **The default for a verb, resolved rather than trusted.**
   *
   * An id outlives the thing it names: a default weapon can be dropped, sold, unequipped, slung
   * over a back or corroded past use, and a stale id would put a ghost in the stack. So this asks
   * the actor every time and answers `null` the moment the answer stops being true.
   *
   * **A spell has to be prepared and an item has to be equipped**, which are two laws that already
   * exist rather than new ones (core-rules 4; `payToCast`). Neither is softened for being a
   * favourite. And it has to be able to do the thing -- a shield is equipped and strikes with
   * nothing -- so the verb is checked against what the slate actually offers.
   */
  defaultFor(verb) {
    const id = verb === "cast" ? this.defaults?.spell : this.defaults?.weapon;
    if (!id) return null;
    const slate = this.parent?.items?.get(id);
    if (!slate) return null;
    if (slate.type === "spell") return slate.system.prepared ? slate : null;
    if (slate.type !== "item") return null;
    if (!usableEquipment(slate)) return null;
    return slate.system.availableVerbs.includes(verb) ? slate : null;
  }

  /** Reactions switched off right now (core-rules 3). One answer for both models, above. */
  get blockedReactions() {
    return blockedReactionsOf(this);
  }

  /** A printed range as it actually reads, once Good Aim and a lost eye have had their say. */
  rangeOnLine(line, item, verb) {
    return rangeOnLine(this, line, item, verb);
  }

  /** The fate values a feature softens to a plain card, read by `drawFate`. */
  get fateSoftened() {
    return fateSoftenedOf(this);
  }

  /**
   * True while a condition halves your Move (Slowed, Burdened, Overloaded). Move is never resolved
   * by the engine -- figures are pushed around by hand -- so what this changes is the number on the
   * card face, which is exactly where a player needs to be told.
   */
  get moveHalved() {
    return this.activeConditions.some(c => CARDRPG.conditions[c.key]?.halvesMove);
  }

  /**
   * **How much a condition takes off armour and off Block.** The highest applies; they do not add.
   *
   * **Zeroed, not reduced**, so there is no question of two sources adding. Read on the **derived**
   * numbers rather than inside the resolver, so the figure
   * a player reads on the sheet and in the tray is the figure the attack will meet -- a defence
   * that is quietly worse than it looks is the worst kind of rule.
   */
  get armorZeroed() {
    return zeroedBy(this, "zeroesArmour");
  }

  get blockZeroed() {
    return zeroedBy(this, "zeroesBlock");
  }

  /**
   * **Block as it stands now**, after Off Balance has taken its point.
   *
   * `blockNow` rather than making `block` derived, because Block is **spent**: an attack consumes
   * it and the resolver writes the remainder back, so it has to stay a stored field. The name is
   * the convention a worn item already uses for the same situation -- `armorNow` beside `armor`,
   * where the base is the printed number and the `Now` is what corrosion has left of it.
   */
  get blockNow() {
    /* [RULED 2026-12-27] Off-Balance takes your own Block; an ally's shield is the ally's. */
    const total = Math.max(0, this.block ?? 0);
    return this.blockZeroed ? Math.min(total, this.blockFromOthers) : total;
  }

  /** The part of Block that outlasts the next attack, for the tray's figure. */
  get blockLasting() {
    return Math.max(0, (this.block ?? 0) - (this.blockOnce ?? 0) - this.blockFromOthers);
  }

  /** [RULED 2026-12-27] The part of Block an ally gave, which lasts until that ally's next turn. */
  get blockFromOthers() {
    return (this.blockGiven ?? []).reduce((n, p) => n + (p.amount ?? 0), 0);
  }

  /** How much a condition takes off a Move after halving. The highest applies; they do not add. */
  get moveReduction() {
    return moveReductionOf(this);
  }

  /**
   * **How much an injury takes off a Move, which is a different subtraction with a different
   * floor** -- and folding the two together was a real bug, caught by measuring it.
   *
   * ideas.md wrote *Bad leg: all Move values -1 (**minimum 1**)*, and that parenthesis is the
   * whole of this comment. Dropped, a bad leg measured at **-25.4 win rate** against the published
   * encounters and **-38.5 against archers** -- 40.0% down to 1.5%, seven times the most
   * expensive card in the game. The cause is not that -1 is harsh: it is that the starter deck's
   * commonest Move value **is** 1, so a flat -1 with a floor of zero does not slow the hero down,
   * it deletes half their movement, and the archer fight is entirely about closing.
   *
   * So the two subtractions keep their own floors, and the sentence each one is reads cleanly:
   * **a bad leg slows you (floor 1); a frozen leg stops you (floor 0).** The highest injury
   * applies rather than the sum, as conditions already do.
   */
  get injuryMoveReduction() {
    return injuryMoveReductionOf(this);
  }

  /**
   * **How many hands this slot really holds**, which was `CARDRPG.slots[slot].capacity` read
   * straight out of config in two places -- the sheet's slot panel and the tray's `#makeRoom`.
   *
   * Two readers of one constant is how a rule comes to be true in whichever place was edited
   * last, and *Lost hand* is the first thing in the game that makes the constant wrong. So it is
   * a derived number now and both callers ask for it.
   *
   * `null` stays `null`: the pack has no capacity and an injury does not give it one.
   */
  slotCapacity(slot) {
    return slotCapacityOf(this, slot);
  }

  /**
   * A printed Move value as it actually plays (core-rules 7, 8).
   *
   * In order, and the order is the rule: the **injury** first, which can never take you below 1
   * square; then **halved** if a condition halves it; then the **condition's** own reduction,
   * which can take you to 0. A leg that healed wrong is not the same sentence as a leg frozen to
   * the ground, and before they were the same subtraction.
   */
  movePlayed(printed, options = {}) {
    return moveAsPlayed(this, printed, options).played;
  }

  /** The same answer with its reasons, for a face that has to explain itself. */
  moveAsPlayed(printed, options = {}) {
    return moveAsPlayed(this, printed, options);
  }

  /* -------------------------------------------- */

  #deck(which) {
    const id = this.decks?.[which];
    return id ? game.cards?.get(id) : null;
  }

  /**
   * Count cards of a subtype across draw, hand, discard and spent.
   *
   * **Through `available`, so a card on loan is counted once.**  **[FIXED 2026-11-24]**
   *
   * A dealt card is a COPY: Foundry marks the home card `drawn` and creates a second document in
   * the destination, and `cards` reports both -- which `available` exists to say and says in as
   * many words, *anything that draws has to filter it out or it will try to deal the same card
   * twice*. This loop asked for `cards` and so counted the pair.
   *
   * What that cost is two wrong numbers, in opposite directions of harm. **Taint** was counted
   * twice from the moment one was drawn until the end of the fight swept the copy home -- so
   * **Afflicted could bite at two real Taint** instead of three, taking 3 Health off a character
   * who had not earned it. And the **deck size** on the Deck tab read the hand twice, so a legal
   * 18-card deck reported 23 against a limit of 20 while a hand was out.
   *
   * The same shape as the bug `available` was written for, in the one counter that did not use it.
   */
  #countCards(type) {
    const out = { total: 0, body: 0, mind: 0 };
    /* Not enumerable, so the sheet's numbers and anything that copies them stay plain counts. */
    Object.defineProperty(out, "cards", { value: [], enumerable: false });
    /*
     * **The skill stacks too.**  **[FIXED 2026-12-13]** Mind Taint lives in the skill deck
     * (core-rules 8) and this loop walked the action side only, so a mind Taint counted for
     * nothing: three of them from the Queen of the Dark left a character a full Health bar and a
     * sheet that read *mind 0*. No other type lives there, so the deck size is unchanged.
     */
    for (const which of ["action", "actionHand", "actionDiscard", "actionSpent",
      "skill", "skillHand", "skillDiscard"]) {
      for (const card of available(this.#deck(which))) {
        if (card.type !== type) continue;
        out.total++;
        out.cards.push(card);
        if (card.system?.flavour) out[card.system.flavour]++;
      }
    }
    return out;
  }
}

/* -------------------------------------------- */
/*  NPC                                         */
/* -------------------------------------------- */

export class NpcData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      health: poolField(5),
      focus: poolField(7),
      skillHandSize: new fields.SchemaField({
        max: new fields.NumberField({required:true,integer:true,min:1,initial:3})
      }),
      approachBenefit: new fields.StringField({initial:"",blank:true,choices:["","advantage","steadfast","decisive"]}),
      approachProfile: new fields.StringField({initial:"auto"}),
      rest: new fields.SchemaField({
        tokens: new fields.NumberField({integer:true,min:0,initial:0}),
        max: new fields.NumberField({integer:true,min:0,initial:0})
      }),
      block: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      blockOnce: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /* [RULED 2026-12-27] The parts of `block` somebody else gave, each until the start of its
       * giver's next turn (resolve.mjs, `addBlock`). */
      blockGiven: new fields.ArrayField(new fields.SchemaField({
        from: new fields.StringField({ required: true, blank: true, initial: "" }),
        amount: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      })),
      /*
       * Standing behind something (core-rules 11): ranged attacks against this figure have
       * disadvantage. Declared by the GM rather than traced across the canvas -- see advantageFor
       * in resolve.mjs for why automatic cover from figures is deliberately not computed.
       */
      cover: new fields.BooleanField({ initial: false }),

      /**
       * The creature type. An NPC's action deck, fate deck and intent card all belong to the TYPE,
       * not the actor (core-rules 3, 6, 9): five goblins reference one of each. Unlinked tokens of
       * one prototype get their own health while sharing these ids, which is exactly what we want.
       */
      family: new fields.StringField({ initial: "", blank: true }),
      binding: new fields.NumberField({ integer: true, min: 0, max: 3, initial: 0 }),
      vesselRequirement: new fields.StringField({ initial: "", blank: true }),
      kind: new fields.StringField({ required: true, blank: true, initial: "" }),

      decks: new fields.SchemaField({
        action: new fields.DocumentIdField(),
        actionDiscard: new fields.DocumentIdField(),
        fate: new fields.DocumentIdField(),
        fateDiscard: new fields.DocumentIdField(),
        intent: new fields.DocumentIdField()
      }),
      challengeLinks: new fields.ArrayField(new fields.StringField()),


      // Flat, for a creature with no body slate. Overridden by gear when it has some.
      armorBase: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /*
       * **How far it moves when a card says "your speed".** An intent card prints a shape and the
       * creature supplies the numbers (core-rules 9), exactly as a card half takes its Strike off
       * the item -- so `Close In` is three squares for a goblin and eight for a rush spider, from
       * one card. Zero is a real value: the Queen does not move.
       */
      speed: new fields.NumberField({ required: true, integer: true, min: 0, initial: 3 }),
      /*
       * **What a mount adds to its rider's Move half** (ruled 2026-12-13). Its `speed` is its own
       * pace, loose; under a rider it adds this to the number the card printed (`moveAsPlayed`).
       * Zero for everything that is not a mount.
       */
      carries: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /*
       * **What it can do, which is what its deck is built from.** A card lists the capabilities it
       * needs and a creature draws the subset it qualifies for (monsters.mjs), so a Goblin Archer
       * earns *Loose* by being able to shoot and a spearman does not.
       */
      capabilities: new fields.ArrayField(oneOf(CARDRPG.capabilities)),
      /*
       * The condition this creature's attacks carry, if any: one card in the pool is *Strike, and
       * it carries whatever you carry*, which is how a goblin's dirty trick, a slitherer's venom, a
       * Keres' disease and a Strigoi's bite are one card.
       */
      signature: new fields.SchemaField({
        condition: pick(CARDRPG.conditions),
        intensity: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
        duration: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null })
      }),
      tactics: new fields.ArrayField(oneOf(CARDRPG.tactics)),
      targetPriority: oneOf(CARDRPG.targetPriorities, { initial: "nearest" }),

      // revealed is mechanical, not cosmetic: the rules give four ways for players to learn one.
      motivations: new fields.ArrayField(new fields.SchemaField({
        text: new fields.StringField({ required: true }),
        revealed: new fields.BooleanField({ initial: false })
      })),
      revealedTactics: new fields.ArrayField(new fields.StringField()),

      elite: new fields.BooleanField({ initial: false }),
      /* [RULED 2026-12-30] A boss reacts once more a round (core-rules 9) and is otherwise the
       * creature it is: the roster marks the legends, and the GM can tick any other. */
      boss: new fields.BooleanField({ initial: false }),
      /*
       * **[RULED 2027-01-02] What this kind was tuned from, and by which tunings, in order.** The
       * recipe rather than the result, so the Tune dialog opens on what it was made of and a
       * correction to the base reaches it when it is rebuilt (tune.mjs, tuning.mjs). Blank on a
       * creature nobody tuned; a variant carries its base and its own name.
       */
      tuned: new fields.SchemaField({
        base: new fields.StringField({ required: true, blank: true, initial: "" }),
        tunings: new fields.ArrayField(new fields.StringField())
      }),
      conditions: conditionField(),
      notes: new fields.HTMLField()
    };
  }

  prepareDerivedData() {
    const gear = this.parent.items.filter(i => i.type === "item" && i.system.equipped);
    /* Exposed zeroes a monster's armour the same way: the condition is not the player's alone. */
    const worn = gear.filter(i => CARDRPG.slots[i.system.equippedSlot]?.worn);
    this.armor = this.armorZeroed ? 0 : Math.max(0, this.armorBase + draughtSum(this.parent, "armor") + worn
      .reduce((n, i) => n + (i.system.armorNow ?? i.system.armor ?? 0), 0));
    /* [RULED 2026-12-29] Worn armour's Block against the first attack, a creature's as a hero's. */
    this.wornBlock = worn.reduce((n, i) => n + (i.system.armorBlock ?? 0), 0);

    /*
     * --- what a monster's features and gear grant
     *
     * **This line did not exist, and its absence was silent.** `CharacterData` sums the `grants` of
     * every feature and every equipped item -- Health, hand size, carry, deck max, spell slots --
     * and this model summed none of them: `health.max` was `health.base` and nothing else. So a
     * feature called *Thick Hide* granting 4 Health read correctly on the sheet, passed every
     * check, and changed no number. The field existed and the reader did not, which is the shape
     * this project keeps digging out.
     *
     * **Health is the only one summed here, and that is not laziness.** An NPC holds no hand and
     * never exhausts (core-rules 9), has no encumbrance, and has neither a deck maximum nor a spell
     * slot in its schema -- so the other four keys have nothing to raise. A grant that names one is
     * content pointed at a field this model does not have, which is why the validator refuses it
     * rather than this function quietly adding it to nothing.
     *
     * The same shape as the character's, deliberately: a feature is simply true, an item has to be
     * EQUIPPED, so a looted amulet stops working when it is taken off the thing you looted it from.
     */
    this.focus.max = this.focus.base;
    this.focus.value = Math.min(this.focus.value,this.focus.max);
    const granted = sumGrants(this.parent.items, NPC_GRANTS);

    /*
     * **Elite or boss, and every point of it derived.**  **[BUILT 2026-11-24]**
     *
     * Derived and not stored, which is the whole of *unticking it reverses it*: there is nothing
     * to undo, because nothing was written. A version that raised `health.base` on the tick would
     * have to remember what the base had been, and the day somebody edited the base in between it
     * would remember wrong.
     *
     * **The order matters.** The share is taken AFTER a feature's grants, so *Thick Hide*'s 4
     * Health is elite-boosted too: a boss version of a creature is a boss version of everything
     * that creature is. `ceil`, so a 1.5x on an odd number rounds in the monster's favour -- an
     * elite is never worse off for the arithmetic.
     *
     * `health.value` clamps DOWN when the tick is removed, and that is right rather than a loss:
     * a boss cut to 30 of 45 that stops being a boss is a creature on 30 of 30, which is the same
     * creature with the same wounds. Nothing hands health back.
     */
    const d = CARDRPG.defaults;
    this.health.max = Math.max(1, this.health.base + granted.health);
    if (this.elite) this.health.max = Math.ceil(this.health.max * d.eliteHealth);
    this.health.value = Math.min(this.health.value, this.health.max);
    if (this.elite && !this.armorZeroed) this.armor += d.eliteArmor;
    this.saveBonus = this.elite ? d.eliteSave : 0;
  }

  get activeConditions() {
    return [...downedConditions(this), ...this.conditions.map(c => ({ ...c }))];
  }

  get blockedIcons() {
    const blocked = new Set();
    for (const c of this.conditions) {
      /* As the character's. No monster derives `exemptFrom` today and the optional chain costs
       * nothing, so the two getters stay the same shape rather than one growing the rule later. */
      if (this.exemptFrom?.has(c.key)) continue;
      for (const icon of CARDRPG.conditions[c.key]?.blocks ?? []) blocked.add(icon);
    }
    return blocked;
  }

  /** As the character's. An NPC has no encumbrance, so `conditions` is the whole list. */
  get noReactions() {
    return this.conditions.some(c => CARDRPG.conditions[c.key]?.blocksReactions)
      || draughtsOn(this.parent).some(d => d.noReactions);
  }

  get blockedReactions() {
    return blockedReactionsOf(this);
  }

  /** A monster can lose a hand too, and the tray equips gear through this. */
  slotCapacity(slot) {
    return slotCapacityOf(this, slot);
  }

  /** Exposed and Off-Balance switch a monster's defences off as they do a character's. */
  get armorZeroed() {
    return zeroedBy(this, "zeroesArmour");
  }

  get blockZeroed() {
    return zeroedBy(this, "zeroesBlock");
  }

  /** And a monster's Block is spent the same way, so it is a stored field here too. */
  get blockNow() {
    const total = Math.max(0, this.block ?? 0);
    return this.blockZeroed ? Math.min(total, this.blockFromOthers) : total;
  }

  get blockLasting() {
    return Math.max(0, (this.block ?? 0) - (this.blockOnce ?? 0) - this.blockFromOthers);
  }

  /** [RULED 2026-12-27] The part of Block an ally gave, which lasts until that ally's next turn. */
  get blockFromOthers() {
    return (this.blockGiven ?? []).reduce((n, p) => n + (p.amount ?? 0), 0);
  }

  /** And a monster with a bow reads its range the same way. */
  rangeOnLine(line, item, verb) {
    return rangeOnLine(this, line, item, verb);
  }

  /** A monster could be given the feature too, so it answers the same question. */
  get fateSoftened() {
    return fateSoftenedOf(this);
  }

  /*
   * --- what the HUD asks of whoever it is drawing  [BUILT 2026-11-14]
   *
   * The tray is the one surface a GM runs a monster from, and until today it refused to open on
   * one at all -- so a goblin could be given an intent card and there was nowhere to play it. The
   * four readers below are everything the tray asks of an actor that the character model answers
   * and this one did not. None of them is new rule: each is the monster's half of a sentence
   * core-rules already states for both.
   */

  /** A Frozen monster moves as little as a Frozen hero (core-rules 7). */
  movePlayed(printed, options = {}) {
    return moveAsPlayed(this, printed, options).played;
  }

  moveAsPlayed(printed, options = {}) {
    return moveAsPlayed(this, printed, options);
  }

  /** A monster loses its secondary to Dazed too. */
  get noSecondary() {
    return this.activeConditions.some(c => CARDRPG.conditions[c.key]?.blocksSecondary && costsSecondary(c));
  }

  /** And its whole turn to Halted. */
  get noTurn() {
    return this.activeConditions.some(c => CARDRPG.conditions[c.key]?.blocksTurn);
  }

  /**
   * **The piles, counted.** An NPC has four of the six a character has: no hand (core-rules 9
   * says it holds none) and no Spent pile, because nothing of a monster's goes out for the fight.
   * The keys a character has but a monster cannot are reported as 0 rather than left out, so the
   * one template can read `deckCounts.hand` without asking which kind of actor it is drawing.
   */
  get deckCounts() {
    const deck = which => {
      const id = this.decks?.[which];
      return id ? game.cards?.get(id) : null;
    };
    return {
      draw: available(deck("action")).length,
      hand: 0,
      discard: deck("actionDiscard")?.cards.size ?? 0,
      spent: 0,
      fate: available(deck("fate")).length,
      fateDiscard: deck("fateDiscard")?.cards.size ?? 0
    };
  }
}
