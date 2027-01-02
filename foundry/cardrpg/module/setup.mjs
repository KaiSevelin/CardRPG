/**
 * Builds the playtest content into the world.
 *
 * Deliberately not a compendium build: the content lives in content.mjs as data, and this creates
 * the documents directly. No build tooling, playable immediately, and the same data compiles to
 * LevelDB packs later without being rewritten.
 */

import { CARDRPG } from "./config.mjs";
import { CATALOGUE, contentDocument, contentEntry, contentEntryFor } from "./catalogue.mjs";
export { slateData } from "./catalogue.mjs";
/* The one shape a skill card takes, shared with anything that grants one rather than spelled here. */
import {
  actionCardData, skillCardData, twistCardData, critCardData, trapCardData, npcCardData,
  backOf, artIn,
  artOf, fateArt
} from "./decks.mjs";
/* A deck is the subset of the pool a creature's capabilities earn, and a variant is a delta from
 * its base. Both are arithmetic, and both live where the validator can ask them. */
import { deckFor, expandRoster, intentKind } from "./monsters.mjs";
import {
  fateCards, WARRIOR_DECK, ITEMS, NPC_GEAR, FEATURES, FORMULAS, WARRIOR_SKILLS,
  TWISTS, RITUAL_TWISTS, CRIT_EFFECTS, TRAP_FACES, INTENTS, NATURAL_WEAPONS, ROSTER,
  VARIANTS,
  SHADOW_FORMULAS, WILD_MAGIC,
  WARRIOR, GOBLIN, GOBLIN_ARCHER, SHADE_DECK, CASTER_DECK, ALL_SKILLS
} from "./content.mjs";

/* One spelling of the tag, shared with the folders that file what it marks. */
import { STACK_TAG as FLAG, stackFolder, placeForTag } from "./decks/folders.mjs";
import { itemFolder } from "./item-folders.mjs";
import { shelfOf } from "./shelves.mjs";
import { respelled, RESPELLED_KINDS } from "./respell.mjs";
/**
 * **What setup last built into a stack**, which is the field that lets a re-run tell a content
 * change from a game in progress.
 *
 * Without it, `makeCards` found a stack by its tag and handed it back untouched, so **a world
 * built once never saw a content change again**: the critical deck gained two faces and kept ten
 * cards, and *The Weak Spot* kept wording the engine had stopped using. The only advice was *start
 * a new world*, which is not advice, it is a missing feature.
 */
const BUILT = "cardrpgBuilt";

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/** Mark what we created, so a second run can find it instead of duplicating it. */
function stamp(tag, cards = null) {
  return {
    flags: {
      cardrpg: { [FLAG]: tag, ...(cards ? { [BUILT]: signature(cards) } : {}) }
    }
  };
}

/**
 * **What a stack should hold, as one string.**
 *
 * The card data itself rather than a count or a list of names, because the changes that need
 * noticing are not all changes of number: *The Weak Spot* kept its name and its one copy while the
 * sentence on it changed twice. Content order is deterministic (`expand` walks the list), so this
 * is stable between runs and differs the moment any card does.
 */
function signature(cards) {
  return JSON.stringify(cards);
}

/**
 * **What the last run did to each stack it already had**, for the report at the end.
 *
 * Module scope because `makeCards` is called from a dozen places and from `buildCreature` as well,
 * and threading a tally through all of them would be the worse of the two evils.
 */
const resynced = { rebuilt: [], held: [], unchanged: [] };

/**
 * **Which of the four things to do with a stack that already exists**, as a pure decision so it
 * can be run rather than argued about. `resync` below does the writing.
 *
 * Bring an existing stack back in line with the content, or refuse and say so.
 *
 * **The refusal is the point.** There is no per-card identity to diff against -- a stack's cards
 * carry Foundry ids and nothing that says which content entry they came from -- so the only exact
 * way to apply a content change is to rebuild the stack's cards from the content. That is safe
 * only while every card the stack was built with is still **in** it: a card dealt into a hand or a
 * discard is not here to be recreated, and rebuilding around it would leave an orphan in play.
 *
 * So the recorded signature does double duty. It says what the cards should be, and its **length**
 * says how many were put here -- so a stack holding a different number is a stack with a game in
 * progress, and it is left exactly alone and named in the report.
 *
 * A stack with no signature at all is a world built before this existed. There is nothing to
 * compare, so it is rebuilt: that is the one-time upgrade, and it is why the report says to run
 * this outside combat.
 *
 * Piles are never touched. Content puts nothing in a discard, so there is nothing to bring into
 * line and a pile full of played cards is not a disagreement.
 */
export function resyncPlan({ built, want, held }) {
  if (built === want) return "unchanged";
  /* Content puts nothing in a pile, so there is nothing to bring into line and a discard full of
   * played cards is not a disagreement. It records the signature and is otherwise left alone. */
  if (want === "[]") return "pile";
  const was = built ? JSON.parse(built).length : null;
  /* A stack holding a different number than it was built with has a game in progress. */
  if (was !== null && held !== was) return "held";
  /* `was === null` is a world built before any of this: nothing to compare, so it is rebuilt, and
   * that is the one-time upgrade the report tells you to run outside combat. */
  return "rebuild";
}

async function resync(stack, tag, cards, art = "") {
  /*
   * **The back first, and on its own terms.** It is the stack's own picture rather than its
   * contents, so it is brought in line even when the cards cannot be -- a deck with a game in
   * progress still deserves a back.
   *
   * It needed to be: `img` was set when the stack was created and never looked at again, so a
   * world built before a back was drawn has been showing a blank one ever since, and no amount of
   * re-running setup changed it. Ten backs were drawn over the weeks after the decks were made.
   */
  if (art && stack.img !== art) await stack.update({ img: art });

  const want = signature(cards);
  const plan = resyncPlan({
    built: stack.getFlag("cardrpg", BUILT), want, held: stack.cards.size
  });

  if (plan === "unchanged") { resynced.unchanged.push(tag); return stack; }
  if (plan === "pile") {
    await stack.setFlag("cardrpg", BUILT, want);
    resynced.unchanged.push(tag);
    return stack;
  }
  if (plan === "held") { resynced.held.push(tag); return stack; }

  const ids = stack.cards.map(c => c.id);
  if (ids.length) await stack.deleteEmbeddedDocuments("Card", ids);
  await stack.createEmbeddedDocuments("Card", cards);
  /*
   * **And a rebuilt deck is shuffled, for the reason a new one is.**  **[FIXED 2026-12-01]**
   *
   * `makeCards` shuffles a deck it creates and its note says why: *an unshuffled deck would deal
   * its twenty faces in the order this file wrote them -- the first draw of a new world always the
   * same card.* This is the other door into the same room and it was missed, which matters more
   * than the one that was covered: a world is CREATED once and **resynced on every release**, so
   * every deck in every live world has been sitting in content order since the day this ran.
   *
   * Measured rather than argued: the hero's fate deck held 1 distinct `sort` value across 20
   * cards, the skill deck 1 of 15, a creature's intents 1 of 11. A deck's order is its sorts, so
   * those decks had no order -- `topOf` fell through to creation order and **Read N had nothing to
   * arrange**. See `orderDeck`, which is the self-heal for the worlds already in that state.
   */
  if (stack.type === "deck" && stack.cards.size) {
    await stack.shuffle({ chatNotification: false });
  }
  await stack.setFlag("cardrpg", BUILT, want);
  resynced.rebuilt.push(tag);
  return stack;
}

