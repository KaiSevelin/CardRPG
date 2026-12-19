/** Seeded comparison of resource use over three encounters. No changes to a Foundry world. */
import { CARDRPG } from "../module/config.mjs";
import { combine, optionsFor, tokenReaches, verdict } from "../module/challenges/play.mjs";
import { WARRIOR_SKILLS, ALL_SKILLS } from "../module/content/cards.mjs";
import { opposition, samples } from "../module/content/challenges.mjs";
import { beginRun, drawOpposition, resistance, resultFor, settle, TOKEN_BOOST } from "../module/challenges/rules.mjs";

const days = 5000;
// Pin this comparison to the published three-encounter day. The prepared
// library also contains rituals and copying, which have separate costs.
const library = samples(name => name);
const encounters = [
  "Escape the Flooded Prison", "Convince Captain Aldric", "The Third Landing • Rescue"
].map(name => {
  const match = library.filter(d => d.name === name);
  if (match.length !== 1 || match[0].system.recipe) throw new Error("Check balance encounter " + name);
  return match[0];
});
const skills = [...WARRIOR_SKILLS,...["Soldier's Learning","Set Your Feet","Set Against It"].map(n=>ALL_SKILLS.find(c=>c.name===n))]
  .map((c,i)=>({...c,id:String(i)}));
const fate = CARDRPG.fateDeck.flatMap(c => Array(c.count).fill(c));
const decks = new Map(opposition.map(d => [d.name,d.list.map(c => c.system)]));
const draw = (cards, random) => cards.splice(Math.floor(random() * cards.length),1)[0];

function compare(tokens, assist) {
  const stats = { lost:0, partials:0, refreshes:0, rests:0, assists:0, tests:0, remaining:0,pairs:0,mixed:0 };
  for (let day=1;day<=days;day++) {
    let seed = day;
    const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32);
    const party = [0,1].map(() => ({ tokens, deck:[...skills], hand:[], discard:[], focus:12, fate:[] }));
    function refill(p) {
      while (p.hand.length<4) {
        if (!p.deck.length) p.deck=p.discard.splice(0);
        p.hand.push(draw(p.deck,random));
      }
    }
    function commit(p,h) {
      p.discard.push(...p.hand.splice(p.hand.findIndex(c=>c.id===h.card),1));
      p.focus--;
      refill(p);
    }
    let turn=0;
    for (const {system} of encounters) {
      const bags=new Map();
      for (const p of party) {
        if (p.focus<3 && p.tokens) { p.tokens--; stats.rests++; p.focus=12; }
        refill(p);
      }
      let run=beginRun(system,"sim",["a","b"]), face;
      while (!run.won && !run.lost && party.some(p=>p.focus)) {
        const lead=party[turn];
        turn=1-turn;
        if (!lead.focus) continue;
        const helper=assist && party[turn].focus ? party[turn] : lead;
        const stage=system.stages[run.stage];
        if (!bags.has(stage.deck)) bags.set(stage.deck,{cards:decks.get(stage.deck),remaining:[]});
        face??=drawOpposition(bags.get(stage.deck),random);
        // Prefer high printed values, then a matching pair. Never inspect the hidden face.
        const ranked=p=>optionsFor(p.hand).sort((a,b)=>b.value-a.value);
        const first=ranked(lead)[0];
        if (first.value===1 && lead.tokens>=2) {
          lead.tokens--; stats.refreshes++;
          lead.discard.push(...lead.hand.splice(-2)); refill(lead); continue;
        }
        const second=(helper!==lead || lead.focus>1) && ranked(helper)
          .filter(h=>h.side!==first.side && (lead!==helper || h.card!==first.card))
          .sort((a,b)=>Number(b.approach===first.approach)-Number(a.approach===first.approach))[0];
        const parts=[{...first,owner:"lead"}];
        if (second) parts.push({...second,owner:helper===lead?"lead":"helper"});
        const play=combine(parts);
        commit(lead,first);
        if (second) {
          commit(helper,second); stats.pairs++;
          stats.assists+=Number(helper!==lead); stats.mixed+=Number(second.approach!==first.approach);
        }
        stats.tests++;
        if (lead.fate.length<1+play.mode) lead.fate=[...fate];
        const drawn=Array.from({length:1+play.mode},()=>draw(lead.fate,random));
        const rank=f=>f.special==="crit"?100:f.special==="miss"?-100:f.value??0;
        const kept=drawn.sort((a,b)=>rank(b)-rank(a))[0];
        if (drawn.some(c=>["miss","crit"].includes(c.special))) lead.fate=[];
        const targets=Object.fromEntries(Object.keys(face.overrides).map(a=>[a,resistance(face,a,stage.modifier)]));
        let outcome=verdict(play,targets,{special:kept.special,swing:2*(kept.value??0)});
        if (outcome==="fail") {
          outcome="miss";
          // A token adds +2 after the draw and is spent only where that reaches.
          if (lead.tokens && tokenReaches(play,targets,2*(kept.value??0),TOKEN_BOOST)) {
            lead.tokens--;stats.partials++;outcome=play.decisive?"victory":"partial";
          }
        }
        if (outcome!=="miss") face=null;
        run=settle(run,{},outcome);
      }
      stats.lost+=Number(!run.won);
    }
    stats.remaining += party.reduce((n,p) => n+p.focus,0);
  }
  const avg = n => +(n/days).toFixed(2);
  return { tokens, assist, "lost %": +(100*stats.lost/(days*encounters.length)).toFixed(1),
    partials:avg(stats.partials), refreshes:avg(stats.refreshes), rests:avg(stats.rests),
    assists:avg(stats.assists), tests:avg(stats.tests), focusLeft:avg(stats.remaining),pairs:avg(stats.pairs),mixed:avg(stats.mixed) };
}

console.log("Two characters, three encounters, " + days + " days per case. Counts are party means per day.");
console.table([3,4].flatMap(n => [compare(n,false),compare(n,true)]));
