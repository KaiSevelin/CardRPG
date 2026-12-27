/**
 * **When this happens, do that: the triggers a slate carries.**  [BUILT 2026-12-02]
 *
 * **This was `lending.mjs`, and the name was one of the four things the file does.** It was written
 * for a single moment -- a slate coming into play and going out of it -- and the shape turned out
 * to be general: four fields on the item schema were each saying *at this moment, do this, to
 * these people* in a dialect of its own, with `shot` and `rider` saying it twice over for an arrow
 * and a sword. Lending is what one of the two payloads *is*, not what the file is about, so the
 * name moved up to the subject. The rename waited until the last dialect had folded in, because
 * renaming a file in the same breath as changing what it does is churn wrapped round a mechanism.
 *
 * **What a trigger is made of is not new.** `give` is the old `lends` entry unchanged, and `step`
 * is `stepField` -- the vocabulary every card in the game is written in, which already knows about
 * conditions, saves, areas, durations and who a thing is aimed at. The only new part is `at`.
 *
 * **List order is firing order**, so what a GM can see and drag is what happens.
 *
 * **What is in here, in the order the file runs it.** The two refusals a slate can make, because
 * they guard the same two moments; the runner, `runMoment` and `runTriggers`; the lending half,
 * which is the `give` payload and the only one of the two with a half that has to be undone; and
 * the hooks that fire `equip` and `unequip`. Charges are **not** here: they are counted in
 * `charges.mjs`, which imports nothing, because the two boundaries that give them back are reached
 * from places that must not reach this file.
 *
 * -------------------------------------------------------------------------------------------------
 *
 * **What a slate lends you while it counts, and takes back when it stops.**
 *
 * A ring of strength that makes you Strong while it is on your finger; a sword that calls a crown
 * and puts it on your head. Both of those are **documents**, not numbers -- and that is the whole
 * reason this is a module rather than a field. `grants` is arithmetic: five numbers summed over a
 * pile of slates, derived fresh on every read, with nothing to create and nothing to clean up.
 * A feature is not a number. It is an Item embedded in the Actor, created once, and the hard half
 * of lending one is **giving it back**.
 *
 * **The levelling graph has had the creating half for a year and says out loud that it has no
 * other half.** `#onDropNode`'s own comment: *a card or a slate the node handed over is a
 * document, created once, so removing the node leaves it behind. That is stated rather than
 * guessed at.* This module is that missing half, built for items first because an item comes off.
 *
 * **Three rules, and each one was a decision rather than an implementation detail.**
 *
 * 1. **`slateCounts` is shared with the grant sum.** Features are always in play, equipped items
 *    count outside the Back slot, and spells do their work when cast.
 * 2. **Already there is left alone.** A ring of strength lends nothing to somebody who is already
 *    Strong, and -- this is the part that matters -- it therefore **takes nothing away** when it
 *    comes off, because it never wrote the provenance. The alternative is a ring that quietly
 *    deletes a feature you levelled into.
 * 3. **What it lent, it reclaims; nothing else.** `lentBy` holds the lending slate's id, so taking
 *    the ring off removes the feature the ring made and not a second copy somebody earned. The same
 *    shape `liftInjury` uses to pull back the Wound cards an injury dealt, which is the only other
 *    reversible grant in the game.
 *
 * **It is the initiating client that writes, not the GM's.** Every mutating hook in `combat.mjs`
 * guards with `game.user.isGM`, because a round is the GM's to advance. An item is its owner's to
 * put on, and a player equipping a ring with no GM logged in should still become Strong -- so the
 * guard here is `userId === game.user.id`, which fires on exactly one client whoever that is.
 * Without a guard of some kind, three browsers would each create the feature.
 */

import { CARDRPG } from "./config.mjs";
import { layStepGround } from "./ground.mjs";
import { hasCharge, spendCharge } from "./charges.mjs";
import { slateCounts } from "./grants.mjs";
import { equipmentOptions, equipmentSlots, usableEquipment } from "./equipment.mjs";
import {
  contentDocument, contentEntry, contentEntryById, contentEntryForDocument
} from "./catalogue.mjs";
import { allStacks, deckOf } from "./decks/stacks.mjs";
import { handFree, resolveHandFreeStep } from "./steps.mjs";
import { liftCondition, resolveCondition, resolveGearEffect, facingOf
} from "./resolve.mjs";

