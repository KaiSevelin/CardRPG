import { totals } from "./play.mjs";
import { awardGrimoire, privatePage } from "./manuscripts.mjs";
import { planWorking, workshop } from "./working.mjs";
import { CARDRPG } from "../config.mjs";
import { esc, field, option, prompt, warn, dropZone, deckOK, library } from "./forms.mjs";
import { requireRule, validateChallenge } from "./rules.mjs";
import { staged, startStaged, stageAction } from "./runtime.mjs";
import { drawTwist } from "../checks.mjs";
import { stackFolder } from "../decks/folders.mjs";

const choices = docs => docs.map(doc => option(doc.uuid, doc.name + (doc.pack ? " · Pack" : ""))).join("");
const btn = (key, title) => `<button type="button" data-do="${key}">${title}</button>`;
const text = (name, label, value = "") => `<label>${label}<input type="text" name="${name}" value="${esc(value)}"></label>`;
const icon = "systems/cardrpg/icons/challenge.svg";

function cardData(card) {
  const { name, system, faces, back } = card.toObject();
  return { name, system, faces, back, type: "challenge", face: 0 };
}

/** Compose a new document. Never pass cards out of a source deck. */
export async function buildDeck(source) {
  const decks = await library("Cards");
  const cards = decks.flatMap(deck => deck.cards.contents);
  const stack = source ? source.cards.map(cardData) : [];
  const content = text("title", "New deck", source ? source.name + " copy" : "")
    + '<div class="cr-stage-drop">Drop a whole deck or an individual Challenge card here</div>'
    + '<div class="cr-stage-row">' + field("deck", "Copy a deck", choices(decks)) + btn("deck", "Add deck") + '</div>'
    + text("search", "Find cards by name or tag")
    + '<div class="cr-stage-row">' + field("library", "Card", "") + btn("card", "Add card")
    + btn("new", "New card") + '</div><div class="cr-stage-list" data-stack></div>';
  const data = await prompt("Build a Challenge deck", content, "Save new deck", form => {
    const list = form.querySelector("[data-stack]");
    const filter = () => {
      const term = form.elements.search.value.toLowerCase().trim();
      form.elements.library.innerHTML = cards.map((c,i) =>
        (c.name + " " + c.system.tags).toLowerCase().includes(term)
          ? option(i, c.name + " · " + totals(c.system.overrides) + " · " + c.system.tags) : "").join("");
    };
    const show = () => {
      list.innerHTML = "<strong>" + stack.length + " cards</strong>" + stack.map((c,i) =>
        `<div class="cr-stage-row" data-idx="${i}"><span>${esc(c.name)} · ${totals(c.system.overrides)}</span>`
        + btn("copy","Duplicate") + btn("remove","Remove") + "</div>").join("");
    };
    form.elements.search.addEventListener("input", filter);
    filter();
    show();
    dropZone(form.querySelector(".cr-stage-drop"), doc => {
      if (deckOK(doc)) stack.push(...doc.cards.map(cardData));
      else if (doc?.documentName === "Card" && doc.type === "challenge") stack.push(cardData(doc));
      else return ui.notifications.warn("Drop a Challenge card or deck.");
      show();
    });
    form.addEventListener("click", event => {
      const action = event.target.closest("[data-do]")?.dataset.do;
      if (!action) return;
      const i = Number(event.target.closest("[data-idx]")?.dataset.idx);
      if (action === "deck") {
        const d = decks.find(d => d.uuid === form.elements.deck.value);
        if (d) stack.push(...d.cards.map(cardData));
      }
      if (action === "card" && form.elements.library.value) stack.push(cardData(cards[form.elements.library.value]));
      if (action === "new") {
        const name = "New opposition " + (stack.length + 1);
        stack.push({ type: "challenge", name, faces: [{ name, img: icon }], back: { img: icon },
          system: { hint: "Describe what the characters notice.", tags: "", trouble: "", overrides: {might:4,wits:4} } });
      }
      if (action === "remove") stack.splice(i, 1);
      if (action === "copy") stack.splice(i, 0, foundry.utils.deepClone(stack[i]));
      show();
    });
  }, 620);
  if (!data) return;
  const name = data.get("title").trim();
  requireRule(name && stack.length, "A deck needs a name and at least one card.");
  const deck = await Cards.create({ name, type: "deck", img: icon,
    folder: await stackFolder({ group: "challenges" }), ownership: { default: 0 }, cards: stack.map((c,i) => ({ ...c, sort: (i+1)*100 })) });
  deck.sheet.render({ force: true });
  return deck;
}

