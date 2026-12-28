import { CARDRPG } from "../config.mjs";
import { allied } from "../sides.mjs";
import { cannotAct } from "../can-act.mjs";
import { pickSquare, squaresBetween } from "../board.mjs";
import { deckOf, privateDeck, moveRandom } from "../decks/stacks.mjs";
import { makeSave } from "./saves.mjs";
import { resolveTaint } from "../resolve.mjs";
import { DYING_FLAG, dyingState } from "../dying.mjs";
import { requireRule as check } from "./rules.mjs";
import { prompt, esc, option, field } from "./forms.mjs";
import { concentrationSaves, controlSpells, commands, expired, lostControl, permitsControl, summons, unbinding } from "./bonds.mjs";
import { say as sayLine } from "../chat-result.mjs";

const ns = "cardrpg";
const flag = (doc,key) => doc?.getFlag(ns,key);
const gm = () => game.users.activeGM?.isSelf;
const active = () => game.scenes.active;
const targets = () => Array.from(game.user.targets ?? [], t => t.document);
const conditions = a => a.system.toObject().conditions.filter(c => c.key !== "controlling");
const owner = (a,user) => a?.testUserPermission(user,"OWNER");
const say = message => sayLine(null, esc(message));
let pending = Promise.resolve();
function serialize(fn) {
  const task = pending.then(fn);
  pending = task.catch(e => console.warn("CardRPG | control",e.message));
  return task;
}

async function resisted(actor, targets, why) {
  const save = await makeSave(actor,targets,why,{partial:"Avoid the effect"});
  await say(actor.name+" · "+why+" · "+save.approach+" "+save.result+" vs "+save.dc+" · "+save.outcome);
  return save.outcome !== "fail";
}

export function canDirect(actor) {
  return actor?.type === "npc" && actor.isOwner && flag(actor.token,"bond")?.user === game.user.id;
}

async function join(token) {
  const combat = game.combat;
  if (!combat || combat.scene?.id !== token.parent.id || combat.combatants.some(c=>c.tokenId === token.id)) return;
  // A single initiative roll always ranks first in a group of one. Append to
  // the current round so a one-round manifestation gets its turn before expiry.
  const initiatives=combat.combatants.map(c=>c.initiative).filter(Number.isFinite);
  const initiative=combat.started ? (initiatives.length ? Math.min(...initiatives)-1 : 1) : null;
  await combat.createEmbeddedDocuments("Combatant",[{tokenId:token.id,actorId:token.actorId,initiative}]);
}

async function ensureIntent(actor) {
  const intent = deckOf(actor,"intent");
  if (game.combat?.started && intent && !intent.cards.size) {
    await (await import("../combat.mjs")).drawIntentCard(actor,deckOf(actor,"action"),intent);
    await intent.setFlag(ns,"revealed",false);
  }
}

// A unique base actor confines OWNER to this token. The original actor and all its
// siblings keep their permissions. Token deltas carry damage and conditions.
async function install(token, controller, user, spell, duration) {
  check(token.actor?.type === "npc" && !token.actorLink && !flag(token,"bond"),"Choose an independent, unlinked NPC.");
  check(controller.system.health.value > 0,"The controller must be conscious.");
  await release(controller);
  const old = token.actorId;
  const decks = await privateDeck(token.actor);
  check(decks,"Set up the creature's decks first.");
  const source = game.actors.get(old).toObject();
  delete source._id;
  delete source.folder;
  source.flags = {cardrpg:{controlledToken:token.uuid}};
  source.name = token.name + " · " + controller.name;
  source.ownership = {default:0,[user.id]:3};
  const copy = await Actor.create(source,{renderSheet:false,keepEmbeddedIds:true});
  /* [RULED 2026-12-31] A held creature fights on its controller's side, and sides are the token's
   * disposition (sides.mjs): it turns Friendly for as long as it is held, and back when it is not. */
  const bond = {controller:controller.id,user:user.id,old,copy:copy.id,spell,combat:game.combat.id,
    until:duration ? game.combat.round + duration : null, rights:{}, disposition:token.disposition};
  const snapshot = token.delta.toObject();
  try {
    for (const id of Object.values(decks)) {
      const stack = game.cards.get(id);
      bond.rights[id] = {...stack.ownership};
      await stack.update({["ownership."+user.id]:3});
    }
    await token.update({actorId:copy.id,"flags.cardrpg.bond":bond,disposition:CONST.TOKEN_DISPOSITIONS.FRIENDLY});
    await token.update({delta:snapshot});
    await token.actor.update({system:{decks}});
    await ensureIntent(token.actor);
    await controller.update({"flags.cardrpg.control":{scene:token.parent.id,token:token.id,spell,until:bond.until},
      "system.conditions":[...conditions(controller),{key:"controlling",duration:null}]});
    await say(controller.name+" controls "+token.name+" · "+spell);
  } catch(e) {
    await undo(token,bond);
    throw e;
  }
}

