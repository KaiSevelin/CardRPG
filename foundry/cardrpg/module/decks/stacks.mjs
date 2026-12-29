/**
 * Where a card is and how it gets somewhere else: finding a stack, what is drawable in
 * it, moving between them, and the reserve a card can be held under.
 *
 * Part of the deck layer: see decks.mjs, which is the one door onto all of it.
 */

import { isDeadCard, isIntruder, intruderLine } from "./intruders.mjs";
import { stackFolder } from "./folders.mjs";

/* -------------------------------------------- */
/*  Primitives                                  */
/* -------------------------------------------- */

/** The Cards document behind one of an actor's deck slots. */
export function deckOf(actor, which) {
  const id = actor.system.decks?.[which];
  const doc = id ? game.cards.get(id) : null;
  if (!doc) console.warn(`Card RPG | ${actor.name} has no '${which}' deck wired up`);
  return doc;
}

/**
 * The critical deck and its discard, which belong to the world rather than to anybody.
 *
 * One deck for the table, because both sides crit: a goblin that rolls one draws from the same
 * ten cards a player does. Two decks would be two tunings of one rule.
 */
export function trapStacks() {
  const find = key => game.cards?.find(c => c.getFlag("cardrpg", "cardrpgContent") === key)
    ?? null;
  return { deck: find("trap-deck"), discard: find("trap-discard") };
}

/**
 * The trap deck and its discard, which belong to the world for the critical deck's reason said
 * about a different thing: both sides walk into traps. A goblin that steps on *Set* draws from the
 * same twelve faces a character does.
 */
export function critStacks() {
  const find = tag => game.cards?.find(c => c.getFlag("cardrpg", "cardrpgContent") === tag) ?? null;
  return { deck: find("crit-deck"), discard: find("crit-discard") };
}

/** Every Cards document an actor owns, so a repair can see where a copy might be sitting. */
export function allStacks(actor) {
  return Object.values(actor?.system.decks ?? {})
    .map(id => (id ? game.cards.get(id) : null))
    .filter(s => s);
}

/* -------------------------------------------- */
/*  A deck of one's own                         */
/* -------------------------------------------- */

/**
 * **The three stacks a creature's turn runs on, which move together or not at all.**
 *
 * The deck, the pile it feeds and the one card drawn off it. A private intent fed from a shared
 * action deck would be two groups drawing from one pile, so there is no halfway: whatever makes a
 * creature's deck its own makes all three its own at once. `drawIntents` groups on the intent id
 * and leans on exactly that.
 *
 * **Fate is not among them**, and that is core-rules 6 rather than an omission: a fate deck
 * belongs to a creature's BASE -- *a hex on the goblins must not touch the ogre, and a Goblin
 * Archer is not an ogre* -- so a goblin stepping onto its own intents still draws its luck out of
 * the goblin line's deck. Blessed and Cursed are the cards that would want a private fate deck,
 * and they are inert for a creature today for this reason and not by accident.
 */
export const TURN_STACKS = ["action", "actionDiscard", "intent"];

/**
 * The flag on a stack that belongs to one creature rather than to its kind: the id of the token
 * it was made for. One name, because two places read it -- this, to find a stack already made,
 * and the `deleteToken` hook that takes it away again when the individual stops existing.
 */
export const OWN_DECK = "ownDeck";