function findExisting(collection, tag) {
  return collection.find(d => d.getFlag("cardrpg", FLAG) === tag);
}

/** A Cards document: core provides deck, hand and pile; our subtypes live on the cards inside. */
/**
 * **GM-only, declared rather than inherited.**
 *
 * A twist deck was already unreadable by players, and only by accident: Foundry's default
 * ownership happens to be NONE, so nothing had to say so. That is the kind of true-for-now this
 * project keeps finding -- a world whose default ownership was raised, for any of the ordinary
 * reasons a table raises it, would have put the GM's costs in the sidebar for everybody.
 *
 * The draw is already gated twice over (`drawTwist` refuses a non-GM, and the result is
 * whispered), so this is the third lock on the same door -- the document itself.
 *
 * A function and not a constant, because `CONST` is a Foundry global and this module must import
 * cleanly outside Foundry -- the suite checks for exactly that, and it caught this on the first
 * run. A global read at module scope is a module that can only ever be validated by reading it.
 */
const gmOnly = () => ({ default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE });

async function makeCards(name, type, tag, cards = [], back = "", ownership = null) {
  /* `img` is what Foundry shows for the stack, which is the back of the deck as a pile of cards. */
  const art = back ? backOf(back) : "";
  const existing = findExisting(game.cards, tag);
  if (existing) return resync(existing, tag, cards, art);
  const made = await Cards.create({
    name, type, cards,
    ...(art ? { img: art } : {}),
    ...(ownership ? { ownership } : {}),
    folder: await stackFolder(placeForTag(tag, name)),
    ...stamp(tag, cards)
  });
  /*
   * **A deck is shuffled the moment it is built.**  [FIXED 2026-11-22]
   *
   * Nothing shuffled a new deck, which did not matter for as long as every draw picked at random:
   * the cards came out of `moveRandom` in a random order whatever order they were in. Fate and
   * initiative draw off the TOP now, so an unshuffled deck would deal its twenty faces in the
   * order this file wrote them -- the first draw of a new world always the same card -- until the
   * first reshuffle, which is up to twenty draws away. `reshuffleFate` has always shuffled; this is
   * the one moment it could not reach.
   */
  if (made?.type === "deck" && made.cards?.size) {
    await made.shuffle({ chatNotification: false });
  }
  return made;
}

/** Expand a card definition's `copies` into that many Card documents. */
function expand(defs, build) {
  const out = [];
  for (const def of defs) {
    for (let i = 0; i < (def.copies ?? 1); i++) out.push(build(def));
  }
  return out;
}

function starterSlate(entry, tag) {
  const data = contentDocument(entry, {}, { identify: true });
  data.flags.cardrpg[FLAG] = tag;
  return data;
}

/* -------------------------------------------- */
/*  The routine                                 */
/* -------------------------------------------- */

/**
 * **Give every slate in the world the picture the catalogue says it has.**  [BUILT 2026-11-13]
 *
 * The decks learned to come back in line and the slates never did. `createStarterContent` finds a
 * slate by its tag and **reuses it verbatim**, for ever -- which was right while a slate's content
 * was only ever authored once, and became wrong the day art was wired up: every Item, feature and
 * spell made before that day kept the empty `img` it was born with, and so did every copy embedded
 * on an actor. A world could be rebuilt from scratch or stay blank, and nothing in between.
 *
 * Measured rather than suspected: `0 of 5` pieces of the hero's gear named a picture, with the
 * files sitting in `art/items/` and the pack sources carrying the path correctly.
 *
 * **Only an empty slot is filled**, which is what makes this safe to run on a world somebody has
 * been playing in. `artOf`'s guard is the test for empty -- no path, or one of core's `icons/svg/`
 * placeholders -- so a picture a GM chose by hand is never overwritten by the one the rule would
 * have named. Art is the only field repaired here for the same reason: it is **derived** from the
 * name and the shelf, so there is no edit of a player's to lose. Nothing else about a slate is.
 *
 * Both halves of the world are walked, because a slate lives in two places at once: the world Item
 * a GM drags from, and the embedded copy that drag made. Repairing only the first would leave
 * every character sheet exactly as blank as it was.
 */
async function resyncArt(want) {
  /* Keyed on type AND name, because six names in the book belong to two pieces each (art.mjs
   * keeps the list) and a feature wearing an item's picture is worse than wearing none. */
  const fill = doc => {
    const img = want.get(`${doc.type}:${doc.name}`);
    return img && !artOf(doc) ? { _id: doc.id, img } : null;
  };
  let repaired = 0;

  const world = game.items.contents.map(fill).filter(Boolean);
  if (world.length) {
    await Item.updateDocuments(world);
    repaired += world.length;
  }
  for (const actor of game.actors.contents) {
    const mine = actor.items.contents.map(fill).filter(Boolean);
    if (!mine.length) continue;
    await actor.updateEmbeddedDocuments("Item", mine);
    repaired += mine.length;
  }
  return repaired;
}

/**
 * **A world's documents, brought to the names the content spells now.**  [RULED 2027-01-01]
 *
 * respell.mjs keeps the list. Run first, before anything is looked up, because setup finds a
 * world's own copy by a tag that holds the name and a creature's decks by a tag that holds its
 * kind: left alone, *Leather Armor* would be passed over and a second *Leather Armour* made beside
 * it. Only the fields that carry a name, a kind or a picture are touched, and only where an old
 * spelling is actually in them, so a world that never held one is not written to at all.
 */
export async function respellWorld() {
  const change = (doc, fields) => {
    const update = {};
    for (const key of fields) {
      const was = foundry.utils.getProperty(doc, key);
      const now = respelled(was);
      if (now !== was) update[key] = now;
    }
    const kind = doc.documentName === "Item" ? RESPELLED_KINDS[doc.system?.kind] : null;
    if (kind) update["system.kind"] = kind;
    return Object.keys(update).length ? { _id: doc.id, ...update } : null;
  };
  const slate = ["name", "img", `flags.cardrpg.${FLAG}`];
  const figure = [...slate, "system.kind", "prototypeToken.name", "prototypeToken.texture.src"];
  let respelledCount = 0;
  const apply = async (updates, write) => {
    const some = updates.filter(Boolean);
    if (some.length) { await write(some); respelledCount += some.length; }
  };
  await apply(game.items.contents.map(d => change(d, slate)), u => Item.updateDocuments(u));
  await apply(game.actors.contents.map(d => change(d, figure)), u => Actor.updateDocuments(u));
  await apply(game.cards.contents.map(d => change(d, slate)), u => Cards.updateDocuments(u));
  for (const owner of game.actors.contents) {
    await apply(owner.items.contents.map(d => change(d, slate)), u => owner.updateEmbeddedDocuments("Item", u));
  }
  for (const scene of game.scenes.contents) {
    await apply(scene.tokens.contents.map(d => change(d, ["name", "texture.src"])),
      u => scene.updateEmbeddedDocuments("Token", u));
  }
  return respelledCount;
}

