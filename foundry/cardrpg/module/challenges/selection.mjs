import { collectSkillBonuses, conditionSway } from "../resolve.mjs";
import { available, deckOf, isReserved } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { optionsFor, selectHalf } from "./play.mjs";
import { requireRule } from "./rules.mjs";
import { extensionFor } from "../extended-group.mjs";

/*
 * **What a skill play is made of, checked the same way on the player's tray and the GM's side.**
 *
 * The halves come off cards in hand. Features are not choices: they apply whenever their approach
 * is played, so the tray lays them in the stack by itself.
 *
 * **[RULED 2026-12-25] An item helps through its bonus group, and there is no other kind.** It used
 * to be a *tool* or *worn gear*: a tool picked by hand at its full number, worn gear laid in by
 * itself and capped at +1, and four items made tools by a list of names because their group said
 * otherwise. Now any item with an approach line can help, **one item per bonus group for the whole
 * attempt**, and it adds what it prints. An item whose line names no situation (*Might +1*) is laid
 * in by itself, best of its group, and can be taken out; one that names a situation (*Shadow +1,
 * locks and mechanisms*) is the player's to add, because only the table knows whether this is a lock.
 */
export const hand = actor => optionsFor(available(deckOf(actor,"skillHand")).filter(c=>c.type==="skill" && !isReserved(c)));
/** The bonus group an item competes in. An item with none is a group of its own. */
export const groupOf = item => item?.system?.group || "item:" + (item?.id ?? "");
/** [RULED 2026-12-26] *Lost Fingers*: an injury that takes tools leaves the Tool group nothing to add. */
export const toolless = actor => !!actor?.items?.some?.(s => s.type==="injury" && s.system.takes?.tools);
/* In use (worn, held, on the belt), or carried in the pack it lives in: a rope is used out of a pack. */
const usableItem = i => i?.type==="item" && !!i.system.bonus?.approach
  && (usableEquipment(i) || i.system.slot==="pack" && !!i.parent)
  && !(i.system.group==="tool" && toolless(i.parent))
  /* [RULED 2026-12-28] Broken by a Gear Twist: nothing until it is repaired or replaced. */
  && !i.system.broken;
/* [RULED 2027-01-01] A feature whose bonus names a situation (*Empty Hands*) helps the way a
 * situational item does: the player adds it, because only the table knows the situation. */
const situationalFeature = i => i?.type==="feature" && !!i.system.bonus?.approach && !!i.system.bonus?.value
  && !!String(i.system.bonus?.situation ?? "").trim() && !i.system.drained;
/* And one that wants a hand empty helps only while one is. */
const handReady = i => !i.system.bonus?.freeHand || (i.parent?.system?.handsFree ?? 0) >= 1;
const usable = i => (usableItem(i) || situationalFeature(i)) && handReady(i);
/** An item that can help a check or a save. */
export const helpsCheck = usable;
/** No situation on its line, so it applies wherever its approach does. */
export const generalItem = i => usable(i) && !String(i.system.bonus?.situation ?? "").trim();
const reaches = (i, approaches) => i.system.bonus.approach==="any" || approaches.includes(i.system.bonus.approach);
/*
 * **[BUILT 2026-12-27] Or two of a group**, where an extended group the actor holds admits the pair
 * for the approach being helped (extended-group.mjs). Only real groups extend: an item with none is
 * a group of its own already.
 */
const useOf = (item, approaches = []) => item?.system?.bonus?.approach === "any"
  ? approaches[0] ?? "" : item?.system?.bonus?.approach ?? "";
const pairs = (actor, a, b, approaches) => !!a?.system?.group && a.system.group === b?.system?.group
  && !!extensionFor(actor, a.system.group, useOf(b, approaches), [a, b]);

/**
 * **What the tray lays in by itself**: for each group, the best general item that reaches a played
 * approach -- unless the player took it out, or put another item of that group in by hand.
 */
export function suggestedItems(actor, approaches, { chosen = [], removed = [] } = {}) {
  const filled = new Set(chosen.map(id => actor.items.get(id)).filter(Boolean).map(groupOf));
  const best = new Map();
  const ranked = [...actor.items].filter(item => generalItem(item) && !removed.includes(item.id)
    && reaches(item, approaches) && !filled.has(groupOf(item)))
    .sort((a, b) => (b.system.bonus.value ?? 0) - (a.system.bonus.value ?? 0));
  for (const item of ranked) {
    const g = groupOf(item);
    const held = best.get(g) ?? [];
    if (!held.length || (held.length === 1 && pairs(actor, held[0], item, approaches))) best.set(g, [...held, item]);
  }
  return [...best.values()].flat().map(item => item.id);
}