export async function editChallenge(doc = null, initialDeck = null, quick = false) {
  const decks = await library("Cards");
  const def = doc?.toObject().system ?? {};
  const initial = def.stages?.length ? def.stages : [{ deck: initialDeck?.uuid, goal: "", modifier: 0 }];
  const content = text("objective","Objective",def.objective || doc?.name || "")
    + text("consequence","On failure",def.consequence)
    + text("effect","Ritual effect shared across variants",def.recipe?.effect)
    + text("book","Grimoire",def.recipe?.book) + text("language","Language",def.recipe?.language)
    + text("implementsList","Reusable implements",def.recipe?.implementsList)
    + text("offering","Offerings on success",def.recipe?.offering)
    + text("recharge","Long rests to recharge",def.recipe?.recharge ?? 0)
    + '<label><input type="checkbox" name="ritual" ' + (def.ritual ? "checked" : "") + '> Use the Ritual Twist deck</label>'
    + '<div class="cr-stage-row"><label>Failures allowed<input name="allowed" type="number" min="0" value="'
    + (def.allowed ?? 2) + '"></label><label><input type="checkbox" name="unlimited" '
    + (def.unlimited ? "checked" : "") + '> Unlimited</label></div>'
    + '<strong>Stages · drop a deck to add it</strong><div class="cr-stage-list" data-stages></div>'
    + btn("add","Add stage") + '<label>GM notes · motivations and boundaries<textarea name="notes">'
    + esc(def.notes) + '</textarea></label>';
  const form = await prompt("Prepare a challenge",content,quick ? "Choose participants" : "Save challenge", root => {
    const list = root.querySelector("[data-stages]");
    const add = stage => {
      const cost=def.recipe?.stageCosts?.[initial.indexOf(stage)] ?? {};
      const row = document.createElement("section");
      row.innerHTML = text("goal","Stage objective",stage.goal)
        + '<div class="cr-stage-row">' + field("deck","Deck",choices(decks))
        + '<label>Modifier (usually −1 to +2)<input name="modifier" type="number" value="' + (stage.modifier ?? 0) + '"></label>'
        + '<details><summary>Ritual costs</summary>'+text("ingredients","Ingredients at step start",cost.ingredients)
        + text("sleep","Missed sleeps",cost.sleep ?? 0) + field("strain","Strain",["none","lead","group"].map(v=>option(v,v,cost.strain===v)).join(""))+'</details>'
        + btn("up","↑") + btn("down","↓") + btn("remove","Remove") + '</div>';
      const pick = row.querySelector("select");
      if (stage.deck) {
        if (!decks.some(d => d.uuid === stage.deck)) pick.add(new Option(stage.label ?? "External or missing deck · relink", stage.deck));
        pick.value = stage.deck;
      }
      list.append(row);
    };
    initial.forEach(add);
    dropZone(root.querySelector(".cr-stage-form"), deck => {
      if (deckOK(deck)) add({ goal: deck.name, deck: deck.uuid, label: deck.name });
      else ui.notifications.warn("Drop a Challenge deck.");
    });
    root.addEventListener("click", event => {
      const action = event.target.closest("[data-do]")?.dataset.do;
      const row = event.target.closest("section");
      if (action === "add") add({});
      if (action === "remove") row.remove();
      if (action === "up" && row.previousElementSibling) row.previousElementSibling.before(row);
      if (action === "down" && row.nextElementSibling) row.nextElementSibling.after(row);
    });
  }, 650);
  if (!form) return;
  const system = {
    objective: form.get("objective").trim(), consequence: form.get("consequence"), notes: form.get("notes"),
    ritual: form.has("ritual"), allowed: Number(form.get("allowed")), unlimited: form.has("unlimited"),
    stages: form.getAll("goal").map((goal,i) => ({
      goal: goal.trim(), deck: form.getAll("deck")[i], modifier: Number(form.getAll("modifier")[i])
    }))
  };
  if (system.ritual) {
    const {effect,book,language,implementsList,offering,recharge}=Object.fromEntries(form);
    system.recipe={effect:effect.trim() || system.objective,book,language,implementsList,offering,recharge:Number(recharge),
      stageCosts:system.stages.map((s,i)=>({ingredients:form.getAll("ingredients")[i],sleep:Number(form.getAll("sleep")[i]),strain:form.getAll("strain")[i]}))};
    requireRule([Number(recharge),...system.recipe.stageCosts.map(c=>c.sleep)].every(n=>Number.isSafeInteger(n)&&n>=0) && !system.unlimited,
      "Use non-negative whole numbers and a finite failure allowance.");
  }
  validateChallenge(system);
  if (quick) return chooseCast(system);
  const name = system.objective;
  if (doc?.isOwner && !doc.pack) return doc.update({ name, system });
  const result = await Item.create({ name, type: "challenge", system, img: icon, ownership: { default: 0 } });
  result.sheet.render({force: true});
  return result;
}