/**
 * Create the starter Warrior, the goblins, their decks and all the slates.
 *
 * **Safe to run twice, and worth running twice.** Anything already stamped is found rather than
 * duplicated, and a deck whose content has changed since it was built is **brought back in line**
 * -- which is new, and which is what made *start a new world* stop being the answer to every
 * content change. A deck with cards still out in play is left alone and named in the report, so
 * the one thing to know is to run it outside combat.
 */
export async function createStarterContent() {
  if (!game.user.isGM) {
    ui.notifications.error("Only the GM can create starter content.");
    return;
  }

  /* `decks` was missing from here and `made.decks += 2` has been adding 2 to `undefined` ever
   * since -- NaN, in a field nothing printed. It is printed now, which is the only reason anybody
   * would have noticed. */
  const made = { cards: 0, actors: 0, slates: 0, reused: 0, decks: 0, pictures: 0 };
  for (const key of Object.keys(resynced)) resynced[key].length = 0;
  const note = msg => console.log(`Card RPG | ${msg}`);
  const respelledDocs = await respellWorld();
  if (respelledDocs) note(`${respelledDocs} documents brought to the names the content spells now`);

  /* --- the Warrior's six Cards documents ---------------------------------
   * Discard and Spent must be separate piles: Catch Breath shuffles the discard back, and Spent
   * cards survive it until a rest. Flagging cards inside one pile would mean filtering on every
   * shuffle. */
  /*
   * **[FIXED 2026-11-13] The one deck that built its own cards, and the only one with no art.**
   *
   * This wrote the card out by hand -- a face carrying a name and nothing else -- while every
   * other deck in this file goes through its shared builder.
   *
   * The sentence above **paraphrases** the retired literal rather than quoting it. A check asserts
   * that no deck in this file writes one, and quoting the old shape here answered that check with
   * prose: it reported *still there* and pointed at this comment. That is the third time a check
   * has been satisfied by a sentence describing what it forbids. `actionCardData` has carried the face's `img` since
   * the starter cards were drawn, so the ten cards a first session actually touches were the ten
   * that never wore their pictures, in every world ever built. The hand was text on paper and the
   * art was sitting in `art/cards/starter/` the whole time.
   *
   * It had quietly fallen behind in two more places: `reactionParam` and `text` are on the builder
   * and were not here. **A fact written in two places is a second fact that can drift**, and this
   * is that defect in its purest form -- the copy was not wrong when it was written, it was wrong
   * three changes later.
   *
   * The signature changes with it, so the next `createStarterContent` sees `rebuild` rather than
   * `unchanged` and an existing world repairs itself -- outside combat, which is what `resyncPlan`
   * means by held.
   */
  const warriorDeck = await makeCards(
    "Starter Warrior — Action Deck", "deck", "warrior.action",
    expand(WARRIOR_DECK, actionCardData),
    "action"
  );
  const warriorHand = await makeCards("Starter Warrior — Hand", "hand", "warrior.hand");
  const warriorDiscard = await makeCards("Starter Warrior — Discard", "pile", "warrior.discard");
  const warriorSpent = await makeCards("Starter Warrior — Spent", "pile", "warrior.spent");
  /*
   * **The shelf a transformation puts cards on.** A form quarantines some of what the player owns
   * and gives it back when it ends, and "gives back" is movement rather than a flag -- a flag on a
   * card would have to be respected by every place that offers one.
   *
   * A pile and not a deck, so it gets no back: nothing is drawn from it and nobody sees it face
   * down. Empty in every world until somebody transforms.
   */
  const warriorQuarantine = await makeCards(
    "Starter Warrior — Quarantine", "pile", "warrior.quarantine");
  const warriorFate = await makeCards(
    "Starter Warrior — Fate Deck", "deck", "warrior.fate", fateCards(backOf("fate"), fateArt), "fate");
  const warriorFateDiscard = await makeCards("Starter Warrior — Fate Discard", "pile", "warrior.fateDiscard");
  note("warrior decks ready");

  /* --- a creature's stacks are not built here any more ----------- [MOVED 2026-11-23]
   *
   * The goblin line's fate deck was spelled out at this point, the action deck and the two piles
   * were spelled out again in `buildCreature` below, and `buildMonster` spelled all five out a
   * third time. Three copies of one plan -- and the road that had none of them, a creature dragged
   * out of the bestiary compendium, arrived with no decks at all and silently stopped obeying
   * three rules. `creatureDecks` is the one plan now and every road goes through it.
   *
   * What was true here is still true and is said there: the fate deck belongs to the TYPE, every
   * goblin in the line references the one deck, and each is placed as an UNLINKED token so it
   * keeps its own health while sharing the id. Linked tokens would share health too, which they
   * must not.
   */

  /*
   * The Wild Magic deck belongs to the WORLD, not to a caster: a surge is the world answering, and
   * one deck means the table meets the same twelve possibilities every time, which is what makes
   * them learnable. It cycles like any other deck, so a table that has seen Misfire knows it is out
   * for a while -- information worth having, and the same reason the fate discard is face up.
   */
  await makeCards("Wild Magic", "deck", "wild.deck",
    expand(WILD_MAGIC, def => ({
      name: def.name,
      type: "wild",
      /*
       * **[FIXED 2026-11-13] The second deck with no pictures, found by the check written for the
       * first.** Ten surges, ten files in `art/cards/wild/`, and a face that never named one. No
       * shared builder is invented for a single call site -- the one line that was missing is the
       * one line that is added.
       */
      faces: [{ name: def.name, ...(artIn(def) ? { img: artIn(def) } : {}) }],
      face: 0,
      ...(backOf("wild") ? { back: { img: backOf("wild") } } : {}),
      system: { steps: def.steps ?? [], turn: def.turn, text: def.text ?? "" }
    })), "wild");
  await makeCards("Wild Magic Discard", "pile", "wild.discard");
  note("goblin decks ready");

  /* --- slates, created as world Items so they can be dragged onto actors --- */
  const slateDefs = [...ITEMS, ...NPC_GEAR, ...FEATURES, ...FORMULAS, ...SHADOW_FORMULAS,
    ...NATURAL_WEAPONS].map(definition => {
    const entry = contentEntryFor(definition);
    return Object.assign(starterSlate(entry, `${entry.kind}.${definition.name}`), { shelf: shelfOf(entry) });
  });

  const slates = new Map();
  const toCreate = [];
  for (const def of slateDefs) {
    const existing = findExisting(game.items, def.flags.cardrpg[FLAG]);
    if (existing) {
      slates.set(`${def.type}:${def.name}`, existing);
      made.reused++;
      continue;
    }
    /* [BUILT 2026-12-27] Into its folder: Gear / Weapons, Features, Formulas / <school> (shelves.mjs). */
    const { shelf, ...data } = def;
    const folder = await itemFolder(shelf);
    toCreate.push(folder ? { ...data, folder } : data);
  }
  if (toCreate.length) {
    for (const doc of await Item.createDocuments(toCreate)) {
      slates.set(`${doc.type}:${doc.name}`, doc);
      made.slates++;
    }
  }
  note(`slates ready (${made.slates} new, ${made.reused} reused)`);

  /* Every name the catalogue has a picture for, which is also every name a stale document could
   * be carrying. Built from `slateDefs` rather than from content a second time, because these
   * have already been through `slateData` and that is where the path is decided. */
  made.pictures = await resyncArt(new Map(
    slateDefs.filter(d => d.img).map(d => [`${d.type}:${d.name}`, d.img])));
  if (made.pictures) note(`pictures restored to ${made.pictures} slates`);

  /* --- actors, with their slates embedded and their decks wired up --- */
  const buildActor = async (def, decks) => {
    const tag = `actor.${def.name}`;
    const existing = findExisting(game.actors, tag);
    if (existing) return existing;

    const embedded = [];
    for (const name of def.equipped ?? []) {
      const source = slates.get(`item:${name}`);
      if (!source) continue;
      embedded.push({ ...source.toObject(), system: { ...source.system.toObject(), equipped: true } });
    }
    for (const [type, names] of [["item", def.pack], ["feature", def.features]]) {
      for (const name of names ?? []) {
        const source = slates.get(`${type}:${name}`);
        if (source) embedded.push(source.toObject());
      }
    }

    /*
     * **One picture, both slots.** Foundry keeps a portrait on `Actor.img` and a map token on
     * `prototypeToken.texture.src`, and a creature wants the same file in each for the same reason
     * a deck back does: the thing on the map and the thing on the sheet are the same creature, and
     * two files is two things to draw and one to forget. A separate portrait is a field to add the
     * day somebody wants one, not a field to leave empty until then.
     */
    const art = artIn(def);
    const actor = await Actor.create({
      name: def.name,
      type: def.type,
      ...(art ? { img: art } : {}),
      system: { ...def.system, decks },
      items: embedded,
      // A creature is unlinked, so each token keeps its own health while sharing the type's
      // decks; a character is linked, so its token and its sheet are one actor (character-links.mjs).
      prototypeToken: {
        actorLink: def.type === "character", name: def.name, ...(art ? { texture: { src: art } } : {})
      },
      ...stamp(tag)
    });
    made.actors++;
    return actor;
  };

  /*
   * --- a creature, with the deck its capabilities earn
   *
   * **One deck per `kind`, built from the common pool rather than authored.** Each intent card
   * lists what a creature must be able to do (core-rules 9) and the creature draws the subset it
   * qualifies for -- so forty-seven creatures come out of twenty-seven cards, and a card added to
   * the pool joins every creature that already qualifies without anybody revisiting them.
   *
   * `kind` owns the deck and the intent, so **every variant has its own**: a Goblin Archer sharing
   * the spearman's `kind` would share its intent card, which is exactly the defect the pair in this
   * world had until today -- both drew *Throw Rock*.
   *
   * **The fate deck is shared across a creature's variants**, which is a reading of core-rules 6
   * rather than a shortcut: the rule exists so a hex on the goblins does not touch the ogre, and a
   * Goblin Archer is not an ogre. One per base; the intent is per kind.
   */
  const buildCreature = async creature => {
    const { decks, created } = await creatureDecks(creature.name, creature.system);
    made.decks += created;
    return buildActor(creature, decks);
  };

  /*
   * The goblin line, which is five creatures from one base: the spearman who was simulated, and
   * four deltas who were not. Everything else in `ROSTER` is built on demand through
   * `game.cardrpg.buildMonster`, because a starter world with forty-seven monsters in it is a
   * starter world nobody can find anything in.
   */
  const goblinLine = expandRoster(ROSTER.filter(r => r.system.kind === "goblin"), VARIANTS);
  for (const creature of goblinLine) await buildCreature(creature);
  note(`the goblin line: ${goblinLine.length} creatures`);

  /*
   * The skill side's three stacks. The discard is a `pile` like the action discard and is NOT
   * shuffled back by anything automatic: skill-rules 1 says it returns on a rest, which is the one
   * place the two sides differ in kind rather than in content.
   */
  const warriorSkills = await makeCards("Warrior Skills", "deck", "warrior-skills",
    expand(WARRIOR_SKILLS, def => skillCardData(def)), "skill");
  const warriorSkillHand = await makeCards("Warrior Skill Hand", "hand", "warrior-skill-hand");
  const warriorSkillDiscard = await makeCards("Warrior Skill Discard", "pile",
    "warrior-skill-discard");
  made.decks += 3;

  /*
   * **The GM's twist deck, which belongs to the world and not to a character.** Thirty cards of
   * eight kinds (skill-rules 4), and a discard beside it -- a `pile`, like every other discard, and
   * reshuffled when the deck runs out rather than on a rest, because the rules say *shuffle when the
   * deck runs out* and nothing else.
   */
  const twists = await makeCards("Twist Deck", "deck", "twist-deck",
    expand(TWISTS, def => twistCardData(def)), "twist", gmOnly());
  await makeCards("Twist Discard", "pile", "twist-discard", [], "", gmOnly());
  made.decks += 2;

  /*
   * **And the ritual twist deck, which is the other half of a price the world document stated.**
   *
   * Ritual Magic costs *"Time, and a recipe that can go wrong"* (specializations.md). Time is the
   * Progress track and had a system; *a recipe that can go wrong* had nothing, so the only thing
   * a failed ritual could do was draw a general twist -- and a general twist costs you attention,
   * a tool or some Health, none of which is the thing you are trying to undo pushing back.
   *
   * It is the GM's, like the twist deck, and it lives on the world rather than on a character for
   * the same reason: a ritual is run on whoever needs it, and the deck belongs to neither.
   */
  await makeCards("Ritual Twist Deck", "deck", "ritual-twist-deck",
    expand(RITUAL_TWISTS, def => twistCardData(def, "ritual")), "ritual", gmOnly());
  await makeCards("Ritual Twist Discard", "pile", "ritual-twist-discard", [], "", gmOnly());
  made.decks += 2;

  /*
   * **The critical deck, which belongs to nobody and is read by everybody.**
   *
   * No ownership and no back: both sides crit, so one deck serves the table, and it is turned
   * face up the instant a Critical lands. The twist decks are the GM's and locked; this is the
   * opposite kind of deck and is deliberately left open.
   */
  await makeCards("Critical Deck", "deck", "crit-deck",
    expand(CRIT_EFFECTS, def => critCardData(def)));
  await makeCards("Critical Discard", "pile", "crit-discard");
  made.decks += 2;

  /*
   * **The trap deck, on the same terms and for the same reason.**  **[BUILT 2026-12-03]**
   *
   * Open and unowned, because both sides walk into traps: a goblin stepping on *Set* draws from
   * these twelve faces too. No back, because it is turned over the instant a trap springs.
   */
  await makeCards("Trap Deck", "deck", "trap-deck",
    expand(TRAP_FACES, def => trapCardData(def)));
  await makeCards("Trap Discard", "pile", "trap-discard");
  made.decks += 2;

  await buildActor(WARRIOR, {
    action: warriorDeck.id,
    actionHand: warriorHand.id,
    actionDiscard: warriorDiscard.id,
    actionSpent: warriorSpent.id,
      quarantine: warriorQuarantine.id,
    fate: warriorFate.id,
    fateDiscard: warriorFateDiscard.id,
    skill: warriorSkills.id,
    skillHand: warriorSkillHand.id,
    skillDiscard: warriorSkillDiscard.id
  });

  /*
   * The hand-authored goblin deck and the two actors that shared it are gone: the line above builds
   * all five goblins from the pool, each with its own `kind` and therefore its own intent. The old
   * pair shared one deck, which is why both of them threw rocks.
   */

  note(`done: ${made.actors} actors, ${made.slates} slates, ${made.decks} decks`);
  if (resynced.rebuilt.length) {
    note(`decks brought in line with the content: ${resynced.rebuilt.join(", ")}`);
  }
  /*
   * **And the ones it would not touch, named.** A stack holding a different number of cards than
   * it was built with has a game in progress -- something is in a hand, a discard or a pile -- and
   * rebuilding it would leave that card orphaned. Saying which ones and why is the whole value of
   * refusing: *run it again outside combat* is actionable, silence is not.
   */
  if (resynced.held.length) {
    note(`decks left alone, cards still in play: ${resynced.held.join(", ")}`);
  }
  ui.notifications.info(
    `Card RPG: ${made.actors} actors and ${made.slates} slates created`
    + (made.pictures ? `, ${made.pictures} slates given their picture` : "")
    + (resynced.rebuilt.length ? `, ${resynced.rebuilt.length} decks updated` : "")
    + (resynced.held.length
      ? `. ${resynced.held.length} decks still have cards in play and were left alone -- `
        + "end the combat and run this again to update them"
      : ".")
    + ` Place goblins as unlinked tokens so they share one deck but keep their own health.`
  );

  /*
   * **And it hands the tally back**, copied rather than shared: `resynced` is module scope and the
   * next run clears it in place, so returning it directly would hand out a report that empties
   * itself. The settings button reads this to say what happened; the console notes above stay,
   * because a toast is not somewhere you can go back and look.
   */
  return {
    ...made,
    rebuilt: [...resynced.rebuilt],
    held: [...resynced.held],
    unchanged: [...resynced.unchanged]
  };
}

