import { deadIntent, deckOf, payActionCards } from "./decks.mjs";
import { regionContainsPoint } from "./ground.mjs";

const CONFIG_FLAG = "sceneUse";
const RECEIPT_FLAG = "sceneUseReceipt";
const RECEIPT_ID = "CardRPGUseDone00";
const QUERY = "cardrpg.sceneUse";

const combatNow = () => game.combat?.started ? game.combat : null;
const turnOf = combat => combat ? `${combat.round}:${combat.turn}` : null;
const settingsOf = region => region?.getFlag("cardrpg", CONFIG_FLAG);
const receiptOf = region => region?.behaviors.get(RECEIPT_ID)?.getFlag("cardrpg", RECEIPT_FLAG);

function tokenFor(actor, scene, combat) {
  const takingTurn = combat?.combatant?.token;
  if (takingTurn?.parent?.id === scene.id && takingTurn.actor?.uuid === actor.uuid) return takingTurn;
  const tokens = scene.tokens.filter(token => token.actor?.uuid === actor.uuid);
  return tokens.find(token => token.object?.controlled) ?? tokens[0];
}

function within(region, token) {
  if (!token || token.hidden) return false;
  const { x, y, width, height } = token.toObject();
  const size = region.parent.grid.size;
  return regionContainsPoint(region, { x: x + width * size / 2, y: y + height * size / 2 });
}

/** Use the first surviving runner. Conditions that cost a turn do not hand off the job. */
function currentRunner(combat, scene, ids) {
  return ids.find(id => {
    const token = scene.tokens.get(id);
    if (!(token?.actor?.system.health?.value > 0)) return false;
    const combatant = combat.combatants.find(entry => entry.token?.uuid === token.uuid);
    return combatant && !combatant.isDefeated;
  });
}

export function sceneUseTurn(token, combat = combatNow(), round = combat?.round, index = combat?.turn) {
  if (!combat || !(round > 0) || token?.actor?.type !== "npc" || combat.turns[index]?.token?.uuid !== token.uuid) {
    return null;
  }
  const bindings = token.parent.regions.contents.flatMap(region => {
    const config = settingsOf(region);
    return config?.runner?.tokens.includes(token.id) && !receiptOf(region)
      ? [{ id: region.id, revision: config.revision }] : [];
  });
  return bindings.length ? { combat, round, index, bindings } : null;
}

/** Resolve only the turn and destination whose movement or start-of-turn effects just settled. */
export async function finishSceneUseRunner(token, turn, destination = null) {
  if (!token || !turn || !game.user.isGM) return;
  const { combat, round, index, bindings } = turn;
  const scene = token.parent;
  if (!combat.started || combat.round !== round || combat.turn !== index
      || combat.combatant?.token?.uuid !== token.uuid) return;
  const actor = token.actor;
  if (actor?.type !== "npc" || actor.system.noTurn || !(actor.system.health?.value > 0)
      || combat.combatant.isDefeated || deadIntent(actor)) return;

  const position = token.toObject();
  if (destination && (position.x !== destination.x || position.y !== destination.y)) return;
  const size = scene.grid.size;
  const x = position.x + position.width * size / 2;
  const y = position.y + position.height * size / 2;
  for (const { id, revision } of bindings) {
    const region = scene.regions.get(id);
    const config = settingsOf(region);
    if (config?.revision !== revision || receiptOf(region)) continue;
    const { square, tokens } = config.runner;
    if (x < square.x || x >= square.x + size || y < square.y || y >= square.y + size) continue;
    if (currentRunner(combat, scene, tokens) === token.id) await closeSceneUse(region, actor);
  }
}

export function sceneUseOptions(actor) {
  const scene = canvas?.scene;
  if (!scene) return [];
  const regions = scene.regions.filter(settingsOf);
  if (!regions.length) return [];
  const combat = combatNow();
  const token = tokenFor(actor, scene, combat);
  return regions.map(region => {
    const config = settingsOf(region);
    const receipt = receiptOf(region);
    const near = within(region, token);
    const available = !receipt && near && (!combat || combat.combatant?.token?.uuid === token.uuid);
    const status = receipt
      ? receipt.finished ? config[receipt.state] : "Resolving"
      : near ? "Wait for your turn" : "Approach to use";
    return { id: region.id, name: region.name, available, status };
  });
}

/** Use halves with their own item requirement or target retain that printed instruction. */
export function sceneUseStep(card, half) {
  if (card?.type !== "action" || !["primary", "secondary"].includes(half)) return null;
  return card.system[half]?.find(step => step.verb === "use" && !step.targets
    && !step.requires?.tag && !step.requires?.bothHands) ?? null;
}

function authorizedPlay(request, user, region) {
  const scene = region.parent;
  const token = scene.tokens.get(request.tokenId);
  const actor = token?.actor;
  const combat = combatNow();
  if (actor?.type !== "character" || !actor.testUserPermission(user, "OWNER")
      || !within(region, token) || actor.system.noTurn
      || (request.half === "secondary" && (actor.system.noSecondary || actor.system.exhausted))
      || (combat?.id ?? null) !== request.combatId || turnOf(combat) !== request.turn
      || (combat && combat.combatant?.token?.uuid !== token.uuid)) return null;
  const card = deckOf(actor, "actionHand")?.cards.get(request.cardId);
  return sceneUseStep(card, request.half) ? actor : null;
}

