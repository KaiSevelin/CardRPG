/**
 * The levelling graph.
 *
 * The nodes are content ([content.mjs]{@link ./content.mjs}, `NODES`); this is the engine that
 * reads them. rules/leveling.md is the specification, and three of its claims are load-bearing
 * here:
 *
 *   9. Level, title, frontier and stat grants derive from owned node ids. Rewards that create,
 *      upgrade or retire documents have separate delivery records so they can be retried.
 *
 *   1. Eligibility is NOT adjacency. `after[]` is any-one-of, `all` makes it every-one-of, and an
 *      exclusive family closes its rivals for good. A pane that offered every node touching an
 *      owned one would offer level-ups the rules refuse.
 *
 *   3. The only thing that makes a frontier shrink is an exclusive group -- and what it closes is
 *      not only its rivals but everything reachable only through them. That is why `reachable`
 *      exists beside `frontier`: a player needs to see the difference between *not yet* and
 *      *never again*, and only the second is worth a confirmation.
 */

import { slatePath } from "./art.mjs";
import { treasure } from "./challenges/recipe-rules.mjs";
import {
  NODES, LANGUAGES, SHADE_POOL, STRENGTH_POOL, MIND_CARDS, FAITH_CARDS, WARRIOR_SKILLS,
  TACTICS, STRENGTH_TACTICS, MIND_TACTICS, FAITH_TACTICS
} from "./content.mjs";
import {
  CATALOGUE, SIGNATURES, TEACHINGS, contentDocument, contentEntry, contentEntryFor
} from "./catalogue.mjs";

export { SIGNATURES, TEACHINGS, SLATE_KINDS, teachingKind, slateFieldsOf, spellKindOf } from "./catalogue.mjs";
export const ALL_TACTICS = { ...TACTICS, ...STRENGTH_TACTICS, ...MIND_TACTICS, ...FAITH_TACTICS };
import {
  deckOf, allStacks, available, isIntruder, removeCard
} from "./decks.mjs";
import { addFateCards } from "./decks/fate.mjs";
/*
 * **One import from the resolver, and it is not a cycle.** `resolve.mjs` does not import this
 * module, so the dependency points one way -- unlike the deferred `import()` the deck module used
 * to carry, which was documented and was still a cycle. A prune that removes an injury has to take
 * the cards that injury dealt with it, and `liftInjury` is where that sentence already lives.
 */
import { liftInjury, bindTaintFor } from "./resolve.mjs";
/* The approach list, imported rather than reached through the global: `graphFaults` is called
 * by the offline validator, where Foundry's globals do not exist, and config.mjs fills this
 * object at module scope so an import is enough. */
import { CARDRPG } from "./config.mjs";
import { buildCharacterDecks } from "./setup.mjs";
import {
  localAdvancement, registerAdvancementHandlers, requestAdvancement
} from "./advancement.mjs";
import { withAdvancementLock } from "./advancement-lock.mjs";
import { hasRule, obedienceSlateName, giftSlateName } from "./rule-slates.mjs";
import { esc } from "./chat-result.mjs";
import { choiceField } from "./link-tips.mjs";
/* A cycle like the one with link-tips: titles.mjs reads the graph only when it is called. */
import { announceTitle } from "./titles.mjs";

export const ROOT = "root";

const byName = definitions => new Map(definitions.map(definition => [definition.name, definition]));
const definitionsFrom = entries => entries.map(({ definition }) => definition);

/** Ordered catalogue views for existing graph and handbook readers. */
export const POOL = byName(definitionsFrom(CATALOGUE.filter(entry => entry.kind === "card")));
export const SKILL_POOL = byName(definitionsFrom(CATALOGUE.filter(entry => entry.kind === "skill")));

/**
 * **The cards a node may offer a choice from, by pool.**  **[BUILT 2026-11-07]**
 *
 * The twin of `SPELLS_BY_SOURCE`, and it exists for the reason 4a of the levelling rules gives
 * for that one: *a pool larger than the nodes that draw on it is a menu nobody can order from.*
 * 4a measured that against the spell lists -- 147 formulas, three nodes a branch, 95 of them on no
 * node at all -- and settled that a node may name a **source** instead of a spell.
 *
 * The same section calls a named grant *the right shape for a card pool, where a Way's thirteen
 * cards meet about twenty pool nodes*, and that sentence has expired: the martial pools hold **35**
 * cards and **21 of them are on no node at all**. Six in ten. So the condition 4a was written for
 * now holds on the card side too, and the mechanism generalises rather than being invented again.
 *
 * A card's `pool` is what a spell's `source` is, so the map is the same two lines -- with two
 * differences that both come from a rule rather than from taste: the name a node writes is its own
 * **title**, and the **top rung of the cost ladder is not on a menu**. Both are explained below.
 *
 * The **common pool** has no menu, because a menu sits behind the title whose list it offers and
 * the common pool is nobody's title. Its four unplaced cards stay a named-grant gap.
 */
/*
 * **The source a node names is its own title**, which is the rule 4a already checks for the
 * schools: a menu sits directly behind the title whose list it offers, and the two strings have to
 * be the same string. A Way's title is `Shade` and `Warrior`, so those are the names here -- not
 * "Way of Shade", which reads better and would put the menu behind nothing.
 */
/*
 * **And the two magical Ways, which had no card list to put behind a title.**
 * **[BUILT 2026-11-26]**
 *
 * `Scholar` and `Sworn` are the Way-level titles, exactly as `Shade` and `Warrior` are, so the
 * two strings are the same string the rule above asks for. They could not be here before, because
 * Mind and Faith delivered spells and nothing else: a magician's deck was the starter Warrior's.
 */
export const CARD_SOURCES = {
  shade: "Shade", strength: "Warrior", mind: "Scholar", faith: "Sworn"
};

/**
 * **What the top rung of the cost ladder does to a menu, and why one card is not on one.**
 *
 * A spell menu limits itself. way-cards 1.4 makes **strength the slot cost**, so a caster offered a
 * strength-5 miracle on their first day can take it and cannot cast it -- the budget is the fence,
 * and `grantSpellChoice` sorts cheapest-first because of it.
 *
 * **A card has no such fence.** A card in the deck is playable the turn it is drawn, so a menu
 * offering a whole pool hands over its dearest card as readily as its cheapest. On the Shade and
 * common lists that is survivable: the dearest pay **Burn 1** or **Spent**, which way-cards 1.3
 * calls *a few per deck* and *at most 2 in a 16-card deck*. One card is not survivable, and it is
 * the one the ladder itself singles out: *Nothing Held Back* pays **Spent AND Burn**, the top
 * rung, which 1.3 reserves at **once in a deck**.
 *
 * So a menu offers every rung but the top one, and the top rung stays under a **named** grant where
 * the branch decides when it arrives. That is not a special case for one card -- it is the ladder's
 * own "once in a deck" read as a rule about who hands it over.
 */
export const topRung = card => [card?.costs?.primary, card?.costs?.secondary]
  .some(half => half?.spent && (half?.strain || half?.keepOne));