async function undo(token,bond) {
  if (token && token.parent.tokens.has(token.id) && token.actorId === bond.copy) {
    const snapshot = token.delta.toObject();
    await token.update({actorId:bond.old,"flags.cardrpg.bond":null,
      ...(Number.isFinite(bond.disposition) ? {disposition:bond.disposition} : {})});
    await token.update({delta:snapshot});
  }
  for (const [id,rights] of Object.entries(bond.rights)) {
    const stack = game.cards.get(id);
    if (stack) await stack.update({ownership:rights},{diff:false,recursive:false});
  }
  const proxy = game.actors.get(bond.copy);
  if (flag(proxy,"controlledToken")) await proxy.delete();
}

export async function release(actor, deleted = null) {
  check(gm(),"Only the active GM can settle control.");
  const held = flag(actor,"control");
  if (!held) return;
  const token = deleted ?? game.scenes.get(held.scene)?.tokens.get(held.token);
  const bond = flag(token,"bond");
  if (bond?.controller === actor.id) await undo(token,bond);
  await actor.update({"system.conditions":conditions(actor),"flags.cardrpg.control":null});
  await say(actor.name+" releases "+(token?.name ?? "the creature")+".");
}

export async function manifest(name, point, origin, scene = active()) {
  check(gm() && scene && point && Number.isFinite(point.x) && Number.isFinite(point.y),"Choose a square on the scene.");
  const { buildMonster } = await import("../setup.mjs");
  const actor = game.actors.get(origin.base) ?? await buildMonster(name);
  check(actor?.type === "npc","Missing NPC template.");
  const data = (await actor.getTokenDocument()).toObject();
  const {x,y} = point;
  check(scene.dimensions.rect.contains(x,y),"Choose a square on the map.");
  const [token] = await scene.createEmbeddedDocuments("Token",[{...data,x,y,actorLink:false,
    "flags.cardrpg.manifest":{...origin,base:actor.id}}]);
  try {
    if (origin.state) await token.actor.update({"system.health.value":origin.state.health,
      "system.conditions":origin.state.conditions});
    await privateDeck(token.actor);
    await ensureIntent(token.actor);
    await join(token);
    return token;
  } catch(e) { await token.delete(); throw e; }
}

export async function depart(token, {banish=false, destroyed=false}={}) {
  check(gm(),"Only the active GM can dismiss a visitor.");
  const source = flag(token,"manifest");
  check(token && (!banish || source?.planar),"Choose a conjured visitor.");
  const controller = game.actors.get(flag(token,"bond")?.controller);
  if (controller) await release(controller);
  const vessel = source?.vessel && await fromUuid(source.vessel);
  if (vessel && flag(vessel,"occupant")?.token === token.uuid) {
    if (banish || destroyed) await vessel.unsetFlag(ns,"occupant");
    else await vessel.setFlag(ns,"occupant",{...flag(vessel,"occupant"),token:null,
      state:{health:token.actor.system.health.value,conditions:token.actor.system.toObject().conditions}});
  }
  await token.delete();
}

function request(actor, spec) {
  const user = game.users.activeGM;
  check(user,"Connect a GM first.");
  const data = {...spec,actor:actor.id,scene:active().id,combat:game.combat?.id,round:game.combat?.round};
  return user.isSelf ? serialize(()=>execute(data,game.user)) : user.query("cardrpg.control",data,{timeout:120000});
}

