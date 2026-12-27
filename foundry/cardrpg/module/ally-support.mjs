import { allied } from "./sides.mjs";
import { cannotAct } from "./can-act.mjs";
import { isAdjacent } from "./board.mjs";
import { CARDRPG } from "./config.mjs";
import { deckOf, discardCards, move as moveCards, payActionCards, spendStamina } from "./decks.mjs";
import { dyingState, stabilize } from "./dying.mjs";
import { equipmentOptions, equipmentSlots } from "./equipment.mjs";
import { alliedMoveAmount, carries, isUsable, resolveShake, withinReach } from "./resolve.mjs";
import { commitEquipment } from "./triggers.mjs";

const QUERY = "cardrpg.allySupport";
const CLAIM = "CardRPGAllyLock0";
const RECEIPT = "allySupportReceipt";
const currentCombat = () => game.combat?.started ? game.combat : null;
const turn = combat => combat ? `${combat.id}:${combat.round}:${combat.turn}` : null;
const adjacentAllyStep = step => step?.targets === "oneAlly" && step.range === 1;

export function isAllyShake(step) {
  return adjacentAllyStep(step) && step.verb === "shake"
    && CARDRPG.shakeable(step.condition) && Number.isInteger(step.param) && step.param > 0;
}

export function isAllyMove(step) {
  return adjacentAllyStep(step) && step.verb === "move" && Number.isInteger(step.param) && step.param > 0;
}

export function isPassItem(step) {
  return adjacentAllyStep(step) && step.verb === "passItem";
}

export function isAllySupport(step) {
  return isAllyShake(step) || isAllyMove(step) || isPassItem(step);
}

function eligible(actor, target) {
  return target?.actor && !target.hidden && target.actor.uuid !== actor.actor.uuid
    && allied(target, actor) && target.level === actor.level
    && isAdjacent(actor, target);
}

function allyInReach(actor, combat) {
  const scene = canvas?.scene;
  const tokens = actor.getActiveTokens(false, true);
  const controlled = actor.getActiveTokens().filter(token => token.controlled);
  const source = combat?.combatant?.actor?.uuid === actor.uuid ? combat.combatant.token
    : controlled.length === 1 ? controlled[0].document : tokens.length === 1 ? tokens[0] : null;
  const targets = [...(game.user.targets ?? [])];
  const target = targets.length === 1 ? targets[0].document : null;
  if (!source || !scene || source.parent?.id !== scene.id || target?.parent?.id !== scene.id
      || !eligible(source, target)) return null;
  return { scene, source, target };
}

export function dyingAllyInReach(actor) {
  const target = allyInReach(actor, currentCombat())?.target;
  return dyingState(target?.actor) === "dying" ? target : null;
}

function duration(target, key) {
  return target.system.activeConditions.find(condition => condition.key === key)?.duration ?? 1;
}

function passableItems(actor, target) {
  const carry = target.system.carry;
  return withinReach(actor).filter(item => item.system.equippedSlot === "belt"
    && item.system.consumed && isUsable(item) && !item.system.drained
    && !item.system.noUnequip && !item.system.lentBy
    && (!carry || carry.value + item.system.weight <= 2 * carry.max));
}

async function passItem(actor, target, item, combat) {
  const data = item.toObject();
  delete data._id;
  data.system.equipped = false;
  data.system.equippedTo = "";
  const [received] = await target.createEmbeddedDocuments("Item", [data]);
  if (!received) return null;
  try {
    await item.delete();
    if (actor.items.has(item.id)) throw new Error("The consumable did not leave its giver.");
  } catch (error) {
    // Keep at most one copy even if removing it from the giver is refused.
    if (actor.items.has(item.id)) await received.delete();
    throw error;
  }
  const placement = equipmentOptions(target, received, "belt", { combat: !!combat });
  if (placement.replacements?.includes(null)) {
    const slots = equipmentSlots(target);
    slots.set(received.id, "belt");
    await commitEquipment(target, slots);
  }
  return received;
}

function validate(request, user) {
  if (!request || !user) return null;
  const scene = game.scenes.get(request.sceneId);
  const source = scene?.tokens.get(request.sourceId);
  const target = scene?.tokens.get(request.targetId);
  const actor = source?.actor;
  const combat = currentCombat();
  if (!actor?.testUserPermission(user, "OWNER") || source.hidden
      || (combat && combat.combatant?.token?.uuid !== source.uuid)
      || turn(combat) !== request.turn || cannotAct(actor) || !eligible(source, target)) return null;
  const card = deckOf(actor, "actionHand")?.cards.get(request.cardId);
  const ally = target.actor;
  if (request.stabilize) {
    if (card?.type !== "action" || !card.system.primary?.length || dyingState(ally) !== "dying"
        || (combat && !(actor.system.stamina?.value > 0))) return null;
    return { actor, ally, combat };
  }
  if (cannotAct(actor, { half: "secondary" }) || actor.system.exhausted || !(ally.system.health?.value > 0)) return null;
  const steps = card?.system.secondary;
  const step = card?.type === "action" && steps?.length === 1 ? steps[0] : null;
  if (!isAllySupport(step)) return null;
  if (isAllyShake(step) && (!carries(ally, step.condition) || request.duration !== duration(ally, step.condition))) {
    return null;
  }
  const move = isAllyMove(step) ? alliedMoveAmount(ally, step.param) : null;
  if (move === 0) return null;
  const item = isPassItem(step) ? passableItems(actor, ally).find(item => item.id === request.itemId) : null;
  if (isPassItem(step) && !item) return null;
  return { actor, ally, step, combat, move, item };
}