/**
 * **Give one creature a deck of its own.**  **[BUILT 2026-12-01]**
 *
 * `deckOf` reads `actor.system.decks[which]`, which is an **id**, and NPC tokens are created
 * `actorLink: false` -- so every goblin token inherits the one id and reads the one deck. A kind
 * sharing its deck is not a drawing convention laid over the storage, it IS the storage, and that
 * is right for almost everything a creature's deck holds: a plan is a thing a species shares.
 *
 * A wound is not. Nor is a curse. **[MEASURED 2026-12-01]** an ActorDelta can override that id in
 * the running game, so a creature can step onto a deck of its own while its siblings keep the
 * shared one -- which is what this does, and why decks are shared by default and individual on
 * demand rather than one or the other.
 *
 * **The deck is rebuilt from its own content rather than copied card for card.** A deck's cards
 * are its printed content; the copies out on loan live in the piles and the home card wears
 * `drawn` to say so. Cloning that state would mean remapping every `origin` onto the new stacks,
 * and an `origin` left pointing at the shared deck is the one failure that is invisible: a card
 * passed back would be created in the private deck instead of recalled, so the deck would grow by
 * one and lose one to `drawn` for ever. So the private deck gets the content, shuffled, and the
 * piles start empty.
 *
 * **What that costs is the deck's position, and for a creature that is nothing.** `drawIntents`
 * reshuffles an NPC deck the moment it runs out and NPCs are never exhausted, so where a creature
 * is in its cycle carries no information a player could have counted -- unlike a character's
 * action deck, which launders itself every Catch Breath and is counted all the time.
 *
 * **It takes over the round it is standing in.** If the pack had an intent drawn, this creature
 * draws its own from its own deck and inherits the pack's reveal state: face down if the plan is
 * still hidden, face up if the table has already seen it. A creature that has stepped out of the
 * pack's plan mid-round is the fiction as well as the mechanism. If no round is running there is
 * no plan to take over and the pile starts empty, which is what `drawIntents` expects.
 *
 * **A creature with no token is refused and told why.** The override is written through the
 * token's own actor, because that is the delta; a sidebar actor's `decks` are the KIND's, so
 * writing them would move every goblin in the world onto the wound.
 *
 * @returns {Promise<object|null>} the three ids, or null if it could not be given one.
 */
export async function privateDeck(actor) {
  if (!actor || actor.type !== "npc") return null;

  const token = actor.isToken ? actor.token : null;
  const base = token ? token.baseActor ?? game.actors?.get(token.actorId) ?? null : null;
  if (!token || !base) {
    ui.notifications?.warn(`${actor.name} is not a token on the board, so there is no individual `
      + "to give a deck to -- its card stacks belong to its kind. Place it and use that token.");
    return null;
  }

  /* Already stepped off, which is the test for *is this stack mine*: the slots point somewhere
   * the creature everything was copied from does not. Asked of all three, because all three move
   * together and a half-private creature is the state this must never leave behind. */
  const mine = actor.system.decks ?? {};
  const shared = base.system.decks ?? {};
  if (TURN_STACKS.every(slot => mine[slot] && mine[slot] !== shared[slot])) {
    return Object.fromEntries(TURN_STACKS.map(slot => [slot, mine[slot]]));
  }

  const deck = deckOf(actor, "action");
  const intent = deckOf(actor, "intent");
  if (!deck || !intent) return null;

  const content = deck.cards.map(card => {
    const data = card.toObject();
    delete data._id;
    /* The one field that must not come along: see the note above. A card with no origin is home
     * wherever it is created, which is what makes the new deck a deck rather than a copy. */
    delete data.origin;
    return { ...data, drawn: false };
  });

  const plan = [
    { slot: "action", type: "deck", label: "Intents", cards: content, img: deck.img },
    { slot: "actionDiscard", type: "pile", label: "Discard" },
    { slot: "intent", type: "pile", label: "Intent" }
  ];
  const decks = {};
  const folder = await stackFolder({ group: "creatures", key: actor.system.kind || actor.id, label: actor.name });
  for (const step of plan) {
    const made = await Cards.create({
      folder,
      name: `${actor.name} — ${step.label} (its own)`,
      type: step.type,
      cards: step.cards ?? [],
      ...(step.img ? { img: step.img } : {}),
      flags: { cardrpg: { [OWN_DECK]: token.id } }
    });
    decks[step.slot] = made.id;
  }
  /* Through the token's own actor, which for an unlinked token is the delta -- the write the live
   * suite measured. The other slots merge through untouched, which is how fate stays shared. */
  await actor.update({ system: { decks } });

  const own = deckOf(actor, "action");
  if (own?.cards.size) await own.shuffle({ chatNotification: false });

  if (intent.cards.size && own) {
    const pile = deckOf(actor, "intent");
    const revealed = !!intent.getFlag("cardrpg", "revealed");
    const [card] = await moveTop(own, pile, 1);
    if (card) {
      await card.update({ face: revealed ? 0 : null });
      await pile.setFlag("cardrpg", "revealed", revealed);
    }
  }
  return decks;
}

