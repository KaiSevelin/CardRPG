import { opposed } from "./sides.mjs";
import { cannotAct } from "./can-act.mjs";
import { CARDRPG } from "./config.mjs";
import { usableEquipment } from "./equipment.mjs";
import { carries, resolveCondition, tokenLineBlocked } from "./resolve.mjs";
import { squaresBetween } from "./board.mjs";

const QUERY = "cardrpg.openingItem";
const CLAIM = "CardRPGMarkLock0";

export function isOpeningItem(item) {
  return usableEquipment(item) && item.system.isActive && CARDRPG.openings.includes(item.system.active.opening);
}

function visibleEnemy(source, target) {
  return source?.actor && target?.actor && opposed(source, target)
    && source.level === target.level && !target.hidden && !carries(target.actor, "invisible")
    && !tokenLineBlocked(source, target);
}

/**
 * **Within the item's reach**, when it has one. The Arrowhead has none and reaches anyone it can
 * see; the Accuser's Ring reaches three squares. Asked on both sides of the query, like sight, so
 * a player's client cannot talk the GM's into a longer reach.
 */
function inReach(item, source, target) {
  const range = item?.system.active?.range;
  if (!range) return true;
  const away = squaresBetween(source, target);
  return away !== null && away <= range;
}

function validate({ sceneId, sourceId, targetId, itemId }, user) {
  const scene = canvas?.scene;
  if (!canvas?.ready || scene?.id !== sceneId) return null;
  const source = scene.tokens.get(sourceId);
  const target = scene.tokens.get(targetId);
  const actor = source?.actor;
  if (!actor?.testUserPermission(user, "OWNER") || cannotAct(actor) || !visibleEnemy(source, target)) {
    return null;
  }
  const item = actor.items.get(itemId);
  return isOpeningItem(item) && !item.system.drained && inReach(item, source, target)
    ? { actor, target, item } : null;
}

async function drainOpeningItem(request, user) {
  if (!request || !user || !(game.users.activeGM?.isSelf ?? game.user.isGM)) return false;
  const first = validate(request, user);
  if (!first) return false;

  // The embedded ID prevents concurrent requests from spending the same ready item twice.
  let lock;
  try {
    [lock] = await first.actor.createEmbeddedDocuments("ActiveEffect", [{
      _id: CLAIM, name: "Opening item activation", disabled: true
    }], { keepId: true });
  } catch (error) {
    if (error.message.includes(`The _id [${CLAIM}] already exists`)) return false;
    throw error;
  }
  if (!lock) return false;

  try {
    const play = validate(request, user);
    if (!play) return false;
    const { actor, target, item } = play;
    const opening = item.system.active.opening;
    await item.update({ "system.drained": true, "system.drainedFor": item.system.active.turns ?? null });
    let landed;
    try {
      landed = await resolveCondition(actor, {
        target: target.actor, step: { condition: opening, duration: 1 }, announce: false
      });
    } catch (error) {
      await item.update({ "system.drained": false, "system.drainedFor": null });
      throw error;
    }

    const escape = foundry.utils.escapeHTML;
    const name = escape(game.i18n.localize(CARDRPG.conditions[opening].label));
    const result = landed ? `is <strong>${name} (1)</strong>.` : `does not gain ${name}.`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p>${escape(item.name)} drains. ${escape(target.name)} ${result}</p></div>`
    });
    return true;
  } finally {
    await lock.delete();
  }
}

export function registerOpeningItemQuery() {
  CONFIG.queries[QUERY] = (request, { user }) => drainOpeningItem(request, user);
}

export async function playOpeningItem(actor, item) {
  if (!isOpeningItem(item) || item.system.drained) return false;
  const scene = canvas?.scene;
  const acting = game.combat?.started ? game.combat.combatant?.token : null;
  const tokens = actor.getActiveTokens(false, true);
  const controlled = actor.getActiveTokens().filter(token => token.controlled);
  const source = acting?.actor?.uuid === actor.uuid && acting.parent === scene ? acting
    : controlled.length === 1 ? controlled[0].document : tokens.length === 1 ? tokens[0] : null;
  const targets = [...game.user.targets];
  const target = targets.length === 1 ? targets[0].document : null;
  if (!canvas?.ready || !scene || source?.parent !== scene || target?.parent !== scene
      || !visibleEnemy(source, target)) {
    ui.notifications.warn("Select one visible enemy on your level and make sure your own token is on the scene.");
    return false;
  }
  if (!inReach(item, source, target)) {
    ui.notifications.warn(`${item.name} reaches ${item.system.active.range} squares. Select an enemy within that.`);
    return false;
  }

  const gm = game.users.activeGM;
  if (!gm && !game.user.isGM) {
    ui.notifications.warn("An active GM is needed to apply this opening.");
    return false;
  }
  const request = { sceneId: scene.id, sourceId: source.id, targetId: target.id, itemId: item.id };
  const used = gm && !gm.isSelf
    ? await gm.query(QUERY, request, { timeout: 5000 }) : await drainOpeningItem(request, game.user);
  if (!used) ui.notifications.warn("The item could not be used. Check that it is ready and the enemy is visible.");
  return used;
}
