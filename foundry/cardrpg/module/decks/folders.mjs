/**
 * **Where the system files the Cards stacks it makes, and what leaves with a character.**
 * **[BUILT 2026-12-21]**
 *
 * A character owns ten stacks and every creature kind five, and none of them were filed, so the
 * Cards sidebar of a world with a party and a bestiary was a few hundred loose entries. Each stack
 * now goes into one of four top-level folders, and an actor's stacks go into a subfolder of their
 * own:
 *
 *   Characters / <name>      the ten a character plays out of
 *   Creatures / <kind>       a kind's intents, and the fate deck its base line shares
 *   Table decks              Twists, Criticals, traps and Wild Magic
 *   Challenge decks          opposition decks a GM builds
 *
 * Folders are found by flag rather than by name, so a GM can rename them.
 *
 * **A character's stacks are deleted with the character.** Only the character's: a stack another
 * actor still points at stays, which is what a duplicated actor does. Creature stacks are shared by
 * every creature of the kind and are never deleted here.
 */

const ns = "cardrpg";

/** The flag every stack the system builds carries: setup.mjs finds an existing stack by it. */
export const STACK_TAG = "cardrpgContent";

export const STACK_GROUPS = Object.freeze({
  characters: "Characters",
  creatures: "Creatures",
  table: "Table decks",
  challenges: "Challenge decks"
});

/** Twists, Criticals, traps and Wild Magic belong to the table rather than to anybody. */
const TABLE_TAGS = new Set(["twist-deck", "twist-discard", "ritual-twist-deck", "ritual-twist-discard",
  "crit-deck", "crit-discard", "trap-deck", "trap-discard", "wild.deck", "wild.discard"]);

/** Creations in flight, so two stacks asking for the same folder at once get one folder. */
const pending = new Map();

function findFolder(group, key = null) {
  return game.folders?.find(f => f.type === "Cards" && f.getFlag(ns, "stackGroup") === group
    && (f.getFlag(ns, "stackKey") ?? null) === key) ?? null;
}

function ensureFolder(group, key, label, parent = null) {
  const found = findFolder(group, key);
  if (found) return Promise.resolve(found);
  const id = group + "/" + (key ?? "");
  if (!pending.has(id)) {
    pending.set(id, Folder.create({
      name: label, type: "Cards", folder: parent?.id ?? null, sorting: "a",
      flags: { [ns]: { stackGroup: group, ...(key ? { stackKey: key } : {}) } }
    }).finally(() => pending.delete(id)));
  }
  return pending.get(id);
}

/**
 * The folder id a new stack goes into, made on first use. `place` is `{ group, key, label }`:
 * with a key the stack goes into that subfolder of the group. Never throws: a stack that cannot
 * be filed is still a stack, and the loose sidebar is the worse problem only by a little.
 */
export async function stackFolder(place = {}) {
  if (!game.user?.isGM || !game.folders) return null;
  const group = place.group in STACK_GROUPS ? place.group : "table";
  try {
    const top = await ensureFolder(group, null, STACK_GROUPS[group]);
    if (!place.key) return top?.id ?? null;
    const sub = await ensureFolder(group, String(place.key), place.label || String(place.key), top);
    return sub?.id ?? null;
  } catch (error) {
    console.warn("Card RPG | could not file a card stack", error);
    return null;
  }
}

/** The part of a stack's name before the dash, which is whose it is. */
const ownerName = stack => String(stack.name ?? "").split(" — ")[0].trim();

/** The slots a creature kind's stacks are tagged with: `<kind>.<slot>` (setup.mjs `creatureDecks`). */
const CREATURE_SLOTS = new Set(["deck", "discard", "intent", "fate", "fateDiscard"]);

/**
 * Where a stack built with this tag belongs. The tag already says whose it is, so `makeCards`
 * needs no second argument for it: `character.<id>.<slot>` is a character's, `warrior.*` the
 * Starter Warrior's, `<kind>.<slot>` a creature kind's, and the rest belong to the table.
 */
export function placeForTag(tag, name = "") {
  tag = String(tag ?? "");
  const owner = String(name).split(" \u2014 ")[0].trim();
  if (tag.startsWith("character.")) return { group: "characters", key: tag.split(".")[1], label: owner };
  if (/^warrior[.-]/.test(tag)) return { group: "characters", key: "warrior", label: "Starter Warrior" };
  if (TABLE_TAGS.has(tag)) return { group: "table" };
  const [kind, slot] = tag.split(/\.(?=[^.]+$)/);
  if (slot && CREATURE_SLOTS.has(slot)) return { group: "creatures", key: kind, label: owner };
  return { group: "table" };
}

/** Where an existing, unfiled stack belongs, or null to leave it alone. */
export function placeOf(stack, actors = game.actors) {
  const tag = stack.getFlag(ns, STACK_TAG);
  if (tag) return placeForTag(tag, stack.name);
  const users = actors.filter(a => Object.values(a.system?.decks ?? {}).includes(stack.id));
  const hero = users.find(a => a.type === "character");
  if (hero) return { group: "characters", key: hero.id, label: hero.name };
  if (users.length || stack.getFlag(ns, "ownDeck")) {
    const kind = users[0]?.system.kind || users[0]?.id || "own";
    return { group: "creatures", key: kind, label: ownerName(stack) };
  }
  if (stack.type === "deck" && stack.cards.size && stack.cards.every(c => c.type === "challenge"))
    return { group: "challenges" };
  return null;
}

