import { readEdge, clearEdge, edgeLine } from "../resolve.mjs";
import { settleCheck } from "./settle.mjs";
import { deckOf, dealSkillHand, discardSkillCards, isReserved } from "../decks.mjs";
import { APPROACHES, bestApproach, resultFor, requireRule } from "./rules.mjs";
import { monsterCards, fillMonster } from "./approaches.mjs";
import { prompt, esc } from "./forms.mjs";

const ns = "cardrpg";
const queued = new Map();

import { combine, optionsFor, routes, chooseMonster, totals, scoreLine, steadfastNote } from "./play.mjs";
import { hand, contribute, readSelection, modeLine } from "./selection.mjs";
import { applyTaint } from "../decks/play.mjs";
import { postResult, fateWord, TONES } from "../chat-result.mjs";
import { saveTactics } from "../tactic-rules.mjs";

const decisions=new Map();
/** Difficulties the GM has moved a waiting save to, by its id. Kept here, on the GM, not on the actor. */
const adjusted=new Map();
const ADJUST=[-4,6];
const shifted=(targets,by)=>Object.fromEntries(Object.entries(targets).map(([a,dc])=>[a,Math.max(Math.min(dc,1),dc+by)]));
/** What a save the GM called off returns: the danger passes, and nothing is spent. */
const WAIVED={outcome:"success",waived:true,result:0,score:0,dc:0,draw:0,special:"",swing:0,approach:"—",
  carried:{labels:[]},played:null};

/**
 * **The GM moves a waiting save's difficulty, or calls it off.**  [BUILT 2026-12-23]
 *
 * Both are buttons on the save's card: a minus and a plus for every difficulty at once, and an X.
 * The difficulty can move only while the save is waiting to be played, because after the draw it
 * has already been compared. Calling it off works at either point and counts as the danger passing.
 */
export async function adjustSave(actor, by) {
  requireRule(game.users.activeGM?.isSelf, "Only the active GM changes a save.");
  const data=actor.getFlag(ns,"pendingSave");
  requireRule(data?.phase==="play" && decisions.has(data.id), "Change the difficulty before the save is made.");
  const adjust=Math.max(ADJUST[0],Math.min(ADJUST[1],(data.adjust ?? 0)+Math.sign(Number(by) || 0)));
  const base=data.base ?? data.targets;
  const targets=shifted(base,adjust);
  adjusted.set(data.id,targets);
  await actor.setFlag(ns,"pendingSave",{...data,base,adjust,targets});
}

export async function waiveSave(actor) {
  requireRule(game.users.activeGM?.isSelf, "Only the active GM calls off a save.");
  const data=actor.getFlag(ns,"pendingSave");
  requireRule(data?.id && decisions.has(data.id), "This save is no longer waiting.");
  return deliver({id:data.id,answer:{waive:true}},game.user);
}

/*
 * **A save is answered on the tray, not in a dialog.**  [CHANGED 2026-12-23]
 *
 * The question waits on the actor as `pendingSave`, which every client can see, so the tray of
 * whoever answers for this actor turns to the skill side and shows it where a creature's intent
 * card sits: the difficulties, what failing costs, and the buttons. The halves go into the two
 * stacks the way an action card's do. Nothing here opens a window any more; this only brings the
 * tray up on the client that is meant to answer.
 */
async function showSave(actor) {
  const { CardRPGTray } = await import("../tray.mjs");
  CardRPGTray.openFor(actor);
}

/** Whether this client is the one that answers for this actor: its player, or the GM if none is on. */
export function answersFor(actor) {
  if (!actor?.isOwner) return false;
  const player = game.users.some(u=>u.active && !u.isGM && actor.testUserPermission(u,"OWNER"));
  return player ? !game.user.isGM : game.user.isGM;
}

function deliver({id,answer},user) {
  const wait=decisions.get(id);
  if (!wait || !answer || !wait.actor.testUserPermission(user,"OWNER")) return false;
  decisions.delete(id);
  wait.resolve(answer);
  return true;
}

