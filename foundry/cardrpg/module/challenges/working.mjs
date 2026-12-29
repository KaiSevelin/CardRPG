import { carriedPages, makeBook, privatePage, sealPage, snapshot, transcribe } from "./manuscripts.mjs";
import { option, field, prompt, esc, library } from "./forms.mjs";
import { requireRule as check } from "./rules.mjs";
import { arrival, calls, dues, reserveMaterials, splitList, wards, WHOLE_WARD_SUPPLY, RITUAL_SUPPLIES, suppliesCover } from "./recipe-rules.mjs";
import { fitsVessel } from "./bonds.mjs";
import { manifest, depart, release as endControl } from "./control.mjs";
import { ritualMishap } from "./twists.mjs";
import { pickSquare } from "../board.mjs";
import { liftInjury, liftCondition, resolveCleansing, resolveRepair } from "../resolve.mjs";
import { removeWound } from "../decks/play.mjs";
import { CARDRPG } from "../config.mjs";
import { restReady, takeUntilLongRest } from "../once.mjs";
import { say as sayLine } from "../chat-result.mjs";
const ns="cardrpg";
const flag=(a,k)=>a?.getFlag(ns,k);
const actor=id=>game.actors.get(id);
const say=message=>sayLine(null,esc(message));
const stock=who=>who.flatMap(id=>actor(id)?.items.filter(i=>i.type==="item") ?? []);
const list=docs=>docs.map(d=>option(d.uuid,d.name)).join("");
const targetOf = id=>game.scenes.active?.tokens.get(id);
const protect = name=>wards.includes(name) || name==="Circle of Containment";
/** [RULED 2026-12-25] The Household Physic: once per patient between long rests, as a treatment is. */
export const REMEDIES = Object.freeze(["Mending","Quiet Night","Unknotting"]);
const physical = (a,name)=>a.items.find(i=>i.system.ritualChallenge?.name===name || i.type==="spell" && i.name===name);
const visitors = () => game.actors.filter(a=>a.type==="npc" && !flag(a,"controlledToken") && a.system.kind!=="familiar");
export function workingData(def,who,context={}) {
  if (!def.recipe?.effect) return null;
  const reader=context.reader ?? who[0];
  return {reader,subject:context.subject || reader,recipe:def.recipe,name:def.objective,paid:[],spent:[],
    wards:[],context,started:false};
}