/**
 * File every unfiled stack the system recognises. Run once per world from `ready`, and callable
 * as `game.cardrpg.fileStacks()`. A stack the GM has already put in a folder is left where it is.
 */
export async function fileStacks() {
  if (!game.user?.isGM) return 0;
  const updates = [];
  for (const stack of game.cards) {
    if (stack.folder) continue;
    const place = placeOf(stack);
    if (!place) continue;
    const folder = await stackFolder(place);
    if (folder) updates.push({ _id: stack.id, folder });
  }
  if (updates.length) await Cards.updateDocuments(updates);
  return updates.length;
}

/** The stacks a character takes with it: its own, less any another actor still points at. */
export function characterStacks(actor, actors = game.actors) {
  if (actor?.type !== "character") return [];
  const prefix = "character." + actor.id + ".";
  const ids = new Set([...Object.values(actor.system?.decks ?? {}).filter(Boolean),
    ...game.cards.filter(s => String(s.getFlag(ns, STACK_TAG) ?? "").startsWith(prefix)).map(s => s.id)]);
  for (const other of actors) {
    if (other.id === actor.id) continue;
    for (const id of Object.values(other.system?.decks ?? {})) ids.delete(id);
  }
  return [...ids].map(id => game.cards.get(id)).filter(Boolean);
}

/**
 * Delete these stacks if they still exist and no actor points at them, then any subfolder of ours
 * they leave empty. Takes ids rather than the actor, because by the time it runs the actor is gone.
 */
export async function removeStacks(ids) {
  const used = new Set(game.actors.contents.flatMap(a => Object.values(a.system?.decks ?? {})));
  const stacks = ids.map(id => game.cards.get(id)).filter(s => s && !used.has(s.id));
  const folders = new Set(stacks.map(s => s.folder).filter(Boolean));
  // Deleting a stack recalls its cards first, and a recall announces itself in chat unless told
  // not to: a character's ten stacks would otherwise leave ten "cards returned" lines behind.
  if (stacks.length) await Cards.deleteDocuments(stacks.map(s => s.id), { chatNotification: false });
  for (const folder of folders) {
    if (!folder.getFlag(ns, "stackKey") || !game.folders.get(folder.id)) continue;
    if (folder.contents.length || folder.children.length) continue;
    await folder.delete();
  }
  return stacks.length;
}

/**
 * **How long a deleted character's stacks wait before they go.**
 *
 * A routine that deletes a character and then its stacks itself -- the Third Landing builder on a
 * failure, and the live suite's cleanups -- sends that second request the moment the first one
 * returns. Deleting the same stacks from this hook at the same moment makes one of the two
 * requests fail with *does not exist*. The ids are read at once, while the actor can still be
 * read, and the deletion waits; whatever the caller has removed by then is skipped.
 */
export const STACK_CLEANUP_DELAY = 1000;

/** Stack folders, the cleanup that follows a character out, and renames. Called at init. */
export function registerStackFolders() {
  game.settings.register(ns, "stackFoldersFiled", { scope: "world", config: false, type: Number, default: 0 });
  const isActiveGM = () => game.users.activeGM?.isSelf ?? game.user.isGM;
  Hooks.on("deleteActor", (actor, options) => {
    if (actor.type !== "character" || options?.cardrpgKeepStacks || !isActiveGM()) return;
    const ids = characterStacks(actor).map(s => s.id);
    if (!ids.length) return;
    setTimeout(() => removeStacks(ids).catch(error =>
      console.warn("Card RPG | could not remove a deleted character's stacks", error)), STACK_CLEANUP_DELAY);
  });
  Hooks.on("updateActor", (actor, changed) => {
    if (!("name" in (changed ?? {})) || !isActiveGM()) return;
    renameCharacterStacks(actor).catch(error => console.warn("Card RPG | could not rename stacks", error));
  });
  Hooks.once("ready", async () => {
    if (!isActiveGM() || game.settings.get(ns, "stackFoldersFiled") >= 1) return;
    const filed = await fileStacks().catch(error => (console.warn("Card RPG | filing stacks failed", error), -1));
    if (filed < 0) return;
    await game.settings.set(ns, "stackFoldersFiled", 1);
    if (filed) ui.notifications.info("Card RPG: filed " + filed + " card stacks into folders.");
  });
}

/** A renamed character's subfolder and stacks follow the new name. */
export async function renameCharacterStacks(actor) {
  if (actor?.type !== "character") return;
  const folder = findFolder("characters", actor.id);
  if (folder && folder.name !== actor.name) await folder.update({ name: actor.name });
  const prefix = "character." + actor.id + ".";
  const updates = game.cards
    .filter(s => String(s.getFlag(ns, STACK_TAG) ?? "").startsWith(prefix) && s.name.includes(" — "))
    .map(s => ({ _id: s.id, name: actor.name + " — " + s.name.split(" — ").slice(1).join(" — ") }))
    .filter(u => u.name !== game.cards.get(u._id).name);
  if (updates.length) await Cards.updateDocuments(updates);
}
