import { combine, routes, totals, scoreLine, steadfastNote } from "./play.mjs";
import { CARDRPG } from "../config.mjs";
import { readSelection, modeLine, helperRequest, groupOf, groupsOf, TREATMENT, REPAIR } from "./selection.mjs";
import { registerSaves } from "./saves.mjs";
import { beginStep, beginWorking, unlockWorking, payStage, settleWorking, workingData, recoverWork } from "./working.mjs";
import { ritualBonus } from "./recipe-rules.mjs";
import { ritualMishap, stageTwist, payTwistBurns, readObstacle, writeObstacle, inTurn } from "../checks.mjs";
import { allStacks, removeWound, available, isReserved, deckOf, dealSkillHand, discardSkillCards } from "../decks.mjs";
import { resolveUse, resolveRepair, readEdge, clearEdge, edgeLine } from "../resolve.mjs";
import { requireCheck, settleCheck } from "./settle.mjs";
import { postResult, fateWord, TONES } from "../chat-result.mjs";
import { usableEquipment } from "../equipment.mjs";
import { carriesItem, onceReady, takeOnce } from "../once.mjs";
import { APPROACHES, bestApproach, beginRun, canAct, drawOpposition, requireRule, resistance, sameTurn, settle } from "./rules.mjs";

const QUERY = "cardrpg.stageAction";
export const SURVEYOR = "Surveyor's Chain";
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const actorFor = id => game.actors.get(id);
const handOf = a => deckOf(a, "skillHand");
const active = () => game.scenes.active;

export function staged(scene = active()) {
  const run = readObstacle(scene).challenge;
  if (run?.mode !== "staged") return null;
  const full = game.user.isGM && game.items.get(run.session)?.getFlag("cardrpg","privateRun");
  return full ? JSON.parse(full) : run;
}

function checkDeck(deck, goal) {
  requireRule(deck?.documentName === "Cards" && deck.type === "deck" && deck.cards.size
    && deck.cards.every(c => c.type === "challenge"),
  "Choose a non-empty Challenge deck for " + goal + ".");
  for (const card of deck.cards) {
    difficulties(card.system,{modifier:0});
    requireRule(card.system.hint?.trim(),"Add a GM hint to "+card.name+".");
  }
  return {
    remaining: [],
    cards: deck.cards.map(card => ({ name: card.name, ...card.toObject().system }))
  };
}

/*
 * The card's printed difficulties, the stage's own modifier and the GM's: `adjust` is the whole
 * run's, moved on the challenge card [BUILT 2026-12-23], and it lasts until the GM moves it again.
 * The GM's minus stops at 1, so lowering an easy card never makes a free success; what the
 * challenge itself sets (a stage's modifier) is left as written.
 */
export const ADJUST_RANGE = [-4, 6];
function difficulties(face, stage, adjust = 0) {
  const keys=APPROACHES.filter(a=>Number.isSafeInteger(face.overrides?.[a]));
  requireRule([2,3].includes(keys.length),"Set two or three explicit difficulties for "+face.name+".");
  return Object.fromEntries(keys.map(a=>{
    const base=resistance(face,a,stage.modifier ?? 0);
    return [a,Math.max(Math.min(base,1),base+adjust)];
  }));
}

async function drawFace(run, index = null) {
  const session=game.items.get(run.session);
  const piles=foundry.utils.deepClone(session.getFlag("cardrpg","piles"));
  const pile=piles[session.getFlag("cardrpg","slots")[run.stage]];
  const face=index===null ? drawOpposition(pile) : pile.cards[index];
  requireRule(face,"Choose a valid opposition card.");
  run.targets=difficulties(face,run.stages[run.stage],run.adjust ?? 0);
  run.face=face;
  run.attemptId=foundry.utils.randomID();
  run.revealed=false;
  await session.setFlag("cardrpg","piles",piles);
}

/** The most failures a GM may allow by hand. */
export const ALLOW_MAX = 9;
/** Lower a counted allowance by n, never below the failures already taken. */
export function lowerAllowance(run, n) {
  return Math.max(run.failures ?? 0, (run.allowed ?? 0) - n);
}