/* -------------------------------------------- */
/*  One character's own stacks                  */
/* -------------------------------------------- */

/**
 * **The ten stacks a character plays out of, built for a character that has none.**
 * [BUILT 2026-11-14]
 *
 * Nothing in the system made these except `createStarterContent`, and that builds them for ONE
 * actor: the pregenerated Starter Warrior, by name, from a hard-wired list of tags. Every other
 * character -- every character a GM has ever made in this system -- came into the world with ten
 * empty `DocumentIdField`s and no way to fill them that did not involve creating Cards documents
 * by hand and pasting their ids into a schema.
 *
 * What that looks like from the table is not *the decks are missing*. It is:
 *
 *   - **the skill deck is empty**, so every check improvises at value 0 with disadvantage
 *     (skill-rules 1), and the character's passive score silently falls back to the flat 2 an
 *     NPC uses;
 *   - **a menu node hands over nothing.** `grantCardChoice` opens with
 *     `if (!deck) return false`, before the dialog -- so *What You Favour* was accepted, the
 *     node was marked owned, and no card was ever offered. The level was spent on silence;
 *   - **the fate deck is empty**, so a draw has nothing to turn over.
 *
 * Three unrelated-looking faults, one missing step. The deck layer never assumed a character had
 * stacks -- `deckOf` warns and returns null, and every caller handles it -- so none of this
 * threw. It just quietly did nothing, which is the harder kind to find.
 *
 * **What goes in them.** The skill deck is the generic fifteen (skill-rules 1: *about 15 cards*,
 * and `starter-cards.md` is the stand-in until each Way has its own list), because a skill deck
 * is the one deck every character has regardless of Way -- an occupation deals two more into it
 * on top. The fate deck is the twenty faces. **The action deck starts empty**, and that is not an
 * oversight: a character's action cards come from their Way and their nodes, and a level-0
 * character has taken neither. The stack has to exist for the first grant to land in.
 *
 * Idempotent per slot rather than per actor, so a character missing one stack gets one stack. The
 * tag is the actor's id, which is what makes a rebuild find the same documents rather than make a
 * second set.
 *
 * Ownership is copied from the actor, because a player who cannot see their own deck cannot play
 * out of it -- and a Cards document does not inherit anything from the actor whose schema points
 * at it.
 */