export async function chooseCast(def, selected = [],book=null,context={}) {
  requireRule(game.user.isGM, "GM only.");
  const actors = game.actors.filter(a => a.type === "character");
  const data = await prompt(def.objective, '<p>' + esc(def.consequence) + '</p>'
    + actors.map(a => `<label><input type="checkbox" name="cast" value="${a.id}" ${selected.includes(a.id) ? "checked" : ""}> ${esc(a.name)} · ${a.system.rest.tokens} tokens</label>`).join(""),
  "Begin challenge");
  if (!data) return;
  return begin(def,data.getAll("cast"),book,context);
}

/**
 * Start a definition with these participants, with no participant dialog: the Table Board has
 * already asked. A ritual recipe still plans its working first, which is its own questions.
 */
export async function begin(def, who, book=null, context={}) {
  requireRule(game.user.isGM, "GM only.");
  requireRule(who.length, "Choose at least one participant.");
  const ctx=def.recipe?.effect ? await planWorking(def,who,book) : context;
  if (ctx) return startStaged(def,who,ctx);
}

export async function launchRecipe(name,actor,source=null) {
  if (!game.user.isGM) {
    requireRule(actor?.isOwner && game.users.activeGM,"Connect the GM to begin.");
    return game.users.activeGM.query("cardrpg.ritualRequest",{name,actor:actor.id,source},{timeout:120000});
  }
  if (source) {
    const book=actor.items.get(source.book);
    const page=book?.getFlag("cardrpg","pages")?.[source.page];
    requireRule(page?.name===name && page.system?.recipe?.effect,"Missing grimoire page.");
    return chooseCast(privatePage(page).system,[actor.id],book);
  }
  const doc=(await library("Item")).find(d=>d.name===name && d.system.recipe?.effect);
  requireRule(doc,"No prepared recipe for "+name);
  return chooseCast(doc.toObject().system,actor?[actor.id]:[]);
}

export async function launch(uuid, selected = []) {
  requireRule(game.user.isGM, "GM only.");
  const doc = await fromUuid(uuid);
  requireRule(doc?.type === "challenge" && doc.documentName === "Item", "Relink the missing challenge.");
  return chooseCast(doc.toObject().system, selected);
}

async function previewTokens() {
  const target = CARDRPG.defaults.restTokens;
  const actors = game.actors.filter(a => a.type === "character" && [1,3].includes(a._source.system.rest.max) && a._source.system.rest.max < target);
  requireRule(actors.length && target !== 1, "No characters on the previous starting maximum.");
  const form = await prompt("Review token maxima", "<p>Raise the old base maximum to " + target
    + ". Keep spent tokens spent. Select characters to update.</p>"
    + actors.map(a => `<label><input type="checkbox" name="actor" value="${a.id}"> ${esc(a.name)} · ${a.system.rest.tokens} left</label>`).join(""),
  "Apply selected");
  if (!form) return;
  for (const actor of actors) {
    if (form.getAll("actor").includes(actor.id) && [1,3].includes(actor._source.system.rest.max) && actor._source.system.rest.max < target) {
      await actor.update({ "system.rest.max": target, "system.rest.tokens": Math.max(0, actor.system.rest.tokens + target - actor._source.system.rest.max) });
    }
  }
}

