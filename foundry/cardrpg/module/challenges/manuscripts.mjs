import { option, field, prompt, esc } from "./forms.mjs";
import { requireRule as check } from "./rules.mjs";

const ns="cardrpg";

// A page records a particular edition. Its original UUID is provenance, never
// a live lookup that could replace the text after a GM edits a library entry.
export function snapshot(doc) {
  check(doc,"Choose a recipe from the library.");
  const system=doc.toObject().system;
  check(system.ritual && system.recipe?.effect && system.stages?.length,"Select a ritual recipe.");
  // Custom challenge notes are for the GM. Printed pack notes are public instructions.
  if (!doc.pack) system.notes="";
  return {name:system.objective,uuid:doc.uuid,book:system.recipe.book,
    language:system.recipe.language,hours:system.stages.length,system};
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
    flags:{cardrpg:{pages}}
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
