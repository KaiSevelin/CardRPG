import { CARDRPG } from "./config.mjs";
import { itemMeets } from "./data/fields.mjs";
import { say as sayLine } from "./chat-result.mjs";

function committedSlot(item) {
  const system = item?.system;
  if (system?.equippedSlot !== undefined) return system.equippedSlot;
  return system?.equipped ? (system.equippedTo || system.slot || "pack") : null;
}

/** Equipment on the Back stays carried until drawn. */
export function usableEquipment(item, slot = committedSlot(item)) {
  return item?.type === "item" && slot != null && !CARDRPG.slots[slot]?.stows;
}

export function equipmentSlots(actor) {
  return new Map((actor.items ?? []).filter(item => item.type === "item")
    .map(item => [item.id, committedSlot(item)]));
}

function slotSize(item, slot) {
  return slot === "hands" && item.system.hands === 2 ? 2 : 1;
}

/** Find legal replacements and the Ready cost for the selected slot. */
export function equipmentOptions(actor, item, to, { slots = equipmentSlots(actor), combat = false, gm = false } = {}) {
  const from = slots.get(item.id) ?? null;
  if (!slots.has(item.id) || (to !== null && !item.system.allowedSlots.includes(to))) {
    return { error: "slot" };
  }
  if (from === to) return { error: "same" };
  /*
   * **A node that refuses a kind of item**  **[RULED 2026-12-13]**: a Duellist carries no shield.
   * Carrying it is allowed -- a pack, a back or a belt is not using it -- and only the hands are
   * refused, which is what *no shield, ever* means at a table. (`usableEquipment` would not do:
   * the pack counts as usable there, and a Duellist may still carry a shield to sell.)
   */
  if (to === "hands") {
    const refused = Object.entries(actor.system.refuses ?? {}).find(([tag]) => itemMeets(item, { tag }));
    if (refused) return { error: "refused", tag: refused[0], by: refused[1] };
  }
  if (combat && (CARDRPG.slots[from]?.worn || CARDRPG.slots[to]?.worn)) return { error: "worn" };
  const canRemove = candidate => gm || !candidate.system.noUnequip;
  if (!canRemove(item) && (to === null || (usableEquipment(item, from) && !usableEquipment(item, to)))) {
    return { error: "bound" };
  }

  const prepaid = CARDRPG.slots[from]?.stows && committedSlot(item) === from;
  const free = prepaid || CARDRPG.slots[to ?? from]?.freeEquip;
  const ready = combat && !free ? 1 : 0;
  const capacity = to === null ? null : actor.system.slotCapacity(to);
  if (capacity == null) return { from, ready, replacements: [null] };

  const here = actor.items.filter(candidate => candidate.id !== item.id && slots.get(candidate.id) === to);
  const used = here.reduce((n, candidate) => n + slotSize(candidate, to), 0);
  const needed = used + slotSize(item, to) - capacity;
  if (needed <= 0) return { from, ready, replacements: [null] };
  const fits = here.filter(candidate => slotSize(candidate, to) >= needed);
  const replacements = fits.filter(canRemove).map(candidate => candidate.id);
  if (!replacements.length) return { error: fits.length ? "bound" : "full" };
  return { from, ready, replacements };
}

/** Recheck staged changes against the current actor, in the order they were selected. */
export function previewEquipment(actor, plans, options = {}) {
  const slots = equipmentSlots(actor);
  let ready = 0;
  for (const { itemId, slot, from, replaceId } of plans) {
    const item = actor.items.get(itemId);
    if (!item || (slots.get(itemId) ?? null) !== from) return { error: "changed" };
    const available = equipmentOptions(actor, item, slot, { ...options, slots });
    if (available.error || !available.replacements.includes(replaceId)) {
      return { error: available.error ?? "changed", tag: available.tag, by: available.by };
    }

    slots.set(itemId, slot);
    if (replaceId) slots.set(replaceId, null);
    ready += available.ready;
  }

  // An outgoing lens or similar lender may reclaim an item during the swap.
  for (const item of actor.items) {
    const lender = actor.items.get(item.system?.lentBy);
    if (lender?.type === "item" && usableEquipment(lender)
      && !usableEquipment(lender, slots.get(lender.id))
      && slots.get(item.id) !== item.system.equippedSlot && slots.get(item.id) != null) {
      return { error: "lender" };
    }
  }
  return { slots, ready };
}

/* -------------------------------------------- */
/*  Reload                                      */
/* -------------------------------------------- */

/*
 * **A reload weapon fires, then needs a ⇄ Ready before it fires again.**  **[RULED 2026-12-12]**
 *
 * *"Ready to reload"* sat on five weapons' text and nothing enforced it, while the simulator has
 * priced every one of them as firing every other turn since 30 October (analysis §14). So:
 *
 * - every reload weapon **starts a fight loaded**, and is loaded again when the fight ends;
 * - a shot **unloads** it, hit or miss, from a card or from a reaction;
 * - a **⇄ Ready** the turn does not spend on equipment **loads** one held weapon;
 * - an unloaded one **cannot shoot**. A creature, which never plays a Ready, spends the Strike its
 *   intent called for on loading instead, which is the same every-other-turn rhythm.
 *
 * Only in a fight. Out of one there is all the time in the world, so nothing here applies.
 */
