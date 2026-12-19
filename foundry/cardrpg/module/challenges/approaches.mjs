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

// Read numeric difficulties directly. For pre-revision attacks convert the old
// single resistance into two options, removing the former passive +2.
export function saveTargets(step, dc=step.dc ?? 5) {
  const values=Object.fromEntries(APPROACHES.filter(a=>Number.isSafeInteger(step.saves?.[a]))
    .map(a=>[a,step.saves[a]+(step.dc!=null ? dc-step.dc : 0)]));
  if (Object.keys(values).length) return values;
  const primary=step.resist || "might";
  const second=({might:"agility",agility:"shadow",shadow:"wits",wits:"lore",lore:"presence",presence:"wits"})[primary];
  return {[primary]:Math.max(1,dc-2),[second]:Math.max(1,dc-1)};
}
