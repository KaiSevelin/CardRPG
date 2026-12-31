import { CARDRPG } from "./config.mjs";

/**
 * **How long a condition can be stacked to.**  **[RULED 2026-12-11]**
 *
 * A second application **adds** its duration to what is left, where it used to take the larger of
 * the two. Adding is what makes a second Taunt worth playing; the ceiling is what stops three of
 * them keeping one character Compelled for the rest of the fight, and Halted -- a whole lost turn
 * -- from becoming a lock. Three is the longest duration any card prints, so no single card is
 * ever cut short by it.
 */
export const DURATION_CEILING = 3;

/**
 * Apply one condition to stored records. An opposing condition absorbs the incoming effect.
 *
 * `renew` is for ground and auras, which re-apply a one-round condition every round to whoever
 * is standing in them: that is the same condition **continuing**, not a second one arriving, so it
 * keeps the larger duration rather than adding -- or standing in a fire would grow its own clock.
 */
export function applyCondition(conditions, incoming, { creatorId = "", creatorToken = "", round = null, renew = false } = {}) {
  const opposes = CARDRPG.conditions[incoming.key]?.cancels ?? [];
  const cancelled = conditions.filter(condition => opposes.includes(condition.key))
    .map(condition => condition.key);
  if (cancelled.length) {
    return {
      conditions: conditions.filter(condition => !opposes.includes(condition.key)),
      cancelled
    };
  }

  const index = conditions.findIndex(condition => condition.key === incoming.key);
  if (index < 0) {
    return { conditions: [...conditions, { ...incoming, creatorId, round, ...(creatorToken ? { creatorToken } : {}) }], cancelled };
  }

  const existing = conditions[index];
  const had = existing.duration ?? 0;
  /* Never shorter than the incoming application on its own, so a card printing (3) onto a
   * leftover (1) is still a fresh (3) rather than something the ceiling clipped. Intensity takes
   * the higher below and does not add: piling on lengthens a condition, it does not strengthen it. */
  const duration = renew
    ? Math.max(had, incoming.duration)
    : Math.max(incoming.duration, Math.min(DURATION_CEILING, had + incoming.duration));
  const refreshed = {
    ...existing,
    duration,
    creatorId,
    round
  };
  /* [BUILT 2026-12-27] The figure that put it there, which `creatorId` cannot tell apart in a pack
   * of goblins that share one actor. A new creator with no token leaves none behind. */
  if (creatorToken) refreshed.creatorToken = creatorToken;
  else delete refreshed.creatorToken;
  if (incoming.value != null) refreshed.value = Math.max(existing.value ?? 0, incoming.value);
  if (incoming.bonus) refreshed.bonus = incoming.bonus;
  if (incoming.pact) refreshed.pact = incoming.pact;
  const updated = [...conditions];
  updated[index] = refreshed;
  return { conditions: updated, cancelled };
}

/**
 * **Whether this condition costs its holder the secondary now.**  [BUILT 2026-12-31] Dazed always;
 * an Upkeep from the turn after the casting, which is the round it was cast in when it was cast on
 * the caster's own turn and null otherwise (cast before the fight, or off-turn).
 */
export function costsSecondary(c, round = globalThis.game?.combat?.round ?? null) {
  const rule = CARDRPG.conditions[c?.key];
  if (!rule?.blocksSecondary) return false;
  return !(rule.upkeep && c.round !== null && c.round !== undefined && c.round === round);
}

/**
 * **The Planted Word: the figure that keeps this enemy's kind from reacting**, or null.
 * [BUILT 2026-12-31] An enemy's type is its `kind`, or its name when it has none (as Foresee).
 */
export function silencedBy(actor) {
  if (actor?.type !== "npc") return null;
  const kind = actor.system?.kind || actor.name;
  for (const combatant of globalThis.game?.combat?.combatants ?? []) {
    const holder = combatant.actor;
    if (!holder || holder.type === "npc") continue;
    if ((holder.system?.conditions ?? []).some(c => c.key === "upkeep" && c.silences && c.silences === kind)) return holder;
  }
  return null;
}

/**
 * **[BUILT 2026-12-31] Standing up from Prone**, which the first Move played while down pays for
 * with one of its squares (data/actors.mjs `moveAsPlayed`). It was the GM's to remove by hand.
 */
export async function standFromProne(actor) {
  const conditions = actor?.system?.toObject?.().conditions ?? [];
  if (!conditions.some(c => c.key === "prone")) return false;
  await actor.update({ "system.conditions": conditions.filter(c => c.key !== "prone") });
  return true;
}

/** Ground and auras renew for one round on the affected actor's clock. */
export async function renewConditions(actor, effects) {
  if (!effects.length) return [];
  let conditions = actor.system.toObject?.().conditions ?? actor.system.conditions ?? [];
  const round = game.combat?.round ?? null;
  const landed = [];
  for (const { key, value, bonus } of effects) {
    const incoming = {
      key,
      duration: 1,
      value: CARDRPG.conditions[key]?.valued ? Math.max(0, value ?? 1) : null,
      ...(bonus ? { bonus } : {})
    };
    const result = applyCondition(conditions, incoming, { round, renew: true });
    conditions = result.conditions;
    if (!result.cancelled.length) landed.push(key);
  }
  await actor.update({ "system.conditions": conditions });
  return landed;
}

// The visible Poisoned condition can be refreshed by another source. Each
// Kingmaker casting keeps its own original turn and expiry within that condition.
export function tickDraughts(casts, endedRound, ticks) {
  return casts.map(c=>ticks(c.creatorId) && c.round!==endedRound ? {...c,duration:c.duration-1} : c)
    .filter(c=>c.duration>0);
}

export function draughtRefunds(casts) {
  const refunds=new Map(), seen=new Set();
  for (const {id,caster,duration} of casts) {
    if (!caster || duration<=0 || seen.has(id)) continue;
    seen.add(id);
    refunds.set(caster,(refunds.get(caster)??0)+5);
  }
  return refunds;
}