export async function planWorking(def,who,book=null) {
  check(who.length,"Choose at least one participant.");
  const name=def.recipe.effect, recipe=def.recipe, scene=game.scenes.active;
  const copy=name==="Copy Recipe", binding=name==="Binding to a Vessel", release=name==="Release from Servitude";
  const docs=(await library("Item")).filter(d=>d.system.ritual && d.system.recipe?.effect);
  const people=game.actors.filter(a=>a.type==="character");
  const peopleOptions=rows=>rows.map(a=>option(a.id,a.name)).join("");
  const npcs=scene.tokens.filter(t=>t.actor?.type==="npc");
  const vessels=stock(who).filter(i=>i.system.vessel && !flag(i,"broken") && !!flag(i,"occupant")===release);
  const selectToken=field("target","Visitor on this scene",option("","Select…")+npcs.map(t=>option(t.id,t.name+" · "+t.id)).join(""));
  const roster=calls.includes(recipe.effect) ? await game.packs.get("cardrpg.creatures").getIndex() : [];
  const carried=copy || protect(name) ? carriedPages(who.map(actor)) : [];
  const texts=carried.map(({item,page},i)=>option("page-"+i,
    page.name+" · "+item.name+" · "+page.language+" · "+item.parent.name)).join("");
  const choices = copy ? field("original","Text to reproduce",texts+list(docs))
    + '<label>Destination grimoire<input name="book" value="Working grimoire"></label><label>Output language<input name="language" placeholder="Keep original"></label>'
    : protect(name) ? field("protect","Protect one attempt here",texts+list(docs.filter(d=>!protect(d.system.recipe.effect))))
    : calls.includes(recipe.effect) ? field("visitor","One visitor",option("Imp","Imp")+
        [...roster].filter(a=>!["Familiar","Imp"].includes(a.name)).map(a=>option(a.name,a.name+" · Pack")).join("")
        + visitors().map(a=>option(a.id,a.name+" · World")).join("")) + '<p>Choose the visitor’s square after confirming. A failed invocation may attract another power.</p>'
    : binding || release ? field("vessel","Vessel",option("","Written agreement only")+list(vessels))+(binding ? selectToken:"")
    : name==="Closing the Uninvited Door" ? selectToken : "";
  const available=flag(scene,"protections")?.filter(w=>w.for===def.objective) ?? [];
  const input=await prompt(def.objective+" · working",'<p>'+esc([recipe.book,recipe.language,def.notes].filter(Boolean).join(" · "))+'</p>'
    +field("reader","Reader / scribe",peopleOptions(who.map(actor)))
    +field("subject","Subject or recipient",peopleOptions([...who.map(actor),...people.filter(a=>!who.includes(a.id))]))
    +(name==="The Long Table"?people.filter(a=>!who.includes(a.id)).map(a=>'<label><input type="checkbox" name="guest" value="'+a.id+'"> Guest · '+esc(a.name)+'</label>').join(""):"")
    +choices+'<p>Prepared here · '+esc(available.map(w=>w.name).join(", ") || "none")+'</p>'
    +'<p>Reusable · '+esc(recipe.implementsList || "none")+' · Offering on success · '+esc(recipe.offering || "none")+'</p>'
    +recipe.stageCosts.map((c,i)=>'<p>'+esc("Stage "+(i+1)+" · sleep "+c.sleep+" · strain "+c.strain+" · consume "+(c.ingredients||"none"))+'</p>').join("")
    +'<label><input name="access" type="checkbox"> GM confirms an external text or discovery</label>'
    +'<label><input name="supplied" type="checkbox"> Missing supplies are present off-sheet and will be spent</label>'
    +'<p>Confirm literacy, language, prerequisites and site. No rest until the work ends. Interrupting a ritual after it begins counts as failure.</p>',copy ? "Begin copying" : "Begin Ritual");
  if (!input) return null;
  const context=Object.fromEntries(input);
  context.guests=input.getAll("guest");
  const reader=actor(context.reader), patient=actor(context.subject);
  /* [RULED 2026-12-25] Each Household Physic remedy reaches a patient once between long rests. */
  if (REMEDIES.includes(name)) check(restReady(patient,"remedy:"+name),
    (patient?.name ?? "The patient")+" has had "+name+" since their last long rest.");
  const selection=copy ? context.original : context.protect;
  const carriedText=carried.find((entry,i)=>selection==="page-"+i);
  const original=copy && (carriedText ? privatePage(carriedText.page) : snapshot(docs.find(d=>d.uuid===selection)));
  const text=original?.name ?? def.objective;
  const source=book ?? (copy && carriedText ? carriedText.item : physical(reader,text));
  const learned=reader.system.learned.recipes.includes(text);
  if (book) check(book.parent?.id===reader.id,"Choose the reader carrying the grimoire.");
  if (!context.access && !source && !learned) {
    const hasPage=carriedPages([reader]).some(({page})=>page.name===text);
    check(false,hasPage ? "Use the page in the grimoire to keep its edition and language." : "Reader needs access to "+text+".");
  }
  if (source && (book || copy && carriedText || !context.access && !learned)) context.source=source.uuid;
  const knows=(person,lang)=>person.system.learned.languages.some(l=>l.toLowerCase()===lang.toLowerCase());
  if (!copy) check(knows(reader,recipe.language),"The reader must know "+recipe.language+".");
  if (copy) {
    check(knows(reader,context.language.trim() || original.language),"The scribe must know the written language.");
    if (!knows(reader,original.language)) {
      const translators=who.map(actor).filter(a=>a!==reader && knows(a,original.language)
        && a.system.learned.languages.some(l=>knows(reader,l)));
      check(translators.length,"A translator must read the source and share a language with the scribe.");
      const pick=await prompt("Translator",field("translator","Translator supplies the second card",peopleOptions(translators)),"Choose");
      if (!pick) return null;
      context.translator=pick.get("translator");
      for (const a of [actor(context.translator),reader]) {
        const {dealSkillHand}=await import("../decks.mjs");
        await dealSkillHand(a);
        check(a.system.focus.value && (await import("./selection.mjs")).hand(a).length,"Both participants need a card and Focus.");
      }
    }
    context.book=context.book.trim();
    check(context.book,"Name the destination grimoire.");
    context.page=transcribe(original,reader.name,context.language);
  }
  if (protect(name)) {
    const target=carriedText?.page?.system ?? docs.find(d=>d.uuid===selection)?.system;
    check(target && !protect(target.recipe.effect),"Choose a working to protect.");
    context.for=target.objective;
  }
  if (binding || release) {
    const item=context.vessel && await fromUuid(context.vessel);
    if (binding) {
      const t=targetOf(context.target);
      check(item && t && flag(t,"manifest")?.planar && !flag(t,"bond") && fitsVessel(t.actor.system,item.system),
        "Choose a conjured independent visitor and a compatible empty vessel.");
    } else if (item) {
      check(!flag(item,"occupant").token,"The captive must be inside the vessel.");
      context.point=await pickSquare("Where will the released visitor appear?");
      if (!context.point) return null;
    }
  }
  if (calls.includes(recipe.effect)) {
    context.point=await pickSquare("Where will the visitor appear?");
    if (!context.point) return null;
  }
  if (name==="Closing the Uninvited Door") check(flag(targetOf(context.target),"manifest")?.planar,"Choose a conjured visitor.");
  const category={Regrowth:"maiming",Quieting:"breaking",Unbinding:"curse",Cleansing:"corruption"}[name];
  if (category || name==="Quiet Night" || name==="Unknotting" || name==="The Mended Seam") {
    const opts=name==="Unknotting" ? patient.system.conditions.filter(c=>CARDRPG.liftable(c.key)).map(c=>option(c.key,c.key)).join("")
      :name==="The Mended Seam" ? list(patient.items.filter(i=>i.type==="item"))
      :list(patient.items.filter(i=>i.type==="injury" && (category ? i.system.permanent && i.system.category===category : !i.system.permanent)))
        +(name==="Cleansing" ? option("taint","Remove unbound Taint"):"");
    check(opts,"No eligible subject effect.");
    const choice=await prompt("Choose effect",field("subjectEffect",patient.name,opts),"Confirm");
    if (!choice) return null;
    context.subjectEffect=choice.get("subjectEffect");
  }
  return context;
}

