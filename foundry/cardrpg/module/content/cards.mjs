/**
 * The cards every character can meet: the two starter decks, the common pool, the Way
 * cards, Wild Magic, the skill deck and the backs every deck is turned face down with.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */
/**
 * Playtest content, as data.
 *
 * This is the starter set from rules/starter-cards.md: one Warrior action deck, the goblin NPC deck,
 * player gear, NPC gear and features. Plain data rather than compiled packs, so it can be edited
 * here and later compiled to LevelDB for distribution without rewriting anything.
 *
 * Numbers here are content, not code -- they have moved four times already and will move again.
 */

/* -------------------------------------------- */
/*  Fate deck                                   */
/* -------------------------------------------- */

/**
 * The fixed 20: 1 Miss, 1 -2, 4 -1, 8 +0, 4 +1, 1 +2, 1 Critical.
 * Miss and Critical both reshuffle, so between reshuffles the deck always holds one of each --
 * which is what makes the remaining count a live risk readout.
 */
/*
 * **Both pictures are arguments, not imports.**  [2026-11-13]
 *
 * `back` has always been one: the content layer must not reach into the art layer, and `art` is
 * here for the same reason and more sharply. `content -> decks/art -> art -> content` closes a
 * cycle around the entire catalogue, so the resolver is handed in by the caller that already
 * holds both -- the setup routine, and the pack builder beside it.
 *
 * A fate card is asked for by RUNG rather than by name because a glyph cannot be a filename: the
 * slug of `+1` is the empty string and so is the slug of the plus-or-minus zero, so three of the
 * eight would resolve to one file. The piece is called *Plus One* on the shelf; the card keeps
 * its glyph.
 */
export function fateCards(back = "", art = () => "") {
  const cards = [];
  const push = (key, name, system, n) => {
    const img = art(key);
    for (let i = 0; i < n; i++) {
      /* A fate card's back is the one a table sees most: the deck is face down by design, and
       * that is what makes a thin one a risk rather than a lookup (core-rules 6). */
      cards.push({
        name, type: "fate", face: 0, faces: [{ name, ...(img ? { img } : {}) }],
        ...(back ? { back: { img: back } } : {}),
        system
      });
    }
  };
  push("miss", "Miss", { special: "miss", value: 0 }, 1);
  push("minusTwo", "−2", { value: -2 }, 1);
  push("minusOne", "−1", { value: -1 }, 4);
  push("zero", "±0", { value: 0 }, 8);
  push("plusOne", "+1", { value: 1 }, 4);
  push("plusTwo", "+2", { value: 2 }, 1);
  push("critical", "Critical", { special: "crit", value: 0 }, 1);
  return cards;
}

/* -------------------------------------------- */
/*  Warrior action deck                         */
/* -------------------------------------------- */

/**
 * 16 cards. Four carry Ready (2x Draw Steel, Quick Hands, Weapon Swap); Weapon Swap shows Ready on
 * its primary, so you can swap and still Strike in the same turn.
 *
 * Weapon Swap's secondary is a Strike, which simulation found to be the strongest thing in the
 * deck. The decision stands that such cards are levelling rewards rather than starter cards, but
 * the starter deck keeps its one copy until levelling exists.
 */
