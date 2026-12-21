import { resolveFateCheck } from "../resolve.mjs";
import { deckOf, dealSkillHand, discardSkillCards, isReserved } from "../decks.mjs";
import { APPROACHES, bestApproach, resultFor, requireRule } from "./rules.mjs";
import { monsterCards, fillMonster } from "./approaches.mjs";
import { prompt, field, option, esc } from "./forms.mjs";

const ns = "cardrpg";
const queued = new Map();

import { combine, optionsFor, routes, verdict, chooseMonster, totals } from "./play.mjs";
import { choosePlay, hand, contribute, readSelection, modeLine } from "./selection.mjs";
import { applyTaint } from "../decks/play.mjs";

const decisions=new Map();

async function dialog(actor, data) {
  if (data.phase==="token") {
    const form=await prompt(data.title,"<p>"+esc(data.info)+"</p>"+
      field("choice","Choose",option("fail","Accept the effect")+option("pay","Spend one token · "+data.relief)),"Resolve");
    return form?.get("choice") ?? null;
  }
  return choosePlay(actor,{...data,save:true,tags:actor.system.learned?.skillTags??[]});
}

function deliver({id,answer},user) {
  const wait=decisions.get(id);
  if (!wait || !answer || !wait.actor.testUserPermission(user,"OWNER")) return false;
  decisions.delete(id);
  wait.resolve(answer);
  return true;
}

// The owner answers in their own time and sends the answer separately, so a slow reply
// is never lost to a query timeout. Closing the window leaves the decision in the tray.
async function answer(actor, data) {
  const reply=await dialog(actor,data);
  if (!reply) return;
  const gm=game.users.activeGM;
  if (!gm) return ui.notifications.warn("Connect a GM to resolve this save.");
  const request={id:data.id,answer:reply};
  const ok=gm.isSelf ? deliver(request,game.user) : await gm.query("cardrpg.saveAnswer",request);
  if (!ok) ui.notifications.warn("This save is no longer waiting for that decision.");
}

export async function resumeSave(actor) {
  const data=actor.getFlag(ns,"pendingSave");
  if (!data?.id || !actor.isOwner) return;
  return answer(actor,data);
}

// A player's spell or trap can force a save on a creature or a character they do not own.
// The owner still makes every choice, so the request is checked for shape, not ownership.
function saveRequest(a,targets,why,options,user) {
  requireRule(game.users.activeGM?.isSelf && user?.active && ["character","npc"].includes(a?.type),"Choose a creature or character.");
  const keys=Object.keys(targets ?? {});
  requireRule(keys.length && keys.every(k=>APPROACHES.includes(k) && Number.isSafeInteger(targets[k])),"Invalid save difficulties.");
  const text=v=>typeof v==="string" ? v.slice(0,200) : undefined;
  const clean={advantage:!!options?.advantage,check:!!options?.check};
  for (const k of ["partial","failure"]) if (text(options?.[k])!==undefined) clean[k]=text(options[k]);
  // Bonuses belong to the saving character, so only its owner may supply them.
  if (a.testUserPermission(user,"OWNER") && options?.bonuses)
    clean.bonuses=Object.fromEntries(APPROACHES.map(k=>[k,Number.isSafeInteger(options.bonuses[k]) ? options.bonuses[k] : 0]));
  return {why:text(why) ?? "Save",options:clean};
}

export function registerSaves() {
  CONFIG.queries["cardrpg.saveChoice"]=async ({uuid,data},{user})=>{
    if (!user.isGM) return false;
    const actor=await fromUuid(uuid);
    if (!actor?.isOwner) return false;
    void answer(actor,data);
    return true;
  };
  CONFIG.queries["cardrpg.saveAnswer"]=(request,{user})=>deliver(request,user);
  CONFIG.queries["cardrpg.requestSave"]=async ({uuid,targets,why,options},{user})=>{
    const a=await fromUuid(uuid);
    const checked=saveRequest(a,targets,why,options,user);
    const {used,...result}=await makeSave(a,targets,checked.why,checked.options);
    return {...result,used:used?.toObject?.()??null};
  };
}

