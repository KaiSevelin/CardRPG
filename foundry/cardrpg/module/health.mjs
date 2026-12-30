import { CARDRPG } from "./config.mjs";
import { DYING_FLAG, REFUSED_FLAG, STANDING_FLAG, announceRefusal, canRefuseDeath, dyingState,
  keepsActingAtZero } from "./dying.mjs";
import { usableEquipment } from "./equipment.mjs";
import { squaresBetween } from "./board.mjs";

/**
 * **The two Threads: drop to 1 instead of 0.**  **[RULED 2026-12-27]** An item's active is a
 * button, and a button cannot be pressed in the middle of somebody else's blow, so these two are
 * read here, at the one place Health goes down. Once between long rests: firing drains the item,
 * and a long rest's recharge of `longRest` actives returns it.
 */
export const THREADS = ["Amulet of the Mended Thread", "Amulet of the Fed Thread"];
const threadFor = target => target?.type !== "character" ? null
  : [...(target.items ?? [])].find(i => i.type === "item" && THREADS.includes(i.name)
    && !i.system.drained && usableEquipment(i)) ?? null;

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
  let loss = previewHarm(target?.system?.health?.value ?? 0, amount, healthFloor(target));
  const thread = loss.dropped ? threadFor(target) : null;
  if (thread) {
    loss = { ...loss, after: 1, dealt: Math.max(0, loss.before - 1), dropped: false, held: true, thread: thread.name };
    await thread.update({ "system.drained": true });
  }
  const state = amount > 0 ? dyingState(target) : null;
  const changes = { "system.health.value": loss.after, ...update };
  /* One death refused (dying.mjs): the blow that would kill a dying character stabilizes them. */
  const refused = state === "dying" && canRefuseDeath(target);
  if (state === "stable" || state === "dying") {
    changes[`flags.cardrpg.${DYING_FLAG}`] = state === "stable" ? "dying" : refused ? "stable" : "dead";
  }
  if (refused) changes[`flags.cardrpg.${REFUSED_FLAG}`] = true;
  /* What Is Left (dying.mjs): a fall in a fight is marked with its round, in the same write. */
  const fight = globalThis.game?.combats?.find?.(c => c.started
    && c.combatants.some(cb => cb.actor?.id === target?.id));
  const standing = loss.dropped && fight && keepsActingAtZero(target);
  /* [RULED 2026-12-28] Out of a fight there is no turn to draw on: a fall stabilizes at once. */
  if (loss.dropped && !fight && target?.type === "character") changes[`flags.cardrpg.${DYING_FLAG}`] = "stable";
  if (standing) changes[`flags.cardrpg.${STANDING_FLAG}`] = { combat: fight.id, round: fight.round };
  await target.update(changes);
  if (refused) await announceRefusal(target);
  if (thread) await threadHolds(target, thread);
  if (standing) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> falls to 0 and keeps `
        + "fighting: <em>What Is Left</em> holds them up until the end of the round.</p></div>"
    });
  }
  return { ...loss, standing: !!standing };
}

/** Say so, and the Fed Thread's curse: the nearest ally pays out the length (3 damage). */
async function threadHolds(target, thread) {
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong> should have fallen. `
      + `${thread.system.identified === false ? (thread.system.unidentifiedName || "Something they wear") : thread.name} `
      + "holds, and they stay up on 1 Health.</p></div>"
  });
  if (thread.name !== "Amulet of the Fed Thread") return;
  const me = target.getActiveTokens?.()[0];
  const allies = (globalThis.canvas?.tokens?.placeables ?? [])
    .filter(t => t.actor && t.actor.id !== target.id && t.actor.type === "character"
      && (t.actor.system.health?.value ?? 0) > 0)
    .map(t => ({ actor: t.actor, d: me ? squaresBetween(me, t) : null }))
    .sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity));
  const ally = allies[0]?.actor;
  if (!ally) return;
  const { applyHarm } = await import("./harm.mjs");
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p>The thread pays out its length: <strong>${ally.name}</strong> `
      + "takes 3.</p></div>"
  });
  await applyHarm(ally, 3);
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
  const fromConditions = (target?.system?.activeConditions ?? [])
    .reduce((n, c) => Math.max(n, CARDRPG.conditions[c.key]?.floorsHealth ?? 0), 0);
  return Math.max(fromConditions, standingFloor(target));
}

/*
 * **[BUILT 2026-12-30] And a prepared spell whose state holds** (*Nothing Left to Take*: an empty
 * hand). Read off the hand here rather than through `stateHolds`, which lives in resolve.mjs and
 * imports this file; only the hand's states can hold a floor, and a figure with no hand has none.
 */
const HAND_FLOORS = { "": () => true, handEmpty: n => n === 0, oneCard: n => n === 1 };
function standingFloor(target) {
  let floor = 0;
  for (const slate of target?.items ?? []) {
    const step = slate.type === "spell" && slate.system?.prepared && !slate.system.drained
      ? slate.system.effect : null;
    if (!step?.floorsHealth) continue;
    const ask = HAND_FLOORS[step.whileState ?? ""];
    const id = target.system?.decks?.actionHand;
    const hand = id ? globalThis.game?.cards?.get(id) : null;
    if (!ask || (step.whileState && (!hand || !ask(hand.cards.size)))) continue;
    floor = Math.max(floor, step.floorsHealth);
  }
  return floor;
}