// Send only information needed by the player tray. Store the complete revision on the GM item.
export function playerView(run) {
  const {mode,id,revision,session,who,note,allowed,failures,stage,won,lost,ritual,offers}=run;
  const {pending,last,work}=run;
  return {mode,id,revision,session,who,note,allowed,failures,stage,won,lost,ritual,offers,
    attemptId:run.attemptId,treatment:run.treatment??null,repair:run.repair??null,
    consequence:lost ? run.consequence : "",
    stages:run.stages.map((s,i)=>i===stage ? {goal:s.goal,mode:s.mode??0,
      face:run.face?.name && run.face.name!==s.goal ? run.face.name : "",
      label:run.revealed ? totals(run.targets) : ""} : {}),
    pending:pending ? {actor:pending.actor,name:pending.name,total:pending.total,dc:pending.dc,
      face:pending.face,helper:pending.helper,decisive:pending.decisive,boost:pending.boost} : null,
    last:last ? {name:last.name,outcome:last.outcome,twisted:!!last.twisted} : null,
    work:work ? {reader:work.reader,paid:work.paid,wards:work.wards.map(w=>({name:w.name})),
      recipe:{effect:work.recipe.effect,stageCosts:work.recipe.stageCosts}} : null};
}

async function publish(scene, run) {
  run.revision++;
  const session=game.items.get(run.session);
  await session.setFlag("cardrpg","privateRun",JSON.stringify(run));
  await writeObstacle(scene,{...readObstacle(scene),cast:run.who,id:run.id,call:null,challenge:playerView(run)});
}

function announce(text) {
  // Staged messages deliberately have no legacy outcome flag.
  return ChatMessage.create({ content: '<div class="cardrpg cr-stage-chat">' + esc(text) + '</div>' });
}

export function startStaged(definition, participants, context={}) {
  const scene = active();
  return inTurn(async () => {
    requireRule(game.users.activeGM?.isSelf && scene && scene === active(), "Start this challenge from the active GM on an active scene.");
    const previous=staged(scene);
    if (previous || readObstacle(scene).challenge) {
      requireRule(previous && previous.id===context.pause && !previous.parentSession && !previous.pending &&
        !previous.won && !previous.lost && !definition.ritual && !definition.recipe?.effect,
        "Finish the current attempt first.");
    }
    const def = foundry.utils.deepClone(definition);
    const id = foundry.utils.randomID();
    const run = beginRun(def, id, participants);
    if (previous) run.parentSession=previous.session;
    if (context.repair) {
      requireRule(run.who.includes(context.repair.owner),"Include the character repairing the item.");
      run.repair=context.repair;
    }
    if (context.treatment) {
      run.treatment=context.treatment;
      validateTreatment(run,actorFor(run.treatment.healer));
    }
    run.work = workingData(def,run.who,context);
    for (const key of run.who) {
      const actor = actorFor(key);
      requireRule(actor?.type === "character" && ["skill", "skillHand", "skillDiscard", "fate", "fateDiscard"]
        .every(slot => deckOf(actor, slot)), "Set up participant decks first.");
    }
    const piles = {};
    for (const [index, stage] of def.stages.entries()) {
      if (stage.deck.startsWith("fixed/")) {
        const overrides=JSON.parse(stage.deck.slice(6));
        bestApproach(overrides,()=>0);
        const allowed=Object.keys(overrides);
        piles[stage.deck]={remaining:[],cards:[{name:stage.goal,allowed,overrides}]};
        run.stages[index].label=allowed.map(a=>a+" "+overrides[a]).join(" or ");
        if (stage.mode) {
          run.stages[index].mode=Math.sign(stage.mode);
          run.stages[index].label+=stage.mode>0 ? " · advantage" : " · disadvantage";
        }
        continue;
      }
      const deck = await fromUuid(stage.deck).catch(() => null);
      piles[stage.deck] ??= checkDeck(deck, stage.goal);
      run.stages[index].label = deck.name;
    }
    // A private world document keeps the working piles off the player-visible scene.
    const session = await Item.create({
      type: "challenge", name: "In play · " + def.objective, system: def,
      ownership: { default: 0 }, flags: { cardrpg: { runId: id, workingContext: run.work?.context ?? null, piles: Object.values(piles),
        slots: def.stages.map(stage => Object.keys(piles).indexOf(stage.deck)) } }
    }, { renderSheet: false });
    run.session = session.id;
    run.offers = [];
    try {
      await drawFace(run);
      await beginWorking(scene,run);
      for (const key of run.who) {
        const actor = actorFor(key);
        await dealSkillHand(actor, { newScene: false });
      }
      await publish(scene, run);
    } catch (error) {
      if (run.work) {
        await unlockWorking(run);
        if (run.work.wards.length) await scene.setFlag("cardrpg","protections",[...(scene.getFlag("cardrpg","protections") ?? []),...run.work.wards]);
      }
      await session.delete();
      throw error;
    }
    await announce(run.note + " · " + run.stages[0].goal);
    return run;
  });
}

