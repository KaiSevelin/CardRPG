/**
 * **What a slate lends you while it counts, and takes back when it stops.**  [BUILT 2026-12-02]
 *
 * A ring of strength that makes you Strong while it is on your finger; a sword that calls a crown
 * and puts it on your head. Both of those are **documents**, not numbers -- and that is the whole
 * reason this is a module rather than a field. `grants` is arithmetic: five numbers summed over a
 * pile of slates, derived fresh on every read, with nothing to create and nothing to clean up.
 * A feature is not a number. It is an Item embedded in the Actor, created once, and the hard half
 * of lending one is **giving it back**.
 *
 * **The levelling graph has had the creating half for a year and says out loud that it has no
 * other half.** `#onDropNode`'s own comment: *a card or a slate the node handed over is a
 * document, created once, so removing the node leaves it behind. That is stated rather than
 * guessed at.* This module is that missing half, built for items first because an item comes off.
 *
 * **Three rules, and each one was a decision rather than an implementation detail.**
 *
 * 1. **What counts is `slateCounts`, unchanged.** *A feature is simply true, an item has to be
 *    equipped, a spell does its work when cast.* The hook asks that function rather than reading
 *    the flag it was handed, so there is one answer to *is this slate in play* and lending obeys
 *    the same one the grant sum does.
 * 2. **Already there is left alone.** A ring of strength lends nothing to somebody who is already
 *    Strong, and -- this is the part that matters -- it therefore **takes nothing away** when it
 *    comes off, because it never wrote the provenance. The alternative is a ring that quietly
 *    deletes a feature you levelled into.
 * 3. **What it lent, it reclaims; nothing else.** `lentBy` holds the lending slate's id, so taking
 *    the ring off removes the feature the ring made and not a second copy somebody earned. The same
 *    shape `liftInjury` uses to pull back the Wound cards an injury dealt, which is the only other
 *    reversible grant in the game.
 *
 * **It is the initiating client that writes, not the GM's.** Every mutating hook in `combat.mjs`
 * guards with `game.user.isGM`, because a round is the GM's to advance. An item is its owner's to
 * put on, and a player equipping a ring with no GM logged in should still become Strong -- so the
 * guard here is `userId === game.user.id`, which fires on exactly one client whoever that is.
 * Without a guard of some kind, three browsers would each create the feature.
 */

import { CARDRPG } from "./config.mjs";
import { slateCounts } from "./grants.mjs";
import { slateByName, slateFieldsOf } from "./graph.mjs";
import { slateData } from "./setup.mjs";

/* -------------------------------------------- */

/** The slates this one has lent, wherever they sit on the actor. */
export function lentFrom(actor, slate) {
  return (actor?.items ?? []).filter(i => i.system?.lentBy && i.system.lentBy === slate?.id);
}

/**
 * **Put the crown on**, which is the one lend that has to argue with a slot.
 *
 * `onFull` is the entry's own, because the answer is not general: a sword that calls a crown should
 * displace a hat, and a ring that lends a second ring should not quietly take off the one you chose.
 * So the content says which, and `refuse` is the default -- the lent item still arrives, it simply
 * arrives in the pack, where the player can decide.
 *
 * A capacity of `null` is the pack's, which has none, so there is nothing to be full of.
 */
async function wear(actor, doc, onFull) {
  const slot = doc.system.slot;
  const capacity = actor.system.slotCapacity?.(slot) ?? null;
  const standing = (actor.items ?? []).filter(i =>
    i.type === "item" && i.id !== doc.id && i.system.equipped && i.system.equippedSlot === slot);

  if (capacity !== null && standing.length >= capacity) {
    if (onFull !== "displace") {
      ui.notifications?.info(game.i18n.format("CARDRPG.Lend.SlotFull",
        { name: doc.name, slot: game.i18n.localize(CARDRPG.slots[slot]?.label ?? slot) }));
      return false;
    }
    /* The first in the slot, which is the order the sheet shows and therefore the one a player
     * would predict. Nothing is deleted: it comes off and goes back to being carried. */
    await standing[0].update({ "system.equipped": false, "system.equippedTo": "" });
  }
  await doc.update({ "system.equipped": true, "system.equippedTo": slot });
  return true;
}

/**
 * Lend everything this slate names that is not already there.
 *
 * @returns {Promise<object[]>} the documents it created, which is what the chat line counts.
 */
export async function lend(actor, slate) {
  const wants = slate?.system?.lends ?? [];
  if (!actor?.createEmbeddedDocuments || !wants.length) return [];

  const made = [];
  for (const entry of wants) {
    if (!entry?.name) continue;
    /* Rule 2. By NAME and not by provenance: being Strong is being Strong, however you got there. */
    if (actor.items.some(i => i.name === entry.name)) continue;
    const def = slateByName(entry.name);
    if (!def) {
      ui.notifications?.warn(game.i18n.format("CARDRPG.Lend.NoSlate",
        { name: entry.name, from: slate.name }));
      continue;
    }
    const [doc] = await actor.createEmbeddedDocuments("Item",
      [slateData({ ...slateFieldsOf(def), lentBy: slate.id }, entry.kind || "feature")]);
    if (!doc) continue;
    made.push(doc);
    if (entry.equip && doc.type === "item") await wear(actor, doc, entry.onFull);
  }
  return made;
}

/**
 * Take back everything this slate lent.
 *
 * Deleted rather than unequipped, which is the ruling: *a granted card is deleted when it comes
 * off.* A lent feature left behind unequipped would be a feature you still have, and a lent item
 * left in the pack is an item you can put back on without the thing that called it.
 */
export async function reclaim(actor, slate) {
  const mine = lentFrom(actor, slate);
  if (!mine.length) return 0;
  await actor.deleteEmbeddedDocuments("Item", mine.map(i => i.id));
  return mine.length;
}

/* -------------------------------------------- */

/**
 * **One hook on the document and not four on the buttons.**
 *
 * `system.equipped` is written from four places in two files -- once on the character sheet and
 * three times in the tray -- so a lend hanging off the sheet's own action would miss three paths
 * and every macro. The document is the one place every path goes through, which is the same
 * argument `combat.mjs` makes for watching `updateActor` rather than the health input.
 *
 * `deleteItem` as well, because a ring that is destroyed has also come off.
 */
export function registerLendingHooks() {
  Hooks.on("updateItem", async (item, changed, options, userId) => {
    if (userId !== game.user.id) return;
    if (changed?.system?.equipped === undefined) return;
    const actor = item.actor;
    if (!actor || !(item.system?.lends?.length)) return;
    if (slateCounts(item)) await lend(actor, item);
    else await reclaim(actor, item);
  });

  Hooks.on("deleteItem", async (item, options, userId) => {
    if (userId !== game.user.id) return;
    const actor = item.actor;
    if (!actor || !(item.system?.lends?.length)) return;
    await reclaim(actor, item);
  });
}
