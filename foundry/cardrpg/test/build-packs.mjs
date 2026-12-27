/**
 * Build the system's compendium packs. Run with: node test/build-packs.mjs
 *
 * **The content tables stay the one source of truth, and the packs are built from them.** A pack
 * edited by hand in Foundry and a table edited by hand in the repository are two sources that
 * drift, and the drift is invisible: a world imports from the pack, the validator reads the table,
 * and both pass while disagreeing. So this runs the same direction everything else in this project
 * runs -- content out -- and `test/validate.mjs` checks the result against the tables that made it.
 *
 * Two artefacts come out of it:
 *
 *   - `packs/_source/<pack>/*.json`, one file per document. This is what version control is for:
 *     a diff on a LevelDB is unreadable, and a diff on these is a sentence.
 *   - `packs/<pack>/`, the LevelDB Foundry actually loads, compiled from the sources by Foundry's
 *     own packer rather than by a key scheme guessed from the outside.
 *
 * Both are committed, because a system that ships only the sources ships no compendium at all.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";

import { opposition, samples, SHELVES, COMMON_FOLDERS } from "../module/content/challenges.mjs";
import * as content from "../module/content.mjs";
import {
  CATALOGUE, contentEntry, contentEntryFor, contentDocument
} from "../module/catalogue.mjs";
import { expandRoster } from "../module/monsters.mjs";
import { shelfOf, shelfSort } from "../module/shelves.mjs";
import {
  actionCardData, twistCardData, critCardData, trapCardData, npcCardData,
  artIn, backOf,
  fateArt
}
  from "../module/decks.mjs";

const root = path.join(import.meta.dirname, "..");
const PACKS = path.join(root, "packs");
const SOURCE = path.join(PACKS, "_source");

/*
 * The manifest, read once. It is rewritten at the bottom of this file -- see there for why -- and
 * read here because every document stamps its version.
 */