function skill(actor, id, approach) {
  const card = handOf(actor)?.cards.get(id);
  requireRule(card?.type === "skill" && !isReserved(card) && (!approach || card.system.worth(approach) > 0),
    "Check the selected card and approach.");
  return card;
}

async function spend(actor) {
  requireRule(actor.system.rest.tokens > 0, "No tokens remaining.");
  await actor.update({ "system.rest.tokens": actor.system.rest.tokens - 1 });
}

export function canTreat(patient) {
  return patient?.type==="character" && !patient.getFlag("cardrpg","treated")
    && allStacks(patient).some(d=>available(d).some(c=>c.type==="wound"));
}

function validateTreatment(run,actor) {
  const {patient,healer,kit}=run.treatment;
  requireRule(actor?.id===healer && run.who.includes(healer),"The healer must lead.");
  requireRule(actor.items.get(kit)?.name==="Healer's Kit","The healer needs a Healer's Kit.");
  requireRule(canTreat(actorFor(patient)),"Choose a wounded patient who has not been treated since their last long rest.");
}

async function commitCosts(scene,run,actor) {
  if (run.repair) requireRule(actor.id===run.repair.owner && actor.items.get(run.repair.item)?.system.needsRepair,
    "The owner must lead a repair on a damaged item.");
  if (run.treatment) {
    validateTreatment(run,actor);
    await actorFor(run.treatment.patient).setFlag("cardrpg","treated",true);
  }
  return !run.work || payOrInterrupt(scene,run,actor);
}

async function finish(scene, run, test, outcome) {
  const upgraded=outcome==="partial" && test.decisive;
  if (upgraded) outcome="victory";
  const next = settle({...run,offers:[],attemptId:foundry.utils.randomID()}, test, outcome);
  if (!next.won && !next.lost && next.stage!==run.stage) {
    await drawFace(next);
    // The attempt is already paid for. A step that cannot start ends the working
    // rather than discarding the result that got there.
    if (next.work) {
      try { await beginStep(next); }
      catch (error) {
        if (!error.missing) throw error;
        next.lost=true;
        await announce("Stage "+(next.stage+1)+" cannot begin · "+error.message+" · The working is interrupted.");
      }
    }
  }
  await publish(scene, next);
  if (next.won && next.repair) {
    const owner=actorFor(next.repair.owner);
    await resolveRepair(owner,{item:owner.items.get(next.repair.item),amount:outcome==="critical"?2:1});
  }
  if (next.won && next.treatment) await removeWound(actorFor(next.treatment.patient),{how:"Treatment"});
  if (next.won || next.lost) {
    if (next.work) {
      try { await settleWorking(scene,next); }
      catch (error) { await announce("GM settlement required · "+error.message); }
      await publish(scene,next);
    }
  }
  await postResult({
    outcome: STAGE_WORDS[outcome] ?? outcome, tone: TONES[outcome] ?? "plain", title: run.note, who: test.name ?? "",
    headline: next.won ? "Challenge won" : next.lost ? "Challenge failed" + (next.work ? "" : " · " + next.consequence)
      : next.stage !== run.stage ? "Next: " + next.stages[next.stage].goal : "Try again: " + next.stages[next.stage].goal,
    lines: [...(test.lines ?? []), "Failures " + next.failures + "/" + (next.allowed ?? "\u221e")],
    notes: [test.steadied ?? "", outcome === "critical" ? "The GM grants a benefit." : "",
      upgraded ? (test.pact || "1 token spent") + ". Decisive makes it a full success." : "",
      outcome === "partial" ? (test.pact || "1 token spent") + ". The GM may add a consequence." : ""]
  }, { fate: test.fate ?? null, badge: next.won ? "Challenge won" : next.lost ? "Challenge failed" : "" });
}

/* **One card per attempt, outcome first**  [CHANGED 2026-12-24]: see chat-result.mjs. */
const STAGE_WORDS = { critical: "Critical", victory: "Success", partial: "Partial", miss: "Failed", bypass: "Bypassed" };