async function useAllySupport(request, user) {
  if (!user || !(game.users.activeGM?.isSelf ?? game.user.isGM) || typeof request?.id !== "string") return false;
  if (!canvas?.ready || canvas.scene?.id !== request.sceneId) return false;
  const receiptActor = game.scenes.get(request.sceneId)?.tokens.get(request.sourceId)?.actor;
  const wasPaid = () => receiptActor?.testUserPermission(user, "OWNER")
    && receiptActor.getFlag("cardrpg", RECEIPT) === request.id;
  if (wasPaid()) return true;
  const first = validate(request, user);
  if (!first) return false;
  // The embedded ID arbitrates duplicate requests across sessions of the active GM.
  let lock;
  try {
    [lock] = await first.actor.createEmbeddedDocuments("ActiveEffect", [{
      _id: CLAIM, name: "Ally support", disabled: true
    }], { keepId: true });
  } catch (error) {
    if (!error.message.includes(`The _id [${CLAIM}] already exists`)) throw error;
    for (let attempt = 0; attempt < 30; attempt++) {
      if (wasPaid()) return true;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return false;
  }
  if (!lock) return false;
  try {
    const play = validate(request, user);
    if (!play) return false;
    const { actor, ally, step, combat, move, item } = play;
    if (request.stabilize) {
      const [discarded] = await discardCards(actor, [request.cardId]);
      if (!discarded) return false;
      if (!await stabilize(ally)) {
        await moveCards(discarded.parent, deckOf(actor, "actionHand"), [discarded.id]);
        return false;
      }
      if (combat) await spendStamina(actor);
      await actor.setFlag("cardrpg", RECEIPT, request.id);
      return true;
    }
    if (combat) {
      const { paid } = await payActionCards(actor, [{ cardId: request.cardId, half: "secondary" }]);
      if (!paid.includes(request.cardId)) return false;
    }
    if (isAllyShake(step)) {
      if (!await resolveShake(actor, { target: ally, key: step.condition, amount: step.param })) return false;
    } else {
      const received = item ? await passItem(actor, ally, item, combat) : null;
      if (item && !received) return false;
      const escape = foundry.utils.escapeHTML;
      const detail = received
        ? `receives <strong>${escape(received.name)}</strong> in their ${received.system.equipped ? "belt" : "pack"}.`
        : `may immediately <strong>Move ${move}</strong>.`;
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p><strong>${escape(ally.name)}</strong> ${detail}</p></div>`
      });
    }
    await actor.setFlag("cardrpg", RECEIPT, request.id);
    return true;
  } finally {
    await lock.delete();
  }
}

export function registerAllySupportQuery() {
  CONFIG.queries[QUERY] = (request, { user }) => useAllySupport(request, user);
}

/** Apply the selected half on the active GM so allies keep their normal ownership. */
export async function playAllySupport(actor, cardId, step, { stabilizeTarget = null } = {}) {
  const combat = currentCombat();
  const { scene, source, target } = allyInReach(actor, combat) ?? {};
  if (!target || (stabilizeTarget ? target.uuid !== stabilizeTarget || dyingState(target.actor) !== "dying"
    : !(target.actor.system.health?.value > 0))) {
    ui.notifications.warn(stabilizeTarget
      ? "Target one adjacent dying ally on your level." : "Select one adjacent ally on your level.");
    return false;
  }
  const gm = game.users.activeGM;
  if (!gm && !game.user.isGM) {
    ui.notifications.warn("An active GM is needed to resolve this ally’s action.");
    return false;
  }
  const ally = target.actor;
  const request = { id: foundry.utils.randomID(), sceneId: scene.id, sourceId: source.id,
    targetId: target.id, cardId, turn: turn(combat), stabilize: !!stabilizeTarget };
  if (isAllyShake(step)) {
    if (!carries(ally, step.condition)) {
      ui.notifications.warn("Select an adjacent ally with the condition this card shakes off.");
      return false;
    }
    request.duration = duration(ally, step.condition);
  }
  if (isAllyMove(step) && !alliedMoveAmount(ally, step.param)) {
    ui.notifications.warn("That ally cannot Move right now.");
    return false;
  }
  if (isPassItem(step)) {
    const options = passableItems(actor, ally);
    if (!options.length) {
      ui.notifications.warn("Choose an ally who can carry a usable consumable from your belt.");
      return false;
    }
    request.itemId = options.length === 1 ? options[0].id : await foundry.applications.api.DialogV2.wait({
      window: { title: "Pass the Kit" },
      content: "<p>Choose the consumable to pass.</p>",
      buttons: [
        ...options.map(item => ({ action: item.id, label: foundry.utils.escapeHTML(item.name) })),
        { action: "cancel", label: "Cancel", callback: () => null }
      ],
      rejectClose: false
    });
    if (!options.some(item => item.id === request.itemId)) return false;
  }
  try {
    const did = gm && !gm.isSelf
      ? await gm.query(QUERY, request, { timeout: 5000 }) : await useAllySupport(request, game.user);
    if (!did) ui.notifications.warn("The ally action could not be completed. Check the target, hand and turn.");
    return did;
  } catch (error) {
    console.error("Card RPG | Ally support interrupted", error);
    return false;
  }
}