export async function unlockWorking(run) {
  const members=run.who.filter(id=>flag(actor(id),"working")?.run===run.id);
  if (members.length) await Actor.updateDocuments(members.map(_id=>({_id,"flags.cardrpg.working":null})));
}

export async function beginWorking(scene,run) {
  const w=run.work;
  if (!w) return;
  check(!game.combat?.started,"Work outside combat.");
  check(run.who.includes(w.reader) && w.recipe.stageCosts.length===run.stages.length,"Check reader and stage costs.");
  check(!run.who.some(id=>flag(actor(id),"working")),"A participant is already working.");
  const reader=actor(w.reader);
  const cd=flag(reader,"recovery") ?? [];
  check(!cd.some(c=>c.effect===w.recipe.effect && c.left>0) &&
    !reader.items.some(i=>i.type==="spell" && i.name===w.recipe.effect && i.system.drained),"The effect is recharging.");
  check(!run.ritual || !flag(scene,"ritualBlock"),"This site is bound by It Sets. Resolve its task first.");
  const supplies=stock(run.who);
  const parts=[w.recipe.implementsList,w.recipe.offering,...w.recipe.stageCosts.map(c=>c.ingredients)].flatMap(splitList);
  const missing=reserveMaterials(parts,supplies).filter(r=>!r.uuid);
  /* [RULED 2026-12-29] A bag of Ritual Supplies covers what is missing, for the whole working. */
  const bag=!w.context.supplied && missing.length && suppliesCover(missing)
    ? supplies.find(i=>i.name===RITUAL_SUPPLIES) : null;
  check(!missing.length || w.context.supplied || bag,"Gather "+missing.map(r=>r.line).join(", ")+" or confirm off-sheet supplies.");
  if (bag) {
    await bag.delete();
    w.context.supplied=true;
    (w.spentItems??=[]).push(RITUAL_SUPPLIES);
    await say(RITUAL_SUPPLIES+" spent · "+missing.map(r=>r.line).join(", "));
  }
  if (!protect(w.recipe.effect) && run.ritual) {
    const ready=flag(scene,"protections") ?? [];
    w.wards=ready.filter(p=>p.for===w.name);
    await scene.setFlag(ns,"protections",ready.filter(p=>p.for!==w.name));
  }
  await Actor.updateDocuments(run.who.map(_id=>({_id,"flags.cardrpg.working":{scene:scene.id,run:run.id,ritual:!!run.ritual}})));
  if (run.ritual) await beginStep(run);
}