async function attempt(scene, run, request, actor) {
  // Said at the table now; a line is still printed when a caller sends one.
  const method=typeof request.method==="string" ? request.method.trim() : "";
  requireCheck(actor);
  const offer=run.offers.find(o=>o.actor===request.helper && o.lead===actor.id);
  requireRule(!request.helper || offer && canAct(run,offer.actor),"This offer has expired.");
  const ally=offer && actorFor(offer.actor);
  requireRule(!run.work?.context?.translator || ally?.id===run.work.context.translator,"Accept the translator's card.");
  if (run.treatment) requireRule((request.items ?? []).includes(run.treatment.kit),"Use the Healer\u0027s Kit.");
  const parts=readSelection(actor,request,run.treatment ? {fits:TREATMENT} : run.repair ? {fits:REPAIR} : {});
  if (ally) {
    requireRule(!ally.getFlag("cardrpg","pendingSave"),"The helper must save first.");
    parts.push(...readSelection(ally,helperRequest(offer,groupsOf(actor,request.items),ally)));
  }
  // The draw is worked out here from the validated halves, the stage's own advantage and the
  // claim standing on the tray, so chat can say what moved it.
  const claim=readEdge(actor);
  const play=combine(parts,{ritual:ritualBonus(actor,run),mode:run.stages[run.stage].mode??0,
    edge:claim?.mode??0,edgeWhy:edgeLine(claim)});
  const mode=play.mode;
  requireRule(available(deckOf(actor,"fate")).length + available(deckOf(actor,"fateDiscard")).length
    >= (mode ? 2 : 1),"Too few Fate cards.");
  if (!(await commitCosts(scene,run,actor))) return;
  if (claim) await clearEdge(actor);
  for (const [owner,data] of [[actor,request],[ally,offer]]) {
    if (!owner) continue;
    await owner.update({"system.focus.value":owner.system.focus.value-data.picks.length});
    await discardSkillCards(owner,data.picks.map(p=>p.card));
  }
  run.revealed=true;
  const best=routes(play,run.targets)[0];
  /* [BUILT 2026-12-27] The draw, the moment, the bargain and the token: settle.mjs, as every check. */
  const {roll,result,held,token}=await settleCheck(actor,{play,targets:run.targets,score:best?.score??0,
    dc:best?.dc??0,mode,why:run.face.name,announce:async()=>{
      await dealSkillHand(actor);
      if (ally) await dealSkillHand(ally);
    }});
  const test={id:run.id+"-"+run.revision,actor:actor.id,name:actor.name,helper:ally?.id??"",
    method,help:offer?.method??"",face:run.face.name,total:best?roll.result:"No match",dc:best?.dc??"—",
    special:roll.special,trouble:run.face.trouble,decisive:play.decisive,boost:CARDRPG.defaults.tokenBoost,
    steadied:steadfastNote(play),
    /* What a Gear Twist can break: the lead's own items in this attempt. */
    items:[...new Set(request.items ?? [])].filter(id=>actor.items.get(id))};
  run.offers=[];
  test.lines=[[method,ally ? "helped by "+ally.name+(offer?.method ? " ("+offer.method+")" : "") : "",run.face.name].filter(Boolean).join(" · "),
    scoreLine(play,run.targets,roll.swing),
    "Fate "+fateWord(roll)+" · "+modeLine(mode,play)];
  test.fate=roll.used?.id ?? null;
  if (held) return finish(scene,run,{...test,pact:held.pact},"partial");
  // A token adds +boost after the draw. It is offered only when that reaches a difficulty.
  if (token) {
    await postResult({ outcome:"Short", tone:"mixed", title:run.note, who:actor.name,
      headline:"A token adds +"+test.boost, lines:test.lines,
      notes:[actor.name+" decides on the tray: spend a token, or accept the failure."] },
      { fate:test.fate, badge:"Token for +"+test.boost+"?" });
    return publish(scene,{...run,pending:test});
  }
  await finish(scene,run,test,result==="fail"?"miss":result);
}

async function payOrInterrupt(scene,run,actor) {
  try { await payStage(scene,run,actor.id); return true; }
  catch (error) {
    if (!error.unpaid) throw error;
    await interruptWorking(scene,run);
    return false;
  }
}

async function interruptWorking(scene,run) {
  run.lost=true;
  run.offers=[];
  try { await settleWorking(scene,run); }
  catch (error) { await announce("GM settlement required · "+error.message); }
  await publish(scene,run);
}