const manifestPath = path.join(root, "system.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

/**
 * **What wrote this record**, on every document in every pack.
 *
 * A record with no `_stats.coreVersion` is a record from before Foundry kept version numbers, so
 * Foundry brings it forward every time it reads it: 394 documents migrated on every boot, 788
 * writes, and a committed LevelDB that came back dirty from opening the game and touching nothing.
 * One pack stamped with this took that pack out of the migration while the other six still rewrote,
 * which is how the cause was settled.
 *
 * `coreVersion` is the manifest's verified build rather than a constant, so the claim a record
 * makes about which Foundry wrote it and the claim the system makes about which Foundry it was
 * tested on are one claim. Bump `compatibility.verified` and the packs follow.
 */
const STATS = {
  coreVersion: manifest.compatibility.verified,
  systemId: manifest.id,
  systemVersion: manifest.version
};

/* -------------------------------------------- */
/*  Identity                                    */
/* -------------------------------------------- */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/**
 * A document id: sixteen characters of `[A-Za-z0-9]`, derived from a stable key.
 *
 * **Derived rather than random, because an id is a promise.** A world that imports a creature
 * keeps the pack's id in the actor's `_stats.compendiumSource`, a journal link holds it, and a
 * node that grants an item would hold it too. Regenerating the packs with fresh ids would break
 * every one of those silently -- the link resolves to nothing and the sheet shows a blank. So the
 * id is a hash of what the document IS, and running this twice produces the same pack twice.
 *
 * The key includes the pack, so two packs may hold a document of the same name without colliding,
 * and renaming a document DOES change its id: a rename is a new document as far as a link is
 * concerned, and pretending otherwise is the more confusing of the two behaviours.
 */
export function id16(key) {
  const digest = crypto.createHash("sha256").update(key).digest();
  let out = "";
  for (let i = 0; i < 16; i++) out += ALPHABET[digest[i] % ALPHABET.length];
  return out;
}

/** A filename from a document name, matching the art list's rule so one slug rule governs both. */
export function fileSlug(name) {
  return String(name).toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* -------------------------------------------- */
/*  Document shapes                             */
/* -------------------------------------------- */

/**
 * One Item document with the stable identity of its compendium placement.
 */
function itemDoc(entry, pack) {
  const data = contentDocument(entry);
  // Shipped top-level Item records omitted the category; preserve their serialized shape.
  if (entry.kind === "item") delete data.system.kind;
  const _id = id16(`${pack}:${data.name}`);
  return {
    _id, _key: `!items!${_id}`, _stats: { ...STATS },
    ...data
  };
}

const ACTOR_ITEM_SOURCES = {
  item: ["gear", "npcGear", "naturalWeapon", "ritual", "teaching", "signature"],
  feature: ["plainFeature", "teaching", "signature"]
};

/** A roster name refers to ordinary gear or a learned feature before it refers to a Signature. */
function actorEntry(kind, name) {
  for (const source of ACTOR_ITEM_SOURCES[kind]) {
    const entry = contentEntry(kind, name, { source });
    if (entry) return entry;
  }
  return null;
}

/**
 * One Actor, with its gear and features embedded.
 *
 * `system.decks` is deliberately absent: those are ids of Cards documents in a world, and a
 * compendium has no world to point at. The schema fills it with its own default, and the setup
 * routine is what wires a real one up.
 */
function actorDoc(def, pack) {
  const _id = id16(`${pack}:${def.name}`);
  const items = [];
  for (const [names, type, equipped] of [
    [def.equipped ?? [], "item", true],
    [def.pack ?? [], "item", false],
    [def.features ?? [], "feature", false]
  ]) {
    for (const name of names) {
      const entry = actorEntry(type, name);
      if (!entry) {
        FAULTS.push(`${def.name} carries "${name}", which is in no ${type} content table`);
        continue;
      }
      const childId = id16(`${pack}:${def.name}:${name}`);
      const data = contentDocument(entry);
      items.push({
        _id: childId,
        _key: `!actors.items!${_id}.${childId}`,
        /* An embedded document with no `_stats` migrates its parent: before this, every Goblin in
         * the pack was brought forward on every boot on account of its spear. */
        _stats: { ...STATS },
        ...data,
        system: { ...data.system, ...(equipped ? { equipped: true } : {}) }
      });
    }
  }
  const art = artIn(def);
  return {
    _id,
    _key: `!actors!${_id}`,
    _stats: { ...STATS },
    name: def.name,
    type: def.type,
    ...(art ? { img: art } : {}),
    system: { ...def.system },
    items,
    prototypeToken: {
      /* A character's token is its sheet; a creature's tokens each keep their own Health. */
      actorLink: def.type === "character", name: def.name,
      /*
       * **A token's three dimensions are written as a group, because they are validated as one.**
       *
       * The first time Foundry ever read these packs, all 48 Actors warned
       *
       *     prototypeToken: depth: must be a number
       *
       * and were migrated in place -- the only validation failure in 394 documents, and one no
       * amount of offline checking could have found. `depth` is
       * `NumberField({ required: true, nullable: false, min: 0, initial: 1 })` on core's Token
       * schema, so the initial is right there; what the warning means is that a pack record is
       * validated as SOURCE, and an initial is applied by cleaning, which a record being read out
       * of a pack has not had yet.
       *
       * Writing `depth` alone does not fix it, which was measured: with `depth: 7` and no
       * `width`/`height`, Foundry still warned and still stored `depth: 1`. The three belong to one
       * group (core's `#defineMovementFields`, with `shape` and `level`), and a group given one of
       * its members is a group with none. All three, and the warnings go to zero.
       */
      /* `size` is the footprint in squares a side (core-rules 11, ruled 2026-12-12). */
      width: def.size ?? 1, height: def.size ?? 1, depth: 1,
      ...(art ? { texture: { src: art } } : {})
    }
  };
}

/**
 * One Cards document, with its cards embedded.
 *
 * The card shapes come from `decks.mjs` -- the same four builders the world uses -- so a card in
 * the pack and a card the setup routine deals are the same document twice, not two documents that
 * resemble each other.
 */
function cardsDoc({ name, back, build, list }, pack) {
  const _id = id16(`${pack}:${name}`);
  const seen = new Map();
  const cards = list.map((entry, index) => {
    const data = build(entry);
    /* A deck holds copies: four Noise cards are four documents with one name, so the key has to
     * be the copy and not the name, or the packer rejects the deck for a duplicate key. */
    const n = (seen.get(data.name) ?? 0) + 1;
    seen.set(data.name, n);
    const childId = id16(`${pack}:${name}:${data.name}:${n}`);
    return {
      _id: childId, _key: `!cards.cards!${_id}.${childId}`, _stats: { ...STATS },
      sort: (index + 1) * 100, ...data
    };
  });
  const art = back ? backOf(back) : "";
  return {
    _id,
    _key: `!cards!${_id}`,
    _stats: { ...STATS },
    name,
    type: "deck",
    ...(art ? { img: art } : {}),
    cards
  };
}

/* -------------------------------------------- */
/*  What goes in                                */
/* -------------------------------------------- */

const FAULTS = [];

const entriesFrom = (...sources) => sources.flatMap(source =>
  CATALOGUE.filter(entry => entry.source === source));
const ITEMS = entriesFrom("gear", "npcGear", "naturalWeapon", "ritual");
const TEACHINGS = entriesFrom("teaching");
const FEATURES = [...entriesFrom("plainFeature"), ...TEACHINGS.filter(entry => entry.kind === "feature")];
const SPELLS = TEACHINGS.filter(entry => entry.kind === "spell");
const INJURIES = entriesFrom("injury");
const SIGNATURES = entriesFrom("signature");

/** Record same-kind names that the catalogue distinguishes by their authored source. */
const knownSlates = new Map();
export const SLATE_CLASHES = [];
for (const entry of [...ITEMS, ...FEATURES, ...INJURIES, ...SPELLS, ...SIGNATURES]) {
  if (entry.kind === "card") continue;
  const { name } = entry.definition;
  const key = `${entry.kind}:${name}`;
  const other = knownSlates.get(key);
  if (other) {
    SLATE_CLASHES.push(`${name}: ${other.source} and ${entry.source}, both ${entry.kind}`);
  } else {
    knownSlates.set(key, entry);
  }
}

const expand = (defs, build) => defs.flatMap(def =>
  Array.from({ length: def.copies ?? 1 }, () => build(def)));

const authoredCardData = def => contentDocument(contentEntryFor(def));

const CREATURES = expandRoster(content.ROSTER, content.VARIANTS);

/**
 * The packs, each one document type, in the order they are worth browsing.
 *
 * **Grouped by what a GM is looking for, not by which table it came from.** A pack per table would
 * put the four Elemental formulas in one compendium and the hundred and nineteen school formulas in
 * another, which is a filing system that serves the code rather than the table.
 */
const PACK_PLAN = [
  {
    name: "creatures", label: "Creatures", type: "Actor", folder: "Card RPG",
    docs: () => CREATURES.map(c => actorDoc(c, "creatures"))
  },
  {
    name: "characters", label: "Pregenerated Characters", type: "Actor", folder: "Card RPG",
    docs: () => [actorDoc(content.WARRIOR, "characters")]
  },
  {
    name: "items", label: "Items", type: "Item", folder: "Card RPG",
    docs: () => shelvedDocs(ITEMS, "items")
  },
  {
    name: "features", label: "Features", type: "Item", folder: "Card RPG",
    docs: () => shelvedDocs(FEATURES, "features")
  },
  {
    name: "spells", label: "Formulas and Miracles", type: "Item", folder: "Card RPG",
    docs: () => shelvedDocs(SPELLS, "spells")
  },
  /*
   * **The GM draws from this one.** ideas.md says which injury you take is picked *"from an injury
   * deck, or chosen by the GM to fit what hit you"*, and a pack is that deck: fourteen slates in
   * five categories, which is what the cap counts and what the rituals name.
   */
  {
    name: "injuries", label: "Injuries", type: "Item", folder: "Card RPG",
    docs: () => INJURIES.map(entry => itemDoc(entry, "injuries"))
  },
  /*
   * **A title's own content, in its own pack.** A Signature is not a thing a shop sells or a
   * school teaches, and filing it with them is how *The Kit* came to be two different Items with
   * one name: the Burglar's Signature and the catalogue's Tool, both `The Kit`, different text.
   * One pack cannot hold two documents of a name -- they would share an id -- and the round trip
   * through the packer is what noticed.
   *
   * A pack is typed by document CLASS and not by subtype, so one Item pack holds all thirty: the
   * six features, the one item and the twenty-three spells. The twenty-one that are cards are in
   * the Signature Cards deck below, because a Card is a different class and cannot come here.
   */
  {
    name: "signatures", label: "Signatures", type: "Item", folder: "Card RPG",
    docs: () => SIGNATURES.filter(entry => entry.kind !== "card")
      .map(entry => itemDoc(entry, "signatures"))
  },
  {
    name: "decks", label: "Decks", type: "Cards", folder: "Card RPG",
    docs: () => [
      { name: "Starter Warrior — Action Deck", back: "action",
        build: actionCardData, list: expand(content.WARRIOR_DECK, d => d) },
      /*
       * **The other two chassis, which no session could reach.**  **[FIXED 2026-11-27]**
       *
       * One starter deck was in this pack and three exist. The Shade deck has been content, a
       * document table and (since a reader found it) an art shelf for twenty days, and `setup.mjs`
       * deliberately does not deal it -- which left **no road at all** to a deck the rules
       * describe: not dealt, not in a compendium, not draggable. core-rules 4 now says *a GM
       * running a caster from level 1 hands out this deck in place of the Warrior's*, and that
       * sentence is only true if the deck is somewhere they can pick it up.
       *
       * The setup routine still deals the Warrior. Choosing a chassis is character creation
       * (core-rules 12) and a compendium is where a GM goes to choose.
       */
      { name: "Starter Shade — Action Deck", back: "action",
        build: actionCardData, list: expand(content.SHADE_DECK, d => d) },
      { name: "Starter Caster — Action Deck", back: "action",
        build: actionCardData, list: expand(content.CASTER_DECK, d => d) },
      { name: "The Common Pool", back: "action", build: authoredCardData,
        list: expand(content.COMMON_POOL, d => d) },
      { name: "Way of Shade — Pool", back: "action", build: authoredCardData,
        list: expand(content.SHADE_POOL, d => d) },
      { name: "Way of Strength — Pool", back: "action", build: authoredCardData,
        list: expand(content.STRENGTH_POOL, d => d) },
      { name: "Way of Mind — Pool", back: "action", build: authoredCardData,
        list: expand(content.MIND_CARDS, d => d) },
      { name: "Way of Faith — Pool", back: "action", build: authoredCardData,
        list: expand(content.FAITH_CARDS, d => d) },
      { name: "Way Cards", back: "action", build: authoredCardData,
        list: expand(content.WAY_CARDS, d => d) },
      { name: "Signature Cards", back: "action", build: contentDocument,
        list: SIGNATURES.filter(entry => entry.kind === "card") },
      { name: "Skill Cards", back: "skill", build: authoredCardData, list: content.WARRIOR_SKILLS },
      { name: "Wild Magic", back: "wild", build: actionCardData, list: content.WILD_MAGIC },
      { name: "The Fate Deck", back: "fate", build: c => c, list: content.fateCards("", fateArt) },
      /* The back is applied by the row above (`back: "fate"`); the FACES are the resolver's,
       * and were the one thing a packed fate deck came out of here without. */
      /*
       * **`back: "skill"` here was a drawn picture nothing ever showed.** `backs/twist.webp`
       * exists, with a brief of its own in the art list -- *a fork, one line arriving and leaving
       * as two* -- and this deck was built wearing the skill back, so the file was commissioned,
       * passed the gate, and reached no table. The prose in the art list said the deck *"wears the
       * skill back"* two sections above its own tick, which is one document disagreeing with
       * itself in the ordinary way: the decision changed and one half of it was edited.
       */
      { name: "The Twist Deck", back: "twist", build: twistCardData,
        list: expand(content.TWISTS, d => d) },
      /*
       * The critical deck, with no back: it is turned face up the instant a Critical lands and
       * read out, so it is never face down in front of anybody.
       */
      { name: "The Critical Deck", build: critCardData,
        list: expand(content.CRIT_EFFECTS, d => d) },
      /* And the trap deck, backless for the same reason and read out at the same volume. */
      { name: "The Trap Deck", build: trapCardData,
        list: expand(content.TRAP_FACES, d => d) },
      /* And the ritual twist deck, whose failures are about the thing being lifted. */
      { name: "The Ritual Twist Deck", back: "ritual", build: twistCardData,
        list: expand(content.RITUAL_TWISTS, d => d) },
      /* The pool itself, not one creature's share of it: a GM browsing the compendium wants to
       * read the twenty-eight shapes, and `buildCreature` deals each creature the subset its
       * capabilities earn (core-rules 9). */
      { name: "The Intent Pool", back: "npc",
        build: c => npcCardData(c, { kind: "", creature: "Intent", back: backOf("npc") }),
        list: content.INTENTS }
    ].map(deck => cardsDoc(deck, "decks"))
  },
  {
    name: "opposition", label: "Challenge Decks", type: "Cards", gmOnly: true,
    docs: () => opposition.map(deck => ({
      ...cardsDoc(deck, "opposition"), img: "systems/cardrpg/icons/challenge.svg"
    }))
  },
  {
    name: "challenges", label: "Challenges", type: "Item", gmOnly: true,
    docs: () => challengeDocs()
  },
  {
    name: "macros", label: "Macros", type: "Macro", folder: "Card RPG",
    docs: () => MACROS.map(macro => macroDoc(macro, "macros"))
  }
];

/*
 * **Macros, each one line calling the system.**  **[BUILT 2026-12-11]**
 *
 * A macro imported into a world is a copy, and a copy of forty lines of setup script is forty
 * lines that never get the next fix. So the logic lives in the system, reachable from
 * `game.cardrpg`, and the macro only names it: import it once and it stays current.
 */
const MACROS = [
  { name: "The Third Landing", img: "systems/cardrpg/art/tokens/scrip-watcher.webp",
    command: "game.cardrpg.openThirdLanding();" },
  /* [BUILT 2026-12-21] The Table Board, and the two links it can write into a journal. */
  { name: "Table Board", img: "systems/cardrpg/icons/challenge.svg",
    command: "game.cardrpg.openTableBoard();" },
  { name: "Insert challenge link", img: "systems/cardrpg/icons/book-cover.svg",
    command: "game.cardrpg.insertChallengeLink();" },
  { name: "Insert save link", img: "systems/cardrpg/icons/griffin-shield.svg",
    command: "game.cardrpg.insertSaveLink();" }
];

/*
 * **Gear, features and spells, in folders.**  **[BUILT 2026-12-27]**
 *
 * The Items pack was a hundred and ninety weapons, rings, potions and claws in one list. Each entry
 * goes into the folder `shelfOf` names (module/shelves.mjs) -- the same folders setup files the
 * world's copies into, so a thing is in the same place in either. A pack whose entries all share
 * one top folder drops it: the Features pack needs no *Features* folder inside it.
 */
function shelvedDocs(entries, pack) {
  const paths = entries.map(shelfOf);
  const tops = new Set(paths.map(path => path[0]).filter(Boolean));
  const skip = tops.size === 1 ? 1 : 0;
  const folders = new Map();
  const folder = path => {
    if (!path.length) return null;
    const key = path.join("/");
    if (!folders.has(key)) {
      const parent = folder(path.slice(0, -1));
      /* The pack's own id rule, `<pack>:<name>`, as the challenge folders keep it: a folder named
       * like a document would share its id, and the suite's id check would say so. */
      const _id = id16(`${pack}:${path.at(-1)}`);
      const full = [...[...tops].slice(0, skip), ...path];
      folders.set(key, { _id, _key: `!folders!${_id}`, _stats: { ...STATS }, name: path.at(-1), type: "Item",
        description: "", folder: parent, sorting: full.length === 1 || full[0] === "Gear" ? "m" : "a",
        sort: shelfSort(full), color: null, flags: {} });
    }
    return folders.get(key)._id;
  };
  const docs = entries.map((entry, i) => ({ ...itemDoc(entry, pack), folder: folder(paths[i].slice(skip)) }));
  return [...folders.values(), ...docs];
}

/*
 * **The challenge library, in folders.**  **[BUILT 2026-12-21]**
 *
 * Each challenge's `shelf` flag ("Prepared", "Common/Locks and Traps", "Rituals") becomes a
 * compendium folder, so the pack a GM browses is sorted the way the Table Board shows it. The
 * folders are documents of the pack like any other: an id from their name, a file in `_source`.
 */
function challengeDocs() {
  const folders = new Map();
  const folder = (name, parent = null) => {
    if (!folders.has(name)) {
      const _id = id16("challenges:" + name);
      folders.set(name, { _id, _key: `!folders!${_id}`, _stats: { ...STATS }, name, type: "Item",
        description: "", folder: parent, sorting: "a", sort: SHELVES.indexOf(name) + 1, color: null, flags: {} });
    }
    return folders.get(name)._id;
  };
  for (const shelf of SHELVES) folder(shelf);
  for (const name of COMMON_FOLDERS) folder(name, folder("Common"));
  const items = samples(name => "Compendium.cardrpg.opposition.Cards." + id16("opposition:" + name))
    .map(data => {
      const _id = id16("challenges:" + data.name);
      const shelf = data.flags.cardrpg.shelf;
      return { _id, _key: `!items!${_id}`, _stats: { ...STATS }, ...data,
        folder: folder(shelf.split("/").pop(), shelf.includes("/") ? folder(shelf.split("/")[0]) : null) };
    });
  return [...folders.values(), ...items];
}

function macroDoc({ name, img, command }, pack) {
  const _id = id16(`${pack}:${name}`);
  return { _id, _key: `!macros!${_id}`, _stats: { ...STATS },
    name, type: "script", scope: "global", img, command };
}

/* -------------------------------------------- */
/*  Writing                                     */
/* -------------------------------------------- */

async function build() {
  const summary = [];
  for (const plan of PACK_PLAN) {
    const docs = plan.docs();
    // Rebuild just the GM packs during challenge development.
    if (process.argv.includes("--challenges") && !plan.gmOnly) {
      summary.push({ ...plan, count: docs.length, embedded: docs.reduce((n, d) => n + (d.items ?? d.cards ?? []).length, 0) });
      continue;
    }
    const dir = path.join(SOURCE, plan.name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });

    const names = new Set();
    for (const doc of docs) {
      const file = fileSlug(doc.name);
      if (names.has(file)) FAULTS.push(`${plan.name}: two documents file as "${file}"`);
      names.add(file);
      fs.writeFileSync(path.join(dir, `${file}.json`), serializeDoc(doc), "utf8");
    }

    const dest = path.join(PACKS, plan.name);
    fs.rmSync(dest, { recursive: true, force: true });
    await compilePack(dir, dest);

    /*
     * **And read it back.** Nothing here has run inside Foundry, so the one thing that can be
     * checked offline is that the packer accepted every document and gives it back unchanged --
     * which catches a malformed key, a duplicate id and a document the hierarchy swallowed, all
     * three of which produce a pack that loads and is missing things.
     */
    const check = path.join(SOURCE, `.roundtrip-${plan.name}`);
    fs.rmSync(check, { recursive: true, force: true });
    await extractPack(dest, check, { clean: true });
    const back = fs.readdirSync(check).filter(f => f.endsWith(".json"));
    if (back.length !== docs.length) {
      FAULTS.push(`${plan.name}: packed ${docs.length} documents and read back ${back.length}`);
    }
    const byId = new Map(back.map(f => {
      const doc = JSON.parse(fs.readFileSync(path.join(check, f), "utf8"));
      return [doc._id, doc];
    }));
    for (const doc of docs) {
      const got = byId.get(doc._id);
      if (!got) { FAULTS.push(`${plan.name}: ${doc.name} did not come back`); continue; }
      if (got.name !== doc.name) FAULTS.push(`${plan.name}: ${doc.name} came back as ${got.name}`);
      const kids = (doc.items ?? doc.cards ?? []).length;
      const gotKids = (got.items ?? got.cards ?? []).length;
      if (kids !== gotKids) {
        FAULTS.push(`${plan.name}: ${doc.name} had ${kids} embedded and came back with ${gotKids}`);
      }
    }
    fs.rmSync(check, { recursive: true, force: true });

    const embedded = docs.reduce((n, d) => n + (d.items ?? d.cards ?? []).length, 0);
    summary.push({ ...plan, count: docs.length, embedded });
  }
  return summary;
}

/* -------------------------------------------- */

/**
 * The documents each pack should hold, right now, built but not written.
 *
 * **This is what makes the committed packs checkable.** The validator reads the files on disk and
 * compares them with this, the same way it reads the art list and compares it with the content --
 * because a pack built in February and a table edited in March both pass every check about
 * themselves while disagreeing with each other. A stale pack is the failure mode that matters:
 * Foundry loads it, the GM drags out a goblin with the old Health, and nothing anywhere says so.
 */
export function planDocuments() {
  return PACK_PLAN.map(p => ({
    name: p.name, label: p.label, type: p.type, docs: p.docs(), faults: [...FAULTS]
  }));
}

/** The one serialization, shared, so the comparison cannot fail on whitespace alone. */
export const serializeDoc = doc => `${JSON.stringify(doc, null, 2)}\n`;

/*
 * Written when run as a script, not when imported -- the same arrangement the art list generator
 * is in, and for the same reason: the validator imports this file for `id16` and `fileSlug`,
 * because "a document's id is the hash of its key" has to be checked with the builder's own hash.
 * A copy of a rule is a second rule, and two rules drift.
 */
if (process.argv[1] && process.argv[1].endsWith("build-packs.mjs")) await main();

async function main() {

const summary = await build();

/*
 * The manifest, rewritten rather than hand-edited: a pack on disk that the manifest does not
 * declare is a pack Foundry never shows, and a pack the manifest declares that is not on disk
 * stops the system loading at all. One of those is invisible and the other is fatal, so neither
 * is left to somebody remembering.
 *
 * `manifestPath` and `manifest` are read at the top of this file, because every document stamps
 * the version out of them.
 */
/*
 * **A pack entry carries no `folder`.** Folder membership is `packFolders` and only `packFolders`:
 * the manifest schema has no folder property on a pack, so one written there is a key Foundry
 * ignores -- and a pack that quietly fails to land in its folder looks exactly like a pack that
 * landed in the right one, because the sidebar shows it either way.
 */
manifest.packs = summary.map(p => ({
  name: p.name,
  label: p.label,
  path: `packs/${p.name}`,
  type: p.type,
  system: "cardrpg",
  ownership: p.gmOnly ? { PLAYER: "NONE", TRUSTED: "NONE", ASSISTANT: "OWNER" } : { PLAYER: "OBSERVER", TRUSTED: "OBSERVER", ASSISTANT: "OWNER" }
}));
manifest.packFolders = [{
  name: "Card RPG",
  sorting: "m",
  color: "#5b2333",
  packs: summary.map(p => p.name)
}];
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

for (const p of summary) {
  console.log(`${p.name.padEnd(12)} ${String(p.count).padStart(4)} ${p.type}`
    + (p.embedded ? `, ${p.embedded} embedded` : ""));
}
const total = summary.reduce((n, p) => n + p.count, 0);
const embedded = summary.reduce((n, p) => n + p.embedded, 0);
console.log(`\n${summary.length} packs, ${total} documents, ${embedded} embedded`);
for (const clash of SLATE_CLASHES) console.log(`note: two slates named ${clash}`);
if (FAULTS.length) {
  console.error(`\n${FAULTS.length} FAULT${FAULTS.length === 1 ? "" : "S"}`);
  for (const f of FAULTS) console.error(`  ${f}`);
  process.exitCode = 1;
}

}
