/** Print the GM reference from the same recipe definitions as the Foundry packs. */
import fs from "node:fs";
import { comparison } from "./ritual-balance.mjs";
import { samples } from "../module/content/challenges.mjs";
const lines=["# Ritual recipes · GM reference · v0.4","",
  "This catalogue includes hidden opposition and failure consequences. Share the grimoire page with players. Use the [ritual rules](rituals-v0.4.md). The allowance is the number of failures you may survive. The next one ends the attempt. A slash separates alternatives. Every missed sleep costs each participant one token. A strenuous stage adds one token for the indicated people. Repeated attempts at a paid stage keep its payments.",""];
const defs=samples(name=>name).filter(d=>d.system.recipe);
for (const {name,system:s} of defs) {
  const r=s.recipe;
  const shown=list=>list?.split(",").join(", ") || "none";
  lines.push("## "+name,"",
    [r.book,r.language,r.effect!==name?"Effect · "+r.effect:null,"Failures allowed · "+s.allowed,
      r.recharge?"Recovery · "+r.recharge+" long rest"+(r.recharge===1?"":"s"):null].filter(Boolean).join(" | "),"",
    s.notes,"","Keep **"+shown(r.implementsList)+"**. Offer on success **"+shown(r.offering)+"**.","",
    "| Stage | Opposition | Missed sleeps | Strenuous | Spend |","|---|---|---:|---|---|");
  s.stages.forEach(({goal,deck,modifier},i)=>{
    const c=r.stageCosts[i];
    lines.push("| "+[goal,deck+(modifier?" +"+modifier:""),c.sleep,c.strain,shown(c.ingredients)].join(" | ")+" |");
  });
  lines.push("","**On failure** "+s.consequence,"");
}

lines.push("## Concentration","",
  "After protection, use the Health lost at once, from any source: a hit, a condition, a Twist, a drawn Taint or Health paid as a cost. A fully blocked hit loses nothing and needs no save. A loss of 1–4 Health offers Presence 3 or Wits 4. A loss of 5 or more offers Presence 5 or Wits 6. Creature control and ritual workings call for this save automatically. Only the injured participant saves, and a failure interrupts the working. A participant who falls unconscious interrupts it without a save.","",
  "On an ordinary failure, if a token's +2 would reach, spend one token to keep concentrating. A kept Miss ends concentration. The damage stands either way.","",
  "## Playtest estimates","");
lines.push(...comparison);
fs.writeFileSync(new URL("../../../rules/ritual-recipes-v0.4.md",import.meta.url),lines.join("\n"));
console.log("Wrote "+defs.length+" recipes including Copy Recipe.");
