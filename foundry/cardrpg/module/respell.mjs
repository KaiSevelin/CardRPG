/**
 * **Names the system spelled one way and spells another now.**  [RULED 2027-01-01]
 *
 * Armour is spelled as the Handbook spells it, everywhere, and three names in the content carried
 * the other spelling: *Leather Armor*, the *Armored Slug* and its Spitter. A name is also a key --
 * a slate's picture is the slug of its name, setup finds a world's own copy by a tag that holds
 * the name, and a creature's decks are tagged by its kind -- so a world built before the change
 * holds documents that no longer answer to anything.
 *
 * Two readers, one list. The picture lookups read a stale name through `respelled`, so an old
 * world's Leather Armor still wears its picture the moment it loads. And *Rebuild world content*
 * rewrites the documents themselves (setup.mjs, `respellWorld`), so the world then reads the way
 * the book does and the next rebuild finds what it made.
 *
 * Plain substrings, longest first where one holds another: a kind is the slug of a name, and a
 * Spitter's name holds its base's.
 *
 * Pure: it imports nothing, so anything may ask it.
 */
export const RESPELLED = Object.freeze([
  ["Leather Armor", "Leather Armour"],
  ["leather-armor", "leather-armour"],
  ["Armored Slug", "Armoured Slug"],
  ["armored-slug", "armoured-slug"]
]);

/** A gear kind is a whole word, not a part of a name, so it is matched whole: *Armor* was one. */
export const RESPELLED_KINDS = Object.freeze({ Armor: "Armour" });

/** A string with every former spelling replaced; anything that is not a string comes back as it was. */
export function respelled(text) {
  if (typeof text !== "string") return text;
  return RESPELLED.reduce((out, [was, now]) => out.split(was).join(now), text);
}