/**
 * **The dead card a creature drew instead of a plan**, or null.  **[BUILT 2026-12-01]**
 *
 * A Wound in a creature's deck comes round as its intent, and an intent is the whole of a
 * creature's turn: there is no hand to hold a dead card in and no second card to play instead.
 * So this is the question `refusesAction` asks on a creature's behalf, and the tray asks the same
 * one to say so before the GM clicks.
 *
 * Read off the INTRUDERS table through `isDeadCard` rather than testing for a Wound, for the
 * reason that table exists: a Taint or a Curse that reaches a creature's deck is dead the same
 * way, and a second kind of dead card should not need a second reader.
 */
export function deadIntent(actor) {
  if (!actor || actor.type !== "npc" || !actor.system.decks?.intent) return null;
  const intent = deckOf(actor, "intent");
  return [...(intent?.cards ?? [])].find(card => isDeadCard(card)) ?? null;
}

/**
 * What a stack can actually deal.
 *
 * A card sitting in its home deck flagged `drawn` is not in the deck in any meaningful sense: it is
 * out on loan, and the copy in your hand is the real one. Foundry counts it in `cards.size` all the
 * same, so anything that draws has to filter it out or it will try to deal the same card twice.
 */
export function available(stack) {
  if (!stack) return [];
  return stack.type === "deck" ? stack.cards.filter(c => !c.drawn) : stack.cards.contents;
}

/**
 * **The top of a stack, in the order it will come off.**  [BUILT 2026-11-22]
 *
 * `available` says WHICH cards are really there and says nothing about order; this says which are
 * on top. Foundry orders a stack by `sort` and its own `TOP` draw mode means the lowest -- so the
 * top is the front of that order, and a shuffle is Foundry assigning new `sort` values.
 *
 * Nothing needed this while every draw was random. **Read N** (core-rules 6) is *look at the top N
 * cards of one fate deck and put them back in any order*, which is a sentence about an order, and
 * `readDeck` sat in the schema for a fortnight naming whose deck a Read looks at while fate was
 * drawn with `moveRandom` -- so there was no top to look at and no order to arrange.
 */
export function topOf(stack, n = 1) {
  return available(stack)
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .slice(0, Math.max(0, n));
}

/**
 * Draw `n` off the top. Returns the cards **in the order they were on the deck**.
 *
 * The order of the return is not a nicety: a plain fate draw uses `drawn[0]` and an advantage draw
 * compares two, so a draw that handed back its two cards the other way round would quietly use the
 * second card as the first. `Cards#pass` makes no promise about the order of what it returns, so
 * the ids are put back in the order they were asked for rather than trusted.
 *
 * **Distributionally this is the same as `moveRandom` on a shuffled deck**, which is what makes it
 * safe to swap underneath every fate draw in the game: `reshuffleFate` has always shuffled, and a
 * new deck is shuffled when it is built. What changes is that the deck now HAS an order, so an
 * order a player arranged is the order the cards come off in.
 */
export async function moveTop(from, to, n = 1) {
  if (!from || !to || n <= 0) return [];
  const want = topOf(from, n).map(c => c.id);
  if (!want.length) return [];
  const moved = await move(from, to, want);
  const byId = new Map(moved.map(c => [c.id, c]));
  return want.map(id => byId.get(id)).filter(c => c);
}

/**
 * **Put these cards back in this order**, keeping them where they are in the stack.
 *
 * The `sort` values they already hold are collected and dealt back out in the new order, so the
 * block of cards stays exactly where it was and only their order within it changes. Writing fresh
 * numbers instead would have to guess at a gap that does not collide with the rest of the deck,
 * and a Read is not allowed to move a card up the deck -- only to arrange the ones it looked at.
 */
export async function reorderTop(stack, ids = []) {
  const cards = ids.map(id => stack?.cards?.get(id)).filter(c => c);
  if (cards.length < 2) return cards;
  const slots = cards.map(c => c.sort ?? 0).sort((a, b) => a - b);
  await stack.updateEmbeddedDocuments("Card",
    cards.map((card, k) => ({ _id: card.id, sort: slots[k] })));
  return cards;
}