export const WARRIOR_DECK = [
  {
    name: "Strike", copies: 3, reaction: "parry",
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * **The swing that goes through, against the blow that goes round.**
     *
     * This and *Measure* in the common pool were the same card: `Strike +1 · / Move 1`, differing
     * only in a reaction line, which is not something a player reads when choosing. They are now
     * the two halves of the defence rule -- weight beats armour, placement beats a shield -- and
     * the pair is the clearest statement of that rule in the game.
     */
    name: "Heavy Swing", reaction: "parry", copies: 2,
    primary: [{ verb: "strike", mod: 1, ignores: 2 }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Lunge", reaction: "parry", copies: 1,
    primary: [{ verb: "move", param: 2 }, { verb: "strike" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Shield Up", copies: 2, reaction: "block",
    primary: [{ verb: "defend", text: "Block applies to every attack until your next turn" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Advance", copies: 2, reaction: "sidestep",
    primary: [{ verb: "move", param: 3 }],
    secondary: [{ verb: "move", param: 2 }]
  },
  {
    name: "Draw Steel", reaction: "parry", copies: 2,
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * The one card whose reaction answers a hit with something other than armour. Its trigger used
     * to be "any time on another's turn", which is not an event -- so it was the one reaction no
     * engine could fire and no prompt could open at. It answers a hit now, and it answers it by
     * trading the reduction away (core-rules 3).
     */
    name: "Quick Hands", copies: 1, reaction: "use",
    primary: [{ verb: "use" }],
    secondary: [{ verb: "ready" }]
  },
  {
    // The deck's one Spent card, and the example the rules are written around: a heal worth having
    // once, not a heal worth having every time the discard comes back round.
    name: "Second Wind", reaction: "use", copies: 1,
    primary: [{ verb: "heal", param: 2 }],
    secondary: [{ verb: "use" }],
    costs: { primary: { spent: true } }
  },
  {
    name: "Taunt", reaction: "heckle", copies: 1,
    // The game's oldest compulsion, and it used to be prose with no save at all. It is Compelled
    // now, which is the condition core-rules 7's resist table named before anything implemented it.
    /*
     * **Marked on a Partial: you have its attention, not its obedience.**  **[BUILT 2026-12-01]**
     *
     * A Partial halves the duration and half of one round is none, so the middle band of the save
     * table -- 60% of outcomes against an ordinary creature at Normal -- resolved exactly like a
     * clean success. core-rules 7 offers `lesser` for this and nothing in the catalogue used it.
     *
     * An opening is the right rung below: never resisted, nothing on its own, and the payoff card
     * reads it -- which is why a setup is allowed to be cheap. Marked rather than Off Balance
     * because Marked's three readers are Shade cards and Off Balance's are Strength, so this one
     * lands where the deck that taunts can spend it. What it is NOT is free value: `offBalance`
     * zeroes Block and **no creature in the roster has any** (0 of 75), so a lesser opening pays
     * through a payoff card and not by itself.
     */
    primary: [{
      condition: "compelled", duration: 1, resist: "presence", dc: 5, saves: { presence: 3, wits: 4 }, lesser: "marked"
    }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Weapon Swap", reaction: "use", copies: 1,
    primary: [{ verb: "ready" }],
    secondary: [{ verb: "strike" }]
  }
];


/* -------------------------------------------- */
/*  Shade action deck                           */
/* -------------------------------------------- */

/**
 * **The second chassis, and the first thing two Ways could be compared on.**
 *
 * Every figure this project has published about a Way was measured on the Warrior's sixteen,
 * because it was the only deck there was. That made one question unanswerable and nobody had said
 * so: a Way of Shade career played a sword and a shield, so *are Shade's cards worse, or only
 * worse matched to a lone melee?* way-cards 1.2 and 1.3 each end on the same sentence -- *the
 * difference between those two readings is a simulator that models a Way* -- and a simulator
 * cannot model a Way it has no deck for.
 *
 * **It is built to the Warrior deck's own budget, and that is the whole method.** Sixteen cards in
 * ten designs, nine Strike halves, eight reaction copies across four designs, four cards carrying
 * Ready, one Spent, no Strain, one heal, one condition, two Use halves and eight printed Move on
 * primaries -- each of those is the Warrior's number, pinned in the validator against both decks so
 * neither can drift from the other. What differs is **shape**: the blade is Light, the defence is a
 * printed Block rather than a shield, the reactions step instead of blocking, and two more points
 * of Move sit on secondaries, which way-cards 1.6 calls the cheapest space in the game.
 *
 * Holding the budget is what makes the comparison mean anything. Two decks of different size would
 * have measured size; these measure the shape, which is the thing a Way *is*.
 *
 * > **[MEASURED 2026-11-07] The deck is worth -3.4 points of win rate against the Warrior's on the
 * > published encounters, and the whole of it is one reaction.**
 * >
 * > Same gear, 3000 fights, seed 1: **-1.0** against three spears, **-2.8** against four, **-3.5**
 * > against five and **-6.4** against two spears and two bows. The gap widens with the pressure,
 * > which is the shape of a deck short of defence rather than short of damage.
 * >
 * > Three isolations say where it comes from, and the first two are the surprise:
 * >
 * > | Variant | Mean |
 * > |---|---|
 * > | Shade as written | 71.0 |
 * > | its defensive primary made a **persistent shield Defend**, as *Shield Up* is | **71.0** |
 * > | its defensive primary raised to **Block 4** | 69.2 |
 * > | one design's reaction changed from **Sidestep** to **Block** | **73.5** |
 * >
 * > **The defensive primary is not worth anything measurable and the reaction is worth the entire
 * > gap.** Handing *Shed the Blow* the persistent shield Defend off *Shield Up* -- the most valuable
 * > primary in the starter deck by the published figures -- moves nothing at all, and raising its
 * > printed Block makes the deck *worse*, because the AI then spends turns not striking. Printing
 * > **Block** on one Shade design instead of Sidestep recovers 2.5 of the 3.4.
 * >
 * > So Shade starts behind by one reaction, and **the reaction is the shield**: Block is *your
 * > shield's Defend value +1* (core-rules 3), and a Shade carries no shield. This sharpens a
 * > published figure rather than repeating it -- specializations.md measured *the shield* at
 * > **0.4 to 1.8** by taking its Defend value away and keeping the deck, and what that could not
 * > see is that the shield's worth is in the **reaction it unlocks**, not in the number printed on
 * > it. The deck is left at -3.4 rather than levelled with a Block it cannot carry, and the trade
 * > is stated in starter-cards.md rather than buried in a card.
 *
 * > **[MEASURED 2026-11-07] And it settles what a Way is worth: the deck is 4 points and the
 * > shopping list is 36.** A two-by-two of both decks against both kits (Longsword, Wooden Shield
 * > and Leather against Dagger and no shield) gives a **deck** main effect of **+4.0** to the
 * > Warrior, a **gear** main effect of **+35.8**, and an interaction of **-1.1** -- so the two
 * > factors barely talk to each other and one of them is nine times the other. The 4.0 is the same
 * > number the career table reports between the Ways at tier 2 (Strength 66.8, Shade 62.8), which
 * > means that gap was never about the careers: it is this deck, counted twice.
 *
 * **One gap is declared rather than quietly carried, and the other was closed by a reader.**
 * `setup.mjs` still deals the Warrior: choosing between the chassis is character creation, which
 * core-rules 12 defers until after the first playtest on purpose, and that did not change when a
 * third deck arrived. That is pinned.
 *
 * The other said *no piece of art is commissioned for these ten designs, so the deck is
 * deliberately not on an art shelf*, and it outlived its truth by eighteen days:
 * **[FOUND BY A READER 2026-11-09]** the handbook rendered ten blank rows, `cards/shade-starter`
 * went on the shelf, and the brief counts them. Kept as a dated note rather than deleted, because
 * the reason it was written -- *a shelved piece with no file is a path Foundry resolves to
 * nothing* -- is why the brief has a refused state at all.
 */
export const SHADE_DECK = [
  {
    /*
     * The Warrior's *Strike*, and Parry stays on it. That is not a flavour choice: Parry is the
     * reaction a blade in the hand gives you, and the isolation above is what says moving a
     * reaction off a three-copy card is the most expensive edit available to this deck.
     */
    name: "Knife Work", copies: 3, reaction: "parry",
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * Shade's dedicated +1, which way-cards 1.2 allows a starter deck exactly one of. *Heavy
     * Swing* buys its +1 with weight and spends it going through two points of armour; this one
     * buys the same +1 with placement and pays for it by **requiring a Light item**, so it is the
     * one card in the deck a Shade cannot play with somebody else's longsword.
     */
    name: "Open Vein", reaction: "sidestep", copies: 2,
    primary: [{ verb: "strike", mod: 1, requires: { tag: "light" } }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    // *Lunge*, and the one shape both Ways share: way-cards 1.2 lists Move-then-Strike as the
    // cheapest two-verb half to balance, and a knife closes the same way a sword does.
    name: "Slip In", reaction: "sidestep", copies: 1,
    primary: [{ verb: "move", param: 2 }, { verb: "strike" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * The defensive primary, and the deck's answer to carrying no shield: a **printed Block 2**,
     * which is the soak a shield gives without the shield. It is one-shot where *Shield Up* is
     * persistent, and the measurement says that difference is worth nothing anybody can see --
     * what a Shade loses for having no shield is the Block *reaction*, not this half.
     */
    name: "Shed the Blow", copies: 2, reaction: "sidestep",
    primary: [{ verb: "block", param: 2 }],
    secondary: [{ verb: "move", param: 2 }]
  },
  {
    // *Advance*. The Move 3 primary is where the Way's claim on Position starts, and this is the
    // only card in either starter deck that is pure movement on both halves.
    name: "Quick Step", copies: 2, reaction: "sidestep",
    primary: [{ verb: "move", param: 3 }],
    secondary: [{ verb: "move", param: 2 }]
  },
  {
    name: "Draw the Knife", reaction: "overwatch", copies: 2,
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "ready" }]
  },
  {
    // *Quick Hands*, down to the reaction: the Use trigger answers the hit after this one, and a
    // thief with a belt is the character it was written for.
    name: "Light Fingers", copies: 1, reaction: "use",
    primary: [{ verb: "use" }],
    secondary: [{ verb: "ready" }]
  },
  {
    // The deck's one Spent card, at the floor way-cards 1.3 sets and not above it.
    name: "Bind the Wound", reaction: "use", copies: 1,
    primary: [{ verb: "heal", param: 2 }],
    secondary: [{ verb: "use" }],
    costs: { primary: { spent: true } }
  },
  {
    /*
     * The deck's one condition, and it is **Dazed** where the Warrior's is Compelled. *Taunt*
     * pulls an enemy onto you, which is a card for somebody who wants to be hit; a Shade would
     * rather take the turn away. Same rung on way-cards 1.6's ladder, opposite intent -- and the
     * pool's *Mock* is this card grown up, which is the relationship *Strike* and *Heavy Swing*
     * have with half of Way of Strength.
     */
    name: "Jeer", reaction: "heckle", copies: 1,
    /* Marked, for the reason Taunt takes it: the jeer landed and the rattle did not. */
    primary: [{
      condition: "dazed", duration: 1, resist: "presence", dc: 5, saves: { presence: 3, wits: 4 }, lesser: "marked"
    }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * *Weapon Swap*'s opposite number, carrying the same declared exception: Strike on a secondary
     * is a levelling reward rather than a starter card (way-cards 1.2), and each starter deck keeps
     * exactly **one** copy. Giving Shade none would have put the asymmetry inside the thing being
     * measured -- the budget is the method, so the exception is held in common.
     */
    name: "Off Hand", reaction: "use", copies: 1,
    primary: [{ verb: "ready" }],
    secondary: [{ verb: "strike", requires: { tag: "light", offHand: true } }]
  }
];


/**
 * The third chassis: the deck a caster starts with.  **[BUILT 2026-11-27]**
 *
 * **It exists because a ruling two days old left a hole.** On 2026-11-26 a cast began costing a
 * card half, which was right -- 25 ✦ Cast steps existed in the game and not one of them was on
 * a card, so a caster took two halves and a cast where everybody else took two halves. The ruling
 * shipped with an `[OPEN]` against it and this is that note: a caster's **one** guaranteed Cast
 * card comes off their Way's trunk and the rest are bought a node at a time, so a hand of five
 * could easily hold no way to cast at all. A fighter has nine Strike halves in sixteen cards and
 * misses about once in two hundred.
 *
 * **Built to the Warrior's budget, field by field, which is the method the Shade deck set.** Two
 * decks of different budget measure the budget; decks of the same budget measure the **shape**,
 * which is the thing a chassis is. Every currency the rules have a name for is equal: sixteen
 * cards in ten designs, nine attack halves, eight reaction copies across four designs, four cards
 * carrying Ready, one Spent, one heal, one condition, two Use halves, two defensive primaries,
 * eight printed Move on primaries and twenty-one printed Move in all -- the Warrior's own number
 * rather than the Shade's twenty-three, because a caster would rather stand still.
 *
 * **Three fields differ and all three are the chassis**, which the validator names rather than
 * excuses:
 *
 * - **`strikeHalves` 9 → 0** and **`castHalves` 0 → 9.** The whole swap. A caster's attack
 *   half says ✦ Cast, and what answers it is either the implement in hand or a prepared spell
 *   (core-rules 4, *Two kinds of casting*).
 * - **`strain` 0 → 1.** starter-cards.md asked for this by name and has since the Warrior deck
 *   was written: *no starter card carries Strain yet -- it is the cost for cards that lean on a
 *   whole hand, and the first ones belong in a caster deck.* One design, one copy, and it buys
 *   something no other starter card can have.
 *
 * **What is NOT in the budget and is still the shape**: the hex reaches three squares where the
 * martial decks' conditions are adjacent, and two of the ten designs ask for an **arcane** item
 * the way *Open Vein* asks for a Light one. A caster acts at distance and needs a thing in their
 * hand to act with; neither is a currency, both are the deck.
 *
 * **Its reactions are two keys rather than three, and that is forced.** Parry needs a melee
 * weapon and Block needs a shield (config.mjs), and this chassis holds a wand in one hand with
 * the other free to gesture -- a prepared spell is gestured, so a two-handed staff buys its own
 * Cast line at the price of every spell in the book. So the eight copies are **Sidestep** and
 * **Use**: step out of reach, or drink the stopper. The copies and the designs are the Warrior's
 * numbers; which keys they are is not a number the rules name.
 *
 * **And `setup.mjs` still deals the Warrior.** Choosing a chassis is character creation, which
 * core-rules 12 defers until after the first playtest, and that decision did not change by there
 * being three to choose from. The deck is content, a document table and an art shelf; no routine
 * deals it. Pinned, as the Shade deck's version of this is.
 */
export const CASTER_DECK = [
  {
    /*
     * *Strike* and *Knife Work*, one verb over. The three-copy card is the deck's floor -- what
     * you do when the hand gives you nothing better -- so it carries no requirement at all: a
     * ✦ Cast half with a prepared spell behind it works with both hands empty, which is the
     * one thing a caster can always be sure of.
     */
    name: "Open the Book", copies: 3, reaction: "sidestep",
    primary: [{ verb: "cast" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * The dedicated +1, which way-cards 1.2 allows a starter deck exactly one of. *Heavy Swing*
     * buys it with weight and *Open Vein* with placement; this one buys it by **requiring an
     * arcane item**, so the caster who sold their wand for armour does not get it.
     */
    name: "The Sharp Word", reaction: "heckle", copies: 2,
    primary: [{ verb: "cast", mod: 1, requires: { tag: "arcane" } }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * *Lunge* and *Slip In*. Two squares and then the words, which for a caster is the card that
     * answers being stood next to: leave, and still act.
     */
    name: "Step and Word", reaction: "sidestep", copies: 1,
    primary: [{ verb: "move", param: 2 }, { verb: "cast" }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * The defensive primary. **Block 2 rather than Defend**, for the reason the Shade deck
     * records: *Defend* makes a shield's value persist and this chassis has no shield, so a flat
     * ward is the honest version of the same slot. Its secondary is **Move 1** where Shade's is
     * Move 2 -- the two points this deck does not spend, which is what keeps the printed Move at
     * the Warrior's twenty-one.
     */
    name: "Turn the Blow", copies: 2, reaction: "use",
    primary: [{ verb: "block", param: 2 }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * *Advance* and *Quick Step*: the deck's legs, and the only place a caster's movement is
     * generous. Three and two, same as both.
     */
    name: "Back Away", copies: 2, reaction: "sidestep",
    primary: [{ verb: "move", param: 3 }],
    secondary: [{ verb: "move", param: 2 }]
  },
  {
    /*
     * *Draw Steel* and *Draw the Knife*. Cast and have the other hand ready -- which for a caster
     * is the card that gets the wand out, or puts it away so both hands are free for the book.
     */
    name: "Hand and Word", reaction: "use", copies: 2,
    primary: [{ verb: "cast" }],
    /*
     * **The Ready says what it is for, and the art audit is why.** [2026-11-27] A bare
     * `cast` + `ready` pair composes the same picture as *Answer the Call*, which is the same two
     * verbs one Way over -- the twin rule caught them at 0.6 overlap, which is exactly the job it
     * was written for. A qualifier is not decoration here: what this card's Ready is FOR is the
     * implement, and that is the difference between the two cards as well as between the two
     * pictures.
     */
    secondary: [{ verb: "ready", text: "the wand out, or away so both hands are free" }]
  },
  {
    /*
     * *Quick Hands* and *Light Fingers*, unchanged in everything but the name: the Use card, and
     * the one that carries Use as its own reaction.
     */
    name: "Wand Work", copies: 1, reaction: "use",
    primary: [{ verb: "use" }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * *Second Wind* and *Bind the Wound*, including the **Spent**: a heal worth having once is a
     * decision, and the same heal coming round every time the discard recycles is just more
     * Health. The secondary costs nothing, so spending it on a potion keeps the heal in the deck.
     */
    name: "The Second Breath", reaction: "use", copies: 1,
    primary: [{ verb: "heal", param: 2 }],
    secondary: [{ verb: "use" }],
    costs: { primary: { spent: true } }
  },
  {
    /*
     * The condition card. *Taunt* compels and *Jeer* dazes, both adjacent; this one takes an
     * enemy's footing at **three squares**, which is the chassis rather than a better card: a
     * caster's business is the thing across the room.
     *
     * **Off-Balance is an opening** (config.mjs), so what this buys is not a turn taken off the
     * enemy but a turn made better for everybody else -- the support shape a caster has and a
     * knife does not. Its secondary is Ready rather than Move, which is where this deck finds its
     * fourth card carrying one.
     *
     * **And an opening is never resisted, so this printed no saving throw.**  **[FIXED 2026-11-29]**
     *
     * It carried `resist: "agility", dc: 5, saves: { agility: 3, shadow: 4 }`, which core-rules 7 forbids in as many words: *there is
     * nothing to save against -- it does nothing. The saving throw happens on the payoff, where the
     * real effect is.* The comment directly above knew Off-Balance was an opening and the data
     * disagreed with it, which is the shape this project keeps finding -- a rule stated beside a
     * field that contradicts it.
     *
     * **So the setup always works now, and that is the rule's own intent** rather than a buff:
     * *the uncertainty sits where uncertainty belongs ... it is also why a setup is allowed to be
     * cheap.* The card is a guaranteed opening at three squares, and the save it was asking for
     * belongs to whoever reads it.
     */
    name: "The Crooked Word", reaction: "heckle", copies: 1,
    primary: [{ condition: "offBalance", duration: 1, range: 3 }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * **The first Strain in a starter deck**, which starter-cards.md has asked for since the
     * Warrior's sixteen were written: *it is the cost for cards that lean on a whole hand, and the
     * first ones belong in a caster deck.*
     *
     * A card off your hand for two more points of Cast, and the price is the point: a hand of
     * five is what a caster plans with, so this is the card you play when the one spell you were
     * holding for this moment has arrived. It is also the only above-budget thing in the deck,
     * and it is paid for in a currency no other chassis spends.
     */
    name: "The Long Word", reaction: "sidestep", copies: 1,
    primary: [{ verb: "cast", mod: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { strain: 1 } }
  }
];


/* -------------------------------------------- */
/*  Wild Magic                                  */
/* -------------------------------------------- */

/**
 * The Wild Magic deck (core-rules 6, from ideas.md). Drawn from when a **Wild** comes out of a fate
 * deck, which for a Shadow mage is every spell they have ever cast catching up with them.
 *
 * **Five good, four bad, three both: a slight edge to the good, and a real tail.** The edge is
 * deliberate and so is the tail, and the reason the edge does not make Shadow Magic free is
 * arithmetic the fate deck already settles: a Wild resolves at **plain value**, so adding Wilds
 * dilutes the Miss and the Critical equally and takes variance OUT of the fate deck. The price of
 * Shadow Magic was therefore never going to be found in an average -- it is that **you cannot
 * predict your own turns**, and that is what *Misfire* and *Backlash* are for.
 *
 * Nine of the twelve are **steps**, so the engine resolves them with the code that lands any card's
 * condition. The three that are not are the three it has no verb for, and they say so.
 *
 * **Those three say *the action*, and mean any action with a target** (ruled 2026-12-14). A Wild
 * comes out of the fate deck on any draw, so a Strike or a heal misfires, glares and echoes as a
 * Cast does; a draw with nothing targeted (initiative, a save) leaves them nothing to change.
 */
export const WILD_MAGIC = [
  /* --- good: five of twelve */
  {
    // The same result again, not a second draw (ruled 2026-12-14): one draw, and no Wild chained
    // off the first. Measured, the two readings price the same (sim/analysis-2026-12-14b.md).
    name: "Echo", copies: 1, turn: "good",
    text: "The action resolves a second time, for the same result, against the same target."
  },
  {
    name: "Blink", copies: 2, turn: "good",
    steps: [{ verb: "move", param: 3, text: "ignoring figures and difficult ground" }]
  },
  {
    name: "Veil", copies: 1, turn: "good",
    steps: [{ condition: "invisible", duration: 1 }]
  },
  {
    // Reaches into the deck that sent you here, which is the loop worth having: a surge can make
    // your fate swingy again, and the mirror of it four entries down can make it worse.
    name: "Second Sight", copies: 1, turn: "good",
    steps: [{ condition: "blessed" }]
  },

  /* --- bad: four of twelve */
  {
    name: "Backlash", copies: 2, turn: "bad",
    steps: [{ condition: "dazed", duration: 1 }]
  },
  {
    name: "Misfire", copies: 1, turn: "bad",
    text: "The action resolves against the nearest creature instead, ally or not."
  },
  {
    name: "Residue", copies: 1, turn: "bad",
    steps: [{ condition: "cursed" }]
  },

  /* --- both: three of twelve, and each is both at the same moment */
  {
    name: "Glare", copies: 1, turn: "both",
    text: "The action becomes a Blast 2 around its target, whoever is standing in it."
  },
  {
    // The shadow opens in both directions: unseen, and read.
    name: "Open Door", copies: 1, turn: "both",
    steps: [{ condition: "invisible", duration: 1 }, { condition: "marked", duration: 2 }]
  },
  {
    name: "The Long Step", copies: 1, turn: "both",
    steps: [
      { verb: "move", param: 3, text: "ignoring figures and difficult ground" },
      { condition: "prone", duration: 1 }
    ]
  }
];

/* -------------------------------------------- */
/*  Way cards                                   */
/* -------------------------------------------- */

/**
 * Way-card content, which is otherwise unwritten: way-cards 3 is 62 cards waiting on the Way graphs
 * and "nothing here is simulated".
 *
 * These two are here for one reason, and it is a rule rather than a preference: **they are the only
 * cards in that document whose reaction no existing key could express.** Every other reaction in
 * the pools is Parry, Block, Sidestep, Use or Brace -- twelve of fourteen -- so the five keys were
 * the right five, and these two are what was missing. Carrying them means neither new mechanic
 * ships against no content, which is the state ⚡ Bodyguard is still in (equipment.md 12).
 */
export const WAY_CARDS = [
  {
    // Way of Strength 3.2. The card that gives the four reach weapons something to do.
    name: "Set Spear", copies: 1, way: "strength", reaction: "counter",
    primary: [{ verb: "defend" }],
    secondary: [{ verb: "move", param: 1 }],
    text: "an enemy ending its move adjacent takes your Strike"
  },
  {
    // Way of Shade 3.3, and the only card in the document that needs a number on its ⚡ row.
    name: "Roll With It", copies: 1, way: "shade", reaction: "sidestep", reactionParam: 2,
    primary: [{ verb: "move", param: 3 }],
    secondary: [{ verb: "move", param: 2 }],
    text: "Sidestep 2, and you may end next to a different enemy"
  }
];

/* -------------------------------------------- */
/*  The common pool                             */
/* -------------------------------------------- */

/**
 * Six deliberately dull cards (rules/way-cards.md 3.1). Any Way's minor nodes may grant these, and
 * two minor nodes in three draw from a pool rather than carrying content written for them
 * (rules/leveling.md 1) -- so these six are the backbone the Signatures are felt against.
 *
 * Off-Hand Blow is the one that answers an open question: core-rules 3 asks where Strike-on-a-
 * secondary cards come from, and the answer is here, at -1, as the first ordinary card any fighter
 * is handed. Dig In is the deck's second and last Spent card -- the ladder caps a 16-card deck at
 * two and the Warrior already carries Second Wind, so no branch may offer a third.
 */
export const COMMON_POOL = [
  {
    name: "Off-Hand Blow", reaction: "parry", copies: 1, pool: "common", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "strike", mod: -1, requires: { tag: "light", offHand: true } }]
  },
  {
    /* The other half of the pair *Heavy Swing* opens: placement rather than weight, so it goes
     * round a raised shield and not through plate. See the note on Heavy Swing. */
    name: "Measure", copies: 1, pool: "common", needs: [], reaction: "parry",
    primary: [{ verb: "strike", mod: 1, ignoresBlock: true }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Hold the Line", copies: 1, pool: "common", needs: [], reaction: "parry",
    primary: [{ verb: "defend" }],
    secondary: [{ verb: "strike", mod: -1 }]
  },
  {
    name: "Press", copies: 1, pool: "common", needs: [], reaction: "sidestep",
    primary: [{ verb: "strike" }, { verb: "move", param: 1 }],
    secondary: [{ verb: "move", param: 2 }]
  },
  {
    name: "Both Hands", copies: 1, pool: "common", needs: [], reaction: "use",
    primary: [{ verb: "ready" }, { verb: "strike" }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * No printed reaction, although way-cards 3.1 prints Brace in its reaction column. Brace is
     * the FLOOR under a card that prints nothing (core-rules 3, resolve.mjs reactionsFor), so
     * printing it is not merely redundant -- it is the one spelling that could switch it off, since
     * the rule gives Brace to a card *without* a printed reaction. Dig In gets Brace by having
     * none.
     */
    name: "Dig In", reaction: "block", copies: 1, pool: "common", needs: [],
    primary: [{ verb: "heal", param: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { spent: true } }
  },
  /*
   * --- the two Cast cards, and why the dull pool is where they belong ---
   *
   * **[BUILT 2026-11-26]** A prepared spell is cast off a \u2726 Cast half now (core-rules 4), and
   * the day that became the rule there were **no Cast halves in the game at all**: 25 cast steps
   * across the content, 18 of them spell effects, 5 signature effects, one a goblin shaman's
   * intent, two a `+1 to Cast` bonus -- and **zero on any of the 234 cards**. The verb had an
   * icon, a reach and a whole case in the resolver, and nothing could reach it.
   *
   * They are here rather than only in the two magical Ways because of what this pool is for. It is
   * the backbone *any* Way's minor nodes may grant (way-cards 3.1), and a character who casts is
   * not always a Way of Mind character: the **Half-mage** title is one trick cast with a blade in
   * the other hand, **Tattoo Magic** needs neither hand nor voice, **Vax**'s holy symbol is the
   * club already in your fist, and two rings set the free hand aside. Every one of those was a
   * caster with nothing in their deck to cast from.
   *
   * Dull on purpose, like the six above them. *Say the Words* is the \u2726 Cast answer to *Measure*
   * and *Blade and Word* is the answer to *Off-Hand Blow* -- the same card, one verb over, at the
   * same \u22121 and for the same reason.
   */
  {
    /*
     * The backbone, and the plainest card in the game: the half says you cast and the spell says
     * how well (core-rules 4, *Two kinds of casting*). No modifier, because a pool whose job is to
     * be the floor should hand over the floor -- what makes this card good is the formula a player
     * chose to put behind it, which is the decision the Way of Mind is built out of.
     */
    name: "Say the Words", reaction: "heckle", copies: 1, pool: "common", needs: [],
    primary: [{ verb: "cast" }],
    secondary: [{ verb: "move", param: 1 }],
    text: "Speech and a free hand, or the item in it. Silenced stops both."
  },
  {
    /*
     * *Off-Hand Blow* one verb over, and the \u22121 does the same job: it keeps the card from making
     * a plain Cast obsolete. way-cards 3.1 says that about the Strike version in so many words.
     *
     * No `requires`, deliberately. A free hand is what a prepared spell needs and `payToCast`
     * already asks -- a card that also named a weapon tag would be charging twice for one rule,
     * and it would shut out the half-mage with a staff whose magic is its own.
     */
    name: "Blade and Word", reaction: "parry", copies: 1, pool: "common", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "cast", mod: -1 }],
    text: "The blade in one hand and the words in the other. The hand that gestures must be empty."
  },
  {
    name: "Follow the Verdict", reaction: "bodyguard", copies: 1, pool: "common", needs: [],
    primary: [{ verb: "strike", when: { needs: "judged", advantage: true } }],
    secondary: [{ verb: "move", param: 1 }]
  }
];

/**
 * The starter Warrior's skill deck (skill-rules 1).
 *
 * **Fifteen cards, all six approaches, nobody locked out.** That is the composition rule and it is
 * the reason a skill deck is a deck rather than a stat line: *anyone can try anything*, and the Way
 * decides which approaches come up often and high rather than which ones exist.
 *
 * Way of Strength means *lots of Might and Agility*, so the shape here is 4 Might and 3 Agility at
 * values 2 and 3, against one each of the four approaches a warrior is not: Shadow, Wits, Lore and
 * Presence at value 1. A specialist plays their best approach often and still draws hands without
 * it, which is where the helping rule earns its place.
 *
 * `edge` is what the card does whether or not the check succeeds, and it is **prose on purpose**:
 * *ask the GM one yes/no question about the scene* is not a computation and should not pretend to
 * be one. The player claims it when they play the card and the GM rules on it out loud; the
 * engine's whole part is to print the sentence beside the result, where the person ruling is
 * already looking.
 *
 * **Every card carries one now, and the ladder is the point.**  [BUILT 2026-11-15] Five did, and
 * all five were **value 1** -- Break It, Keep Your Footing, Sharp Eyes, The Loud Voice and
 * Inspiration -- while every 2 and every 3 was a bare number. Nobody wrote that rule down and the
 * content obeyed it exactly, which is usually the sign of a real one.
 *
 * So it is written down: **value trades against text.** A 3 is nearly all number and its edge is
 * a detail that is occasionally decisive; a 1 is nearly all text and the number is the excuse. It
 * is the same gradient the fate deck is built on, and it turns a hand of four into four decisions
 * instead of *play the highest one that fits* -- which was the honest answer to every check
 * before this, and is not a decision.
 *
 * And one Inspiration: any approach, value 1, *draw 1 skill card*. The one card in the deck that is
 * never the wrong card, which is what makes it worth a slot that could have held a 3.
 */
export const WARRIOR_SKILLS = [
  /* The top of the ladder: the biggest number in the deck, and the thinnest clause. */
  {
    name: "Set Your Feet", approach: "might", value: 3, copies: 1,
    edge: "You are not moved, and you do not drop what you are holding."
  },
  {
    name: "Heave", approach: "might", value: 2, copies: 2,
    edge: "What you shift stays shifted: the way is open behind you for everybody else."
  },
  {
    name: "Break It", approach: "might", value: 1, copies: 1,
    edge: "Something gives whether or not you get through: the GM says what broke."
  },
  {
    name: "Quick Hands", approach: "agility", value: 2, copies: 2,
    edge: "You do it one-handed, without setting down what you were already carrying."
  },
  {
    name: "Keep Your Footing", approach: "agility", value: 1, copies: 1,
    edge: "You do not fall, whatever else happens."
  },
  /* A 1, so the clause does the work: this is the card you play to be unattributable rather
   * than to clear the difficulty, and most of the time it will not clear it. */
  {
    name: "Out of the Light", approach: "shadow", value: 1, copies: 2,
    edge: "Nobody can say afterwards that it was you."
  },
  {
    name: "Sharp Eyes", approach: "wits", value: 1, copies: 2,
    edge: "Ask the GM one yes-or-no question about the scene."
  },
  {
    name: "Soldier's Learning", approach: "lore", value: 1, copies: 2,
    edge: "You have watched somebody try this: the GM tells you one thing that went wrong "
      + "for them."
  },
  {
    name: "The Loud Voice", approach: "presence", value: 1, copies: 1,
    edge: "Everyone nearby hears you, and knows it was you."
  },
  {
    name: "Inspiration", approach: "", value: 1, copies: 1, wild: true,
    edge: "Draw 1 skill card."
  }
];

/**
 * **The skill cards a Way deals into your deck.**  [BUILT 2026-11-15]
 *
 * `WARRIOR_SKILLS` is fifteen cards every character in the game carried identically, and
 * skill-rules 1 has said since it was written that it should not be: *the Way and background
 * decide which approaches have more cards and higher values*, with a lean named for each Way.
 * The content could not do it, because the Way trees did not exist when the deck was written and
 * the document said so -- *the starter skill deck is a generic stand-in until then*. They exist
 * now.
 *
 * **The deck GROWS rather than turning over.** A Way card joins the fifteen and nothing leaves,
 * so a Shade who has walked a long way has more checks in a day and draws any one of them less
 * often -- which is the trade skill-rules 8 already prices: *a small deck draws your best cards
 * more often, but runs out sooner.* It also makes `prune` worth granting here, which is the
 * reward that section leaves open.
 *
 * **One card per title, and one on the trunk**, so walking a Way at all is worth something and
 * each branch is worth something more. Not one per node: fifteen cards across four Ways is a
 * lean, and a hundred would be a different deck rather than a tilted one.
 *
 * Every card obeys the ladder the generic fifteen turned out to be built on -- **value trades
 * against text**. A 3 is nearly all number; a 1 is nearly all clause and the number is the excuse
 * to play it. Copies are 1: these are the cards that make a deck yours, and a second copy of one
 * would make it somebody's twice.
 */
export const SHADE_SKILLS = [
  /* The trunk. Everybody who walks into Shade gets this, which is what makes the Way itself worth
   * a level on the skill side rather than only on the action side. */
  {
    name: "The Quiet Way", approach: "shadow", value: 2, copies: 1,
    edge: "You leave nothing behind that says how long you were there."
  },
  {
    name: "Pockets", approach: "agility", value: 2, copies: 1,
    edge: "Whatever you took, you took without looking at it."
  },
  {
    name: "Dead Ground", approach: "wits", value: 2, copies: 1,
    edge: "You know one way out of here that nobody is watching."
  },
  /* The Duellist is the social branch of a Way that is otherwise about not being seen -- Letters,
   * Politician, Card Sense -- so its card is the one Shade card worth playing in a room with the
   * lamps lit. A 1, so the clause is the reason to play it. */
  {
    name: "Read the Room", approach: "presence", value: 1, copies: 1,
    edge: "Name one person here who is armed, or one who is frightened. You are right."
  }
];

export const STRENGTH_SKILLS = [
  {
    name: "Set Against It", approach: "might", value: 2, copies: 1,
    edge: "Whatever you braced stays where you put it until you move."
  },
  /* The biggest number on any skill card in the game and the thinnest clause on one, which is the
   * ladder stated at its own top end. */
  {
    name: "Shoulder to It", approach: "might", value: 3, copies: 1,
    edge: "You do not have to say anything: the others move with you."
  },
  /* The Executioner's branch is fear, and fear is Presence. A deliberate outlier on a Way that
   * leans Might and Agility -- a branch may lean away from its trunk, and that is most of what
   * makes a branch worth taking rather than a longer trunk. */
  {
    name: "The Reputation", approach: "presence", value: 1, copies: 1,
    edge: "Anybody here who knows what you are stops arguing with you."
  },
  {
    name: "Feet Under You", approach: "agility", value: 2, copies: 1,
    edge: "However that ended, you are standing."
  }
];

export const MIND_SKILLS = [
  {
    name: "The Long Study", approach: "lore", value: 2, copies: 1,
    edge: "You have read about this. The GM tells you what it is called."
  },
  {
    name: "What a Body Is", approach: "lore", value: 3, copies: 1,
    edge: "You can say what killed it, if something did."
  },
  {
    name: "The Shape of It", approach: "wits", value: 2, copies: 1,
    edge: "You see which way it will go when it goes."
  },
  {
    name: "Owed and Owing", approach: "presence", value: 1, copies: 1,
    edge: "Name one thing the dead here still want. The GM says whether it is cheap."
  }
];

export const FAITH_SKILLS = [
  {
    name: "The Words", approach: "presence", value: 2, copies: 1,
    edge: "Everyone who hears you knows which god you serve, whether or not that helps."
  },
  {
    name: "Kept Faith", approach: "lore", value: 2, copies: 1,
    edge: "You know what the observance here is, and what breaking it would cost."
  },
  /* On the door every god opens, so each of the twelve hands it over without twelve copies of it
   * being written: `faith.calling` is the one node all of them stand behind.
   *
   * **Not called *The Calling*, which is that node's own name.**  [2026-11-15] It was, for about
   * a minute, and the wiring script skipped the node because it looked for the card's name in the
   * node's text and found the node calling itself that. A card and a node sharing a name is a
   * thing that reads fine and greps terribly, and this is what it costs the first time. */
  {
    name: "The Petition", approach: "presence", value: 1, copies: 1,
    edge: "Somebody here was going to ask you for something. Now they do."
  }
];

/** Every skill card in the game, which is what a grant and a deck builder both ask. */
export const ALL_SKILLS = [
  ...WARRIOR_SKILLS, ...SHADE_SKILLS, ...STRENGTH_SKILLS, ...MIND_SKILLS, ...FAITH_SKILLS
];

/* -------------------------------------------- */

/**
 * The deck backs.
 *
 * **A back is one picture per deck, not one per card**, and it does one job: it says which deck a
 * face-down card came from. That is why there are five of these and three hundred of everything
 * else -- and why they are worth drawing first in practice, since a back is on the table from the
 * first second of play and a face only when somebody holds it.
 *
 * **Wound and Taint have no back of their own, deliberately.** Both go *into* the action deck
 * (core-rules 8), and a Wound you could see coming would not be a Wound: they wear the action
 * back like everything else in there, which is the whole threat.
 *
 * NPC decks are keyed by **creature kind**, because `NpcCardData.kind` says the back shows that and
 * nothing else -- a goblin's intent deck should be recognisable across the table as a goblin's.
 * One kind today; a new creature brings a new back with it.
 */
export const DECK_BACKS = {
  action: {
    label: "The action deck",
    art: "",
    note: "Face down in front of every player, all game. Cards from the common pool and all four "
      + "Ways mix in one deck, so this is NOT a Way's back -- the deck is yours, not Shade's."
  },
  fate: {
    label: "The fate deck",
    art: "",
    note: "The back players see most: it is shuffled and face down by design, and that is what "
      + "makes a thin deck a risk rather than a lookup. Twenty cards, drawn from constantly."
  },
  /*
   * **The note is the art direction, and *the scene side's deck* is not a picture.**
   *
   * It said that, and the back came back with a dagger at its centre -- because a sentence about
   * which half of the rules a deck belongs to tells an artist nothing, and the gap gets filled
   * with whatever a fantasy card back usually has on it, which is a blade. A skill deck covered
   * in weapons is also the exact failure the rest of the note warns about: it has to read as NOT
   * the action deck, and a blade is the action deck's whole vocabulary.
   */
  /*
   * **The ritual twist deck's back, and the one the general twist deck should have been wearing.**
   *
   * Both are the GM's, and both are drawn when something goes partly wrong -- so this one has to
   * read as *not* the twist back while sitting beside it on the same side of the table. The twist
   * back is a fork: one line arriving and leaving as two, a complication branching. This one is
   * the opposite motion.
   */
  ritual: {
    label: "The ritual twist deck",
    art: "",
    note: "Drawn when a ritual goes wrong, and a ritual is days of work on something that does "
      + "not want to be undone. Where the twist back is a fork branching outward, this is a line "
      + "that has been drawn back on itself: a single stroke that leaves the bottom edge, rises, "
      + "and returns to the same edge a little to one side -- a loop that does not close, with "
      + "open paper inside it and around it. The subject is that it comes BACK. No knot, no "
      + "spiral, no star, no candle, no circle of runes and nothing that could be read as a "
      + "summoning diagram; the price of a ritual is never a monster arriving. One stroke, and "
      + "the gap where it fails to close is the whole of it."
  },
  skill: {
    label: "The skill deck",
    art: "",
    note: "What you do when you are NOT fighting: climbing, listening, lifting, picking a lock, "
      + "talking someone round. **No weapon of any kind on this one** -- no blade, no point, no "
      + "hilt, no arrowhead. A hand, a key, an eye, a knot, a lens: the tools of a scene. It has "
      + "to read as clearly NOT the action deck at a glance, since both are face down in front "
      + "of the same player."
  },
  /*
   * **The three slate decks, and the day the previous note was waiting for has arrived.**
   *
   * What stood here said there was no `item`, `feature` or `condition` back because nothing had a
   * face-down state to show, and that the day an unexpanded view wanted one, the entries should be
   * added here and `backOf` would already answer for them. That day is this one: the three piles
   * down the left of the tray are collapsed whenever they are not the open one -- `#leftDecks()`
   * has carried `open: this.openPiles.has(d.id)` all along -- and a collapsed pile is a face-down
   * deck by every test this file applies. It was drawing a hatched gradient because there was no
   * picture to draw.
   *
   * **The schema does not move**, exactly as that note promised. A slate is still an Item and
   * still never shuffled or dealt; what changed is that the pile it lives in now wears a picture
   * when it is shut, which is one `--cr-art` on a button.
   *
   * **The notes below are FORMS, not categories, and that is the lesson this table has already
   * paid for twice.** `skill` said *the scene side's deck* and came back with a dagger on it,
   * because a sentence about which half of the rules a deck belongs to tells an artist nothing and
   * the gap gets filled with whatever a fantasy card back usually has. `twist` named *a knot* and
   * *a thing turning* and lost two shots to the gate, because a knot fills its own space and
   * leaves no paper for a contour and a turning thing is rotationally rather than bilaterally
   * symmetrical. So each of these names one centred, bilaterally symmetrical object that leaves
   * paper around it, and says what it must not be.
   */
  item: {
    label: "The item deck",
    art: "",
    note: "Your gear, face down. **A strap through a plain square buckle, seen flat and from the "
      + "front**, the tongue centred and the strap running off both top and bottom edges. A "
      + "buckle is the one thing every carried object in this game has in common and it is "
      + "bilaterally symmetrical by construction. **No weapon, no blade, no pack, no pile of "
      + "loot** -- one fastening, drawn large, with bare paper either side of it."
  },
  feature: {
    label: "The feature deck",
    art: "",
    note: "What is permanently true about you. **A keystone at the top of a shallow arch**: the "
      + "wedge-shaped stone dead centre, two or three voussoirs falling away to left and right, "
      + "and nothing above it. A feature is always on and load-bearing, and a keystone is the "
      + "stone that holds the rest up while doing nothing at all. **Not a laurel, not a crest, "
      + "not a shield shape** -- masonry, with the joints drawn."
  },
  condition: {
    label: "The condition deck",
    art: "",
    note: "What has been put on you, and what will wear off. **A plain open iron band -- a collar "
      + "or a manacle -- hinged at the bottom centre and standing open**, the two halves rising "
      + "symmetrically and not quite meeting at the top. Open, because a condition ends. **No "
      + "chain, no lock, no key, no wrist and no neck in it** -- the band alone, and the gap at "
      + "the top is the subject."
  },
  /*
   * **The fourth pile, and it is a deck rather than a corner of the item deck.**
   *
   * A spell is a slate like an item and a feature -- `sheets.mjs` has `isItem`, `isFeature` and
   * `isSpell` -- which is why it reads as though it ought to live in the item pile. It does not:
   * `#leftDecks()` filters the item pile to `i.type === "item"`, and the spell pile appears beside
   * it only for an actor that has spells, so a non-caster never sees a fourth deck at all.
   *
   * The device is the one the deck's own comment argues for: unprepared spells are the book, and
   * the book is most of what a caster owns, while the count on the pile is what can be CAST. A
   * page block with markers in it says both halves of that in one object -- the bulk is the book
   * and the few ribbons are the prepared ones.
   */
  spell: {
    label: "The spell deck",
    art: "",
    note: "A caster's book, and the few pages of it ready today. **A closed book seen square from "
      + "the fore-edge, spine away, so the picture is the page block itself** -- the stacked edges "
      + "of the leaves drawn as fine horizontal lines, with three ribbon markers hanging from the "
      + "middle of the block, the centre one longest. Symmetrical about the middle ribbon. **No "
      + "cover decoration, no clasp, no strap, no buckle** (that is the item deck's device), and "
      + "**no star, no pentagram, no rune, no candle and no hand** -- paper, thread and nothing "
      + "else, with bare paper either side of the block."
  },

  /*
   * **The GM's deck, which was wearing the skill deck's back.**
   *
   * Thirty twists, face down in front of the GM all game, drawn when a check goes partly wrong --
   * a deck by every test this file applies, and the only one with no back of its own. It took
   * `backOf("skill")` instead, so across the table the GM's deck and a player's skill deck were
   * the same picture. The whole point of a back is to say which deck a face-down card came from.
   */
  twist: {
    label: "The twist deck",
    art: "",
    /*
     * **Two of the four forms this used to name fought the capsule, and both shots lost.**
     *
     * It said *a knot, a fork, a crack, a thing turning*, and got a double spiral in a wash that
     * filled every corner, twice: 0.9% then 1.2% bare paper against a floor of 5%, and symmetry
     * 0.83 then 0.80. Neither was bad luck. A KNOT is a form that fills its own space, so there
     * is no paper left for the contour to sit against; a THING TURNING is rotationally
     * symmetrical and not mirror-symmetrical, which is the half of symmetry that matters when
     * half the table is reading the card upside down. A CRACK is asymmetric by definition.
     *
     * Only the fork survives, and it is the best of the four anyway: it is what a Partial IS.
     */
    note: "The GM's deck, and the only one on their side of the table. Drawn when something goes "
      + "partly wrong, so the back is a promise of a complication rather than a threat: **a "
      + "fork** -- one line arriving and leaving as two, mirrored left to right, with open paper "
      + "around it. No knot, no spiral, no coil: nothing that fills its own space or turns rather "
      + "than mirrors. Not a weapon and not a monster -- the price of a Partial is never an attack."
  },
  wild: {
    label: "The Wild Magic deck",
    art: "",
    note: "Drawn only when a Wild comes out of a fate deck, so its back is a promise that "
      + "something strange is about to happen."
  },
  /*
   * **One intent back for every creature in the world, and no per-kind exceptions.**
   *
   * There was a goblin back here, on the argument that a goblin's intents should be recognisable
   * across the table as a goblin's. It is a good argument and it loses to arithmetic: forty-seven
   * kinds is forty-seven pieces of back art, drawn so that a player can identify a deck that is
   * sitting in front of the creature it belongs to.
   *
   * `buildCreature` still asks for `npc.${kind}` before falling back to this, so a kind that
   * earns its own back later costs one entry here and no code -- but nothing claims one today,
   * and `validate.mjs` pins that, so the fallback cannot quietly stop being the only path.
   */
  npc: {
    label: "Intent, any creature",
    art: "",
    note: "The back on every creature's intent deck in the game. A face-down intent says *this "
      + "thing is about to act*, and which thing it is is already on the table in front of you -- "
      + "so the back carries the threat rather than the species."
  }
};
