/**
 * **Which folder a slate is filed in.**  **[BUILT 2026-12-27]**
 *
 * The Items sidebar of a set-up world held every weapon, potion, ring, feature and formula the
 * system makes, loose and side by side, and the Items compendium did the same with its gear. A
 * slate's catalogue entry already says what it is, so it says where it goes too:
 *
 *   Gear / <kind>               weapons, shields, armour, tools, potions, wonders and the rest
 *   Creature gear               what an NPC carries that nobody sells
 *   Natural weapons             claws, bites and breath
 *   Recipes                     the ritual recipes
 *   Features                    the features anybody may hold
 *   Teachings / <school>        features a school teaches
 *   Formulas / <school>         a mind school's spells
 *   Miracles / <god>            a faith's
 *
 * One function for both the compendiums (test/build-packs.mjs) and the world (item-folders.mjs),
 * so a GM finds a thing in the same place in either.
 *
 * Pure: it reads a catalogue entry and imports nothing, so anything may ask it.
 */

/** Gear kinds, in the order a GM looks for them, and what their folder is called. */
export const GEAR_SHELVES = Object.freeze([
  ["Weapon", "Weapons"],
  ["Ammunition", "Ammunition"],
  ["Shield", "Shields"],
  ["Armour", "Armour"],
  ["Implement", "Implements"],
  ["Vessel", "Vessels"],
  ["Tool", "Tools"],
  ["Make", "Make"],
  ["Power", "Power"],
  ["Station", "Station"],
  ["Wonder", "Wonders"],
  ["Relic", "Relics"],
  ["Potion", "Potions"],
  ["Poison", "Poisons"],
  ["Consumable", "Consumables"],
  ["Ward", "Wards"],
  /* [2026-12-29] Ritual Supplies: stands in for what a working lacks, and is not a ward. */
  ["Supplies", "Supplies"],
  ["Standard", "Standards"]
]);

/** Gear whose kind is not on the list above: a new kind lands here rather than nowhere. */
export const OTHER_GEAR = "Other gear";

/** The top-level folders, in order. A sub-folder is sorted by name. */
export const TOP_SHELVES = Object.freeze(["Gear", "Creature gear", "Natural weapons", "Recipes",
  "Features", "Teachings", "Formulas", "Miracles", "Challenges"]);

const gearShelf = new Map(GEAR_SHELVES);

/**
 * The folder path for a catalogue entry (`{ kind, source, definition }`), outermost first, or an
 * empty list for something the system does not file.
 */
export function shelfOf(entry) {
  const def = entry?.definition ?? {};
  switch (entry?.source) {
    case "gear": return ["Gear", gearShelf.get(def.kind) ?? OTHER_GEAR];
    case "npcGear": return ["Creature gear"];
    case "naturalWeapon": return ["Natural weapons"];
    case "ritual": return ["Recipes"];
    case "plainFeature": return ["Features"];
    case "teaching":
      if (entry.kind === "feature") return ["Teachings", def.source || "Other"];
      return [def.pool === "faith" ? "Miracles" : "Formulas", def.source || "Other"];
    default: return [];
  }
}

/** Where a folder sits among its siblings: tops and gear kinds by the lists above, the rest by name. */
export function shelfSort(path) {
  if (path.length === 1) return TOP_SHELVES.indexOf(path[0]) + 1;
  if (path[0] === "Gear") {
    const at = GEAR_SHELVES.findIndex(([, label]) => label === path[1]);
    return at < 0 ? GEAR_SHELVES.length + 1 : at + 1;
  }
  return 0;
}