import { APPROACHES as saveApproaches } from "./rules.mjs";
async function singleCheck(selected,pause=null) {
  const data = await prompt("One-step check", '<label>Objective<input required name="goal"></label>'
    + '<label>Consequence of failure<input name="consequence"></label>'
    + '<p>Enter a difficulty for each approach you allow.</p>'
    + saveApproaches.map(a=>'<label>'+a+' <input type="number" min="1" name="'+a+'"></label>').join(""),"Choose participants");
  if (!data) return;
  const targets=Object.fromEntries(saveApproaches.filter(a=>data.get(a)).map(a=>[a,Number(data.get(a))]));
  requireRule([2,3].includes(Object.keys(targets).length),"Choose two or three different approaches.");
  const objective=data.get("goal");
  return chooseCast({objective,consequence:data.get("consequence"),allowed:0,
    stages:[{goal:objective,deck:"fixed/"+JSON.stringify(targets),modifier:0}]},selected,null,{pause});
}

import { callSaves, makeSave, monsterHand } from "./saves.mjs";
import { canTreat } from "./runtime.mjs";
import { concentrationDC } from "./bonds.mjs";
import { saveTargets } from "./approaches.mjs";
import { available, deckOf, dealSkillHand, removeCard } from "../decks.mjs";

async function treatment(selected) {
  const people=game.actors.filter(a=>a.type==="character" && deckOf(a,"skillHand"));
  const kit=a=>a.items.find(i=>i.type==="item" && i.name==="Healer's Kit");
  const healers=people.filter(kit), patients=game.actors.filter(canTreat);
  requireRule(patients.length && healers.length,"You need an untreated wounded patient and a healer carrying a Healer's Kit.");
  const data=await prompt("Treat a Wound",field("patient","Patient",patients.map(a=>option(a.id,a.name,selected[0]===a.id)).join(""))
    +field("healer","Healer",healers.map(a=>option(a.id,a.name)).join(""))
    +"<p>Lore 4 or Agility 4. The kit adds one to Lore. One attempt per patient between long rests.</p>"
    +people.map(a=>'<label><input type="checkbox" name="helper" value="'+a.id+'"> May help · '+esc(a.name)+'</label>').join(""),"Begin treatment");
  if (!data) return;
  const patient=game.actors.get(data.get("patient")), healer=game.actors.get(data.get("healer"));
  const objective="Treat a Wound · "+patient.name;
  return startStaged({objective,allowed:0,consequence:"The Wound remains until healed. Wait until the patient’s next long rest to try again.",
    stages:[{goal:objective,deck:'fixed/{"lore":4,"agility":4}',modifier:0}]},
    [...new Set([healer.id,...data.getAll("helper")])],{treatment:{healer:healer.id,patient:patient.id,kit:kit(healer).id}});
}

async function concentration(run) {
  const data=await prompt("Call for saves · Ritual concentration",
    field("participant","Injured participant",run.who.map(id=>option(id,game.actors.get(id).name)).join(""))
    +'<label>Health lost after protection from this hit<input required name="loss" type="number" min="0"></label>',"Call for save");
  if (!data) return;
  const dc=concentrationDC(Number(data.get("loss")),CARDRPG.defaults.woundAt);
  if (!dc) return;
  const actor=game.actors.get(data.get("participant"));
  const result=await makeSave(actor,saveTargets({resist:"presence",dc}),"Ritual concentration",
    {failure:"Interrupt the ritual",partial:"Maintain concentration"});
  const current=staged();
  if (result.outcome==="fail" && current?.id===run.id && !current.lost && !current.won)
    await stageAction(current,"interrupt");
}

