/**
 * **Which side a figure fights on.**  **[RULED 2026-12-31]**
 *
 * Sides were the actor type, so every npc was every character's enemy: a beast a player had
 * summoned or Dominated set off its own controller's Sidestep, gave their bow the
 * enemy-adjacent disadvantage, and counted as a foe for every Tactic that counts foes. A bystander
 * did the same. The token says it better, so the token decides:
 *
 * - a **character** is always the party's, whatever its token says. Nothing has ever set a
 *   character token's disposition, and Foundry's default would otherwise turn a party on itself.
 * - an **npc** is the party's when its token is **Friendly**, nobody's when it is **Neutral**, and
 *   the opposition's when it is **Hostile** or **Secret**, which is Foundry's default.
 * - with no token to read, an npc is the opposition, which is what the type always said.
 *
 * Taking control of a creature makes its token Friendly and letting go puts the old value back
 * (challenges/control.mjs), so a summon is the party's for exactly as long as it is held.
 *
 * Pure: it reads documents and writes nothing, and it imports nothing, so anything may ask it.
 */

const FRIENDLY = 1;
const NEUTRAL = 0;

/**
 * The actor and the token behind a figure, which may be handed over as an actor, a TokenDocument
 * or a placeable. An actor never carries an `actor` of its own; both kinds of token do.
 */
function split(who) {
  if (!who) return { actor: null, token: null };
  if (who.documentName === "Actor" || !who.actor) return { actor: who, token: who.token ?? null };
  return { actor: who.actor, token: who.document ?? who };
}

/** "party", "foe" or "none" (a bystander), or null for nothing at all. */
export function sideOf(who) {
  const { actor, token: held } = split(who);
  if (!actor) return null;
  if (actor.type === "character") return "party";
  const token = held ?? actor.getActiveTokens?.(false, true)?.[0] ?? actor.prototypeToken ?? null;
  const disposition = token?.disposition;
  if (disposition === FRIENDLY) return "party";
  if (disposition === NEUTRAL) return "none";
  return "foe";
}

/** Whether two figures are enemies. A bystander is nobody's. */
export function opposed(a, b) {
  const sa = sideOf(a), sb = sideOf(b);
  return !!sa && !!sb && sa !== "none" && sb !== "none" && sa !== sb;
}

/** Whether two figures fight on the same side. A bystander is nobody's ally either. */
export function allied(a, b) {
  const sa = sideOf(a);
  return !!sa && sa !== "none" && sa === sideOf(b);
}
