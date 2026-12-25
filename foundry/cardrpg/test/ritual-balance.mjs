/** Exact probabilities conditional on being able to play the specified cards.
 * Only Fate, opposition and token spending vary. No Foundry world is required.
 */
import assert from "node:assert/strict";
import { CARDRPG } from "../module/config.mjs";
import { samples, opposition } from "../module/content/challenges.mjs";
import { RITUAL_TWISTS } from "../module/content/harm.mjs";
import { arrival, dues } from "../module/challenges/recipe-rules.mjs";
import { beginRun, resistance, resultFor, settle } from "../module/challenges/rules.mjs";
import { swingOf } from "../module/resolve.mjs";

const faces=CARDRPG.fateDeck;
const full=faces.map(f=>f.count);
const decks=new Map(opposition.map(d=>[d.name,d.list.map(c=>c.system)]));
const library=samples(x=>x);
const sum=values=>values.reduce((a,b)=>a+b,0);
const trials=[
  ["Mending",["lore"]],
  ["The Hushed Bell",["wits"]],
  ["Regrowth",["lore","lore"]],
  ["Unbinding",["wits","agility","lore"]],
  ["Call a Visitor",["lore","presence"]],
  ["The Long Calling",["agility","agility","presence"]],
  ["The Trial of the Empty Chair",["wits","presence"]]
];

export function odds(name,approaches,score,tokens) {
  const {system}=library.find(row=>row.name===name);
  assert.equal(approaches.length,system.stages.length);
  const who=score>=5 ? ["reader","helper"] : ["reader"];
  const run=beginRun(system,"odds",who);
  // Same lead throughout. The helper pays the same sleep and no higher strain.
  // Reserve every mandatory cost before spending on Partial. A retry costs no further strain.
  const mandatory=sum(system.stages.map((s,i)=>dues({recipe:system.recipe,paid:[]},i,who,who[0])[0]?.amount ?? 0));
  const memo=new Map();
  function solve(r,budget,fate,piles) {
    if(r.won || r.lost) return Number(r.won);
    const key=JSON.stringify([r.stage,r.failures,budget,fate,piles]);
    if(memo.has(key)) return memo.get(key);
    const {deck,modifier}=system.stages[r.stage];
    const cards=decks.get(deck);
    const pool=piles.retry ?? (piles[deck]?.length ? piles[deck] : cards.map((_,i)=>i));
    const approach=approaches[r.stage];
    const totalCards=sum(fate);
    let p=0;
    for(const id of pool) {
      const dc=Number.isInteger(cards[id].overrides[approach]) ? resistance(cards[id],approach,modifier) : Infinity;
      const nextPiles={...piles,[deck]:piles.retry ? piles[deck] : pool.filter(j=>j!==id)};
      delete nextPiles.retry;
      if (!system.stages.slice(r.stage+1).some(s=>s.deck===deck)) {
        // Keep the remaining cards for a retry only.
        delete nextPiles[deck];
      }
      for(const [i,count] of fate.entries()) {
        if (!count) continue;
        const face=faces[i];
        const total=score+swingOf({system:face});
        const result=resultFor({total,dc,tokens:budget,special:face.special});
        const paid=result==="choice";
        const next=settle(r,{special:face.special},paid?"partial":result);
        const nextFate=CARDRPG.fateSpecials[face.special]?.reshuffles || totalCards===1
          ? full : fate.map((n,j)=>n-Number(j===i));
        const pilesAfter=next.stage===r.stage ? {...nextPiles,retry:[id]} : nextPiles;
        p+=count/(totalCards*pool.length)*solve(next,budget-Number(paid),nextFate,pilesAfter);
      }
    }
    memo.set(key,p);
    return p;
  }
  return {mandatory,chance:tokens<mandatory ? null : solve(run,tokens-mandatory,full,{})};
}

