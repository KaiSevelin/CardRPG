import { available, isReserved, deckOf } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { carriesItem, onceReady } from "../once.mjs";
import { canAct, requireRule } from "./rules.mjs";
import { toxicity, doseWarning } from "./toxicity.mjs";
import { ritualBonus, dues } from "./recipe-rules.mjs";
import { totals } from "./play.mjs";
import { staged, stageAction } from "./runtime.mjs";
import { esc, prompt } from "./forms.mjs";
import { TREATMENT, REPAIR, withItem } from "./selection.mjs";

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
    if (cost.strain!=="none") lines.push("Strenuous: −1 token "+(cost.strain==="lead"?"for the lead":"each"));
    if (cost.ingredients) lines.push((run.ritual?"Used ":"Spend ")+cost.ingredients);
    for (const bill of dues(work,run.stage,run.who,lead)) {
      const missing=bill.amount-(game.actors.get(bill.id)?.system.rest.tokens??0);
      if (missing>0) lines.push(nameOf(bill.id)+" short by "+missing+" token(s). Committing now ends the ritual.");
    }
  }
  if (work.wards.length) lines.push("Wards · "+work.wards.map(w=>w.name).join(", "));
  return lines.join("  ·  ");
}

/*
 * **What the challenge card in the play column says.**  [CHANGED 2026-12-23]
 *
 * The GM's copy of the run carries the opposition card itself, so a GM sees its hint and the
 * difficulties from the start; a player sees the stage, the card's name, and the difficulties once
 * an attempt has revealed them. `assist` lists who this character can lend a half to.
 */
export function stageContext(actor, run) {
  const stage = run.stages[run.stage];
  const gm = game.user.isGM && run.face ? {
    hint: run.face.hint ?? "", trouble: run.face.trouble ?? "",
    difficulties: run.targets ? totals(run.targets) : "",
    face: run.face.name && run.face.name !== stage?.goal ? run.face.name : ""
  } : null;
  return { ...run, tokens: actor.system.rest.tokens, current: stage, gm,
    face: gm?.face ?? stage?.face ?? "",
    difficulties: gm?.difficulties || stage?.label || "",
    revealed: !!(gm?.difficulties || stage?.label),
    /* [RULED 2026-12-26] The Surveyor's Chain, before anybody has committed to this stage. */
    /* The GM's copy of the run says `revealed`; the players' view says it by printing a label. */
    canSurvey: !(run.targets ? run.revealed : stage?.label) && !run.pending && !run.won && !run.lost && run.who.includes(actor.id)
      && carriesItem(actor, "Surveyor's Chain") && onceReady(actor, "surveyor"),
    assist: assistTargets(run,actor.id).map(id=>({id,name:nameOf(id)})),
    ritualBonus: ritualBonus(actor,run), requiredItem: run.treatment?.kit ?? "",
    fits: run.treatment ? TREATMENT : run.repair ? REPAIR : [],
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

/*
 * The halves come from the tray's two stacks, already chosen: `play` is `{picks, items, helper}`
 * for an attempt and `{picks, items, lead}` for an offer of help.
 */
async function lead(actor, run, play, assist = false) {
  requireRule(canAct(run,actor.id),"This attempt is closed.");
  if (!skills(actor).length || !actor.system.focus.value) {
    if (!assist && await prompt("Cannot commit", "<p>You can let someone else lead. Without a card, Fate is still drawn: only a Critical succeeds, and no token can help.</p>", "Draw Fate"))
      return stageAction(run,"noCard",actor);
    return;
  }
  requireRule(play?.picks?.length,"Play a half from your hand first.");
  if (assist) requireRule(play.picks.length===1 && assistTargets(run,actor.id).includes(play.lead),"Offer one half to someone who can still lead.");
  if (!assist && run.treatment) play={...play,items:withItem(actor,play.items,run.treatment.kit)};
  await stageAction(run,assist?"offer":"lead",actor,play);
}

export async function playStage(actor, action, play = {}) {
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
  if (action === "lead" || action === "offer") return lead(actor, run, play, action === "offer");
  if (action === "refresh") {
    const data=await prompt("Refresh · spend 1 token","<p>Exchange any playable cards. Your Focus stays the same.</p>"
      +skills(actor).map(c=>'<label><input type="checkbox" name="cards" value="'+c.id+'"> '+esc(c.name)+'</label>').join(""),"Exchange");
    if (data) return stageAction(run,action,actor,{cards:data.getAll("cards")});
    return;
  }
  if (action === "adjust" || action === "allow") return stageAction(run, action, actor, { by: play.by });
  // The X asks only when it would throw away progress: a stage won or a failure counted.
  if (action === "close" && !run.won && !run.lost && (run.stage || run.failures)) {
    if (!await prompt("End this attempt?", "<p>Keep unplayed cards. Spent resources stay spent.</p>", "End challenge")) return;
  }
  return stageAction(run,action,actor);
}
