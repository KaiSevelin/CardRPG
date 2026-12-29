/**
 * **What a name means, on hover.**  [BUILT 2026-12-29]
 *
 * The level-up pane names things it never explains: *Opens: Soldier, Street Urchin*, *Leads to:
 * Shade, Warrior*, *Closes for good: The Core, The Fiord*, *Feature: Steady*. Each of those is a
 * node, a title or a slate the player has not met yet, and the only way to find out what one was
 * used to be to go and look for it. So every name the pane prints carries what it means as a
 * tooltip, built here from the same content the pane and the sheets read.
 *
 * The creation guide (creation.mjs) uses the same tips, so the two windows say one thing.
 */

import { GRAPH, SUCCESSORS, ALL_TACTICS, describeGrants } from "./graph.mjs";
import { contentEntry } from "./catalogue.mjs";
import { CARD_BLURBS, TITLE_BLURBS, LANGUAGES } from "./content.mjs";
import { ritualRecipes } from "./content/ritual-recipes.mjs";
import { cardLine } from "./decks/stacks.mjs";
import { esc } from "./chat-result.mjs";

const cap = word => word ? word[0].toUpperCase() + word.slice(1) : "";

/**
 * **[RULED 2026-12-29] The first step into a Way gives a title that is a name.** Warrior, Shade,
 * Scholar and Sworn carry no Signature and no Tactic: walking into a Way is not yet a
 * specialization. Every place a title is printed says so for these four, so a player does not read
 * the Way's style as something the first step gives.
 */
export const isWayRoot = node => !!node?.title
  && (node.after ?? []).some(id => GRAPH.get(id)?.exclusive === "background");

/** What a title leans on and pays in, in words rather than as `Position / halves`. */
export function leansLine(node) {
  if (!node?.axis) return "";
  return game.i18n.format(isWayRoot(node) ? "CARDRPG.Level.WayLeans" : "CARDRPG.Level.Leans",
    { axis: node.axis, resource: node.resource ?? "" });
}

