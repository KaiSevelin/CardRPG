import { advancementTime } from "./advancement-lock.mjs";

const ADVANCEMENT = "cardrpg.advancement";
const GM_SESSION = "cardrpg.advancementGM";
const CHOICE = "cardrpg.advancementChoice";
const TIMEOUT = 180_000;
const pending = new Map();
let offlineSession;

function activeGM() {
  if (game.users) return game.users.activeGM;
  return game.user.isGM ? game.user : null;
}

function browserSession() {
  return game.socket?.id ?? (offlineSession ??= foundry.utils.randomID());
}

function isActiveGM() {
  const gm = activeGM();
  return !!gm && gm.id === game.user.id && game.user.isGM;
}

function failure(operation) {
  return operation === "repair" ? null : false;
}

function warn(key) {
  ui.notifications?.warn(game.i18n.localize(key));
}

function permitted(user, actor, operation) {
  return actor?.type === "character" && !actor.pack
    && (user.isGM || (operation !== "repair" && actor.testUserPermission(user, "OWNER")));
}

async function prompt(config, field, expires = Infinity) {
  let timer;
  try {
    return await foundry.applications.api.DialogV2.prompt({
      ...config,
      ok: { ...config.ok, callback: (_event, button) => button.form.elements[field].value },
      rejectClose: false,
      render(_event, dialog) {
        if (!Number.isFinite(expires)) return;
        clearTimeout(timer);
        timer = setTimeout(() => dialog.close(), Math.max(0, expires - advancementTime()));
      }
    });
  } finally {
    clearTimeout(timer);
  }
}

export const localAdvancement = {
  choose: prompt,
  notice: (level, message) => ui.notifications?.[level](message)
};

function current(actor, user, operation, expires, gmSession) {
  if (!isActiveGM() || browserSession() !== gmSession
    || user.active === false || advancementTime() >= expires || !permitted(user, actor, operation)) {
    throw new Error(game.i18n.localize("CARDRPG.Level.AdvancementInterrupted"));
  }
}

async function abstain(timeout) {
  // Foundry fans out to a user's sessions and accepts the first reply.
  if (Number.isFinite(timeout)) {
    await new Promise(resolve => setTimeout(resolve, Math.min(timeout, TIMEOUT)));
  }
  return null;
}

async function askUser(user, name, data, expires) {
  const timeout = expires - advancementTime();
  if (timeout <= 0) throw new Error("Advancement request expired");

  // A disconnect before the server finds a recipient socket may produce no acknowledgement.
  let timer;
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Advancement request expired")), timeout);
    });
    return await Promise.race([user.query(name, data, { timeout }), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

/** Route writes to the active GM and keep that request's dialogs in the operator's browser. */
export async function requestAdvancement(actor, operation, nodeId, execute) {
  if (!permitted(game.user, actor, operation)) return failure(operation);
  const gm = activeGM();
  if (!gm) {
    warn("CARDRPG.Level.AdvancementNeedsGM");
    return failure(operation);
  }
  const expires = advancementTime() + TIMEOUT;
  if (gm.id === game.user.id) {
    const gmSession = browserSession();
    return execute(actor, operation, nodeId, {
      ...localAdvancement,
      expires,
      choose: (config, field) => prompt(config, field, expires),
      check: () => current(actor, game.user, operation, expires, gmSession)
    });
  }
  if (game.user.hasPermission && !game.user.hasPermission("QUERY_USER")) {
    warn("CARDRPG.Level.AdvancementNeedsQuery");
    return failure(operation);
  }

  const id = foundry.utils.randomID();
  try {
    const gmSession = await askUser(gm, GM_SESSION, {}, expires);
    if (typeof gmSession !== "string" || !gmSession) throw new Error("No active GM session");
    pending.set(id, { gm: gm.id, gmSession, requester: game.user.id, expires });
    const reply = await askUser(gm, ADVANCEMENT, {
      id, operation, actorUuid: actor.uuid, nodeId, expires, gmSession
    }, expires);
    for (const { level, message } of reply.notices) {
      ui.notifications?.[level](message);
    }
    return reply.value;
  } catch {
    warn("CARDRPG.Level.AdvancementInterrupted");
    return failure(operation);
  } finally {
    pending.delete(id);
  }
}

export function registerAdvancementHandlers(execute) {
  CONFIG.queries[GM_SESSION] = (_request, { user }) => user && isActiveGM() ? browserSession() : null;

  CONFIG.queries[ADVANCEMENT] = async (request, { user, timeout }) => {
    const { id, operation, actorUuid, nodeId, expires, gmSession } = request ?? {};
    const rejected = { value: failure(operation), notices: [] };
    if (typeof gmSession === "string" && gmSession !== browserSession()) return abstain(timeout);
    if (!user || !isActiveGM() || typeof gmSession !== "string"
      || typeof id !== "string" || typeof actorUuid !== "string"
      || !["take", "prune", "repair"].includes(operation)
      || (operation === "take" && typeof nodeId !== "string")
      || !Number.isFinite(expires) || advancementTime() >= expires) return rejected;

    const actor = await fromUuid(actorUuid);
    if (!permitted(user, actor, operation)) return rejected;
    const deadline = Math.min(expires, advancementTime() + TIMEOUT);
    const notices = [];
    const check = () => current(actor, user, operation, deadline, gmSession);
    const value = await execute(actor, operation, nodeId, {
      expires: deadline,
      check,
      notice: (level, message) => notices.push({ level, message }),
      async choose(config, field) {
        check();
        const answer = await askUser(user, CHOICE, { id, config, field, gmSession }, deadline);
        check();
        return answer;
      }
    });
    return { value, notices };
  };

  CONFIG.queries[CHOICE] = async ({ id, config, field, gmSession } = {}, { user, timeout }) => {
    if (!user?.isGM || activeGM()?.id !== user.id) return null;
    const request = pending.get(id);
    if (!request || request.requester !== game.user.id) return abstain(timeout);
    if (request.gm !== user.id || request.gmSession !== gmSession || advancementTime() >= request.expires) return null;
    return prompt(config, field, request.expires);
  };
}