/* -------------------------------------------- */

/** Where each lend belongs and whether a second copy would repeat its effect. */
const KINDS = {
  feature: { into: "items", dedupe: true },
  item: { into: "items", dedupe: true },
  spell: { into: "items", dedupe: true },
  card: { into: "action" },
  skill: { into: "skill" },
  condition: { into: "conditions", dedupe: true }
};

function loanEntry(entry) {
  const { name, catalogueId } = entry ?? {};
  const kind = entry?.kind || "feature";
  if (!name || !Object.hasOwn(KINDS, kind)) return null;
  if (kind === "condition") {
    return Object.hasOwn(CARDRPG.conditions, name) ? { kind, definition: { name } } : null;
  }
  const resolved = catalogueId ? contentEntryById(catalogueId) : contentEntry(kind, name);
  if (resolved?.kind !== kind || resolved.definition.name !== name
    || resolved.source === "npcGear" || resolved.source === "naturalWeapon") return null;
  return resolved;
}

/** The authored definition a lend refers to, or null if its kind or identity does not match. */
export function lendableDef(entry) {
  return loanEntry(entry)?.definition ?? null;
}

export const LEND_KINDS = Object.keys(KINDS);

/**
 * **Everything this slate has lent, wherever it ended up.**
 *
 * Two searches because there are two kinds of home, and the second is the awkward one: a slate is
 * a child of the Actor and there is one place to look, while a card is a child of a stack the actor
 * points at and there are ten of those -- deck, hand, discard, spent, the skill three, fate, and
 * the quarantine.
 *
 * **And a dealt card is a COPY.** `Cards#pass` marks the home card `drawn` and creates a second
 * document in the destination with the **same id**, so a lent card in a hand is two documents and
 * a sweep finds both. They are collapsed by id here and handed to `removeCard`, which is the
 * function that already knows a copy has to go home before it can die -- *two operations for what
 * looks like one, and the comment is the reason it is not one.*
 */
export function lentFrom(actor, slate) {
  const mine = (actor?.items ?? []).filter(i => i.system?.lentBy && i.system.lentBy === slate?.id);
  /* A condition carries its lender in `creatorId`, which is the field the Graven line already used
   * for exactly this question -- *which slate is the reason this is on me*. */
  const conditions = (actor?.system?.conditions ?? [])
    .filter(c => c.creatorId && c.creatorId === slate?.id).map(c => c.key);
  const ids = new Set();
  for (const stack of allStacks(actor)) {
    for (const card of stack?.cards ?? []) {
      if (card.system?.lentBy && card.system.lentBy === slate?.id) ids.add(card.id);
    }
  }
  return { slates: mine, cardIds: [...ids], conditions };
}

function alreadyHas(actor, { kind, definition, id }, qualified) {
  if (kind === "condition") {
    // Taking off a lender must never lift a condition the actor already had.
    return (actor.system?.conditions ?? []).some(c => c.key === definition.name);
  }
  return (actor.items ?? []).some(item => {
    if (item.type !== kind || item.name !== definition.name) return false;
    const known = qualified ? contentEntryForDocument(kind, item) : null;
    return !known || known.id === id;
  });
}

/**
 * **Put the crown on**, which is the one lend that has to argue with a slot.
 *
 * `onFull` is the entry's own, because the answer is not general: a sword that calls a crown should
 * displace a hat, and a ring that lends a second ring should not quietly take off the one you chose.
 * So the content says which, and `refuse` is the default -- the lent item still arrives, it simply
 * arrives in the pack, where the player can decide.
 *
 * A capacity of `null` is the pack's, which has none, so there is nothing to be full of.
 */