export function buildCharacterDecks(actor) {
  if (!actor || actor.type !== "character") return Promise.resolve(0);
  /*
   * **One build per actor at a time.**  **[FIXED 2026-12-13]**
   *
   * `createActor` builds a new character's stacks from a hook nobody awaits, and a second caller
   * -- Character Repair, a third-landing setup, a live probe -- could start its own build while
   * that one was still making documents. Both read `system.decks` empty, the tag lookup in
   * `makeCards` found nothing yet, and two sets of ten stacks were made with the same names; the
   * last `actor.update` decided which set the character pointed at. A caller holding the other
   * set dealt into piles the character no longer read. Measured as the intermittent live failure
   * *the choice has no remaining card document*, one full run in three.
   *
   * So a second call waits for the first and reports that it made nothing itself.
   */
  const running = building.get(actor.id);
  if (running) return running.then(() => 0);
  const work = buildDecksOnce(actor).finally(() => building.delete(actor.id));
  building.set(actor.id, work);
  return work;
}

/** The builds in flight, by actor id: see `buildCharacterDecks`. */
const building = new Map();

async function buildDecksOnce(actor) {
  const have = actor.system?.decks ?? {};
  const ownership = foundry.utils.deepClone(actor.ownership ?? {});
  const tagOf = slot => `character.${actor.id}.${slot}`;

  /*
   * One description per slot: the stack's kind, what it is called, what it is built with and
   * which back it wears. A table rather than ten near-identical calls, because the thing that
   * goes wrong here is a slot spelled one way in the schema and another in the builder.
   */
  const plan = [
    { slot: "action", type: "deck", label: "Action Deck", back: "action" },
    { slot: "actionHand", type: "hand", label: "Hand" },
    { slot: "actionDiscard", type: "pile", label: "Discard" },
    { slot: "actionSpent", type: "pile", label: "Spent" },
    { slot: "quarantine", type: "pile", label: "Quarantine" },
    { slot: "fate", type: "deck", label: "Fate Deck", back: "fate",
      cards: () => fateCards(backOf("fate"), fateArt) },
    { slot: "fateDiscard", type: "pile", label: "Fate Discard" },
    { slot: "skill", type: "deck", label: "Skill Deck", back: "skill",
      cards: () => expand(WARRIOR_SKILLS, def => skillCardData(def)) },
    { slot: "skillHand", type: "hand", label: "Skill Hand" },
    { slot: "skillDiscard", type: "pile", label: "Skill Discard" }
  ];

  const decks = {};
  for (const step of plan) {
    /* A slot pointing at a stack somebody has since deleted is as empty as one that was never
     * filled, so the id is checked against the world rather than merely for being set. */
    if (have[step.slot] && game.cards.get(have[step.slot])) continue;
    const made = await makeCards(`${actor.name} \u2014 ${step.label}`, step.type,
      tagOf(step.slot), step.cards?.() ?? [], step.back ?? "", ownership);
    decks[step.slot] = made.id;
  }
  if (!Object.keys(decks).length) return 0;
  await actor.update({ system: { decks } });
  return Object.keys(decks).length;
}