export const CARDS_BY_SOURCE = (() => {
  const out = new Map();
  for (const card of [...SHADE_POOL, ...STRENGTH_POOL, ...MIND_CARDS, ...FAITH_CARDS]) {
    const label = CARD_SOURCES[card.pool];
    if (!label || topRung(card)) continue;
    if (!out.has(label)) out.set(label, []);
    out.get(label).push(card);
  }
  for (const list of out.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return out;
})();

/**
 * **`sworn`: whichever god you serve.**  **[RULED 2026-12-13]** Ordination is open to all twelve
 * gods, so it cannot name a list; this source resolves against the character's own vows, every
 * `faith` node they hold. Asked with no character -- the graph's own check that a menu has
 * something in it -- it answers with every god's miracles, which is what it could ever offer.
 */
export const SWORN = "sworn";

/** The gods a character is sworn to, by the name their miracles are filed under. */
export function swornGods(owned) {
  return [...(owned ?? [])].map(id => GRAPH.get(id))
    .filter(node => node?.exclusive === "faith" && SPELLS_BY_SOURCE.has(node.name))
    .map(node => node.name);
}

/** What a menu offers, whichever kind of list it names. One question, one answer. */
export const choiceList = (source, owned = null) => {
  if (source === SWORN) {
    const gods = owned ? swornGods(owned)
      : [...GRAPH.values()].filter(n => n.exclusive === "faith" && SPELLS_BY_SOURCE.has(n.name))
        .map(n => n.name);
    const list = gods.flatMap(god => SPELLS_BY_SOURCE.get(god));
    return list.length ? list : null;
  }
  return SPELLS_BY_SOURCE.get(source) ?? CARDS_BY_SOURCE.get(source) ?? null;
};

export const SPELLS = byName(TEACHINGS.filter(teaching => contentEntryFor(teaching)?.kind === "spell"));

/**
 * Every formula and miracle, grouped by the school or god that may teach it.
 *
 * **A pool is a menu, and this is the menu.** way-cards 3 writes the minor-node content as pools
 * rather than as assignments -- *a pool is a set of cards the minor nodes along a branch draw
 * from* -- and for a card that was always enough, because a card pool is a dozen cards and a Way
 * has about twenty pool nodes to spend on them. A school's list is not like that: twelve schools
 * and twelve gods hold a hundred and forty-seven formulas between them, and a school branch has
 * three nodes. Naming one formula per node left ninety-five of them written down and unreachable.
 *
 * So a node may name a SOURCE instead of a spell, and the player picks. `source` is a plain string
 * on the content for exactly this reason (data/items.mjs): an add-on's thirteenth school indexes
 * itself here without a config edit.
 *
 * **Teachings, not formulas.** Tattoo Magic teaches seven things and not one of them is a formula,
 * and Asceticism's ladder ends in two renunciations you cannot prepare either -- so a menu built
 * from `SPELLS` would have shown one school as empty and another as missing its top two rungs.
 * What a school teaches is what it teaches; which document it arrives as is a question about gates.
 */
export const SPELLS_BY_SOURCE = (() => {
  const out = new Map();
  for (const spell of TEACHINGS) {
    if (!spell.source || treasure.includes(spell.name)) continue;
    if (!out.has(spell.source)) out.set(spell.source, []);
    out.get(spell.source).push(spell);
  }
  for (const list of out.values()) list.sort((a, b) => a.strength - b.strength
    || a.name.localeCompare(b.name));
  return out;
})();

/**
 * The nodes in play: core content, plus whatever a world has added or replaced.
 *
 * leveling.md 8 describes the graph as **assembled at runtime** from every installed source rather
 * than authored as one tree, and this is that assembly. `NODES` is the core array and never
 * changes; this is the list the engine actually reads, and `rebuildGraph` is the only thing that
 * replaces its contents.
 *
 * Mutated in place rather than reassigned, because every importer holds this binding: a module
 * that got the array at import time has to see the same array afterwards, or half the engine would
 * be answering questions about a graph nobody is playing on.
 */
export const LIVE_NODES = [...NODES];

/** Every node by id. */
export const GRAPH = new Map();

/**
 * Read forwards, stored backwards (leveling 8): a node names what it follows and nothing names its
 * successors, which is what lets an add-on hang a branch off core content without core knowing.
 * The forward index is therefore computed, never authored.
 */
export const SUCCESSORS = new Map();

/** Longest path from the root, which is what a layered layout and the sideways rule both want. */
export const DEPTH = new Map();

/**
 * The **cheapest legal route** to each node: the smallest set of nodes you must already own before
 * it becomes takeable. `REACH.get(id).size + 1` is the earliest level at which you can hold it.
 *
 * This is not `DEPTH`, and the difference is the whole of leveling.md 7. DEPTH is the longest path
 * from the root, which is what a layered layout wants -- every edge pointing forward, no title
 * drawn above its own trunk. REACH is what *level 6* means: six nodes owned, whatever route.
 *
 * They part company wherever a graph stops being a tree:
 *
 *   - a node reached by a **crossing** has a long route and a short one, and DEPTH takes the long
 *     one, so it overstates how early you can have it;
 *   - an **`all`** node needs *every* prerequisite, so its cheapest route is not its shallowest
 *     predecessor but the **union** of all of them. Assassin measured as a tier-2 title one level
 *     early until this existed, and that was the measurement being wrong rather than the content.
 */
export const REACH = new Map();

/* -------------------------------------------- */
/*  Assembling the graph                        */
/* -------------------------------------------- */

/**
 * Fill the four indexes from `LIVE_NODES`. Every map is cleared and refilled rather than replaced,
 * so the bindings every other module imported stay the ones being answered from.
 */
function reindex() {
  GRAPH.clear();
  for (const node of LIVE_NODES) GRAPH.set(node.id, node);

  SUCCESSORS.clear();
  for (const node of LIVE_NODES) SUCCESSORS.set(node.id, []);
  for (const node of LIVE_NODES) {
    for (const prereq of node.after ?? []) SUCCESSORS.get(prereq)?.push(node.id);
  }

  DEPTH.clear();
  const deep = id => {
    if (DEPTH.has(id)) return DEPTH.get(id);
    const after = GRAPH.get(id)?.after ?? [];
    /* Set before recursing, so a cycle in bad content returns rather than overflowing the stack --
     * `graphFaults` is what refuses it, and this must survive long enough to be told off. */
    DEPTH.set(id, 0);
    const d = after.length ? Math.max(...after.map(deep)) + 1 : 0;
    DEPTH.set(id, d);
    return d;
  };
  for (const node of LIVE_NODES) deep(node.id);

  REACH.clear();
  const cheapest = id => {
    if (REACH.has(id)) return REACH.get(id);
    const node = GRAPH.get(id);
    const after = node?.after ?? [];
    REACH.set(id, new Set());                       // cycle guard; `graphFaults` refuses cycles
    let out;
    if (!after.length) out = new Set();
    else if (node.all) {
      /* Every one of them, so the cost is the union of what each needs plus each itself. */
      out = new Set();
      for (const prereq of after) {
        for (const owned of cheapest(prereq)) out.add(owned);
        out.add(prereq);
      }
    } else {
      /* Any one of them, so the cheapest. */
      out = null;
      for (const prereq of after) {
        const via = new Set([...cheapest(prereq), prereq]);
        if (!out || via.size < out.size) out = via;
      }
    }
    REACH.set(id, out);
    return out;
  };
  for (const node of LIVE_NODES) cheapest(node.id);
}

reindex();

/**
 * What is wrong with a proposed set of nodes, as sentences.
 *
 * leveling.md 8 names both of these as the price of a graph assembled at runtime: *every
 * prerequisite must resolve and the whole thing must stay acyclic*. A third is the cost of letting
 * a world replace a node rather than only add one -- two nodes with one id is two different things
 * wearing a name an add-on depends on.
 *
 * Nothing is committed until this comes back empty, because a half-applied graph is worse than a
 * rejected one: a character derives everything from it.
 */
export function graphFaults(nodes) {
  const faults = [];
  const byId = new Map();
  for (const node of nodes) {
    if (!node?.id) { faults.push("a node with no id"); continue; }
    if (byId.has(node.id)) faults.push(`two nodes share the id ${node.id}`);
    byId.set(node.id, node);
  }
  for (const node of nodes) {
    for (const prereq of node.after ?? []) {
      if (!byId.has(prereq)) faults.push(`${node.id} follows ${prereq}, which does not exist`);
    }
  }
  /* Acyclic, by colouring: grey means "on the stack", which is what a back edge arrives at. */
  const colour = new Map();
  const walk = id => {
    if (colour.get(id) === "black") return;
    if (colour.get(id) === "grey") { faults.push(`${id} is in a cycle`); return; }
    colour.set(id, "grey");
    for (const prereq of byId.get(id)?.after ?? []) walk(prereq);
    colour.set(id, "black");
  };
  for (const node of nodes) walk(node.id);
  /*
   * A choice has to have something to choose from. A node naming a school nobody wrote is a node
   * that offers a player an empty list and spends their level doing it, which is worse than a node
   * that grants nothing: the level is gone either way and this one looked like a reward.
   */
  for (const node of nodes) {
    const from = node?.grants?.choose?.from;
    if (from && !choiceList(from)) {
      faults.push(`${node.id} offers a choice from ${from}, which has nothing in it`);
    }
    const grants = node?.grants ?? {};
    for (const kind of ["card", "skill", "spell", "feature", "item"]) {
      for (const name of [grants[kind]].flat()) {
        const label = kind === "skill" ? "approach card" : kind;
        if (name != null && !rewardEntry(kind, name)) faults.push(`${node.id} grants an unknown ${label}: ${name}`);
      }
    }
    /* A language the world does not have is a reward that reads as flavour and means nothing --
     * the same failure as a node granting a card nobody wrote, caught in the same place. */
    const tongue = node?.grants?.language;
    if (tongue && !LANGUAGE_NAMES.has(tongue)) {
      faults.push(`${node.id} teaches ${tongue}, which is not a language of Firma`);
    }
    /* An expertise or a mastery in an approach nobody has is a reward that can never apply, and
     * "any" is not one either: a wild card serves every approach, an expertise in one does not. */
    for (const key of ["expertise", "mastery"]) {
      const approach = node?.grants?.[key];
      if (!approach) continue;
      if (!(approach in CARDRPG.approaches) || approach === "any") {
        faults.push(`${node.id} grants ${key} in ${approach}, which is not an approach`);
      }
    }
  }
  return [...new Set(faults)];
}

/**
 * Assemble the graph from core content plus a world's own edits, and reindex.
 *
 * `added` replaces a node when it carries an id core already uses and adds one when it does not;
 * `removed` drops a core node. Both are refused outright if the result would not be a graph, and
 * the core array is never touched -- so a bad edit set is a message and not a broken world.
 *
 * @returns {string[]} the faults, empty when the rebuild was committed
 */
export function rebuildGraph({ added = [], removed = [] } = {}) {
  const merged = new Map(NODES.map(n => [n.id, n]));
  for (const id of removed) merged.delete(id);
  for (const node of added) merged.set(node.id, node);

  const next = [...merged.values()];
  const faults = graphFaults(next);
  if (faults.length) return faults;

  LIVE_NODES.length = 0;
  LIVE_NODES.push(...next);
  reindex();
  return [];
}

/**
 * The earliest level at which a node can be held: the nodes it needs plus itself, counting the
 * same way `levelOf` counts -- or the two numbers would never agree about the same character.
 *
 * **Not the root, and not a creation node.**  [FIXED 2026-11-14] It skipped the root alone, which
 * was the whole of the exception while the root was the only thing you could own without spending
 * a level. Origin and Occupation are `free` too (leveling 3: *the node is the level*, and these
 * are not levels), and the day a Way moved behind them every title in the game reported itself
 * **two levels deeper than a character could actually reach it** -- the Way's own trunk included.
 *
 * `levelOf` already read `free`; this did not. Two counters for one number, agreeing only while
 * nothing free sat on a path, which is exactly the shape of defect this project keeps digging out.
 */
export function levelFor(id) {
  const needs = REACH.get(id);
  if (!needs) return 1;
  const spent = [...needs].filter(n => n !== ROOT && !GRAPH.get(n)?.free).length;
  /* Itself, unless it is free too: an occupation is held at level 0 like the origin behind it. */
  return spent + (GRAPH.get(id)?.free ? 0 : 1);
}

/**
 * How many titles deep a node sits on its cheapest route: a Way root is 0, the titles off its trunk
 * are 1, theirs are 2. The unit section 7's consistency is measured in, because comparing a tier-2
 * title against a tier-1 one says nothing.
 */
export function tierOf(id) {
  return [...(REACH.get(id) ?? [])].filter(n => GRAPH.get(n)?.title).length;
}

/* -------------------------------------------- */
/*  What a character owns                       */
/* -------------------------------------------- */

/** The owned set, root included: everyone stands on the root and never stops owning it (§6). */
export function ownedIds(actor) {
  return new Set([ROOT, ...(actor?.system?.nodes ?? [])]);
}

/**
 * Nodes closed for good, with the family/creed rule of §3: taking a node closes every node of the
 * same family with a *different* creed. A flat group is the special case where each node's creed is
 * its own, so this one rule describes both.
 */
export function closedIds(owned) {
  const sworn = new Map();            // family -> the creed this character is sworn to
  for (const id of owned) {
    const node = GRAPH.get(id);
    if (node?.exclusive) sworn.set(node.exclusive, node.creed ?? node.id);
  }
  const closed = new Set();
  if (!sworn.size) return closed;
  for (const node of LIVE_NODES) {
    if (!node.exclusive || !sworn.has(node.exclusive)) continue;
    if ((node.creed ?? node.id) !== sworn.get(node.exclusive)) closed.add(node.id);
  }
  return closed;
}

/**
 * Still possible, ever: everything a character could reach from here if they spent every level on
 * it. Anything outside this set is closed for good -- either closed directly, or reachable only
 * through something that is, which §3 says goes with it.
 */
export function reachable(owned, closed = closedIds(owned)) {
  const live = new Set(owned);
  let grew = true;
  while (grew) {
    grew = false;
    for (const node of LIVE_NODES) {
      if (live.has(node.id) || closed.has(node.id)) continue;
      if (satisfied(node, live)) { live.add(node.id); grew = true; }
    }
  }
  return live;
}

/** Whether a node's prerequisites are met by a set: any one of them, or all when `all` is set. */
function satisfied(node, have) {
  const after = node.after ?? [];
  if (!after.length) return false;                      // only the root, and that is owned already
  return node.all ? after.every(p => have.has(p)) : after.some(p => have.has(p));
}

/**
 * Can this node be taken *now*? Not "is it next to something I own" -- `after[]` and the exclusive
 * groups are the rule, and this function is the only place that decides. The pane and the accept
 * path both call it, so a node the pane offers is a node the engine will accept.
 */
export function canTake(id, owned, closed = closedIds(owned), actor = null) {
  if (owned.has(id) || closed.has(id)) return false;
  const node = GRAPH.get(id);
  return !!node && satisfied(node, owned) && !nothingToRemove(id, actor);
}

/**
 * **A node that would remove something, when there is nothing to remove.**  **[BUILT 2026-12-11]**
 *
 * Way of Oblivion is twenty prunes and nothing else (leveling 6a), so it is the one place in the
 * graph where a node can be reachable and still worth nothing: a card prune on a deck already at
 * its floor, an injury prune with no injury to lift. Such a node is refused rather than offered,
 * because taking it would spend a level on a notification.
 *
 * **Only with an actor.** Without one this answers *no*, and the graph stays a pure function of
 * the owned ids -- which is what the validator, the careers export and every shape check rely on.
 * The pane and the accept path pass the character, so a node the pane offers is still a node the
 * engine will accept.
 */
export function nothingToRemove(id, actor) {
  const needs = GRAPH.get(id)?.needs;
  if (!needs || !actor) return false;
  const reach = prunable(actor);
  if (needs === "injury") return !reach.injuries.length;
  return reach.floored && !reach.intruders.length && !reach.skillCards.length;
}

/** Every node takeable this level: the frontier of §3. */
export function frontier(owned, closed = closedIds(owned), actor = null) {
  return LIVE_NODES.filter(n => canTake(n.id, owned, closed, actor)).map(n => n.id);
}

/**
 * Four states, which is what the pane paints. Three of them are not "available": a node may be
 * owned, takeable now, possible later, or closed for good -- and only the last is irreversible,
 * so only the last is worth stopping a player over.
 */
export function stateOf(id, owned, closed = closedIds(owned), live = null, actor = null) {
  if (owned.has(id)) return "owned";
  if (closed.has(id)) return "closed";
  /* Reachable but with nothing to remove is LATER, not closed: it opens again the moment a card
   * comes in or an injury is taken, which no closed node ever does. */
  if (canTake(id, owned, closed)) return nothingToRemove(id, actor) ? "later" : "available";
  return (live ?? reachable(owned, closed)).has(id) ? "later" : "closed";
}

/* -------------------------------------------- */
/*  What owning them means                      */
/* -------------------------------------------- */

/**
 * **Level is the number of nodes you own that cost one.**  (§7, and `free` since 2026-11-13.)
 *
 * `free` is the exception and it is deliberately narrow: it marks a node taken AT CREATION rather
 * than one that is cheap. Nothing in the graph may be both free and reachable by spending a level,
 * which is what keeps §3 honest -- and the suite checks that every free node hangs off Birth.
 */
export function levelOf(owned) {
  return [...owned].filter(id => id !== ROOT && !GRAPH.get(id)?.free).length;
}

/**
 * **Every title you hold, in the order you took them.**  **[RULED 2026-12-31]**
 *
 * A specialization node is a node like any other: what it grants, it grants for good, and that
 * includes the name. So a character is every title they have taken -- a Cutpurse who went on to
 * Acrobat is both -- and the order is `system.nodes`', which is the order they were taken in. This
 * used to be the *deepest* title alone, with a tie-break for the gods of one depth; there is no
 * longer anything to break a tie between.
 */
export function titlesOf(owned) {
  const out = [];
  for (const id of owned ?? []) {
    const node = GRAPH.get(id);
    if (node?.title && !out.includes(node.title)) out.push(node.title);
  }
  return out;
}

/** The titles as one line for a header, or null for somebody who has none yet. */
export function titleOf(owned) {
  return titlesOf(owned).join(" \u00b7 ") || null;
}

/** Every titled node owned, in the order taken: each one's Tactic is the character's. */
function titledNodes(owned) {
  return [...(owned ?? [])].map(id => GRAPH.get(id)).filter(node => node?.title);
}

/**
 * **Your Tactics: one from every title you hold.**  **[RULED 2026-12-31]**
 *
 * A Tactic is the title's own feature and stays with the title, the way every node's grants stay:
 * nothing replaces it and nothing takes it back. Two Tactics that do the same thing do it once,
 * because none of them is a number (way-cards 2.5, rule 2) -- the group concept caps what adds, and
 * nothing here adds. Each slate is kept on the sheet by `projectedSlatesOf`.
 */
/**
 * **The element this character is sworn to**, or "" -- the `creed` of the one `element` node they
 * own.  **[RULED 2026-12-13]** Exclusive, so there is at most one.
 */
export function elementOf(owned) {
  for (const id of owned ?? []) {
    const node = GRAPH.get(id);
    if (node?.exclusive === "element") return node.creed ?? "";
  }
  return "";
}

/**
 * **The kinds of item a character's nodes refuse**, as `{ tag: who }`.  **[RULED 2026-12-13]**
 * A Duellist carries no shield: it may sit in a pack, never in a hand. `who` is the title that
 * says so, because the refusal is spoken in its name.
 */
export function refusedTagsOf(owned) {
  const out = {};
  for (const id of owned ?? []) {
    const node = GRAPH.get(id);
    for (const tag of node?.refuses ?? []) out[tag] ??= node.title || node.name;
  }
  return out;
}

export function tacticsOf(owned) {
  return titledNodes(owned).filter(node => node.tactic)
    .map(node => ({ name: node.tactic, text: ALL_TACTICS[node.tactic] ?? "", from: node.title,
      immune: [...(node.tacticGrants?.immune ?? [])] }));
}

export const SLATES = byName(SIGNATURES);
export const GEAR = byName(definitionsFrom(CATALOGUE.filter(entry =>
  entry.source === "gear" || entry.source === "ritual")));
export const TEACHINGS_BY_NAME = byName(TEACHINGS);

/** The nine, by name, so a node teaching a tongue nobody speaks is a fault and not a typo. */
export const LANGUAGE_NAMES = new Set(LANGUAGES.map(l => l.name));

/** And the nine themselves, so the node editor can offer them with the world's own gloss. */
export { LANGUAGES };

/** The Ways a character has set foot in, which is derived rather than chosen on a sheet. */
export function waysOf(owned) {
  return [...owned].filter(id => GRAPH.get(id)?.after?.includes(ROOT));
}

/**
 * What the owned nodes add up to. The numeric keys deliberately match the accumulator
 * `CharacterData.prepareDerivedData` already uses for features and worn items, so a node granting
 * Health is summed by the same line that sums a ring granting Health, and nothing is stored.
 */
export function grantsOf(owned) {
  const out = {
    health: 0, focus: 0, stamina: 0, handSize: 0, skillHandSize: 0, carry: 0, spellSlots: 0, restTokens: 0,
    skillTags: [], trainings: [], knowHow: [], languages: [], recipes: [], cards: [], features: [], spells: [], prunes: 0,
    injuryPrunes: 0,
    /*
     * The two steps a skill card can climb (skill-rules 8). **Expertise is a question and mastery
     * is a number**, which is why they are kept apart: an expertise asks the player which card to
     * raise, the way a prune asks which to drop, and a mastery is read off the owned set every
     * time a passive is computed.
     */
    expertise: [], masteries: [],
    /*
     * The two rules a node can set aside. Both are casting rules and both are binary: a god whose
     * symbol is the weapon in your hand, and two schools whose Tactic is that their magic is not
     * held or spoken at all.
     */
    freehandCast: false,
    castsSilenced: false,
    /*
     * **And the ground a character simply does not feel.**  [2026-11-16] Ground phase 4.
     *
     * A list rather than a flag because there are five properties and a node might set aside any
     * of them: the Burglar is *through the window* and the Ironclad is *immovable*, and both of
     * them mean difficult ground specifically. A second node naming a second property needs no
     * code here, which is the whole reason it is not `ignoresDifficult`.
     */
    ignoresGround: [],
    /* **A reaction a Tactic hands you** (ruled 2026-12-13): the Archer's Overwatch. Keys of
     * `CARDRPG.reactions`, paid like any reaction (see `reactionsFor`). */
    reactions: [],
    /* **The conditions a Tactic keeps off you** (ruled 2026-12-27): The Empty Cell's load states. */
    immune: [],
    /* **The Firing Step** (ruled 2026-12-27): ranged attacks with no ranged-in-melee penalty. */
    pointBlank: false,
    /* **Something Is Always Listening** (ruled 2026-12-27): how near an Invisible enemy may be and
     * still be targeted, in squares. 0 is not at all. */
    seesInvisible: 0,
    /*
     * **And whether forced movement moves them at all.**  [2026-11-16] The other half of the
     * Ironclad's *Immovable*, and the half that waited on a primitive: *forced movement never
     * moves you.* A flag rather than a list because there is one kind of being shoved.
     */
    immovable: false,
    /* **[BUILT 2026-12-30] The Tactics the engine plays by name** (`CARDRPG.tacticRules`). */
    rules: [],
    /* [RULED 2026-12-29] Three Tactics the engine plays: The Crowd Wants Blood (Parry and Block on
     * any hit from an adjacent enemy), Never Where You Looked (a miss leaves the attacker
     * Off-Balance) and The Drum Does Not Stop (no Defend half, no Block, no Parry). */
    anyHitReacts: false,
    missOpens: false,
    /* The sources a character has been offered a choice from, which is not the same as what they
     * chose: the spell itself is a document and is counted by the book, not by this. */
    choices: [],
    /*
     * The one thing a node can do that is not addition. Every other grant raises a number; The
     * First's Obedience says *your spell slots are capped at 3, for ever* -- which is why that god
     * has no strength-4 and no strength-5 miracle (way-cards 3.5). `null` is no cap, and two caps
     * take the lower, because an obedience is not negotiated down by taking another one.
     */
    slotCap: null,
    /*
     * **How far the slot budget may climb, raised by casting titles.**  **[RULED 2026-12-12]**
     * Slots add up across Ways, and a character who walked every slot node reached fifteen: three
     * books at once. So the budget has a ceiling of its own, `CARDRPG.defaults.spellSlotLimit` plus one for
     * every title in a casting Way (Mind, Faith, and the Half-mage), each carrying `slotLimit: 1`.
     */
    slotLimit: 0
  };
  for (const id of owned) {
    const g = GRAPH.get(id)?.grants;
    if (!g) continue;
    for (const key of ["health", "focus", "stamina", "handSize", "skillHandSize", "carry", "spellSlots",
      "restTokens", "slotLimit"]) {
      out[key] += g[key] ?? 0;
    }
    out.prunes += g.prune ?? 0;
    out.injuryPrunes += g.pruneInjury ?? 0;
    if (g.recipe) out.recipes.push(g.recipe);
    if (typeof g.item === "string" && g.item.startsWith("Recipe: ")) out.recipes.push(g.item.slice(8));
    if (g.skillTag) out.skillTags.push(g.skillTag);
    if (!id.startsWith("background.") && ["Demonic Lore","Copy Recipe","Craftsmanship","Artistry","Performance","Scholarship"].includes(g.knowHow))
      out.skillTags.push(g.knowHow);
    if (g.knowHow) out.knowHow.push(g.knowHow);
    if (g.language) out.languages.push(g.language);
    if (g.expertise) out.expertise.push(g.expertise);
    if (g.mastery) out.masteries.push(g.mastery);
    /* A list or one name, as `nodeRewards` reads them: the Duellist hands over two cards. */
    if (g.card) out.cards.push(...[g.card].flat());
    if (g.feature) out.features.push(...[g.feature].flat());
    if (g.spell) out.spells.push(...[g.spell].flat());
    if (g.choose?.from) out.choices.push(g.choose.from);
    /*
     * **The one gift that is a rule rather than a number.** Vax's club is his holy symbol,
     * which in the engine means his miracles do not want the empty hand every other prepared
     * spell wants. The prose says so on the node for the player; this is the half a resolver
     * can read.
     */
    setAside(out, g);
    if (g.caps?.spellSlots !== undefined) {
      out.slotCap = out.slotCap === null
        ? g.caps.spellSlots
        : Math.min(out.slotCap, g.caps.spellSlots);
    }
  }
  /*
   * **Every title's Tactic rule, as every node's grants are.**  **[RULED 2026-12-31]**
   *
   * The rules a Tactic plays are `tacticGrants` on the title's node. They were read off the deepest
   * title alone (ruled 2026-12-12), so a deeper title took the old Tactic's rule away with it. A
   * specialization node is a node like any other now, so each title you hold keeps its rule: an
   * Ironclad who went on to Berserker is Immovable and Forward Only both.
   */
  for (const node of titledNodes(owned)) setAside(out, node.tacticGrants ?? {});
  return out;
}

/** The rules a grant sets aside, added to what is already set aside. */
function setAside(out, g) {
  if (g.freehandCast) out.freehandCast = true;
  if (g.castsSilenced) out.castsSilenced = true;
  if (g.immovable) out.immovable = true;
  if (g.pointBlank) out.pointBlank = true;
  if (g.anyHitReacts) out.anyHitReacts = true;
  if (g.missOpens) out.missOpens = true;
  if (g.seesInvisible) out.seesInvisible = Math.max(out.seesInvisible, g.seesInvisible);
  for (const key of [g.immune ?? []].flat()) {
    if (!out.immune.includes(key)) out.immune.push(key);
  }
  for (const key of [g.reaction ?? []].flat()) {
    if (!out.reactions.includes(key)) out.reactions.push(key);
  }
  for (const key of [g.ignoresGround ?? []].flat()) {
    if (!out.ignoresGround.includes(key)) out.ignoresGround.push(key);
  }
  for (const key of [g.rules ?? []].flat()) {
    if (!out.rules.includes(key)) out.rules.push(key);
  }
}

/**
 * The standing terms a character lives under: one per god sworn to.
 *
 * **Every god's, as every title's Tactic is** (ruled 2026-12-31): a devotee of two of The Five pays
 * both, as they hold both Tactics. Both are derived from the owned nodes, which is what lets
 * `projectedSlatesOf` keep their slates in step with them.
 *
 * `gift` is there only for the four gods who are alone in their religion. A religion of one must be
 * worth it (specializations.md), so each lone god bends a rule the other eleven obey, and the gift
 * is printed beside the obedience because they are the two halves of one bargain.
 */
export function termsOf(owned) {
  const out = [];
  for (const id of owned) {
    const node = GRAPH.get(id);
    if (!node?.obedience) continue;
    out.push({ god: node.title ?? node.name, obedience: node.obedience, gift: node.gift ?? "" });
  }
  return out;
}

/* -------------------------------------------- */
/*  The slates a character's nodes keep         */
/* -------------------------------------------- */

/**
 * **Every Obedience, every gift and the Tactic, as the feature slates that show them.**
 * **[RULED 2026-12-27]**
 *
 * What changes a card should be something on the sheet, so these are slates and not a line in the
 * header. The node stays the source: this is pure, and `syncProjectedSlates` makes the sheet match
 * it. Each entry is `{ key, name, text, rule }`; `key` is the slate's `grantedBy` and names the
 * node and the half of it, so a renounced vow or a superseded Tactic is found and taken back.
 * `rule` is what the engine reads (`CARDRPG.slateRules`), and only the vows the engine keeps carry
 * one; the rest are their text.
 */
export function projectedSlatesOf(owned) {
  const out = [];
  for (const id of owned ?? []) {
    const node = GRAPH.get(id);
    if (!node?.obedience) continue;
    out.push({ key: `${id}:obedience`, name: obedienceSlateName(node), text: node.obedience,
      rule: node.obedienceRule ?? "" });
    if (node.gift) {
      out.push({ key: `${id}:gift`, name: giftSlateName(node), text: node.gift,
        rule: node.giftRule ?? "" });
    }
  }
  /* [RULED 2026-12-31] One Tactic slate for every title held, each kept by its own title's node. */
  for (const node of titledNodes(owned)) {
    if (!node.tactic) continue;
    out.push({ key: `${node.id}:tactic`, name: node.tactic, text: ALL_TACTICS[node.tactic] ?? "", rule: "" });
  }
  return out;
}

/** One reconciliation at a time per actor, so the hook and an explicit call never both create. */
const projecting = new Map();

/**
 * **Make the sheet's kept slates match the nodes.**  Creates what the nodes keep and the sheet
 * lacks, rewrites one whose node now reads differently, and takes back one whose node is gone --
 * and touches nothing else: a slate without `grantedBy` is somebody's own. Idempotent and
 * serialised per actor, so calling it again is always safe; it resolves once the sheet matches.
 */
export function syncProjectedSlates(actor) {
  if (actor?.type !== "character" || !actor.items) return Promise.resolve(false);
  const key = actor.uuid ?? actor.id;
  const run = (projecting.get(key) ?? Promise.resolve())
    .catch(() => null)
    .then(() => reconcileProjected(actor));
  projecting.set(key, run);
  return run.finally(() => { if (projecting.get(key) === run) projecting.delete(key); });
}

async function reconcileProjected(actor) {
  const wanted = new Map(projectedSlatesOf(ownedIds(actor)).map(entry => [entry.key, entry]));
  const held = actor.items.filter(item => item.type === "feature" && item.system?.grantedBy);
  const seen = new Set();
  const stale = [];
  const updates = [];
  for (const item of held) {
    const want = wanted.get(item.system.grantedBy);
    if (!want || seen.has(want.key)) { stale.push(item.id); continue; }
    seen.add(want.key);
    /* The picture is the art shelf's, by name (`features/vows`, `features/tactics`). */
    const img = slatePath("feature", want.name);
    if (item.name !== want.name || item.system.text !== want.text || item.system.rule !== want.rule
      || (img && item.img !== img)) {
      updates.push({ _id: item.id, name: want.name, "system.text": want.text, "system.rule": want.rule,
        ...(img ? { img } : {}) });
    }
  }
  const create = [...wanted.values()].filter(want => !seen.has(want.key)).map(want => {
    const img = slatePath("feature", want.name);
    return { type: "feature", name: want.name, ...(img ? { img } : {}),
      system: { text: want.text, rule: want.rule, grantedBy: want.key } };
  });
  if (stale.length) await actor.deleteEmbeddedDocuments("Item", stale);
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  if (create.length) await actor.createEmbeddedDocuments("Item", create);
  return !!(stale.length || updates.length || create.length);
}

/**
 * **Who keeps the slates in step**: the active GM, or with none the user who made the change, so
 * one client writes and two never race to create the same slate.
 */
function projects(userId) {
  return !!(game.users?.activeGM ?? game.users?.get(userId))?.isSelf;
}

export function registerProjectionHooks() {
  Hooks.on("updateActor", (actor, changes, options, userId) => {
    if (foundry.utils.hasProperty(changes, "system.nodes") && projects(userId)) syncProjectedSlates(actor);
  });
  Hooks.on("createActor", (actor, options, userId) => {
    if (projects(userId)) syncProjectedSlates(actor);
  });
  /* A world from before the slates, or a node edited while nobody was there to keep step. */
  Hooks.once("ready", () => {
    if (!game.users?.activeGM?.isSelf) return;
    for (const actor of game.actors ?? []) syncProjectedSlates(actor);
  });
}

/* -------------------------------------------- */
/*  Reading a node out loud                     */
/* -------------------------------------------- */

/**
 * How a grant reads on the pane: one line each, in the order §4 lists the reward kinds.
 *
 * **[BUILT 2026-12-29] With `links`, each line also says what it names**, as `{ text, label, refs }`
 * where a ref is `{ kind, name }`: the pane hangs a tooltip on every card, feature, item, skill
 * card, know-how and language it prints, so a player reads what *Steady* is without leaving it.
 */
export function describeGrants(node, { links = false } = {}) {
  const g = node?.grants ?? {};
  const lines = [];
  const ref = (label, kind, names, text) => {
    const list = [names].flat().filter(Boolean);
    if (!list.length) return;
    lines.push({ text: text ?? `${label}: ${list.join(", ")}`, label, refs: list.map(name => ({ kind, name })) });
  };
  /*
   * **The sign is the value's, not a literal.**  **[2026-11-12]**
   *
   * This printed `+${g[key]}`, so *Fury* -- the first node in the game that charges for what it
   * gives -- would have offered the player **Stamina +-1** in the one dialog that tells them what
   * a level buys. The same literal was in the handbook's generator and is fixed there too.
   */
  const number = (key, label) => {
    if (g[key]) lines.push(`${label} ${g[key] < 0 ? "" : "+"}${g[key]}`);
  };
  ref(game.i18n.localize("CARDRPG.Level.Card"), "card", g.card);
  ref(game.i18n.localize("CARDRPG.Level.Feature"), "feature", g.feature);
  ref(game.i18n.localize("CARDRPG.Level.Spell"), "spell", g.spell);
  /*
   * **Gear and skill cards, which this panel has never named.**  [FIXED 2026-11-14] Twenty-one
   * nodes grant an item and twelve grant skill cards, and the one window whose job is to say what
   * a level buys listed neither. A player taking Street Urchin was told *Feature: Light Step,
   * Training: lockpicks* and not that it also hands over the lockpicks.
   */
  for (const name of [g.item ?? []].flat()) ref(game.i18n.localize("CARDRPG.Level.Item"), "item", name);
  for (const name of [g.skill ?? []].flat()) ref(game.i18n.localize("CARDRPG.Level.Skill"), "skill", name);
  if (g.gold) lines.push(game.i18n.format("CARDRPG.Level.Gold", { n: g.gold }));
  if (g.choose?.from) {
    lines.push(g.choose.from === SWORN
      ? game.i18n.localize("CARDRPG.Level.ChooseSworn")
      : game.i18n.format(CARDS_BY_SOURCE.has(g.choose.from)
        ? "CARDRPG.Level.ChooseCard" : "CARDRPG.Level.Choose", {
        source: g.choose.from, n: choiceList(g.choose.from)?.length ?? 0
      }));
  }
  ref("Recipe", "recipe", g.recipe);
  ref("Skill tag", "skillTag", g.skillTag, g.skillTag ? "Skill tag · " + g.skillTag : undefined);
  ref(game.i18n.localize("CARDRPG.Level.KnowHow"), "knowHow", g.knowHow);
  ref(game.i18n.localize("CARDRPG.Level.Language"), "language", g.language);
  for (const key of [g.expertise,g.mastery]) {
    if (key) lines.push(key[0].toUpperCase()+key.slice(1)+" Mastery (+1)");
  }
  number("health", game.i18n.localize("CARDRPG.Health"));
  number("focus", "Focus");
  number("stamina", game.i18n.localize("CARDRPG.Stamina"));
  number("handSize", game.i18n.localize("CARDRPG.HandSize"));
  number("skillHandSize", game.i18n.localize("CARDRPG.SkillHandSize"));
  number("carry", game.i18n.localize("CARDRPG.Carry"));
  number("spellSlots", game.i18n.localize("CARDRPG.SpellSlots"));
  /* [2026-12-29] What every casting title raises, Scholar and Sworn included (way-cards 1.4). */
  number("slotLimit", game.i18n.localize("CARDRPG.Level.SlotLimit"));
  number("restTokens", game.i18n.localize("CARDRPG.RestTokens"));
  if (g.prune) lines.push(game.i18n.localize("CARDRPG.Level.Prune"));
  if (g.pruneInjury) lines.push(game.i18n.localize("CARDRPG.Level.PruneInjury"));
  if (g.pruneTo) lines.push(game.i18n.format("CARDRPG.Level.Vow", { size: g.pruneTo }));
  for (const special of [g.fate ?? []].flat()) {
    lines.push(game.i18n.format("CARDRPG.Level.Fate",
      { card: game.i18n.localize(CARDRPG.fateSpecials[special]?.label ?? special) }));
  }
  return links ? lines.map(line => typeof line === "string" ? { text: line, refs: [] } : line)
    : lines.map(line => typeof line === "string" ? line : line.text);
}

/**
 * **What taking this node would shut.** An exclusive node is the one irreversible level-up in the
 * game, so accept-or-cancel is not enough on its own: the player is told what they are giving up
 * before they give it up, not afterwards.
 *
 * **Ids, and `wouldClose` names them.**  [SPLIT 2026-11-14] This returned names, because the only
 * reader was a sentence in a panel. The map lights them now -- a list of fifty-six names beside a
 * graph that knows exactly where all fifty-six are is the wrong form for the question -- and a
 * highlighter needs ids. One computation with two readings rather than two walks of the graph
 * that could disagree about what *shut* means.
 */
export function wouldCloseIds(id, owned) {
  const node = GRAPH.get(id);
  if (!node?.exclusive) return [];
  const after = new Set([...owned, id]);
  const stillLive = reachable(after, closedIds(after));
  return LIVE_NODES
    .filter(n => !after.has(n.id) && !stillLive.has(n.id) && reachable(owned).has(n.id))
    .map(n => n.id);
}

/** The same answer in the words a panel prints. */
export function wouldClose(id, owned) {
  return wouldCloseIds(id, owned).map(n => GRAPH.get(n)?.name ?? n);
}

/* -------------------------------------------- */
/*  Spending the level                          */
/* -------------------------------------------- */

const ADVANCEMENT = "advancement";
const ADVANCEMENT_PATH = "flags.cardrpg.advancement";
const advancementWork = new Map();

function runAdvancement(actor, work) {
  const key = actor.uuid ?? actor;
  const previous = advancementWork.get(key) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(work);
  advancementWork.set(key, next);
  return next.finally(() => {
    if (advancementWork.get(key) === next) advancementWork.delete(key);
  });
}

function executeAdvancement(actor, operation, nodeId, context) {
  return runAdvancement(actor, () => withAdvancementLock(actor, context, operation === "repair" ? null : false, () => {
    switch (operation) {
      case "take": return takeNodeOnce(actor, nodeId, context);
      case "prune": return pruneReward(actor, null, context);
      case "repair": return repairAdvancement(actor, context);
    }
  }));
}

export function registerAdvancementQueries() {
  registerAdvancementHandlers(executeAdvancement);
}

function nodeRewards({ grants = {} }) {
  const rewards = [];
  const counts = new Map();
  const add = (kind, names) => {
    for (const name of [names ?? []].flat()) {
      const label = JSON.stringify([kind, name]);
      const n = counts.get(label) ?? 0;
      counts.set(label, n + 1);
      rewards.push({ kind, name, key: JSON.stringify([kind, name, n]) });
    }
  };
  add("card", grants.card);
  add("feature", grants.feature);
  add("item", grants.item);
  /* Starting gold (B17): an origin and an occupation each print an amount, and 0 is no reward. */
  add("gold", grants.gold || []);
  add("spell", grants.spell);
  add(CARDS_BY_SOURCE.has(grants.choose?.from) ? "cardChoice" : "spellChoice", grants.choose?.from);
  add("skill", grants.skill);
  for (const key of [grants.expertise, grants.mastery]) {
    if (key) add("feature", key[0].toUpperCase()+key.slice(1)+" Mastery");
  }
  for (let n = 0; n < (grants.prune ?? 0); n++) add("prune", "");
  /* An injury prune is the same reward with the other half of the list (leveling 4, split
   * 2026-12-11), so it shares the receipts, the pending log and the repair path a card prune has
   * and differs only in what the dialog offers. */
  for (let n = 0; n < (grants.pruneInjury ?? 0); n++) add("prune", "injury");
  /* [RULED 2026-12-25] A vow that keeps the action deck small: forget action cards down to it. */
  if (grants.pruneTo) add("prune", "to:" + grants.pruneTo);
  /* [RULED 2026-12-26] A vow that writes into the fate deck: Sessyfyn's Miss and Critical, the
   * Flagellant's Wild. Permanent cards, like a Shadow formula's Wild that outlasts sleep. */
  add("fate", grants.fate);
  return rewards;
}

function advancementRecords(doc) {
  const records = doc?.getFlag?.("cardrpg", ADVANCEMENT);
  return Array.isArray(records) ? records : [];
}

async function confirmRewardDelivery(actor, nodeId, { key, kind }, context) {
  const record = advancementRecords(actor).find(entry => entry.nodeId === nodeId);
  if (record?.rewards?.some(reward => reward.key === key)) return true;

  // Documents commit their receipt with the effect, so retry can recover a failed journal write.
  const cards = allStacks(actor).flatMap(stack => stack.cards.contents);
  const receipts = [...(actor.items ?? []), ...cards].flatMap(advancementRecords);
  for (const entry of pruneHistory(actor)) {
    receipts.push(...(entry.receipts ?? []));
  }
  const receipt = receipts.find(receipt => receipt.actorId === (actor.uuid ?? actor.id)
    && receipt.nodeId === nodeId && receipt.key === key);
  if (!receipt) return false;
  if (kind !== "prune") await recordReward(actor, nodeId, key, receipt.name, context);
  return true;
}

async function recordReward(actor, nodeId, key, name, context) {
  context.check();
  const entries = advancementRecords(actor);
  const record = entries.find(entry => entry.nodeId === nodeId);
  await actor.setFlag("cardrpg", ADVANCEMENT, [
    ...entries.filter(entry => entry.nodeId !== nodeId),
    { ...record, nodeId, rewards: [...(record?.rewards ?? []), { key, name }] }
  ]);
}

async function deliverReward(actor, nodeId, { kind, name, key }, context, excluded = []) {
  context.check();
  const receipt = { actorId: actor.uuid ?? actor.id, nodeId, key, kind };
  let given;
  switch (kind) {
    case "card":
    case "feature":
    case "item":
    case "spell":
    case "skill": given = await grantNamedReward(actor, kind, name, receipt, context); break;
    case "cardChoice": given = await grantCardChoice(actor, name, excluded, receipt, context); break;
    case "spellChoice": given = await grantSpellChoice(actor, name, receipt, context); break;
    case "expertise": given = await raiseSkillCard(actor, name, receipt, context); break;
    case "prune": return String(name).startsWith("to:")
      ? keepDeckTo(actor, Number(String(name).slice(3)), receipt, context)
      : pruneReward(actor, receipt, context, name === "injury" ? "injury" : "card");
    case "gold": return grantGold(actor, nodeId, key, Number(name), context);
    case "fate": given = await grantFate(actor, nodeId, key, name, context); break;
  }
  if (given) await recordReward(actor, nodeId, key, given, context);
  /* [RULED 2026-12-25] Under the Eternal God's vow a new action card replaces one rather than adding. */
  if (given && ["card", "cardChoice"].includes(kind) && hasRule(actor, "deckVow")) {
    await keepDeckTo(actor, VOW_SIZE, { ...receipt, kind: "prune", key: JSON.stringify(["vow", nodeId, key]) }, context);
  }
  /*
   * **[RULED 2026-12-29] Nothing At All keeps the deck at four**, the same vow at a smaller size:
   * learning it forgets action cards until four are left, and a card reward afterwards forgets one.
   */
  const kept = deckKeptAt(actor);
  const learnt = ["spell", "spellChoice"].includes(kind)
    && actor.items?.some?.(i => i.type === "feature" && i.name === given && i.system?.deckSize);
  if (given && kept && (learnt || ["card", "cardChoice"].includes(kind))) {
    await keepDeckTo(actor, kept, { ...receipt, kind: "prune", key: JSON.stringify(["kept", nodeId, key]) }, context);
  }
  return given;
}

/**
 * **Gold has no document to carry a receipt,** so the coin and its record go in one update: a retry
 * finds the record and pays nothing twice, and there is no moment where one is written without the
 * other.
 */
/**
 * **A permanent fate card a vow puts in the deck.**  **[RULED 2026-12-26]** Its `source` is the
 * receipt, so a repeated delivery finds the card already there and adds none.
 */
async function grantFate(actor, nodeId, key, special, context) {
  context.check();
  const source = `vow:${key}`;
  const there = allStacks(actor).some(stack => stack.cards.some(card => card.type === "fate"
    && card.system?.source === source));
  if (!there && !await addFateCards(actor, { special, source })) return null;
  return special;
}

async function grantGold(actor, nodeId, key, amount, context) {
  context.check();
  const entries = advancementRecords(actor);
  const record = entries.find(entry => entry.nodeId === nodeId);
  const name = String(amount);
  await actor.update({
    "system.cash.gold": (actor.system.cash?.gold ?? 0) + amount,
    [ADVANCEMENT_PATH]: [
      ...entries.filter(entry => entry.nodeId !== nodeId),
      { ...record, nodeId, rewards: [...(record?.rewards ?? []), { key, name }] }
    ]
  });
  return name;
}

/** Take a node once. A second call can complete an interrupted delivery for that node. */
export async function takeNode(actor, id) {
  return requestAdvancement(actor, "take", id, executeAdvancement);
}

async function takeNodeOnce(actor, id, context) {
  const owned = ownedIds(actor);
  const node = GRAPH.get(id);
  const entries = advancementRecords(actor);
  const recorded = entries.find(entry => entry.nodeId === id);
  const taking = canTake(id, owned, closedIds(owned), actor);
  if (!taking && !(recorded?.tracked && owned.has(id) && node)) {
    const empty = canTake(id, owned) && nothingToRemove(id, actor);
    context.notice("warn", game.i18n.format(empty ? "CARDRPG.Level.NothingToRemove"
      : "CARDRPG.Level.NotAvailable", { name: node?.name ?? id }));
    return false;
  }

  const rewards = nodeRewards(node);
  if (taking) {
    await actor.update({
      "system.nodes": [...(actor.system.nodes ?? []), id],
      ...(rewards.length ? { [ADVANCEMENT_PATH]: [
        ...entries.filter(entry => entry.nodeId !== id), { ...recorded, nodeId: id, tracked: true }
      ] } : {})
    });
  }
  let offered = false;
  for (const reward of rewards) {
    if (await confirmRewardDelivery(actor, id, reward, context)) continue;
    offered = true;
    const excluded = !taking && reward.kind === "cardChoice" ? prunedNames(actor) : [];
    await deliverReward(actor, id, reward, context, excluded);
  }
  /*
   * **[RULED 2027-01-01] A title is said at the table** (titles.mjs), after what it hands over, so
   * the card can name it. The node's record is marked, so a delivery finished on a retry is
   * announced once and no more.
   */
  const announcing = advancementRecords(actor).find(entry => entry.nodeId === id);
  if (node.title && (taking || offered) && announcing && !announcing.announced) {
    context.check();
    await announceTitle(actor, node);
    const entries = advancementRecords(actor);
    await actor.setFlag("cardrpg", ADVANCEMENT, [
      ...entries.filter(entry => entry.nodeId !== id),
      { ...entries.find(entry => entry.nodeId === id), announced: true }
    ]);
  }
  return taking || offered;
}

/** Creature-only gear has no place among a player's advancement rewards. */
function rewardEntry(kind, name) {
  const entry = contentEntry(kind, name);
  return entry?.source === "npcGear" || entry?.source === "naturalWeapon" ? null : entry;
}

async function createReward(parent, type, data, receipt, context) {
  context.check();
  const [made] = await parent.createEmbeddedDocuments(type, [{
    ...data,
    flags: {
      ...data.flags,
      cardrpg: { ...data.flags?.cardrpg, [ADVANCEMENT]: [{ ...receipt, name: data.name }] }
    }
  }]);
  return made ? data.name : false;
}

const REWARD_DECKS = { card: "action", skill: "skill" };
const MISSING_REWARDS = {
  card: "CARDRPG.Level.NoCard",
  skill: "CARDRPG.Level.NoCard",
  spell: "CARDRPG.Level.NoSpell",
  item: "CARDRPG.Level.NoSlate",
  feature: "CARDRPG.Level.NoSlate"
};

async function grantEntry(actor, entry, receipt, context) {
  const slot = REWARD_DECKS[entry.kind];
  const parent = slot ? deckOf(actor, slot) : actor;
  if (!parent) {
    if (entry.kind === "card") {
      context.notice("warn", game.i18n.format(MISSING_REWARDS.card, { name: entry.definition.name }));
    }
    return false;
  }
  const data = contentDocument(entry, {}, { identify: true });
  const given = await createReward(parent, slot ? "Card" : "Item", data, receipt, context);
  /* A formula that costs its learner a bound Taint charges it here, the moment it is learned
   * (Necromancy, way-cards 3.4; `bindTaintFor`). */
  if (given && entry.kind === "spell" && entry.definition?.bindsTaint) {
    await bindTaintFor(actor, entry.definition);
  }
  return given;
}

async function grantNamedReward(actor, kind, name, receipt, context) {
  const entry = rewardEntry(kind, name);
  if (!entry) {
    context.notice("warn", game.i18n.format(MISSING_REWARDS[kind], { name }));
    return false;
  }
  return grantEntry(actor, entry, receipt, context);
}

/**
 * One spell of your choice from a school's or a god's list.
 *
 * The second reward that has to ask, and it asks for the opposite reason to a prune: a prune is
 * asked about because only the player knows which card has gone dead, and this is asked about
 * because a school's list is a **menu** and picking off it is the decision the branch was walked
 * for. way-cards 3.4 argues it from the bottom of the ladder -- *a two-slot caster must be able to
 * prepare something from this school on their first day, which is what the 1 and the 2 are for* --
 * and that argument is about the LIST holding both, which only means something if the caster picks.
 *
 * What a player already has is left out of the list rather than greyed: a node that can hand over
 * nothing new says so instead of charging a level for a duplicate.
 */
async function grantSpellChoice(actor, source, receipt, context) {
  const list = source === SWORN
    ? (choiceList(SWORN, actor.system?.nodes ?? []) ?? [])
    : (SPELLS_BY_SOURCE.get(source) ?? []);
  /* What the dialog calls it: the god's own name, or the gods' names for one of The Five. */
  if (source === SWORN) source = swornGods(actor.system?.nodes ?? []).join(" or ") || source;
  /*
   * A school that teaches features would otherwise offer the same tattoo twice.
   */
  const held = new Set(actor.items.map(i => `${i.type}:${i.name}`));
  const open = list.filter(spell => !held.has(`${contentEntryFor(spell)?.kind}:${spell.name}`));
  if (!open.length) {
    context.notice("warn", game.i18n.format("CARDRPG.Level.NothingLeft", { source }));
    return false;
  }

  /* Cheapest first, because strength IS the slot cost and a two-slot caster is reading for a 1. */
  /* [2026-12-29] Each with what it does, not a dropdown of names (`choiceField`). */
  const chosen = await context.choose({
    window: { title: game.i18n.format("CARDRPG.Level.ChooseTitle", { source }) },
    position: { width: 560 },
    content: `<p>${game.i18n.localize("CARDRPG.Level.ChooseBody")}</p>
      ${choiceField("spell", open.map(spell => ({ value: spell.name, kind: contentEntryFor(spell)?.kind ?? "spell", name: spell.name })))}`,
    ok: { label: game.i18n.localize("CARDRPG.Level.ChooseConfirm") }
  }, "spell");
  const entry = contentEntryFor(open.find(spell => spell.name === chosen));
  return entry ? grantEntry(actor, entry, receipt, context) : false;
}

/**
 * A prune, which is the one reward that cannot be handed over without asking: section 4 calls it
 * *remove one card from a deck, permanently*, and only the player knows which card has gone dead.
 *
 * It is also the only reward that can make a character illegal, so the deck minimum is checked
 * before the question is asked rather than after it is answered (core-rules 8).
 */
/**
 * Expertise: raise one skill card of an approach by 1, to the cap of 3 (skill-rules 8).
 *
 * **The upgrade that section 8 describes and nothing could do.** *Replace a card with one of the
 * same approach and value +1* is what this is, done in place rather than by swapping documents --
 * the card keeps its name and its edge, which is what makes it the same card having got better
 * rather than a different card arriving.
 *
 * **It asks**, like a prune and for the same reason: only the player knows which of their Lore
 * cards they actually play. A card already at the cap cannot be raised and is not offered, and an
 * approach with nothing below the cap says so and changes nothing -- taking the node is still
 * worth it for everything else on it, and the offer is recorded on the character either way.
 *
 * A wild is left out on purpose. An Inspiration is *any approach, value 1* (skill-rules 1) and
 * raising it would make it any approach at 2, which is the one card in the deck whose whole point
 * is that it is never the wrong card and never a good one.
 */
export async function raiseSkillCard(actor, approach, receipt = null, context = localAdvancement) {
  const cap = 3;
  const rating = card => card.system?.approach === approach ? card.system.value : card.system?.ratings?.[approach];
  const cards = ownedCards(actor)
    .filter(card => card.type === "skill" && !card.system?.wild
      && rating(card) != null && rating(card) < cap);

  const label = game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach);
  if (!cards.length) {
    context.notice("info", game.i18n.format("CARDRPG.Level.ExpertiseNone", { approach: label }));
    return false;
  }

  const offered = cards.sort((a, b) => rating(b) - rating(a) || a.name.localeCompare(b.name))
    .map(card => ({ value: card.id, kind: "skill", name: card.name, note: `${rating(card)} → ${rating(card) + 1}` }));

  const chosen = await context.choose({
    window: {
      title: game.i18n.format("CARDRPG.Level.ExpertiseTitle", { approach: label })
    },
    position: { width: 520 },
    content: `<p>${game.i18n.format("CARDRPG.Level.ExpertiseBody", { approach: label })}</p>
      ${choiceField("card", offered)}`,
    ok: { label: game.i18n.localize("CARDRPG.Level.ExpertiseConfirm") }
  }, "card");
  if (!chosen) return false;

  const card = ownedCards(actor).find(c => c.id === chosen && cards.some(offered => offered.id === c.id));
  if (!card) return false;
  const home = deckOf(actor, "skill")?.cards.get(card.id) ?? card;
  const value = Math.max(rating(card) ?? 0, rating(home) ?? 0);
  if (value >= cap) return false;
  const update = { [card.system.approach === approach ? "system.value" : "system.ratings." + approach]: value + 1 };
  if (receipt) update[ADVANCEMENT_PATH] = [...advancementRecords(home), { ...receipt, name: card.name }];
  // A dealt copy disappears when it goes home. Update the original and the player's visible copy.
  context.check?.();
  await home.update(update);
  if (card !== home) {
    context.check?.();
    await card.update(update);
  }
  context.notice("info", game.i18n.format("CARDRPG.Level.ExpertiseDone",
    { card: card.name, value: rating(card) }));
  return receipt ? card.name : true;
}