export async function beginStep(run) {
  const w=run.work;
  if (w.consumed?.includes(run.stage)) return;
  const cost=w.recipe.stageCosts[run.stage];
  const required=[...splitList(w.recipe.implementsList),...splitList(w.recipe.offering)];
  const reserved=reserveMaterials([...required,...splitList(cost.ingredients)],stock(run.who));
  if (!w.context.supplied && !reserved.every(r=>r.uuid))
    throw Object.assign(new Error("A required supply is missing."),{missing:true});
  const spend=reserved.slice(required.length);
  for (const r of spend) if (r.uuid) await (await fromUuid(r.uuid)).delete();
  w.spent.push(...spend.map(r=>r.line));
  (w.spentItems??=[]).push(...spend.filter(r=>r.name).map(r=>r.name));
  (w.consumed??=[]).push(run.stage);
  w.started=true;
}

export async function payStage(scene,run,lead) {
  const w=run.work;
  if (!w) return;
  const supply=stock(run.who);
  check(!w.context.source || run.who.some(id=>actor(id)?.items.some(i=>i.uuid===w.context.source)),"The source is no longer available. Restore it or interrupt the working.");
  if (w.paid.includes(run.stage)) {
    const needed=[w.recipe.implementsList,w.recipe.offering].flatMap(splitList);
    check(w.context.supplied || reserveMaterials(needed,supply).every(r=>r.uuid),"A required supply is missing.");
    return;
  }
  const bills=dues(w,run.stage,run.who,lead);
  const short=bills.filter(b=>actor(b.id).system.rest.tokens<b.amount);
  if (short.length) throw Object.assign(new Error("Unpaid ritual costs."),{unpaid:true});
  await beginStep(run);
  if (bills.length) await Actor.updateDocuments(bills.map(b=>({_id:b.id,"system.rest.tokens":actor(b.id).system.rest.tokens-b.amount})));
  w.paid.push(run.stage);
  if (bills.length) await say("Stage "+(run.stage+1)+" paid · "+bills.map(b=>actor(b.id).name+" −"+b.amount).join(", "));
}

async function grantPage(recipient,c) {
  let book=recipient.items.find(i=>i.name===c.book && flag(i,"pages"));
  if (!book) book=await makeBook(recipient,c.book,[c.page]);
  else await book.setFlag(ns,"pages",[...flag(book,"pages"),await sealPage(c.page)]);
  await say(c.page.name+" · reliable copy in "+book.name+" · "+c.page.hours+" hour(s) · "+c.page.language);
}

async function summonVisitor(w,wrong=false) {
  const chosen=game.actors.get(w.context.visitor);
  const base=wrong ? null : chosen;
  const intended=chosen?.name ?? w.context.visitor ?? "Imp";
  const name=wrong ? (intended==="Imp" ? "Wanderer":"Imp") : intended;
  const token=await manifest(name,w.context.point,{planar:true,base:base?.id,source:w.name,
    circle:w.wards.some(a=>a.name==="Circle of Containment") ? w.reader : null});
  await say(token.name+" arrives independently"+(flag(token,"manifest").circle ? " inside the Circle.":"."));
}

