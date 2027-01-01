/**
 * Way of Strength: its pool, its Signatures and the Tactics its titles carry.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

/**
 * way-cards 3.2. Weight, armour, Block, adjacency and the Wound threshold are the levers the major
 * nodes own; these touch them without taking them.
 *
 * The pool can exploit a dropped guard, finish a Frozen target, or reposition a foe into a hazard.
 */
export const STRENGTH_POOL = [
  /*
   * --- the held shot, and why these are one card written three times ---
   *
   * All three print the same halves and the same reaction. What makes them play unlike each other
   * is the weapon in the hand: a thrown dagger watches three squares and arrives for 2, a bow ten
   * and 3, a musket twelve and 6 through two points of armour. One reaction scaling off the weapon
   * is a smaller rule than three reactions that each name a weapon class, and it is the only
   * version that lets the dagger in at all -- a thrown blade is tagged `melee`, so a tag test
   * would have excluded the card the knife was written for.
   *
   * **The halves are the plainest in the game on purpose.** This is a card held for its bottom
   * row, which is the shape Interpose and Set Spear already have: a baseline primary, Move 1, and
   * the whole point in the reaction. `ready` rather than a Strike, because levelling, nocking or
   * balancing a blade is what the turn before a held shot is actually spent on -- and on a musket
   * it reloads, which is the one weapon that needs the half it is given.
   */
  {
    name: "On the Rest", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "ready" }],
    secondary: [{ verb: "move", param: 1 }],
    reaction: "overwatch",
    text: "A firearm, levelled on its rest. The first enemy to walk into the ground you are watching takes it, armour and all, out to the barrel's own range."
  },
  {
    name: "Shoulder Check", reaction: "block", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [{ condition: "offBalance", duration: 1 }]
  },
  {
    name: "Shield Bash", copies: 1, pool: "strength",
    needs: [], reaction: "block",
    primary: [{ verb: "strike", noDamage: true, shove: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "No damage. On contact, push 2. Use a separate Move to take the vacated square."
  },
  {
    name: "Take the Blow", copies: 1, pool: "strength", needs: [], reaction: "bodyguard",
    primary: [{ verb: "move", param: 2 }],
    secondary: [{ verb: "ready" }],
    reactionWhen: { needs: "judged", reduce: 1 }
  },
  {
    name: "Steady Your Partner", reaction: "bodyguard", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "move", param: 2 }],
    secondary: [{ verb: "shake", param: 1, condition: "dazed", targets: "oneAlly", range: 1 }]
  },
  {
    name: "Get Them Clear", reaction: "bodyguard", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "defend" }],
    secondary: [{ verb: "move", param: 1, targets: "oneAlly", range: 1 }]
  },
  {
    /* [RULED 2026-12-29] +2, not the +4 Prone and Frozen pay: Off-Balance is the cheapest state in
     * the game, unsaved off a 10 g flask or Shoulder Check's own secondary in the same turn. */
    name: "Hammerblow", reaction: "parry", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike", when: { needs: "offBalance", mod: 2 } }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * **Prone had setters and no payoff but the rule's own advantage.**  **[BUILT 2026-12-11]**
     * *Sweep the Leg* and the feral *Knock It Down* put people on the ground and nothing in
     * anybody's deck was better for it. Prone is a real condition rather than an opening, so this
     * is ordinary card text on a Strike (way-cards 1.6): +4, the standard band since 2026-12-14, on
     * top of the melee advantage the rule already gives.
     */
    name: "Put Them Down", reaction: "parry", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike", when: { needs: "prone", mod: 4 } }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Shatter", reaction: "parry", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike", requires: { tag: "heavy" }, when: { needs: "frozen", mod: 4, remove: true } }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * **A Partial lands an opening.**  **[BUILT 2026-12-01]**
     *
     * A Partial halves the duration and half of one round is none, so the middle band of the save
     * table -- 60% of outcomes against an ordinary creature at Normal -- resolved exactly like a
     * clean success. core-rules 7 offers `lesser` for this and nothing in the catalogue used it.
     *
     * An opening is the right rung below: it is never resisted, it does nothing on its own, and
     * the payoff card reads it -- which is the whole reason a setup is allowed to be cheap. What
     * it is NOT is free value, and that is measured rather than hoped: `offBalance` zeroes Block
     * and **no creature in the roster has any** (0 of 75), so a lesser opening pays through a
     * payoff card and not by itself.
     */
    /*
     * **Off Balance, which this card already reads.** Its own combo clause is *harder to resist
     * when the target is already Off Balance* -- so a half-sweep sets up the next sweep, and the
     * card's two halves of the same idea finally meet. Mechanically it is the lesser of the same
     * thing: Off Balance drops the guard, Prone drops the figure.
     */
    name: "Sweep the Leg", reaction: "counter", copies: 1, pool: "strength", needs: [],
    primary: [{
      verb: "strike", condition: "prone", duration: 1, saves: { agility: 3, shadow: 4 },
      lesser: "offBalance",
      when: { needs: "offBalance", saves: { agility: 7, shadow: 8 } }
    }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /*
     * Possibly the strongest card in the document, and the saving throw is what carries it:
     * Grappled (2) costs its victim 18.3 points of win rate against a mixed group, because blocking
     * Move is blocking the most valuable thing a figure does (sim/analysis-2026-10-30.md 7).
     */
    name: "Overbear", reaction: "block", copies: 1, pool: "strength", needs: [],
    primary: [{
      condition: "grappled", duration: 2, saves: { might: 3, agility: 4 },
      when: { needs: "offBalance", saves: { might: 5, agility: 6 } }
    }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    /* [RENAMED 2026-12-27] From Shield Wall, which is also a creature Tactic that does another thing. */
    name: "Lock Shields", copies: 1, pool: "strength",
    needs: [], reaction: "block",
    primary: [{ verb: "defend" }],
    /* The second half is the card: a Defend that also reaches the man beside you. */
    secondary: [{ verb: "defend" }, { verb: "block", param: 1, area: 1 }]
  },
  {
    /*
     * `bothHands` is held in two hands NOW, not an item that could take two -- so the Ready on the
     * secondary is the card's own answer to being dealt it with a shield up.
     */
    name: "Two-Hand It", reaction: "counter", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike", mod: 2, requires: { bothHands: true } }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * **The second attack a one-weapon fighter never had.**  **[BUILT 2026-11-26]**
     *
     * core-rules 3 settles where double attacks come from -- *Off-Hand Blow*, Strike and
     * **Strike -1**, in the common pool, "the first ordinary card any fighter is handed", with the
     * -1 keeping it from making a plain Strike obsolete. What it does not settle is **which
     * weapon** the second one uses, and the engine's answer was *not the one you just swung*: a
     * weapon serves one Strike a turn (`#claimed`), so Off-Hand Blow's secondary reaches for the
     * next weapon down and, for anyone holding a single greatsword, halberd or musket, reaches
     * `BARE_HANDS` and strikes for 1.
     *
     * So *two hands, two strikes* was a card for a character with two weapons, and the archetype
     * that most obviously swings twice -- the one with both hands on something enormous -- was the
     * one it did nothing for. This is that character's card, and `followup` is the one rule it
     * waives.
     *
     * **Priced at -1, which is Off-Hand Blow's price**, deliberately and not by copying. The two
     * cards cost the same half and the same stamina and differ only in which weapon answers, so
     * the same number is the honest one -- and Follow Through is still the better card, because
     * your best weapon is better than your second. That difference is paid for by **where it
     * lives**: Off-Hand Blow is common and handed to everybody, this is earned on a Strength node,
     * which is the progression core-rules 3 asks for when it says these are *meant to be earned
     * through leveling, not handed out in starter decks*.
     *
     * **A Move 1 primary rather than a Strike**, for two reasons. core-rules 3 forbids using both
     * halves of one card, so a Strike printed here could never be the Strike this secondary
     * follows -- it would read as a double attack and deliver one. And Move 1 is what every other
     * card offers a secondary (see *Call It*), so the card is a real choice on the turns nobody
     * is standing in reach.
     *
     * Not gated on `bothHands`, though that was the other candidate. A gate would make this the
     * two-handed card specifically, pairing it against dual-wielding -- tidy, and it would also
     * refuse the sword-and-board fighter a follow-up with the sword, which is not a thing anybody
     * asked to forbid. The weapon it reuses is whatever the Strike used, and that is gate enough.
     */
    name: "Follow Through", reaction: "parry", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "move", param: 1 }],
    secondary: [{ verb: "strike", mod: -1, followup: true }],
    text: "Secondary only, after a Strike: the same weapon, again."
  },
  {
    /*
     * **The whole arc, and a card thrown away to finish it.**  **[BUILT 2026-11-26]**
     *
     * The second of the Followup family, and the one that answers *what would a second swing at
     * FULL value cost*. Not a modifier: `mod` is absent, so this prints the weapon's own number
     * twice in one turn, which is a bigger thing than *Off-Hand Blow* has ever offered.
     *
     * **Burn, not Spent.** Spent was the first candidate and the content already carries three
     * of them, but cards.mjs is explicit that the Spent ladder is counted against a 16-card deck
     * and *no branch may offer a third* -- a sentence about deck composition that a fourth Spent
     * card would quietly argue with. Burn charges the same weight in the currency the fight
     * actually runs on: a card out of your hand is a card off the next refill, which is the
     * exhaustion clock, and core-rules 8 is clear that is what a turn's economy is made of. One
     * card for a full second swing of your best weapon is a trade a player can read.
     *
     * A **Ready** primary rather than a Move, so the card has a use on the turn nobody is in
     * reach and so the family does not read as three Move 1s. Setting your feet, which is what
     * the swing needs.
     */
    name: "The Whole Arc", reaction: "counter", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "ready" }],
    secondary: [{ verb: "strike", followup: true }],
    costs: { secondary: { strain: 1 } },
    text: "Secondary only, after a Strike: the same weapon at full value."
  },
  {
    /*
     * **The one that sets instead of hitting harder.**  **[BUILT 2026-11-26]**
     *
     * core-rules 7 says *setters belong on secondary halves*, and a Followup is a secondary by
     * construction -- so the third of the family spends its -1 on a **condition** rather than on
     * damage. Off-Balance is the Strength opening (core-rules 7's own table lists it against
     * *knockdowns, grapples, follow-up blows*, which is this card's sentence written before the
     * card existed).
     *
     * No `resist`: without one the condition rides on the attack and lands when the attack does,
     * which is the rule data/cards.mjs states and the right one here. A save would make the card
     * two rolls for one blow, and the thing being set up is the NEXT turn rather than this one.
     *
     * **-2 rather than -1, because the condition is the rest of the price.** *Follow Through* pays
     * -1 for nothing but the weapon; this pays a point more and gets an opening out of it, which
     * keeps the family from being one card at three strengths.
     *
     * **And a Strike primary**, which is legal and not a double attack: core-rules 3 forbids using
     * both halves of one card, so what the two halves offer is a CHOICE -- a clean blow, or a
     * follow-up that puts them on the back foot. It is also what makes the card read differently
     * from its siblings: the art brief's twin audit caught the first version of this card and
     * *Follow Through* sharing a shape (Move 1 then Strike -1) closely enough to be one picture,
     * which is a fair complaint about the design and not only about the prompt.
     */
    name: "Off Their Feet", reaction: "block", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [{
      verb: "strike", mod: -2, followup: true, condition: "offBalance", duration: 1
    }],
    text: "Secondary only, after a Strike: the same weapon again, and they are Off-Balance."
  },
  {
    /* [RULED 2026-12-27] Renamed from *Heave*, which is also the approach card the handbook uses
     * as its example. It said *carrying any weight without being Slowed* and never said for how
     * long; it is this Move, and the step says so (`unladen`). */
    name: "Shoulder the Load", reaction: "bodyguard", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "move", param: 2, unladen: true }],
    secondary: [{ verb: "ready" }],
    text: "Your load does not halve this Move."
  },
  {
    /*
     * No printed reaction, although way-cards 3.2 prints Brace. Brace is the floor under a card
     * that prints NOTHING (core-rules 3), so printing it is the one spelling that could switch it
     * off -- the same correction Dig In needed.
     */
    name: "Armoured Advance", reaction: "block", copies: 1, pool: "strength",
    needs: ["a transient bonus to armour"],
    primary: [{ verb: "move", param: 3 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "Your armour counts +1 until your next turn."
  },
  {
    name: "Pull Them Down", reaction: "counter", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "strike", mod: -1, requiresTarget: ["prone", "grappled"] }]
  },
  {
    /* The blade knocked aside rather than knocked away, and `offBalance`'s three payoff cards
     * -- Hammerblow, Overbear, Sweep the Leg -- are all in this pool, so the setup lands where
     * somebody can spend it. */
    name: "Beat the Blade", reaction: "parry", copies: 1, pool: "strength", needs: [],
    primary: [{
      verb: "strike", condition: "disarmed", duration: 1, saves: { might: 3, agility: 4 },
      lesser: "offBalance"
    }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Roar", reaction: "heckle", copies: 1, pool: "strength",
    /* [BUILT 2026-12-27] Every enemy within 1: the target kind the auras already use. */
    needs: [],
    primary: [{ condition: "compelled", duration: 1, targets: "enemiesInRange", range: 1,
      saves: { presence: 3, wits: 4 } }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { strain: 1 } }
  },
  {
    /* Brace by printing nothing, as above. */
    name: "Walk It Off", reaction: "use", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "heal", param: 2 }, { verb: "shake", param: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { spent: true } },
    text: "On yourself."
  },
  {
    /*
     * The first card in the game to pay the top of way-cards 1.3 -- Spent AND Burn -- and the
     * scaling is what keeps it from being a trap. "Burn your hand but one" burns NOTHING once
     * your hand is down to this card and one other, so a flat bonus would be free exactly when a
     * desperation card should cost most. +1 per card burned inverts that.
     *
     * [BUILT 2026-12-27] All three halves of it now: the tray asks which card you keep and burns
     * the rest (`keepOne`), the Strike is +1 per card burned, and the turn's end discards the kept
     * card if it was not played (`dropKeptCard`).
     *
     * It prints no secondary and no reaction on purpose. Forcing the kept card to be played empties
     * your hand by the end of the round, so you cannot react at all -- and nothing had to print
     * that, which is the cost core-rules 3 charges for turning a whole hand sideways, read the
     * other way round.
     */
    name: "Nothing Held Back", reaction: "counter", copies: 1, pool: "strength", needs: [],
    primary: [{ verb: "strike" }],
    secondary: [],
    costs: { primary: { spent: true, keepOne: true } },
    text: "Burn your hand but one, and that card must be played this turn. Strike +1 per card "
      + "burned."
  },
  {
    /*
     * Forestall on a secondary, where it competes with the Move 1 every other card offers -- which
     * is the right price, since mobility is the most valuable thing a figure does. The card is
     * deliberately worth nothing some rounds: a Forestall spent on a type that has already acted
     * is spent on nothing, and one spent blind may hand them something worse. It wants a Foresee
     * first, and it wants the enemy to be MANY.
     */
    name: "Call It", reaction: "heckle", copies: 1, pool: "strength",
    needs: ["Forestall — discarding a type's intent card and drawing it a new one"],
    primary: [{ verb: "strike" }],
    secondary: [{ verb: "forestall", param: 1 }],
    text: "The secondary names one NPC type."
  }
];

