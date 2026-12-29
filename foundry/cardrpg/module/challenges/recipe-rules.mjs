/** Material names separated by commas are separate units. A slash denotes substitutes. */
export const wards = ["The Ashen Skin","The Hushed Bell","The Silver Sieve","The Last Knot"];
export const calls = ["The Long Calling","Call a Visitor"];
export const treasure = ["The Long Calling","The Door Home","The Long Table"];
export const materials = {
  "Mending":["Basin","Bandage"],"Quiet Night":["Chime","Candle"],"Unknotting":["Shuttle","Thread"],
  "Regrowth":["Likeness/Lost part","Wax"],"Quieting":["Keepsake","Incense"],"Unbinding":["Mirror","Black thread","Silver coin"],
  "Cleansing":["Bowl","Water,Salt"],"The Ashen Skin":["","Iron Stake"],"The Hushed Bell":["","Ring of Salt"],
  "The Silver Sieve":["","Clay Sump/Doubled Components"],"The Last Knot":["","Knotted Thread"],
  "Circle of Containment":["Measuring cord","Chalk,Salt"],"The Long Calling":["Brass face,Engraving tool,Chair,Bell","Chalk,Salt"],
  "The Trial of the Empty Chair":["Chair,Register","Wax","Signed testimonies"],
  "The Seal of Mutual Terms":["Signets","Wax"],"Binding of the Name":["","Silver thread"],
  "Closing the Uninvited Door":["Bell","Salt"],"Call a Visitor":["Bell","Chalk,Salt"],
  "Binding to a Vessel":["","Silver thread"],"Release from Servitude":["","Salt"],
  /* [2026-12-29] The Flask of Ink is ink. */
  "Copy Recipe":["Writing tools","Folio,Ink/Flask of Ink"]
};
/* [RULED 2026-12-29] One bag that stands in for whatever a working lacks, spent as it begins. */
export const RITUAL_SUPPLIES = "Ritual Supplies";
/** The ward items, which nothing stands in for: each answers one twist. */
export const wardSupplies = wards.flatMap(w=>splitList(materials[w][1]).flatMap(l=>l.split("/").map(s=>s.trim())));
/** Whether a bag of Ritual Supplies can cover these missing lines: anything but a ward. */
export function suppliesCover(missing) {
  const wardNames = wardSupplies.map(s=>s.toLowerCase());
  return missing.every(r=>!String(r.line ?? r).toLowerCase().split("/").some(n=>wardNames.includes(n.trim())));
}
const sleeps = {"Regrowth":[1,1],"Quieting":[0,1],"Unbinding":[0,0,1],"The Long Calling":[1,1,1],
  "The Trial of the Empty Chair":[0,1],"Call a Visitor":[0,1]};
const strain = {"Regrowth":1,"Unbinding":1,"The Long Calling":1,"Binding of the Name":1,"One Command":0,
  "Closing the Uninvited Door":1,"Binding to a Vessel":1,"Release from Servitude":1};
export function recipeData(name,stages,spell) {
  const [implementsList="",ingredients="",offering=""] = materials[name] ?? [];
  const effect = name==="The Trial of the Empty Chair" ? "The Long Calling" : name;
  const book = name==="Copy Recipe" ? "" : wards.includes(name) ? "The Warder's Primer"
    : ["Mending","Quiet Night","Unknotting"].includes(name) ? "The Household Physic"
    : ["Regrowth","Quieting","Unbinding","Cleansing"].includes(name) ? "The Infirmary of Last Resort"
    : ["The Trial of the Empty Chair","The Seal of Mutual Terms"].includes(name) ? "Depositions of the Unseen Court"
    : name==="Closing the Uninvited Door" ? "The Warder's Primer · appendix"
    : spell && name!=="The Long Calling" ? spell.source : "The Book of the Shut Gate";
  return {effect,book,language:book==="The Book of the Shut Gate" ? "Demonic":"Imperial",
    implementsList,offering, recharge:effect==="The Long Calling"?3:spell?.nights ?? 0,
    stageCosts:stages.map((s,i)=>({
      sleep:sleeps[name]?.[i] ?? (spell ? 1:0), strain:strain[name]===i ? "lead":"none",
      ingredients:i===0 ? ingredients:name==="Regrowth" && i===1 ? "Linen":""
    }))};
}

export function dues(work,stage,participants,lead) {
  if (work.paid.includes(stage)) return [];
  const cost = work.recipe.stageCosts[stage];
  if (!Number.isSafeInteger(cost?.sleep) || cost.sleep<0 || !["none","lead","group"].includes(cost.strain))
    throw new Error("Check stage payments.");
  return participants.map(id=>({id,amount:cost.sleep+Number(cost.strain==="group" || cost.strain==="lead" && id===lead)}))
    .filter(x=>x.amount);
}
export function splitList(text) {
  return (text ?? "").split(",").map(s=>s.trim()).filter(Boolean);
}
export function reserveMaterials(lines,stock,exclude=[]) {
  const used = new Set(exclude);
  return lines.map(line=>{
    const names = line.toLowerCase().split("/").map(s=>s.trim());
    const item = stock.find(i=>!used.has(i.uuid) && names.includes(i.name.toLowerCase()));
    if (item) used.add(item.uuid);
    return {line,uuid:item?.uuid ?? null,name:item?.name ?? null};
  });
}
export function ritualBonus(actor,run) {
  if (!run?.ritual) return 0;
  /* [RULED 2026-12-27] The slate The Recipe Book grants, never the node: the sheet shows the cause. */
  return Number(actor.items.some(i=>i.type==="feature" && i.name==="Ritual Magic" && !i.system.drained));
}
export function arrival(twist) {
  return twist==="It Answers" ? "intended" : twist==="Not Alone" ? "uninvited":null;
}
/* [BUILT 2026-12-27] A ward laid with Doubled Components guards the whole attempt: it cancels
 * every card of its kinds and is not spent. Every other ward cancels the first and is gone. */
export const WHOLE_WARD_SUPPLY = "Doubled Components";
export function spendWard(list,twist) {
  const i = list.findIndex(w=>w.name===twist.ward);
  const whole = i>=0 && list[i].whole;
  return {blocked:i>=0,whole,remaining:whole ? list : list.filter((w,index)=>index!==i)};
}