export const reloads = item => !!item?.system?.reload;

export function inFight(actor) {
  const combat = globalThis.game?.combat;
  if (!actor || !combat?.started) return false;
  return combat.combatants.some(combatant => combatant.actor?.uuid === actor.uuid);
}

export function unloaded(actor, item) {
  return reloads(item) && item.system.loaded === false && inFight(actor);
}

/** The held reload weapons that are empty, which is what a spare Ready can load. */
export function unloadedInHand(actor) {
  return [...(actor?.items ?? [])].filter(item => reloads(item) && item.system.loaded === false
    && item.type === "item" && committedSlot(item) === "hands");
}

export async function spendShot(actor, item) {
  if (!reloads(item) || !inFight(actor) || item.system.loaded === false) return;
  await item.update({ "system.loaded": false });
  /* Which fight a shot was last spent in: Loaded Before the Bell's +2 is the first one's. */
  if (actor.getFlag?.("cardrpg", "firstShot") !== globalThis.game?.combat?.id) {
    await actor.setFlag("cardrpg", "firstShot", globalThis.game.combat.id);
  }
}

/**
 * Load these weapons, and say so when `say` is given: the table should hear a reload happen.
 *
 * **[BUILT 2026-12-29] A reload can take more than one Ready** (`reloadReadies`, the Culverin's
 * two). Each call is one Ready's work on each weapon; `full` is the fight starting or ending, when
 * there is all the time in the world.
 */
export async function loadWeapons(actor, items, { say = "", full = false } = {}) {
  const empty = items.filter(item => reloads(item) && item.system.loaded === false);
  const loaded = [];
  const working = [];
  for (const item of empty) {
    const need = Math.max(1, item.system.reloadReadies ?? 1);
    const progress = (item.system.loadProgress ?? 0) + 1;
    if (full || progress >= need) {
      await item.update({ "system.loaded": true, "system.loadProgress": 0 });
      loaded.push(item);
    } else {
      await item.update({ "system.loadProgress": progress });
      working.push({ item, progress, need });
    }
  }
  if (say && (loaded.length || working.length)) {
    const parts = [];
    if (loaded.length) parts.push(`reloads <em>${loaded.map(item => item.name).join(", ")}</em>`);
    for (const { item, progress, need } of working) {
      parts.push(`works at reloading <em>${item.name}</em> (${progress} of ${need})`);
    }
    await sayLine(actor, `<strong>${actor.name}</strong> ${parts.join(" and ")}${say}.`);
  }
  return loaded;
}

/** Every reload weapon a figure carries, loaded: a fight starts and ends with them so. */
/* -------------------------------------------- */
/*  The quiver                                  */
/* -------------------------------------------- */

/** An arrow or a bolt: what a quiver holds. A ball or a vial is not a shaft. */
export function isShaft(item) {
  const fits = item?.system?.ammoFor;
  return !!item?.system?.isAmmunition && !!(fits?.has?.("bow") || fits?.has?.("crossbow"));
}

/** The worn quiver, if there is one. */
export function wornQuiver(actor) {
  return (actor?.items ?? []).find(i => i.type === "item" && i.system.quiver && i.system.equipped)
    ?? null;
}

/**
 * **A shaft fired from the quiver is kept, to come back.**  **[RULED 2026-12-13]**
 *
 * The piece is still spent -- deleted before it does anything, as core-rules 4 says -- so a
 * fight is fought exactly as it would be without the quiver. What the quiver adds is a note of
 * it, on the quiver, which `returnToQuiver` reads when the fight ends.
 */
export async function keepForQuiver(actor, piece) {
  const quiver = wornQuiver(actor);
  if (!quiver || !isShaft(piece)) return false;
  const data = piece.toObject();
  delete data._id;
  data.system.equipped = false;
  data.system.equippedTo = "";
  const fired = quiver.getFlag("cardrpg", "fired") ?? [];
  await quiver.setFlag("cardrpg", "fired", [...fired, data]);
  return true;
}

/**
 * **And the fight's end puts them back.** Whether or not the quiver is still worn: the shafts went
 * back into it, and taking it off afterwards does not throw them away.
 *
 * @returns {Promise<string[]>} the names that came back.
 */
export async function returnToQuiver(actor) {
  const quivers = (actor?.items ?? []).filter(i => i.type === "item" && i.system.quiver
    && (i.getFlag("cardrpg", "fired") ?? []).length);
  const back = [];
  for (const quiver of quivers) {
    const fired = quiver.getFlag("cardrpg", "fired");
    await quiver.unsetFlag("cardrpg", "fired");
    await actor.createEmbeddedDocuments("Item", fired);
    back.push(...fired.map(d => d.name));
  }
  if (back.length) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p>Back in the quiver: <em>${back.join("</em>, <em>")}</em>.`
        + "</p></div>"
    });
  }
  return back;
}

export async function loadEverything(actor) {
  return loadWeapons(actor, [...(actor?.items ?? [])], { full: true });
}