/**
 * **A prune takes one card; an injury prune takes one injury.**  **[RULED 2026-11-12, SPLIT
 * 2026-12-11]**
 *
 * > **[2026-12-11] The two halves are two rewards now.** One prune used to offer a card or an
 * > injury from the same list, which made the rarest reward in the game a choice between shaping
 * > a deck and healing a Maiming. Way of Oblivion (leveling 6a) gives each its own line of ten, so
 * > `prune` is a card and `pruneInjury` is an injury, everywhere. Both are the one reward kind
 * > below with a `mode`, because the receipts, the pending log and the repair are the same
 * > machinery either way.
 *
 *  - **the intruders** -- a Wound, a Taint, a Doubt, a Rage, a Compulsion. Nobody chose to put one
 *    in the deck, they cannot be played, and they come round again on the pile's own clock. *For
 *    the user everything is cards*, and the one card they would most like to drop was the one card
 *    the dialog would not list.
 *  - **the injuries**, which is what retired *Adapted*. That read *name one injury you carry; its
 *    penalty no longer applies*, and it was the brake fitted before the Maiming cap came off. A
 *    prune removes the injury rather than muting it, so the brake is still there and the game has
 *    one mechanism fewer that points at another slate.
 *
 * **An injury goes through `liftInjury`, never by deleting the slate.** Five injuries deal intruder
 * cards, so the two halves of this list are connected: delete the slate and its Fears and Rages
 * stay in the deck for ever, with nothing left on the sheet to say where they came from. That
 * function's own comment already made the rule -- *whatever the reason an injury leaves, the cards
 * it dealt have to leave with it, and one exit is how that stays true* -- and routing through it
 * means the one thing a prune must not do is refused in one place rather than two.
 *
 * **A permanent obligation refuses, and that is the whole reason this routes.** *The Debt* says in
 * its own text that no ritual lifts it, and it deals a Compulsion. A prune that reached either half
 * of it would have made the one injury nothing can lift the easiest one in the game to walk away
 * from, on a reward the Shade trunk hands to everybody.
 *
 * **The deck floor applies to real cards only** (core-rules 8). An intruder does not count toward
 * the deck limit on the way in, so it cannot be what stops you dropping one on the way out, and an
 * injury is not in the deck at all.
 */