/*
 * **A free check: approach cards played with nothing called.**  [BUILT 2026-12-24]
 *
 * skill-rules once refused a check nobody had called, so that a player never set their own
 * difficulty. Ruled since: a player may play their cards at any time, and **no difficulty is set
 * at all**. The halves, the claim, the Focus and the discard are a called attempt's, Fate is drawn
 * once, and chat prints the totals for the GM to say what they achieve. Nothing passes or fails
 * here; the result is the GM's. It runs on the GM's client like any attempt, outside any run.
 */
async function freeAttempt(request, user) {
  const actor = actorFor(request.actor);
  requireRule(actor && actor.testUserPermission(user, "OWNER"), "Choose a character you control.");
  requireRule(!actor.getFlag("cardrpg","pendingSave"), "Finish your save first.");
  const run = staged();
  requireRule(!run?.who?.includes(actor.id) || run.won || run.lost, "Play into the running challenge.");
  requireCheck(actor);
  requireRule(Array.isArray(request.picks) && request.picks.length, "Play a half first.");
  requireRule(request.picks.length <= actor.system.focus.value, "One Focus per card.");
  const parts = readSelection(actor, request);
  const claim = readEdge(actor);
  const play = combine(parts, { edge: claim?.mode ?? 0, edgeWhy: edgeLine(claim) });
  const mode = play.mode;
  requireRule(available(deckOf(actor,"fate")).length + available(deckOf(actor,"fateDiscard")).length
    >= (mode ? 2 : 1), "Too few Fate cards.");
  if (claim) await clearEdge(actor);
  await actor.update({ "system.focus.value": actor.system.focus.value - request.picks.length });
  await discardSkillCards(actor, request.picks.map(p => p.card));
  const [, score = 0] = Object.entries(play.scores).filter(([, n]) => Number.isFinite(n)).sort((a, b) => b[1] - a[1])[0] ?? [];
  const method = typeof request.method === "string" ? request.method.trim() : "";
  /* Nothing is judged, so nothing fails: no bargain and no token, and the moment still fires. */
  await settleCheck(actor, { score, dc: 0, mode, why: "Free check", judged: false, tokenable: false,
    announce: async roll => {
      const special = roll.special === "crit" ? "critical" : roll.special === "miss" ? "miss" : "";
      await postResult({ outcome: special === "critical" ? "Critical" : special === "miss" ? "Miss" : "Total",
        tone: TONES[special || "total"], title: "Free check", who: actor.name,
        headline: totals(play.scores, roll.swing),
        lines: [method, "Fate " + fateWord(roll) + " · " + modeLine(mode, play)],
        notes: ["No difficulty was set: the GM says what it achieves."] }, { fate: roll.used, actor });
    } });
  await dealSkillHand(actor);
}

/** Play a free check: the halves staged on the tray, with nothing called (see `freeAttempt`). */
export async function freeCheck(actor, play) {
  const gm = game.users.activeGM;
  requireRule(gm, "Connect a GM to continue.");
  const request = { ...play, action: "free", actor: actor.id };
  const reply = gm.isSelf ? await handle(request, game.user)
    : await gm.query(QUERY, request, { timeout: 120000 });
  requireRule(reply?.ok, reply?.error ?? "No response from GM. Check the tray before trying again.");
}

