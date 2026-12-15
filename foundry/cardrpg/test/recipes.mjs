/** Print the player reference from the same recipe definitions as the Foundry packs. */
import fs from "node:fs";
import { comparison } from "./ritual-balance.mjs";
import { samples } from "../module/content/challenges.mjs";
import { CARDRPG } from "../module/config.mjs";
import { swingOf, checkOutcome } from "../module/resolve.mjs";
import { concentrationDC } from "../module/challenges/bonds.mjs";
import { doseRisk } from "../module/challenges/toxicity.mjs";

const lines=["# Ritual recipes · v0.4","",
  "Use the [ritual rules](rituals-v0.4.md). The allowance is the number of failures you may survive. The next one ends the attempt. A slash separates alternatives. Every missed sleep costs each participant one token. Strain adds one token for the indicated people. Repeated attempts at a paid stage keep its payments.",""];
const defs=samples(name=>name).filter(d=>d.system.recipe);
for (const {name,system:s} of defs) {
  const r=s.recipe;
  const shown=list=>list?.split(",").join(", ") || "none";
  lines.push("## "+name,"",
    [r.book,r.language,r.effect!==name?"Effect · "+r.effect:null,"Failures allowed · "+s.allowed,
      r.recharge?"Recovery · "+r.recharge+" long rest"+(r.recharge===1?"":"s"):null].filter(Boolean).join(" | "),"",
    s.notes,"","Keep **"+shown(r.implementsList)+"**. Offer on success **"+shown(r.offering)+"**.","",
    "| Stage | Opposition | Missed sleeps | Strain | Spend |","|---|---|---:|---|---|");
  s.stages.forEach(({goal,deck,modifier},i)=>{
    const c=r.stageCosts[i];
    lines.push("| "+[goal,deck+(modifier?" +"+modifier:""),c.sleep,c.strain,shown(c.ingredients)].join(" | ")+" |");
  });
  lines.push("","**On failure** "+s.consequence,"");
}

const fate=CARDRPG.fateDeck.flatMap(face=>Array(face.count).fill(face));
const risk=fn=>(100*fate.filter(fn).length/fate.length)+"%";
lines.push("## Balance checks","","These chances use one fresh standard Fate deck without advantage, injuries or altered cards. A Partial on a concentration save holds the bond. No token is spent on that save.","",
  "| Passive Presence | Lose 1–4 Health | Lose 5+ Health |","|---:|---:|---:|");
for (const score of [1,2,3,4,5,6]) {
  const risks=[1,5].map(loss=>risk(system=>checkOutcome(score+swingOf({system})-concentrationDC(loss,CARDRPG.defaults.woundAt),system.special)==="fail"));
  lines.push("| "+[score,...risks].join(" | ")+" |");
}
lines.push("","The risk of Mind Taint at Toxicity 1, 2 and 3 is "+[1,2,3].map(n=>risk(face=>doseRisk(n,face).taint)).join(", ")+" respectively. A Miss also deals a Wound.","");
lines.push(...comparison);
fs.writeFileSync(new URL("../../../rules/ritual-recipes-v0.4.md",import.meta.url),lines.join("\n"));
console.log("Wrote "+defs.length+" recipes including Copy Recipe.");
