import { collectSkillBonuses, conditionSway } from "../resolve.mjs";
import { available, deckOf, isReserved } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { optionsFor, combine, totals, describe, selectHalf, modeName } from "./play.mjs";
import { requireRule } from "./rules.mjs";
import { field, option, esc, prompt } from "./forms.mjs";

export const hand = actor => optionsFor(available(deckOf(actor,"skillHand")).filter(c=>c.type==="skill" && !isReserved(c)));
const tools = ["Gaming Set","Smith’s Hammer","Smith's Hammer","Holy Symbol","Dreamwort Tin"];
const group = item => (item.system.group==="tool" || tools.includes(item.name)) ? "tool" : "worn";
const usable = i => i?.type==="item" && i.system.bonus?.approach && (group(i)==="tool" || usableEquipment(i));

export function contribute(actor, halves, items = {}, { save=false, bonus=()=>0 }={}) {
  requireRule(halves.length && halves.length<=actor.system.focus.value,"Insufficient Focus.");
  const parts = halves.map(h=>{
    const sway = conditionSway(actor,{approach:h.approach});
    const drawbacks = actor.items.filter(i=>i.system.approachDrawback===h.approach && usableEquipment(i));
    return {...h, owner:actor.uuid ?? actor.id, bonus:collectSkillBonuses(actor,h.approach).total
      + bonus(h.approach) + (save ? actor.system.saveBonus ?? 0 : 0),
      advantage:!!sway.advantage, disadvantage:!!sway.disadvantage || drawbacks.length>0,
      reasons:[...(sway.labels ?? []),...drawbacks.map(i=>i.name)]};
  });
  for (const key of ["tool","worn"]) {
    if (!items[key]) continue;
    const item = actor.items.get(items[key]);
    requireRule(usable(item) && group(item)===key,"Equipment unavailable.");
    const b = item.system.bonus;
    const match = parts.find(p=>p.approach===b.approach || b.approach==="any");
    if (match) match.bonus += key==="worn" ? Math.min(1,b.value) : b.value;
  }
  return parts;
}

export function readSelection(actor, request, context={}) {
  const options = hand(actor);
  requireRule(Array.isArray(request.picks) && request.picks.length<=2,"Choose up to two cards.");
  return contribute(actor, request.picks.map(p=>selectHalf(options,p)), request, context);
}

const modes = (suggest = false) => (suggest ? option("","Use suggestion") : "")
  + option(0,"Normal") + option(1,"Advantage") + option(-1,"Disadvantage");
export { modeName, modeLine } from "./play.mjs";

