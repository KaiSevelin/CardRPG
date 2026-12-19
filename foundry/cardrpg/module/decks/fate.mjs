/**
 * The fate deck: drawing from it, what a drawn card does to a number, and the Wild that
 * sends you to another deck entirely.
 *
 * Part of the deck layer: see decks.mjs, which is the one door onto all of it.
 */

import { CARDRPG } from "../config.mjs";
import {
  allStacks, available, cardName, deckOf, move, moveRandom, moveTop, normalizeDeck,
  /* A draw off the top needs there to be a top: see orderDeck. */
  orderDeck
} from "./stacks.mjs";
/* The face and the back a special fate card wears: the three built here used to wear neither. */
import { backOf, fateArt } from "./art.mjs";

/* -------------------------------------------- */
/*  Wild Magic                                  */
/* -------------------------------------------- */

/**
 * A Wild came out of the fate deck, so a surge comes out of the Wild Magic deck (core-rules 6).
 *
 * The deck is **shared by the world, not owned by a caster**: a surge is the world answering, and
 * one deck means the table sees the same twelve possibilities every time, which is what makes them
 * learnable. It cycles like any other -- draw to the discard, reshuffle when it runs dry -- so a
 * table that has seen *Misfire* knows it is out of the deck for a while, and that is information
 * worth having.
 *
 * Returns the card so the caller may resolve its steps; the steps themselves are resolved by
 * whoever has a target to resolve them against (resolve.mjs), because this module moves cards.
 */
export async function drawWildMagic(actor) {
  const deck = game.cards?.getName?.("Wild Magic");
  const discard = game.cards?.getName?.("Wild Magic Discard");
  if (!deck) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> draws <strong>Wild</strong>: `
        + `the action resolves at its plain value. <em>No Wild Magic deck in this world &mdash; the `
        + `GM reads the surge.</em></p></div>`
    });
    return null;
  }

  if (!available(deck).length && discard?.cards.size) {
    await move(discard, deck, discard.cards.map(c => c.id));
    await deck.shuffle({ chatNotification: false });
  }
  const [card] = await moveRandom(deck, discard ?? deck, 1);

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> draws <strong>Wild</strong>: `
      + `the action resolves at its plain value, and the magic surges &mdash; `
      + `<strong>${card ? cardName(card) : "nothing left"}</strong>`
      + (card?.system?.line ? `: ${card.system.line}` : "")
      + `.</p><p class="cr-note">The Wild card stays in the fate deck.</p></div>`
  });
  return card ?? null;
}

/* -------------------------------------------- */
/*  Fate                                        */
/* -------------------------------------------- */

/**
 * Draw fate and apply it to a value.
 *
 * Advantage draws two and keeps the better, disadvantage the worse, and both cards are discarded
 * either way -- so advantage burns through the deck twice as fast, which is itself a cost.
 *
 * Miss and Critical each trigger a reshuffle, which is why the deck always still holds one of each
 * between reshuffles and the remaining count is a live risk readout.
 *
 * **`why` is what the draw is FOR**, in the words a player would use: *Strike with Goblin Spear*,
 * *injury draw*, *saving throw: Dazed*. It is carried rather than guessed because only the caller
 * knows -- five of them draw through here and each one is a different sentence -- and it travels on
 * the announcement so the card dealt on the screen can say what it answers. A draw with no reason
 * given still draws; the reveal simply shows the card and nothing else, which is what it did
 * before any of them said anything.
 *
 * @param {Actor} actor
 * @param {number} value      The value to modify.
 * @param {number} mode       +1 advantage, -1 disadvantage, 0 normal.
 * @param {object} [opts]
 * @param {string} [opts.why] What the draw is for, for the reveal and the record.
 * @param {boolean} [opts.doubled] A check or a save, where the card counts twice: the reveal marks
 *   it, so the table can see the number is worth double before the line says so (rules review C10).
 * @returns {Promise<object>} { result, drawn, used, reshuffled }
 */
/* Nothing to soften, shared rather than built on every draw of every fight. */
const EMPTY_SOFT = new Set();

/*
 * Creatures of one kind share a Fate deck, and a trap or an area spell asks all of them to save at
 * once. Each draw takes its turn at the deck, so two of them cannot move the same top card.
 * Wild Magic is drawn after the turn ends, from its own deck.
 */
const fateTurns = new Map();
function takeTurn(deck, work) {
  const key = deck?.uuid ?? "none";
  const task = (fateTurns.get(key) ?? Promise.resolve()).catch(() => {}).then(work);
  fateTurns.set(key, task);
  task.catch(() => {}).finally(() => { if (fateTurns.get(key) === task) fateTurns.delete(key); });
  return task;
}

export async function drawFate(actor, value, mode = 0, options = {}) {
  const out = await takeTurn(deckOf(actor, "fate"), () => drawFateNow(actor, value, mode, options));
  const wilds = out.wilds ?? 0;
  for (let i = 0; i < wilds; i++) await drawWildMagic(actor);
  return out;
}