function validate(spec,user) {
  const actor = game.actors.get(spec.actor);
  const scene = active();
  const combat = game.combat;
  check(scene?.id===spec.scene && actor?.type==="character" && owner(actor,user),"Choose your own character.");
  if (spec.release) return {actor};
  check(combat?.started && combat.id===spec.combat && combat.round===spec.round && combat.scene.id===scene.id,
    "Use this during the current battle.");
  const caster = combat.combatants.find(c=>c.actor?.id===actor.id)?.token;
  check(caster && !cannotAct(actor) && actor.system.health.value>0,"The caster must be able to act in this combat.");
  const item = actor.items.get(spec.item);
  const spell = item?.name;
  const vessel = item?.type==="item" && item.system.vessel && flag(item,"occupant");
  check(vessel || item?.type==="spell" && controlSpells.has(spell),"Select an eligible spell or occupied vessel.");
  const target = scene.tokens.get(spec.target);
  const victim = target?.actor;
  const summon = summons[spell];
  if (summon || vessel) {
    check(!vessel?.token && !flag(item,"broken"),"The vessel must be intact and occupied.");
    check(flag(combat,"summons")?.[actor.id] !== true,"One summoning per character per battle.");
    const at = spec.point;
    check(at && Number.isFinite(at.x) && Number.isFinite(at.y) && scene.dimensions.rect.contains(at.x,at.y),
      "Choose a square on the map.");
    const away = squaresBetween(caster,{x:at.x,y:at.y});
    check(away!=null && away>0 && away <= (summon?.[1] ?? 2),"Choose a square within range.");
  } else {
    check(victim && victim.id!==actor.id,"Target one other creature.");
    const away = squaresBetween(caster,target);
    check(away!=null && away <= (item.system.effect.range || 4),"Target out of range.");
    if (commands[spell]) check(!flag(target,"manifest")?.circle && !target.actorLink && victim.type==="npc" && victim.system.health.value>0
      && !flag(target,"bond") && permitsControl(victim.system,commands[spell][1]),"Select a living, eligible independent NPC.");
    if (spell==="Sever the Bond") check(flag(victim,"control"),"Target the controller.");
    if (spell==="Banish") check(flag(target,"manifest")?.planar,"Target a conjured visitor.");
    if (spell==="The Grave's Bargain") check(dyingState(victim)==="dead" && allied(target,caster),
      "Target a dead ally.");
  }
  return {actor,scene,combat,item,spell,vessel,target,victim,summon};
}

async function execute(spec,user) {
  check(gm(),"Active GM required.");
  let data = validate(spec,user);
  if (spec.release) { await release(data.actor); return true; }
  if (!user.isGM) {
    const accept = await prompt("Resolve control", "<p>"+esc(user.name+" · "+data.actor.name+" · "+data.spell
      +" → "+(data.target?.name ?? JSON.stringify(spec.point)))+"</p><p>Confirm the cost, target and placement.</p>","Resolve");
    if (!accept) return false;
    data = validate(spec,user);
  }
  const {actor,scene,combat,item,spell,vessel,target,victim,summon} = data;
  if (summon || vessel) {
    const duration = summon?.[2] ?? 0;
    const token = await manifest(vessel?.name ?? summon[0],spec.point,{
      combat:combat.id,source:spell,planar:!!vessel,caster:actor.id,
      until:duration ? combat.round+duration : null,base:vessel?.base ?? null,
      state:vessel?.state ?? null,vessel:vessel ? item.uuid : null
    },scene);
    try {
      await install(token,actor,user,spell,duration);
      if (vessel) await item.setFlag(ns,"occupant",{...vessel,token:token.uuid});
      await combat.update({["flags.cardrpg.summons."+actor.id]:true});
    } catch (e) { await depart(token); throw e; }
  } else if (spell==="The Grave's Bargain") {
    await victim.update({"system.health.value":1,"flags.cardrpg.dyingState":null,
      "flags.cardrpg.grave":{combat:combat.id,caster:actor.id,last:combat.round}});
    await resolveTaint(actor,{target:actor,source:spell,flavour:"mind"});
  } else if (spell==="Banish") {
    if (!await resisted(victim,unbinding,spell)) await depart(target,{banish:true});
  } else if (spell==="Sever the Bond") {
    if (!await resisted(victim,unbinding,spell)) await release(victim);
  } else {
    const [targets] = commands[spell];
    if (!await resisted(victim,targets,spell)) await install(target,actor,user,spell,3);
  }
  return true;
}

export async function prepareControl(actor,item) {
  const placement = !!summons[item.name] || !!item.system.vessel;
  const spec = {item:item.id};
  if (placement) {
    spec.point = await pickSquare("Place one creature within range. Escape cancels.");
    if (!spec.point) return null;
  } else {
    const selected = targets();
    check(selected.length===1,"Target exactly one token.");
    spec.target = selected[0].id;
  }
  validate({...spec,actor:actor.id,scene:active()?.id,combat:game.combat?.id,round:game.combat?.round},game.user);
  return ()=>request(actor,spec);
}