/**
 * **What a prune took, so a repair does not put it back.** One flag, read by one function.
 */
const PRUNED = "prunedCards";

function ownedCards(actor) {
  return allStacks(actor).flatMap(available);
}

export async function prune(actor) {
  return requestAdvancement(actor, "prune", null, executeAdvancement);
}

/**
 * **What a prune of either kind could reach.** One function, because the dialog and the gate
 * (`nothingToRemove`) have to agree: a node the pane offers must open a dialog with something in it.
 */
function prunable(actor) {
  const inDecks = ownedCards(actor);
  const cards = inDecks.filter(card => card.type === "action");
  /*
   * **[RULED 2026-12-13] And the skill deck.** 27 nodes add skill cards and nothing took one out,
   * so a skill deck could only grow (approach-deck 7). A prune reaches either deck now, at the
   * player's choice, and costs the same one card. It keeps the action deck's floor of 12
   * (core-rules, *Your action deck holds at least 12 cards, and so does your approach deck*).
   */
  const skillCards = inDecks.filter(card => card.type === "skill");
  if (skillCards.length <= (actor.system.actionDeck?.min ?? 12)) skillCards.length=0;
  /* `isIntruder` rather than a list of type names: the table in decks.mjs is the rule, and a
   * fourth kind of unwanted card should not have to be remembered here as well. */
  const intruders = inDecks.filter(isIntruder).filter(card => !boundToItsSource(actor, card));
  /*
   * **Two kinds of injury are left off the list, and for different reasons.**
   *
   * A **lasting** one heals on its own after so many days of rest, so spending the rarest reward
   * in the game on one is a mistake the dialog should not offer to make.
   *
   * An **obligation** cannot be removed at all -- *The Debt* says in its own text that no ritual
   * lifts it -- and `liftInjury` refuses it. That refusal is the backstop and not the interface:
   * `takeNode` spends a prune whether or not it worked, so offering the thing that will be refused
   * is offering a player the chance to burn a level on a notification. `liftedBy` is the slate's
   * own getter and is `null` for exactly that one category, so this is a field read rather than a
   * second copy of the rule.
   */
  const injuries = [...(actor.items ?? [])]
    .filter(slate => slate.type === "injury" && slate.system?.permanent
      && slate.system?.liftedBy);
  const floor = actor.system?.actionDeck?.min ?? 0;
  return { cards, skillCards, intruders, injuries, floor, floored: cards.length <= floor };
}