/* -------------------------------------------- */
/*  Way of Strength's Signatures and Tactics    */
/* -------------------------------------------- */

/**
 * The twelve of way-cards.md 2.1, in the same shape as Shade's: `kind` says which document it
 * becomes, and `needs` names what the engine lacks when it lacks something.
 *
 * **way-cards says two of these "cost the rules nothing at all". One does.** *Interpose* really is
 * free: the `bodyguard` reaction and `redirectHit` were written into the reaction order before any
 * node claimed them, so the card is the claim and nothing else. *Cleave to the Bone* is not, and
 * the reason is worth having: the Wound threshold is a **constant read in two places**, one of them
 * the reaction policy, and moving it to *4 for this attacker* means threading the attacker's number
 * into `chooseReaction` -- which is the function whose whole virtue is that it has no tuned
 * constants in it. One number, two readers, and a signature change. Not nothing.
 *
 * *Interpose* also closes a gap the validator has been reporting since reactions were built: the
 * `bodyguard` reaction was the one nothing in the content printed.
 */
export const STRENGTH_SIGNATURES = [
  {
    /*
     * The Infantry Signature, and the whole Way's thesis: standing next to somebody is worth
     * something. It was prose from the day it was written and is now two steps.
     */
    name: "Shoulder to Shoulder", reaction: "bodyguard", kind: "card", node: "strength.infantry",
    needs: [],
    primary: [{ verb: "strike" }, { verb: "block", param: 1, area: 1 }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "The Wall", kind: "feature", node: "strength.guardian",
    /* [RULED 2026-12-25] Read by `resolveDefend`: it printed a rule nothing applied.
     * [RULED 2026-12-27] Blocks add for everyone now, so The Wall is how long they last (addBlock),
     * and only for a Block your own action raised: a reaction answers the hit it meets. */
    needs: [],
    text: "Every Block your own actions raise on you holds against every attack until the start of "
      + "your next turn: a Defend secondary lasts as long as a primary. A reaction still answers "
      + "only the hit it meets."
  },
  {
    /*
     * Built, and it is the node that earned Way of Strength its new resource: the Way root pays in
     * weight now, and this is the build that wants to be over the limit. Armour and encumbrance are
     * both already derived, so raising one when the other says Overloaded is a line in
     * prepareDerivedData rather than a mechanism.
     *
     * [RULED 2026-12-29] Added, not doubled: plate and a helm doubled to 10, past every Strike a
     * creature has, and the build is about the many small hits rather than the one big one.
     */
    name: "Nothing Gets Through", kind: "feature", node: "strength.ironclad", needs: [],
    text: "While you are Overloaded, your armour counts 2 more.",
    armor: { whileOverloaded: 2 }
  },
  {
    /*
     * A sixth card wanted the field, and the check written to confirm the other five is what found
     * it: "Ranged." was the first word of its text, doing nothing. Its own gap is the rest of that
     * sentence, so this one is half closed and still carries a `needs`.
     */
    name: "Ranging Shot", reaction: "overwatch", kind: "card", node: "strength.artillerist",
    /* [FIXED 2026-12-27] Blast, and Aimed for standing still: it read the other way round, which
     * offered the worse shape as the reward. The tray reads this turn's Moves (moved.mjs). */
    needs: [],
    primary: [{ verb: "strike", area: 1, areaKind: "blast", aimedIfStill: true, requires: { tag: "ranged" } }],
    secondary: [{ verb: "ready" }]
  },
  {
    /*
     * The fourth reaction in the documents whose trigger is not an event -- after Quick Hands,
     * Heckle and the Bard's old wording. "On an ally's turn" is a span, not a moment. The game has
     * `allyHit`, which is a moment, but it is not this one.
     */
    name: "On My Call", reaction: "bodyguard", kind: "card", node: "strength.tactician",
    /* Two things in one string until the column became a list, which is what a list is for. */
    needs: ["a reaction trigger on an ally's turn", "swapping a card's halves"],
    primary: [{ verb: "ready" }],
    secondary: [{ verb: "move", param: 1 }],
    text: "On an ally's turn you may spend this card from your hand: they may play one card with "
      + "its halves swapped, its secondary as a primary."
  },
  {
    /*
     * **[RULED 2026-12-13] What a Wound does to a monster's plan.** It read *for you, the Wound
     * threshold is 4*, written when no creature could hold a Wound. Now a Wound you deal also
     * puts one Confusion in the creature's KIND's deck: the individual carries the wound, the
     * species loses a round of its plan, and the card leaves once drawn (core-rules 8).
     */
    name: "Cleave to the Bone", kind: "feature", node: "strength.executioner",
    woundsConfuse: true,
    needs: [],
    text: "When a blow of yours Wounds a creature, one Confusion goes into its kind's deck. It "
      + "leaves the deck once drawn."
  },
  {
    name: "The Lance", reaction: "counter", kind: "card", node: "strength.knight",
    needs: [],
    /* **[RULED 2026-12-13]** The Strike needs the mount, and the tray refuses it without one. */
    primary: [{ verb: "move", param: 3 }, { verb: "strike", advantageAfterMove: 2, requires: { mounted: true } }],
    secondary: [{ verb: "move", param: 1 }]
  },
  {
    name: "Red Mist", reaction: "counter", kind: "card", node: "strength.berserker",
    needs: [],
    primary: [{ verb: "strike", drawUp: true }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { spent: true } }
  },
  {
    name: "Loaded Before the Bell", kind: "feature", node: "strength.musketeer",
    /* [RULED 2026-12-25] Every reload weapon already starts a fight loaded; the +2 is the title's,
     * read by `collectBonuses`. */
    needs: [],
    text: "Your first Strike of each fight with a reload weapon is +2."
  },
  {
    /* [BUILT 2026-12-27] The reaction it always printed: a Block of its own 2 that Compels the
     * attacker with no save when it fires (`reactionInflicts`). It carried a Heckle before, which
     * answers an arrival and not a hit. */
    name: "Play to the Crowd", reaction: "block", reactionParam: 2, kind: "card",
    node: "strength.gladiator", needs: [],
    reactionInflicts: { condition: "compelled", duration: 1 },
    primary: [{ condition: "compelled", duration: 1, saves: { presence: 3, wits: 4 } }],
    secondary: [{ verb: "move", param: 1 }],
    text: "When this Block fires, the attacker is Compelled with no save: the blow has "
      + "already landed."
  },
  {
    name: "Get a Grip", reaction: "sidestep", kind: "card", node: "strength.street-fighter",
    needs: ["waiving a save when both hands are empty"],
    primary: [{ condition: "grappled", duration: 2, saves: { might: 3, agility: 4 } }],
    secondary: [{ verb: "move", param: 1 }],
    text: "No save at all if both your hands are empty."
  },
  {
    /*
     * Free, and the only Signature in either Way that was already implemented before it was
     * written down: core-rules 3's redirection step and `redirectHit` are this card. Printing it
     * also closes the one reaction nothing in the content carried.
     */
    name: "Interpose", kind: "card", node: "strength.bodyguard", needs: [],
    primary: [{ verb: "defend" }],
    secondary: [{ verb: "move", param: 1 }],
    reaction: "bodyguard",
    text: "Take a hit meant for an adjacent ally."
  }
];

/**
 * Way of Strength's Tactics (way-cards 2.5), one for every title held, like Shade's.
 *
 * **Infantry's was renamed.** The document called both its Signature and its Tactic *Shoulder to
 * Shoulder*, so a player would hold a card and carry a standing feature with one name doing two
 * different things -- the card grants an ally Block, the tactic stops either of you being moved.
 * *The Line* is what the tactic is about, and it sits beside Guardian's *The Door* in register.
 */
export const STRENGTH_TACTICS = {
  "The Line":
    "While an ally is adjacent to you, forced movement never moves either of you.",
  "The Door":
    /* [RULED 2026-12-31] Said as a stop the engine can make (`holdsTheWay`). */
    "An enemy that begins its move adjacent to you ends that move as soon as it enters another square "
    + "adjacent to you. You do not pin them; you stop them getting past.",
  "Immovable": "Forced movement never moves you.",
  "Ranging": "If you did not Move this turn, your ranged attacks ignore cover.",
  "The Call":
    "At the start of a round, name a square. The first ally to end a move there draws fate with "
    + "advantage on their next attack.",
  "No Second Thought":
    "When an enemy drops to 0 Health from your Strike, Move 1 at once.",
  /* [RULED 2026-12-31] A modifier, not a wall: the blow is answered, and answered badly. */
  "The Charge":
    "If you moved 3 or more squares in a straight line this turn, the reductions of reactions that "
    + "answer your Strike are halved, rounded down.",
  /* [RULED 2026-12-31] More damage, less protection, and nothing else. */
  "Forward Only":
    "Your Strikes draw fate with advantage, and so does every attack against you.",
  "The Firing Step":
    "Your ranged attacks never take the ranged-in-melee penalty.",
  "The Crowd Wants Blood":
    /* [RULED 2026-12-29] Crisp: an adjacent attacker, and the two reactions that reduce. */
    "Your Parry and Block fire on every hit an adjacent enemy lands on you, serious or not.",
  "The Alley":
    /* [RULED 2026-12-31] Leaving is leaving the squares beside you; one beside you to another is not. */
    "While both your hands are empty, an enemy adjacent to you may not leave the squares adjacent "
    + "to you except by forced movement.",
  "Never Leave Them":
    "When an ally adjacent to you moves away, you may Move 1 as a reaction to follow, paid like "
    + "any reaction: one upright card from your hand and one Stamina."
};
