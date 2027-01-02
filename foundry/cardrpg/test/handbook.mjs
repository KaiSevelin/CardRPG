/**
 * Write the handbook's three reference chapters: items, features and spells.
 *
 * Run with: node test/handbook.mjs
 *
 * **Why this is generated and the rest of the handbook is not.** The prose in
 * `rules/players-handbook.md` is written for a reader and changes when the rules change, which is
 * rare and deliberate. These three chapters are three hundred rows of catalogue that change every
 * time somebody prices an item or writes a spell, and a catalogue copied by hand is a catalogue
 * that is wrong by the end of the week. This project has paid for that lesson twice: the art brief
 * and the prompt book both sat stale while every count in the suite agreed, because a count cannot
 * see a sentence.
 *
 * It writes between markers and leaves everything else in the file alone, so the handbook stays one
 * document a player can read front to back rather than three.
 */
import fs from "node:fs";
import path from "node:path";
import * as CONTENT from "../module/content.mjs";
const { ITEMS, FEATURES } = CONTENT;
import { contentDocument, contentEntryFor } from "../module/catalogue.mjs";
import { SPELLS, TEACHINGS, GRAPH, ALL_TACTICS } from "../module/graph.mjs";
import { CARDRPG } from "../module/config.mjs";

import { saveTargets, hasSave, raisesSave } from "../module/challenges/approaches.mjs";
const OUT = path.join(import.meta.dirname, "..", "..", "..", "rules", "players-handbook.md");

/*
 * **The label tables, read rather than retyped.** Several things an item carries are vocabulary
 * keys rather than prose -- `shotEffect: "ignoresCover"`, `boundary: "combat"` -- and the engine
 * already turns each into a word through `CARDRPG` and the lang file. Resolving them the same way
 * keeps one vocabulary: a shot effect added to config without a string shows up here as the bare
 * key rather than as silence, and the suite pins the grant words so a new grant cannot slip in.
 */
const LANG = JSON.parse(fs.readFileSync(
  path.join(import.meta.dirname, "..", "lang", "en.json"), "utf8"));
/* The lang file is FLAT -- "CARDRPG.Shot.IgnoresCover" is one key, not three levels of object. */
const say = key => (key ? LANG[key] ?? key : "");

/** What a grant is called on the sheet. The keys are `grants.mjs`'s CHARACTER_GRANTS. */
const GRANT_WORDS = {
  health: "CARDRPG.Health", stamina: "CARDRPG.Stamina",
  handSize: "CARDRPG.HandSize", carry: "CARDRPG.Carry",
  spellSlots: "CARDRPG.SpellSlots", armor: "CARDRPG.Armor"
};

/*
 * **The rules documents, named by the directory rather than by a list.**
 *
 * Content cites the design docs in its own prose, because a spell's description is written for
 * whoever maintains the rule: *"The condition shuffles the card in by itself (core-rules 6)"*. The
 * handbook must not print those, and six were reaching players, who have no such file and cannot
 * follow the reference. Derived from the filenames so that a new rules document cannot introduce a
 * leak the way the last one did, and so this list cannot go stale on its own.
 */