async function wear(actor, doc, onFull) {
  const slot = doc.system.slot;
  const slots = equipmentSlots(actor);
  if (slots.get(doc.id) === slot) return true;
  const placement = equipmentOptions(actor, doc, slot, { slots, gm: game.user.isGM });
  const replaceId = placement.replacements?.[0];
  if (placement.error || (replaceId && onFull !== "displace")) {
    ui.notifications?.info(game.i18n.format("CARDRPG.Lend.SlotFull",
      { name: doc.name, slot: game.i18n.localize(CARDRPG.slots[slot]?.label ?? slot) }));
    return false;
  }
  // Scripted lends choose the first legal replacement in sheet order and carry no Ready cost.
  if (replaceId) slots.set(replaceId, null);
  slots.set(doc.id, slot);
  return commitEquipment(actor, slots);
}

/**
 * **Hand over one thing a trigger names**, if it is not already there.
 *
 * One entry rather than a list, because a trigger carries one: the list is the trigger list now,
 * and *two things on equip* is two triggers, which is also what makes them individually hideable
 * and individually chargeable.
 *
 * @returns {Promise<object|null>} what it made, or null if it made nothing.
 */
/** The approach cards a character holds, by name, once each: what a copy can be made of. */
export function heldApproachNames(actor) {
  const names = allStacks(actor).flatMap(stack => stack.cards.contents)
    .filter(card => card.type === "skill" && !card.system?.lentBy)
    .map(card => card.name);
  return [...new Set(names)].sort();
}

/**
 * The questions a trigger may have to ask, kept on one object so a probe can answer them without a
 * dialog. `approach` picks one name from the list, or `null` when the player backs out.
 */
export const choosers = {
  async approach(actor, slate, names) {
    if (!names.length) return null;
    const esc = foundry.utils.escapeHTML;
    const options = names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("");
    const item = slate.name;
    return foundry.applications.api.DialogV2.prompt({
      window: { title: game.i18n.format("CARDRPG.Lend.ChooseApproachTitle", { item }) },
      content: `<p>${esc(game.i18n.format("CARDRPG.Lend.ChooseApproach", { item }))}</p>`
        + `<select name="card">${options}</select>`,
      ok: { callback: (event, button) => button.form.elements.card.value },
      rejectClose: false
    });
  }
};

export async function lendOne(actor, slate, entry) {
  if (!actor?.createEmbeddedDocuments || !entry?.name) return null;
  const resolved = loanEntry(entry);
  if (!resolved) {
    ui.notifications?.warn(game.i18n.format("CARDRPG.Lend.NoSlate",
      { name: entry.name, from: slate.name }));
    return null;
  }
  const { into, dedupe } = KINDS[resolved.kind];
  if (dedupe && alreadyHas(actor, resolved, !!entry.catalogueId)) return null;

  if (into === "conditions") {
    await resolveCondition(actor, {
      step: { condition: entry.name }, target: actor, creatorId: slate.id
    });
    return { condition: entry.name };
  }

  const parent = into === "items" ? actor : deckOf(actor, into);
  if (!parent) {
    ui.notifications?.warn(game.i18n.format("CARDRPG.Lend.NoDeck",
      { name: entry.name, from: slate.name }));
    return null;
  }
  const data = contentDocument(resolved, { lentBy: slate.id }, { identify: true });
  const [doc] = await parent.createEmbeddedDocuments(into === "items" ? "Item" : "Card", [data]);
  if (entry.equip && doc?.type === "item") await wear(actor, doc, entry.onFull);
  return doc ?? null;
}

/**
 * Take back everything this slate lent.
 *
 * Deleted rather than unequipped, which is the ruling: *a granted card is deleted when it comes
 * off.* A lent feature left behind unequipped would be a feature you still have, and a lent item
 * left in the pack is an item you can put back on without the thing that called it.
 */
