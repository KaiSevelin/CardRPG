/**
 * Export Foundry's authored data for the Python simulators.
 *
 * node foundry/cardrpg/test/careers-export.mjs             Write sim/careers.json.
 * node foundry/cardrpg/test/careers-export.mjs --baseline  Refresh sim/baseline.json.
 * Add --stdout to emit the selected snapshot without writing a file.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as content from "../module/content.mjs";
import * as graph from "../module/graph.mjs";
import { contentEntry, contentEntryFor } from "../module/catalogue.mjs";
import { CARDRPG } from "../module/config.mjs";
import { CHECK_SWING } from "../module/resolve.mjs";

const WAYS = ["shade", "strength", "mind", "faith"];
const STARTER_DECKS = { Warrior: content.WARRIOR_DECK, Shade: content.SHADE_DECK, Caster: content.CASTER_DECK };
const DEFAULT_KEYS = ["startingHealth", "handSize", "skillHandSize", "stamina", "breathRecovery",
  "overloadedStamina", "carryLimit", "woundAt", "brace"];

const cardShape = card => ({
  name: card.name, copies: card.copies ?? 1,
  primary: card.primary ?? [], secondary: card.secondary ?? [],
  reaction: card.reaction ?? null, reactionParam: card.reactionParam ?? null,
  costs: card.costs ?? null
});

const spellShape = spell => ({
  name: spell.name, strength: spell.strength ?? 0,
  pool: spell.pool ?? null, source: spell.source ?? null,
  cost: spell.cost ?? null, effect: spell.effect ?? null, reaction: spell.reaction ?? null
});

function starterChassis() {
  return Object.fromEntries(Object.entries(STARTER_DECKS).map(([name, cards]) => [name, cards.map(cardShape)]));
}

function starterSkills() {
  return content.WARRIOR_SKILLS.flatMap(card => Array.from({ length: card.copies ?? 1 }, () => ({
    name: card.name, approach: card.wild ? "any" : card.approach, value: card.value, benefit: card.benefit, support: card.support
  })));
}

/** The current authored baseline, including Fate and conditions (core-rules §6 and §7). */
export function simulationBaseline() {
  return structuredClone({
    version: 1,
    chassis: starterChassis(),
    skills: starterSkills(),
    approaches: Object.keys(CARDRPG.approaches).filter(approach => approach !== "any"),
    fate: {
      cards: content.fateCards().map(({ system }) => ({ ...system })),
      specials: Object.fromEntries(Object.entries(CARDRPG.fateSpecials)
        .map(([key, { rank, reshuffles }]) => [key, { rank, reshuffles }]))
    },
    checkSwing: CHECK_SWING,
    conditions: CARDRPG.conditions,
    moveIcon: CARDRPG.verbs.move.icon,
    criticals: content.CRIT_EFFECTS.map(({ text, ...face }) => face),
    // The surges a Wild sends you to (core-rules 6), by name: the party sim plays each by name and
    // refuses one it does not know, so a new surge cannot slip in unpriced.
    wildMagic: content.WILD_MAGIC.map(({ name, copies, turn }) => ({ name, copies: copies ?? 1, turn })),
    // The common pool (way-cards 3.1), which no career export carries because a minor node hands
    // it out: the party sim's combo readers come from here as well as from the Ways.
    commonPool: content.COMMON_POOL.map(cardShape),
    defaults: Object.fromEntries(DEFAULT_KEYS.map(key => [key, CARDRPG.defaults[key]]))
  });
}

