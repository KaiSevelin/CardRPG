/**
 * **The GM write relay.**  **[BUILT 2026-12-12]**
 *
 * Measured the day it was built: a Strike resolved from a player's own tab against a goblin the GM
 * owns threw *lacks permission to update ActorDelta* at the first write, and the goblin kept its
 * Health. The resolver writes straight to whatever it touches, and a player owns their character
 * and nothing else on the board, so every action that reached an enemy, a scene region or a token
 * the player did not own failed the same way.
 *
 * **Every document write passes through `CONFIG.DatabaseBackend`, so the relay sits there**, not
 * at the hundreds of call sites in the resolver. Before an operation leaves a player's client it is
 * checked with Foundry's own permission tests (`canUserModify`). If the player may make all of it,
 * nothing changes. If not, and a GM is connected, the operation goes to the active GM's client as
 * plain JSON, the GM runs exactly that operation, and the ids come back. The player then reads the
 * documents out of its own copy of the world, which the server's broadcast has already updated.
 *
 * Resolution, choices and dialogs stay on the player's screen; only the writes move. What runs on
 * the GM's client for a relayed write is the document pipeline -- its `preUpdate` hooks and its
 * token-movement workflow -- which is where those belong for a document the GM owns.
 *
 * **What this trusts.** A relayed write is made with the GM's permissions, so a player at this
 * table can change any of the document types below through the engine or the console. That is the
 * same trust a table gives a player by letting them resolve their own attack against the GM's
 * creature, and the reason the list is a list: users, settings, folders and the world itself are
 * never relayed.
 */

const QUERY = "cardrpg.relay";
const ACTIONS = ["create", "update", "delete"];
const RELAYED = new Set([
  "Actor", "ActorDelta", "Item", "ActiveEffect", "Card", "Cards", "Token", "Region",
  "RegionBehavior", "Combat", "Combatant", "ChatMessage", "Scene", "Wall", "AmbientLight"
]);
const ARRIVAL_WAIT = { tries: 60, gap: 50 };

/** The collection an operation's documents live in, or null when it cannot be named. */
function collectionOf(documentClass, operation) {
  const name = documentClass.documentName;
  try {
    if (operation.parent) return operation.parent.getEmbeddedCollection(name);
    return game.collections?.get(name) ?? documentClass.collection ?? null;
  } catch {
    return null;
  }
}

/**
 * **Does this operation need the GM?** True only when every piece needed to ask is there and at
 * least one document in it is one this user may not write. Anything it cannot work out is left to
 * Foundry, which refuses or allows it exactly as before.
 */
export function needsGM(documentClass, action, operation, user = game.user) {
  if (!user || user.isGM || user !== game.user) return false;
  if (!RELAYED.has(documentClass?.documentName)) return false;
  if (operation?.pack || operation?.cardrpgRelayed) return false;
  const gm = game.users?.activeGM;
  if (!gm || gm.isSelf) return false;

  if (action === "create") {
    return (operation.data ?? []).some(data => {
      try {
        const doc = new documentClass(data instanceof foundry.abstract.DataModel ? data.toObject() : data,
          { parent: operation.parent });
        return !doc.canUserModify(user, "create", data);
      } catch {
        return false;
      }
    });
  }
  const collection = collectionOf(documentClass, operation);
  if (!collection) return false;
  if (action === "update") {
    return (operation.updates ?? []).some(change => {
      const doc = collection.get(change?._id);
      return !!doc && !doc.canUserModify(user, "update", change);
    });
  }
  return (operation.ids ?? []).some(id => {
    const doc = collection.get(id);
    return !!doc && !doc.canUserModify(user, "delete");
  });
}

/** Wait for the broadcast of a relayed write to reach this client. */
async function arrived(test) {
  for (let i = 0; i < ARRIVAL_WAIT.tries; i++) {
    if (test()) return true;
    await new Promise(resolve => setTimeout(resolve, ARRIVAL_WAIT.gap));
  }
  return test();
}

/** Send one operation to the active GM and hand back what the database call would have. */
async function relay(documentClass, action, operation) {
  const { parent, pack, data, updates, ids, ...options } = operation;
  const collection = collectionOf(documentClass, operation);
  /* What a delete returns is the documents as they were, so they are taken before they go. */
  const leaving = action === "delete" ? (ids ?? []).map(id => collection?.get(id)).filter(Boolean) : [];
  const request = JSON.parse(JSON.stringify({
    type: documentClass.documentName, action, parentUuid: parent?.uuid ?? null,
    data: data ?? null, updates: updates ?? null, ids: ids ?? null, options
  }));
  const done = await game.users.activeGM.query(QUERY, request, { timeout: 15000 });
  if (!done?.ok) throw new Error(done?.error ?? `The GM could not ${action} that ${documentClass.documentName}.`);
  if (action === "delete") {
    await arrived(() => done.ids.every(id => !collection?.get(id)));
    return leaving.filter(doc => done.ids.includes(doc.id));
  }
  await arrived(() => done.ids.every(id => !!collection?.get(id)));
  return done.ids.map(id => collection?.get(id)).filter(Boolean);
}

/** On the active GM's client: run the operation a player could not, and say what it made. */
async function perform(request, { user } = {}) {
  if (!game.users?.activeGM?.isSelf) return { ok: false, error: "Not the active GM." };
  if (!user || !RELAYED.has(request?.type) || !ACTIONS.includes(request?.action)) {
    return { ok: false, error: "That write is not one the relay makes." };
  }
  try {
    const documentClass = getDocumentClass(request.type);
    const parent = request.parentUuid ? await fromUuid(request.parentUuid) : null;
    if (request.parentUuid && !parent) return { ok: false, error: `No document ${request.parentUuid}.` };
    const operation = { ...(request.options ?? {}), parent, cardrpgRelayed: user.id };
    let docs = [];
    if (request.action === "create") docs = await documentClass.createDocuments(request.data ?? [], operation);
    else if (request.action === "update") docs = await documentClass.updateDocuments(request.updates ?? [], operation);
    else docs = await documentClass.deleteDocuments(request.ids ?? [], operation);
    return { ok: true, ids: docs.map(doc => doc.id) };
  } catch (err) {
    console.error(`Card RPG | a write relayed for ${user.name} failed`, err);
    /* Named by what it was asked to do, because the player only ever sees the message. */
    const which = (request.ids ?? request.updates?.map(u => u?._id) ?? request.data?.map(d => d?._id ?? "new") ?? [])
      .slice(0, 4).join(",");
    return { ok: false, error: `${err.message} (relayed ${request.action} ${request.type} [${which}]`
      + `${request.parentUuid ? ` in ${request.parentUuid}` : ""})` };
  }
}

/** Install the relay on this client. Called once, at init. */
export function registerWriteRelay() {
  CONFIG.queries[QUERY] = perform;
  const backend = CONFIG.DatabaseBackend;
  for (const action of ACTIONS) {
    const original = backend[action].bind(backend);
    backend[action] = (documentClass, operation, user) =>
      needsGM(documentClass, action, operation, user ?? game.user)
        ? relay(documentClass, action, operation)
        : original(documentClass, operation, user);
  }
}
