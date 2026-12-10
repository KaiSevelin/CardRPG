import { renewConditions } from "./conditions.mjs";
import { drawFate } from "./decks/fate.mjs";
import { dyingState } from "./dying.mjs";
import { applyHarm } from "./harm.mjs";

export async function resolveHazard(actor, base, { name = "Environmental damage", fall = false } = {}) {
  if (!game.user.isGM || !actor || !Number.isInteger(base) || base <= 0 || dyingState(actor) === "dead") return null;
  const { used } = await drawFate(actor, 0, 0, { why: name });
  const damage = Math.max(0, base + (used?.system.special ? 0 : (used?.system.value ?? 0)));
  const loss = await applyHarm(actor, damage);
  if (fall && damage > 0 && loss.after > 0) await renewConditions(actor, [{ key: "prone" }]);

  const escape = foundry.utils.escapeHTML;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${escape(name)}</strong> on ${escape(actor.name)}: `
      + `${base} base, <strong>${loss.dealt} Health lost</strong>.</p></div>`
  });
  return loss;
}

export function resolveFall(actor, distance, { unit = "ft" } = {}) {
  if (!Number.isFinite(distance) || distance < 0 || !["ft", "m"].includes(unit)) return null;
  const base = 2 * Math.floor(distance / (unit === "ft" ? 10 : 3));
  return resolveHazard(actor, base, { name: `Fall (${distance} ${unit})`, fall: true });
}
