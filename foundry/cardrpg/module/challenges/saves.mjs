import { collectSkillBonuses, conditionSway, resolveFateCheck } from "../resolve.mjs";
import { deckOf, dealSkillHand, discardSkillCards, isReserved } from "../decks.mjs";
import { APPROACHES, bestApproach, resultFor, requireRule } from "./rules.mjs";
import { monsterCards, fillMonster } from "./approaches.mjs";
import { prompt, field, option, esc } from "./forms.mjs";

const ns = "cardrpg";
const queued = new Map();

async function choose({title, description, options, button}) {
  const form = await prompt(title, "<p>" + esc(description) + "</p>"
    + field("answer", "Your choice", options.map(([key,text]) => option(key,text)).join("")), button);
  return form?.get("answer") ?? null;
}

export function registerSaves() {
  CONFIG.queries["cardrpg.saveChoice"] = async (data, {user}) => {
    if (!user.isGM) return null;
    const actor = await fromUuid(data.uuid);
    if (!actor?.isOwner) return null;
    return choose(data);
  };
}

export function makeSave(actor, targets, why, options={}) {
  const key = actor.uuid ?? actor;
  const task = (queued.get(key) ?? Promise.resolve()).catch(()=>{}).then(()=>save(actor,targets,why,options));
  queued.set(key,task);
  return task.finally(()=>{ if (queued.get(key) === task) queued.delete(key); });
}

async function save(actor, targets, why, {advantage=false, partial="Lessen the effect", failure="", bonus=()=>0, check=false}={}) {
  const npc = actor.type === "npc";
  const controller = npc && actor.token?.getFlag(ns,"bond")?.user;
  const owner = game.users.find(u => u.active && !u.isGM && (!npc || controller===u.id)
    && actor.testUserPermission(u,"OWNER"));
  const title = actor.name + " · " + why;
  async function ask(description,options,button) {
    const data={uuid:actor.uuid,title,description,options,button};
    if (!owner || owner.isSelf || !game.user.isGM) return choose(data);
    try { return await owner.query("cardrpg.saveChoice",data,{timeout:120000}); }
    catch { return choose(data); }
  }
  let cards, pile;
  if (npc) {
    const deck=monsterCards(actor.system);
    pile=fillMonster(deck,actor.getFlag(ns,"approachPile"),actor.system.focus.value,actor.system.skillHandSize.max);
    cards=deck.filter(card=>pile.state.hand.includes(card.id));
  } else {
    await dealSkillHand(actor,{newScene:false});
    cards=deckOf(actor,"skillHand")?.cards.filter(card=>card.type==="skill" && !isReserved(card)) ?? [];
  }
  const choices=cards.map(card=>({
    card, ...bestApproach(targets, a => (npc ? (card.approach===a ? card.value : 0) : (card.system.worth(a) ?? 0))
      + collectSkillBonuses(actor,a).total + bonus(a) + (actor.system.saveBonus ?? 0))
  })).sort((a,b)=>(b.score-b.dc)-(a.score-a.dc));
  let play=choices[0];
  if (play && (!npc || owner)) {
    const id=await ask(Object.entries(targets).map(([a,d])=>a+" "+d).join(" or ")
      + (failure ? ". On failure, "+failure : "") + ". Closing plays the strongest card.",
      choices.map(({card,approach,score,dc})=>[card.id,card.name+" · "+approach+" "+score+" vs "+dc]),"Play and draw Fate");
    play=choices.find(c=>c.card.id===id) ?? play;
    requireRule(npc || deckOf(actor,"skillHand")?.cards.get(play.card.id) && !isReserved(play.card),
      "That card has already been used.");
  }
  if (npc) {
    if (play) {
      pile.state.hand=pile.state.hand.filter(id=>id!==play.card.id);
      pile.state.discard.push(play.card.id);
      pile=fillMonster(monsterCards(actor.system),pile.state,pile.focus,actor.system.skillHandSize.max);
    }
    await actor.update({"flags.cardrpg.approachPile":pile.state,"system.focus.value":pile.focus});
  } else if (play) {
    await discardSkillCards(actor,[play.card.id]);
    await dealSkillHand(actor,{newScene:false});
  }
  const {score,approach,dc}=play ?? bestApproach(targets,()=>0);
  const carried=conditionSway(actor,{approach});
  if (advantage) carried.labels.push("the caster has an enemy adjacent");
  const draw=Number(!!(carried.advantage || advantage))-Number(!!carried.disadvantage);
  const fate=play ? await resolveFateCheck(actor,{score,dc,mode:draw,why:check ? why : "saving throw: "+why})
    : {used:null,swing:0,result:0,special:""};
  const tokens=actor.system.rest?.tokens ?? 0;
  const verdict=play ? resultFor({special:fate.special,total:fate.result,dc,tokens})
    : !check && tokens>0 ? "choice" : "miss";
  let outcome=verdict==="critical" ? "critical" : verdict==="victory" ? "success" : "fail";
  if (verdict==="choice") {
    const spend=await ask((play ? approach+" "+fate.result+" against "+dc : "No approach card available")
      + ". You have "+tokens+" token(s).", [["fail",failure || "Accept the effect"],["pay","Spend one token · "+partial]],check ? "Resolve check" : "Resolve save");
    if (spend==="pay" && actor.system.rest.tokens>0) {
      await actor.update({"system.rest.tokens":actor.system.rest.tokens-1});
      outcome="partial";
    }
  }
  return {...fate,approach,dc,score,carried,draw,outcome,played:play?.card.name ?? null};
}

export async function callSaves(selected=[]) {
  requireRule(game.user.isGM,"GM only.");
  const actors=game.actors.filter(a=>a.type==="character");
  const form=await prompt("Call for saves",'<label>Danger <input name="danger" required placeholder="Falling masonry"></label>'
    + '<p>Enter a difficulty for each available approach.</p>'
    + APPROACHES.map(a=>'<label>'+a+' <input type="number" min="1" name="'+a+'"></label>').join("")
    + '<label>On failure <input name="failure" required></label><label>With one token <input name="partial" value="Avoid the effect"></label>'
    + actors.map(a=>'<label><input type="checkbox" name="actor" value="'+a.id+'" '+(selected.includes(a.id)?"checked":"")+'> '+esc(a.name)+'</label>').join(""),"Call for saves");
  if (!form) return;
  const targets=Object.fromEntries(APPROACHES.filter(a=>form.get(a)).map(a=>[a,Number(form.get(a))]));
  bestApproach(targets,()=>0);
  requireRule(form.getAll("actor").length,"Select at least one character.");
  for (const actor of actors.filter(a=>form.getAll("actor").includes(a.id))) {
    const failure=form.get("failure"), partial=form.get("partial");
    const result=await makeSave(actor,targets,form.get("danger"),{failure,partial});
    const note=result.outcome==="fail" ? failure : result.outcome==="partial" ? partial : "Clear";
    const line=[actor.name,form.get("danger"),result.played ? result.approach+" "+result.result+" vs "+result.dc : "No card",
      result.special || result.outcome,note].join(" · ");
    await ChatMessage.create({content:"<p>"+esc(line)+"</p>"});
  }
}
