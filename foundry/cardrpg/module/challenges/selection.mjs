import { collectSkillBonuses, conditionSway } from "../resolve.mjs";
import { available, deckOf, isReserved } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { optionsFor, selectHalf } from "./play.mjs";
import { requireRule } from "./rules.mjs";

/*
 * **What a skill play is made of, checked the same way on the player's tray and the GM's side.**
 *
 * The halves come off cards in hand. Worn gear and features are not choices: they apply whenever
 * their approach is played, so the tray lays them in the stack by itself. A **tool** is the one
 * thing picked by hand, because a tool belongs to a kind of task -- a lockpick to a lock, a kit to
 * a wound -- and nothing on the card says which task this is.
 */
export const hand = actor => optionsFor(available(deckOf(actor,"skillHand")).filter(c=>c.type==="skill" && !isReserved(c)));
const tools = ["Gaming Set","Smith’s Hammer","Smith's Hammer","Holy Symbol","Dreamwort Tin"];
const group = item => (item.system.group==="tool" || tools.includes(item.name)) ? "tool" : "worn";
const usable = i => i?.type==="item" && i.system.bonus?.approach && (group(i)==="tool" || usableEquipment(i));

/** A tool that can be laid in a skill stack. */
export const isTool = item => usable(item) && group(item)==="tool";

/** The worn item that helps one of these approaches most, which the tray adds without asking. */
export function bestWorn(actor, approaches) {
  const fits = i => usable(i) && group(i)==="worn"
    && (i.system.bonus.approach==="any" || approaches.includes(i.system.bonus.approach));
  return actor.items.filter(fits).sort((a,b)=>b.system.bonus.value-a.system.bonus.value)[0]?.id ?? "";
}

/*
 * `toolFits` names approaches the tool helps beyond its own, for one kind of attempt only:
 * [RULED 2026-12-25] the Healer's Kit adds to Lore or Agility while it treats a Wound, since
 * treatment needs it for both. The runtime sets it; a request never brings its own.
 */
/** The two ways to treat a Wound, and the two the Healer's Kit helps with. */
export const TREATMENT = Object.freeze(["lore","agility"]);
/** [RULED 2026-12-25] The two ways to repair an item. No tool is required; one may assist either. */
export const REPAIR = Object.freeze(["lore","wits"]);
export function contribute(actor, halves, items = {}, { save=false, bonus=()=>0, toolFits=[] }={}) {
  requireRule(halves.length,"Play a half first.");
  /* [CHANGED 2026-12-24] It said *Insufficient Focus.*, which did not say how short or what to do. */
  const focus=actor.system.focus.value;
  requireRule(halves.length<=focus,focus
    ? halves.length+" cards cost "+halves.length+" Focus and "+actor.name+" has "+focus+". Play one half, or rest."
    : actor.name+" has no Focus left. A long rest restores it.");
  const parts = halves.map(h=>{
    const sway = conditionSway(actor,{approach:h.approach});
    const drawbacks = actor.items.filter(i=>i.system.approachDrawback===h.approach && usableEquipment(i));
    return {...h, owner:actor.uuid ?? actor.id, bonus:collectSkillBonuses(actor,h.approach).total
      + bonus(h.approach) + (save ? actor.system.saveBonus ?? 0 : 0),
      advantage:!!sway.advantage, disadvantage:!!sway.disadvantage || drawbacks.length>0,
      reasons:[...(sway.labels ?? []),...drawbacks.map(i=>i.name)]};
  });
  for (const key of ["tool","worn"]) {
    if (!items[key]) continue;
    const item = actor.items.get(items[key]);
    requireRule(usable(item) && group(item)===key,"Equipment unavailable.");
    const b = item.system.bonus;
    const match = parts.find(p=>p.approach===b.approach || b.approach==="any"
      || (key==="tool" && toolFits.includes(p.approach)));
    if (match) match.bonus += key==="worn" ? Math.min(1,b.value) : b.value;
  }
  return parts;
}

/*
 * **[RULED 2026-12-24] One item of each group for the whole attempt.** A tool and a piece of worn
 * gear may help, however many cards are played and whoever plays them: a helper's item counts
 * only in a group the lead has left empty. `helperRequest` strips the rest from an offer.
 */
export const GROUPS = ["tool","worn"];
export function helperRequest(offer, lead = {}) {
  return {...offer, ...Object.fromEntries(GROUPS.filter(g=>lead[g]).map(g=>[g,""]))};
}

export function readSelection(actor, request, context={}) {
  const options = hand(actor);
  requireRule(Array.isArray(request.picks) && request.picks.length<=2,"Choose up to two cards.");
  return contribute(actor, request.picks.map(p=>selectHalf(options,p)), request, context);
}

export { modeName, modeLine } from "./play.mjs";