export async function choosePlay(actor, {title,info="",requiredTool,preselect,offers=[],assist=false,allies=[],ritual=0,
  save=false, mode=0, bonuses={}, tags=[], check=false, run, currentRun}) {
  const choices = hand(actor);
  if (!choices.length || actor.system.focus.value<1) return null;
  const gear = actor.items.filter(usable);
  const items = key=>option("","None")+gear.filter(i=>group(i)===key).map(i=>option(i.id,
    i.name+" · "+i.system.bonus.approach+" +"+i.system.bonus.value)).join("");
  const first = choices.findIndex(o=>o.card===preselect);
  const input = (save && !check ? '<label><input type="checkbox" name="accept"> Accept full effect without spending cards, Focus or tokens</label>' : "") + (save ? "" : '<label>What do you do?<input name="method" required></label>')
    + (assist ? field("lead","Help",allies.map(a=>option(a.id,a.name)).join("")) : "")
    + field("first","Your half",choices.map((o,i)=>option(i,describe(o),i===first)).join(""))
    + (assist ? "" : field("second","Other half (optional)",""))
    + field("tool","Tool",items("tool")) + field("worn","Worn gear",items("worn"))
    + (tags.length ? "<small>Discuss your tags with the GM · "+esc(tags.join(", "))+"</small>" : "")
    + (assist ? "" : field("circumstance","Circumstances",modes()) + field("override","GM ruling",modes(true)))
    + '<p data-preview aria-live="polite"></p>';
  let selected,revision=run?.revision;
  const hooks=[];
  const watch=(name,cb)=>hooks.push([name,Hooks.on(name,cb)]);
  const result = await prompt(title, "<p>"+esc(info)+"</p>"+input,assist ? "Offer card" : "Commit",(form,app)=>{
    const f=form.elements;
    if (requiredTool) { f.tool.value=requiredTool; f.tool.disabled=true; }
    if (f.circumstance) f.circumstance.value=String(mode);
    const update = event=>{
      const a=choices[Number(f.first.value)];
      const previous=f.second?.value;
      if (!assist && (!event || event.target===f.first)) {
        f.second.innerHTML=option("","Play one card")+
          (actor.system.focus.value>1 ? choices.map((b,i)=>b.side!==a.side && b.card!==a.card ?
            option(i,describe(b)) : "").join("") : "") +
          offers.filter(o=>o.half.side!==a.side).map(o=>option("help/"+o.actor,
            o.name+" · "+describe(o.half)+" · "+o.method)).join("");
        if (!event && previous && [...f.second.options].some(o=>o.value===previous)) f.second.value=previous;
      }
      const second=f.second?.value || "";
      const offer=offers.find(o=>second==="help/"+o.actor);
      const picks=second && !offer ? [a,choices[Number(second)]] : [a];
      const data={picks,tool:f.tool.value,worn:f.worn.value,helper:offer?.actor || ""};
      const parts=contribute(actor,picks,data,{save:save&&!check,bonus:a=>bonuses[a]??0});
      if (offer) parts.push(offer.half);
      const play=combine(parts,{ritual,mode:Number(f.circumstance?.value || 0)});
      selected={...data,revision,circumstance:Number(f.circumstance?.value || 0),
        mode:f.override?.value ? Number(f.override.value) : play.mode};
      const details=parts.map(p=>(p.owner===actor.uuid ? actor.name : offer?.name??actor.name)
        +" · "+p.approach+" "+p.value+(p.bonus?" + "+p.bonus:"")).join(" / ");
      form.querySelector("[data-preview]").textContent=details+(ritual?" · Ritual Magic +"+ritual:"")
        +" → "+totals(play.scores)+" · "+picks.length+" Focus"
        +(offer ? " · "+offer.name+" spends 1 Focus" : "")+(assist ? "" : " · Suggested "+modeName(play.mode));
    };
    form.addEventListener("change",update);
    update();
    if (!run) return;
    const dismiss=message=>{
      selected=null;
      ui.notifications.info(message);
      void app.close();
    };
    watch("updateActor",changed=>{
      if (changed.uuid===actor.uuid && changed.getFlag("cardrpg","pendingSave"))
        dismiss("Resolve your save first. You can choose your cards again afterwards.");
    });
    watch("deleteCard",card=>{
      if (card.parent?.id===deckOf(actor,"skillHand")?.id && choices.some(c=>c.card===card.id))
        dismiss("Your hand changed. Choose your cards again.");
    });
    watch("updateScene",scene=>{
      if (!scene.active) return;
      const current=currentRun();
      if (current?.id!==run.id || current.attemptId!==run.attemptId || current.pending || current.lost || current.won)
        return dismiss("The attempt has changed. Check the tray before playing.");
      if (current.revision===revision) return;
      const next=current.offers.filter(o=>o.lead===actor.id);
      if (offers.some(o=>!next.some(n=>n.actor===o.actor))) ui.notifications.info("An offer of help has been withdrawn.");
      const prior=offers.find(o=>f.second?.value==="help/"+o.actor);
      if (prior && !next.some(o=>o.actor===prior.actor && o.half.card===prior.half.card && o.half.side===prior.half.side))
        f.second.value="";
      offers=next;
      revision=current.revision;
      update();
    });
  }).finally(()=>{for(const [name,id] of hooks) Hooks.off(name,id);});
  if (result?.has("accept")) return {accept:true};
  return result && selected ? {...selected,method:result.get("method"),lead:result.get("lead")} : null;
}