/**
 * **Two kinds of card a prune never reaches, because something else owns their exit.**
 * **[FIXED 2026-12-11]**
 *
 * - A **bound** Taint. *Neither a cure nor Cleansing lifts it; the obligation names the one thing
 *   that does* (core-rules 8), and `resolveCure` already skips it. Blood Magic's price is one per
 *   formula, so a prune that reached it would have refunded a school's whole cost a level at a time.
 * - A card **an injury still on the sheet dealt** -- Night Fears' Fear, The Debt's Compulsion. The
 *   injury is the thing you carry and the card is its teeth; leveling 4 says a prune must not pull
 *   the teeth while the injury stands, and `liftInjury` takes these cards with it when it goes.
 *
 * Both were already the rule and neither was enforced: the list offered every intruder. Way of
 * Oblivion made it ten levels cheap, which is when it mattered.
 */
function boundToItsSource(actor, card) {
  if (card.system?.bound) return true;
  const source = card.system?.source;
  return !!source && [...(actor.items ?? [])]
    .some(item => item.type === "injury" && item.name === source);
}

/**
 * **The Eternal God's vow.**  **[RULED 2026-12-25]** His Obedience keeps the action deck to twelve,
 * which is also its floor, and every starter deck holds more. So swearing forgets action cards
 * until twelve remain, and a card reward afterwards is followed by forgetting one. Each is a prune
 * of the action deck alone, recorded as any prune is; a declined choice leaves the breach for the
 * table, as every Obedience is warned of rather than blocked.
 */
