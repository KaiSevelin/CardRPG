/**
 * **The rider-mount link, read without touching anything.**  **[RULED 2026-12-13]**
 *
 * A mount is a creature the rider is linked to (conditions.md 4.2): the rider's actor carries the
 * horse token's uuid, and the horse token carries the rider token's. This file only reads that
 * link, and imports nothing, so the data models can ask *is this character mounted* without
 * pulling in the resolvers. What changes the link is `mounts.mjs`.
 */

export const MOUNT_FLAG = "mountedOn";
export const RIDER_FLAG = "rider";

/** A creature that can be ridden: an NPC with the `mount` capability. */
export function isMount(actor) {
  return actor?.type === "npc" && [...(actor.system?.capabilities ?? [])].includes("mount");
}

/** The token of the horse this actor is sitting on, or null. */
export function mountTokenOf(actor) {
  const uuid = actor?.getFlag?.("cardrpg", MOUNT_FLAG);
  if (!uuid) return null;
  const token = globalThis.fromUuidSync?.(uuid) ?? null;
  return token?.actor ? token : null;
}

/** The horse itself. */
export function mountOf(actor) {
  return mountTokenOf(actor)?.actor ?? null;
}

/** Mounted means linked to a horse that is still standing. */
export function isMounted(actor) {
  const horse = mountOf(actor);
  return !!horse && (horse.system?.health?.value ?? 0) > 0;
}

/** The token riding this horse token, or null. */
export function riderTokenOf(horseToken) {
  const uuid = horseToken?.getFlag?.("cardrpg", RIDER_FLAG);
  if (!uuid) return null;
  return globalThis.fromUuidSync?.(uuid) ?? null;
}