async function drawFateNow(actor, value, mode, { why = "", reveal = true, doubled = false } = {}) {
  const deck = deckOf(actor, "fate");
  const discard = deckOf(actor, "fateDiscard");
  if (!deck) return { result: value, rank: 0, drawn: [], used: null, reshuffled: false };

  // Refill before drawing if the deck can't cover it, so a draw never comes up short.
  const need = mode === 0 ? 1 : 2;
  if (available(deck).length < need) await reshuffleFate(actor);
  /*
   * **And the deck has an order before anything is taken off the top of it.**
   * **[FIXED 2026-12-01]**
   *
   * This draws off the top, and the top is the lowest `sort` -- so a deck whose cards all share
   * one has no top, and dealt in creation order instead: the same twenty faces in the same
   * sequence in every world, which is the defect `makeCards` shuffles a new deck to prevent. The
   * fate deck is the one that reaches this first, because nothing else repairs it before a draw:
   * `reshuffleFate` only runs when the deck is short, and that is twenty draws away.
   *
   * It is a no-op on any deck that has an order, which is every deck after the first repair.
   */
  await orderDeck(deck);

  /*
   * **Off the top, not at random.**  [FIXED 2026-11-22]
   *
   * The same cards with the same odds -- the deck is shuffled when it is built and on every
   * reshuffle, so the top of a shuffled deck is a random card. What changes is that the deck has an
   * ORDER, which is what **Read N** arranges (core-rules 6) and what core-rules 6 already assumed
   * when it said *the reshuffle is the fence: an order you arranged survives only until the first
   * swing card is drawn*. Drawn at random there was nothing to arrange, so the one thing the rules
   * say about a Read's limits was describing a mechanic the engine did not have.
   */
  const drawn = await moveTop(deck, discard, need);
  if (!drawn.length) return { result: value, rank: 0, drawn: [], used: null, reshuffled: false };

  /*
   * **A fate value a feature softens reads as a plain card, and it has to read that way HERE.**
   * **[BUILT 2026-12-05]**
   *
   * core-rules 6's *later idea: some features or level-ups replace weak fate cards with better
   * ones*, derived off the holder's slates rather than written into the deck (data/items.mjs says
   * why, and data/actors.mjs holds the derivation).
   *
   * **In this function and not in `applyFate`**, because there are two copies of that arithmetic --
   * the pure one below and `FateCardData.apply` for a live document -- and a softening that lived in
   * one of them would depend on whether the data model happened to be live. This is *the one door
   * onto the deck*, which is what makes it the place a rule about a draw belongs.
   *
   * **And the RANK is softened too, which is the half that is easy to miss.** Advantage and
   * disadvantage pick a card before anything is applied: with disadvantage, a -2 that reads as a
   * plain card is no longer the worse of a -2 and a -1, and an engine that softened only the
   * arithmetic would hand the holder a 0 where the rules give them -1. That is the feature being
   * quietly worth more than it was measured at, so the comparison asks the softened question.
   */
  const soft = actor?.system?.fateSoftened ?? EMPTY_SOFT;
  const softens = card => !card.system.special && soft.has(card.system.value ?? 0);
  const rank = card => (softens(card) ? 0 : CARDRPG.fateValueOf(card));
  const used = mode === 0
    ? drawn[0]
    : drawn.reduce((best, card) => {
      if (rank(card) === rank(best) && (card.system.special === "wild") !== (best.system.special === "wild"))
        return (card.system.special === "wild") === (mode < 0) ? card : best;
      const better = rank(card) > rank(best);
      return (mode > 0 ? better : !better) ? card : best;
    });

  /*
   * **The draw is announced before anything is cleaned up.**  **[BUILT 2026-11-23]**
   *
   * Every action in this game is a number and a card, and until today only the number reached the
   * player: the draw happened, a chat line said *fate +1*, and the card itself -- the object the
   * whole deck economy is about -- was never on the screen. fateshow.mjs deals it where the table
   * is looking and then parks it under the pile it went into.
   *
   * **Here and not after the tidying**, because a Blessed or Cursed card is DELETED a few lines
   * below the moment it is drawn (core-rules 6) -- so a listener reading the documents later would
   * find the one card the table most wants to see already gone.
   *
   * Initiative uses the same draw and cleanup, with its own single chat summary for the fight.
   */
  const softened = softens(used);
  const usedRank = rank(used);
  if (reveal) Hooks.callAll("cardrpgFateDrawn", { actor, drawn, used, mode, why, softened, doubled });

  /* A plain card is `value + 0`, floored where every other fate result is floored. */
  const result = softened
    ? Math.max(0, value)
    : (used.system.apply ? used.system.apply(value) : applyFate(value, used));

  // A Blessed or Cursed card is removed when drawn, whether or not it was the one used.
  const temporary = drawn.filter(c => c.system.temporary);
  for (const card of temporary) await card.delete();
  const homeIds = temporary.map(card => card.id).filter(id => deck.cards.has(id));
  if (homeIds.length) await deck.deleteEmbeddedDocuments("Card", homeIds);

  /*
   * Either card being a Miss or Critical reshuffles the deck -- and a Wild does NOT, which is the
   * whole of what makes it permanent. Asking whether the card is special would reshuffle on a Wild
   * and quietly undo the one thing it is for.
   */
  const reshuffled = drawn.some(c => CARDRPG.fateSpecials[c.system.special]?.reshuffles);
  if (reshuffled) await reshuffleFate(actor);

  /*
   * A Wild is announced wherever it is drawn, rather than by each caller: it is the one fate card
   * whose result is a question for the table (the Wild Magic draw, ideas.md) instead of a number,
   * and a heal, an initiative and a Strike would otherwise each have to remember to mention it.
   */
  const wilds = Number(used.system.special === "wild");

  return { result, rank: usedRank, drawn, used, reshuffled, softened, temporary: temporary.length, wilds };
}

