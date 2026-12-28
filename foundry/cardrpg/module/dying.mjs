import { CARDRPG } from "./config.mjs";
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

/**
 * **One death refused.**  **[BUILT 2026-12-27]** The optional rule (core-rules 8), switched on in
 * the world settings. Once per character, a death -- a dying draw's Miss, or damage to a dying
 * character -- leaves them stabilized at 0 instead, with a permanent injury that the GM picks, as a
 * Miss on the injury draw does. `REFUSED_FLAG` records that it is spent, and it never comes back.
 */
export const REFUSED_FLAG = "deathRefused";
export function canRefuseDeath(actor) {
  if (actor?.type !== "character" || actor.getFlag?.("cardrpg", REFUSED_FLAG)) return false;
  try { return !!globalThis.game?.settings?.get?.("cardrpg", "deathRefused"); } catch { return false; }
}

/** The chat line for a refusal already written, naming the injury categories still open. */
export async function announceRefusal(actor) {
  /* Imported when asked: harm.mjs reaches this module through health.mjs. */
  const { openInjuryCategories } = await import("./harm.mjs");
  const open = openInjuryCategories(actor)
    .map(k => game.i18n.localize(CARDRPG.injuryCategories[k].label));
  await announce(actor, "should have died, and refuses it: stabilized at 0 Health, with a "
    + "<strong>permanent injury</strong> the GM picks to fit what nearly killed them. "
    + `Still open: ${open.length ? open.join(", ") : "<em>nothing</em>"}. `
    + "That is the one refusal this character has.");
}

export async function stabilize(actor, { line = "is stabilized and remains unconscious at 0 Health." } = {}) {
  if (dyingState(actor) !== "dying") return false;
  await actor.setFlag("cardrpg", DYING_FLAG, "stable");
  await announce(actor, line);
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
  if (used.system.special === "miss") {
    if (canRefuseDeath(actor)) {
      await actor.update({ [`flags.cardrpg.${DYING_FLAG}`]: "stable", [`flags.cardrpg.${REFUSED_FLAG}`]: true });
      await announceRefusal(actor);
    } else await actor.setFlag("cardrpg", DYING_FLAG, "dead");
  }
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
