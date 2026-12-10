import { CARDRPG } from "./config.mjs";

/** Apply one condition to stored records. An opposing condition absorbs the incoming effect. */
export function applyCondition(conditions, incoming, { creatorId = "", round = null } = {}) {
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
    return { conditions: [...conditions, { ...incoming, creatorId, round }], cancelled };
  }

  const existing = conditions[index];
  const refreshed = {
    ...existing,
    duration: Math.max(existing.duration ?? 0, incoming.duration),
    creatorId,
    round
  };
  if (incoming.value != null) refreshed.value = Math.max(existing.value ?? 0, incoming.value);
  if (incoming.bonus) refreshed.bonus = incoming.bonus;
  const updated = [...conditions];
  updated[index] = refreshed;
  return { conditions: updated, cancelled };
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
    const result = applyCondition(conditions, incoming, { round });
    conditions = result.conditions;
    if (!result.cancelled.length) landed.push(key);
  }
  await actor.update({ "system.conditions": conditions });
  return landed;
}
