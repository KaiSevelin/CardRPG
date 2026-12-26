import { collectSkillBonuses, conditionSway } from "../resolve.mjs";
import { available, deckOf, isReserved } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { optionsFor, selectHalf } from "./play.mjs";
import { requireRule } from "./rules.mjs";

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
const usable = i => i?.type==="item" && !!i.system.bonus?.approach
  && (usableEquipment(i) || i.system.slot==="pack" && !!i.parent)
  && !(i.system.group==="tool" && toolless(i.parent));
/** An item that can help a check or a save. */
export const helpsCheck = usable;
/** No situation on its line, so it applies wherever its approach does. */
export const generalItem = i => usable(i) && !String(i.system.bonus?.situation ?? "").trim();
const reaches = (i, approaches) => i.system.bonus.approach==="any" || approaches.includes(i.system.bonus.approach);

/**
 * **What the tray lays in by itself**: for each group, the best general item that reaches a played
 * approach -- unless the player took it out, or put another item of that group in by hand.
 */
export function suggestedItems(actor, approaches, { chosen = [], removed = [] } = {}) {
  const filled = new Set(chosen.map(id => actor.items.get(id)).filter(Boolean).map(groupOf));
  const best = new Map();
  for (const item of actor.items) {
    if (!generalItem(item) || removed.includes(item.id) || !reaches(item, approaches)) continue;
    const g = groupOf(item);
    if (filled.has(g)) continue;
    if (!best.has(g) || best.get(g).system.bonus.value < item.system.bonus.value) best.set(g, item);
  }
  return [...best.values()].map(item => item.id);
}

/** The groups a set of one actor's items fills. */
export const groupsOf = (actor, ids = []) => new Set(ids.map(id => actor.items.get(id)).filter(Boolean).map(groupOf));

/** Put an item in, displacing whatever already holds its group. */
export function withItem(actor, ids = [], id) {
  const g = groupOf(actor.items.get(id));
  return [...ids.filter(other => other !== id && groupOf(actor.items.get(other)) !== g), id];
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
  const filled = new Set();
  for (const id of new Set(items.items ?? [])) {
    const item = actor.items.get(id);
    requireRule(usable(item),"Equipment unavailable.");
    const g = groupOf(item);
    requireRule(!filled.has(g),"One item per group: "+item.name+" shares a group with another item.");
    filled.add(g);
    const b = item.system.bonus;
    const widened = fits.includes(b.approach);
    const match = parts.find(p=>p.approach===b.approach || b.approach==="any"
      || (widened && fits.includes(p.approach)));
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