async function execute(request, user) {
  requireRule(game.users.activeGM?.isSelf && user, "An active GM is required.");
  if (request.action === "free") return freeAttempt(request, user);
  const scene = active();
  const run = foundry.utils.deepClone(staged(scene));
  requireRule(sameTurn(run, request) && scene.id === request.scene, "The challenge has moved on.");
  const session = game.items.get(run.session);

  const { action } = request;
  if (action==="opposition") {
    requireRule(user.isGM && !run.pending && !run.lost,"GM only. Finish any pending attempt first.");
    requireRule(!run.won,"Challenge complete.");
    await drawFace(run,request.index);
    return publish(scene,run);
  }
  /*
   * **A ritual Partial may cost a Ritual Twist, drawn once from the card.**  [BUILT 2026-12-23]
   * A failed working draws its own (settleWorking). Wards are spent by the draw itself
   * (ritualMishap), never by hand: a ward exists to cancel the Twist it matches.
   */
  if (action==="mishap") {
    requireRule(user.isGM && run.work && run.ritual && !run.pending && !run.lost,"Resolve the stage first.");
    requireRule(run.last?.outcome==="partial" && !run.last.twisted,"A Ritual Twist follows a Partial, once.");
    const twist=await ritualMishap(run.work,run.note,{lead:run.last.actor ?? run.work.reader,
      subject:run.work.subject,who:run.who,final:run.won || run.lost});
    requireRule(twist,"Set up the Ritual Twist deck.");
    if (!twist.blocked && twist.name==="It Sets") await scene.setFlag("cardrpg","ritualBlock",true);
    run.last.twisted=true;
    return publish(scene,run);
  }
  /*
   * **Any other Partial may cost a Twist from the scene deck.**  [BUILT 2026-12-25]
   * Once per Partial, at the GM's choice, as the ritual one is. A Burn card is paid by the lead,
   * started without waiting: the lead may take a while to pick, and the queue must not.
   */
  if (action==="twist") {
    requireRule(user.isGM && !run.ritual && !run.pending && !run.lost,"Resolve the stage first.");
    requireRule(run.last?.outcome==="partial" && !run.last.twisted,"A Twist follows a Partial, once.");
    const twist=await stageTwist(run.note,{lead:run.last.actor ?? "",who:run.who,items:run.last.items ?? []});
    requireRule(twist,"Set up the Twist deck.");
    run.last.twisted=true;
    /* [RULED 2026-12-25] Time costs the allowance, never below the failures already counted:
     * a Partial is a win, and a Twist on a win must not end the challenge by itself. */
    if (twist.pressure && run.allowed !== null) run.allowed=lowerAllowance(run,twist.pressure);
    await publish(scene,run);
    if (twist.burn && run.last.actor) payTwistBurns([twist],[run.last.actor])
      .catch(error=>console.warn("CardRPG | Burn Twist",error.message));
    return;
  }
  if (action==="interrupt") {
    requireRule(user.isGM && run.work && !run.pending && !run.won && !run.lost,"No interruptible working.");
    return interruptWorking(scene,run);
  }
  if (action === "close") {
    requireRule(user.isGM && !run.pending, "Only the GM may close a settled attempt.");
    if (!run.won && !run.lost && run.work) await interruptWorking(scene,run);
    const paused=game.items.get(run.parentSession)?.getFlag("cardrpg","privateRun");
    if (paused) {
      const parent=JSON.parse(paused);
      parent.offers=[];
      parent.attemptId=foundry.utils.randomID();
      await publish(scene,parent);
    } else await writeObstacle(scene, { ...readObstacle(scene), id: null, call: null, cast: [], challenge: null });
    if (session?.getFlag("cardrpg", "runId") === run.id) await session.delete();
    return;
  }
  requireRule(session?.getFlag("cardrpg", "runId") === run.id, "The GM's working copy is missing. End this run.");
  requireRule(!run.won && !run.lost, "Challenge complete.");
  /*
   * **The GM moves the failure allowance on the fly.**  [BUILT 2026-12-25]
   * One step at a time, never below the failures already counted, and only on a counted
   * challenge: an uncounted one has no number to move.
   */
  if (action === "allow") {
    requireRule(user.isGM && !run.pending, "Finish the pending attempt first.");
    requireRule(run.allowed !== null, "This challenge does not count failures.");
    const by = Math.sign(Number(request.by) || 0);
    run.allowed = by < 0 ? lowerAllowance(run, 1) : Math.min(ALLOW_MAX, run.allowed + by);
    return publish(scene, run);
  }
  if (action === "adjust") {
    requireRule(user.isGM && !run.pending, "Finish the pending attempt first.");
    const [low, high] = ADJUST_RANGE;
    run.adjust = Math.max(low, Math.min(high, (run.adjust ?? 0) + Math.sign(Number(request.by) || 0)));
    run.targets = difficulties(run.face, run.stages[run.stage], run.adjust);
    return publish(scene, run);
  }
  if (action === "bypass") {
    requireRule(user.isGM && !run.pending, "Finish pending choices first.");
    requireRule(!run.treatment && !run.repair,"Treatment and repair require a check.");
    requireRule(run.work?.recipe.effect !== "Copy Recipe","Every copy requires a test.");
    if (run.work) await payStage(scene,run,request.actor && run.who.includes(request.actor) ? request.actor : run.work.reader);
    return finish(scene, { ...run, offers: [] }, { name: run.stages[run.stage].goal }, "bypass");
  }
  const actor = actorFor(request.actor);
  requireRule(actor && actor.testUserPermission(user, "OWNER") && run.who.includes(actor.id),
    "Choose a participating character you control.");
  if (run.pending) {
    requireRule(run.pending.actor === actor.id && ["pay","accept"].includes(action), "Resolve the pending test.");
    if (action === "pay") await spend(actor);
    const paid={...run.pending,pact:"1 token spent for +"+run.pending.boost};
    return finish(scene, run, action === "pay" ? paid : run.pending, action === "pay" ? "partial" : "miss");
  }
  requireRule(!actor.getFlag("cardrpg","pendingSave"),"Finish your save first.");
  if (action === "drink") {
    const item = actor.items.get(request.item);
    requireRule(item?.system.borrowedDawn && usableEquipment(item), "Ready the draught on your belt or in hand.");
    requireRule(await resolveUse(actor, { item, stagedDose: true }), "Could not drink the draught.");
    return publish(scene, run);
  }
  requireRule(canAct(run, actor.id), "This attempt is closed.");
  /* [RULED 2026-12-26] The Surveyor's Chain: once a scene, the stage's difficulties before anyone
   * commits. Revealed to the whole table, the way an attempt reveals them. */
  if (action === "survey") {
    requireRule(!run.revealed, "The difficulties are already showing.");
    requireRule(carriesItem(actor, SURVEYOR) && onceReady(actor, "surveyor"),
      "The Surveyor's Chain shows them once a scene, to the one carrying it.");
    run.revealed = true;
    await takeOnce(actor, "surveyor");
    announce(esc(actor.name) + " surveys the stage: " + esc(totals(run.targets)) + ".");
    return publish(scene, run);
  }
  if (action === "noCard") {
    /* [FIXED 2026-12-27] Refused first, as every check is: a Halted lead attempted with no card. */
    requireCheck(actor);
    requireRule(!actor.system.focus.value || !available(handOf(actor)).some(c=>c.type==="skill" && !isReserved(c)),"Use a card in hand.");
    requireRule(run.work?.recipe.effect!=="Copy Recipe" || run.work.reader===actor.id,"Only the scribe can lead.");
    if (!(await commitCosts(scene,run,actor))) return;
    /*
     * **[RULED 2026-12-24] Fate is drawn even with no card to play.** Nothing played meets a
     * difficulty, so only a kept Critical wins the stage, and no token is offered: its +2 has no
     * approach to reach with. It used to fail without drawing.
     */
    const mode=run.stages[run.stage].mode??0;
    /* [FIXED 2026-12-27] Through settle.mjs, so it fires the check moment and a pact may hold it,
     * as any failed check; a token never reaches, having no approach to reach with. */
    const {roll,held}=await settleCheck(actor,{targets:run.targets,mode,why:run.face.name});
    run.revealed=true;
    run.offers=[];
    const test={actor:actor.id,name:actor.name,face:run.face.name,special:roll.special,fate:roll.used?.id ?? null,
      lines:["No card played: only a Critical succeeds.","Fate "+fateWord(roll)+" · "+modeLine(mode,{mode,reasons:[]})]};
    if (held) return finish(scene,run,{...test,pact:held.pact},"partial");
    return finish(scene,run,test,roll.special==="crit" ? "critical" : "miss");
  }
  if (action === "lead") {
    requireRule(run.work?.recipe.effect!=="Copy Recipe" || run.work.reader===actor.id,
      "Only the designated scribe can lead Copy Recipe.");
    return attempt(scene, run, request, actor);
  }
  run.offers = run.offers.filter(o => o.actor !== actor.id);
  if (action === "offer") {
    const {lead,picks}=request;
    const offered=[...new Set(request.items ?? [])];
    const method=typeof request.method==="string" ? request.method.trim() : "";
    requireRule(lead!==actor.id && canAct(run,lead) && !actorFor(lead).getFlag("cardrpg","pendingSave"),"Choose someone who can still act.");
    requireRule(picks?.length===1,"Offer a single half.");
    const [half]=readSelection(actor,request);
    /* What each item adds, by its group, so the lead's tray can drop a group the lead already fills. */
    const adds=Object.fromEntries(offered.map(id=>[groupOf(actor.items.get(id)),
      half.bonus-readSelection(actor,{...request,items:offered.filter(other=>other!==id)})[0].bonus]));
    run.offers.push({lead,actor:actor.id,name:actor.name,half,picks:[half],items:offered,method,adds});
  } else if (action==="refresh") {
    const ids=[...new Set(request.cards)];
    requireRule(ids.length,"Choose playable cards to exchange.");
    for (const id of ids) skill(actor,id);
    await spend(actor);
    await discardSkillCards(actor,ids);
    await dealSkillHand(actor);
  } else requireRule(action==="withdraw","Unknown action.");
  return publish(scene,run);
}