/** The groups a set of one actor's items fills. */
export const groupsOf = (actor, ids = []) => new Set(ids.map(id => actor.items.get(id)).filter(Boolean).map(groupOf));

/** Put an item in, displacing whatever already holds its group -- unless the group is extended. */
export function withItem(actor, ids = [], id) {
  const item = actor.items.get(id);
  const g = groupOf(item);
  const same = ids.filter(other => other !== id && groupOf(actor.items.get(other)) === g);
  const kept = same.length === 1 && pairs(actor, actor.items.get(same[0]), item) ? same : [];
  return [...ids.filter(other => other !== id && (groupOf(actor.items.get(other)) !== g || kept.includes(other))), id];
}

/*
 * `fits` names approaches an item helps beyond its own, for one kind of attempt only:
 * [RULED 2026-12-25] the Healer's Kit adds to Lore or Agility while it treats a Wound, since
 * treatment needs it for both. It widens an item already aimed at one of them, so a lockpick does
 * not learn to mend. The runtime sets it; a request never brings its own.
 */
/** The two ways to treat a Wound, and the two the Healer's Kit helps with. */
export const TREATMENT = Object.freeze(["lore","agility"]);
/** [RULED 2026-12-25] The two ways to repair an item. No tool is required; one may assist either. */
export const REPAIR = Object.freeze(["lore","wits"]);
export function contribute(actor, halves, items = {}, { save=false, bonus=()=>0, fits=[] }={}) {
  requireRule(halves.length,"Play a half first.");
  /* [CHANGED 2026-12-24] It said *Insufficient Focus.*, which did not say how short or what to do. */
  const focus=actor.system.focus.value;
  requireRule(halves.length<=focus,focus
    ? halves.length+" cards cost "+halves.length+" Focus and "+actor.name+" has "+focus+". Play one half, or rest."
    : actor.name+" has no Focus left. A long rest restores it.");
  const parts = halves.map(h=>{
    const sway = conditionSway(actor,{approach:h.approach,save:!!save});
    const drawbacks = actor.items.filter(i=>i.system.approachDrawback===h.approach && usableEquipment(i));
    /* [RULED 2026-12-29] The groups the features fill, so an item of the same group competes
     * with the feature rather than adding to it: one bonus per group on a check, as on a Strike. */
    const features = collectSkillBonuses(actor,h.approach);
    const featureGroups = Object.fromEntries(features.applied.filter(f=>f.group).map(f=>[f.group,f.value]));
    return {...h, owner:actor.uuid ?? actor.id, bonus:features.total
      + bonus(h.approach) + (save ? actor.system.saveBonus ?? 0 : 0), featureGroups,
      advantage:!!sway.advantage, disadvantage:!!sway.disadvantage || drawbacks.length>0,
      reasons:[...(sway.labels ?? []),...drawbacks.map(i=>i.name)]};
  });
  const filled = new Map();
  for (const id of new Set(items.items ?? [])) {
    const item = actor.items.get(id);
    requireRule(usable(item),"Equipment unavailable.");
    const g = groupOf(item);
    const b = item.system.bonus;
    const widened = fits.includes(b.approach);
    const match = parts.find(p=>p.approach===b.approach || b.approach==="any"
      || (widened && fits.includes(p.approach)));
    const held = filled.get(g) ?? [];
    /* [BUILT 2026-12-27] A second of the group, where an extended group admits the pair. */
    const second = held.length === 1 && pairs(actor, held[0], item, match ? [match.approach] : []);
    requireRule(!held.length || second,"One item per group: "+item.name+" shares a group with another item.");
    filled.set(g, [...held, item]);
    if (second) {
      if (match) match.bonus += b.value ?? 0;
      continue;
    }
    /* The better of the item and a feature in its group counts, never both. */
    if (match) {
      const had = match.featureGroups?.[g] ?? 0;
      match.bonus += Math.max(0, (b.value ?? 0) - had);
      if (had) match.featureGroups[g] = Math.max(had, b.value ?? 0);
    }
  }
  return parts;
}

/*
 * **[RULED 2026-12-24] One item of each group for the whole attempt**, however many cards are
 * played and whoever plays them: a helper's item counts only in a group the lead has left empty.
 * `helperRequest` strips the rest from an offer, given the groups the lead fills.
 */
export function helperRequest(offer, filled = new Set(), helper = null) {
  return {...offer, items:(offer.items ?? []).filter(id=>!filled.has(groupOf(helper?.items.get(id))))};
}

export function readSelection(actor, request, context={}) {
  const options = hand(actor);
  requireRule(Array.isArray(request.picks) && request.picks.length<=2,"Choose up to two cards.");
  return contribute(actor, request.picks.map(p=>selectHalf(options,p)), request, context);
}

export { modeName, modeLine } from "./play.mjs";
