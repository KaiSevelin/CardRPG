/**
 * **A character is a linked token, and a spell dropped without room goes into the book.**
 * **[CHANGED 2026-12-28]**
 *
 * A character is made linked, and its token is placed linked: challenges, saves, the tray's GM
 * queries and the board all name a character by id, so a character is one actor.
 */
export function registerCharacterLinks() {
  Hooks.on("preCreateActor", actor => {
    if (actor.type === "character" && !actor.prototypeToken?.actorLink) {
      actor.updateSource({ "prototypeToken.actorLink": true });
    }
  });
  Hooks.on("preCreateToken", token => {
    if (token.actor?.type === "character" && !token.actorLink) token.updateSource({ actorLink: true });
  });
  /*
   * **A spell dropped on prepared without room goes into the book.**  [FIXED 2026-12-24]
   * Preparing from the sheet checks the free slots, but a spell dragged from another sheet or a
   * compendium came with `prepared` already set and nothing asked; the sheet then read *1 of 0
   * slots*. Only a drop onto the sheet is checked (`cardrpgDrop`, sheets.mjs): code that writes a
   * prepared spell means it. A ritual costs no slot and is left alone.
   */
  Hooks.on("preCreateItem", (item, data, options, userId) => {
    const actor = item.parent;
    if (!options?.cardrpgDrop) return;
    if (item.type !== "spell" || !actor || actor.type !== "character" || !item.system.prepared) return;
    if (item.system.outsideBudget) return;
    const cost = (item.system.strength ?? 0) * (item.system.copies ?? 1);
    if (cost <= (actor.system.spellSlots?.free ?? 0)) return;
    item.updateSource({ "system.prepared": false, "system.copies": 1, "system.copiesUsed": 0 });
    if (userId === game.user.id) {
      ui.notifications?.info(`${item.name} went into ${actor.name}'s book: no free slot to prepare it in.`);
    }
  });
}
