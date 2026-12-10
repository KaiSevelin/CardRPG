import { usableEquipment } from "./equipment.mjs";

const FLAG = "carriedLight";
const pending = new Map();
const activeGM = () => game.users.activeGM?.isSelf ?? game.user.isGM;

export function isCarriedLight(item) {
  return usableEquipment(item) && item.system.lightRadius > 0;
}

async function syncLight(scene, tokenId, changes) {
  const token = scene.tokens.get(tokenId);
  const existing = scene.lights.get(tokenId);
  if (existing && existing.getFlag("cardrpg", FLAG) !== tokenId) return;
  const items = (token?.actor?.items ?? []).filter(item => isCarriedLight(item) && item.system.lit);
  const radius = Math.max(0, ...items.map(item => item.system.lightRadius));
  if (!radius) {
    if (existing) await existing.delete();
    return;
  }
  const x = Math.round((changes.x ?? token.x) + token.width * scene.grid.size / 2);
  const y = Math.round((changes.y ?? token.y) + token.height * scene.grid.size / 2);
  const dim = radius * scene.grid.distance;
  const level = changes.level ?? token.level;
  const levels = level ? [level] : [];
  const position = { x, y, elevation: changes.elevation ?? token.elevation, levels, hidden: token.hidden };
  const config = { dim, bright: dim / 2 };
  if (existing) {
    if (existing.x !== x || existing.y !== y || existing.elevation !== position.elevation
        || existing.levels.size !== levels.length || levels.some(level => !existing.levels.has(level))
        || existing.hidden !== position.hidden
        || existing.config.dim !== dim || existing.config.bright !== config.bright) {
      await existing.update({ ...position, config });
    }
    return;
  }
  try {
    await scene.createEmbeddedDocuments("AmbientLight", [{
      ...position, _id: tokenId, name: `${token.name} · carried light`, walls: true, locked: true,
      config: { ...config, color: "#ffc780", alpha: 0.3 },
      flags: { cardrpg: { [FLAG]: tokenId } }
    }], { keepId: true });
  } catch (error) {
    // Two tabs belonging to the active GM can see the same update.
    if (!error.message.includes(`The _id [${tokenId}] already exists`)) throw error;
  }
}

function refresh(scene, tokenId, changes = {}) {
  if (!scene || !activeGM()) return;
  const key = `${scene.id}:${tokenId}`;
  const work = (pending.get(key) ?? Promise.resolve()).then(() => syncLight(scene, tokenId, changes))
    .catch(error => console.error("Card RPG | Carried light", error));
  pending.set(key, work);
  return work.finally(() => {
    if (pending.get(key) === work) pending.delete(key);
  });
}

function refreshItem(item) {
  if (!activeGM() || item.type !== "item" || !item.actor) return;
  for (const scene of game.scenes) {
    for (const token of scene.tokens) {
      if (token.actor?.uuid === item.actor.uuid) refresh(scene, token.id);
    }
  }
}

export function registerLightHooks() {
  Hooks.on("createItem", item => { if (item.system.lightRadius) refreshItem(item); });
  Hooks.on("deleteItem", item => { if (item.system.lightRadius) refreshItem(item); });
  Hooks.on("updateItem", (item, changes) => {
    if (item.system.lightRadius || foundry.utils.hasProperty(changes, "system.lightRadius")) refreshItem(item);
  });
  for (const event of ["createToken", "deleteToken"]) {
    Hooks.on(event, token => refresh(token.parent, token.id));
  }
  // During movement the update has the destination before the placeable reaches it.
  Hooks.on("updateToken", (token, changes) => refresh(token.parent, token.id, changes));
  Hooks.on("canvasReady", canvas => {
    if (!activeGM()) return;
    for (const token of canvas.scene?.tokens ?? []) refresh(canvas.scene, token.id);
  });
}

/** Reuse the native light's wall-clipped footprint for ordinary shadows. */
export function carriedLightReaches(scene, point, level) {
  return (scene?.lights ?? []).some(light => light.getFlag("cardrpg", FLAG) && !light.hidden
    && (!light.levels.size || light.levels.has(level)) && light.object?.lightSource?.shape?.contains(point.x, point.y));
}