async function ask(actor,data) {
  const owner=game.users.find(u=>u.active && !u.isGM && actor.testUserPermission(u,"OWNER"));
  const id=foundry.utils.randomID();
  data={...data,id};
  const reply=new Promise(resolve=>decisions.set(id,{actor,resolve}));
  await actor.setFlag(ns,"pendingSave",data);
  // The owner's client sends its answer through cardrpg.saveAnswer whenever it is ready.
  // A closed window, a disconnect or a failed request leaves the same decision in the tray.
  if (owner) owner.query("cardrpg.saveChoice",{uuid:actor.uuid,data},{timeout:30000}).catch(console.warn);
  else dialog(actor,data).then(answer=>deliver({id,answer},game.user)).catch(console.warn);
  return reply;
}

export function makeSave(actor,targets,why,options={}) {
  if (game.users.activeGM && !game.users.activeGM.isSelf) {
    const {bonus,...serial}=options;
    if (bonus) serial.bonuses=Object.fromEntries(APPROACHES.map(a=>[a,bonus(a)]));
    return game.users.activeGM.query("cardrpg.requestSave",{uuid:actor.uuid,targets,why,options:serial},{timeout:3600000});
  }
  const key=actor.uuid ?? actor;
  const task=(queued.get(key)??Promise.resolve()).catch(()=>{}).then(async()=>{
    const npc=actor.type==="npc";
    if (!npc) await actor.setFlag(ns,"pendingSave",{waiting:true});
    try {
      if (!npc) {
        const {interruptSelections}=await import("./runtime.mjs");
        while (await interruptSelections(actor)==="wait") await new Promise(resolve=>setTimeout(resolve,300));
      }
      return await save(actor,targets,why,options);
    } finally {
      if (!npc) await actor.unsetFlag(ns,"pendingSave");
    }
  });
  queued.set(key,task);
  return task.finally(()=>{if (queued.get(key)===task) queued.delete(key);});
}

export async function monsterHand(actor, reset=false, endScene=false) {
  const cards=monsterCards(actor.system);
  const extra=actor.getFlag(ns,"intruders")??[];
  const previous=actor.getFlag(ns,"approachPile");
  const limit=actor.system.skillHandSize.max;
  const {state}=fillMonster(cards,reset?null:previous,actor.system.focus.value,0);
  const all=[...cards,...extra];
  const known=new Set(all.map(c=>c.id));
  for (const k of ["hand","pile","discard"]) state[k]=state[k].filter(id=>known.has(id));
  for (const c of extra) {
    if (state.hand.includes(c.id) || state.pile.includes(c.id) || state.discard.includes(c.id)) continue;
    if (reset) state.pile.push(c.id);
    else if (c.fast && c.type==="doubt") {
      const playable=state.hand.filter(id=>cards.some(b=>b.id===id));
      if (state.hand.length>=limit && playable.length) {
        const id=playable[Math.floor(Math.random()*playable.length)];
        state.discard.push(...state.hand.splice(state.hand.indexOf(id),1));
      }
      (state.hand.length<limit?state.hand:state.discard).push(c.id);
    } else state.discard.push(c.id);
  }
  if (endScene) {
    const doubt=state.hand.filter(id=>extra.some(c=>c.id===id && c.type==="doubt"));
    state.hand=state.hand.filter(id=>!doubt.includes(id)); state.discard.push(...doubt);
  }
  const spent=[];
  while (state.hand.length<limit) {
    if (!state.pile.length) state.pile=state.discard.splice(0);
    if (!state.pile.length) break;
    const [id]=state.pile.splice(Math.floor(Math.random()*state.pile.length),1);
    const card=all.find(c=>c.id===id);
    if (card.type==="taint") { spent.push(id); await applyTaint(actor,card); }
    else state.hand.push(id);
  }
  state.discard.push(...spent);
  await actor.setFlag(ns,"approachPile",state);
  return {state,options:optionsFor(cards.filter(c=>state.hand.includes(c.id)))};
}

