const LOCK_ID = "CardRPGAdvLock00";
const LOCK = "advancementLock";
const REVISION = "advancementRevision";

export function advancementTime() {
  return game.time?.serverTime ?? Date.now();
}

function lockOwner(actor) {
  // An unlinked token can still use the base character's card stacks.
  return actor.token?.baseActor ?? actor;
}

function storedLock(actor) {
  return actor.effects.get(LOCK_ID);
}

function marker(effect) {
  return effect?.getFlag("cardrpg", LOCK);
}

async function serverActor(actor) {
  const documentClass = actor.constructor;
  const [stored] = await documentClass.database.get(documentClass, { query: { _id: actor.id } }, game.user);
  return stored;
}

function revisionMatches(local, stored) {
  return stored && JSON.stringify(local.system.nodes) === JSON.stringify(stored.system.nodes)
    && ["advancement", "prunedCards", REVISION].every(key =>
      JSON.stringify(local.getFlag("cardrpg", key)) === JSON.stringify(stored.getFlag("cardrpg", key)));
}

function message(key) {
  return game.i18n.localize(`CARDRPG.Level.${key}`);
}

export function registerAdvancementLockHooks() {
  Hooks.on("preCreateActor", actor => {
    // Work on the new actor's embedded source. Applying an effects update would merge the array.
    for (const effect of actor.effects.contents) {
      if (marker(effect)?.token) actor.effects.delete(effect.id);
    }
  });
}

/** Serialize advancement with a fixed-ID embedded document, whose uniqueness Foundry enforces. */
export async function withAdvancementLock(actor, context, fallback, work) {
  const owner = lockOwner(actor);
  const busy = effect => {
    const expires = marker(effect)?.expires;
    context.notice("warn", message(expires <= advancementTime() ? "AdvancementLockExpired" : "AdvancementBusy"));
    return fallback;
  };
  context.check();
  const existing = storedLock(owner);
  if (existing) return busy(existing);

  const token = foundry.utils.randomID();
  const { expires } = context;
  let claim;
  try {
    [claim] = await owner.createEmbeddedDocuments("ActiveEffect", [{
      _id: LOCK_ID,
      name: message("AdvancementLockName"),
      disabled: true,
      transfer: false,
      showIcon: 0,
      flags: { cardrpg: { [LOCK]: { token, expires } } }
    }], { keepId: true, noHook: true });
  } catch (error) {
    if (error.message.includes(`The _id [${LOCK_ID}] already exists within the parent collection`)) {
      return busy(storedLock(owner));
    }
    throw error;
  }
  if (claim?.id !== LOCK_ID || marker(claim)?.token !== token) {
    throw new Error(message("AdvancementInterrupted"));
  }

  let started = false;
  try {
    // Socket broadcasts can still be applying from the previous holder. Compare the authoritative
    // advancement state before using this session's actor and card documents.
    if (owner.constructor.database) {
      const current = await serverActor(owner);
      if (!revisionMatches(owner, current) || marker(storedLock(current))?.token !== token) {
        context.notice("warn", message("AdvancementOutOfDate"));
        return fallback;
      }
    }
    context.check();
    started = true;
    return await work();
  } finally {
    // Finish any outstanding mutation before releasing, even if the request itself has expired.
    // A failed revision or release leaves the lock in place for explicit GM recovery.
    try {
      if (started) await owner.setFlag("cardrpg", REVISION, token);
      if (marker(storedLock(owner))?.token !== token) throw new Error("Advancement lock changed");
      const released = await owner.deleteEmbeddedDocuments("ActiveEffect", [LOCK_ID], { noHook: true });
      if (!released.length) throw new Error("Advancement lock was not released");
    } catch (error) {
      throw new Error(message("AdvancementReleaseFailed"), { cause: error });
    }
  }
}

/** Recover a lock only after its executor has stopped. Automatic expiry cannot cancel a sent write. */
export async function clearAdvancementLock(actor) {
  if (!game.user.isGM || game.users?.activeGM?.id !== game.user.id || actor?.type !== "character") return false;
  const owner = lockOwner(actor);
  const abandoned = marker(storedLock(owner));
  if (!abandoned || !Number.isFinite(abandoned.expires) || advancementTime() < abandoned.expires) return false;
  const confirmed = await foundry.applications.api.DialogV2.confirm({
    window: { title: message("AdvancementLockClearTitle") },
    content: `<p>${message("AdvancementLockClearBody")}</p>`,
    defaultYes: false
  });
  if (!confirmed || game.users?.activeGM?.id !== game.user.id) return false;

  const stored = await serverActor(owner);
  if (!stored || marker(storedLock(stored))?.token !== abandoned.token
    || marker(storedLock(owner))?.token !== abandoned.token) return false;
  await owner.setFlag("cardrpg", REVISION, foundry.utils.randomID());
  const released = await owner.deleteEmbeddedDocuments("ActiveEffect", [LOCK_ID], { noHook: true });
  return released.length === 1;
}
