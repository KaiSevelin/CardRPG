import { usableEquipment } from "./equipment.mjs";

/**
 * **Once a fight, or once a scene.**  **[RULED 2026-12-27]**
 *
 * Two items print a benefit that is spent for the rest of a fight or a scene -- *Tinker's Thimble*
 * on a Burn and the *Surveyor's Chain* revealing a stage's difficulties -- and both are one question:
 * *has this been used here yet?* "Here" is the fight while one is running and the scene
 * otherwise, so a fight is its own boundary and a scene ends where the rest of the scene rules
 * end it: when the GM starts a new one (`fillApproachHand`'s `newScene`) or at a rest.
 */
const marker = () => (globalThis.game?.combat?.started ? `fight:${game.combat.id}` : "scene");

/** Whether an item of this name is in use on this figure, the way `usableEquipment` reads it. */
export function inUseItem(actor, name) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .some(i => i.type === "item" && i.name === name && usableEquipment(i));
}

/**
 * Whether this figure carries an item of this name at all, pack included. [RULED 2026-12-26] The
 * Surveyor's Chain is a pack item, and a pack never counts as *in use*, so asking `inUseItem`
 * meant it never worked.
 */
export function carriesItem(actor, name) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])]).some(i => i.type === "item" && i.name === name);
}

/** Whether `key` is still unspent for this fight or scene. */
export function onceReady(actor, key) {
  return actor?.getFlag?.("cardrpg", "once")?.[key] !== marker();
}

/** Spend `key` for this fight or scene. */
export async function takeOnce(actor, key) {
  await actor?.setFlag?.("cardrpg", `once.${key}`, marker());
}

/** A new scene, or a rest: every scene-long use is ready again. */
export async function clearOnce(actor) {
  if (actor?.getFlag?.("cardrpg", "once")) await actor.unsetFlag("cardrpg", "once");
}

/**
 * **Once between long rests.**  **[RULED 2026-12-28]** A treatment and each Household Physic remedy
 * reach a patient once until that patient's next long rest. Keyed by name on the patient, so a
 * second healer is refused the same way the first is.
 */
export function restReady(actor, key) {
  return !actor?.getFlag?.("cardrpg", "untilLongRest")?.[key];
}
export async function takeUntilLongRest(actor, key) {
  await actor?.setFlag?.("cardrpg", `untilLongRest.${key}`, true);
}
/** A long rest: every once-between-long-rests use is ready again. */
export async function clearLongRest(actor) {
  if (actor?.getFlag?.("cardrpg", "untilLongRest")) await actor.unsetFlag("cardrpg", "untilLongRest");
}

/**
 * **Tinker's Thimble: a Burn costs one card fewer, once a fight or scene.** Returns 1 while the
 * Thimble is in use and unspent, else 0. The caller takes it (`takeBurnRelief`) once the Burn is
 * actually paid, so a play abandoned at the card prompt does not spend it.
 */
export const THIMBLE = "Tinker's Thimble";
export function burnRelief(actor, owed) {
  return owed > 0 && inUseItem(actor, THIMBLE) && onceReady(actor, "thimble") ? 1 : 0;
}
export async function takeBurnRelief(actor) {
  await takeOnce(actor, "thimble");
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong>'s ${THIMBLE} takes one card `
      + "off the Burn.</p></div>"
  });
}