/** Escaped, with the lore's `**bold**` kept. */
export function prose(text) {
  return esc(text ?? "").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

/** The first paragraph of a node's lore: a tooltip is a glance, not the panel. */
const firstParagraph = lore => String(lore ?? "").split("\n\n")[0];

/** The recipe book, read once: a recipe a node teaches is tipped with its notes. */
let recipes = null;
const recipeNamed = name => (recipes ??= ritualRecipes(goal => ({ goal }))).find(r => r.name === name);

/** A title's blurb, from the chapter that says who these people are. */
function titleBlurb(title) {
  return TITLE_BLURBS.find(entry => entry.titles?.includes(title))?.text ?? "";
}

/* -------------------------------------------- */
/*  The tips                                    */
/* -------------------------------------------- */

/** A node: its name, the title it confers, what it means and what it gives. */
export function nodeTip(id) {
  const node = GRAPH.get(id);
  if (!node) return "";
  const parts = [`<strong>${esc(node.name ?? id)}</strong>`];
  if (node.title) parts.push(`<p><em>${esc(game.i18n.localize("CARDRPG.Level.Title"))}: ${esc(node.title)}</em></p>`);
  const about = firstParagraph(node.lore) || titleBlurb(node.title);
  if (about) parts.push(`<p>${prose(about)}</p>`);
  const grants = describeGrants(node);
  if (grants.length) parts.push(`<ul>${grants.map(line => `<li>${esc(line)}</li>`).join("")}</ul>`);
  return parts.join("");
}

/** A title, by the node that confers it: who these people are, and what they spend. */
export function titleTip(title) {
  const node = [...GRAPH.values()].find(n => n.title === title);
  const parts = [`<strong>${esc(title)}</strong>`];
  if (isWayRoot(node)) parts.push(`<p>${esc(game.i18n.localize("CARDRPG.Level.TitleIsName"))}</p>`);
  if (node?.axis) parts.push(`<p><em>${esc(leansLine(node))}</em></p>`);
  const about = titleBlurb(title) || firstParagraph(node?.lore);
  if (about) parts.push(`<p>${prose(about)}</p>`);
  if (node?.tactic) {
    parts.push(`<p><em>${esc(game.i18n.localize("CARDRPG.Level.Tactic"))}:</em> ${esc(node.tactic)}`
      + `${ALL_TACTICS[node.tactic] ? ` — ${esc(ALL_TACTICS[node.tactic])}` : ""}</p>`);
  }
  if (node && node.name !== title) {
    parts.push(`<p class="cr-tip__from">${esc(game.i18n.format("CARDRPG.Tip.TakenAt", { node: node.name }))}</p>`);
  }
  return parts.join("");
}

/** One half of a skill card, in words. */
function skillHalf(side) {
  const what = side.wild ? game.i18n.localize("CARDRPG.Tip.Versatile") : cap(side.approach);
  return `${what} ${side.value ?? 0}${side.benefit ? `, ${side.benefit}` : ""}`;
}

/** A card, feature, item, skill card, formula, know-how, skill tag or language. */
export function refTip({ kind, name }) {
  const head = `<strong>${esc(name)}</strong>`;
  const say = (...lines) => head + lines.filter(Boolean).map(line => `<p>${line}</p>`).join("");
  if (kind === "knowHow") return say(esc(game.i18n.localize("CARDRPG.Tip.KnowHow")));
  if (kind === "skillTag") return say(esc(game.i18n.localize("CARDRPG.Tip.SkillTag")));
  if (kind === "language") {
    const of = LANGUAGES.find(l => l.name === name)?.of;
    return say(esc(game.i18n.localize("CARDRPG.Tip.Language")), of ? `<em>${esc(cap(of))}.</em>` : "");
  }
  if (kind === "recipe") {
    const recipe = recipeNamed(name);
    return recipe ? say(esc(game.i18n.localize("CARDRPG.Tip.Recipe")), esc(recipe.notes)) : head;
  }
  const def = contentEntry(kind, name)?.definition;
  if (!def) return head;
  switch (kind) {
    case "card": {
      const line = cardLine({ type: "action", system: def }).replace(/(^|\/ |, )([a-z])/g, (_, at, c) => at + c.toUpperCase());
      return say(`${esc(game.i18n.localize("CARDRPG.Level.Card"))}: ${esc(line)}`,
        def.reaction ? esc(game.i18n.format("CARDRPG.Tip.Reaction", { reaction: cap(def.reaction) })) : "",
        CARD_BLURBS[name] ? `<em>${esc(CARD_BLURBS[name])}</em>` : "");
    }
    case "skill":
      return say(`${esc(game.i18n.localize("CARDRPG.Level.Skill"))}: ${esc(skillHalf(def))}`,
        def.support ? esc(game.i18n.format("CARDRPG.Tip.Support", { half: skillHalf(def.support) })) : "");
    case "feature":
      return say(prose(def.text));
    case "spell": {
      const text = def.effect?.text ?? String(def.description ?? "").replace(/<[^>]+>/g, "");
      return say(`<em>${esc(def.source ?? "")}${def.strength ? ` · ${esc(game.i18n.format("CARDRPG.Tip.Strength", { n: def.strength }))}` : ""}</em>`,
        esc(text));
    }
    default: {
      /* Gear: what kind of thing, what it does in a fight, and what it is for at the table. */
      const facts = [def.kind];
      for (const [verb, line] of Object.entries(def.verbs ?? {})) {
        facts.push(`${cap(verb)} ${line.value ?? ""}${line.text ? ` (${line.text})` : ""}`.trim());
      }
      if (def.armor) facts.push(`${game.i18n.localize("CARDRPG.Armor")} ${def.armor}`);
      if (def.armorBlock) facts.push(game.i18n.format("CARDRPG.Tip.FirstBlock", { n: def.armorBlock }));
      if (def.bonus?.approach) {
        facts.push(`${cap(def.bonus.approach)} +${def.bonus.value ?? 0}`
          + `${def.bonus.situation ? `: ${def.bonus.situation}` : ""}`);
      }
      return say(esc(facts.filter(Boolean).join(" · ")), def.text ? prose(def.text) : "",
        def.blurb ? `<em>${esc(def.blurb)}</em>` : "");
    }
  }
}

/**
 * Every title reachable from a node, in breadth order, which is roughly the order they arrive in:
 * `titles` the first `limit`, `rest` the others.
 */
export function titlesDownstream(id, limit = 8) {
  const seen = new Set([id]);
  const queue = [id];
  const titles = [];
  while (queue.length) {
    for (const next of SUCCESSORS.get(queue.shift()) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
      const title = GRAPH.get(next)?.title;
      if (title) titles.push(title);
    }
  }
  return { titles: titles.slice(0, limit), rest: titles.slice(limit) };
}

/* -------------------------------------------- */
/*  Markup                                      */
/* -------------------------------------------- */

/** A name with its tip on hover. An empty tip prints the bare name. */
export function tipped(label, html) {
  if (!html) return esc(label);
  return `<span class="cr-tip-link" data-tooltip-html="${esc(html)}" data-tooltip-class="cr-tip">${esc(label)}</span>`;
}

export const tippedNode = id => tipped(GRAPH.get(id)?.name ?? id, nodeTip(id));
export const tippedTitle = title => tipped(title, titleTip(title));

/**
 * **[BUILT 2026-12-29] A choice that says what each answer does.** The level-up menus were a
 * dropdown of names: *One formula of your choice from Scholar* offered *Across the Room* and nothing
 * about it. Each entry is now a row with the same words its tooltip carries, the first one marked.
 * Radio buttons sharing `field`, so the prompt reads `form.elements[field].value` as it read a
 * select's. `note` is printed after the name, as `(2 → 3)` on an approach card being raised.
 */
export function choiceField(field, entries) {
  return `<div class="cr-choice-list">${entries.map(({ value, kind, name, note = "" }, index) =>
    `<label class="cr-choice"><input type="radio" name="${esc(field)}" value="${esc(value)}"${index ? "" : " checked"}>`
    + `<span class="cr-choice__body">${refTip({ kind, name }).replace(/^<strong>(.*?)<\/strong>/,
      (_, title) => `<strong>${title}</strong>${note ? ` <span class="cr-choice__note">${esc(note)}</span>` : ""}`)}`
    + `</span></label>`).join("")}</div>`;
}

/** The grant lines of a node, each named thing in them tipped. */
export function grantItems(node) {
  return describeGrants(node, { links: true }).map(line => {
    if (!line.refs?.length) return `<li>${esc(line.text)}</li>`;
    const names = line.refs.map(ref => tipped(ref.name, refTip(ref))).join(", ");
    return `<li>${esc(line.label)}${line.label === "Skill tag" ? " · " : ": "}${names}</li>`;
  });
}