const DOCS = fs.readdirSync(path.join(import.meta.dirname, "..", "..", "..", "rules"))
  .filter(f => f.endsWith(".md") && f !== "players-handbook.md")
  .map(f => f.replace(/\.md$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const CITATION = new RegExp(`\\s*\\((?:${DOCS.join("|")})[^)]*\\)`, "g");

/** Content writes descriptions as HTML, and a handbook table wants a sentence. */
const plain = html => String(html ?? "")
  .replace(/<[^>]+>/g, " ")
  .replace(CITATION, "")
  /* An em dash becomes a comma, and takes the space in front of it with it: " &mdash; " left
   * " , " behind in twenty-three rows. The handbook does not print em dashes. */
  .replace(/\s*(?:&mdash;|—)\s*/g, ", ").replace(/&[a-z]+;/g, " ")
  .replace(/\s+/g, " ")
  /* Tags are stripped to a SPACE, so "how</strong>," arrives as "how ,". */
  .replace(/\s+([,.;:!?])/g, "$1").trim();

/** "1 card", "11 cards". Counted things are printed in a dozen places and one of them read "1 cards". */
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** A table cell may not contain the character that ends a table cell. */
const cell = s => plain(s).replace(/\|/g, "/");
const cap = word => word.charAt(0).toUpperCase() + word.slice(1);
/* [RULED 2026-12-29] Which weapons a bonus works with: the tag it needs, and the one it refuses. */
const tagWords = b => b.requiresTag && b.prohibitedTag ? ` with a ${b.requiresTag} weapon that is not a ${b.prohibitedTag}`
  : b.requiresTag ? ` with a ${b.requiresTag} weapon`
    : b.prohibitedTag ? ` with any weapon but a ${b.prohibitedTag}` : "";
/* [BUILT 2026-12-27] A feature's numbers, read off what it grants, so the reference says what a
 * tattoo does and cannot drift from it. */
const featureRules = s => [
  ...Object.entries(s.grants ?? {}).filter(([k, v]) => GRANT_WORDS[k] && typeof v === "number" && v)
    .map(([k, v]) => `${say(GRANT_WORDS[k])} ${v > 0 ? "+" : ""}${v}`),
  ...(s.effect?.bonus?.verb ? [`${cap(s.effect.bonus.verb)} ${s.effect.bonus.value > 0 ? "+" : ""}`
    + `${s.effect.bonus.value}${tagWords(s.effect.bonus)}`] : [])
].join(", ");
const triggerLabel = trigger => say(CARDRPG.reactionTriggers[trigger]);

function reachAndArea({ range, area, areaKind }) {
  return [range > 0 ? `range ${range}` : "", area > 0 ? `${areaKind ? cap(areaKind) : "area"} ${area}` : ""]
    .filter(Boolean);
}

/* -------------------------------------------- */
/*  Items                                       */
/* -------------------------------------------- */

/**
 * What an item DOES: every field the entry can carry an effect in.
 *
 * **[FOUND 2026-11-09] It read four fields of the eight, so sixty of a hundred and fifty items
 * printed an empty cell and four printed the word `undefined`.** *Sessyfyn's Tear* is the clearest
 * case: a three-thousand-gold relic whose `active` redraws any fate card on the field and whose
 * `text` is the obligation it costs, and the handbook said it did nothing at all. The reader's
 * conclusion from a blank cell is not *the generator missed a field*, it is *this item is a
 * trinket* -- so an omission here does not read as missing, it reads as an answer, which is the
 * same trap the stale art brief set.
 *
 * The eight places an effect can live, and the four that were read: `verbs` ✓, `armor` ✓,
 * `bonus` ✓, `shot` ✓, and `grants`, `active`, `text`, `curse`, `shotEffect` ✗.
 *
 * **A bonus names EITHER a verb or an approach**, never both: `{ verb: "cast", value: 1 }` on the
 * Focus Pendant and `{ approach: "shadow", value: 2 }` on the Lockpicks. Reading `bonus.approach`
 * unconditionally is what printed `undefined +1` on the Fine Longsword, the Focus Pendant, the
 * Warden's Seal and the Gauntlet of the Open Palm.
 *
 * `consumed` is deliberately NOT printed: the kind heading above the row already says Consumable,
 * Potion, Poison or Ammunition, and forty-six rows saying *one use* under a heading that says so
 * is noise rather than information.
 */
function does(item) {
  if (item.vessel) return "Binds one visitor up to " + ["","Lesser","Greater","Exalted"][item.vessel] + " grade in the required form.";
  /* The numbers first, comma-joined, because a player scanning a long table wants those. */
  const stats = [];
  /*
   * A verb line is a number AND a qualification, and only the number was read. Forty-eight lines
   * carry prose that is the whole difference between two rows reading alike: a Mace and a Spear
   * are both *Strike 3*, and one ignores a point of armour while the other throws three squares.
   * A null value with a text is an effect and not an absence -- the Smoke Bomb's entire effect is
   * `use: verb(null, { text: "You become Invisible (1)" })`.
   */
  for (const [verb, line] of Object.entries(item.verbs ?? {})) {
    const number = line?.value !== null && line?.value !== undefined;
    if (!number && !line?.text && !line?.range && !line?.area) continue;
    const head = number ? `${cap(verb)} ${line.value}` : cap(verb);
    const note = plain(line.text);
    const details = reachAndArea(line).filter(detail => !note.toLowerCase().includes(detail.toLowerCase()));
    /* **Every weapon prints its reach** (rules review B14): 1 unless it says more, and a melee
     * Strike with no reach printed was a reader left to guess what *within reach* meant. */
    if (verb === "strike" && !line.range && !/\breach\b/i.test(note)) details.unshift(`reach ${line.reach ?? 1}`);
    if (line.ignores && !new RegExp(`ignores? ${line.ignores} armou?r`, "i").test(note)) {
      details.push(`ignores ${line.ignores} armour`);
    }
    if (note) details.push(note);
    stats.push(details.length ? `${head} (${details.join(", ")})` : head);
  }
  if (item.armor) stats.push(`Armour ${item.armor}`);
  /* [RULED 2027-01-01] The second number body armour prints, which the page never showed. */
  if (item.armorBlock) stats.push(`Block ${item.armorBlock} against the first attack each round`);
  if (item.lightRadius) stats.push(`Light: bright to ${item.lightRadius / 2}, dim to ${item.lightRadius} squares`);
  const b = item.bonus;
  if (b && (b.value || b.range)) {
    const what = b.verb ? cap(b.verb) : (b.approach ?? "");
    const much = b.value ? `+${b.value}` : `+${b.range} range`;
    stats.push(`${`${what} ${much}`.trim()}${b.situation ? ` (${b.situation})` : ""}`);
  }
  /*
   * `shot.condition` is the mechanical key and `text` is the authored sentence, and on all seven
   * pieces that carry both the sentence says it better: `offBalance` against *The target is
   * Off-Balance (1). No save.* So the prose wins where there is prose, and the key is the fallback
   * for a piece written without any -- resolved to its label, because `offBalance` is not a word.
   */
  if (item.shot?.condition && !item.text) {
    stats.push(say(CARDRPG.conditions[item.shot.condition]?.label) || item.shot.condition);
  }
  /*
   * A grant is a number too, and the words come from the lang file the sheet labels itself from.
   *
   * **The sign is the value's, not a literal.** This printed `+${n}` and a grant that takes
   * something away would have read *Carry +-1* -- which nothing in the catalogue does today and
   * *Lost hand* does on the injury list, one reader away.
   */
  for (const [key, n] of Object.entries(item.grants ?? {})) {
    stats.push(`${say(GRANT_WORDS[key]) ?? cap(key)} ${n < 0 ? "" : "+"}${n}`);
  }

  /* Then the sentences, which are what the empty cells were hiding. */
  const prose = [];
  if (item.shotEffect) prose.push(say(CARDRPG.shotEffects[item.shotEffect]?.label));
  if (item.active?.text) {
    const every = item.active.boundary ? `once per ${say(CARDRPG.recharges[item.active.boundary])}`
      : item.active.recharge ? `every ${item.active.recharge} turns` : "";
    prose.push(plain(item.active.text) + (every ? ` (${every})` : ""));
  }
  /*
   * **The tenth place an entry can carry an effect, and the first that is not about its bearer.**
   * **[BUILT 2026-12-02]**
   *
   * `does()` read nine and the comment over this check says what a blank cell costs: it does not
   * read as missing, it reads as *this item is a trinket*. The *Company Standard* does nothing
   * whatever for the man holding it, so every other branch here printed nothing and the row came
   * out empty -- caught by the pin on the OUTPUT, which is the reason that pin is on the output.
   *
   * Said as a sentence rather than a stat, because the subject is other people and a stat list
   * reads as the holder's own numbers: *Defend +1* in that list would be a lie about who gets it.
   */
  const aura = item.aura;
  if (aura?.condition) {
    /*
     * **One clause per aura shape, because three of the four would otherwise be a lie.**
     * **[FIXED 2026-12-03]** This read *Allies within N* for anything that was not
     * `adjacentAllies`, which was true while every aura in the game faced its own side and
     * excluded its bearer. It is now false twice over: *Marshal's Field Colours* includes the man
     * holding it and the *Wolf Peak Censer* points the other way entirely -- and a catalogue that
     * told a player the censer rallied his friends would be the worst kind of wrong.
     */
    const far = aura.range ?? 1;
    const who = aura.targets === "adjacentAllies" ? "Adjacent allies"
      : aura.targets === "selfAndAllies" ? `You and allies within ${far}`
        : aura.targets === "enemiesInRange" ? `Enemies within ${far}`
          : `Allies within ${far}`;
    const what = say(CARDRPG.conditions[aura.condition]?.label) || aura.condition;
    const much = aura.bonus?.value
      ? `: ${cap(aura.bonus.verb)} ${aura.bonus.value < 0 ? "" : "+"}${aura.bonus.value}` : "";
    prose.push(`${who} are ${what}${much}`);
  }
  if (item.text) prose.push(plain(item.text));
  if (item.curse) prose.push(`Curse: ${plain(item.curse)}`);

  return [stats.join(", "), ...prose].filter(Boolean)
    .map(s => s.replace(/\.$/, "")).join(". ");
}

/**
 * **What a player's handbook does not print, and why each one.**
 *
 * The catalogue a player reads is the kit they can walk into a town and buy. Everything magical is
 * the GM's to hand over, and printing it with a price did two bad things at once: it spoiled the
 * only reward in the game meant to be a surprise, and it invited a player to shop from lists that
 * nobody is selling from.
 *
 * **Kept as a keyed table with a reason apiece**, which is the same shape as the art directions and
 * the card blurbs, and for the same reason: an editorial judgement is not derivable from the data,
 * so writing it down where it can be read and argued with beats a rule that only looks principled.
 * The suite imports both of these rather than copying them, and checks that every name is a real
 * item and every kind a real kind, so a list cannot rot from either end.
 */
export const GM_KINDS = {
  Wonder: "treasure: the GM decides one exists, and nothing in the list is on a shelf anywhere",
  Relic: "treasure, and usually the thing a whole campaign was driving at",
  Implement: "a caster's staff or wand arrives with the node that teaches the casting, not from a shop",
  Potion: "the brewer's magical stock. The plain Healing Potion is a Consumable and stays",
  Ammunition: "the content's own heading for this block is *magical ammunition*",
  Poison: "bought from somebody who does not advertise, and never off a list"
};

/** And the pieces of an otherwise ordinary kind that are magical anyway. */
export const GM_ITEMS = {
  /* Powers are the jeweller's craft, and five of the seven are magical jewellery. The two that
   * stay are a tin pilgrim's token and a holy symbol, which are devotional objects a priest needs
   * on the first day and which cost three and ten gold. */
  "Focus Pendant": "raises every Cast, which nothing else in a shop does",
  "Ring of the Open Hand": "answers a rule rather than a number: casting without a free hand",
  "Reliquary Band": "a spell slot, which is the one thing no amount of money should buy",
  "Warden's Seal": "a standing bonus to Defend, worn on a finger",
  "Ring of Open Hands": "cursed, and the curse is the point of finding it rather than buying it"
};

function itemChapter() {
  const kinds = [...new Set(ITEMS.map(i => i.kind))].filter(k => !(k in GM_KINDS));
  const out = [];
  for (const kind of kinds) {
    const rows = ITEMS.filter(i => i.kind === kind && !(i.name in GM_ITEMS));
    out.push(`### ${kind}${rows.length === 1 ? "" : "s"}`, "");
    /* **A Class column wherever a row can Strike** (rules review B11): Light, Medium or Heavy.
     * [2026-12-28] And wherever a row is body armour, which has the same three classes now. */
    const classed = i => i.verbs?.strike || (i.slot === "body" && i.armor > 0);
    const armed = rows.some(classed);
    const classOf = i => cap(CARDRPG.weaponClasses.find(k => (i.tags ?? []).includes(k)) ?? "");
    out.push(`| Item | Slot |${armed ? " Class |" : ""} Weight | Gold | What it does | What it is |`,
      `|---|---|${armed ? "---|" : ""}---|---|---|---|`);
    for (const i of rows) {
      out.push(`| **${i.name}** | ${i.slot ?? ""}${i.hands ? ` (${i.hands}h)` : ""} `
        + `${armed ? `| ${classed(i) ? classOf(i) : "–"} ` : ""}`
        + `| ${i.weight ?? 0} | ${i.value ?? 0} | ${cell(does(i))} | ${cell(i.blurb)} |`);
    }
    out.push("");
  }
  return out;
}

/* -------------------------------------------- */
/*  Features and spells                         */
/* -------------------------------------------- */

/*
 * **[BUILT 2026-12-27] The group is a column**, because the rule it carries is one a player needs
 * at the moment of choosing: features that share a group do not add together, and nothing on this
 * page said which ones do. A dash is a feature in no group, which stacks with everything.
 */
function featureChapter() {
  const out = ["Features that share a group do not add together, and nor does a feature with an "
    + "item of its group: on any one play only the best of them counts. A feature marked – is in "
    + "no group and stacks with everything.", "",
    "| Feature | Group | What it does |", "|---|---|---|"];
  for (const f of FEATURES) {
    const group = CARDRPG.bonusGroups[f.group] ? say(CARDRPG.bonusGroups[f.group].label) : "–";
    out.push(`| **${f.name}** | ${group} | ${cell(f.text || f.description)} |`);
  }
  out.push("");
  return out;
}

const ritualTime = spell => spell.effect?.timing === "ritual" ? plural(spell.nights, "night") : "";

function spellCosts(spell) {
  const { kind, cost = {}, wilds } = contentDocument(contentEntryFor(spell)).system;
  const amounts = [];
  const perAlly = cost.scale === "perAlly" ? ` ${say(CARDRPG.costScales.perAlly)}` : "";
  if (cost.health) amounts.push(`${cost.health} Health${perAlly}`);
  if (cost.taint) amounts.push(`${cost.taint} ${kind === "miracle" ? "Body" : "Mind"} Taint${perAlly}`);
  if (cost.strain) amounts.push(cost.scale === "wholeHand" ? "Discard your action hand" : `Burn ${cost.strain}${perAlly}`);
  if (cost.focus) amounts.push(cost.focus+" Focus per copy prepared");
  if (wilds) amounts.push(`${plural(wilds, "Wild card")} into your Fate deck`);
  return amounts;
}

function spellTiming(spell) {
  const timing = spell.effect?.timing;
  if (!timing || timing === "ritual") return "";
  const trigger = CARDRPG.reactions[spell.reaction]?.trigger;
  return trigger ? `Reaction (${triggerLabel(trigger)})` : say(CARDRPG.timings[timing]?.label);
}

/*
 * **Every teaching, not every spell.**  [FIXED 2026-11-21]
 *
 * This walked `SPELLS`, which is `TEACHINGS` filtered to `kind === "spell"` -- so the nine a school
 * teaches as **features** were in no chapter of the handbook at all. Seven of them are one school's
 * entire list: Tattoo Magic's, which a player could read about in chapter 20, pick at a level-up,
 * and then find nothing for. The two Asceticism features were missing the same way.
 *
 * They are features for a reason that is the opposite of an oversight -- *a thing usable without
 * being equipped or prepared is a feature*, and a tattoo is never prepared -- and the fix is to
 * stop sorting the chapter by the slate the engine uses and sort it by what a reader is looking
 * for, which is "what can this school teach me". The header says **Teaching** rather than Spell
 * wherever a list is not all spells, and a list that is all features says so in a line, because
 * for those the Strength column is not a preparing cost.
 */
function spellChapter() {
  const bySource = new Map();
  for (const t of TEACHINGS) {
    if (!bySource.has(t.source)) bySource.set(t.source, []);
    bySource.get(t.source).push(t);
  }
  const out = ["A row that ends *The table applies this.* is one Foundry does not run yet: the GM "
    + "resolves it from its text.", ""];
  for (const [source, teachings] of bySource) {
    const features = teachings.filter(t => t.kind === "feature");
    out.push(`### ${source}`, "");
    if (features.length === teachings.length) {
      out.push("Nothing in this school is a spell. All of these are **features**: usable without "
        + "being equipped or", "prepared, so they are never cast, never consumed and never need "
        + "renewing. **Strength** here is not a", "preparing cost: it is the ladder, and a spell "
        + "slot spent for good.", "");
    } else if (features.length) {
      out.push(`${plural(features.length, "teaching")} here ${features.length === 1 ? "is a" : "are"}`
        + ` **feature${features.length === 1 ? "" : "s"}** rather than a formula: always on, never`
        + " prepared and never cast.", "");
    }
    const heading = teachings.some(ritualTime) ? "Strength or ritual time" : "Strength";
    const showDetails = features.length !== teachings.length;
    out.push(`| ${features.length ? "Teaching" : "Spell"} | ${heading} |`
      + `${showDetails ? " Timing and costs |" : ""} What it does |`, showDetails ? "|---|---|---|---|" : "|---|---|---|");
    for (const s of teachings.sort((a, b) => (a.strength ?? 0) - (b.strength ?? 0))) {
      const time = ritualTime(s);
      const budget = time ? `${time} (ritual)` : s.strength ?? "";
      const details = s.kind === "feature" ? [] : [spellTiming(s), ...spellCosts(s)].filter(Boolean);
      const rules = s.kind === "feature" ? featureRules(s) : half([s.effect ?? {}], { spell: true });
      const instruction = cell(s.effect?.text ?? (s.kind === "feature" ? s.text : ""));
      const description = cell(s.description);
      const effect = [rules ? `**${cell(rules)}.**` : "",
        instruction && !description.toLowerCase().includes(instruction.toLowerCase())
          ? cap(instruction) + (/[.!?]$/.test(instruction) ? "" : ".") : "",
        description,
        /* [2026-12-31] A spell that still names a gap is one Foundry does not run: say so, or a
         * player reads the row as automated. */
        s.needs?.length ? "*The table applies this.*" : ""].filter(Boolean).join(" ");
      out.push(`| **${s.name}** | ${budget} |${showDetails ? ` ${cell(details.join(". ")) || "–"} |` : ""} ${effect} |`);
    }
    out.push("");
  }
  return out;
}

/* -------------------------------------------- */
/*  Action cards                                */
/* -------------------------------------------- */

/**
 * One half of a card, as a player reads it off the face: the verb, then whatever number or
 * condition the step carries. A half with nothing in it is a half the card does not have.
 */
/** An item tag as the book writes it: capitalised, with the article it reads with. */
const article = tag => {
  const named = tag[0].toUpperCase() + tag.slice(1);
  return `${/^[aeiou]/i.test(named) ? "an" : "a"} ${named} item`;
};

const ORDINALS = ["", "next", "second", "third", "fourth", "fifth", "sixth"];
/** When a step with a `delay` happens: `2` is the start of your second turn after this. */
function delayed(turns) {
  return turns === 1 ? "at the start of your next turn"
    : `at the start of your ${ORDINALS[turns] ?? `${turns}th`} turn after this`;
}

/**
 * **What a spell leaves on the map**, in the order the region carries it: what the squares are,
 * what they are made of, what they cost to stand in, and how long they stay -- the clock
 * `layStepGround` reads, where a step's `duration` is the number of rounds, a trap's is what it
 * releases, and no number is the rest of the fight.
 */
function groundLaid(s) {
  const g = s.ground;
  const names = (g.effects ?? []).map(key => {
    const label = say(CARDRPG.groundEffects[key]) || key;
    if (key === "trap") return "a trap";
    return key === "cover" || /ground/.test(label) ? label : `${label} ground`;
  });
  const where = { adjacent: "on the squares next to you", wholeMap: "over the whole map",
    square: "on one square", underfoot: "underfoot" }[g.shape] ?? "";
  const lasts = (g.effects ?? []).includes("trap") ? ""
    : g.untilNextTurn ? "until your next turn"
    : Number.isInteger(s.duration) ? (s.duration <= 1 ? "until the end of the round" : `for ${s.duration} rounds`)
    : "until the fight ends";
  return `leaving ${names.join(" and ")}${g.ofElement ? " made of your element" : ""}`
    + `${where ? ` ${where}` : ""}`
    + `${g.damage ? ` that deals ${g.damage} damage at the start of a turn in it` : ""}`
    + `${lasts ? ` (${lasts})` : ""}`;
}

function half(steps, { spell = false } = {}) {
  if (!steps?.length) return "";
  return steps.map(s => {
    if (s.targets === "oneAlly" && s.range === 1) {
      if (s.verb === "move") return `One adjacent ally may immediately Move ${s.param}`;
      if (s.verb === "passItem") return "Pass a belt consumable to one adjacent ally";
    }
    const verb = s.verb ? say((CARDRPG.verbs[s.verb] ?? CARDRPG.effects[s.verb])?.label) || cap(s.verb) : "";
    const bits = [verb];
    if (s.noDamage) bits.push("(no damage)");
    if (s.damageFromConditions) bits.push("(1 base damage per active condition)");
    if (s.followup) bits.push("(Followup)");
    if (s.shove) bits.push(`(on contact, ${s.shove > 0 ? "push" : "pull"} ${Math.abs(s.shove)})`);
    if (spell && s.verb === "cast" && s.mod != null && !s.noDamage) bits.push(`${s.mod} base damage`);
    else if (s.mod) bits.push(s.mod > 0 ? `+${s.mod}` : `${s.mod}`);
    if (s.param !== null && s.param !== undefined) bits.push(String(s.param));
    if (s.ignoresArmour) bits.push("(ignores armour)");
    else if (s.ignores) bits.push(`(ignores ${s.ignores} armour)`);
    if (s.ignoresBlock) bits.push("(ignores Block)");
    if (s.ignoresCover) bits.push("(ignores cover)");
    /* [2026-12-27] Said once: an ally's Shake printed its range three ways, and a Block given to
     * the line read *in an area of 1*. */
    const allyShake = s.verb === "shake" && s.condition && s.targets === "oneAlly" && s.range === 1;
    const everyEnemy = s.targets === "enemiesInRange" && s.range && !s.area;
    /* [2026-12-30] The ground a step lays is printed with it: *Wall of the Sphere* read *in an
     * area of 3* for a three-square line, and *The Sphere Entire* never said its 2 damage. */
    const ground = s.ground?.shape && !s.ground.onCancel ? s.ground : null;
    if (ground?.shape === "line") {
      bits.push(!s.area ? "in a line" : s.area >= 99 ? "in a line across the field" : `in a line of ${s.area}`);
    } else if (s.area && s.verb === "block" && !s.areaKind) {
      bits.push(s.area === 1 ? "to each adjacent ally" : `to each ally within ${s.area}`);
    } else if (s.area) bits.push(`in ${s.areaKind ? cap(s.areaKind) : "an area of"} ${s.area}`);
    if (everyEnemy) bits.push(`on every enemy within ${s.range}`);
    else if (s.range && !allyShake) bits.push(s.range >= 99 ? "at any range" : `at range ${s.range}`);
    if (s.targets && !allyShake && !everyEnemy) bits.push(`(${say(CARDRPG.targets[s.targets]).toLowerCase()})`);
    if (allyShake) {
      bits.push(`(${say(CARDRPG.conditions[s.condition].label)} on an adjacent ally)`);
    } else if (s.condition) {
      const condition = CARDRPG.conditions[s.condition];
      const intensity = condition?.valued ? ` ${s.intensity ?? 1}` : "";
      const name = say(condition?.label) || s.condition;
      if (s.verb === "shake") bits.push(`(reduce ${name} duration)`);
      else if (s.verb === "lift") bits.push(`(remove ${name})`);
      else bits.push(`${s.verb ? "→ " : "applies "}${name}${intensity}${s.duration ? ` (${s.duration})` : ""}`);
    }
    if (hasSave(s)) {
      const targets = Object.entries(saveTargets(s)).map(([a,d])=>cap(a)+" "+d).join(" or ");
      bits.push("(save with "+targets+")");
    }
    if (s.lesser) bits.push(`(on a Partial, ${say(CARDRPG.conditions[s.lesser]?.label) || s.lesser})`);
    if (ground && spell) bits.push(groundLaid(s));
    if (s.read) bits.push(`Read ${s.read}`);
    /*
      * **What the half cannot be played without.**  **[BUILT 2026-11-27]**
      *
      * Thirteen halves carry `requires` -- a tag the item in your hand has to have, or both hands
      * free -- and nothing in the handbook said so in any chapter. *Loose and Step* is an
      * Archer's Signature and reads *Strike, then Move 1*, which is true of a swordsman too; the
      * clause that makes it an archer's card was the one part not printed. The chapter that names
      * a Signature is the worst place of all to leave it out.
      */
    if (s.requires?.tag) bits.push(`(needs ${article(s.requires.tag)})`);
    if (s.requires?.offHand) bits.push("(off-hand: not with a Heavy weapon in hand)");
    if (s.requires?.bothHands) bits.push("(needs both hands)");
    if (s.requires?.mounted) bits.push("(needs the mount)");
    if (s.aimedIfStill) bits.push("(Aimed instead if you have not Moved this turn)");
    if (s.advantageAfterMove) bits.push(`(advantage once you have Moved ${s.advantageAfterMove} this turn)`);
    if (s.onlyIfStill) bits.push("(not once you have Moved this turn)");
    if (s.doubleOnOpening) bits.push("(double damage against a target with an opening or that has not acted yet)");
    if (s.steals) bits.push("(on a hit, take one item the target carries and is not wearing)");
    if (s.drawUp) bits.push("(then draw back up to your action hand size)");
    if (s.accuses) bits.push("(whoever put it there is Judged)");
    if (s.foretells) bits.push("(when the next fight starts, the enemy's intent cards are shown to you, in order)");
    if (s.lookOnly) bits.push("(seeing only)");
    /* [2026-12-29] The gate and the repeat are the step's own words, so a description need not
     * say them with a number: *Alone on the Road* printed "near" for a gate of 2. */
    if (s.whileState) bits.push(`(${say(CARDRPG.whileStates[s.whileState]).toLowerCase()})`);
    if (s.repeats) bits.push(`(${say(CARDRPG.repeats[s.repeats]).toLowerCase()})`);
    /* [2026-12-30] And when a delayed step comes due, so its prose need not say *some turns from
     * now*: the field counts the caster's own turns, as the engine's booking does. */
    if (s.delay) bits.push(`(${delayed(s.delay)})`);
    if (s.requiresTarget?.length) {
      const targets = s.requiresTarget.map(key => say(CARDRPG.conditions[key].label));
      bits.push(`(only against ${targets.join(" or ")} targets)`);
    }
    if (s.doubleWhen) {
      const condition = say(CARDRPG.conditions[s.doubleWhen].label);
      bits.push(`(double the ${s.shove ? "shove distance" : "condition intensity"} against ${condition} targets)`);
    }
    if (s.passThrough) {
      const condition = say(CARDRPG.conditions[s.passThrough].label);
      bits.push(`(may cross one ${condition} enemy’s square, ending in a free square)`);
    }
    const when = s.when;
    if (when?.needs) {
      const opening = say(CARDRPG.conditions[when.needs]?.label ?? when.needs);
      const payoff = [];
      if (when.advantage) payoff.push("gain advantage");
      if (when.mod) payoff.push(`${when.mod > 0 ? "+" : ""}${when.mod} damage`);
      if (when.ignoresArmour) payoff.push("ignore armour");
      if (when.ignoresBlock) payoff.push("ignore Block");
      /* The raised save is written the way the save itself is (rules review C2): one phrasing,
       * `(Might save 9 against Off-Balance targets)`, rather than a *resistance DC* nothing defined. */
      if (raisesSave(when)) {
        const alternatives=Object.entries(saveTargets(s,when)).map(([a,d])=>cap(a)+" "+d).join(" or ");
        bits.push("(save with "+alternatives+" against "+opening+" targets)");
      }
      if (when.allyMove) payoff.push(`on a hit, one ally adjacent to the target may immediately Move ${when.allyMove}`);
      if (when.remove) payoff.push(`end ${opening} on a hit`);
      if (when.text) payoff.push(when.text);
      if (payoff.length) bits.push(`(against ${opening} targets, ${payoff.join(", ")})`);
    }
    return cap(bits.filter(Boolean).join(" "));
  }).join(", then ");
}

function actionHalf(card, side) {
  const text = half(card[side]);
  const cost = card.costs?.[side];
  const price = [cost?.spent ? "Spent" : "", cost?.strain ? `Burn ${cost.strain}` : ""].filter(Boolean);
  return text && price.length ? `${text}. ${price.join(", ")}` : text;
}

/**
 * **Cards only.** The Way pools carry spells as well, and those have their own chapter; a Signature
 * may be a standing feature rather than a card, and those are not played from a hand at all. What
 * belongs here is what you can hold.
 */
const isCard = e => !!(e.primary?.length || e.secondary?.length || e.reaction);

/**
 * **What a Signature actually does, read off the content rather than typed again.**
 *
 * Chapter 20 printed the Signature's NAME and nothing else, and a reader who wanted to know what
 * *Shoulder to Shoulder* was had to find it two hundred lines away in chapter 21 -- or in 24, or
 * 25, or 22, because a Signature is not always a card. Of the 54 there are **24 cards, 23 spells,
 * 6 features and 1 item**, so there was no one chapter to send anybody to.
 *
 * **The card branch has to print `text` as well as the steps**, and that is not a nicety: the
 * Assassin's *One Opening*, the Cutpurse's *Up the Sleeve* and the Gambler's *Double or Nothing* are all
 * `Strike / Move 1` and nothing else. Their whole difference is the sentence. Rendering the steps
 * alone would have printed three different titles as the same card.
 */
function signatureDoes(name) {
  const e = SIGNATURES_BY_NAME.get(name);
  if (!e) return { kind: "", does: "" };
  if (isCard(e)) {
    const bits = [];
    if (e.primary?.length) bits.push(actionHalf(e, "primary"));
    if (e.secondary?.length) bits.push(actionHalf(e, "secondary"));
    if (e.reaction) {
      /*
       * **And what the reaction does, when it is the whole card.** Two Signatures print no halves
       * at all -- Ward Magic's *Unmake* and the Eternal Spirit's *Breath of the Spirit* -- so a
       * line that named the reaction and stopped said *Unmake: Unmake*, which is the reader's own
       * question handed back to them. `REACTION_TEXT` is the sentence chapter 6 prints.
       */
      const what = bits.length ? "" : REACTION_TEXT[e.reaction];
      bits.push(`\u26a1 ${say(CARDRPG.reactions[e.reaction]?.label)}`
        + (what ? ` -- ${cell(what)}` : ""));
    }
    const note = cell(e.text);
    return { kind: "card", does: [bits.join(" \u00b7 "), note].filter(Boolean).join(". ") };
  }
  if (e.verbs) {
    return { kind: "item", does: Object.entries(e.verbs)
      .map(([v, l]) => `${v} ${l.value}`).join(", ") };
  }
  if (!e.effect) return { kind: "feature", does: cell(e.text || e.description) };
  /*
   * **A spell's `description` is its flavour, and on its own it is not an answer.** Valtor's *The
   * Drum* describes itself as *it starts somewhere behind you and it is already in your arms*,
   * which is a good sentence and does not say **+3 on your next Strike**. So the mechanical part
   * comes first: the strength, the effect read the same way a card's steps are read, the effect's
   * own text where it has one, and the price. A spell Signature is the one kind whose cost is
   * printed on the spell rather than in the Spends column.
   */
  const bits = [];
  const time = ritualTime(e);
  if (time) bits.push(`ritual, ${time}`);
  else if (e.strength !== null && e.strength !== undefined) bits.push(`strength ${e.strength}`);
  const mech = half([e.effect], { spell: true });
  if (mech) bits.push(mech);
  if (e.effect.text) bits.push(cell(e.effect.text));
  bits.push(...spellCosts(e));
  return { kind: "spell",
    does: [bits.join(" \u00b7 "), cell(e.description)].filter(Boolean).join(". ") };
}

/**
 * Every array a Signature can be defined in. Four signature lists, plus the pools and the item
 * catalogue, because a title may be named for a pool card or for a piece of gear.
 */
const SIGNATURES_BY_NAME = (() => {
  const out = new Map();
  for (const key of ["SHADE_SIGNATURES", "STRENGTH_SIGNATURES", "MIND_SIGNATURES",
    "FAITH_SIGNATURES", "COMMON_POOL", "SHADE_POOL", "STRENGTH_POOL", "MIND_POOL", "FAITH_POOL",
    "MIND_CARDS", "FAITH_CARDS", "WAY_CARDS", "FORMULAS", "SHADOW_FORMULAS", "ITEMS", "FEATURES"]) {
    for (const e of CONTENT[key] ?? []) if (e?.name && !out.has(e.name)) out.set(e.name, e);
  }
  return out;
})();


function actionChapter() {
  const shelves = [
    ["The starter Warrior's deck", CONTENT.WARRIOR_DECK],
    ["The starter Shade's deck", CONTENT.SHADE_DECK],
    ["The starter Caster's deck", CONTENT.CASTER_DECK],
    ["The common pool, which any Way may draw from", CONTENT.COMMON_POOL],
    ["Way of Strength", [...CONTENT.STRENGTH_POOL, ...CONTENT.STRENGTH_SIGNATURES]],
    ["Way of Shade", [...CONTENT.SHADE_POOL, ...CONTENT.SHADE_SIGNATURES]],
    ["Way of Mind", [...CONTENT.MIND_CARDS, ...CONTENT.MIND_POOL, ...CONTENT.MIND_SIGNATURES]],
    ["Way of Faith",
      [...CONTENT.FAITH_CARDS, ...CONTENT.FAITH_POOL, ...CONTENT.FAITH_SIGNATURES]],
    ["Way cards", CONTENT.WAY_CARDS]
  ];
  const out = [];
  for (const [label, list] of shelves) {
    const cards = (list ?? []).filter(isCard);
    if (!cards.length) continue;
    out.push(`### ${label}`, "");
    out.push("| Card | What it is | Primary | Secondary | Reaction | Copies |",
      "|---|---|---|---|---|---|");
    for (const c of cards) {
      /* The blurb says what it is; a card's own `text` qualifies the rule, and a reader wants
       * both in the one place they are looking. */
      const note = cell(c.text || c.description);
      const what = [CONTENT.CARD_BLURBS[c.name] ?? "", note ? `*${note}*` : ""]
        .filter(Boolean).join(" ");
      let reaction = c.reaction ? say(CARDRPG.reactions[c.reaction]?.label) : "–";
      if (c.reactionWhen?.needs && c.reactionWhen.reduce) {
        const opening = say(CARDRPG.conditions[c.reactionWhen.needs].label);
        reaction += ` (reduce transferred damage by ${c.reactionWhen.reduce} against a ${opening} attacker)`;
      } else if (c.reaction === "overwatch" && c.reactionWhen?.needs) {
        const opening = say(CARDRPG.conditions[c.reactionWhen.needs].label);
        reaction += ` (only when an enemy carrying ${opening} enters the watched ground)`;
      }
      out.push(`| **${c.name}** | ${what} | ${cell(actionHalf(c, "primary")) || "–"} `
        + `| ${cell(actionHalf(c, "secondary")) || "–"} | ${reaction} `
        + `| ${c.copies ?? 1} |`);
    }
    out.push("");
  }
  return out;
}

/* -------------------------------------------- */

/* -------------------------------------------- */
/*  Reactions                                   */
/* -------------------------------------------- */

/**
 * **What each reaction actually does, which the handbook named and never explained.**
 *
 * Chapter 4 said *there are two triggers* and listed the reactions by name, so a player holding a
 * card that reads `sidestep` or `heckle` had the word and nothing else. There are **five**
 * triggers, not two: being hit, an enemy arriving, an **ally** being hit, a spell being cast, and
 * a check failing. The last three were missing entirely, and they are the three that belong to the
 * casting Ways, so the omission fell hardest on exactly the players least able to guess.
 *
 * **Everything mechanical is read, not written here.** The trigger, the kind, and what the
 * reaction requires all come from `CARDRPG.reactions`; the labels come from the lang file; the
 * count of cards carrying each one is counted off the content. Only the sentence is authored, and
 * it is checked against the config in both directions, so a reaction added without a line fails
 * and a line naming no reaction fails.
 *
 * **There is no Brace row.**  **[RULED 2026-12-11]** Brace was the fallback for a card whose own
 * reaction could not fire; there is no fallback now, and such a card is simply kept.
 */
export const REACTION_TEXT = {
  endure: "If you accept a failed save, a prepared ward can still prevent the condition. "
    + "A ward that names a condition protects against that condition alone.",
  parry: "Turn the blow with what you are already holding. Reduces the damage by your weapon's "
    + "own Defend value, so a sword parries better than a knife. Melee blows only: nobody parries an arrow.",
  block: "The shield comes up. Reduces the damage by the shield's Defend value. With no shield "
    + "equipped there is nothing to raise, and the card is kept, unless the card prints its own "
    + "Block number: that much is blocked, shield or not.",
  use: "Something off your belt, drunk or broken open as the blow lands. The best healing item "
    + "within reach answers, healing you by its Use value, and it is spent doing it.",
  sidestep: "Step out of reach as they arrive, by the number the card prints. The attack that was "
    + "walking toward you never arrives.",
  counter: "Strike the enemy that just arrived using your weapon's Strike value.",
  heckle: "A word, at the moment they close. The enemy that just arrived is Heckled until the end "
    + "of your next turn: every Fate it draws until then has disadvantage, the attack it came to make included.",
  bodyguard: "The blow meant for your friend arrives at you instead, when it would drop them. It "
    + "is settled before any other answer, because stepping in front of somebody has to happen first.",
  unmake: "You have felt this spell before, and that is why you can stop it.",
  mend: "The prepared spell's help reaches an ally as a blow is about to drop them rather than on "
    + "your turn, which is most of what makes it worth a prepared slot.",
  bargain: "A prepared pact turns an ordinary failed check into a Partial. A kept Fate Miss still fails.",
  deflect: "You move the attacker's arm, and one of their own takes the blow instead. Only a "
    + "blow that would Wound you or drop you to 0 Health, and only onto somebody standing next to "
    + "them.",
  overwatch: "A held shot, loosed at the first enemy to walk into the ground you are watching: "
    + "your weapon's own range, through a sixty degree arc on the way you are facing, and no "
    + "further than you can see. The weapon decides what arrives, so a thrown knife and a musket "
    + "are the same card and nothing like each other."
};

/** Every reaction, grouped by what sets it off. */
function reactionRows() {
  const carriers = new Map();
  for (const list of Object.values(CONTENT)) {
    if (!Array.isArray(list)) continue;
    for (const e of list) {
      if (!e?.reaction || !isCard(e)) continue;
      carriers.set(e.reaction, (carriers.get(e.reaction) ?? 0) + (e.copies ?? 1));
    }
  }
  /*
   * Grouped by trigger rather than left in config order, because the first question a player has
   * is *what just happened*, and config lists them by the order they were built.
   */
  const ORDER = ["hit", "arrival", "allyHit", "cast", "check"];
  const rows = [];
  for (const [key, rule] of Object.entries(CARDRPG.reactions)) rows.push([key, rule]);
  rows.sort((a, b) => ORDER.indexOf(a[1]?.trigger ?? "hit") - ORDER.indexOf(b[1]?.trigger ?? "hit"));
  return rows.map(([key, rule]) => ({
    key,
    label: say(rule.label),
    when: rule?.when ? say(rule.when) : triggerLabel(rule?.trigger ?? "hit"),
    text: REACTION_TEXT[key] ?? "",
    on: rule?.spell ? "a prepared spell" : [plural(carriers.get(key) ?? 0, "card"),
      /* A Tactic that hands over the reaction without a card printing it: the Archer's Overwatch. */
      ...CONTENT.NODES.filter(n => n.title && [n.tacticGrants?.reaction ?? []].flat().includes(key))
        .map(n => `the ${n.title}'s Tactic`)].join(", and ")
  }));
}

function reactionChapter() {
  const out = ["| Reaction | Fires when | What it does | Printed on |", "|---|---|---|---|"];
  for (const r of reactionRows()) {
    /* The trigger reads as a clause in the lang file (*you are hit*), so it needs no rewriting. */
    out.push(`| **${r.label}** | ${cell(r.when)} | ${cell(r.text)} | ${r.on} |`);
  }
  out.push("");
  return out;
}

/* -------------------------------------------- */
/*  Obediences and gifts                        */
/* -------------------------------------------- */

/**
 * **What each god asks of a priest, and what the four lone gods give back.**
 *
 * An Obedience is the price of a miracle, and it is the one price in the game that is not paid at a
 * moment: a formula is paid for once when it is learned, and a miracle is paid for by *how you have
 * to live*. That is what makes twelve gods twelve different kinds of caster rather than twelve
 * lists of effects, so it is the single most important thing a player choosing Way of Faith has to
 * read, and the handbook explained the mechanism without ever printing one of them.
 *
 * **Grouped by creed, because the creed is the decision and not the god.** Swearing closes every
 * rival creed and not every rival god: the Five share one, the Grey's three share one, and the four
 * lone gods each stand alone. So a devotee may take all five of the Five and pay five obediences,
 * and the names here are derived from the graph rather than listed, so a god moved between creeds
 * moves in this table too.
 */
const CREED_NAMES = { five: "The Five", grey: "The three of the Grey" };

function swornNodes(family) {
  return [...GRAPH.values()].filter(n => n.obedience && n.exclusive === family);
}

function creedChapter() {
  const gods = swornNodes("faith");
  const byCreed = new Map();
  for (const n of gods) {
    const key = n.creed ?? n.id;
    if (!byCreed.has(key)) byCreed.set(key, []);
    byCreed.get(key).push(n);
  }
  /* Pantheons first, largest first, then the gods who stand alone in one table of their own. */
  const groups = [...byCreed].filter(([, ns]) => ns.length > 1)
    .sort((a, b) => b[1].length - a[1].length);
  const alone = [...byCreed].filter(([, ns]) => ns.length === 1).flatMap(([, ns]) => ns);

  const out = [];
  const table = (rows, gift) => {
    out.push(gift ? "| God | Obedience | What the god gives back |" : "| God | Obedience |",
      gift ? "|---|---|---|" : "|---|---|");
    for (const n of rows) {
      out.push(`| **${n.title ?? n.name}** | ${cell(n.obedience)}`
        + (gift ? ` | ${cell(n.gift)} |` : " |"));
    }
    out.push("");
  };

  for (const [creed, rows] of groups) {
    const name = CREED_NAMES[creed] ?? creed;
    out.push(`#### ${name}`, "",
      "Swear to one of these and the rest of this pantheon stays open to you. Take two and you "
      + "pay two obediences, take all of them and you pay all of them.", "");
    table(rows, false);
  }
  out.push("#### The gods who stand alone", "",
    "One each, and swearing to any of them closes every other god for good. Each also gives "
    + "something back, which is the other half of the bargain.", "");
  table(alone, true);

  const orders = swornNodes("order");
  out.push("#### The orders", "",
    "An order is sworn separately and carries a rule of its own, so a priest in an order pays that "
    + "**and** their god's Obedience. You may belong to one order, and an order closes no religion.", "");
  out.push("| Order | Rule |", "|---|---|");
  for (const n of orders) out.push(`| **${n.title ?? n.name}** | ${cell(n.obedience)} |`);
  out.push("");
  return out;
}

/* -------------------------------------------- */
/*  Twists                                      */
/* -------------------------------------------- */

/**
 * The two twist decks.
 *
 * **A twist was the one thing in the game a player meets and could not read about.** The handbook
 * printed the word nowhere, while the *Surveyor's Chain* in its own items chapter promised that
 * *in a challenge, your first Progress each scene is free* — so the handbook referred to a
 * challenge and to Progress without ever saying what either was.
 *
 * **Copies are printed because the counts are the tone.** *Strain*, *Noise*, *Time*, *Gear*,
 * *Arrival* and *Opening* are common and mostly push the story sideways; *Hurt* and *Secret* are
 * rare and land hard when they come. A player who can see that the deck is mostly complications
 * and rarely damage reads the risk of a Partial correctly, which is the point of showing it.
 *
 * **What is left out is the GM's half**: the two columns of worked examples, when to draw two and
 * pick, and when to put a card back. Those are improvisation aids for whoever runs the scene, and
 * the twist arrives as their decision.
 */
function twistChapter() {
  const out = [];
  for (const [heading, deck, note] of [
    ["The twist deck", CONTENT.TWISTS,
      "Thirty cards. The GM may draw one to decide the consequence of a paid Partial."],
    ["The ritual twist deck", CONTENT.RITUAL_TWISTS,
      "Twenty-four cards for ritual mishaps. A matching ward can block a Twist."]
  ]) {
    const total = deck.reduce((n, t) => n + (t.copies ?? 1), 0);
    out.push(`### ${heading}`, "", note, "",
      "| Twist | Copies | What it costs |", "|---|---|---|");
    for (const t of deck) {
      const cost = t.pressure
        ? `The clock. ${t.pressure === 1 ? "One fewer failure is" : t.pressure + " fewer failures are"} allowed in this challenge.`
        : t.cost;
      out.push(`| **${t.name}** | ${t.copies ?? 1} | ${cell(cost)} |`);
    }
    out.push("", `That is **${total}** cards.`, "");
  }
  return out;
}

/* -------------------------------------------- */

/**
 * **A player's numbers, which were scattered across eight chapters and never collected.**
 *
 * **[BUILT 2026-11-11]** Every value here already exists in `CARDRPG.defaults` or in the fate
 * deck, and several of them -- starting Health above all -- were nowhere in the handbook at all.
 * A player could read the book front to back and never learn what they begin with.
 *
 * Generated rather than written for the ordinary reason: a table of eleven numbers retyped by
 * hand is the catalogue problem in miniature, and this one would be worse than the catalogue,
 * because it sits beside eight chapters that state the same numbers in prose. Here it is one
 * reading of config; the suite separately pins that the prose agrees with config too, so the
 * duplication this section creates cannot drift in either direction.
 *
 * **The last column names its chapter instead of numbering it.** Chapter numbers move -- they
 * moved the day this was written -- and a cross-reference that rots silently is worse than none.
 * The suite checks every name here is a heading that actually exists.
 */
export const STAT_ROWS = () => {
  const d = CARDRPG.defaults;
  const fate = CARDRPG.fateDeck.reduce((n, c) => n + (c.count ?? 1), 0);
  return [
    ["Health", `${d.startingHealth}`, "Levelling, and some features", "Running out"],
    /*
     * **[2026-11-12] Stamina was missing from the table of a player's numbers**, on the day it
     * became the number that decides how long a fight lasts for them. The ruling added the stat,
     * the HUD, the rules and the pins, and the one generated table a new player reads first still
     * listed ten stats and not this one.
     */
    ["Stamina", `${d.stamina}`, "Levelling, and what you carry", "A round"],
    ["Focus", String(d.focus), "Spend one per approach card committed. Rest restores Focus. Levelling can increase it.", "Checks and challenges"],
    ["Hand size", `${d.handSize} cards`,
      `Levelling and some features, to a cap of ${d.handSizeMax}`, "A round"],
    /* A floor and no ceiling (2026-12-11): a bigger deck is a measured drawback, so nothing
     * needs to stop one growing, and Way of Oblivion is what takes cards out. */
    /* [2026-12-28] What a starter deck holds, not the floor: the floor is what Forgetting keeps. */
    ["Action deck", `${CONTENT.WARRIOR_DECK.reduce((n, c) => n + (c.copies ?? 1), 0)} cards`,
      /* [2026-12-31] The starter decks are named where each Way is, not in Make a character. */
      `Cards from levelling. Forgetting leaves at least ${d.actionDeckMin}`, "The four Ways and the Way of Oblivion"],
    /* [2026-12-13] A base on the sheet now, so levelling can raise it, to a cap of its own. */
    ["Approach deck", `${CONTENT.WARRIOR_SKILLS.length + 3} cards`, `Levelling adds cards. Forgetting leaves at least ${d.actionDeckMin}.`, "Checks and challenges"],
    ["Approach hand", `${d.skillHandSize} cards`,
      `Levelling, to a cap of ${d.skillHandSizeMax}. Refill for free after each attempt`,
      "Checks, outside a fight"],
    ["Fate deck", `${fate} cards`, "Abilities can add Wilds or change how a face reads", "The fate deck"],
    ["Block", "None", "A Defend or a Block half, yours or an ally's, for as long as the card says",
      "Armour, Block and getting past them"],
    ["Armour", "What you wear", "Armour, and Corrode takes it off",
      "Armour, Block and getting past them"],
    ["Carrying limit", `${d.carryLimit} kg`, "Some features", "Carrying and equipping"],
    ["Spell slots", "None", "A Way of Mind or Way of Faith node", "Casting and preparation"],
    ["Tokens", `${d.restTokens}`, "Levelling", "Rests"],
    ["Gold", "What your origin and occupation give", "Spending it", "Items"]
  ];
};

function statsChapter() {
  const out = ["| | Starts at | What moves it | Where the rule is |", "|---|---|---|---|"];
  for (const [name, start, moves, where] of STAT_ROWS()) {
    const chapter = ({"Running out":"Harm and recovery","A round":"Your turn in combat","What you have":"Make a character",
      "Checks, outside a fight":"Checks and challenges","The fate deck":"Checks and challenges",
      "Armour, Block and getting past them":"When someone else acts","Carrying and equipping":"Make a character",
      "Casting and preparation":"Magic and rituals","Rests":"Harm and recovery","Items":"Make a character"})[where] ?? where;
    out.push(`| **${name}** | ${start} | ${moves} | *${chapter}* |`);
  }
  out.push("");
  return out;
}

/**
 * **Every skill card in the game**, which the handbook listed none of.
 *
 * It prints the action cards, the items, the features and the spells, and a player's other deck
 * was nowhere in it -- so the one question a check always raises, *what else could I be holding*,
 * had no answer in the book it should be answered in.
 *
 * Split the way the deck is built: the thirteen everybody starts with, then what each Way deals in
 * on top. The value and the edge are both printed because they are the choice -- a 1 with a
 * clause and a 3 without it are the two ends of the same ladder, and a table that showed only the
 * number would hide the whole decision.
 */
function skillChapter() {
  const rows = list => {
    const out=["| Card | Primary | Secondary |","|---|---|---|"];
    const half=h=>(h.wild?"Versatile":say(CARDRPG.approaches[h.approach]?.label)||h.approach)
      +" "+h.value+(h.benefit?" · "+h.benefit[0].toUpperCase()+h.benefit.slice(1):"");
    for (const c of list) out.push("| **"+c.name+"** | "+half(c)+" | "+half(c.support)+" |");
    out.push("");
    return out;
  };
  const out = ["### The deck everybody starts with", ""];
  out.push("Thirteen cards, plus a second copy of two of them from your occupation and one of its own from your first Way. Play one half or pair a primary and a secondary from different cards.", "");
  out.push(...rows(CONTENT.WARRIOR_SKILLS));
  for (const [title, list] of [
    ["Way of Shade", CONTENT.SHADE_SKILLS],
    ["Way of Strength", CONTENT.STRENGTH_SKILLS],
    ["Way of Mind", CONTENT.MIND_SKILLS],
    ["Way of Faith", CONTENT.FAITH_SKILLS]
  ]) {
    out.push(`### ${title} deals in`, "");
    out.push(...rows(list));
  }
  return out;
}

/* -------------------------------------------- */
/*  Origins and occupations                     */
/* -------------------------------------------- */

/**
 * **Where you are from, and what you did before.**  [BUILT 2026-11-15]
 *
 * The handbook had twenty-four chapters and not one of them said what a character starts as.
 * Fifteen origins and twelve occupations were in the graph, the level-up pane showed them,
 * `backgrounds.md` argued every pairing from the world file -- and a player reading the book front
 * to back learned that a background gives them gold and nothing else. The first two decisions
 * anybody makes at a table were the two the book did not cover.
 *
 * Generated for the usual reason, and `backgrounds.md` had already called it: *"Which occupations
 * follow which origin is the level-up pane's to show -- it is derived from the graph, and a second
 * copy of it here is a second thing that can be wrong."* That ruling is against a **hand-written**
 * copy, which is what it would have been in a design document. A derived one cannot disagree with
 * the graph, and the suite fails if this file stops matching it, so the objection does not apply --
 * and a player choosing an origin has to be able to see what it opens.
 *
 * **Printed in one direction only.** An origin opens occupations; an occupation follows origins.
 * Those are one fact read from two ends, and printing both would put the same relation in the book
 * twice. Creation runs the origin first, so the origin's table carries it.
 */
const freeNodes = prefix => [...GRAPH.values()]
  .filter(n => n.free && n.id.startsWith(prefix + "."));

/** A grant is a string when there is one of it and an array when there are several. */
const listOf = v => (Array.isArray(v) ? v : [v]).filter(Boolean);

function originChapter() {
  const occupations = freeNodes("background");
  const out = ["| Origin | Background knowledge | It also gives | Gold "
    + "| Occupations it opens |", "|---|---|---|---|---|"];
  const opened = [];
  for (const n of freeNodes("origin")) {
    const opens = occupations.filter(o => o.after.includes(n.id)).map(o => o.name);
    opened.push(opens.length);
    /*
     * A language is the only thing three of them give that the other twelve do not, so it is named
     * inside the cell rather than given a column: an empty cell in twelve rows out of fifteen
     * reads as an omission, which is the trap the items chapter fell into once already.
     *
     * **[2026-12-05] And a feature, which three others give and for the same reason.** *The Iron*,
     * *The Amber* and *Solemn* each put a body on the sheet (nodes.mjs says which and why), so the
     * cell carries it the way it carries a tongue -- named, not columned.
     */
    const also = [...listOf(n.grants.item),
      n.grants.feature ? `the ${n.grants.feature} feature` : "",
      n.grants.language ? `the ${n.grants.language} language` : ""].filter(Boolean);
    out.push(`| **${n.name}** | ${cell(n.grants.knowHow)} | ${cell(also.join(", "))} `
      + `| ${n.grants.gold ?? 0} | ${cell(opens.join(", "))} |`);
  }
  out.push("");
  /*
   * Stated rather than left to be counted, and derived so that it cannot be stated wrongly: the
   * narrowing is the whole reason the place is chosen first, and it is only visible in aggregate.
   */
  out.push(`Every origin keeps at least ${Math.min(...opened)} of the ${occupations.length} `
    + `occupations open, and none keeps more than ${Math.max(...opened)}. `
    + "So the place never decides your character for you, and it never fails to narrow it either.",
  "");
  return out;
}

function occupationChapter() {
  const out = ["| Occupation | Approach cards | Feature | Skill tag "
    + "| Background knowledge | Gear | Gold |", "|---|---|---|---|---|---|---|"];
  for (const n of freeNodes("background")) {
    out.push(`| **${n.name}** | ${cell(listOf(n.grants.skill).join(", "))} `
      + `| ${cell(n.grants.feature)} | ${cell(n.grants.skillTag)} `
      + `| ${cell(n.grants.knowHow)} | ${cell(listOf(n.grants.item).join(", "))} `
      + `| ${n.grants.gold ?? 0} |`);
  }
  out.push("");
  /* Stated from the numbers, so the range cannot drift from them (B17). */
  const origins = freeNodes("origin");
  const sums = origins.flatMap(o => freeNodes("background").filter(b => b.after.includes(o.id))
    .map(b => (o.grants.gold ?? 0) + (b.grants.gold ?? 0)));
  out.push(`**Starting gold** is your origin's gold plus your occupation's, from `
    + `${Math.min(...sums)} to ${Math.max(...sums)}. The places and trades with money in them give `
    + "more, and the ones whose kit is already worth a lot give less. Nobody starts able to buy a "
    + "Healing Potion.", "");
  return out;
}

/* -------------------------------------------- */
/*  Specializations                             */
/* -------------------------------------------- */

/**
 * **Every title in the game, and the Tactic it carries.**  [BUILT 2026-11-15]
 *
 * **The handbook described the mechanism and printed none of the content.** *Levelling up* said a
 * specialization node gives you a title and a Tactic and that you only ever have your deepest
 * title's; *The four Ways* then listed each Way's specialists in a sentence. Checked against the
 * graph, those sentences were a draft nobody had reread:
 *
 * - **Way of Strength named fifteen things and twelve of them were nodes of no kind** -- the
 *   sword, the two-hander, the polearm, the dagger, the empty hand, formation fighting, crossbows,
 *   artillery, protection, blunt weapons, cavalry and sappers. The twelve titles that do exist are
 *   Infantry, Executioner, Gladiator, Guardian, Ironclad, Artillerist, Tactician, Knight,
 *   Berserker, Musketeer, Street Fighter and Bodyguard, and the handbook named three of them.
 * - **Way of Mind claimed eleven schools** where the graph has twelve, and the list it gave left
 *   out **Tattoo Magic** -- so the one school whose entire price is a secret was itself a secret.
 * - **It also promised brewers, smiths, jewellers and orators**, none of which is a node of any
 *   kind. A player who read that and went looking for the trades on the level-up pane found
 *   nothing there to find.
 * - Shade's list named a **pistolier**, which does not exist, and otherwise mixed titles in with
 *   minor nodes as though a reader could tell which was which.
 *
 * A sentence cannot be counted, which is how all of that survived a suite with thousands of checks
 * in it. Fifty-two rows read off the graph can be.
 *
 * **The Tactic is the column that earns the chapter.** A title's axis and resource tell a player
 * which lever a build pulls; the Tactic is the standing rule nobody else is allowed, it is always
 * on, and it was written down in four content files that no reader of the handbook has. It is
 * printed in full rather than named, because its name is what the graph already said and a name
 * told nobody anything.
 */

/**
 * The seven axes, in a player's words rather than a designer's.
 *
 * `leveling.md` 5a carries the same list as *levers* -- "Spent, Strain, Ready costs, what a turn
 * sets up" -- which is the right description for whoever is writing a node and the wrong one for
 * whoever is reading this table. The names are derived from the graph and the suite fails if an
 * axis turns up without a description here, so a new axis cannot arrive as a blank cell.
 */
export const AXIS_LEVERS = {
  "Control": "What you put on other people: conditions, and keeping them there.",
  "Deck shape": "The deck itself, how large it is allowed to be, and what you prune out of it.",
  "Position": "Where everybody is standing: Move, range, cover, and what one step is worth.",
  "Preparation": "Anything decided before it mattered: a spell slot, a set trap, a loaded gun.",
  "Reactions": "What you do on somebody else's turn, paid for out of your own hand.",
  "Support": "What you spend your turn on when the payoff lands on somebody else's.",
  "Tempo": "What a turn sets up and what you burn setting it up: Spent, Burn, getting Ready."
};

/**
 * The Ways in the order *The four Ways* introduces them, which is not the order they sit in the
 * graph. A reader arriving from that chapter should meet them again in the same sequence, and the
 * suite checks that every Way root in the graph is named here.
 */
export const WAY_ORDER = ["strength", "shade", "mind", "faith"];

function titleChapter() {
  const all = [...GRAPH.values()].filter(n => n.title);
  const out = [];

  out.push("### The axes", "",
    "Every title leans on exactly one of these. An axis is not a new rule: it is which lever the "
    + "build pulls on the rules you already have.", "",
    "| Axis | What it means |", "|---|---|");
  for (const axis of [...new Set(all.map(n => n.axis))].sort()) {
    out.push(`| **${axis}** | ${cell(AXIS_LEVERS[axis] ?? "")} |`);
  }
  out.push("");

  /*
   * The Way roots: a title with no Signature and no Tactic, because walking into a Way is not yet
   * a specialization. Printed anyway, so that the four names a character carries first are in the
   * book at all -- none of them was.
   */
  out.push("### What the first step calls you", "",
    "Walking into a Way is not yet a specialization, so these four carry no Signature and no "
    + "Tactic. They are what you are called until you take one.", "",
    "| Way | Title | Leans on | Spends |", "|---|---|---|---|");
  for (const id of WAY_ORDER) {
    const n = GRAPH.get(id);
    out.push(`| ${cell(n.name)} | **${n.title}** | ${n.axis} | ${cell(n.resource)} |`);
  }
  out.push("");

  /*
   * **The paragraphs come before the table, and they are content rather than prose.**
   *
   * **[MOVED 2026-11-21]** They were written by hand into one copy of the handbook and lived
   * only there, inside the region this generator owns -- which means every run of
   * `npm run handbook` was one keystroke away from deleting the only place in the book that says
   * who any of these people are. They are `TITLE_BLURBS` now, checked in both directions.
   *
   * Printed in the graph's order and not the table's own, which is the same order: a reader meets
   * each title as prose and then finds it in the row beneath. An entry covering several titles
   * prints once, at the first of them, so the Five arrive together the way the paragraph about
   * them assumes.
   */
  for (const id of WAY_ORDER) {
    const ts = all.filter(n => n.id.startsWith(id + "."));
    out.push(`### ${GRAPH.get(id).name}: ${plural(ts.length, "title")}`, "");
    const said = new Set();
    for (const n of ts) {
      const blurb = CONTENT.TITLE_BLURBS.find(b => b.titles.includes(n.title));
      if (!blurb || said.has(blurb)) continue;
      said.add(blurb);
      out.push(plain(blurb.text), "");
    }
    out.push("| Title | Leans on | Spends | Signature | Tactic |", "|---|---|---|---|---|");
    for (const n of ts) {
      /* [RULED 2026-12-31] A title with no Tactic says so, and names the skill tag it has instead.
       * [RULED 2027-01-01] And the feature each holds in its place, with what it does. */
      const instead = [n.grants?.feature ?? []].flat().filter(f => f !== n.signature)
        .map(f => `**${f}.** ${cell(CONTENT.FEATURES.find(x => x.name === f)?.text ?? "")}`);
      const tactic = n.tactic
        ? `**${n.tactic}.** ${cell(ALL_TACTICS[n.tactic] ?? "")}`
        : ["No Tactic", ...(n.grants?.skillTag ? [`the skill tag ${cell(n.grants.skillTag)}`] : []), ...instead].join("; ");
      out.push(`| **${n.title}** | ${n.axis} | ${cell(n.resource)} `
        + `| ${cell(n.signature ?? "none")} | ${tactic} |`);
    }
    out.push("");
    /*
     * **And then what each of them is, in two clauses.** The first is derived -- what the
     * Signature does, off the content -- and the second is authored, in `TITLE_PLAY`, because
     * *what is this build for* is a judgement and nothing can compute it. The table above is the
     * map; this is the only place in the book that answers why anybody would take one.
     */
    out.push(`#### What each Signature does, and what the build is for`, "");
    for (const n of ts) {
      const { kind, does } = signatureDoes(n.signature);
      const play = CONTENT.TITLE_PLAY.find(p => p.title === n.title);
      /*
       * **`--` and not an em dash.** The suite holds the handbook to four typographic rules
       * and the first is **no em dashes**, on the grounds that they read as machine-written.
       * Fifty-six of them arrived here in one commit, which is exactly the case that pin
       * exists for: prose written by hand is reviewed and three hundred generated rows are not.
       */
      const lead = `**${n.title}** -- ***${n.signature}***${kind ? ` (${kind})` : ""}`;
      out.push(`${lead}: ${does || "—"}`, "", plain(play?.text ?? ""), "");
    }
  }
  return out;
}

export const CHAPTERS = {
  stats: statsChapter,
  actions: actionChapter,
  items: itemChapter,
  features: featureChapter,
  spells: spellChapter,
  reactions: reactionChapter,
  skills: skillChapter,
  creeds: creedChapter,
  twists: twistChapter,
  origins: originChapter,
  occupations: occupationChapter,
  titles: titleChapter
};

/**
 * **What applies each condition, read off the content.**  **[BUILT 2026-12-27]**
 *
 * conditions.md 9 was written by hand and claimed to be every source while missing most of them,
 * and two of its rows said *nothing else* about conditions something else applied. So the table
 * is derived now: every step, trigger, intent and face that lands a condition, by name, with
 * where it comes from. A step that Shakes a condition off is not a source of it. A few conditions
 * come from a rule rather than a piece of content, and those carry a sentence of their own.
 */
const SOURCE_TABLES = {
  WARRIOR_DECK: "starter", SHADE_DECK: "starter", CASTER_DECK: "starter", COMMON_POOL: "common pool",
  STRENGTH_POOL: "Strength", SHADE_POOL: "Shade", MIND_CARDS: "Mind", FAITH_CARDS: "Faith",
  WAY_CARDS: "Way card", ITEM_CARDS: "item card", STRENGTH_SIGNATURES: null, SHADE_SIGNATURES: null,
  MIND_SIGNATURES: null, FAITH_SIGNATURES: null, MIND_POOL: null, FAITH_POOL: null, FORMULAS: null,
  SHADOW_FORMULAS: null, FEATURES: "feature", ITEMS: "item", NPC_GEAR: "creature gear",
  INTENTS: "creature intent", MONSTERS: "creature", ROSTER: "creature", NATURAL_WEAPONS: "creature",
  CRIT_EFFECTS: "critical deck", HARM_FACES: "harm deck", TRAP_FACES: "trap deck", TWISTS: "twist",
  RITUAL_TWISTS: "ritual twist", WILD_MAGIC: "Wild Magic", INJURIES: "injury",
  TRANSFORMATIONS: "transformation", MINOR_GODS: "minor god"
};
const RULE_SOURCES = {
  unconscious: "0 Health", burdened: "carried weight", overloaded: "carried weight",
  signsOfCorruption: "three Taint cards across your decks",
  heckled: "every **Heckle** reaction, on an enemy that arrives next to you",
  toxicity: "drinking Draughts of Borrowed Dawn", controlling: "battle control or a vessel release"
};
export function conditionSources() {
  const found = new Map();
  const add = (key, name, where) => {
    if (!CARDRPG.conditions[key]) return;
    if (!found.has(key)) found.set(key, new Map());
    found.get(key).set(name, where);
  };
  const walk = (o, name, where, depth = 0) => {
    if (!o || typeof o !== "object" || depth > 8) return;
    if (Array.isArray(o)) return o.forEach(x => walk(x, name, where, depth + 1));
    const removes = o.verb === "shake" || o.verb === "lift" || o.remove === true;
    /* `opening` is a worn item's active that sets one (the Accuser's Ring), and an `immune` list
     * is what makes its bearer Immune. */
    for (const k of ["condition", "lesser", "catches", "opening"]) {
      if (!removes && typeof o[k] === "string" && o[k]) add(o[k], name, where);
    }
    if (Array.isArray(o.immune) && o.immune.length) add("immune", name, where);
    /* [BUILT 2026-12-31] A miracle held up by the secondary puts Upkeep on its caster. */
    if (o.heldUp === true) add("upkeep", name, where);
    for (const [k, v] of Object.entries(o)) if (!["needs", "requiresTarget", "immune"].includes(k)) walk(v, name, where, depth + 1);
  };
  for (const [table, label] of Object.entries(SOURCE_TABLES)) {
    for (const entry of CONTENT[table] ?? []) {
      if (!entry?.name) continue;
      const where = label ?? GRAPH.get(entry.node)?.title ?? entry.source ?? "Way";
      walk(entry, entry.name, where);
    }
  }
  const rows = ["| Condition | Applied by |", "|---|---|"];
  for (const key of Object.keys(CARDRPG.conditions)) {
    const named = [...(found.get(key) ?? new Map())]
      .sort(([a], [b]) => a.localeCompare(b, "en")).map(([n, w]) => `*${n}* (${w})`);
    const rule = RULE_SOURCES[key];
    if (!named.length && !rule) continue;
    const label = say(CARDRPG.conditions[key].label);
    rows.push(`| **${label}** | ${[...(rule ? [rule] : []), ...named].join(" · ")} |`);
  }
  return rows;
}
export function spliceConditionSources(doc) {
  const open = "<!-- generated: condition-sources -->", close = "<!-- /generated: condition-sources -->";
  const at = doc.indexOf(open), end = doc.indexOf(close);
  if (at < 0 || end < 0) return doc;
  return doc.slice(0, at) + open + "\n\n" + conditionSources().join("\n") + "\n\n" + doc.slice(end);
}

/*
 * **way-cards 2.5's Tactic tables, generated from the content they describe.**  **[RULED 2026-12-27]**
 * Typed by hand they drifted: two Tactics renamed in the content kept their old names in the
 * table, and six texts said what the game no longer does. One table per Way, and the Faith
 * orders apart from the gods, in the order the content lists them.
 */
const TACTIC_GROUPS = {
  "tactics-strength": n => n.id.startsWith("strength."),
  "tactics-shade": n => n.id.startsWith("shade."),
  "tactics-mind": n => n.id.startsWith("mind."),
  "tactics-faith": n => n.id.startsWith("faith.") && n.exclusive !== "order",
  "tactics-orders": n => n.exclusive === "order"
};
export function tacticTable(key) {
  const rows = CONTENT.NODES.filter(n => n.title && n.tactic && TACTIC_GROUPS[key](n))
    .map(n => `| **${n.title}** | **${n.tactic}** | ${ALL_TACTICS[n.tactic] ?? ""} |`);
  return ["| Node | Tactic | |", "|---|---|---|", ...rows];
}
export function spliceTacticTables(doc) {
  for (const key of Object.keys(TACTIC_GROUPS)) {
    const open = `<!-- generated: ${key} -->`, close = `<!-- /generated: ${key} -->`;
    const at = doc.indexOf(open), end = doc.indexOf(close);
    if (at < 0 || end < 0) continue;
    doc = doc.slice(0, at) + open + "\n\n" + tacticTable(key).join("\n") + "\n\n" + doc.slice(end);
  }
  return doc;
}

// The narrative handbook is edited by hand. Only the type-specific catalogues
// are derived from game content. Never route a GM catalogue into player navigation.
export function references() {
  const files = {};
  const labels={stats:"Starting numbers",titles:"Specializations",skills:"Approach cards",creeds:"Creeds and orders"};
  for (const [name,build] of Object.entries(CHAPTERS)) {
    const title=labels[name] ?? cap(name);
    const file=(name==="twists" ? "gm/" : "reference/")+name+".md";
    files[file]="# "+title+"\n\n<!-- generated: "+name+" -->\n\n"
      +build().join("\n").trimEnd()+"\n\n<!-- /generated: "+name+" -->\n";
  }
  const doc=fs.readFileSync(path.join(path.dirname(OUT),"conditions.md"),"utf8");
  const conditions=doc.split("\n").filter(line=>line.startsWith("| **") && line.includes("| "+String.fromCharCode(96)))
    .map(line=>line.split("|").map(s=>s.trim())).filter(row=>row[2]?.startsWith(String.fromCharCode(96))
      && Object.hasOwn(CARDRPG.conditions,row[2].slice(1,-1))).sort((a,b)=>a[1].localeCompare(b[1],"en"));
  /* Between markers like every other chapter, so the page can put each condition's picture on
   * its row [2026-12-30]: a page with no marker is a page the builder cannot tell the rows of. */
  files["reference/conditions.md"]="# Conditions\n\n<!-- generated: conditions -->\n\n| Condition | Effect |\n|---|---|\n"
    +conditions.map(row=>"| "+row[1]+" | "+row[4].replaceAll("&mdash;","—").split(" See [rituals]")[0].replace(/ \(§[\d.]+\)/g,"")+" |").join("\n")
    +"\n\n<!-- /generated: conditions -->\n";
  return files;
}

if (process.argv[1] && process.argv[1].endsWith("handbook.mjs")) {
  for (const [file,body] of Object.entries(references())) {
    const dest=path.join(path.dirname(OUT),file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    if (!fs.existsSync(dest) || fs.readFileSync(dest,"utf8")!==body) fs.writeFileSync(dest,body,"utf8");
  }
  /* conditions.md 9, spliced in place: the rest of that file is written by hand. */
  const conditionsFile = path.join(path.dirname(OUT), "conditions.md");
  const conditionsDoc = fs.readFileSync(conditionsFile, "utf8");
  const spliced = spliceConditionSources(conditionsDoc);
  if (spliced !== conditionsDoc) fs.writeFileSync(conditionsFile, spliced, "utf8");
  /* way-cards 2.5's Tactic tables, spliced the same way. */
  const wayFile = path.join(path.dirname(OUT), "way-cards.md");
  const wayDoc = fs.readFileSync(wayFile, "utf8");
  const wayTables = spliceTacticTables(wayDoc);
  if (wayTables !== wayDoc) fs.writeFileSync(wayFile, wayTables, "utf8");
  /* Counted off what was WRITTEN, not off the content: the item chapter leaves the magical gear
   * out, and a summary reading `ITEMS.length` would have claimed 150 rows while printing 57. */
  const rows = name => CHAPTERS[name]().filter(l => l.startsWith("| **")).length;
  console.log(`wrote separate reference files: ${rows("actions")} action cards, `
    + `${rows("items")} of ${ITEMS.length} items (the magical gear is the GM's), `
    + `${rows("features")} features, ${rows("spells")} spells, ${rows("skills")} skill cards, `
    + `${rows("creeds")} creeds and orders, ${rows("twists")} twists, `
    + `${rows("origins")} origins, ${rows("occupations")} occupations, `
    /* Counted off the graph, because the chapter's own rows include the axis table. */
    + `${[...GRAPH.values()].filter(n => n.title && n.id.includes(".")).length} titles`);
}
