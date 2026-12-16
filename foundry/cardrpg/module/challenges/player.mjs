import { available, isReserved, deckOf } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { APPROACHES, canAct, requireRule, stageSkills } from "./rules.mjs";
import { toxicity, doseWarning } from "./toxicity.mjs";
import { staged, stageAction, listSecrets } from "./runtime.mjs";
import { field, option, esc, prompt, library } from "./forms.mjs";

const nameOf = id => game.actors.get(id)?.name ?? "Absent";
const skills = actor => available(deckOf(actor, "skillHand")).filter(card => card.type === "skill" && !isReserved(card));
const list = (items, label = "None") => option("", label) + items.join("");
const modes = option(0, "Normal") + option(1, "Advantage") + option(-1, "Disadvantage");

const draught = actor => actor.items.find(i => i.system.borrowedDawn && usableEquipment(i));

const isCopy = run => run.work?.recipe.effect==="Copy Recipe";
const canLead = (run,id) => !isCopy(run) || run.work.reader===id;
const assistTargets = (run,id) => run.who.filter(other=>other!==id && canAct(run,other) && canLead(run,other));

function paymentLine(run) {
  const work=run.work;
  if (!work || run.won || run.lost) return "";
  const lines=[(isCopy(run) ? "Scribe · " : "Reader · ")+nameOf(work.reader)];
  const cost=work.recipe.stageCosts[run.stage];
  if (work.paid.includes(run.stage)) lines.push("Stage paid");
  else {
    if (cost.sleep) lines.push("Sleep −"+cost.sleep+" each");
    if (cost.strain!=="none") lines.push("Strain −1 "+(cost.strain==="lead"?"lead":"each"));
    if (cost.ingredients) lines.push("Spend "+cost.ingredients);
  }
  if (work.wards.length) lines.push("Wards · "+work.wards.map(w=>w.name).join(", "));
  return lines.join("  ·  ");
}

export function stageContext(actor, run) {
  const stage = run.stages[run.stage];
  const returning = !run.pending && run.returns.includes(actor.id) && !run.won && !run.lost;
  return { ...run, tokens: actor.system.rest.tokens, current: stage,
    canRefresh:actor.system.rest.tokens>0 && actor.system.focus.value>0 && !!skills(actor).length,
    paymentLine:paymentLine(run), canLead:canLead(run,actor.id), copy:isCopy(run),
    toxicity: toxicity(actor.system.conditions),
    canDrink: run.who.includes(actor.id) && !run.pending && !run.returns.length &&
      actor.system.rest.tokens < actor.system.rest.max && !!draught(actor),
    position: Math.min(run.stage + 1, run.stages.length),
    limit: run.allowed ?? "∞", pay: run.pending?.actor === actor.id,
    acting: canAct(run, actor.id) && !run.returns.length,
    returning, waiting: run.returns.length && !run.pending && !run.won && !run.lost,
    offered: run.offers.some(o => o.actor === actor.id),
    offerNames: run.offers.filter(o => o.lead === actor.id).map(o => nameOf(o.actor)).join(", "),
    remaining: run.stages.slice(run.stage + 1).map(s => s.goal).join(" → "),
    choices: assistTargets(run,actor.id).length,
    returningNames: run.returns.map(nameOf).join(", ")
  };
}

