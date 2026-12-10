import { CARDRPG } from "./config.mjs";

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
      return { error: available.error ?? "changed" };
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
