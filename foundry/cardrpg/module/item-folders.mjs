/**
 * **The world's Items, in folders.**  **[BUILT 2026-12-27]**
 *
 * Setup makes a world Item for every piece of gear, feature and formula so a GM can drag it onto
 * a sheet, and the sidebar showed them as one long mixed list. Each now goes into the folder
 * `shelfOf` names (shelves.mjs), and a challenge the GM writes goes into *Challenges*.
 *
 * Folders are found by flag rather than by name, so a GM can rename them. An Item a GM has already
 * put in a folder is never moved, and a challenge in play (a run's working copy) is left loose: it
 * is gone again when the run ends.
 */
import { contentEntry, contentEntryById } from "./catalogue.mjs";
import { shelfOf, shelfSort } from "./shelves.mjs";

const ns = "cardrpg";

/** Creations in flight, so two Items asking for the same folder at once get one folder. */
const pending = new Map();

const findFolder = key => game.folders?.find(f => f.type === "Item" && f.getFlag(ns, "shelf") === key) ?? null;

function ensureFolder(path) {
  const key = path.join("/");
  const found = findFolder(key);
  if (found) return Promise.resolve(found);
  if (!pending.has(key)) {
    pending.set(key, (async () => {
      const parent = path.length > 1 ? await ensureFolder(path.slice(0, -1)) : null;
      return Folder.create({
        name: path.at(-1), type: "Item", folder: parent?.id ?? null,
        sorting: path.length === 1 || path[0] === "Gear" ? "m" : "a", sort: shelfSort(path),
        flags: { [ns]: { shelf: key } }
      });
    })().finally(() => pending.delete(key)));
  }
  return pending.get(key);
}

/**
 * The folder id for this path, made on first use, or null. Never throws: an Item that cannot be
 * filed is still an Item.
 */
export async function itemFolder(path) {
  if (!game.user?.isGM || !game.folders || !path?.length) return null;
  try {
    return (await ensureFolder(path))?.id ?? null;
  } catch (error) {
    console.warn("Card RPG | could not file an Item", error);
    return null;
  }
}

/** Where a world Item belongs, or an empty list to leave it alone. */
export function shelfOfItem(item) {
  if (item?.type === "challenge") {
    return item.getFlag?.(ns, "runId") ? [] : ["Challenges"];
  }
  const saved = contentEntryById(item?.getFlag?.(ns, "catalogueId"));
  if (saved) return shelfOf(saved);
  /*
   * Setup's own tag, `<type>.<name>`, names what the catalogue calls it, which a renamed Item no
   * longer does (*Might Mastery* reads *Hard Hands*). One dragged out of a compendium has neither,
   * and is known by its name. Signatures are looked up last: they live in a pack of their own.
   */
  const tag = item?.getFlag?.(ns, "cardrpgContent");
  const name = typeof tag === "string" && tag.startsWith(`${item.type}.`) ? tag.slice(item.type.length + 1) : item?.name;
  const sources = SOURCES[item?.type] ?? [];
  const entry = sources.map(source => contentEntry(item.type, name, { source })).find(Boolean);
  return shelfOf(entry);
}

/** Where each Item type is looked for, in order. */
const SOURCES = {
  item: ["gear", "npcGear", "naturalWeapon", "ritual"],
  feature: ["plainFeature", "teaching"],
  spell: ["teaching"]
};

/**
 * File every loose world Item the system recognises. Run once per world from `ready`, and
 * callable as `game.cardrpg.fileItems()`.
 */
export async function fileItems() {
  if (!game.user?.isGM) return 0;
  const updates = [];
  for (const item of game.items) {
    if (item.folder) continue;
    const folder = await itemFolder(shelfOfItem(item));
    if (folder) updates.push({ _id: item.id, folder });
  }
  if (updates.length) await Item.updateDocuments(updates);
  return updates.length;
}

/** The one-time filing of a world set up before Items had folders. Called at init. */
export function registerItemFolders() {
  game.settings.register(ns, "itemFoldersFiled", { scope: "world", config: false, type: Number, default: 0 });
  Hooks.once("ready", async () => {
    const isActiveGM = game.users.activeGM?.isSelf ?? game.user.isGM;
    if (!isActiveGM || game.settings.get(ns, "itemFoldersFiled") >= 1) return;
    const filed = await fileItems().catch(error => (console.warn("Card RPG | filing Items failed", error), -1));
    if (filed < 0) return;
    await game.settings.set(ns, "itemFoldersFiled", 1);
    if (filed) ui.notifications.info("Card RPG: filed " + filed + " Items into folders.");
  });
}