/* -------------------------------------------- */
/*  One creature, on demand                     */
/* -------------------------------------------- */
/*  A creature's stacks                         */
/* -------------------------------------------- */

/**
 * **The five stacks a creature plays out of, found or made.**  **[BUILT 2026-11-23]**
 *
 * Keyed on `kind` and not on the actor, which is the rule rather than a saving: one deck per kind
 * and one fate deck per BASE, so five goblins share one set of intents and the goblin line shares
 * one fate deck -- *a hex on the goblins must not touch the ogre, and a Goblin Archer is not an
 * ogre* (core-rules 6). That is why this takes a creature's data rather than an actor: two goblins
 * ask for the same stacks and must be given the same ones.
 *
 * **A creature with no `kind` gets its own**, keyed on whatever id it is given. The schema's
 * initial for `kind` is the empty string, so a GM's homemade NPC has none -- and keying those on
 * the blank would have handed **every kindless creature in the world one shared fate deck**, which
 * is the one thing core-rules 6 is written to prevent.
 *
 * `created` is how many of the five did not already exist, so a caller counting what a setup run
 * produced counts the truth: five goblin variants ask for five intent decks and ONE fate deck
 * between them, and a flat five per creature would report eight stacks nobody made.
 *
 * @returns {Promise<{decks: object, intents: number, created: number}>}
 */
export async function creatureDecks(name, system = {}, fallbackKey = "") {
  const kind = system.kind || fallbackKey || name;
  /* The base a variant hangs off, for the shared fate deck. A kind the roster has never heard of
   * is its own base, which is right: nothing else can be a variant of it. */
  /* [RULED 2027-01-02] A tuned kind is its base's line as a variant is: a Veteran guard draws
   * from the Town Guard's fate deck (tune.mjs). */
  const tunedFrom = system.tuned?.base || "";
  const base = ROSTER.find(r => (VARIANTS[r.system.kind] ?? []).some(v => v.kind === kind))
    ?? ROSTER.find(r => r.system.kind === (tunedFrom || kind))
    ?? null;
  const baseKind = base?.system.kind ?? (tunedFrom || kind);
  const baseName = base?.name ?? name;

  const npcBack = backOf(`npc.${kind}`) || backOf("npc");
  const art = backOf(`npc.${kind}`) ? `npc.${kind}` : "npc";
  /* The signature rides along so `capsOf` can derive the capability from it (monsters.mjs). */
  /* A tuned kind draws the cards kept for the creature it was made from (monsters.mjs). */
  const cards = deckFor(system.capabilities ?? [], INTENTS, intentKind({ ...system, kind }, VARIANTS),
    { signature: system.signature?.condition ?? "" })
    .map(card => npcCardData(card, { kind, creature: name, back: npcBack }));

  const plan = [
    { slot: "action", type: "deck", called: `${name} \u2014 Intents`, tag: `${kind}.deck`,
      cards, back: art },
    { slot: "actionDiscard", type: "pile", called: `${name} \u2014 Discard`,
      tag: `${kind}.discard` },
    { slot: "intent", type: "pile", called: `${name} \u2014 Intent`, tag: `${kind}.intent` },
    { slot: "fate", type: "deck", called: `${baseName} \u2014 Fate Deck`, tag: `${baseKind}.fate`,
      cards: fateCards(backOf("fate"), fateArt), back: "fate" },
    { slot: "fateDiscard", type: "pile", called: `${baseName} \u2014 Fate Discard`,
      tag: `${baseKind}.fateDiscard` }
  ];

  const decks = {};
  let created = 0;
  for (const step of plan) {
    if (!findExisting(game.cards, step.tag)) created++;
    const made = await makeCards(step.called, step.type, step.tag, step.cards ?? [],
      step.back ?? "");
    decks[step.slot] = made.id;
  }
  return { decks, intents: cards.length, created };
}

/**
 * **Wire an existing creature up to them.**  **[FIXED 2026-11-23]**
 *
 * What that cost at the table is quiet and total. `drawFate` with no fate deck returns the value
 * it was handed, so a saving throw against that goblin was decided by its passive score alone with
 * **no card drawn, no reveal and nothing in chat**; `resolveWound` returns early with no discard
 * pile to put a Wound in, so dropping it to 0 drew no injury either. Three rules silently did not
 * apply, and the only trace was a `console.warn` nobody is looking at.
 *
 * **On `createActor`, for the reason the character hook is** (cardrpg.mjs): *does this creature
 * have a fate deck* has exactly one right answer and nobody should have to ask it.
 *
 * Idempotent per slot, like `buildCharacterDecks`: a creature missing one stack gets one stack,
 * and a creature built by `buildMonster` already has all five and is left alone.
 *
 * @returns {Promise<number>} how many slots were filled.
 */
export async function buildCreatureDecks(actor) {
  if (!actor || actor.type !== "npc") return 0;
  const have = actor.system?.decks ?? {};
  /* Asked BEFORE any stack is made, so a creature that needs nothing costs nothing: `makeCards`
   * resyncs what it finds, and resyncing five stacks to answer a question is work for nothing. */
  const missing = ["action", "actionDiscard", "intent", "fate", "fateDiscard"]
    .filter(slot => !(have[slot] && game.cards.get(have[slot])));
  if (!missing.length) return 0;

  const { decks } = await creatureDecks(actor.name, actor.system, actor.id);
  const wire = {};
  for (const slot of missing) wire[slot] = decks[slot];
  await actor.update({ system: { decks: wire } });
  return missing.length;
}