export async function reclaim(actor, slate) {
  const { slates, cardIds, conditions } = lentFrom(actor, slate);
  if (slates.length) {
    await actor.deleteEmbeddedDocuments("Item", slates.map(i => i.id));
  }
  /*
   * **Both documents, because a sweep can see both.**  [MEASURED 2026-12-02]
   *
   * A lent card that has been drawn is two documents sharing one id: the home card in the deck and
   * the dealt copy. `removeCard` exists for exactly this and is **the wrong tool here**, because
   * its contract read from the inside is *I am the dealt copy; if another stack has my id that
   * stack is home, so send me there and die there.* Its callers hold one reference and do not know
   * which they have. A sweep holds all of them.
   *
   * Handing it the home card instead makes it read the **hand** as home: it passes the deck's card
   * into a hand that already holds that id, deletes one of the two, and leaves the other -- so the
   * card survives and the deck stays a card bigger. That is what a live probe found, by drawing
   * the lent card before putting the staff down, and the leftover was only cleared later when
   * deleting the staff ran the whole reclaim a second time.
   *
   * **And `drawn` cannot tell them apart**: measured, both documents read `drawn: true`, so there
   * is no flag to pick the copy by. Which settles it -- deleting every document with the id is
   * both simpler and more correct than identifying one of them, and it is what *take it out of the
   * game entirely* means when you are holding the whole board.
   */
  for (const id of cardIds) {
    for (const stack of allStacks(actor)) {
      const card = stack?.cards?.get(id);
      if (card) await card.delete();
    }
  }
  /*
   * Through `liftCondition`, which takes the temporary fate card out with it.
   *
   * **Only what has no clock of its own.**  **[2026-12-11]** Lift reaches any condition since the
   * rules review (B13), and this loop relied on it refusing the timed ones: a Smoke Bomb's
   * Invisible (1) names the bomb as its creator, the bomb is spent the moment it is thrown, and
   * the smoke went with the clay. A timed condition an item caused runs out on its clock; what an
   * item *lends* -- a curse, a blessing -- is what putting the item down takes back.
   */
  for (const key of conditions.filter(k => CARDRPG.liftable(k))) {
    await liftCondition(actor, { target: actor, key });
  }
  return slates.length + cardIds.length + conditions.length;
}

/* -------------------------------------------- */

/* -------------------------------------------- */
/*  The runner                                  */
/* -------------------------------------------- */

/**
 * **Every slate in play, for a moment that is about the figure rather than one item.**
 *
 * `hit` and `use` are about a particular thing in a particular hand, and the caller has it. The
 * start of a turn, the end of a fight and going down are about **you**, and what answers them is
 * whatever you happen to be carrying -- so this is the other shape of the same call.
 *
 * **Gated on `slateCounts` and that is the point**: a ring in your pack does not get a turn. The
 * same function the grant sum and the lend both ask, so *is this slate in play* has one answer.
 */
export async function runMoment(actor, at, context = {}) {
  let fired = 0;
  for (const slate of actor?.items ?? []) {
    if (!slate.system?.triggers?.length) continue;
    if (!slateCounts(slate)) continue;
    fired += await runTriggers(actor, slate, at, context);
  }
  return fired;
}

/**
 * **Run every trigger a slate carries for one moment.**
 *
 * The one dispatcher, where `lend`, the rider block in `resolveAttack` and the tray's effect switch
 * were three. A trigger carries one of two payloads and they are dispatched by which one is filled:
 *
 *  - **`give`** hands over a document or a condition, which is `lend`'s own work and goes through
 *    it unchanged -- including its three rules, so a given feature still cannot duplicate one you
 *    levelled into and still carries the provenance that lets `reclaim` take it back.
 *  - **`step`** does something to somebody, through the two doors a card's step already uses:
 *    `resolveCondition` when it names a condition, `resolveGearEffect` when it names an effect.
 *
 * **`targets` comes from the moment, not from the trigger**, which is the part worth saying. A
 * trigger at `hit` means *the people this hit landed on* and the caller is the only thing that
 * knows who they were; a trigger at `equip` means *you*. So the runner is handed them, and a step's
 * own `targets` is left to the card vocabulary it belongs to.
 *
 * **In list order**, awaited one at a time. Two triggers writing the same actor in parallel is a
 * lost update, and the order a GM dragged them into is the order they asked for.
 *
 * **`slate` may be a copy rather than a document**, and one caller hands over exactly that: a
 * piece of ammunition is spent *before* anything it does (core-rules 4: gone whether the shot
 * lands or misses), so `resolveAttack` runs the arrow's rows off the same copy it gives the chat
 * card. Everything read here is data; the only thing that writes is `spendCharge`, and it answers
 * false to anything with no `update` -- which is the honest result for a thing that is gone.
 */