/**
 * Move `n` random cards from one pile to another. Returns the cards that moved.
 *
 * Cards.pass marks a card `drawn` when it leaves a deck and refuses to pass it again, which is what
 * stops a deck dealing the same card twice. So the pool is what is really there, never a card that
 * is already out.
 */
export async function moveRandom(from, to, n = 1) {
  if (!from || !to || n <= 0) return [];
  const pool = available(from);
  if (!pool.length) return [];

  const ids = [];
  const remaining = [...pool];
  while (ids.length < Math.min(n, pool.length)) {
    ids.push(remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0].id);
  }
  return move(from, to, ids);
}

/*
 * **The next draws, known in advance.**  **[RULED 2026-12-29]**
 *
 * Every deck is drawn off the top and shuffled only when its discard comes back (`moveTop`,
 * `orderDeck`), so *you always know the next two cards you will draw* (Graven Sight) is the top
 * of the pile and nothing more: an empty pile shows nothing and a pile of one shows one.
 */
export async function peekNext(pile, n = 2) {
  await orderDeck(pile);
  return topOf(pile, n);
}

/**
 * Move specific cards, clearing `drawn` when they land back in a deck -- and clearing `reserved`
 * wherever they land.
 *
 * Reserved has to die here, at the one chokepoint every card passes through, and not at any of the
 * places that move cards. A reserved card that came back from the discard still turned sideways
 * would quietly erode a player's defence with nobody told: they would react with four cards one
 * fight and three the next and never learn why. Every card enters a hand upright.
 */
export async function move(from, to, ids) {
  if (!from || !to || !ids?.length) return [];
  /*
   * **A card that has already gone is not moved, and does not take the routine down with it.**
   * **[FIXED 2026-11-24]**
   *
   * `Cards#pass` throws on an id that is not in the source, and it throws for the WHOLE call -- so
   * one stale id loses every other card in the same move. That is the wrong failure mode for the
   * one door every card movement goes through, because the ids reaching it are often read a tick
   * or two earlier and this game has several routines that sweep piles without being awaited:
   * `deleteCombat` runs `afterCombat` that way by design.
   *
   * Twice measured today. A probe that ended a fight and refilled in the same breath threw
   * *Card "..." does not exist*, taking a hand of five with it; and a rest returning the skill
   * discard threw *you may not pass...* about one run in three, which lost the whole return.
   *
   * **Said out loud rather than swallowed.** A stale id means something moved a card while this
   * call was being assembled, and that is worth knowing even though it is survivable -- so the
   * ones that are gone are named and the rest still move.
   */
  /*
   * **And "there" is `available`, not `cards.has`.**  **[FIXED 2026-11-28]**
   *
   * The filter below used to ask whether the id was in `from.cards`, which is the wrong question
   * by this file's own definition: *a card sitting in its home deck flagged `drawn` is not in the
   * deck in any meaningful sense -- it is out on loan*, which is the sentence `available` was
   * written for and which `topOf` and `moveRandom` both already use.
   *
   * Foundry's rule is exactly that one. `Cards#pass` throws **You may not pass Card X which has
   * already been drawn** when `(this.type === "deck") && card.isHome && card.drawn`, and it throws
   * for the whole call -- so one card out on loan lost every other card in the same move.
   *
   * **Measured rather than reasoned about**: this threw in three of six full live runs on
   * 2026-11-27 and 2026-11-28, always in *a rest brings back everything a rest brings back*, and
   * each time it took the rest of that probe's rows with it. It is the sibling of the fix recorded
   * above -- that one caught the id that was not in the stack at all, and this is the id that is
   * in it and is not really there.
   */
  const here = new Set(available(from).map(c => c.id));
  const present = ids.filter(id => here.has(id));
  if (present.length !== ids.length) {
    const gone = ids.filter(id => !here.has(id));
    console.warn(`cardrpg | ${gone.length} card(s) were not in ${from.name} to move: `
      + `${gone.join(", ")}. The rest were moved.`);
  }
  if (!present.length) return [];
  const moved = (await from.pass(to, present, { chatNotification: false })) ?? [];
  if (moved.length) {
    const home = to.type === "deck";
    const fixes = moved
      .filter(c => home || c.getFlag("cardrpg", RESERVED))
      /* `ForcedDeletion` rather than `-=key: null`, which v14 deprecates and v16 removes. */
      .map(c => ({ _id: c.id, ...(home ? { drawn: false } : {}),
        [`flags.cardrpg.${RESERVED}`]: new foundry.data.operators.ForcedDeletion() }));
    if (fixes.length) await to.updateEmbeddedDocuments("Card", fixes);
  }
  return moved;
}