const VOW_SIZE = 12;

/** The size a teaching keeps this action deck at (Nothing At All), or null. */
export function deckKeptAt(actor) {
  return actor?.system?.actionDeck?.kept ?? null;
}
async function keepDeckTo(actor, size, receipt, context) {
  let forgot = false;
  while ((actor.system?.actionDeck?.size ?? 0) > size) {
    if (!await pruneReward(actor, receipt, context, "action", size)) break;
    forgot = true;
  }
  return forgot || (actor.system?.actionDeck?.size ?? 0) <= size;
}

async function pruneReward(actor, receipt, context, mode = "card", vowSize = null) {
  const pending = pendingPrune(actor, receipt);
  if (pending) return finishPrune(actor, pending.entry, pending.target, context, true);

  const reach = prunable(actor);
  const { cards, floored } = reach;
  const intruders = mode === "card" ? reach.intruders : [];
  const skillCards = mode === "card" ? reach.skillCards : [];
  const injuries = mode === "injury" ? reach.injuries : [];
  if ((mode === "card" && floored && !intruders.length && !skillCards.length) || (mode === "action" && floored)) {
    context.notice("warn", game.i18n.format("CARDRPG.Level.PruneFloor", { min: reach.floor }));
    return false;
  }
  if (mode === "injury" && !injuries.length) {
    context.notice("warn", game.i18n.localize("CARDRPG.Level.PruneNoInjury"));
    return false;
  }


  /*
   * **The value is an index into `offers`, never a name.**  **[FOUND 2026-11-12]**
   *
   * An index also lets the label say more than the thing is called: `Strike (3)` is a count and
   * not a name, and nothing has to parse it back off again.
   */
  const offers = [];
  const option = (label, target) => {
    offers.push(target);
    return `<option value="${offers.length - 1}">${esc(label)}</option>`;
  };
  const group = (label, items) => items.length
    ? `<optgroup label="${esc(label)}">${items.join("")}</optgroup>` : "";

  /* Sorted and counted, because a deck holds three Strikes and "which Strike" is not a question:
   * the copies are identical documents, so the offer carries whichever one is first. */
  const byName = list => {
    const copies = new Map();
    for (const card of list) copies.set(card.name, [...(copies.get(card.name) ?? []), card]);
    return [...copies.entries()].sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, held]) => option(held.length > 1 ? `${name} (${held.length})` : name,
        { injury: false, doc: held[0] }));
  };

  const options = group(game.i18n.localize("CARDRPG.Level.PruneCards"),
    floored || !["card", "action"].includes(mode) ? [] : byName(cards))
    + group(game.i18n.localize("CARDRPG.Level.PruneSkillCards"), byName(skillCards))
    + group(game.i18n.localize("CARDRPG.Level.PruneIntruders"), byName(intruders))
    + group(game.i18n.localize("CARDRPG.Level.PruneInjuries"),
      injuries.sort((a, b) => a.name.localeCompare(b.name))
        .map(slate => option(slate.name, { injury: true, doc: slate })));
  if (!offers.length) {
    context.notice("warn", game.i18n.localize("CARDRPG.Level.PruneNothing"));
    return false;
  }

  /* Reached through the global rather than destructured at module scope: this module is imported by
   * the offline validator, where `foundry` does not exist, and the engine's testability depends on
   * it staying that way. */
  const chosen = await context.choose({
    window: { title: game.i18n.localize(mode === "injury" ? "CARDRPG.Level.PruneInjuryTitle"
      : "CARDRPG.Level.PruneTitle") },
    content: `<p>${mode === "action" ? game.i18n.format("CARDRPG.Level.VowBody", { size: vowSize })
      : game.i18n.localize(mode === "injury" ? "CARDRPG.Level.PruneInjuryBody" : "CARDRPG.Level.PruneBody")}</p>
      <select name="card" style="width: 100%">${options}</select>`,
    ok: { label: game.i18n.localize("CARDRPG.Level.PruneConfirm") }
  }, "card");
  if (!chosen) return false;

  const target = offers[Number(chosen)];
  if (!target) return false;
  const { id: targetId, name } = target.doc;
  const entry = {
    [target.injury ? "injury" : "card"]: name,
    actorId: actor.uuid ?? actor.id,
    targetId,
    receipts: [...advancementRecords(target.doc), ...(receipt ? [{ ...receipt, name }] : [])]
  };
  const selected = pruneTarget(actor, entry);
  return selected ? finishPrune(actor, entry, selected, context) : false;
}