/**
 * Build any creature in the roster by name.
 *
 * **The starter world holds the goblin line and nothing else**, because forty-seven monsters in a
 * new world is a world nobody can find anything in -- and because most of them are not what the
 * next session needs. The roster is content either way; this is how one of it arrives.
 *
 * What it makes is what `createStarterContent` makes for a goblin: the natural weapon or gear the
 * creature carries, the intent deck its capabilities earn from the common pool, a discard, the
 * intent pile, and a fate deck shared with the rest of its base's variants (core-rules 6 -- the
 * rule is that a hex on the goblins must not touch the ogre, and a Goblin Archer is not an ogre).
 *
 * Idempotent, like everything in this file: asking twice returns the creature that exists.
 */
export async function buildMonster(name) {
  if (!game.user.isGM) {
    ui.notifications?.warn("Only the GM builds creatures.");
    return null;
  }
  const creature = expandRoster(ROSTER, VARIANTS).find(c => c.name === name);
  if (!creature) {
    const names = expandRoster(ROSTER, VARIANTS).map(c => c.name).join(", ");
    ui.notifications?.warn(`No creature called ${name}. The roster is: ${names}`);
    return null;
  }

  const existing = findExisting(game.actors, `actor.${creature.name}`);
  if (existing) return existing;

  /* Its gear, made once and reused: five mole men share one pick. */
  const slates = {};
  for (const gearName of creature.equipped ?? []) {
    /*
     * **ITEMS too, because a human NPC carries real gear.** A goblin has a Goblin Spear and a
     * troll has its fists, but a town guard has a Spear -- the same Spear a player can pick up
     * off it. Resolving only against the NPC lists meant a human could be given a longsword and
     * silently receive nothing, since the miss here is a `continue`. No name collides between
     * the three lists, and the suite pins that it stays that way.
     */
    const entry = contentEntry("item", gearName, { source: "npcGear" })
      ?? contentEntry("item", gearName, { source: "naturalWeapon" })
      ?? contentEntry("item", gearName, { source: "gear" });
    if (!entry) continue;
    const found = findExisting(game.items, `item.${gearName}`);
    if (found) { slates[gearName] = found; continue; }
    const folder = await itemFolder(shelfOf(entry));
    const data = starterSlate(entry, `item.${gearName}`);
    const [made] = await Item.createDocuments([folder ? { ...data, folder } : data]);
    slates[gearName] = made;
  }

  /*
   * **The five stacks, through the one routine that makes them.**  [MOVED 2026-11-23]
   *
   * It was written out here and nowhere else, which is why a creature that arrived by any other
   * road -- dragged out of the compendium -- got none of them. See `buildCreatureDecks`.
   */
  const { decks, intents } = await creatureDecks(creature.name, creature.system);

  const embedded = [];
  for (const gearName of creature.equipped ?? []) {
    const source = slates[gearName];
    if (!source) continue;
    embedded.push({
      ...source.toObject(),
      system: { ...source.system.toObject(), equipped: true }
    });
  }

  const actor = await Actor.create({
    name: creature.name,
    type: "npc",
    system: { ...creature.system, decks },
    items: embedded,
    /* [FIXED 2026-12-30] Its size, which the pack had and this did not: a built Dragon was one
     * square, and so was everything else the roster makes larger (core-rules 11). */
    prototypeToken: { actorLink: false, name: creature.name,
      ...((creature.size ?? 1) > 1 ? { width: creature.size, height: creature.size } : {}) },
    flags: { cardrpg: { [FLAG]: `actor.${creature.name}` } }
  });
  ui.notifications?.info(`${creature.name}: ${intents} intents, `
    + `Health ${creature.system.health.base}, speed ${creature.system.speed}.`);
  return actor;
}

/* -------------------------------------------- */
/*  Printed cards                               */
/* -------------------------------------------- */

/**
 * **What every printed card should be, by its type and name.**  **[RULED 2026-12-28]**
 *
 * Action, skill, twist, critical and trap cards, from the starter decks and the catalogue. One
 * definition per name, which the suite holds. Harm and intent cards are not here: each copy of
 * one carries who dealt it or which creature it belongs to, and content cannot say that.
 */
export function printedCards() {
  const printed = new Map();
  const add = data => { if (!printed.has(`${data.type}:${data.name}`)) printed.set(`${data.type}:${data.name}`, data); };
  for (const def of [...WARRIOR_DECK, ...SHADE_DECK, ...CASTER_DECK]) add(actionCardData(def));
  for (const entry of CATALOGUE) {
    if (entry.kind === "card") add(actionCardData(entry.definition));
    else if (entry.kind === "skill") add(skillCardData(entry.definition));
  }
  for (const def of ALL_SKILLS) add(skillCardData(def));
  for (const def of TWISTS) add(twistCardData(def));
  for (const def of RITUAL_TWISTS) add(twistCardData(def, "ritual"));
  for (const def of CRIT_EFFECTS) add(critCardData(def));
  for (const def of TRAP_FACES) add(trapCardData(def));
  return printed;
}

/**
 * **Overwrite every printed card in the world with what the system prints now.**
 * **[RULED 2026-12-28]**
 *
 * Wherever it is: a world deck, a character's own deck, a hand, a discard. A deck is brought in
 * line by rebuilding it, which waits while cards are out in play; this reaches the cards that are
 * out, so a release reaches a game in progress. What a card IS comes from content -- its rules,
 * its face and its back. Where it is, whether it is drawn, and whether it is turned sideways stay
 * as they are, because none of that is written here.
 *
 * Its rules are written whole, through the card's own data model, so a field the content no
 * longer prints goes back to its default rather than surviving from the old copy.
 *
 * @param {object} [options]
 * @param {Iterable<Cards>} [options.stacks]  which stacks to overwrite; every stack in the world
 * @returns {Promise<number>} how many cards changed
 */
export async function refreshPrintedCards({ stacks = game.cards } = {}) {
  const printed = printedCards();
  let refreshed = 0;
  for (const stack of stacks ?? []) {
    const updates = [];
    for (const card of stack.cards) {
      const want = printed.get(`${card.type}:${card.name}`);
      const Model = card.system?.constructor;
      if (!want || typeof Model !== "function") continue;
      const system = new Model(foundry.utils.deepClone(want.system)).toObject();
      const update = { _id: card.id, system };
      if (want.faces) update.faces = want.faces;
      if (want.back) update.back = want.back;
      if (want.img) update.img = want.img;
      /* Compared on what is written and nothing else, so a card already current is left alone. */
      const source = card.toObject();
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const changed = !same(source.system, system)
        || (want.faces && !same(source.faces.map(f => ({ name: f.name, img: f.img || "" })),
          want.faces.map(f => ({ name: f.name, img: f.img || "" }))))
        || (want.back && source.back?.img !== want.back.img)
        || (want.img && source.img !== want.img);
      if (changed) updates.push(update);
    }
    if (!updates.length) continue;
    /* Not merged: a rule the content dropped must not survive inside an object it no longer prints. */
    await stack.updateEmbeddedDocuments("Card", updates, { recursive: false });
    refreshed += updates.length;
  }
  return refreshed;
}

/* -------------------------------------------- */
/*  Discoverability                             */
/* -------------------------------------------- */

