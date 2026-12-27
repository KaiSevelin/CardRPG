/**
 * **Which GM resolves an arrival.**  **[BUILT 2026-12-27]**
 *
 * An arrival -- a trap sprung, a Counter answered, ground crossed -- is resolved on a GM's client,
 * because it writes documents a player may not and it reads the board's placeables, which only a
 * client viewing that scene has. The hook ran on **every** GM viewing the scene, so with a player
 * moving and two GMs connected the trap was sprung twice; and a GM looking at another scene never
 * resolved anything, even when no other GM was there to.
 *
 * So exactly one is chosen, the same on every client: the active GM if they are viewing the scene,
 * otherwise the first GM viewing it, by id. A GM who moved the token and is viewing the scene keeps
 * resolving it from the tab that moved it (`cardrpgArrivalGM`), which the hook checks first.
 *
 * Returns that user's id, or `null` when no GM is viewing the scene.
 */
export function arrivalGM(sceneId, users = globalThis.game?.users) {
  const all = [...(users?.contents ?? users ?? [])];
  const viewing = all.filter(u => u?.isGM && u.active && u.viewedScene === sceneId);
  const active = users?.activeGM;
  if (active && viewing.some(u => u.id === active.id)) return active.id;
  return viewing.map(u => u.id).sort()[0] ?? null;
}