function pendingPrune(actor, receipt) {
  for (const entry of pruneLog(actor)) {
    if (entry.actorId !== (actor.uuid ?? actor.id)) continue;
    const source = entry.receipts?.find(grant => grant.kind === "prune");
    const matches = receipt ? source?.nodeId === receipt.nodeId && source?.key === receipt.key : !source;
    if (!matches) continue;
    const target = pruneTarget(actor, entry);
    if (target) return { entry, target };
  }
  return null;
}

function pruneTarget(actor, { targetId, injury }) {
  if (!targetId) return null;
  if (injury) return actor.items.get?.(targetId) ?? actor.items.find(item => item.id === targetId);
  return ownedCards(actor).find(card => card.id === targetId)
    ?? allStacks(actor).find(stack => stack.cards.get(targetId))?.cards.get(targetId);
}

async function finishPrune(actor, entry, target, context, recorded = false) {
  const floor = actor.system.actionDeck?.min ?? 0;
  if (["action","skill"].includes(target.type) && ownedCards(actor).filter(card => card.type === target.type).length <= floor) {
    context.notice("warn", game.i18n.format("CARDRPG.Level.PruneFloor", { min: floor }));
    return false;
  }
  // Save the confirmed target before removing it. Retry resumes the same removal when needed.
  context.check();
  if (!recorded) await recordPrune(actor, entry);
  context.check();
  if (entry.injury) return liftInjury(actor, target);
  if (!await removeCard(actor, target)) return false;
  context.notice("info", game.i18n.format("CARDRPG.Level.Pruned", { name: entry.card }));
  return true;
}

function pruneLog(actor) {
  const kept = actor?.getFlag?.("cardrpg", PRUNED);
  return Array.isArray(kept)
    ? kept.filter(entry => typeof entry === "string" || typeof entry?.injury === "string"
      || typeof entry?.card === "string")
    : [];
}

function pruneHistory(actor) {
  return pruneLog(actor).filter(entry => !pruneTarget(actor, entry));
}

async function recordPrune(actor, entry) {
  await actor.setFlag("cardrpg", PRUNED, [...pruneLog(actor), entry]);
}

/** The names this character has deliberately pruned, in the order they went. */
export function prunedNames(actor) {
  return pruneHistory(actor).map(entry => typeof entry === "string" ? entry : entry.card).filter(Boolean);
}


/**
 * **One card of the player's choosing, from a pool.**  **[BUILT 2026-11-07]**
 *
 * `grantSpellChoice`'s opposite number, and deliberately the same shape: the offer is everything in
 * the source they do not already hold, a source with nothing left to give says so rather than
 * spending the level on a duplicate, and the player answers once.
 *
 * Two things differ, and both follow from a card being a card. **What counts as already held is the
 * action deck**. And the list is sorted by **name** rather than by cost: a spell's strength
 * is its slot price and a caster reading for a 1 wants the cheap end first, where a pool card has
 * no such number and alphabetical is the only honest order.
 */
async function grantCardChoice(actor, source, excluded, receipt, context) {
  const deck = deckOf(actor, "action");
  const list = CARDS_BY_SOURCE.get(source) ?? [];
  /*
   * **A menu with nowhere to put the card says so.**  [FIXED 2026-11-14]
   *
   * This returned false before the dialog ever opened, so a character with no action deck
   * accepted *What You Favour*, spent the level, and was shown nothing at all -- no menu, no
   * warning, no card. The node was marked owned either way, which made it a level spent on
   * silence.
   *
   * Characters have decks now (`buildCharacterDecks`), so the common case is gone. The guard
   * stays, because a stack can still be deleted out from under an actor, and it now says which of
   * the two things went wrong rather than looking exactly like a player changing their mind.
   */
  if (!deck) {
    context.notice("warn", `${actor.name} has no action deck for this card. `
      + "Character Repair can rebuild the deck and deliver the pending reward.");
    return false;
  }
  const held = new Set([...ownedCards(actor).filter(card => card.type === "action")
    .map(card => card.name), ...excluded]);
  const open = list.filter(card => !held.has(card.name));
  if (!open.length) {
    context.notice("warn", game.i18n.format("CARDRPG.Level.NothingLeft", { source }));
    return false;
  }
  /* [FIXED 2026-12-29] An action card menu, titled as one, with what each card does. */
  const chosen = await context.choose({
    window: { title: game.i18n.format("CARDRPG.Level.ChooseCard", { source, n: open.length }) },
    position: { width: 560 },
    content: `<p>${game.i18n.localize("CARDRPG.Level.ChooseCardBody")}</p>
      ${choiceField("card", open.map(card => ({ value: card.name, kind: "card", name: card.name })))}`,
    ok: { label: game.i18n.localize("CARDRPG.Level.ChooseCardConfirm") }
  }, "card");
  const entry = contentEntryFor(open.find(card => card.name === chosen));
  return entry ? grantEntry(actor, entry, receipt, context) : false;
}

