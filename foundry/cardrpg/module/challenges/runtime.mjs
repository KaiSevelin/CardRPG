import { registerSaves } from "./saves.mjs";
import { beginWorking, unlockWorking, payStage, settleWorking, workingData, recoverWork } from "./working.mjs";
import { ritualBonus } from "./recipe-rules.mjs";
import { ritualMishap, readObstacle, writeObstacle, inTurn, skillToolBonus } from "../checks.mjs";
import { available, isReserved, deckOf, dealSkillHand, discardSkillCards, move } from "../decks.mjs";
import { resolveUse, answerCheck, collectSkillBonuses, readEdge, clearEdge, conditionSway, resolveFateCheck, SKILL_FLOOR, refusesAction } from "../resolve.mjs";
import { runMoment } from "../triggers.mjs";
import { usableEquipment } from "../equipment.mjs";
import { field, option, library } from "./forms.mjs";
import { APPROACHES, bestApproach, beginRun, canAct, drawOpposition, requireRule, resistance, resultFor, sameTurn, settle, spendActions, stageSkills } from "./rules.mjs";

const QUERY = "cardrpg.stageAction";
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const actorFor = id => game.actors.get(id);
const handOf = a => deckOf(a, "skillHand");
const drawOf = a => deckOf(a, "skill");
const active = () => game.scenes.active;

export function staged(scene = active()) {
  const run = readObstacle(scene).challenge;
  return run?.mode === "staged" ? run : null;
}

function checkDeck(deck, goal) {
  requireRule(deck?.documentName === "Cards" && deck.type === "deck" && deck.cards.size
    && deck.cards.every(c => c.type === "challenge"),
  "Choose a non-empty Challenge deck for " + goal + ".");
  return {
    remaining: [],
    cards: deck.cards.map(card => ({ name: card.name, ...card.toObject().system }))
  };
}

// A paid draw stays in hand between encounters. Rest handles spent cards.
async function publish(scene, run) {
  run.revision++;
  const obstacle = readObstacle(scene);
  // Page snapshots, off-sheet authorizations and intended visitors belong to the GM.
  // Never publish the manuscript as part of the player-readable scene flag.
  const challenge=run.work ? {...run,work:{...run.work,context:null}} : run;
  await writeObstacle(scene, { ...obstacle, cast: run.who, id: run.id, call: null, challenge });
}

function announce(text) {
  // Staged messages deliberately have no legacy outcome flag.
  return ChatMessage.create({ content: '<div class="cardrpg cr-stage-chat">' + esc(text) + '</div>' });
}

