import { drawFate } from "./decks/fate.mjs";

export const DYING_FLAG = "dyingState";

/**
 * **What Is Left: the round you fell in, you are still up.**  **[RULED 2026-12-27]**
 *
 * The First's Tactic printed *keep acting as though at 1 until the end of the round in which you
 * fell*, and nothing said what the dying rules do meanwhile. Ruled: the Wound and the injury draw
 * are taken when you fall, as anybody's are; until that round ends you are not unconscious, you
 * make no dying draw and damage cannot kill you; then you start dying, unless you were healed.
 *
 * `hurt` writes the mark in the same update that drops the Health, so nothing reads the fall
 * without it. It names the fight and the round, so it lapses on its own when the round moves on
 * or the fight ends -- and `combat.mjs` puts the figure down at that moment.
 */
export const STANDING_FLAG = "standingAtZero";
export const WHAT_IS_LEFT = "What Is Left";

export const keepsActingAtZero = actor => actor?.type === "character"
  && !!actor.system?.heldTactics?.some?.(t => t.name === WHAT_IS_LEFT);

export function standingAtZero(actor) {
  if (actor?.type !== "character" || actor.system.health?.value !== 0) return false;
  const mark = actor.getFlag?.("cardrpg", STANDING_FLAG);
  const combat = mark ? globalThis.game?.combats?.get?.(mark.combat) : null;
  return !!combat?.started && combat.round === mark.round;
}

export function dyingState(actor) {
  if (actor?.type !== "character" || actor.system.health?.value !== 0) return null;
  const flag = actor.getFlag?.("cardrpg", DYING_FLAG);
  if (flag !== "dead" && standingAtZero(actor)) return null;
  return flag ?? "dying";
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
