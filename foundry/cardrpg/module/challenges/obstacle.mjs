/**
 * **The scene's obstacle: the staged challenge running on it.**  **[CHANGED 2026-12-28]**
 *
 * The staged challenge (runtime.mjs) is written to one flag on the active scene, so every client
 * reads the same run. The active GM settles requests against it one at a time (`inTurn`).
 */

const OBSTACLE = "obstacle";
const EMPTY = Object.freeze({ version: 1, id: null, cast: [], challenge: null });

/** The obstacle flag on this scene, or an empty one. */
export function readObstacle(scene) {
  const obstacle = scene?.getFlag?.("cardrpg", OBSTACLE);
  return obstacle?.version === 1 ? obstacle : { ...EMPTY, cast: [] };
}

export async function writeObstacle(scene, obstacle) {
  await scene.setFlag("cardrpg", OBSTACLE, obstacle);
  return obstacle;
}

/**
 * **The active GM settles requests one at a time**, so each one sees the scene flags the last one
 * wrote. A failed operation does not stop the work queued behind it.
 */
let bookkeeping = Promise.resolve();
export function inTurn(work) {
  const next = bookkeeping.then(work, work);
  bookkeeping = next.catch(() => {});
  return next;
}

/** The staged challenge on the scene, if one is running. */
export function readChallenge(scene = game.scenes?.active) {
  const { challenge } = readObstacle(scene);
  return challenge?.mode === "staged" ? challenge : null;
}