export async function settleWorking(scene,run) {
  const w=run.work;
  if (!w || w.finished) return;
  w.finished=true;
  await unlockWorking(run);
  const c=w.context, name=w.recipe.effect, reader=actor(w.reader), patient=actor(w.subject);
  if (!run.won) {
    if (w.started && calls.includes(w.recipe.effect)) {
      const twist=await ritualMishap(w,"Failed invocation",{lead:run.last?.actor ?? w.reader,subject:w.subject,who:run.who,final:true});
      check(twist,"Set up the Ritual Twist deck.");
      if (!twist.blocked && twist.name==="It Sets") await scene.setFlag(ns,"ritualBlock",true);
      if (!twist.blocked && arrival(twist.name)) await summonVisitor(w,arrival(twist.name)==="uninvited");
    }
    await say(name+" · interrupted or failed. "+run.consequence);
    return;
  }
  const offered=reserveMaterials(splitList(w.recipe.offering),stock(run.who));
  for (const r of offered) if (r.uuid) await (await fromUuid(r.uuid)).delete();
  if (offered.length) await say("Offerings surrendered · "+w.recipe.offering);
  if (w.recipe.recharge) {
    await reader.setFlag(ns,"recovery",[...(flag(reader,"recovery")??[]),{effect:w.recipe.effect,left:w.recipe.recharge}]);
    const spell=reader.items.find(i=>i.type==="spell" && i.name===w.recipe.effect);
    if (spell) await spell.update({"system.drained":true,"system.drainedFor":null,"system.nightsLeft":w.recipe.recharge});
  }
  if (patient && REMEDIES.includes(name)) await takeUntilLongRest(patient,"remedy:"+name);
  if (protect(name)) {
    const live=flag(scene,"protections") ?? [];
    const whole=(w.spentItems ?? []).includes(WHOLE_WARD_SUPPLY);
    await scene.setFlag(ns,"protections",[...live.filter(p=>p.name!==name || p.for!==c.for),
      {maker:w.reader,name,for:c.for,...(whole ? {whole:true} : {})}]);
    await say(name+" prepared for "+c.for+(whole ? ", for the whole attempt." : "."));
  } else if (name==="Copy Recipe") await grantPage(patient,c);
  else if (name==="Mending" || name==="The Long Table") {
    const people=name==="Mending" ? [patient] : game.actors.filter(a=>a.type==="character" &&
      !run.who.includes(a.id) && !flag(a,"working") && c.guests?.includes(a.id));
    for (const a of people) {
      while (await removeWound(a,{how:name})) { /* every Wound */ }
      if (name==="The Long Table") await a.update({"system.rest.tokens":a.system.rest.max});
    }
  } else if (name==="Unknotting") await liftCondition(reader,{target:patient,key:c.subjectEffect});
  else if (c.subjectEffect==="taint") await resolveCleansing(patient);
  else if (name==="The Mended Seam") await resolveRepair(reader,{item:await fromUuid(c.subjectEffect)});
  else if (c.subjectEffect) await liftInjury(patient,await fromUuid(c.subjectEffect));
  else if (calls.includes(w.recipe.effect)) await summonVisitor(w);
  else if (name==="Closing the Uninvited Door") await depart(targetOf(c.target),{banish:true});
  else if (name==="Binding to a Vessel") {
    const v=await fromUuid(c.vessel),t=targetOf(c.target);
    check(t && flag(t,"manifest")?.planar && !flag(t,"bond") && !flag(v,"broken") && fitsVessel(t.actor.system,v?.system) && !flag(v,"occupant"),"Visitor or vessel no longer available.");
    await v.setFlag(ns,"occupant",{name:t.name,base:t.actorId,identity:t.uuid,
      state:{health:t.actor.system.health.value,conditions:t.actor.system.toObject().conditions}});
    await depart(t);
  } else if (name==="Release from Servitude" && c.vessel) {
    const v=await fromUuid(c.vessel), occupant=flag(v,"occupant");
    await manifest(occupant.name,c.point,{base:occupant.base,state:occupant.state,source:name,planar:true});
    await v.unsetFlag(ns,"occupant");
  } else await say(name+" · "+run.note+" · "+(game.items.get(run.session)?.system.notes ?? ""));
}