export function startStaged(definition, participants, context={}) {
  const scene = active();
  return inTurn(async () => {
    requireRule(game.users.activeGM?.isSelf && scene && scene === active(), "Start this challenge from the active GM on an active scene.");
    requireRule(!readObstacle(scene).challenge, "End the current challenge first.");
    const def = foundry.utils.deepClone(definition);
    const id = foundry.utils.randomID();
    const run = beginRun(def, id, participants);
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
    run.returns = [];
    try {
      await beginWorking(scene,run);
      for (const key of run.who) {
        const actor = actorFor(key);
        await drawOf(actor).shuffle({ chatNotification: false });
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
    await announce(run.note + " · " + run.stages[0].goal + " · " + run.consequence);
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

async function refill(actor, card, run) {
  await dealSkillHand(actor, { newScene: false });
  if (card.name === "Inspiration" && actor.system.focus.value > 0) {
    await dealSkillHand(actor, { newScene: false, count: 1 });
    if (handOf(actor).cards.size > actor.system.skillHandSize.max) run.returns.push(actor.id);
  }
}

async function finish(scene, run, test, outcome) {
  const next = settle(run, test, outcome);
  await publish(scene, next);
  if (next.won || next.lost) {
    if (next.work) {
      try { await settleWorking(scene,next); }
      catch (error) { await announce("GM settlement required · "+error.message); }
      await publish(scene,next);
    }
  }
  const suffix = next.won ? " · Challenge won" : next.lost ? " · " + next.consequence
    : " · " + next.stages[next.stage].goal;
  const benefit = outcome === "critical" ? " · GM grants a benefit" : "";
  await announce(test.name + (test.prepare ? " · Preparation" : "") + " · " + outcome + benefit + (outcome === "partial" ? " · " + (test.pact || "1 token spent") + ". The GM may add a consequence." : "")
    + " · Failures " + next.failures + "/" + (next.allowed ?? "∞") + suffix);
}

async function askGM(actor, request, helper, tool, secret) {
  const opposition = request.prepare ? field("prepDeck", "Preparation deck",
    option("", "Current opposition") + (await library("Cards")).map(d => option(d.uuid,d.name)).join("")) : "";
  const detail = [
    actor.name, request.method, request.approach, request.training, request.knowledge,
    helper && (helper.approach + " +" + helper.rating),
    tool?.name, helper?.method, secret?.system.about, request.prepare && "Prepare"
  ].filter(Boolean).map(esc).join(" · ");
  return foundry.applications.api.DialogV2.prompt({
    window: { title: "Approve stage attempt" }, rejectClose: false,
    content: '<p>' + detail + '</p>' + opposition + '<label>Net motivation (−3 to +3)<input name="motive" type="number" min="-3" max="3" value="0"></label>'
      + '<label>Conditions<select name="mode"><option value="0">Normal</option><option value="1">Advantage</option><option value="-1">Disadvantage</option></select></label>',
    ok: { label: "Commit cards", callback: (_, button) => ({
      prepDeck: button.form.elements.prepDeck?.value,
      motive: Number(button.form.elements.motive.value), mode: Number(button.form.elements.mode.value)
    }) }
  });
}

async function attempt(scene, run, request, actor, user, session) {
  const { training, knowledge, method, prepare } = request;
  requireRule(typeof method === "string" && method.trim(), "Describe the method or preparation benefit.");
  requireRule(!refusesAction(actor, { what: "a check" }), "Cannot make a check.");
  const card = skill(actor, request.card);
  const push = request.push ? skill(actor, request.push) : null;
  requireRule(card !== push, "Push needs a second card.");
  const offer = run.offers.find(o => o.actor === request.helper && o.lead === actor.id);
  requireRule(!request.helper || offer && canAct(run, offer.actor), "This offer has expired.");
  const ally = offer && actorFor(offer.actor);
  const help = ally && skill(ally, offer.card, offer.approach);
  const tool = actor.items.get(request.tool);
  requireRule(!request.tool || tool && usableEquipment(tool)
    && [...APPROACHES,"any"].includes(tool.system.bonus?.approach), "Choose a matching, accessible tool.");
  const learned = stageSkills(actor.system.learned,actor.system.nodes);
  requireRule(!training || learned.trainings?.includes(training), "Unknown training.");
  requireRule(!knowledge || learned.tags.includes(knowledge), "Unknown skill tag or Know-how.");
  const secret = request.secret ? await fromUuid(request.secret) : null;
  requireRule(!request.secret || secret?.type === "secret" && !secret.system.spent
    && run.who.includes(secret.parent?.id) && (secret.parent.id === actor.id || secret.system.shared),
  "Secret unavailable.");
  const ruling = user.isGM ? request : await askGM(actor, request, offer, tool, secret);
  requireRule(ruling && scene === active() && sameTurn(staged(scene), request), "Cancelled or stale attempt.");
  requireRule(Number.isInteger(ruling.motive) && Math.abs(ruling.motive) <= 3 && [-1,0,1].includes(ruling.mode),
    "Check motivation and conditions.");
  const flags = session.getFlag("cardrpg", "piles");
  const piles = foundry.utils.deepClone(flags);
  let pile = piles[session.getFlag("cardrpg", "slots")[run.stage]];
  const stage = run.stages[run.stage];
  if (prepare && ruling.prepDeck) {
    const deck = await fromUuid(ruling.prepDeck);
    const index = session.system.stages.findIndex(s => s.deck === ruling.prepDeck);
    if (index >= 0) pile = piles[session.getFlag("cardrpg", "slots")[index]];
    else {
      pile = piles.find(p => p.source === ruling.prepDeck);
      if (!pile) {
        pile = { ...checkDeck(deck, "preparation"), source: ruling.prepDeck };
        piles.push(pile);
      }
    }
  }
  // Evaluate the hidden draw locally. Nothing is disclosed until costs are committed.
  const face = drawOpposition(pile);
  const modifier = prepare && ruling.prepDeck ? 0 : stage.modifier;
  const assistance = help?.system.worth(offer.approach) ?? 0;
  requireRule(!offer || assistance === offer.rating, "The offered rating has changed.");
  const parts = {};
  const allowed = face.allowed?.length ? face.allowed : APPROACHES;
  const targets = Object.fromEntries(allowed.map(a => [a,resistance(face,a,modifier)]));
  const { approach, score, dc } = bestApproach(targets, a => {
    const printed = card.system.worth(a) ?? 0;
    const base = training && printed ? Math.max(SKILL_FLOOR,printed) : printed;
    const tools = skillToolBonus(actor,tool,a).value;
    const features = collectSkillBonuses(actor,a).total + ritualBonus(actor,run);
    const pushed = printed ? push?.system.worth(a) ?? 0 : 0;
    parts[a] = {base,tools,features,pushed};
    return base + tools + features + assistance + pushed + ruling.motive;
  });
  const {base,tools,features,pushed} = parts[approach];
  const edge = readEdge(actor);
  const sway = conditionSway(actor, { approach });
  const up = stage.mode > 0 || ruling.mode > 0 || edge?.mode > 0 || knowledge || secret || sway.advantage;
  const down = stage.mode < 0 || ruling.mode < 0 || edge?.mode < 0 || sway.disadvantage;
  const mode = Number(!!up) - Number(!!down);
  const ids = [card.id, ...(push ? [push.id] : [])];
  requireRule(ids.every(id => handOf(actor).cards.has(id)) && (!ally || handOf(ally).cards.has(help.id))
    && (!secret || !secret.system.spent), "A committed resource has changed.");
  requireRule(available(deckOf(actor, "fate")).length + available(deckOf(actor, "fateDiscard")).length
    >= (mode ? 2 : 1), "Too few Fate cards.");
  if (run.work && !prepare) {
    const due=!run.work.paid.includes(run.stage);
    await payStage(scene,run,actor.id);
    if (due) await publish(scene,run);
  }
  let next = spendActions(run, [actor.id, ...(ally ? [ally.id] : [])]);
  next.offers = run.offers.filter(o => next.round === run.round && canAct(next, o.actor) && canAct(next, o.lead));
  await discardSkillCards(actor, ids);
  if (ally) await discardSkillCards(ally, [help.id]);
  if (secret) await secret.update({ "system.spent": true });
  await clearEdge(actor);
  await announce([actor.name, method, card.name, card.system.edge, knowledge, ally?.name, offer?.method, help?.system.edge]
    .filter(Boolean).join(" · "));
  await session.setFlag("cardrpg", "piles", piles);
  const roll = await resolveFateCheck(actor, { score, dc, mode, why: face.name });
  const test = { id: [run.id, run.stage, run.round, run.revision].join("-"),
    actor: actor.id, name: actor.name, prepare: !!prepare, method, approach, face: face.name,
    total: roll.result, dc, special: roll.special, trouble: face.trouble };
  let outcome = resultFor({ ...test, tokens: actor.system.rest.tokens });
  await announce(face.name + " · " + approach + " " + base + " · tool " + tools + " · features " + features
    + " · Assist " + assistance + " · Push " + pushed + " · stage " + (run.stage + 1)
    + " · Fate " + (roll.special || roll.swing) + " → " + roll.result + " vs " + dc);
  await runMoment(actor, "check", { targets: [actor] });
  await refill(actor, card, next);
  if (ally) await refill(ally, help, next);
  // A prepared pact pays its own reaction cost before the ordinary token decision.
  if ((outcome === "miss" || outcome === "choice") && roll.special !== "miss") {
    const held = await answerCheck(actor);
    if (held) {
      outcome = "partial";
      test.pact = held.pact;
    }
  }
  if (outcome === "choice") await publish(scene, { ...next, pending: test });
  else await finish(scene, next, test, outcome);
}

async function execute(request, user) {
  requireRule(game.users.activeGM?.isSelf && user, "An active GM is required.");
  const scene = active();
  const run = foundry.utils.deepClone(staged(scene));
  requireRule(sameTurn(run, request) && scene.id === request.scene, "The challenge has moved on.");
  const session = game.items.get(run.session);
  if (run.work) run.work.context=session?.getFlag("cardrpg","workingContext") ?? run.work.context ?? {};
  const { action } = request;
  if (action==="mishap") {
    requireRule(user.isGM && run.work && run.ritual && !run.pending && !run.lost,"Resolve the stage first.");
    const twist=await ritualMishap(run.work,run.note);
    requireRule(twist,"Set up the Ritual Twist deck.");
    if (!twist.blocked && twist.name==="It Sets") await scene.setFlag("cardrpg","ritualBlock",true);
    await publish(scene,run);
    return;
  }
  if (action === "close") {
    requireRule(user.isGM, "GM only.");
    if (!run.won && !run.lost) {
      if (run.work) {
        try { await settleWorking(scene,run); }
        catch(error) { await announce("GM settlement required · "+error.message); }
      }
    }
    await writeObstacle(scene, { ...readObstacle(scene), id: null, call: null, cast: [], challenge: null });
    if (session?.getFlag("cardrpg", "runId") === run.id) await session.delete();
    return;
  }
  requireRule(session?.getFlag("cardrpg", "runId") === run.id, "The GM's working copy is missing. End this run.");
  requireRule(!run.won && !run.lost, "Challenge complete.");
  if (action === "bypass") {
    requireRule(user.isGM && !run.pending && !run.returns.length, "Finish pending choices first.");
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
    return finish(scene, run, run.pending, action === "pay" ? "partial" : "miss");
  }
  if (run.returns.length) {
    requireRule(action === "return" && run.returns.includes(actor.id), "Return an extra card first.");
    const card = skill(actor, request.card);
    const deck = drawOf(actor);
    const bottom = Math.max(0, ...available(deck).map(c => c.sort)) + 1;
    await move(handOf(actor), deck, [card.id]);
    await deck.cards.get(card.id).update({ sort: bottom });
    return publish(scene, { ...run, returns: run.returns.filter(id => id !== actor.id) });
  }
  if (action === "drink") {
    const item = actor.items.get(request.item);
    requireRule(item?.system.borrowedDawn && usableEquipment(item), "Ready the draught on your belt or in hand.");
    requireRule(await resolveUse(actor, { item, stagedDose: true }), "Could not drink the draught.");
    return publish(scene, run);
  }
  requireRule(canAct(run, actor.id), "Wait for the next round.");
  if (action === "noCard") {
    requireRule(!available(handOf(actor)).some(c=>c.type==="skill" && !isReserved(c)),"Use a card in hand.");
    requireRule(run.work?.recipe.effect!=="Copy Recipe" || run.work.reader===actor.id,"Only the scribe can lead.");
    if (run.work) await payStage(scene,run,actor.id);
    const next=spendActions(run,[actor.id]);
    next.offers=[];
    return finish(scene,next,{actor:actor.id,name:actor.name,face:"No card",special:""},"miss");
  }
  if (action === "lead") {
    requireRule(request.prepare || run.work?.recipe.effect!=="Copy Recipe" || run.work.reader===actor.id,
      "Only the designated scribe can lead Copy Recipe.");
    return attempt(scene, run, request, actor, user, session);
  }
  run.offers = run.offers.filter(o => o.actor !== actor.id);
  if (action === "offer") {
    const { lead, approach, method } = request;
    requireRule(run.work?.recipe.effect!=="Copy Recipe" || lead===run.work.reader,"Offer your assistance to the scribe.");
    requireRule(lead !== actor.id && canAct(run, lead) && method?.trim(), "Choose a lead and describe your help.");
    requireRule(APPROACHES.includes(approach), "Choose a printed approach.");
    const card = skill(actor, request.card, approach);
    run.offers.push({ lead, actor: actor.id, card: card.id, approach, method, rating: card.system.worth(approach) });
    return publish(scene, run);
  }
  if (action === "withdraw") return publish(scene, run);
  requireRule(["pass","refresh","prepare"].includes(action), "Unknown action.");
  if (action === "refresh") {
    const ids = [...new Set(request.cards)];
    requireRule(ids.length && ids.length <= actor.system.focus.value, "Choose cards you can replace.");
    for (const id of ids) skill(actor, id);
    await spend(actor);
    await discardSkillCards(actor, ids);
    await dealSkillHand(actor, { newScene: false, count: ids.length });
  }
  const next = spendActions(run, [actor.id]);
  next.offers = next.round !== run.round ? [] : run.offers.filter(o => o.lead !== actor.id);
  await publish(scene, next);
  await announce(actor.name + " · " + action + (action === "prepare" ? " · " + request.method : ""));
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

// A lead need not own the other characters. Return only slates explicitly shared for play.
function visibleSecrets({ run, actor }, user) {
  const current = staged();
  if (!game.users.activeGM?.isSelf || current?.id !== run || !current?.who.includes(actor)
    || !actorFor(actor)?.testUserPermission(user, "OWNER")) return [];
  return current.who.flatMap(id => actorFor(id)?.items.filter(item => item.type === "secret"
    && !item.system.spent && (id === actor || item.system.shared)).map(item => ({
      uuid: item.uuid, label: [item.system.about, item.name].filter(Boolean).join(" · ")
    })) ?? []);
}

export function listSecrets(run, actor) {
  const request = { run: run.id, actor: actor.id };
  const gm = game.users.activeGM;
  requireRule(gm, "Connect a GM to continue.");
  return gm.isSelf ? visibleSecrets(request,game.user) : gm.query("cardrpg.stageSecrets",request);
}

export function registerStaged() {
  registerSaves();
  Hooks.on("deleteScene",scene=>{
    const run=staged(scene);
    if (!game.users.activeGM?.isSelf || !run) return;
    return inTurn(async()=>{
      if (run.work) await unlockWorking(run);
      const session=game.items.get(run.session);
      if (session?.getFlag("cardrpg","runId")===run.id) await session.delete();
    });
  });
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
  CONFIG.queries["cardrpg.stageSecrets"] = (request, { user }) => visibleSecrets(request, user);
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