/* -------------------------------------------- */
/*  Reserved: the only decision a reaction takes */
/* -------------------------------------------- */

/**
 * The flag behind a card turned sideways.
 *
 * Reactions resolve automatically (core-rules 3), so this is where the player's judgment lives
 * instead: a card turned sideways is **reserved** and will not react. It still counts toward hand
 * size, both its halves still play, and turning it costs nothing -- it is a declaration, not an
 * action. That is what lets the engine's policy be greedy rather than clever: it never has to guess
 * whether you would rather have kept a card, because you have already said.
 *
 * A flag on the Card document rather than a field on the card's data model, because the model is
 * the card's PRINTED content -- shared by every copy in the deck -- and reserved is one copy at one
 * moment. The player owns their own hand, so this is the one part of a reaction that needs nobody's
 * permission but theirs.
 */
export const RESERVED = "reserved";

/** Is this card turned sideways? */
export function isReserved(card) {
  return !!card?.getFlag?.("cardrpg", RESERVED);
}

/** Turn a card sideways, or back upright. Free, and legal at any time. */
export async function reserveCard(card, on = null) {
  if (!card) return false;
  const next = on === null ? !isReserved(card) : !!on;
  if (next) await card.setFlag("cardrpg", RESERVED, true);
  else await card.unsetFlag("cardrpg", RESERVED);
  return next;
}
/**
 * **Turn a whole hand sideways, or bring it all back upright.**  **[BUILT 2026-11-12]**
 *
 * One gate for both callers -- the tray's button and the automatic disarm when a turn's actions are
 * done -- and it takes the **state to end in** rather than toggling card by card. That is not
 * tidiness: the button did toggle, with `if (isReserved(card) !== down) continue`, which skips
 * exactly the cards that need changing and changes the ones that do not. *Hold all* turned the held
 * cards upright and left the upright ones alone, every time it was pressed. A target state cannot
 * be inverted by getting a comparison the wrong way round.
 *
 * **Dead cards are turned with the rest.** A Wound cannot react in the first place, so sideways
 * means nothing to it; but leaving it upright would make a hand that reads as not-all-held while
 * nothing in it can be held any further, which is a button that lies about what it will do.
 *
 * @returns {Promise<number>} how many cards actually moved, so a caller can stay quiet about none.
 */
export async function reserveHand(actor, on = true) {
  const hand = deckOf(actor, "actionHand");
  let changed = 0;
  for (const card of hand?.cards.contents ?? []) {
    if (isReserved(card) === !!on) continue;
    await reserveCard(card, on);
    changed++;
  }
  return changed;
}

/**
 * The cards in a hand that may react: upright, and not a dead card.
 *
 * An intruder is never one: a Wound "can't be played, not even for Brace" (core-rules 8) and Taint
 * resolves the moment it is drawn, so neither is a card you can spend on a reaction -- the one
 * exception to "no card in your hand is dead", and the reason it is tested here rather than in the
 * resolver. It asks `isDeadCard` rather than naming the types, so a new kind of intruder is one
 * row in the table above and not an edit here.
 */
export function uprightCards(actor) {
  // Asked of every neighbour of every lethal hit, and an NPC holds no hand at all (core-rules 9),
  // so the absence is tested rather than reported: deckOf warns, and this is not a misconfiguration.
  if (!actor?.system?.decks?.actionHand) return [];
  const hand = deckOf(actor, "actionHand");
  return (hand?.cards.contents ?? []).filter(c => !isDeadCard(c) && !isReserved(c));
}

/** A card's readable name, never Foundry's "Unknown (<deck>)" placeholder for a faceless card. */
export function cardName(card) {
  return card?.faces?.[0]?.name || card?._source?.name || card?.name || "?";
}