export async function craftVessel(holder,template,form) {
  check(game.users.activeGM?.isSelf && holder?.type==="character" && template.pack==="cardrpg.items"
    && template.system.vessel,"Choose a character and vessel grade.");
  const cost=template.system.value;
  const gold=holder.system.cash.gold;
  check(cost>0 && gold>=cost,"Insufficient gold for the vessel materials.");
  const data=template.toObject();
  delete data._id;
  data.system.vesselForm=form.trim();
  await holder.update({"system.cash.gold":gold-cost});
  try {
    const [item]=await holder.createEmbeddedDocuments("Item",[data]);
    return item;
  } catch (error) {
    await holder.update({"system.cash.gold":gold});
    throw error;
  }
}

export async function breakVessel(item,point) {
  check(game.users.activeGM?.isSelf && item?.system.vessel && !flag(item,"broken"),"Choose an intact vessel.");
  const captive=flag(item,"occupant");
  if (captive?.token) {
    const token=await fromUuid(captive.token);
    check(flag(token,"manifest")?.vessel===item.uuid,"Resolve the missing visitor first.");
    const caster=actor(flag(token,"bond")?.controller);
    if (caster) await endControl(caster);
    await token.update({"flags.cardrpg.manifest.vessel":null,"flags.cardrpg.manifest.combat":null});
  } else if (captive) {
    await manifest(captive.name,point,{base:captive.base,state:captive.state,source:item.name,planar:true});
  }
  await item.update({"flags.cardrpg.occupant":null,"flags.cardrpg.broken":true});
}

export async function workshop() {
  check(game.users.activeGM?.isSelf,"Use the active GM.");
  const scene=game.scenes.active;
  const people=game.actors.filter(a=>a.type==="character");
  const vessels=stock(people.map(a=>a.id)).filter(i=>i.system.vessel && !flag(i,"broken"));
  const visitors=scene.tokens.filter(t=>flag(t,"manifest")?.planar);
  const blanks=(await game.packs.get("cardrpg.items").getDocuments()).filter(i=>i.system.vessel);
  const data=await prompt("Vessels and visitors",
    field("action","Action",option("craft","Make a vessel and spend gold")
      +option("break","Break a vessel and free its captive")
      +option("circle","End containment")+option("depart","Visitor departs")
      +(flag(scene,"ritualBlock") ? option("clear","It Sets · task completed"):""))
    +field("person","Maker",people.map(a=>option(a.id,a.name+" · "+a.system.cash.gold+" gold")).join(""))
    +field("grade","Materials",blanks.map(i=>option(i.id,i.name+" · "+i.system.value+" gold")).join(""))
    +'<label>Form<input name="form" placeholder="Mirror, lamp or blank"></label>'
    +field("vessel","Vessel to break",option("","Choose…")+vessels.map(i=>option(i.uuid,i.parent.name+" · "+i.name+" · "+(flag(i,"occupant")?.name||"empty"))).join(""))
    +field("visitor","Visitor",option("","Choose…")+visitors.map(t=>option(t.id,t.name+" · "+t.id)).join("")),"Apply");
  if (!data) return;
  const action=data.get("action");
  if (action==="craft") return craftVessel(actor(data.get("person")),blanks.find(i=>i.id===data.get("grade")),data.get("form"));
  if (action==="clear") return scene.unsetFlag(ns,"ritualBlock");
  if (action==="break") {
    const item=vessels.find(i=>i.uuid===data.get("vessel"));
    check(item,"Select the vessel to break.");
    const captive=flag(item,"occupant");
    if (captive && !captive.token) {
      const point=await pickSquare("Where will the free visitor appear?");
      if (point) return breakVessel(item,point);
      return;
    }
    return breakVessel(item);
  }
  const token=visitors.find(t=>t.id===data.get("visitor"));
  check(token,"Select a visitor.");
  if (action==="circle") return token.update({"flags.cardrpg.manifest.circle":null});
  if (action==="depart") return depart(token);
}

export async function recoverWork(a) {
  if (flag(a,"recovery")?.length) await a.setFlag(ns,"recovery",flag(a,"recovery").map(c=>({...c,left:c.left-1})).filter(c=>c.left>0));
  for (const scene of game.scenes) {
    const ready=flag(scene,"protections") ?? [];
    if (ready.some(w=>w.maker===a.id)) await scene.setFlag(ns,"protections",ready.filter(w=>w.maker!==a.id));
  }
}