/* -------------------------------------------- */
/*  Repairing a character the engine let down   */
/* -------------------------------------------- */

const REPAIR_SECTION = {
  feature: "items", item: "items", spell: "items", spellChoice: "items",
  card: "cards", cardChoice: "cards", skill: "skills", expertise: "skills",
  /* Starting gold (B17) is no document, and the purse is reported with the gear. */
  gold: "items"
};

function rewardLabel(reward) {
  if (reward.kind === "cardChoice" || reward.kind === "spellChoice") return `a choice from ${reward.name}`;
  if (reward.kind === "expertise") return `an Expertise raise (${reward.name})`;
  if (reward.kind === "prune") return reward.name === "injury" ? "an injury prune" : "a prune";
  if (reward.kind === "gold") return `${reward.name} gold`;
  return reward.name;
}

async function repairReward(actor, node, reward, report, context, excluded = []) {
  const label = `${rewardLabel(reward)} (${node.name})`;
  if (reward.kind === "prune") {
    const pending = pendingPrune(actor, { nodeId: node.id, key: reward.key });
    if (pending && await finishPrune(actor, pending.entry, pending.target, context, true)) {
      const section = pending.entry.injury ? "items" : "cards";
      report[section].push(`pruned ${pending.target.name} (${node.name})`);
    } else {
      report.owed.push(label);
    }
    return;
  }
  /*
   * **Gold is named, never paid, by a repair.** A character from before starting gold (B17) may
   * have been given coin by hand, and coin leaves no document to recognise, so a repair that paid
   * it would pay it twice. A take that was interrupted is finished by taking the node again.
   */
  if (reward.kind === "gold") {
    report.owed.push(`review: ${label}, starting gold this character may already have`);
    return;
  }
  const given = await deliverReward(actor, node.id, reward, context, excluded);
  if (given) report[REPAIR_SECTION[reward.kind]].push(label);
  else report.owed.push(label);
}

/** Reuse the normal delivery path and conservatively reconcile characters without receipts. */
export async function repairCharacter(actor) {
  if (actor?.type !== "character") return null;
  return requestAdvancement(actor, "repair", null, executeAdvancement);
}

async function repairAdvancement(actor, context) {
  const stacks = await buildCharacterDecks(actor);
  const report = { name: actor.name, stacks, items: [], cards: [], skills: [], owed: [] };
  const nodes = [...ownedIds(actor)].map(id => GRAPH.get(id)).filter(Boolean);
  const tracked = new Set(advancementRecords(actor).filter(entry => entry.tracked).map(entry => entry.nodeId));
  const historical = nodes.filter(node => !tracked.has(node.id));
  const history = pruneHistory(actor);
  const dropped = new Set(prunedNames(actor));
  const pruneRewards = historical.reduce((n, node) => n + (node.grants?.prune ?? 0), 0);
  const oldPrunes = history.filter(entry => !entry.receipts?.some(receipt => receipt.kind === "prune"));
  const unrecordedPrunes = Math.max(0, pruneRewards - oldPrunes.length);
  const legacyChoices = new Map();
  const legacyExpertise = new Map();
  const legacyNamed = new Map();

  for (const node of nodes) {
    for (const reward of nodeRewards(node)) {
      const { kind, name } = reward;
      if (await confirmRewardDelivery(actor, node.id, reward, context)) continue;
      if (tracked.has(node.id)) {
        await repairReward(actor, node, reward, report, context, kind === "cardChoice" ? dropped : []);
        continue;
      }
      if (kind === "prune") continue;
      if (kind === "cardChoice" || kind === "spellChoice" || kind === "expertise") {
        const group = kind === "expertise" ? legacyExpertise : legacyChoices;
        if (!group.has(name)) group.set(name, []);
        group.get(name).push({ node, reward });
        continue;
      }
      const isCard = kind === "card" || kind === "skill";
      const type = kind === "card" ? "action" : kind;
      const held = (isCard ? ownedCards(actor) : actor.items)
        .filter(doc => doc.type === type && doc.name === name);
      const identity = JSON.stringify([kind, name]);
      const wanted = (legacyNamed.get(identity) ?? 0) + 1;
      legacyNamed.set(identity, wanted);
      if (isCard && dropped.has(name)) continue;
      if (held.length) {
        const printed = kind === "skill" ? WARRIOR_SKILLS.find(def => def.name === name) : null;
        const starter = printed ? printed.copies ?? 1 : 0;
        const unattributed = held.filter(doc => !advancementRecords(doc).length).length;
        if (unattributed < wanted + starter) report.owed.push(`review the earlier ${name} grant (${node.name})`);
        continue;
      }
      if (kind === "card" && unrecordedPrunes) {
        report.owed.push(`review ${name} (${node.name}): it may have been pruned`);
        continue;
      }
      await repairReward(actor, node, reward, report, context);
    }
  }

  // Untagged copies can explain older choices. An attributed copy cannot explain two rewards.
  for (const [source, rewards] of legacyChoices) {
    const actionMenu = CARDS_BY_SOURCE.has(source);
    const docs = actionMenu ? ownedCards(actor).filter(card => card.type === "action")
      : actor.items.filter(item => item.type === "spell" || item.type === "feature");
    const possible = new Set(docs.filter(doc => !advancementRecords(doc).length).map(doc => doc.name));
    if (actionMenu) {
      for (const entry of history) {
        if (typeof entry === "string") possible.add(entry);
        else if (entry.card && !entry.receipts?.some(receipt => receipt.kind !== "prune")) possible.add(entry.card);
      }
    }
    const have = (choiceList(source, actor.system?.nodes ?? []) ?? [])
      .filter(entry => possible.has(entry.name)).length;
    if (have) report.owed.push(`review earlier choices from ${source}: their awards cannot be verified`);
    if (actionMenu && unrecordedPrunes && have < rewards.length) {
      report.owed.push(`review choices from ${source}: a previous choice may have been pruned`);
      continue;
    }
    for (const { node, reward } of rewards.slice(have)) {
      await repairReward(actor, node, reward, report, context, actionMenu ? dropped : []);
    }
  }

  for (const [approach, rewards] of legacyExpertise) {
    let raised = 0;
    for (const card of ownedCards(actor)) {
      if (card.type !== "skill" || card.system.approach !== approach) continue;
      const definition = SKILL_POOL.get(card.name);
      if (definition?.approach !== approach) continue;
      const attributed = advancementRecords(card).filter(receipt => receipt.kind === "expertise").length;
      raised += Math.max(0, (card.system.value ?? 0) - definition.value - attributed);
    }
    if (raised) report.owed.push(`review earlier Expertise raises (${approach})`);
    for (const { node, reward } of rewards.slice(raised)) {
      await repairReward(actor, node, reward, report, context);
    }
  }

  if (unrecordedPrunes) {
    report.owed.push(`${unrecordedPrunes} prune reward${unrecordedPrunes === 1 ? "" : "s"} without a recorded outcome`);
  }

  report.changed = report.stacks + report.items.length + report.cards.length
    + report.skills.length;
  return report;
}

/**
 * **The same thing on a button, for every character in the world.**  [BUILT 2026-11-15]
 *
 * Beside *Rebuild world content* in settings, because it is the other half of the same question a
 * GM asks after a system update -- that one brings the world's CONTENT in line, and this one
 * brings the characters in line with what the content now says their nodes give them.
 *
 * It asks first, and the dialog says what it will ask the GM to decide: a menu node and an
 * Expertise raise are the player's choice by the rules, and this runs them on whoever pressed the
 * button, because the alternative is leaving a provably spent level unspent.
 */
export async function repairCharacters() {
  const { DialogV2 } = foundry.applications.api;
  if (!game.user.isGM) {
    ui.notifications.error("Only the GM can repair characters.");
    return;
  }

  const people = game.actors.filter(a => a.type === "character");
  if (!people.length) {
    ui.notifications.info("Card RPG: there are no characters in this world to repair.");
    return;
  }

  const go = await DialogV2.confirm({
    window: { title: "Card RPG: Repair characters" },
    content:
      `<p>Checks the owned nodes of this world's <strong>${people.length}</strong> characters
       for pending rewards.</p>`
      + "<ul>"
      + "<li>Creates missing card stacks and delivers pending node rewards.</li>"
      + "<li>Uses delivery records to distinguish rewards with the same name. Ambiguous grants "
      + "on older characters appear in the report for review.</li>"
      + "<li><strong>You will be asked to choose</strong> where a node offers a menu or an "
      + "Expertise raise. Those are the player's to make by the rules, so run this with them if "
      + "you can &mdash; the alternative is a level that stays spent on nothing.</li>"
      + "<li>Resumes a prune you already confirmed. Unused prunes and missing action cards that "
      + "might have been pruned on older characters appear in the report.</li>"
      + "</ul>"
      + "<p>Unresolved rewards remain in the report on subsequent runs.</p>",
    yes: { label: "Repair", icon: "fa-solid fa-user-doctor" },
    /* The safe answer is the default, on a button that creates documents on somebody's character
     * sheet. A stray Enter should not reach into a player's inventory. */
    no: { label: "Cancel" },
    defaultYes: false
  });
  if (!go) return;

  const reports = [];
  for (const actor of people) {
    const report = await repairCharacter(actor);
    if (report) reports.push(report);
  }

  const touched = reports.filter(r => r.changed || r.owed.length);
  const line = r => `<li><strong>${foundry.utils.escapeHTML(r.name)}</strong>: `
    + [
      r.stacks ? `${r.stacks} card stacks built` : "",
      r.items.length ? `gear and features &mdash; ${r.items.join(", ")}` : "",
      r.cards.length ? `cards &mdash; ${r.cards.join(", ")}` : "",
      r.skills.length ? `approach deck &mdash; ${r.skills.join(", ")}` : "",
      r.owed.length ? `<em>needs review: ${r.owed.join(", ")}</em>` : ""
    ].filter(Boolean).join("; ")
    + "</li>";

  await DialogV2.prompt({
    window: { title: "Card RPG: Repair characters" },
    content: touched.length
      ? `<ul>${touched.map(line).join("")}</ul>`
        + `<p>${people.length - touched.length} of ${people.length} needed nothing.</p>`
      : `<p>Nothing to do: all ${people.length} characters already hold everything their nodes
         grant.</p>`,
    ok: { label: "Close" }
  });
}

/**
 * A settings menu is a class the panel instantiates. Same shape as `rebuildContentMenu`, and for
 * the same reason it is returned from a function rather than declared: `extends` is evaluated on
 * import and the validator imports this file in bare Node, where there is no `foundry` global.
 */
export function repairCharactersMenu() {
  return class RepairCharactersMenu extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = { id: "cardrpg-repair-characters" };

    async render() {
      await repairCharacters();
      return this;
    }
  };
}