/**
 * **A card in one line, for a list rather than a hand.**  [BUILT 2026-11-14]
 *
 * The HUD paints a card: a picture, two halves with their resolved values, a reaction row and a
 * tooltip apiece. A **list** of cards wants none of that -- it wants to be scannable, and twenty
 * painted cards in a column is a hand you cannot read.
 *
 * So this is the other register: what the card does, in printed values, with nothing resolved
 * against the character holding it. It is the register a deck list wants and the one a discard
 * pile wanted all along -- the tray had a private copy of exactly this, and the character sheet
 * was about to need a second one the day it learned to show a deck.
 *
 * Printed and not resolved, deliberately. A deck list is about what you own, and *Strike 4 with
 * the sword you happen to be holding* is a fact about this moment rather than about the card.
 */
export function cardLine(card) {
  if (!card) return "";
  if (card.type === "fate") {
    return card.system.special === "miss" ? "Miss — the action does nothing, then reshuffle"
      : card.system.special === "crit" ? "Critical — double the value, then reshuffle"
        : `${card.system.value > 0 ? "+" : ""}${card.system.value}`;
  }
  // One line per intruder, read from the table that defines them rather than retyped here.
  if (isIntruder(card)) return intruderLine(card);
  if (card.type === "skill") {
    const half = side => [side.wild ? "Versatile" : side.approach, side.value ?? 0, side.benefit]
      .filter(x=>x!=="" && x!=null).join(" ");
    return [card.system,card.system.support].filter(Boolean).map(half).join(" / ");
  }
  const steps = list => (list ?? [])
    .map(s => `${s.verb ?? ""}${s.param ? ` ${s.param}` : ""}`
      + `${s.mod ? ` ${s.mod > 0 ? "+" : ""}${s.mod}` : ""}`
      + `${s.perAdjacentAlly ? ` +${s.perAdjacentAlly}/ally` : ""}`)
    .join(", ");
  /* An intent card is a sequence rather than two halves, so it has one side and says so. */
  if (card.type === "npc") return steps(card.system.sequence);
  return `${steps(card.system.primary)} / ${steps(card.system.secondary)}`;
}

/**
 * **Give a deck an order if it has not got one.**  **[FIXED 2026-12-01]**
 *
 * A deck's order IS its `sort` values: `topOf` sorts by them and `moveTop` deals off the front of
 * that order. **Measured in the running game: every card in every deck had `sort` 0** -- the
 * hero's fate deck 1 distinct value of 20, the skill deck 1 of 15, a creature's intents 1 of 11.
 *
 * Two shipped rules were quietly not working, and both of them are the same sentence from the
 * other side:
 *
 *  - **Read N did nothing.** `reorderTop` redeals the sort values the cards already hold, which is
 *    a no-op when they all hold the same one -- so a player who paid a card to arrange the top of
 *    a fate deck changed nothing at all. Measured directly: a named card moved to the front of the
 *    order stayed where it was.
 *  - **A new deck dealt in content order.** With no order to sort by, `topOf` falls back to the
 *    collection, which is creation order -- so the twenty faces came off in the order the content
 *    file writes them, every world, until the first reshuffle. `makeCards` shuffles a deck it
 *    CREATES for exactly this reason and says so; `resync` rebuilds a deck's cards and did not,
 *    and a resync is what every world gets on every release.
 *
 * So: a deck whose available cards do not hold distinct sorts has no order, and is given one. A
 * shuffle is the right repair rather than numbering them where they lie, because a deck with no
 * order has no order to preserve -- and the alternative, spreading the ties, would invent an order
 * out of the sequence the content file happens to be written in.
 *
 * **It never touches a deck that has an order**, which is what keeps it clear of a Read: an order
 * a player arranged is distinct by construction, so this does nothing to it. On a tied deck there
 * was no arrangement to lose.
 *
 * @returns {Promise<boolean>} whether it had to.
 */
export async function orderDeck(stack) {
  if (stack?.type !== "deck") return false;
  const cards = available(stack);
  if (cards.length < 2) return false;
  if (new Set(cards.map(c => c.sort ?? 0)).size === cards.length) return false;
  await stack.shuffle({ chatNotification: false });
  console.log(`Card RPG | ${stack.name} had no order; shuffled`);
  return true;
}