async function sceneHands(selected,remove=false) {
  const actors=game.actors.filter(a=>a.type==="character" && deckOf(a,"skillHand"));
  const npcs=game.scenes.active?.tokens.map(t=>t.actor).filter(a=>a?.type==="npc" &&
    (a.getFlag("cardrpg","approachPile") || a.getFlag("cardrpg","intruders")?.length)) ?? [];
  const people=[...new Set([...actors,...npcs])];
  const doubts=a=>a.type==="npc" ? (a.getFlag("cardrpg","intruders")??[]).filter(c=>c.type==="doubt")
    : ["skillHand","skill","skillDiscard"].flatMap(k=>available(deckOf(a,k))).filter(c=>c.type==="doubt");
  const choices=people.flatMap((actor,i)=>remove ? doubts(actor).map(card=>({actor,card,
    label:actor.name+" · "+((card.system??card).source || "Unknown source")})) : [{actor,label:actor.name}]);
  requireRule(choices.length,remove?"No Doubt to remove.":"No participants with approach hands.");
  const data=await prompt(remove?"Resolve a source of Doubt":"End Scene",
    (remove?"<p>Remove the chosen copies permanently.</p>":"<p>Discard held Doubt and refill. Focus is unchanged.</p>")
    +choices.map(({actor,label},i)=>'<label><input type="checkbox" name="choice" value="'+i+'" '
      +(!remove && (!selected.length || selected.includes(actor.id))?"checked":"")+'> '+esc(label)+'</label>').join(""),remove?"Remove Doubt":"End Scene");
  if (!data) return;
  const chosen=data.getAll("choice").map(i=>choices[i]);
  for (const actor of new Set(chosen.map(c=>c.actor))) {
    requireRule(!actor.getFlag("cardrpg","pendingSave"),"Finish pending saves first.");
    const cards=chosen.filter(c=>c.actor===actor).map(c=>c.card);
    if (actor.type==="npc") {
      if (remove) await actor.setFlag("cardrpg","intruders",actor.getFlag("cardrpg","intruders").filter(c=>!cards.some(d=>d.id===c.id)));
      await monsterHand(actor,false,!remove);
    } else {
      if (remove) for (const card of cards) await removeCard(actor,card);
      await dealSkillHand(actor,{newScene:!remove});
    }
  }
}

