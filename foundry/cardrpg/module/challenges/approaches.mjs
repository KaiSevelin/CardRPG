import { APPROACHES } from "./rules.mjs";

// A compact deck for each NPC. Each instance has its own hand, pile and discard.
// Numbers are card ratings. Repeated entries are separate copies.
export const profiles = {
  scout: "wits3 wits2 agility2 shadow1",
  brute: "might3 might2 might2 agility1 presence1",
  predator: "agility3 agility2 might2 shadow1 wits2",
  skulker: "shadow3 shadow2 agility2 wits1 presence1",
  undead: "might2 might2 lore2 lore1 presence1",
  demon: "presence3 lore2 lore2 wits2 shadow2 agility1 might2",
  scholar: "lore3 lore2 presence2 wits2 wits1 agility1",
  beast: "might2 agility2 wits2 wits1",
  spirit: "presence3 shadow2 shadow2 lore2 wits1",
  general: "might2 agility2 wits1 presence1 lore1 shadow1"
};

export function monsterCards(system) {
  const hint = [system.family,system.kind,...(system.capabilities ?? [])].join(" ");
  const auto = /demon|imp\b|incubus/i.test(hint) ? "demon"
    : /undead|skeleton|zombie/i.test(hint) ? "undead"
    : /spirit|ghost/i.test(hint) ? "spirit"
    : /giant|troll|brute|ogre/i.test(hint) ? "brute"
    : /goblin|stealth|sneak|skulk/i.test(hint) ? "skulker"
    : /wolf|tiger|predator/i.test(hint) ? "predator"
    : /beast|animal|feral/i.test(hint) ? "beast"
    : /mage|caster|wizard/i.test(hint) ? "scholar" : "general";
  return (profiles[system.approachProfile] ?? profiles[auto]).split(" ").map((spec,id)=>{
    const approach=spec.slice(0,-1), value=Number(spec.slice(-1));
    const next = profiles[system.approachProfile] ?? profiles[auto];
    const specs = next.split(" ");
    const other = specs[(id+1)%specs.length].slice(0,-1);
    return { id:String(id), name:approach+" "+value, approach, value,
      support: { approach: id%2 ? other : approach, value: 1, benefit: system.approachBenefit && !id ? system.approachBenefit : "" } };
  });
}

export function fillMonster(cards, last, focus, limit, random=Math.random) {
  const signature=JSON.stringify(cards);
  const state=last?.signature===signature ? structuredClone(last)
    : {signature,pile:cards.map(c=>c.id),hand:[],discard:[]};
  while (state.hand.length<limit) {
    if (!state.pile.length) state.pile=state.discard.splice(0);
    if (!state.pile.length) break;
    state.hand.push(...state.pile.splice(Math.floor(random()*state.pile.length),1));
  }
  return {state,focus};
}

/*
 * **[RULED 2026-12-25] Every save names a number for each approach it takes.**
 *
 * A step carries `saves: { agility: 3, shadow: 4 }`, and a harder save against a condition the
 * target already carries carries its own: `when: { needs: "wet", saves: { agility: 7, shadow: 8 } }`.
 * The content no longer writes one approach and one number beside them (`resist`, `dc`).
 *
 * Pass the opening when it applies and its numbers replace the step's. `fallback` is the save a
 * caller asks for when the step names none (a trap with no printed save).
 *
 * **Only a world made before 2026-12-24** can still hold a step with `resist` and `dc`: an item
 * copied out of an old compendium, or a challenge saved then. Those are read the way they always
 * were (two approaches, the second one harder) so an old world does not lose its saves.
 */
export function hasSave(step) {
  return Object.values(step?.saves ?? {}).some(Number.isSafeInteger) || !!step?.resist;
}
const numbers = saves => Object.fromEntries(APPROACHES.filter(a=>Number.isSafeInteger(saves?.[a])).map(a=>[a,saves[a]]));
export function saveTargets(step, opening=null, fallback=null) {
  const harder=numbers(opening?.saves);
  if (Object.keys(harder).length) return harder;
  const own=numbers(step?.saves);
  const shift=opening?.dc!=null && step?.dc!=null ? opening.dc-step.dc : 0;
  if (Object.keys(own).length) return Object.fromEntries(Object.entries(own).map(([a,v])=>[a,v+shift]));
  if (!step?.resist && fallback) return {...fallback};
  const dc=opening?.dc ?? step?.dc ?? 5;
  const primary=step?.resist || "might";
  const second=({might:"agility",agility:"shadow",shadow:"wits",wits:"lore",lore:"presence",presence:"wits"})[primary];
  return {[primary]:Math.max(1,dc-2),[second]:Math.max(1,dc-1)};
}
/** `Might 3 or Agility 4`, the way every card and chat line writes a save. */
export function describeSaves(targets) {
  return Object.entries(targets).map(([a,d])=>a[0].toUpperCase()+a.slice(1)+" "+d).join(" or ");
}
/** Whether a combo clause raises the save (a stored clause carries `saves` full of nulls). */
export function raisesSave(when) {
  return !!when?.needs && (Object.values(when.saves ?? {}).some(Number.isSafeInteger) || when.dc!=null);
}
/** The opening a step's harder save reads, when the target carries it. */
export function harderSave(step, carries) {
  return raisesSave(step?.when) && carries(step.when.needs) ? step.when : null;
}