// The owner answers in their own time and sends the answer separately, so a slow reply
// is never lost to a query timeout. Until then the decision waits on the tray.
export async function answerSave(actor, reply) {
  const data=actor.getFlag(ns,"pendingSave");
  if (!data?.id || !reply) return false;
  const gm=game.users.activeGM;
  if (!gm) { ui.notifications.warn("Connect a GM to resolve this save."); return false; }
  const request={id:data.id,answer:reply};
  const ok=gm.isSelf ? deliver(request,game.user) : await gm.query("cardrpg.saveAnswer",request);
  if (!ok) ui.notifications.warn("This save is no longer waiting for that decision.");
  // A GM answering for several characters at once is taken to the next one still waiting.
  else if (game.user.isGM) {
    const next=game.actors.find(a=>a.id!==actor.id && a.getFlag(ns,"pendingSave")?.phase && answersFor(a));
    if (next) void showSave(next);
  }
  return !!ok;
}

export async function resumeSave(actor) {
  const data=actor.getFlag(ns,"pendingSave");
  if (!data?.id || !actor.isOwner) return;
  return showSave(actor);
}

// A player's spell or trap can force a save on a creature or a character they do not own.
// The owner still makes every choice, so the request is checked for shape, not ownership.
function saveRequest(a,targets,why,options,user) {
  requireRule(game.users.activeGM?.isSelf && user?.active && ["character","npc"].includes(a?.type),"Choose a creature or character.");
  const keys=Object.keys(targets ?? {});
  requireRule(keys.length && keys.every(k=>APPROACHES.includes(k) && Number.isSafeInteger(targets[k])),"Invalid save difficulties.");
  const text=v=>typeof v==="string" ? v.slice(0,200) : undefined;
  /* -1 is disadvantage: a Tactic can move a save either way (resolveCondition). */
  const clean={advantage:Math.sign(Number(options?.advantage)||0),check:!!options?.check};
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
    void showSave(actor);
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
  else void showSave(actor).catch(console.warn);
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
  let info=totals(targets)+" · "+(failure||"Full effect on failure")+" · One token: "+partial;
  // What the tray prints on the save's card, in pieces rather than one sentence.
  const card={why,targets,failure:failure||"Full effect on failure",partial};
  const context={save:!check,bonus:bonus??(a=>bonuses[a]??0)};
  /* [RULED 2026-12-31] The Long Odds and The Running Commentary read a save's draw as well. The
   * caller's mode is -1, 0 or 1; the Gambler's advantage cancels a disadvantage or adds one. */
  const tactic=saveTactics(actor);
  let mode=Math.sign(Number(advantage)||0);
  if (tactic.advantage) mode=mode<0 ? 0 : 1;
  let parts=[],draw=mode,suggested=mode;
  let pile;
  if (npc) {
    pile=await monsterHand(actor);
    const halves=actor.system.focus.value ? pile.options.map(h=>contribute(actor,[h],{},context)[0]) : [];
    parts=chooseMonster(halves,targets,actor.system.focus.value,!!actor.system.rest.tokens,mode);
  } else {
    await dealSkillHand(actor);
    if (actor.system.focus.value && hand(actor).length) {
      const request=await ask(actor,{title,info,...card,phase:"play",mode,check,
        bonuses:Object.fromEntries(APPROACHES.map(a=>[a,context.bonus(a)]))});
      const id=actor.getFlag(ns,"pendingSave")?.id;
      if (adjusted.has(id)) {
        targets=adjusted.get(id);
        adjusted.delete(id);
        card.targets=targets;
        info=totals(targets)+info.slice(info.indexOf(" · "));
      }
      if (request.waive) return WAIVED;
      if (request.accept && !check) {
        await saveCard(actor,why,{check,failure,partial,targets,outcome:"fail",accepted:true});
        return {outcome:"fail",result:0,score:0,dc:0,draw:0,special:"",swing:0,carried:{labels:[]}};
      }
      parts=readSelection(actor,request,context);
    }
  }
  // The draw the GM works out: the save's own advantage, the halves, and the tray's claim.
  const claim=npc ? null : readEdge(actor);
  const play=parts.length ? combine(parts,{mode:suggested,edge:claim?.mode??0,edgeWhy:edgeLine(claim)}) : {scores:{}};
  if (parts.length && !npc) draw=play.mode;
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
    if (claim) await clearEdge(actor);
  }
  /*
   * **[RULED 2026-12-24] Fate is drawn even with no card to play.** A save with nothing committed
   * has no approach to meet a difficulty, so only a kept Critical saves and a kept Miss fails, as it
   * does for a half whose approach the save does not take.
   */
  /* **[FIXED 2026-12-25]** A save names itself on the reveal, *saving throw: Dazed*, as a check
   * names its approach. The approach-card rework of 2026-12-19 dropped the prefix, and the reveal
   * then showed a save's card captioned with the condition alone. */
  const said=[...(tactic.advantage ? [tactic.advantage] : [])];
  if (tactic.cancels && draw>0) { draw=0; said.push(tactic.cancels); }
  if (said.length) await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),
    content:'<div class="cardrpg"><p><strong>'+esc(actor.name)+'</strong> saves: <em>'+said.map(esc).join("; ")+'</em>.</p></div>'});
  /* [BUILT 2026-12-27] Through settle.mjs. A save is not an action, so nothing refuses it; a check
   * the GM called fires the check moment and may be held to a bargain, as any check. */
  const {roll:fate,result,held,token}=await settleCheck(actor,{play,targets,score:best.score,dc:best.dc,mode:draw,
    why:check ? why : "saving throw: "+why,action:false,moment:check,answerable:check,tokenable:!!partial});
  let outcome=result==="critical" ? "critical" : result==="victory" ? "success" : held ? "partial" : "fail";
  if (parts.length) {
    if (npc) await monsterHand(actor); else await dealSkillHand(actor);
  }
  let paid=false;
  /*
   * **[RULED 2026-12-24] A token adds +2 on a save as it does on a check**, and it is offered only
   * when that +2 reaches a difficulty. The relief, or Decisive's full success, is what reaching buys.
   * It used to be offered on any ordinary failure, so Decisive and one token beat any shortfall.
   */
  if (token) {
    const answer=npc ? "pay" : await ask(actor,{title,phase:"token",info,...card,relief:play.decisive?"Full success":partial});
    if (answer?.waive) return {...WAIVED,draw,played:parts.map(p=>p.title).join(" + ")||null};
    const spend=answer==="pay";
    if (spend && actor.system.rest.tokens>0) {
      await actor.update({"system.rest.tokens":actor.system.rest.tokens-1});
      outcome=play.decisive?"success":"partial";
      paid=true;
    }
  }
  const played=parts.map(p=>p.title).join(" + ")||null;
  await saveCard(actor,why,{check,failure,partial,targets,outcome,play,fate,best,draw,paid,played});
  // The reasons go back to the caller, whose own line says what moved the draw.
  return {...fate,...best,carried:{labels:play.reasons ?? []},draw,outcome,played};
}

