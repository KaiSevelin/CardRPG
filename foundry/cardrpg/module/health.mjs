import { CARDRPG } from "./config.mjs";
import { DYING_FLAG, dyingState } from "./dying.mjs";

/**
 * **The one place a figure's Health goes down.**  **[BUILT 2026-12-06]**
 *
 * **Seven sites wrote the subtraction by hand** -- a hit, two counters, a trap, a Taint dose, a
 * Taint card and a condition tick -- and three of them then asked `before - dealt <= 0` to find
 * out whether that was a drop. Seven copies of one subtraction is how a rule comes to apply in
 * some places and not others, and *a floor under a figure's Health* is exactly such a rule:
 * adding it to four of the seven would have made **Stand Where I Stand** true against a sword and
 * false against a fire, with nothing anywhere to say so.
 *
 * So the subtraction lives here and everything true of it is true everywhere:
 *
 *  - **the floor**, from `healthFloor`, so what the target is carrying decides how far they fall;
 *  - **the clamp at nought**, which every caller wrote and one of them wrote twice;
 *  - **`dealt`**, which is what *actually* landed rather than what was aimed -- the number a
 *    caller should report, and the number that differs from the amount the moment a floor bites.
 *
 * Combat previews and harm resolution use the same result. Harm decides which losses wound.
 *
 * This module applies the Health write and any change to a character already at 0 Health.
 *
 * `update` carries whatever else the caller was writing in the same breath -- clearing a spent
 * Block, usually -- because two writes to one document in one frame is how a render comes to read
 * the half that landed first.
 */
export async function hurt(target, amount, { update = {} } = {}) {
  const loss = previewHarm(target?.system?.health?.value ?? 0, amount, healthFloor(target));
  const state = amount > 0 ? dyingState(target) : null;
  const changes = { "system.health.value": loss.after, ...update };
  if (state === "stable" || state === "dying") {
    changes[`flags.cardrpg.${DYING_FLAG}`] = state === "stable" ? "dying" : "dead";
  }
  await target.update(changes);
  return loss;
}

/** Project actual Health loss through a floor without changing the target. */
export function previewHarm(before, amount, floor = 0) {
  /* Never negative and never past the floor: a blow bigger than what is left deals what is left. */
  const dealt = Math.max(0, Math.min(Math.max(0, amount), Math.max(0, before - floor)));
  const after = before - dealt;
  return { before, dealt, after, dropped: before > 0 && after <= 0, held: dealt < Math.max(0, amount) };
}

/**
 * **What stops a figure going below a number, read off what they are carrying.**
 *
 * One condition sets it today and the flag is a **number** rather than a boolean, so a floor at 2
 * is a row in the condition table and not a change here. Nothing else in the game reads it, which
 * is the point: a floor that lived on one card would be a rule only that card obeyed.
 */
export function healthFloor(target) {
  return (target?.system?.activeConditions ?? [])
    .reduce((n, c) => Math.max(n, CARDRPG.conditions[c.key]?.floorsHealth ?? 0), 0);
}
