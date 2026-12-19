import { option, field, prompt, esc } from "./forms.mjs";
import { requireRule as check } from "./rules.mjs";

const ns="cardrpg";

// A page records a particular edition. Its original UUID is provenance, never
// a live lookup that could replace the text after a GM edits a library entry.
export function snapshot(doc) {
  check(doc,"Choose a recipe from the library.");
  const system=doc.toObject().system;
  check(system.ritual && system.recipe?.effect && system.stages?.length,"Select a ritual recipe.");
  return {name:system.objective,uuid:doc.uuid,book:system.recipe.book,printed:!!doc.pack,
    language:system.recipe.language,hours:system.stages.length,system};
}

// The player's book carries reading material. The GM keeps the original edition
// independently of the library, including the private fields used to resolve it.
export async function sealPage(page) {
  check(game.users.activeGM?.isSelf,"Only the active GM can create an edition.");
  const {objective,notes,recipe,stages}=page.system;
  const {book,effect,language,implementsList,offering,recharge,stageCosts}=recipe;
  const edition=await Item.create({type:"challenge",name:"Edition · "+objective,system:page.system,
    ownership:{default:0},flags:{cardrpg:{edition:JSON.stringify(page)}}},{renderSheet:false});
  return {name:objective,edition:edition.id,book,language,hours:stages.length,scribe:page.scribe??"",
    system:{objective,ritual:true,notes:page.printed?notes:"",
      recipe:{book,effect,language,implementsList,offering,recharge,stageCosts},
      stages:stages.map(({goal})=>({goal}))}};
}

export function privatePage(page) {
  if (!page.edition) return page;
  const original=game.items.get(page.edition)?.getFlag(ns,"edition");
  check(game.user.isGM && original,"The private grimoire edition is missing.");
  return JSON.parse(original);
}

export function transcribe(page,scribe,language) {
  const copy=foundry.utils.deepClone(page);
  copy.scribe=scribe;
  copy.language=language.trim() || copy.language;
  copy.system.recipe.language=copy.language;
  return copy;
}

export function carriedPages(people) {
  return people.flatMap(person=>[...person.items].flatMap(item=>
    (item.getFlag(ns,"pages") ?? []).filter(p=>p.system?.recipe?.effect).map(page=>({item,page}))));
}

export async function makeBook(holder,title,pages) {
  check(game.users.activeGM?.isSelf && holder?.type==="character","Choose a character as the recipient.");
  check(title.trim() && pages.length,"Name the grimoire and select at least one recipe.");
  const [book]=await holder.createEmbeddedDocuments("Item",[{
    name:title.trim(),type:"item",system:{slot:"pack",weight:1,kind:"Grimoire"},
    flags:{cardrpg:{pages:await Promise.all(pages.map(sealPage))}}
  }]);
  return book;
}

export async function awardGrimoire(challenges,selected=[]) {
  const people=game.actors.filter(a=>a.type==="character");
  const docs=challenges.filter(d=>d.system.ritual && d.system.recipe?.effect);
  const data=await prompt("Found grimoire",
    field("holder","Give to",people.map(a=>option(a.id,a.name,selected[0]===a.id)).join(""))
    + '<label>Book title<input name="title" required></label>'
    + '<p>Choose the original pages found as treasure. To reproduce a page in play, use Copy Recipe.</p>'
    + '<div style="max-height:42vh;overflow:auto">'
    + docs.map(d=>'<label><input type="checkbox" name="page" value="'+esc(d.uuid)+'"> '
      +esc([d.name,d.system.recipe.language,d.pack ? d.system.recipe.book : "World recipe"].join(" · "))+'</label>').join("")
    + '</div>',"Give grimoire");
  if (!data) return;
  const pages=docs.filter(d=>data.getAll("page").includes(d.uuid)).map(snapshot);
  const holder=people.find(a=>a.id===data.get("holder"));
  const book=await makeBook(holder,data.get("title"),pages);
  ui.notifications.info(holder.name+" received "+book.name+" · "+pages.length+" recipe(s).");
  return book;
}
