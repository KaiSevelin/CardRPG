/**
 * **What a potion does once it is drunk.**  **[RULED 2026-12-25]**
 *
 * The Brewer's potions printed their effect into chat and nothing applied it: a Potion of Iron Skin
 * was a chat line and no armour. The bottle is gone once drunk, so what lasts is a flag on the
 * drinker naming the potion, and the readers that already answer *what is your armour*, *how far
 * does this Move go*, *what do you carry* and *what is kept off you* each add it in.
 *
 * Keyed by the potion's name, as the Cleansing Draught already is. `lasts` is when it ends: a
 * `fight` potion at the end of combat, a `scene` one when the GM ends the scene, and both at a rest.
 * Drinking the same potion again renews it rather than stacking.
 *
 * Kept free of imports, because the actor's derived data reads it.
 */
export const DRAUGHTS = Object.freeze({
  "Potion of Stone": { lasts: "fight", immovable: true, moveZero: true },
  "Potion of the Hare": { lasts: "fight", move: 2 },
  /* A bonus with no group stacks with everything (core-rules 5), so the Bear's has one. */
  "Potion of the Bear": { lasts: "scene", carry: 20, approach: "might", value: 2, group: "body" },
  "Philtre of Borrowed Courage": { lasts: "fight", immune: ["compelled"] },
  "Potion of Iron Skin": { lasts: "fight", armor: 1 },
  /* And the bad bottles, which work the same way against the drinker. */
  "Draught of Lead": { lasts: "fight", moveZero: true },
  "Oil of Mislaid Courage": { lasts: "fight", noReactions: true },
  "Draught of the Hollow": { lasts: "fight", handSize: -1 }
});

/** Potions that shake a condition off as they are drunk: the last one that fits (core-rules 7). */
export const SHAKES = Object.freeze({
  "Antidote": { amount: 2, only: "poisoned" },
  "Tincture of the Clear Eye": { amount: 1, only: null }
});

/** Potions whose effect the GM applies by hand; chat says so when one is drunk. */
export const BY_HAND = Object.freeze(["Brewer's Reserve", "Potion of the Owl", "Elixir of the Long Night",
  "Philtre of the Loose Tongue", "Bottle of Borrowed Pain"]);

/** Potions that do nothing at all, which is the whole of what they are. */
export const INERT = Object.freeze(["Grey Water"]);

/** The potions working on this figure now, each with what it does. */
export function draughtsOn(actor) {
  const names = actor?.flags?.cardrpg?.draughts;
  return (Array.isArray(names) ? names : []).filter(n => DRAUGHTS[n]).map(name => ({ name, ...DRAUGHTS[name] }));
}

/** One number summed across the potions working on this figure: armour, move, carry or handSize. */
export function draughtSum(actor, key) {
  return draughtsOn(actor).reduce((n, d) => n + (d[key] ?? 0), 0);
}

/** Start a potion working on the drinker. False when the potion is not one that lasts. */
export async function drinkDraught(actor, name) {
  if (!DRAUGHTS[name] || !actor?.setFlag) return false;
  const now = (actor.getFlag("cardrpg", "draughts") ?? []).filter(n => n !== name);
  await actor.setFlag("cardrpg", "draughts", [...now, name]);
  return true;
}

/** End the potions that last as long as one of `ends` ("fight", "scene"). */
export async function endDraughts(actor, ends) {
  const now = actor?.getFlag?.("cardrpg", "draughts");
  if (!Array.isArray(now) || !now.length) return;
  const keep = now.filter(n => DRAUGHTS[n] && !ends.includes(DRAUGHTS[n].lasts));
  if (keep.length !== now.length) await actor.setFlag("cardrpg", "draughts", keep);
}