/** Apply a fate card to a value, without relying on the data model being live. */
export function applyFate(value, card) {
  if (card.system.special === "miss") return 0;
  if (card.system.special === "crit") return value * 2;
  // "The spell still happens" (ideas.md): a Wild is a plain resolution and a question afterwards.
  if (card.system.special === "wild") return Math.max(0, value);
  return Math.max(0, value + (card.system.value ?? 0));
}

/**
 * Put a special card into an actor's fate deck and shuffle.
 *
 * The one insertion path, because there are now two reasons to insert and they differ in exactly
 * one field: **Blessed and Cursed** shuffle in a `temporary` copy the rules remove when it is drawn
 * (core-rules 6), and a **Wild** is permanent -- it stays until a long rest at least, and Shadow
 * Magic's is for good (specializations.md). Writing the second one out beside the first is how the
 * two would drift.
 *
 * @returns {Promise<number>} how many cards went in.
 */
export async function addFateCards(actor, {
  special, count = 1, temporary = false, untilRest = false, source = ""
} = {}) {
  const rule = CARDRPG.fateSpecials[special];
  const deck = deckOf(actor, "fate");
  if (!rule || !deck || count < 1) return 0;

  const label = game.i18n.localize(rule.label);
  /*
   * **[FIXED 2026-11-13] These wore nothing at all -- not even the back.**
   *
   * Every fate card `fateCards` builds has carried `backs/fate.webp` since the backs were drawn,
   * and the cards built HERE had no `faces` and no `back` -- so a Blessed's temporary Critical, a
   * Cursed's temporary Miss and Shadow Magic's Wild were the three cards in a fate deck
   * showing Foundry's own placeholder, face down, in the deck a table looks at most. A second
   * place that builds the same document is a second place to forget a field, and this one was in
   * the deck that is never face up.
   *
   * The key is the special's own name, which is what the shelf is keyed on -- except that the
   * shelf spells `crit` out, because *Critical* is what the card says.
   */
  const img = fateArt(special === "crit" ? "critical" : special);
  const back = backOf("fate");
  await deck.createEmbeddedDocuments("Card", Array.from({ length: count }, () => ({
    name: temporary ? `${label} (temporary)` : label,
    type: "fate",
    face: 0,
    faces: [{ name: label, ...(img ? { img } : {}) }],
    ...(back ? { back: { img: back } } : {}),
    system: { special, temporary, untilRest, source }
  })));
  await deck.shuffle({ chatNotification: false });
  return count;
}

/**
 * **A night's sleep takes back what a night was promised to.**  **[RULED 2026-12-13]**
 *
 * core-rules 6: a Shadow formula's Wild stays until you have slept. Every stack is searched rather
 * than the deck alone, because a drawn Wild sits in the discard and a dealt copy shares its id with
 * a home card flagged `drawn` -- both go, or the deck is a card short with nothing to say why.
 *
 * @returns {Promise<number>} how many cards left.
 */
export async function shedNightlyFate(actor) {
  const gone = new Set();
  for (const stack of allStacks(actor)) {
    const ids = stack.cards.filter(c => c.type === "fate" && c.system?.untilRest).map(c => c.id);
    if (!ids.length) continue;
    await stack.deleteEmbeddedDocuments("Card", ids);
    ids.forEach(id => gone.add(id));
  }
  if (gone.size) await deckOf(actor, "fate")?.shuffle({ chatNotification: false });
  return gone.size;
}

/** Everything back into the fate deck, shuffled. */
export async function reshuffleFate(actor) {
  const deck = deckOf(actor, "fate");
  const discard = deckOf(actor, "fateDiscard");
  if (!deck) return;
  if (discard?.cards.size) await move(discard, deck, discard.cards.map(c => c.id));
  await normalizeDeck(deck, allStacks(actor));
  await deck.shuffle({ chatNotification: false });
}
