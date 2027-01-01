/**
 * **A title, said when it is taken and kept where it can be read.**  **[RULED 2027-01-01]**
 *
 * Taking a title posted nothing. The level-up pane moved on to the next choice, and the moment a
 * character became a Thief, walked into the Way of Shade or swore to Valtor passed without a word
 * at the table. Now the title is announced in chat with its own picture, its Signature, its Tactic
 * and its terms. The sheet lists every title held with the same parts, so no title is only a word
 * in the header.
 *
 * Nothing here is stored. Both read the node list, the way level and title already do (leveling 9).
 * Way of Oblivion has no titles, so it is never announced.
 */

import { GRAPH, ALL_TACTICS, describeGrants } from "./graph.mjs";
import { isWayRoot, prose } from "./link-tips.mjs";
import { TITLE_BLURBS } from "./content.mjs";
import { CARDRPG } from "./config.mjs";
import { esc } from "./chat-result.mjs";
import { artIn } from "./decks.mjs";
import { contentEntry } from "./catalogue.mjs";

const localize = key => globalThis.game?.i18n?.localize?.(key) ?? key;

/** The Way a node belongs to, in words: its id is namespaced by the Way (leveling 8). */
export function wayOf(node) {
  const key = CARDRPG.ways[String(node?.id ?? "").split(".")[0]];
  return key ? localize(key) : "";
}

/** One title, as the sheet and the chat card read it. */
export function titleRow(node) {
  return {
    id: node.id,
    title: node.title,
    way: wayOf(node),
    root: isWayRoot(node),
    /* A god is sworn to rather than earned: the faith group is the religion (leveling 3). */
    sworn: node.exclusive === "faith",
    signature: node.signature ?? "",
    tactic: node.tactic ?? "",
    tacticText: node.tactic ? ALL_TACTICS[node.tactic] ?? "" : "",
    obedience: node.obedience ?? "",
    gift: node.gift ?? "",
    blurb: TITLE_BLURBS.find(entry => entry.titles.includes(node.title))?.text ?? ""
  };
}

/** Every title a character holds, in the order taken, each once (`titlesOf`). */
export function heldTitles(owned) {
  const rows = [];
  for (const id of owned ?? []) {
    const node = GRAPH.get(id);
    if (node?.title && !rows.some(row => row.title === node.title)) rows.push(titleRow(node));
  }
  return rows;
}

/** How a title is taken, said as a sentence: a Way is walked, a god sworn to, a title taken. */
function takenLine(name, row) {
  const who = `<strong>${esc(name)}</strong>`;
  if (row.root) return `${who} walks the <strong>${esc(row.way)}</strong>.`;
  if (row.sworn) return `${who} swears to <strong>${esc(row.title)}</strong>.`;
  return `${who} takes the title <strong>${esc(row.title)}</strong>`
    + (row.way ? `, in the ${esc(row.way)}.` : ".");
}

/**
 * The chat card's HTML. `art` is a path ready for an `src`, and `gained` the rest of what the node
 * handed over, as lines. Every field is escaped here.
 */
export function titleCardHtml(name, row, { art = "", gained = [] } = {}) {
  const part = (label, text) => `<p><em>${esc(label)}:</em> ${text}</p>`;
  const lines = [];
  if (row.root) lines.push(`<p>${esc(localize("CARDRPG.Level.TitleIsName"))}</p>`);
  if (row.signature) lines.push(part(localize("CARDRPG.Level.Signature"), `<strong>${esc(row.signature)}</strong>`));
  if (row.tactic) {
    lines.push(part(localize("CARDRPG.Level.Tactic"), `<strong>${esc(row.tactic)}</strong>`
      + (row.tacticText ? ` \u2014 ${esc(row.tacticText)}` : "")));
  }
  if (row.obedience) lines.push(part(localize("CARDRPG.Level.Obedience"), esc(row.obedience)));
  if (row.gift) lines.push(part(localize("CARDRPG.Level.Gift"), esc(row.gift)));
  if (gained.length) lines.push(part("Also", gained.map(esc).join("; ")));
  return `<div class="cardrpg cr-result cr-result--great cr-title-card">`
    + `<div class="cr-result__head"><span class="cr-result__outcome">${esc(row.title)}</span>`
    + (row.way ? `<span class="cr-result__title">${esc(row.way)}</span>` : "") + `</div>`
    + (art ? `<img class="cr-title-card__art" src="${esc(art)}" alt="${esc(row.title)}">` : "")
    + `<div class="cr-result__who">${takenLine(name, row)}</div>`
    + `<div class="cr-result__work">${lines.join("")}</div>`
    + (row.blurb ? `<p class="cr-result__note">${prose(row.blurb)}</p>` : "")
    + `</div>`;
}

/**
 * What else the node handed over, with the Signature left out: the card says that one by name.
 * Lines come from `describeGrants`, so the chat says what the level-up pane said.
 */
function gainedLines(node) {
  return describeGrants(node).map(line => {
    if (typeof line === "string") return line;
    const rest = line.refs.filter(ref => ref.name !== node.signature).map(ref => ref.name);
    if (rest.length === line.refs.length) return line.text;
    return rest.length ? `${line.label}: ${rest.join(", ")}` : "";
  }).filter(Boolean);
}