/**
 * **The same routine, on a button in the settings panel.**  [BUILT 2026-11-13]
 *
 * `createStarterContent` is how a world picks up a content change -- a deck that gained a card, a
 * back that got drawn, a picture that landed on a slate -- so it is wanted once per RELEASE and not
 * once per world. The two ways to run it were a console call and a macro made on first boot, and
 * the macro is deliberately never recreated once deleted (`setupMacroMade`, and that is right: a
 * deleted macro is a decision). A GM who updates the system three months later therefore has no
 * macro, no console habit, and no reason to guess at the name of an API.
 *
 * Settings is where a GM already looks for the things a world does to itself, so it goes there.
 *
 * **It asks first, and what it says is mostly what it will NOT do.** Re-running is safe -- nothing
 * stamped is duplicated, only an empty picture slot is filled -- but *safe* is a claim for a
 * sentence to make, not a verb for a button to imply. Both real caveats are named, because each
 * one is a thing a GM would otherwise discover by not noticing it:
 *
 *   - a deck with cards out in play is left alone, and
 *   - **a slate that already exists keeps the content it was born with.**
 *
 * The second is the one worth reading twice. `createStarterContent` finds an Item by its tag and
 * reuses it verbatim; only `img` is repaired, because art is derived from the name and the shelf
 * and so there is no edit of anybody's to lose. Wording, grants and tags are authored, so a
 * release that rewrites an item does not reach a world that already has it. Promising a rebuild
 * and quietly not doing that half would be worse than saying so.
 */
export async function rebuildWorldContent() {
  const { DialogV2 } = foundry.applications.api;
  if (!game.user.isGM) {
    ui.notifications.error("Only the GM can rebuild world content.");
    return;
  }

  const go = await DialogV2.confirm({
    window: { title: "Card RPG: Rebuild world content" },
    content:
      "<p>Builds whatever this world is missing and brings what it already has back in line with "
      + "the system’s content. Safe on a world you are playing in, and worth running after "
      + "every system update.</p>"
      + "<ul>"
      + "<li><strong>Nothing is duplicated.</strong> Everything this made before is marked, so a "
      + "second run finds it rather than making a second one.</li>"
      + "<li><strong>Every card already in the world is overwritten</strong> with what the system "
      + "prints now, wherever it is: a deck, a hand, a discard, a character’s own stacks. Where "
      + "it is and whether it is turned sideways stay as they are.</li>"
      + "<li><strong>Decks are brought back in line</strong> with the content, backs included. A "
      + "deck that has gained or lost a card while some are still out in a hand, a discard or a "
      + "pile keeps its count and is named afterwards — end the combat and run this again.</li>"
      + "<li><strong>Only an empty picture is filled in.</strong> One you chose by hand stays.</li>"
      + "<li><strong>An item, feature or spell that already exists keeps its text.</strong> Only "
      + "its picture is repaired, so wording changed in a release will not reach a world that "
      + "already has that slate.</li>"
      + "<li><strong>Every tuned kind is rebuilt</strong> from its base and its tunings, so a "
      + "correction to a base reaches the kinds tuned from it.</li>"
      + "</ul>"
      + "<p>Run it outside combat.</p>",
    yes: { label: "Rebuild", icon: "fa-solid fa-arrows-rotate" },
    no: { label: "Cancel" },
    /* The safe answer is the default, on a button whose own dialog lists two things it declines to
     * do. A stray Enter should not rebuild a world. */
    defaultYes: false
  });
  if (!go) return;

  const r = await createStarterContent();
  /* `createStarterContent` returns nothing when it refuses, and it has already said why. */
  if (!r) return;
  r.cards = await refreshPrintedCards();
  /* [RULED 2027-01-02] Tuned kinds, from their recipe. Loaded here because tune.mjs imports this
   * file for the stacks it makes. */
  const tuned = await (await import("./tune.mjs")).refreshTuned();
  r.tuned = tuned.rebuilt;
  r.untuned = tuned.missing;

  /*
   * **The report is a dialog and not only a toast**, because the one line a GM needs to act on is
   * the list of decks that were held: a toast is gone by the time they have finished reading it,
   * and *which* decks is the difference between knowing what to do and knowing something is off.
   */
  const counted = [
    ["Actors created", r.actors],
    ["Items, features and spells created", r.slates],
    ["Slates already here and reused", r.reused],
    ["Slates given the picture they were missing", r.pictures],
    ["Decks brought in line with the content", r.rebuilt.length],
    ["Cards overwritten with what the system prints now", r.cards],
    ["Tuned kinds rebuilt from their base", r.tuned]
  ].filter(([, n]) => n);
  await DialogV2.prompt({
    window: { title: "Card RPG: Rebuild world content" },
    content: "<ul>"
      + (counted.length
        ? counted.map(([label, n]) => `<li>${label}: <strong>${n}</strong></li>`).join("")
        : "<li>Nothing to do: this world already matches the content.</li>")
      + "</ul>"
      + (r.rebuilt.length ? `<p>Updated: ${r.rebuilt.join(", ")}.</p>` : "")
      + (r.untuned.length ? `<p><strong>Not rebuilt, because a tuning it names is gone:</strong> `
        + `${r.untuned.join(", ")}.</p>` : "")
      + (r.held.length
        ? "<p><strong>Left alone, because cards are still out in play:</strong> "
          + `${r.held.join(", ")}. End the combat and run this again to update them.</p>`
        : ""),
    ok: { label: "Close" }
  });
}

/**
 * **A settings menu is a class the panel instantiates**, so the button needs one even though it has
 * no window of its own: Foundry does `new type().render(true)` and nothing further with it, and
 * `registerMenu` checks that what it was handed really is an application. Overriding `render` is
 * the whole class -- there is a dialog to show and no form to fill in.
 *
 * **Returned from a function rather than declared**, because `extends` is evaluated on import and
 * this file is imported by the validator in bare Node, where there is no `foundry` global. It cost
 * one red test to find out. The settings panel asks for the class while the game is up, which is
 * the only moment the base class exists.
 */
export function rebuildContentMenu() {
  return class RebuildContentMenu extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = { id: "cardrpg-rebuild-content" };

    async render() {
      await rebuildWorldContent();
      return this;
    }
  };
}

/**
 * Leave a macro behind rather than making the GM remember a console call. Created once; if it is
 * deleted we take that as a decision and don't recreate it.
 */
export async function ensureSetupMacro() {
  if (!game.user.isGM) return;
  const tag = "macro.setup";
  if (findExisting(game.macros, tag)) return;
  if (game.settings.get("cardrpg", "setupMacroMade")) return;

  await Macro.create({
    name: "Card RPG: Create starter content",
    type: "script",
    scope: "global",
    command: "game.cardrpg.createStarterContent();",
    img: "icons/svg/card-hand.svg",
    ...stamp(tag)
  });
  await game.settings.set("cardrpg", "setupMacroMade", true);
  console.log("Card RPG | setup macro created");
}