/*
 * **One card per save, outcome first**  [CHANGED 2026-12-24]: it was two lines, the draw from here
 * and the result from the caller, with the result last. See chat-result.mjs.
 */
const SAVE_WORDS={critical:"Critical",success:"Saved",partial:"Partial",fail:"Failed"};
const CHECK_WORDS={critical:"Critical",success:"Success",partial:"Partial",fail:"Fail"};
function saveCard(actor,why,{check,failure,partial,targets,outcome,play=null,fate=null,best=null,draw=0,paid=false,played=null,accepted=false}) {
  const effect=outcome==="fail" ? (failure||"Full effect") : outcome==="partial" ? partial : check ? "" : "No effect";
  const lines=played && play ? [scoreLine(play,targets,fate.swing),
    "Fate "+fateWord(fate)+" · "+modeLine(draw,play), "Played "+played]
    : accepted ? ["Took the full effect without playing a card.", "Against "+totals(targets)]
    : ["No card played: only a Critical saves.", "Fate "+fateWord(fate)+" · against "+totals(targets)];
  return postResult({ outcome:(check?CHECK_WORDS:SAVE_WORDS)[outcome] ?? outcome, tone:TONES[outcome] ?? "plain",
    title:why, who:actor.name, headline:effect, lines,
    notes:[steadfastNote(play), paid ? "One token spent." : ""] }, { fate:fate?.used ?? null, actor });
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
    /* The save posts its own result card (save, above); only a save the GM called off says so here. */
    if (result.waived) await postResult({ outcome:"Called off", tone:"plain", title:danger, who:actor.name,
      headline:"Called off by the GM", lines:["The danger passes. Nothing is spent."] }, { actor });
  }));
}