function exportCareer(node) {
  // The cheapest legal route plus the title itself, as defined in leveling.md §7.1.
  const owned = new Set([graph.ROOT, ...(graph.REACH.get(node.id) ?? []), node.id]);
  const grants = graph.grantsOf(owned);
  return {
    id: node.id, title: node.title, way: node.id.split(".")[0],
    tier: graph.tierOf(node.id), level: graph.levelFor(node.id),
    axis: node.axis ?? null, resource: node.resource ?? null,
    signature: node.signature ?? null, tactic: node.tactic ?? null,
    health: grants.health, handSize: grants.handSize, carry: grants.carry,
    prunes: grants.prunes, injuryPrunes: grants.injuryPrunes, spellSlots: grants.spellSlots, restTokens: grants.restTokens,
    cards: grants.cards, features: grants.features, spells: grants.spells,
    expertise: grants.expertise, masteries: grants.masteries, trainings: grants.trainings,
    // A route need not buy its menu. Its frontier says what one more level buys.
    menus: graph.frontier(owned).map(id => graph.GRAPH.get(id))
      .filter(node => node?.grants?.choose?.from).map(node => node.grants.choose.from),
    knowHow: grants.knowHow, languages: grants.languages, choices: grants.choices
  };
}

function definitionsFor(kind, names, label) {
  const definitions = new Map([...names].map(name => [name, contentEntry(kind, name)?.definition]));
  const missing = [...definitions].filter(([, definition]) => !definition).map(([name]) => name);
  if (missing.length) throw new Error(`${label} with no definition: ${missing.join(", ")}`);
  return definitions;
}

/** One snapshot for all four Ways, their granted content and reachable spell menus. */
export function careerSnapshot() {
  const careers = content.NODES.filter(node => node.title && WAYS.includes(node.id.split(".")[0]))
    .map(exportCareer).sort((a, b) => a.way.localeCompare(b.way) || a.level - b.level
      || a.title.localeCompare(b.title));
  const held = new Set(careers.flatMap(career => career.cards));
  const known = new Set(careers.flatMap(career => career.spells));
  const cards = definitionsFor("card", held, "cards held by a career");
  const spells = definitionsFor("spell", known, "spells known by a career");

  // The graph supplies menu order. A school may also teach a feature that never enters a spell slot.
  const sources = {};
  for (const source of new Set(careers.flatMap(career => career.menus))) {
    const list = (graph.SPELLS_BY_SOURCE.get(source) ?? [])
      .filter(teaching => contentEntryFor(teaching)?.kind === "spell");
    sources[source] = list.map(spell => spell.name);
    for (const spell of list) spells.set(spell.name, spell);
  }

  // Training unlocks the tool's full bonus when it is above the untrained +1 cap.
  const liveTrainings = content.ITEMS
    .filter(item => (item.bonus?.value ?? 0) > 1 && (item.bonus?.training ?? "").trim())
    .map(item => ({ training: item.bonus.training.trim(), value: item.bonus.value, tool: item.name }));

  return {
    generated: "test/careers-export.mjs",
    careers,
    liveTrainings,
    cards: [...cards.keys()].sort().map(name => cardShape(cards.get(name))),
    spells: [...spells.keys()].sort().map(name => spellShape(spells.get(name))),
    sources,
    chassis: starterChassis(),
    skills: starterSkills()
  };
}

export const serializeSnapshot = snapshot => `${JSON.stringify(snapshot, null, 1)}\n`;

function main(args) {
  const unknown = args.find(arg => arg !== "--baseline" && arg !== "--stdout");
  if (unknown) {
    console.error(`Unknown option ${unknown}. Supported options are --baseline and --stdout.`);
    process.exitCode = 2;
    return;
  }
  const baseline = args.includes("--baseline");
  const snapshot = baseline ? simulationBaseline() : careerSnapshot();
  const json = serializeSnapshot(snapshot);
  if (args.includes("--stdout")) {
    process.stdout.write(json);
    return;
  }

  const dest = path.join(import.meta.dirname, "../../../sim", baseline ? "baseline.json" : "careers.json");
  fs.writeFileSync(dest, json);
  const file = path.relative(process.cwd(), dest);
  if (baseline) {
    console.log(`Simulator baseline -> ${file}`);
    return;
  }
  console.log(`${snapshot.careers.length} careers, ${snapshot.cards.length} cards, ${snapshot.spells.length} spells, `
    + `${Object.keys(snapshot.sources).length} menus, `
    + `${Object.keys(snapshot.chassis).length} starter chassis, ${snapshot.skills.length} skill cards -> ${file}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