export async function controlMenu(actor,primary) {
  const vessels = actor.items.filter(i=>i.system.vessel && flag(i,"occupant") && !flag(i,"occupant").token);
  const options = (flag(actor,"control") ? option("release","Relinquish control") : "")
    + vessels.map(v=>option(v.id,"Release "+flag(v,"occupant").name+" · primary")).join("");
  check(options,"No controlled creature or occupied vessel.");
  const data = await prompt("Creature control",field("choice","Action",options),"Continue");
  if (!data) return;
  if (data.get("choice")==="release") {await request(actor,{release:true}); return; }
  check(primary,"A vessel release requires a primary action.");
  const cast = await prepareControl(actor,actor.items.get(data.get("choice")));
  return cast && await cast();
}

async function tick(combat, end=false) {
  const scene = combat.scene;
  for (const actor of game.actors.filter(a=>a.type==="character")) {
    const bond = flag(actor,"control");
    if (bond && bond.scene===scene?.id && (end || expired(bond,combat.round))) await release(actor);
    const grave = flag(actor,"grave");
    if (grave?.combat!==combat.id) continue;
    const caster = game.actors.get(grave.caster);
    if (end || !caster || !actor.system.health.value) {
      await actor.update({"system.health.value":0,["flags.cardrpg."+DYING_FLAG]:"dead","flags.cardrpg.grave":null});
    } else if (grave.last<combat.round) {
      await actor.update({"flags.cardrpg.grave.last":combat.round});
      await resolveTaint(caster,{target:caster,source:"The Grave's Bargain",flavour:"mind"});
    }
  }
  for (const token of [...(scene?.tokens ?? [])]) {
    const source = flag(token,"manifest");
    if (source?.combat===combat.id && (end || expired(source,combat.round))) {
      await depart(token,{destroyed:token.actor?.system.health.value<=0});
    }
  }
}

async function reconcile(actor,damage) {
  const held = flag(actor,"control");
  if (!held) return;
  const token = game.scenes.get(held.scene)?.tokens.get(held.token);
  const targets = concentrationSaves(damage,CARDRPG.defaults.woundAt);
  if (!token || lostControl(actor.system.conditions,actor.system.health.value) ||
    (targets && !await resisted(actor,targets,"Concentration"))) await release(actor);
}

export function registerControl() {
  CONFIG.queries["cardrpg.control"] = (data,{user})=>serialize(()=>execute(data,user));
  Hooks.on("preUpdateToken",(token,change)=>{
    if (flag(token,"manifest")?.circle && (change.x!=null || change.y!=null)) {
      ui.notifications.warn("Break the Circle of Containment on the Table Board before moving this visitor.");
      return false;
    }
  });
  Hooks.on("preUpdateActor",(actor,change,options)=>{
    if (flag(actor,"control") && change.system?.health?.value != null)
      options.controlLoss = actor.system.health.value-change.system.health.value;
  });
  Hooks.on("updateActor",(actor,change,options)=>{
    if (!gm()) return;
    // A borrowed life ends immediately at zero. Waiting for the round tick
    // would leave a window for ordinary healing to extend the bargain.
    if (flag(actor,"grave") && change.system?.health && actor.system.health.value<=0)
      serialize(async()=>{
        if (flag(actor,"grave")) await actor.update({"system.health.value":0,
          ["flags.cardrpg."+DYING_FLAG]:"dead","flags.cardrpg.grave":null});
      });
    if (flag(actor,"control") && (change.system?.health || change.system?.conditions))
      serialize(()=>reconcile(actor,options.controlLoss ?? 0));
    if (actor.isToken && actor.system.health?.value<=0 && flag(actor.token,"bond")) {
      const controller = game.actors.get(flag(actor.token,"bond").controller);
      if (controller) serialize(()=>release(controller));
    }
  });
  Hooks.on("deleteToken",token=>{
    if (!gm()) return;
    const actor = game.actors.get(flag(token,"bond")?.controller);
    if (actor) serialize(()=>release(actor,token));
    const vessel=flag(token,"manifest")?.vessel;
    if (vessel) serialize(async()=>{
      const item=await fromUuid(vessel);
      if (flag(item,"occupant")?.token===token.uuid) await item.unsetFlag(ns,"occupant");
    });
  });
  Hooks.on("updateCombat",(combat,change)=>{
    if (gm() && change.round!=null) serialize(()=>tick(combat));
  });
  Hooks.on("deleteCombat",combat=>{ if (gm()) serialize(()=>tick(combat,true)); });
  Hooks.once("ready",()=>{
    if (gm()) for (const actor of game.actors) if (flag(actor,"control")) serialize(()=>reconcile(actor,0));
  });
}

export const controlAPI = {manifest,release,depart,prepareControl,
  cast:(actor,item,point,target)=>request(actor,{item:item.id,point,target:target?.id}),
  flush:()=>pending};