/** Post the card. Spoken by the character, and flagged with the node so it can be found again. */
export async function announceTitle(actor, node) {
  const art = artFor(node);
  const src = art && art !== "none" ? (globalThis.foundry?.utils?.getRoute?.(art) ?? art) : "";
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: titleCardHtml(actor.name, titleRow(node), { art: src, gained: gainedLines(node) }),
    flags: { cardrpg: { title: node.id } }
  });
}

/**
 * The art a node shows: its Signature's, when it hands one over.
 *
 * A node has no picture of its own and should not: what it GIVES is the thing worth looking at, so
 * a title wears the card or slate it hands over and a minor node wears whatever it grants. Nothing
 * to show is the common case today and stays blank rather than falling back to a placeholder.
 */
/**
 * The picture a node wears: the art of the thing it hands over, or **"none"**.
 *
 * **Two bugs lived in six lines here, and they were the same bug.**
 *
 * It read `def.art` directly, and nothing in the content carries an `art` field -- the path is
 * **derived** from the entry, which is what `artIn` is for and what every other reader of art in
 * this system uses. So this was a second, shorter copy of a rule, and the short copy returned
 * nothing: **0 of 207 nodes resolved a picture**, and the feature the stylesheet describes --
 * *the Signature's art when the node has one, so a title wears the card it hands over* -- had
 * never once fired. Through `artIn` it resolves for 109 of the 122 nodes that grant something.
 *
 * And the empty string it returned is what **crashed the pane**. `background-image: data(art)`
 * with an empty value is not "no image", it is a value Cytoscape's style parser cannot read, and
 * it threw out of `recalculateRenderedStyle` -- so the graph rendered nothing at all. The comment
 * above that style rule has said `none` since it was written; the code said `""`. `none` is the
 * word that means no image, and it is the word this returns now.
 *
 * It never reproduced headlessly, which is worth writing down: the throw is on the **render** path,
 * so a Node test of the same elements and the same stylesheet passes every property on every one.
 */
/*
 * **Its own picture first, and the reward's only as a fallback.**  [2026-11-13]
 *
 * Origins, backgrounds and all fifty-six titles are commissioned pieces now, on three shelves of
 * their own, because the description panel shows a picture beside the prose and a borrowed card
 * face is a picture of the REWARD rather than of the person. The borrowed one stays for the
 * hundred-odd minor nodes that have no portrait and never will: a station on a branch is the card
 * it hands over, which is what the old brief meant and is still true of them.
 */
/*
 * **And the branch's picture after that, so no node is blank.**  [BUILT 2026-11-14]
 *
 * Ninety-eight nodes of two hundred and thirty-seven resolved a picture and **a hundred and
 * thirty-nine did not** -- every node whose reward is a training, a know-how, a language or an
 * expertise, which is most of the minor ones, plus every menu node, which hands over a CHOICE and
 * so has no one thing to be a picture of. *What You Favour* is the one that gets noticed, because
 * it sits two steps from the start of a Shade's life.
 *
 * The three fixes available were: commission a hundred and thirty-nine pieces, show a placeholder,
 * or say what is already true -- **a minor node is a station on a branch**, and the branch has a
 * portrait. Walking back up `after` to the nearest ancestor that has one costs nothing, draws
 * nothing new, and is the same sentence the panel's own comment has made since it was written:
 * *a station on a branch is the card it hands over*. Now it is the branch when there is no card.
 *
 * Nearest first, breadth-first, because a cross edge can reach back into another Way: *The Second
 * Door* is a Shade node that follows a Thief's trunk and a Guild's, and the one a player is
 * reading it on is the closer. A seen-set, because `after` is a list of ids and nothing here
 * promises the graph is acyclic -- it is, and a walk that trusts that is a walk that hangs the
 * client the day somebody authors a loop.
 */
export function artFor(node) {
  const own = node ? artIn(node) : "";
  if (own) return own;
  const grants = node?.grants ?? {};
  const kind = ["card", "spell", "feature", "item"].find(key => grants[key] != null);
  const [name] = [grants[kind]].flat();
  const def = name ? contentEntry(kind, name)?.definition : null;
  const art = def ? artIn(def) : "";
  if (art) return art;
  return inheritedArt(node) || "none";
}

/** The nearest ancestor's picture, which is the branch this node is a station on. */
function inheritedArt(node) {
  const seen = new Set(node?.id ? [node.id] : []);
  let edge = [...(node?.after ?? [])];
  while (edge.length) {
    const next = [];
    for (const id of edge) {
      if (seen.has(id)) continue;
      seen.add(id);
      const up = GRAPH.get(id);
      if (!up) continue;
      /* Its OWN picture only. Inheriting an ancestor's inherited picture would walk the whole
       * graph back to Birth and paint half the map with one image. */
      const art = artIn(up);
      if (art) return art;
      next.push(...(up.after ?? []));
    }
    edge = next;
  }
  return "";
}
