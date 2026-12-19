import { available, isReserved, deckOf } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { canAct, requireRule } from "./rules.mjs";
import { toxicity, doseWarning } from "./toxicity.mjs";
import { choosePlay } from "./selection.mjs";
import { ritualBonus, dues } from "./recipe-rules.mjs";
import { staged, stageAction } from "./runtime.mjs";
import { esc, prompt } from "./forms.mjs";

const nameOf = id => game.actors.get(id)?.name ?? "Absent";
const skills = actor => available(deckOf(actor, "skillHand")).filter(card => card.type === "skill" && !isReserved(card));

const draught = actor => actor.items.find(i => i.system.borrowedDawn && usableEquipment(i));

const isCopy = run => run.work?.recipe.effect==="Copy Recipe";
const canLead = (run,id) => run.repair ? run.repair.owner===id : run.treatment ? run.treatment.healer===id : !isCopy(run) || run.work.reader===id;
const assistTargets = (run,id) => run.who.filter(other=>other!==id && canAct(run,other) && canLead(run,other));

function paymentLine(run,lead) {
  if (run.treatment) return "Healer’s Kit required · Lore 4 or Agility 4 · one attempt per patient between long rests";
  const work=run.work;
  if (!work || run.won || run.lost) return "";
  const lines=[(isCopy(run) ? "Scribe · " : "Reader · ")+nameOf(work.reader)];
  const cost=work.recipe.stageCosts[run.stage];
  if (work.paid.includes(run.stage)) lines.push("Stage paid");
  else {
    if (cost.sleep) lines.push("Sleep −"+cost.sleep+" each");
    if (cost.strain!=="none") lines.push("Strain −1 "+(cost.strain==="lead"?"lead":"each"));
    if (cost.ingredients) lines.push((run.ritual?"Used ":"Spend ")+cost.ingredients);
    for (const bill of dues(work,run.stage,run.who,lead)) {
      const missing=bill.amount-(game.actors.get(bill.id)?.system.rest.tokens??0);
      if (missing>0) lines.push(nameOf(bill.id)+" short by "+missing+" token(s). Committing now ends the ritual.");
    }
  }
  if (work.wards.length) lines.push("Wards · "+work.wards.map(w=>w.name).join(", "));
  return lines.join("  ·  ");
}

export function stageContext(actor, run) {
  const stage = run.stages[run.stage];
  return { ...run, tokens: actor.system.rest.tokens, current: stage,
    canRefresh:actor.system.rest.tokens>0 && !!skills(actor).length,
    paymentLine:paymentLine(run,actor.id), canLead:canLead(run,actor.id), copy:isCopy(run), canBypass:!isCopy(run) && !run.treatment && !run.repair,
    toxicity: toxicity(actor.system.conditions),
    canDrink: run.who.includes(actor.id) && !run.pending &&
      actor.system.rest.tokens < actor.system.rest.max && !!draught(actor),
    position: Math.min(run.stage + 1, run.stages.length),
    limit: run.allowed ?? "∞", pay: run.pending?.actor === actor.id,
    acting: canAct(run, actor.id) && !actor.getFlag("cardrpg","pendingSave"),
    offered: run.offers.some(o => o.actor === actor.id),
    offerNames: run.offers.filter(o => o.lead === actor.id).map(o => nameOf(o.actor)).join(", "),
    danger: run.allowed !== null && run.failures >= run.allowed,
    choices: assistTargets(run,actor.id).length,
  };
}

async function lead(actor, run, preselect, assist = false) {
  requireRule(canAct(run,actor.id),"This attempt is closed.");
  if (!skills(actor).length || !actor.system.focus.value) {
    if (!assist && await prompt("Cannot commit", "<p>You can let someone else lead. Proceeding counts as a failure without Fate or token relief.</p>", "Accept failure"))
      return stageAction(run,"noCard",actor);
    return;
  }
  const play=await choosePlay(actor,{run,currentRun:staged,title:assist?"Offer help":run.stages[run.stage].goal,
    info:[paymentLine(run,actor.id),run.revealed ? Object.entries(run.targets).map(([a,n])=>a+" "+n).join(" / ") : run.stages[run.stage].label].filter(Boolean).join(" · "),preselect,assist,ritual:assist?0:ritualBonus(actor,run),
    requiredTool:!assist && run.treatment?.kit,
    offers:run.offers.filter(o=>o.lead===actor.id), mode:run.stages[run.stage].mode??0,
    tags:actor.system.learned?.skillTags??[],allies:assistTargets(run,actor.id).map(id=>({id,name:nameOf(id)}))});
  if (play) await stageAction({...run,revision:play.revision},assist?"offer":"lead",actor,play);
}

export async function playStage(actor, action, cardId) {
  const run = staged();
  requireRule(run, "No active staged challenge.");
  if (action === "drink") {
    const item = draught(actor);
    requireRule(item, "Ready a draught first.");
    const level = Math.min(3, toxicity(actor.system.conditions) + 1);
    if (!await prompt("Drink Borrowed Dawn?", "<p>Gain 1 token. Toxicity " + level
      + ". " + doseWarning(level) + "</p>", "Drink")) return;
    return stageAction(run,action,actor,{ item: item.id });
  }
  if (action === "lead" && !canLead(run,actor.id)) return lead(actor,run,cardId,true);
  if (action === "lead" || action === "offer") return lead(actor, run, cardId, action === "offer");
  if (action === "refresh") {
    const data=await prompt("Refresh · spend 1 token","<p>Exchange any playable cards. Your Focus stays the same.</p>"
      +skills(actor).map(c=>'<label><input type="checkbox" name="cards" value="'+c.id+'"> '+esc(c.name)+'</label>').join(""),"Exchange");
    if (data) return stageAction(run,action,actor,{cards:data.getAll("cards")});
    return;
  }
  if (action === "close" && !run.won && !run.lost) {
    if (!await prompt("End this attempt?", "<p>Keep unplayed cards. Spent resources stay spent.</p>", "End challenge")) return;
  }
  return stageAction(run,action,actor);
}