function handle(request, user) {
  return inTurn(async () => {
    try {
      await execute(request, user);
      return { ok: true };
    } catch (error) {
      console.warn("Card RPG | staged challenge", error);
      return { error: error.message };
    }
  });
}

export async function interruptSelections(actor) {
  return inTurn(async()=>{
    const run=staged();
    if (!run?.who.includes(actor.id) || run.won || run.lost) return;
    if (run.pending) return [run.pending.actor,run.pending.helper].includes(actor.id) ? "wait" : undefined;
    run.offers=run.offers.filter(o=>o.actor!==actor.id && o.lead!==actor.id);
    await publish(active(),run);
  });
}

export function registerStaged() {
  registerSaves();
  Hooks.on("preUpdateCard",(card,change)=>{
    if (card.type!=="challenge") return;
    const patch=foundry.utils.expandObject(change).system;
    if (!patch?.overrides && patch?.hint===undefined) return;
    const ratings={...card.system.overrides,...patch.overrides};
    const keys=APPROACHES.filter(a=>ratings[a]!=null && ratings[a]!=="");
    if (![2,3].includes(keys.length) || !(patch.hint??card.system.hint)?.trim()) {
      ui.notifications.warn("Enter a GM hint and two or three difficulties.");
      return false;
    }
    change.system??={};
    change.system.allowed=keys;
  });
  // A fast Doubt (or a GM correction) can displace an offer outside this queue.
  // Recheck the latest revision after any in-flight commit has settled.
  Hooks.on("deleteCard",card=>{
    if (!game.users.activeGM?.isSelf || card.type!=="skill" || !active()) return;
    const run=staged();
    const displaced=o=>o.half?.card===card.id && handOf(actorFor(o.actor))?.id===card.parent?.id;
    if (!run?.offers.some(displaced)) return;
    void inTurn(async()=>{
      const current=staged();
      if (current?.id!==run.id || !current.offers.some(displaced)) return;
      current.offers=current.offers.filter(o=>!displaced(o));
      await publish(active(),current);
    });
  });
  Hooks.on("deleteScene",scene=>{
    const run=staged(scene);
    if (!game.users.activeGM?.isSelf || !run) return;
    return inTurn(async()=>{
      if (run.work) await unlockWorking(run);
      const session=game.items.get(run.session);
      if (session?.getFlag("cardrpg","runId")===run.id) await session.delete();
    });
  });
  CONFIG.queries["cardrpg.repairRequest"]=async ({actor,item},{user})=>{
    const owner=actorFor(actor);
    requireRule(game.users.activeGM?.isSelf && owner?.testUserPermission(user,"OWNER"),"Choose your own item.");
    const {resolveRepairCheck}=await import("../resolve.mjs");
    return !!await resolveRepairCheck(owner,{item:owner.items.get(item)});
  };
  CONFIG.queries["cardrpg.ritualRequest"] = async ({actor:id,name,source},{user})=>{
    const a=actorFor(id);
    if (!game.users.activeGM?.isSelf || !a?.testUserPermission(user,"OWNER")) return false;
    const { launchRecipe } = await import("./gm.mjs");
    return !!await launchRecipe(name,a,source);
  };
  CONFIG.queries["cardrpg.ritualRest"] = async ({actor:id},{user})=>{
    const a=actorFor(id);
    if (game.users.activeGM?.isSelf && a?.testUserPermission(user,"OWNER")) await recoverWork(a);
    return true;
  };
  CONFIG.queries[QUERY] = (request, { user }) => handle(request, user);
}

export async function stageAction(run, action, actor, data = {}) {
  const gm = game.users.activeGM;
  requireRule(gm, "Connect a GM to continue.");
  const request = { ...data, action, actor: actor?.id, run: run.id, revision: run.revision, scene: active().id };
  const reply = gm.isSelf ? await handle(request, game.user)
    : await gm.query(QUERY, request, { timeout: 120000 });
  requireRule(reply?.ok, reply?.error ?? "No response from GM. Check the tray before trying again.");
}