export async function runTriggers(actor, slate, at, { targets = [] } = {}) {
  if (!actor || !slate) return 0;
  let fired = 0;
  for (const [index, trigger] of (slate.system?.triggers ?? []).entries()) {
    if (trigger?.at !== at) continue;
    /*
     * **A sleeping row is inert**, which is what asleep means. The GM's reveal is what makes a
     * power live; before that it is a note only they can see. Asked before the charge gate,
     * because a row that cannot fire cannot spend.
     */
    if (trigger.hidden) continue;
    /*
     * **A spent row is not a row.** The gate is here rather than inside each payload because what
     * a charge buys is *one firing of whatever this row carries*, and the two payloads are not
     * two different prices.
     */
    if (!hasCharge(trigger)) continue;

    /* [RULED 2026-12-26] A lend that names no card asks which approach card to copy (the
     * Mnemonic Stone): one you hold, chosen as it goes on, and taken back as it comes off. */
    if (trigger.give?.kind === "skill" && !trigger.give.name) {
      const name = await choosers.approach(actor, slate, heldApproachNames(actor));
      if (name && await lendOne(actor, slate, { ...trigger.give, name })) {
        await spendCharge(slate, index);
        fired++;
      }
      continue;
    }
    if (trigger.give?.name) {
      /* **Only a lend that happened costs a charge.** `lendOne` answers `null` when it refused --
       * a second Strong on somebody already Strong -- and charging for a refusal would empty a
       * ring by putting it on and taking it off. */
      if (await lendOne(actor, slate, trigger.give)) {
        await spendCharge(slate, index);
        fired++;
      }
      continue;
    }

    const step = trigger.step;
    /*
     * **A row may put something on the MAP instead of on a figure.**  **[BUILT 2026-12-03]**
     *
     * The step schema has carried `ground` since cards learned to make it, and the only reader was
     * the tray -- so an item that said it changed the square was an item whose printed rule nothing
     * performed. The **Caltrops** have said *the area is difficult ground for the fight* since they
     * were written, at twelve gold, and scattering them did nothing whatever.
     *
     * **A placement is not an effect on anybody**, which is why this returns rather than falling
     * through: the step's `condition` goes onto the square, and a jar of gas must not poison the
     * hand that set it down. The tray reaches the same conclusion by a different road -- *Set* is a
     * Ready whose verb absorbs the step -- and `layStepGround` is the one place either road does
     * the arithmetic.
     *
     * Before the payload gate below, because a ground-only step has neither a condition to apply
     * nor a verb to perform, and that gate would have dropped it.
     */
    if (step?.ground?.shape && !step.ground.onCancel) {
      /* **The facing is how a line is aimed.**  **[BUILT 2026-12-04]** A tripline runs the way
       * the figure is pointing, which is the thing a player already turns -- so `facingOf` reads
       * the token's rotation and the geometry lays three squares along it. Every other footprint
       * ignores it. */
      const { region, named } = await layStepGround(actor, step,
        { by: actor.name, facing: facingOf(actor) });
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p><strong>${actor.name}</strong> sets `
          + `<strong>${slate.name}</strong>: ${named}`
          + `${region ? "" : " &mdash; <em>place it on the map</em>"}.</p>`
          + `${step.text ? `<p>${step.text}</p>` : ""}</div>`
      });
      await spendCharge(slate, index);
      fired++;
      continue;
    }
    if (!step?.condition && !step?.verb) continue;
    /*
     * Nobody named is the bearer: `at: "equip"` and `at: "turnStart"` are about you, and a step
     * with nobody to aim at would otherwise be a trigger that silently did nothing.
     *
     * **And `targets: "self"` says so out loud**, which is the one value of that field a row can
     * mean on its own.  **[BUILT 2026-12-03]** The rule above -- *targets come from the moment,
     * not from the trigger* -- is about the eight values that need a targeting system this runner
     * has not got: `oneEnemy` is a question somebody has to answer. `self` is not a question. A
     * **Smoke Bomb** says *you* become Invisible, and `resolveUse` hands over whatever the player
     * had selected, so without this the smoke went to the enemy.
     *
     * Exactly one value, tested with `===` rather than dispatched on, so the next person reading
     * it can see that `enemiesInRange` on a row is still the card vocabulary's and still ignored.
     */
    const landOn = step.targets === "self" ? [actor] : (targets.length ? targets : [actor]);
    /* [BUILT 2026-12-27] Through the one hand-free door (steps.mjs), on the figures the moment
     * chose: a row's condition, its Tainting and its heal are the tray's own. A row's heal stays
     * flat, as a potion's is (*The Hungry Blade*, ruled 2026-12-26). */
    if (handFree(step)) {
      await resolveHandFreeStep(actor, step,
        { targets: landOn, source: slate, chosen: true, creatorId: slate.id, flat: true });
    } else {
      for (const target of landOn) await resolveGearEffect(actor, { step, target, source: slate.name });
    }
    /* One charge for the row, not one per target: a wand that darts everybody it hit spent one
     * charge doing it, which is what `max` on the row means. */
    await spendCharge(slate, index);
    fired++;
  }
  return fired;
}

/**
 * **What a slate will not let you do.**  **[BUILT 2026-12-02]**
 *
 * The other half of an item's lifecycle, and it belongs beside lending because it is the same
 * document, the same two operations and the same argument about where a guard goes: `noUnequip`
 * and `noDiscard` are refused **at the document**, because `system.equipped` is written from four
 * places in two files and a macro can delete from a fifth.
 *
 * Returning `false` from a `pre*` hook is Foundry's own cancel, so the operation never happens --
 * which is the difference between a rule and a sheet that hides a button.
 *
 * **The GM is exempt.** A curse that the GM cannot take off is a curse nobody can end, and
 * equipment.md 11.4 gives every cursed item a *Lifted by* line -- a cure, an Unbinding, a dead
 * jeweller. Those are the GM's to adjudicate, so the GM has to be able to act on them.
 */
function refuse(item, what, message) {
  if (game.user.isGM) return true;
  if (!item?.actor || !item.system?.[what]) return true;
  ui.notifications?.warn(game.i18n.format(message, { name: item.system.tableName ?? item.name }));
  return false;
}

function canLeaveEquipment(item, from, to) {
  const removed = from != null && to == null;
  const stowed = usableEquipment(item, from) && !usableEquipment(item, to);
  return !(removed || stowed) || refuse(item, "noUnequip", "CARDRPG.Bound.NoUnequip");
}

async function equipmentTransition(actor, item, active) {
  if (!item?.system?.triggers?.length) return;
  if (active) return runTriggers(actor, item, "equip");
  // Return old lends before running an unequip trigger that may make a new one.
  await reclaim(actor, item);
  await runTriggers(actor, item, "unequip");
}

/** Commit placements together and settle their effects before a subsequent action uses them. */
export async function commitEquipment(actor, slots) {
  const before = equipmentSlots(actor);
  const updates = [];
  for (const [id, slot] of slots) {
    const item = actor.items.get(id);
    if (!before.has(id) || (slot !== null && !item?.system.allowedSlots.includes(slot))) return false;
    if (before.get(id) === slot) continue;
    if (!canLeaveEquipment(item, before.get(id), slot)) return false;
    updates.push({ _id: id, "system.equipped": slot !== null, "system.equippedTo": slot ?? "" });
  }
  if (!updates.length) return true;

  await actor.updateEmbeddedDocuments("Item", updates, { cardrpgReadyCommit: true });
  const after = equipmentSlots(actor);
  const entered = [];
  for (const { _id } of updates) {
    const item = actor.items.get(_id);
    const active = usableEquipment(item, after.get(_id) ?? null);
    const wasActive = usableEquipment(item, before.get(_id));
    if (wasActive && !active) await equipmentTransition(actor, item, false);
    if (!wasActive && active) entered.push(_id);
  }
  for (const id of entered) {
    const item = actor.items.get(id);
    if (slateCounts(item)) await equipmentTransition(actor, item, true);
  }

  return updates.every(({ _id, "system.equippedTo": slot }) =>
    after.has(_id) && after.get(_id) === (slot || null));
}

/** Placement after a normal Item update, including fields edited on the item sheet. */
function changedEquipmentSlot(item, changes) {
  if (!(changes.equipped ?? item.system.equipped)) return null;
  const base = changes.slot ?? item.system.slot;
  const chosen = changes.equippedTo ?? item.system.equippedTo;
  const fits = changes.fits ?? item.system.fits ?? [];
  return chosen === base || Array.from(fits).includes(chosen) ? chosen : base;
}

/**
 * Standalone Item edits still settle their transitions. A committed batch owns the order of its
 * effects itself. Deleting a slate also reclaims what it lent.
 */
export function registerTriggerHooks() {
  // Two tabs may share a User. The browser that ran preUpdate owns this transition.
  const origin = foundry.utils.randomID();
  /* Refusals first, and synchronous, because a `pre*` hook's return value is the answer. */
  Hooks.on("preUpdateItem", (item, changed, options = {}) => {
    const system = changed?.system;
    if (!item.actor || item.type !== "item" || !system
      || !["equipped", "equippedTo", "slot", "fits"].some(key => Object.hasOwn(system, key))) return true;
    const before = item.system.equippedSlot;
    if (!canLeaveEquipment(item, before, changedEquipmentSlot(item, system))) return false;
    if (!options.cardrpgReadyCommit) {
      const state = options.cardrpgEquipment ??= { origin, previous: {} };
      state.previous[item.id] = slateCounts(item);
    }
    return true;
  });
  Hooks.on("preDeleteItem", item => refuse(item, "noDiscard", "CARDRPG.Bound.NoDiscard"));

  /*
   * **A rest reaches this file through a hook, and that is a dependency decision.**
   * **[BUILT 2026-12-02]**
   *
   * `rest()` is under `decks/` and this file imports the resolver, so a deck module calling
   * `runMoment` directly would put back the cycle this project dug out. `decks/play.mjs`
   * announces and this listens.
   *
   * **Two words rather than one**, because an hour and a night are different offers: a row that
   * could not tell them apart is a row the GM has to write twice and then remember not to.
   *
   * **And a night fires only `longRest`**, which is the opposite of what the same two words do to
   * charges one file over, so it is worth saying why. A charge asks *has enough time passed to
   * have this back*, and a night plainly contains an hour, so `rechargeTriggers` gives back both.
   * A moment asks *what just happened*, and what happened was a night. A GM who wants a row on
   * both occasions writes two, and a GM who wants one on the night alone cannot say so at all if
   * a night fires the hour as well.
   *
   * No client guard, unlike the equip hooks below: a Foundry hook is local, so this fires once, on
   * whichever browser asked for the rest -- which is the same single-writer the `userId` guard is
   * there to produce.
   */
  Hooks.on("cardrpgRest", async ({ actor, long } = {}) => {
    if (!actor) return;
    await runMoment(actor, long ? "longRest" : "shortRest", { targets: [actor] });
  });

  Hooks.on("updateItem", async (item, changed, options = {}, userId) => {
    if (userId !== game.user.id || options.cardrpgReadyCommit) return;
    const actor = item.actor;
    if (!actor || item.type !== "item") return;
    const state = options.cardrpgEquipment;
    if (state && state.origin !== origin) return;
    const equipped = changed?.system?.equipped;
    const before = state?.previous?.[item.id] ?? (equipped === undefined ? undefined : !equipped);
    const active = slateCounts(item);
    if (before !== undefined && before !== active) await equipmentTransition(actor, item, active);
  });

  Hooks.on("deleteItem", async (item, options, userId) => {
    if (userId !== game.user.id) return;
    const actor = item.actor;
    if (!actor || !(item.system?.triggers?.length)) return;
    await reclaim(actor, item);
  });
}