const percent=n=>n===null?"Unavailable":(100*n+1e-10).toFixed(1)+"%";
const table=[];
const risk=[];
for(const [name,approaches] of trials) {
  const cases=[[2,3],[3,3],[5,3],[5,4]].map(([score,tokens])=>odds(name,approaches,score,tokens));
  const values=cases.map(c=>c.chance);
  assert.ok(values.every(n=>n===null || n>=0 && n<=1));
  assert.ok(values.every((n,i)=>i===0 || n>=values[i-1]));
  const due=cases[0].mandatory;
  table.push([name,approaches.join(" → "),due,...values.map(percent)].join(" | "));
  risk.push([name,...[2,3,5].map(score=>percent(odds(name,approaches,score,due).chance))].join(" | "));
}
// A token adds +2 after the draw, so it no longer covers every shortfall. With a rating no
// printed difficulty can stop, a token has nothing left to reach: only an opposition card that
// does not list the approach, or a kept Miss, can fail, and tokens change neither.
for (const [name,approaches] of [["Mending",["lore"]],["The Hushed Bell",["wits"]]])
  assert.equal(odds(name,approaches,20,3).chance,odds(name,approaches,20,0).chance);
// At rating 2 the +2 does reach some shortfalls, so tokens still help.
assert.ok(odds("Mending",["lore"],2,3).chance>odds("Mending",["lore"],2,0).chance);

const twistCount=sum(RITUAL_TWISTS.map(t=>t.copies));
const visitors=sum(RITUAL_TWISTS.filter(t=>arrival(t.name)).map(t=>t.copies));
const visitorRows=[1,2,3].map(tokens=>{
  const {chance}=odds("Call a Visitor",["lore","presence"],2,tokens);
  assert.notEqual(chance,null);
  const onFailure=(1-chance)*visitors/twistCount;
  return "| "+tokens+" | "+percent(chance)+" | "+(100*onFailure).toFixed(2)+"% |";
});

export const comparison=[
  "### How much the token budget matters","",
  "Each column adds one benefit to the previous one. Start with a rating of 2 and a character levelled to three tokens (a new character has one). Then add Ritual Magic (+1), an assistant contributing 2 on every attempt, and finally Ritual Ascetism for a fourth token. The same reader leads throughout. Required tokens include sleep and strain for that reader.","",
  "| Working | Approach by stage | Required tokens | Rating 2 | With feature | With helper too | With fourth token too |",
  "|---|---|---:|---:|---:|---:|---:|",...table.map(row=>"| "+row+" |"),"",
  "### If the lead declines every Partial","",
  "Assume all mandatory costs can be met. This comparison shows what the cards alone can achieve, including retries. The Long Calling still requires four tokens.","",
  "| Working | Rating 2 | With feature | With helper too |","|---|---:|---:|---:|",
  ...risk.map(row=>"| "+row+" |"),"",
  "### When a failed call brings a visitor","",
  "After a failed invocation, "+visitors+" of the "+twistCount+" cards in a fresh Ritual Twist deck bring an independent visitor. It Answers brings the intended creature. Not Alone brings a different one. The Hushed Bell blocks either result if still available.","",
  "For Call a Visitor at rating 2, the last column counts attempts that both fail and bring a creature. It assumes no ward and no earlier Twist draws. A successful call also brings an independent creature.","",
  "| Starting tokens | Call succeeds | Call fails and a visitor arrives |","|---:|---:|---:|",...visitorRows,"",
  "These estimates assume the stated ratings are always in hand. On a retry the same obstacle stays in play. An unmatched approach needs a Critical. A token adds 2 after the draw and is spent only when that reaches the difficulty. The calculation enumerates Fate and opposition draws without replacement and resets Fate on a Miss or Critical. In the first and last tables the lead reserves all mandatory costs and pays for every eligible Partial while tokens last. The calculations omit advantage, potion use, mid-ritual Twist consequences, other modifiers and interruption.",""
];
if (import.meta.main) console.log(comparison.join("\n"));