async function save(actor,targets,why,{advantage=false,partial="Lessen the effect",failure="",bonus,bonuses={},check=false}={}) {
  const npc=actor.type==="npc";
  const title=actor.name+" · "+why;
  const info=totals(targets)+" · "+(failure||"Full effect on failure")+" · One token: "+partial;
  const context={save:!check,bonus:bonus??(a=>bonuses[a]??0)};
  const mode=Number(advantage);
  let parts=[],draw=mode,suggested=mode;
  let pile;
  if (npc) {
    pile=await monsterHand(actor);
    const halves=actor.system.focus.value ? pile.options.map(h=>contribute(actor,[h],{},context)[0]) : [];
    parts=chooseMonster(halves,targets,actor.system.focus.value,!!actor.system.rest.tokens,mode);
  } else {
    await dealSkillHand(actor);
    if (actor.system.focus.value && hand(actor).length) {
      const request=await ask(actor,{title,info,phase:"play",mode,check,
        bonuses:Object.fromEntries(APPROACHES.map(a=>[a,context.bonus(a)]))});
      if (request.accept && !check) return {outcome:"fail",result:0,score:0,dc:0,draw:0,special:"",swing:0,carried:{labels:[]}};
      parts=readSelection(actor,request,context);
      requireRule([-1,0,1].includes(request.mode),"Invalid draw mode.");
      draw=request.mode;
      // The dialog starts from the save's own advantage, so its circumstances replace it.
      if ([-1,0,1].includes(request.circumstance)) suggested=request.circumstance;
    }
  }
  // The suggestion the GM computes. A player may still override it (approach-cards 4).
  const play=parts.length ? combine(parts,{mode:suggested}) : {scores:{}};
  const best=routes(play,targets)[0]??{approach:"—",score:0,dc:0};
  if (parts.length) {
    const ids=parts.map(p=>p.card);
    const update={"system.focus.value":actor.system.focus.value-ids.length};
    if (npc) {
      draw=play.mode;
      pile.state.hand=pile.state.hand.filter(id=>!ids.includes(id));
      pile.state.discard.push(...ids);
      update["flags.cardrpg.approachPile"]=pile.state;
    } else await discardSkillCards(actor,ids);
    await actor.update(update);
  }
  const fate=parts.length ? await resolveFateCheck(actor,{...best,mode:draw,why})
    : {used:null,swing:0,result:0,special:""};
  const result=parts.length ? verdict(play,targets,fate) : "fail";
  let outcome=result==="critical" ? "critical" : result==="victory" ? "success" : "fail";
  if (parts.length) {
    await ChatMessage.create({content:"<p>"+esc(title+" · "+totals(play.scores,fate.swing)+" vs "+totals(targets)
      +" · "+modeLine(draw,play)+" · Fate "+(fate.special||fate.swing))+"</p>"});
    if (npc) await monsterHand(actor); else await dealSkillHand(actor);
  }
  if (result==="fail" && actor.system.rest.tokens>0 && (!check || parts.length) && partial) {
    const spend=npc || (await ask(actor,{title,phase:"token",info,relief:play.decisive?"Full success":partial}))==="pay";
    if (spend && actor.system.rest.tokens>0) {
      await actor.update({"system.rest.tokens":actor.system.rest.tokens-1});
      outcome=play.decisive?"success":"partial";
    }
  }
  // The reasons go back to the caller, whose own line says what moved the draw.
  return {...fate,...best,carried:{labels:play.reasons ?? []},draw,outcome,played:parts.map(p=>p.title).join(" + ")||null};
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
  return runSaves(actors.filter(a=>form.getAll("actor").includes(a.id)),
    {danger:form.get("danger"),targets,failure:form.get("failure"),partial:form.get("partial")});
}

/**
 * Call one save for each of these actors and post each result. Shared by the dialog above, the
 * Table Board's Save tab and the `@Save` journal link. Creatures save too: `makeSave` draws
 * their card from the kind's approach pile.
 */
export async function runSaves(actors,{danger,targets,failure,partial="Avoid the effect"}) {
  requireRule(game.user.isGM,"GM only.");
  bestApproach(targets,()=>0);
  requireRule(actors.length,"Select at least one character.");
  requireRule(String(danger ?? "").trim() && String(failure ?? "").trim(),"Name the danger and what failing costs.");
  await Promise.all(actors.map(async actor=>{
    const result=await makeSave(actor,targets,danger,{failure,partial});
    const note=result.outcome==="fail" ? failure : result.outcome==="partial" ? partial : "Clear";
    const line=[actor.name,danger,result.played ? result.approach+" "+result.result+" vs "+result.dc : "No card",
      result.special || result.outcome,note].join(" · ");
    await ChatMessage.create({content:"<p>"+esc(line)+"</p>"});
  }));
}