/** A fixed-ID embedded document lets Foundry arbitrate simultaneous actions across GM sessions. */
async function claim(region, receipt) {
  try {
    const [made] = await region.createEmbeddedDocuments("RegionBehavior", [{
      _id: RECEIPT_ID, name: "Use outcome", type: "modifyMovementCost", disabled: true,
      system: { difficulties: { walk: 1 } },
      flags: { cardrpg: { [RECEIPT_FLAG]: receipt } }
    }], { keepId: true });
    return made;
  } catch (error) {
    if (error.message.includes(`The _id [${RECEIPT_ID}] already exists`)) return null;
    throw error;
  }
}

async function waitForReceipt(region, id, userId) {
  // Foundry fans a query out to every session of the elected GM. Another session may be paying it.
  for (let attempt = 0; attempt < 50; attempt++) {
    const receipt = receiptOf(region);
    if (receipt && (receipt.id !== id || receipt.userId !== userId)) return false;
    if (receipt?.finished) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

async function useOnce(request, user) {
  if (!user || game.users.activeGM?.id !== game.user.id) return false;
  const region = game.scenes.get(request?.sceneId)?.regions.get(request.regionId);
  const config = settingsOf(region);
  if (!config || request.revision !== config.revision || typeof request.id !== "string") return false;
  const previous = receiptOf(region);
  if (previous?.id === request.id && previous.userId === user.id) {
    return waitForReceipt(region, request.id, user.id);
  }
  if (previous || !authorizedPlay(request, user, region)) return false;

  const receipt = { state: "used", id: request.id, userId: user.id, finished: false };
  const marker = await claim(region, receipt);
  if (!marker) return waitForReceipt(region, request.id, user.id);

  const actor = authorizedPlay(request, user, region);
  if (!actor || settingsOf(region)?.revision !== request.revision) {
    await marker.delete();
    return false;
  }
  if (request.combatId) {
    const hand = deckOf(actor, "actionHand");
    try {
      const { paid } = await payActionCards(actor, [{ cardId: request.cardId, half: request.half }]);
      if (!paid.includes(request.cardId)) {
        await marker.delete();
        return false;
      }
    } catch (error) {
      // If the card already moved, keep the receipt reserved for GM review rather than charge twice.
      if (hand.cards.has(request.cardId)) await marker.delete();
      throw error;
    }
  }
  await marker.setFlag("cardrpg", RECEIPT_FLAG, { ...receipt, finished: true });
  await announce(region, config.used, actor);
  return true;
}

async function announce(region, label, actor = null) {
  const escape = foundry.utils.escapeHTML;
  await ChatMessage.create({
    ...(actor ? { speaker: ChatMessage.getSpeaker({ actor }) } : {}),
    content: `<div class="cardrpg"><p><strong>${escape(region.name)}</strong> · ${escape(label)}`
      + `${actor ? ` (${escape(actor.name)})` : ""}</p></div>`
  });
}

export function registerSceneUseQuery() {
  CONFIG.queries[QUERY] = (request, { user }) => useOnce(request, user);
}

export async function playSceneUse(actor, regionId, { cardId, half }) {
  const scene = canvas?.scene;
  const combat = combatNow();
  const token = scene && tokenFor(actor, scene, combat);
  const region = scene?.regions.get(regionId);
  const config = settingsOf(region);
  const gm = game.users.activeGM;
  if (!token || !config || !gm || receiptOf(region) || !within(region, token)) return false;
  const request = {
    id: foundry.utils.randomID(), sceneId: scene.id, regionId, revision: config.revision,
    tokenId: token.id, cardId, half, combatId: combat?.id ?? null, turn: turnOf(combat)
  };
  try {
    return gm.isSelf ? await useOnce(request, game.user) : await gm.query(QUERY, request, { timeout: 5000 });
  } catch (error) {
    console.error("Card RPG | scene Use interrupted", error);
    return receiptOf(region)?.id === request.id && receiptOf(region)?.finished === true;
  }
}

export async function configureSceneUse(region, { used = "Used", closed = "Closed", runner = null } = {}) {
  if (!game.user.isGM || receiptOf(region)) return false;
  if (runner && (!Array.isArray(runner.tokens) || !runner.tokens.length
    || runner.tokens.some(id => region.parent.tokens.get(id)?.actor?.type !== "npc")
    || !Number.isFinite(runner.square?.x) || !Number.isFinite(runner.square?.y))) {
    throw new Error("Choose runner tokens on this scene and a grid square for the signal.");
  }
  await region.setFlag("cardrpg", CONFIG_FLAG, { used, closed, runner, revision: foundry.utils.randomID() });
  return true;
}

export async function closeSceneUse(region, actor = null) {
  if (!game.user.isGM || !settingsOf(region) || receiptOf(region)) return false;
  if (!await claim(region, { state: "closed", id: foundry.utils.randomID(), finished: true })) return false;
  await announce(region, settingsOf(region).closed, actor);
  return true;
}

export async function resetSceneUse(region) {
  const config = settingsOf(region);
  const receipt = receiptOf(region);
  if (!game.user.isGM || !config || receipt?.finished === false) return false;
  if (!receipt) return true;
  await region.setFlag("cardrpg", CONFIG_FLAG,
    { ...config, revision: foundry.utils.randomID() });
  if (receiptOf(region)?.id === receipt.id) await region.behaviors.get(RECEIPT_ID).delete();
  return true;
}
