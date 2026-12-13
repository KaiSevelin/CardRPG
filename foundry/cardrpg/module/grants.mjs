/**
 * What a pile of slates grants, as arithmetic.
 *
 * **Both actor models do this sum and only one of them did it.** `CharacterData` walked its
 * features and equipped items adding up Health, hand size, carry, deck maximum and spell slots;
 * `NpcData` added none of them, so a monster's feature granting 4 Health read correctly on its
 * sheet, passed every check, and changed no number. The field existed and the reader did not.
 *
 * It lives here, in a module that touches **no Foundry global**, for the reason `checkOutcome` was
 * pulled out of a resolver: a data model cannot be imported outside Foundry, so arithmetic left
 * inside one can only ever be *read* by the validator and never *asked*. This one is asked.
 *
 * The rule it encodes is one sentence and worth keeping in one place: **what you are is simply
 * true, an item has to be equipped in a usable slot.** An injury has nothing to equip and nothing to
 * prepare, and *Lost hand* grants its -1 carry by the same law a feature grants its +4 Health.
 *
 * The other half is what makes a ring granting a spell slot something you can take off
 * (equipment.md 9.2), and what makes a looted amulet stop working when it comes off the thing you
 * looted it from.
 */

import { usableEquipment } from "./equipment.mjs";

/**
 * The slate kinds that are **simply true**: nothing to equip, nothing to prepare.
 *
 * A set rather than two comparisons, because this file has one job and the list of kinds that do
 * not need equipping is the whole of it. The same shape as the DEAD set in combat_sim.py and the
 * intruder table in decks.mjs, and for the same reason: a fourth kind should be a word here.
 */
const STANDING = new Set(["feature", "injury"]);

/*
 * **[RETIRED 2026-11-12] `adaptedNames` and `injuryBites` are gone with *Adapted*.**
 *
 * They answered one question -- *does this injury's arithmetic apply, or has it been adapted
 * around?* -- and they lived here because **five readers had to agree about it**: the grant sum,
 * the move reduction, the hand-slot capacity, the blocked reactions and the printed range. An
 * Adapted that reached four of the five would have been a feature that works on a sheet and not in
 * a fight, which is this project's signature defect.
 *
 * A prune removes the injury now, so every injury on a sheet bites and there is nothing to ask.
 * Five readers agreeing about nothing is five readers that cannot disagree.
 */

/** Does this slate's grant count right now? */
export function slateCounts(slate) {
  if (!slate) return false;
  if (STANDING.has(slate.type)) return true;
  /*
   * **A spell grants nothing standing**, and that is the whole of it now.
   *
   * This used to let a PERMANENT formula count the way a feature counts, which was the right answer
   * to the wrong question: a thing with nothing to equip and nothing to prepare is not a formula at
   * all. The nine that needed it are features, so what is left is the rule in its original form --
   * a feature is simply true, an item has to be equipped, and a spell does its work when cast.
   */
  return !!slate.system?.equipped && usableEquipment(slate,
    slate.system.equippedSlot ?? (slate.system.equippedTo || slate.system.slot || "pack"));
}

/**
 * Sum the named grants over a pile of slates.
 *
 * `keys` is the caller's, not a constant here, because the two models read different sets: a
 * character has all five, and an NPC has a field for **Health alone** -- it holds no hand and never
 * exhausts (core-rules 9), has no encumbrance, and has neither a deck maximum nor a spell slot. A
 * grant naming one of those on a monster is content pointed at a field that does not exist, which
 * the validator refuses rather than this function silently adding to nothing.
 */
/**
 * **How many cards of one intruder this figure shrugs off.**  **[BUILT 2026-12-05]**
 *
 * Morale in this game is not a number you roll: being frightened means **cards in your deck**
 * (core-rules 8), so being hard to frighten means taking fewer of them. `steels` names the kind and
 * each slate carrying it is worth one card, which is the whole arithmetic.
 *
 * It is here beside `sumGrants` for that function's reason: this is a sum over the slates a figure
 * holds, obeying the same law -- *a feature is simply true, an item has to be equipped, a spell
 * does its work when cast* -- so it is `slateCounts` again and a ring could lend it. Being in a
 * module with no Foundry global is also what lets the validator **ask** it rather than grep it.
 *
 * Takes the slates rather than the actor, like `sumGrants`, for exactly that reason.
 */
export function steeledAgainst(slates, kind) {
  if (!kind) return 0;
  let n = 0;
  for (const slate of slates ?? []) {
    if (!slateCounts(slate) || slate.system?.drained) continue;
    if (slate.system?.steels === kind) n++;
  }
  return n;
}

export function sumGrants(slates, keys) {
  const out = {};
  for (const key of keys) out[key] = 0;
  for (const slate of slates ?? []) {
    if (!slateCounts(slate)) continue;
    for (const key of keys) out[key] += slate.system?.grants?.[key] ?? 0;
  }
  return out;
}

/** The keys a character's sheet can raise. */
export const CHARACTER_GRANTS = ["health", "stamina", "handSize", "carry", "spellSlots",
  /* The skill hand, a base on the sheet since 2026-12-13 (approach-deck 7). */
  "skillHandSize",
  /* Flat armour, which had no home in the game until the Graven line needed one: a worn
   * item's `armor` is a number and a feature's is `doubleWhenOverloaded`, so a thing that
   * simply makes you harder to hurt had nowhere to say so. */
  "armor"];

/** And the one an NPC has somewhere to put. */
export const NPC_GRANTS = ["health"];