/**
 * Repair a stack in place. Self-healing, because a world built before these fixes is already in
 * the bad state and should not need rebuilding:
 *
 *  - cards with no face, which Foundry displays as "Unknown (<deck>)";
 *  - a home card whose copy is sitting in another pile but which has lost its `drawn` flag;
 *  - a deck with no order at all, which is `orderDeck` above.
 *
 * That second one is the dangerous state, and this function used to *cause* it. `drawn` on a card
 * in its home deck means "a copy of me is live elsewhere"; it is exactly how Cards#pass refuses to
 * deal the same card twice. Clearing it across a deck -- which this did, to silence that refusal --
 * lets the deck deal a card that is already out, and the create then fails with
 * "The _id [...] already exists within the parent collection". So the flag is now restored, never
 * cleared, and `available()` keeps the refusal from being reached in the first place.
 *
 * @param {Cards} stack          The stack to repair.
 * @param {Cards[]} [elsewhere]  The other stacks a copy could be sitting in.
 */
export async function normalizeDeck(stack, elsewhere = []) {
  if (!stack) return 0;

  const onLoan = new Set();
  for (const other of elsewhere) {
    if (!other || other.id === stack.id || other.type === "deck") continue;
    for (const card of other.cards) onLoan.add(card.id);
  }

  const fixes = [];
  for (const card of stack.cards) {
    const update = { _id: card.id };
    let needed = false;
    if (stack.type === "deck" && card.isHome && !card.drawn && onLoan.has(card.id)) {
      update.drawn = true;
      needed = true;
    }
    if (!card.faces?.length) {
      const name = card._source?.name || card.name;
      if (name && !name.startsWith("Unknown")) {
        update.faces = [{ name }];
        update.face = 0;
        needed = true;
      }
    }
    if (needed) fixes.push(update);
  }
  /* Before the early return below, because a deck with no order needs repairing whether or not
   * any of its cards also needs a face. It is its own kind of damage. */
  await orderDeck(stack);
  if (!fixes.length) return 0;
  await stack.updateEmbeddedDocuments("Card", fixes);
  console.log(`Card RPG | repaired ${fixes.length} cards in ${stack.name}`);
  return fixes.length;
}
/**
 * **Sift: take n cards out of the draw pile to be looked at.**  [BUILT 2026-11-16]
 *
 * core-rules 8 says *the top card of your draw pile*, and **this deck has no top.** Every draw
 * here picks random ids, because *drawing n random cards without replacement is distributionally
 * identical to drawing from a shuffled deck, and it keeps the randomness somewhere we control* --
 * so there is no next card to peek at, only cards to judge. What Sift honestly is in this engine
 * is **n out of the pile, seen, and binned if you like**, which buys what the rule says it buys:
 * a worse next hand traded for a better one after that.
 *
 * Without replacement, the same way a draw is, so one card cannot be shown twice in one Sift.
 *
 * Nothing is moved here. Seeing is not taking, and the decision about what goes belongs to the
 * player -- which is also what makes this half testable without a dialog in front of it.
 */
export async function cardsToSift(actor, n = 1) {
  /* [RULED 2026-12-29] The deck has a top now, so Sift is what core-rules 8 says: the top cards. */
  const pile = deckOf(actor, "action");
  await orderDeck(pile);
  return topOf(pile, Math.max(1, n));
}

/**
 * **And bin the ones they rejected**, which costs the fight nothing: the discard is what the next
 * cycle brings back. The ids come from the player, so they are checked against the pile rather
 * than trusted -- a card already drawn is not in the draw pile in any meaningful sense, and
 * `available` is the function that knows it.
 */
export async function binSifted(actor, ids = []) {
  const pile = deckOf(actor, "action");
  const bin = deckOf(actor, "actionDiscard");
  if (!pile || !bin || !ids.length) return [];
  const live = new Set(available(pile).map(c => c.id));
  const real = ids.filter(id => live.has(id));
  if (!real.length) return [];
  return move(pile, bin, real);
}