async function lead(actor, run, preselect, assist = false, prepare = false) {
  requireRule(canAct(run, actor.id), "Wait for your next action.");
  const cards = skills(actor);
  if (!cards.length && !assist && !prepare) {
    if (await prompt("No approach card", "<p>This attempt will fail automatically. You may instead let another participant lead.</p>", "Accept failure"))
      return stageAction(run,"noCard",actor);
    return;
  }
  requireRule(cards.length, "No approach cards available.");
  const pairs = cards.flatMap(card => assist
    ? APPROACHES.filter(a => card.system.worth(a) > 0)
      .map(approach => ({card,approach,value:card.system.worth(approach)}))
    : [{card}]);
  requireRule(pairs.length, "No positive Skill rating available.");
  const byName = value => option(value, value);
  const cardOptions = pairs.map(({card,approach,value},i) => option(i,
    card.name + " · " + (assist ? approach + " " + value : APPROACHES.filter(a=>card.system.worth(a)).map(a=>a+" "+card.system.worth(a)).join(", ")), preselect === card.id)).join("");
  const offers = run.offers.filter(o => o.lead === actor.id);
  const allies = assistTargets(run,actor.id);
  const tools = actor.items.filter(i => usableEquipment(i) && i.system.bonus?.approach);
  const secrets = assist ? [] : await listSecrets(run,actor);
  const learned = stageSkills(actor.system.learned,actor.system.nodes);
  const prep = prepare && game.user.isGM ? field("prepDeck", "Preparation deck",
    list((await library("Cards")).map(d => option(d.uuid,d.name)), "Current opposition")) : "";
  const form = await prompt(assist ? "Offer assistance" : prepare ? "Risky preparation" : run.stages[run.stage].goal,
    field("pair",assist ? "Card and approach" : "Approach card",cardOptions) + '<p data-edge></p>'
    + '<label>' + (prepare ? "Plan and benefit" : "How do you help or act?") + '<input required name="method"></label>'
    + (assist ? field("lead","Help",allies.map(id => option(id,nameOf(id))).join("")) :
      prep + field("push","Push","") + field("tool","Tool","")
      + field("training","Training · lead 1 counts as 2",list(learned.trainings.map(byName)))
      + field("knowledge","Skill tag or Know-how · advantage",list(learned.tags.map(byName)))
      + field("secret","Secret", list(secrets.map(i => option(i.uuid, i.label))))
      + field("helper","Accept help",list(offers.map(o =>
        option(o.actor,nameOf(o.actor) + " +" + o.rating + " · " + o.method))))
      + (game.user.isGM ? field("mode","Conditions",modes)
        + '<label>Net motivation<input type="number" name="motive" min="-3" max="3" value="0"></label>'
        : "<p>The GM confirms your method and circumstances before the draw.</p>")),
    assist ? "Offer card" : "Commit", root => {
      const fields = root.elements;
      const update = () => {
        const { card, approach } = pairs[fields.pair.value];
        root.querySelector("[data-edge]").textContent = card.system.edge;
        if (assist) return;
        fields.push.innerHTML = list(cards.filter(c=>c!==card && APPROACHES.some(a=>card.system.worth(a)>0 && c.system.worth(a)>0))
        .map(c=>option(c.id,c.name)));
      fields.tool.innerHTML = list(tools.map(i=>option(i.id,i.name+" · "+i.system.bonus.approach)));
    };
      fields.pair.addEventListener("change",update);
      update();
    });
  if (!form) return;
  const { card, approach } = pairs[form.get("pair")];
  await stageAction(run, assist ? "offer" : "lead", actor, {
    ...Object.fromEntries(form), card: card.id, approach, prepare,
    mode: Number(form.get("mode")), motive: Number(form.get("motive"))
  });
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
  if (action === "prepare") {
    const data = await prompt("Prepare", field("risk","Preparation", option("risk","Test for an agreed benefit")
      + option("free","Simple action without a test")) + "<label>Simple action<input name='method'></label>", "Continue");
    if (!data) return;
    if (data.get("risk") === "risk") return lead(actor,run,null,false,true);
    requireRule(data.get("method").trim(), "Describe the preparation.");
    return stageAction(run,action,actor,{ method: data.get("method") });
  }
  if (action === "return" || action === "refresh") {
    const back = action === "return";
    const data = await prompt(back ? "Inspiration · return one" : "Refresh · spend 1 token",
      (back ? "" : "<p>Choose up to "+actor.system.focus.value+" cards. Each replacement costs one Focus.</p>")
      + skills(actor).map(c => '<label><input type="' + (back ? "radio" : "checkbox")
        + '" name="cards" value="' + c.id + '"> ' + esc(c.name) + '</label>').join(""),
      back ? "Return to deck" : "Exchange");
    if (!data) return;
    return stageAction(run,action,actor,{ cards: data.getAll("cards"), card: data.get("cards") });
  }
  if (action === "close" && !run.won && !run.lost) {
    if (!await prompt("End this attempt?", "<p>Keep unplayed cards. Spent resources stay spent.</p>", "End challenge")) return;
  }
  return stageAction(run,action,actor);
}
