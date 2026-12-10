import { drawFate } from "./decks/fate.mjs";

export const DYING_FLAG = "dyingState";

export function dyingState(actor) {
  if (actor?.type !== "character" || actor.system.health?.value !== 0) return null;
  return actor.getFlag?.("cardrpg", DYING_FLAG) ?? "dying";
}

export async function stabilize(actor) {
  if (dyingState(actor) !== "dying") return false;
  await actor.setFlag("cardrpg", DYING_FLAG, "stable");
  await announce(actor, "is stabilized and remains unconscious at 0 Health.");
  return true;
}

export async function recoverStabilized(actor) {
  if (dyingState(actor) !== "stable") return false;
  await actor.update({ "system.health.value": 1 });
  await announce(actor, "wakes with 1 Health.");
  return true;
}

export async function drawForDying(actor) {
  if (dyingState(actor) !== "dying") return null;
  const { used } = await drawFate(actor, 0, 0, { why: "dying" });
  if (dyingState(actor) !== "dying") return null;
  if (!used) {
    await announce(actor, "needs a Fate card for their dying draw.");
    return null;
  }
  if (used.system.special === "miss") await actor.setFlag("cardrpg", DYING_FLAG, "dead");
  else if (used.system.special === "crit") {
    await actor.update({ "system.health.value": 1 });
    await announce(actor, "draws Critical and wakes with 1 Health.");
  }
  return used;
}

async function announce(actor, line) {
  const name = foundry.utils.escapeHTML(actor.name);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${name}</strong> ${line}</p></div>`
  });
}