export async function openStagedBoard(selected = []) {
  requireRule(game.user.isGM, "GM only.");
  const run = staged();
  if (run) {
    const session = game.items.get(run.session);
    const status = run.won ? "Won" : run.lost ? "Lost" : run.stages[run.stage].goal;
    const commands = [["twist", "Draw Twist"], [run.work && !run.won && !run.lost ? "interrupt" : "close",run.work && !run.won && !run.lost ? "Interrupt working" : "End challenge"]];
    if (!run.pending && !run.treatment && !run.repair && !run.won && !run.lost) commands.unshift(["bypass","Bypass stage"]);
    const pile=session?.getFlag("cardrpg","piles")?.[session.getFlag("cardrpg","slots")[run.stage]];
    if (!run.pending && !run.lost && !run.won && pile) {
      commands.push(["draw","Draw new hidden opposition"],...pile.cards.map((c,i)=>["select/"+i,"Select · "+c.name]));
    }
    if (run.ritual && !run.pending && !run.lost)
      for (const w of run.work.wards.filter(w=>w.name!=="Circle of Containment")) commands.push(["ward/"+w.name,"Spend Ward · "+w.name]);
    commands.push(["save","Call for saves"]);
    if (!run.pending && !run.won && !run.lost && !run.parentSession)
      commands.push(["separate","Pause for a separate one-step check"]);
    if (run.ritual && run.work && !run.won && !run.lost) commands.push(["concentrate","Call for saves · Ritual concentration"]);
    commands.unshift(["view", "Keep playing"]);
    const workInfo=run.work ? "<p>"+esc("Paid stages · "+run.work.paid.map(i=>i+1).join(", ")+" · Wards · "+run.work.wards.map(w=>w.name).join(", ")+" · Spent · "+run.work.spent.join(", "))+"</p>":"";
    const data = await prompt(run.note, workInfo+'<p>'+esc(run.stages.map(s=>s.goal).join(" → "))+'</p>'
      +(!run.lost && !run.won ? '<p>'+esc([run.face.name,totals(run.targets),run.face.hint].join(" · "))+'</p>':"")
      + '<p>' + esc(status) + ' · Failures ' + run.failures + "/" + (run.allowed ?? "∞")
      + '</p><p>' + esc(session?.system.notes) + '</p><p>' + esc(run.last?.trouble) + '</p>'
      + field("command", "GM action", commands.map(([key,title]) => option(key,title)).join("")), "Apply");
    if (!data || data.get("command") === "view") return;
    const [action,value]=data.get("command").split("/");
    if (action==="separate") return singleCheck(selected.length?selected:run.who,run.id);
    if (action==="concentrate") return concentration(run);
    if (action==="select" || action==="draw") return stageAction(run,"opposition",null,{index:value==null?null:Number(value)});
    if (action==="ward") return stageAction(run,"ward",null,{ward:value});
    if (data.get("command") === "save") return callSaves(selected);
    if (data.get("command") === "twist") return run.ritual && run.work ? stageAction(run,"mishap") : drawTwist();
    return stageAction(run, data.get("command"));
  }
  const [challenges,decks] = await Promise.all([library("Item"),library("Cards")]);
  const data = await prompt("Staged challenges", field("challenge","Prepared challenge",choices(challenges))
    + field("deck","Deck for a new challenge or copy",choices(decks))
    + field("actionChoice","Action",[
      ["single","One-step check"],["save","Call for saves"],["start","Start prepared challenge"],["view","Open prepared challenge"],
      ["treat","Treat a Wound"],["endScene","End Scene"],["doubt","Resolve a source of Doubt"],
      ["quick","Improvise a challenge"],["new","Create a saved challenge"],
      ["build","Build a new deck"],["copy","Copy and modify selected deck"],
      ["grimoire","Give a found grimoire"],
      ["workshop","Vessels, visitors and ritual site"],
      ["tokens","Review existing characters’ tokens"]
    ].map(([id,label]) => option(id,label)).join("")), "Continue");
  if (!data) return;
  const uuid = data.get("challenge");
  const deck = decks.find(d => d.uuid === data.get("deck"));
  switch (data.get("actionChoice")) {
    case "treat": return treatment(selected);
    case "endScene": return sceneHands(selected);
    case "doubt": return sceneHands(selected,true);
    case "single": return singleCheck(selected);
    case "save": return callSaves(selected);
    case "start": return launch(uuid, selected);
    case "view": return (await fromUuid(uuid)).sheet.render({force: true});
    case "quick": return editChallenge(null, deck, true);
    case "new": return editChallenge(null, deck);
    case "build": return buildDeck();
    case "copy": return buildDeck(deck);
    case "grimoire": return awardGrimoire(challenges,selected);
    case "workshop": return workshop();
    case "tokens": return previewTokens();
  }
}

export async function npcReferences(actor) {
  if (!game.user.isGM) return [];
  return Promise.all((actor.system.challengeLinks ?? []).map(async uuid => {
    const doc = await fromUuid(uuid).catch(() => null);
    return { uuid, name: doc?.name ?? "Missing link", challenge: doc?.documentName === "Item", missing: !doc };
  }));
}

export function linkNpc(actor, element) {
  const zone = element.querySelector("[data-stage-links]");
  if (!game.user.isGM || !zone) return;
  const links = () => actor.system.challengeLinks ?? [];
  dropZone(zone, async doc => {
    requireRule(deckOK(doc) || doc?.type === "challenge" && doc.documentName === "Item"
      && !doc.getFlag("cardrpg","runId"), "Drop a prepared challenge or Challenge deck.");
    await actor.update({ "system.challengeLinks": [...new Set([...links(), doc.uuid])] });
  });
  zone.addEventListener("click", async event => {
    const action = event.target.closest("[data-link-action]")?.dataset.linkAction;
    if (!action) return;
    const uuid = event.target.closest("[data-ref]").dataset.ref;
    try {
      if (action === "remove") await actor.update({ "system.challengeLinks": links().filter(link => link !== uuid) });
      if (action === "open") (await fromUuid(uuid)).sheet.render({force:true});
      if (action === "start") await launch(uuid);
      if (action === "use") await editChallenge(null, await fromUuid(uuid), true);
    } catch (error) { warn(error); }
  });
}
