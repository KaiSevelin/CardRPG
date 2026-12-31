/**
 * Way of Faith: its pool, its Signatures and the Tactics its titles carry.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

/* -------------------------------------------- */

/**
 * Way of Faith's twelve Signature miracles (way-cards 2.4).
 *
 * A miracle is the same slate as a formula and is paid for at the opposite end: *a school is what it
 * cost you to LEARN, a god is what it costs you to ASK* (way-cards 3.5). So nothing here carries a
 * learning price, and every god carries an **Obedience** instead -- which is on the node, not here,
 * because it applies to everything the god ever grants.
 *
 * **The largest gap in the game is now a spell that costs Health to cast**, at six pieces of
 * content: three of Blood Magic's and three of Vax's. Two Ways arrived at the same mechanism from
 * opposite directions -- a mage spending their own substance to buy power, and a war god counting
 * his priest's blood first -- and neither can be built without it.
 */
export const FAITH_SIGNATURES = [
  {
    name: "The Clean Hand", kind: "spell", node: "faith.eternalgod", strength: 2,
    source: "The Eternal God",
    needs: ["a blessing on the next check or attack"],
    description: "<p>Promises bind the faithful. This blessing costs one less for an ally who shares your faith.</p>",
    effect: { range: 3, targets: "oneAlly",
    text: "an ordinary failure on the ally's next check becomes a Partial. A kept Fate Miss on a check still fails. On an attack, count a Miss as +0" }
  },
  {
    name: "Breath of the Spirit", kind: "spell", node: "faith.eternalspirit", strength: 2,
    source: "The Eternal Spirit",
    /*
     * This one wanted no new trigger at all: `allyHit` has existed since the Bodyguard redirect,
     * and an ally about to be dropped is the same event whether you take the blow or mend it. It
     * was in the queue under *a reaction trigger beyond hit and arrival* because the gap had been
     * merged with Unmake's -- and that merge was wrong, which is this increment's lesson.
     */
    needs: [],
    reaction: "mend",
    /*
     * **First of the five, because the trigger only ever fires on a drop.**
     * **[RE-SCORED 2026-12-06]**
     *
     * This sat LAST at 60 under *narrower gate first*, which is the right rule for the two wards
     * that answer a Cast and the wrong one here. `redirectHit` asks `worthAnswering` for
     * `"stops the drop"` by name, so the only moment any `mend` is offered is the moment an ally
     * is about to be dropped -- and at that moment a heal is the only thing on the list that
     * addresses the event. Narrowness was ordering the five by how rarely they would fire, when
     * what the gate selects for is whether they answer at all.
     *
     * The generalised branch is what exposed it: once each spell ran its own step instead of
     * adding `param` to Health, it became readable that four of the five do something other than
     * keep the body up.
     */
    reactionPriority: 64,  /* heal 3 at any range through cover: the only answer to a drop */
    description: "<p>The spirit drifts through all the air, so distance is not a question for it.</p>",
    effect: {
      verb: "heal", param: 3, timing: "reaction", range: 99, ignoresCover: true
    }
  },
  {
    name: "The Tide Knows", kind: "spell", node: "faith.sessyfyn", strength: 2, source: "Sessyfyn",
    needs: ["two fate draws that both apply"],
    description: "<p>The sea is not fair, and today it is on your side.</p>",
    /* [2026-12-30] *Keeps both* said nothing about what two cards come to: their values add,
     * and a Miss or a Critical on either is the draw's. */
    effect: { range: 3, targets: "oneAlly",
    text: "the ally draws fate twice on their next action: both cards' values add together, "
      + "and a Miss or a Critical on either counts" }
  },
  {
    name: "The Drum", kind: "spell", node: "faith.valtor", strength: 1, source: "Valtor",
    needs: ["a bonus that waits for your next Strike"],
    description: "<p>It starts somewhere behind you and it is already in your arms.</p>",
    effect: { text: "your next Strike this turn is +3" }
  },
  {
    name: "The Borrowed Face", kind: "spell", node: "faith.fagar", strength: 3, source: "Fagar",
    needs: ["an enemy that attacks its own side"],
    description: "<p>It works once, which is the god.</p>",
    effect: { range: 3, targets: "oneEnemy",
    text: "one enemy spends this round attacking its own ally" }
  },
  {
    /*
     * The one Faith Signature the engine does everything for, and the same shape as Mind's single
     * one: a condition in an area with a saving throw. That part of the engine has been finished
     * longest, so it is where content lands intact.
     */
    name: "The Outcast's Due", kind: "spell", node: "faith.vulpet", strength: 3, source: "Vulpet",
    needs: [],
    description: "<p>Every enemy next to you turns on you, because the outcast is who the crowd "
      + "turns on. That is not a side effect; it is the prayer.</p>",
    effect: {
      verb: "cast", area: 1, areaKind: "blast",
      condition: "compelled", duration: 2, saves: { presence: 3, wits: 4 }
    }
  },
  {
    name: "Out of Barren Ground", kind: "spell", node: "faith.brendan", strength: 3,
    source: "Brendan",
    needs: [],
    description: "<p>Plant it, and wait. Nothing he gives arrives when you ask for it.</p>",
    effect: {
      verb: "heal", param: 4, range: 2, targets: "alliesInRange", delay: 2
    }
  },
  {
    name: "The Silent Hour", kind: "spell", node: "faith.grey", strength: 2, source: "The Grey",
    needs: [],
    description: "<p>Reaction, adjacent only: an enemy is Dazed and its secondary does not happen. "
      + "Close enough to touch, which is where the knife is.</p>",
    /*
     * **Dazed, not Halted**, and the difference is the ladder The Grey is built on: this is an
     * ACTION denied at strength 2 and The Grey Hour is the WHOLE TURN at strength 4. Both were
     * given Halted when the condition was built, which flattened a deliberate pair into two
     * identical cards -- and the break test found it by matching one anchor twice.
     */
    effect: { range: 1, timing: "reaction", condition: "dazed", duration: 1, saves: { presence: 3, wits: 4 } }
  },
  {
    name: "The First Taste", kind: "spell", node: "faith.purple", strength: 2,
    source: "The Purple",
    needs: [],
    description: "<p>Tainting on one adjacent enemy, and Taint for you. You are the first to "
      + "taste it, always.</p>",
    cost: { taint: 1 },
    effect: { verb: "tainting", param: 2, range: 1 }
  },
  {
    /*
     * **The upkeep came out of the field and went back into the sentence.**  [FIXED 2026-11-22]
     *
     * This wrote `whileState: "upkeep"`, which read as *the engine knows when this is standing*
     * and was the opposite: nothing collected the secondary, nothing dropped the lie when it went
     * unpaid, and `needs: []` on top of that claimed the card was finished. The six states the
     * field holds now are questions about your hands and your piles; an upkeep is a price, and a
     * price nobody collects is the one thing a cost field must not pretend to be.
     */
    /* [BUILT 2026-12-31] And now something does collect it: `heldUp` puts Upkeep on the caster,
     * which takes the secondary from the next turn until it is removed. The lie stays the GM's. */
    name: "The Rumour", kind: "spell", node: "faith.yellow", strength: 2, source: "The Yellow",
    needs: [],
    description: "<p>Name the lie before the fight.</p>",
    effect: {
      heldUp: true,
      text: "one enemy type acts as though a named lie were true, for as long as you spend a "
        + "secondary each round on it"
    }
  },
  {
    name: "The Club and the Line", kind: "spell", node: "faith.vax", strength: 2, source: "Vax",
    /*
     * The Health is built. What is not is the value: *Strike* every adjacent enemy means the club's
     * own number, and a spell is its own weapon (data/items.mjs) -- so a miracle that borrows the
     * weapon in hand is the one shape the new verb line cannot answer.
     */
    needs: ["a spell that strikes with the weapon in hand"],
    cost: { health: 2 },
    description: "<p>Strike every adjacent enemy. No free hand needed, because the club is the "
      + "holy symbol &mdash; which is the gift on the node, not on the card.</p>",
    effect: { verb: "cast", area: 1, areaKind: "blast", text: "with the weapon in hand" }
  },
  {
    name: "The Long Night", kind: "spell", node: "faith.first", strength: 3, source: "The First",
    needs: [],
    description: "<p>Health, from an adjacent living target. Taken rather than bought, and the node says what it costs to have it.</p>",
    /* [RULED 2026-12-27] The Health coming back is the god's gift, said once, on the node. */
    effect: { verb: "cast", range: 1, mod: 3 }
  },

  /* --- the four orders' Signatures, and none of them is a miracle ---
   *
   * **A miracle belongs to a god and an order does not.** An order is open to a priest of any of
   * the twelve, so a Signature miracle would have to belong to twelve lists at once or to none;
   * these are cards, which belong to the holder. That is not a compromise -- way-cards 2 gives a
   * Signature as a card in nineteen other places, and *what you do in the god's service* is an
   * action rather than a prayer.
   *
   * Three of the four need nothing the engine does not already do, which is a change from the way
   * this Way's content has gone until now: Judged is an opening and openings are published rather
   * than resisted, `block` is already Block given to somebody else, and Burn is a cost a card
   * half has always been able to pay.
   */
  {
    /*
     * The Inquisitor publishes an opening and nothing else, which is the whole design. Judged
     * does *nothing by itself* (conditions.md 1.2) and is never resisted, so this card's worth is
     * entirely in what the rest of the party is already written to do with an opening -- and it
     * makes Way of Faith the Way that hands openings out, where Shade takes them.
     */
    name: "The Writ", reaction: "heckle", kind: "card", node: "faith.inquisitor", needs: [],
    primary: [{ condition: "judged", range: 6, duration: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "No save, at range 6. Being named is not something you resist, and the whole field may "
      + "act on it."
  },
  {
    /* Block given away rather than kept: the effect `block` already is, pointed at the ally and
     * never at the holder, which is the order's rule written as a card.
     * [RULED 2026-12-27] It printed a Defend first, which raised the holder's own shield, and a
     * Block reaction, which answered a hit on the holder: two halves of a card that says *never to
     * you* defending you. Both went. The Block reaches every adjacent ally, as `area` says, and
     * the reaction answers for one of them. */
    name: "The Order's Shield", kind: "card", node: "faith.shieldsworn", needs: [],
    primary: [{ verb: "block", param: 2, area: 1 }],
    secondary: [{ verb: "block", param: 1, area: 1 }],
    reaction: "bodyguard",
    text: "The Block goes to each adjacent ally and never to you. The order does not defend itself."
  },
  {
    /*
     * The one gap of the four, and it is the order's whole method: a step that pays off a turn in
     * which you did NOT move. `charging` reads the opposite -- a turn in which you did -- so the
     * engine has half of this already and the half it has is the wrong half.
     */
    name: "The Long Silence", reaction: "block", kind: "card", node: "faith.anchorite",
    /* [BUILT 2026-12-27] Refused, before it is paid, by a figure that has Moved this turn. */
    needs: [],
    primary: [{ verb: "ready", param: 2, onlyIfStill: true }],
    secondary: [{ verb: "shake", param: 1, onlyIfStill: true }]
  },
  {
    /* Burn before the blow, which is Valtor's bargain bought with a card instead of a god. */
    name: "The Scourge", reaction: "parry", kind: "card", node: "faith.flagellant", needs: [],
    primary: [{ verb: "strike", mod: 2 }],
    secondary: [{ verb: "move", param: 2 }],
    costs: { primary: { strain: 1 } },
    text: "Burn 1, paid before the blow lands. The drums, the dance and the whip make the same "
      + "argument: pay first, strike harder."
  }
];

/* -------------------------------------------- */

/**
 * **Way of Faith's cards.**  **[BUILT 2026-11-26]**
 *
 * Mind's pool makes the argument for both (way-mind.mjs): a prepared spell is cast off a \u2726 Cast
 * half now, and neither magical Way had a card to cast from. `faith.pilgrimage` granted **Hold the
 * Line** -- Defend, then Strike \u22121 -- to a priest.
 *
 * **The axis is Support, so these cast at somebody's side.** Faith's claim is *what you do for the
 * people beside you rather than to the people in front of you*, and the shape that makes on a card
 * is the **second step on the same half**: the cast goes out and a Block, a mend or a blessing goes
 * to the man next to you in the same breath. That is the half of the vocabulary `#castWith`
 * deliberately will not fold into a spell, and it is the half this Way is written out of.
 */
export const FAITH_CARDS = [
  {
    /*
     * The sworn's plain card. A point on the cast and a Defend underneath, because a priest who
     * has nothing to say this turn is still standing in the line -- which is the whole difference
     * between this pool's floor and the scholar's.
     */
    name: "The Office", copies: 1, pool: "faith", needs: [], reaction: "parry",
    primary: [{ verb: "cast", mod: 1 }],
    secondary: [{ verb: "defend" }],
    text: "The hours are kept whether or not anything is asked of them."
  },
  {
    /*
     * The Way's thesis as one card, and the pattern the other four follow: the miracle at the enemy
     * and the Block at the ally, in the same half. *The Order's Shield* already gives Block away
     * and never to the holder; this is that sentence with a cast in front of it.
     */
    name: "The Arm Across", reaction: "bodyguard", copies: 1, pool: "faith", needs: [],
    /* [RULED 2026-12-27] `area`, not `range`: the Block reaches every adjacent ally, and says so. */
    primary: [{ verb: "cast" }, { verb: "block", param: 1, area: 1 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "The Block goes to each adjacent ally. You are busy."
  },
  {
    /*
     * The other half of the same idea, paid for rather than given: Faith's Burn card, and the
     * mirror of Mind's *The Long Formula*. The heal is on the **secondary**, so the card is a
     * choice between a hard miracle and a quiet one rather than both at once -- core-rules 3 does
     * not let you play both halves of one card, and that is what makes this a decision.
     */
    name: "The Vow Spoken", reaction: "heckle", copies: 1, pool: "faith", needs: [],
    primary: [{ verb: "cast", mod: 2 }],
    secondary: [{ verb: "heal", param: 2 }],
    /* [RULED 2026-12-29] The mending is spent like every other Heal 2 card: free, it was a heal
     * on every draw that Second Wind, Bind the Wound and Dig In each give up a card for. */
    costs: { primary: { strain: 1 }, secondary: { spent: true } },
    text: "Burn 1 on the vow, or spend the card on the mending. Not both."
  },
  {
    /*
     * A blessing riding beside the cast, written the way *The Writ* writes a condition: a step with
     * a condition and no verb **is** the condition, and `targets` points it at an ally so the
     * engine offers the right tokens. Blessed is the god's own tell and it is never resisted,
     * because nobody resists being prayed for.
     */
    name: "The Long Prayer", reaction: "bodyguard", copies: 1, pool: "faith", needs: [],
    primary: [{ verb: "cast" }, { condition: "blessed", duration: 1, range: 2, targets: "oneAlly" }],
    secondary: [{ verb: "move", param: 1 }],
    text: "One ally within 2 is Blessed: a Critical in their fate deck until it is drawn. No save: "
      + "nobody resists being prayed for."
  },
  {
    /*
     * The miracle that goes where cover does not reach, which is the one straight-through this Way
     * has any claim to: a god is not standing behind the barrel. `ignoresCover` rather than
     * `ignoresBlock`, which is Mind's -- a shield is a thing a man raises and cover is a thing the
     * field gives him, and the two Ways answer different ones.
     */
    name: "Nothing Between", reaction: "block", copies: 1, pool: "faith", needs: [],
    primary: [{ verb: "cast", mod: -1, ignoresCover: true }],
    secondary: [{ verb: "move", param: 1 }],
    text: "Cover is a fact about the field, not about the god. Answers none of it."
  },
  {
    /*
     * The support card whose support is in the bottom row: the cast on top, and a reaction that
     * takes a blow meant for somebody else. `bodyguard` is the one reaction in the game that is
     * entirely about the person beside you, which makes it this Way's and nobody else's.
     */
    name: "Answer the Call", copies: 1, pool: "faith", needs: [], reaction: "bodyguard",
    primary: [{ verb: "cast" }],
    secondary: [{ verb: "ready" }],
    text: "Somebody is owed, and the Way is what they ask."
  }
];

/* -------------------------------------------- */

/**
 * The miracles a Faith minor node hands over (way-cards 3.5).
 *
 * The same rule Mind's pool follows, and easier here: a god's branch leads nowhere but deeper into
 * that god, so a minor node's miracle is always its own god's. Nothing on a Valtor run could hand
 * out a miracle of The Grey without an edge between religions, and there are none -- the religions
 * are the exclusive groups.
 */
export const FAITH_POOL = [
  {
    name: "Name the Guilty", strength: 1, pool: "faith", source: "The Eternal God", needs: [],
    description: "<p>No save. Being named is not something you resist.</p>",
    /* No verb: a step with a condition and no verb IS the condition, and an opening never saves. */
    effect: { range: 6, condition: "judged", duration: 1 }
  },
  {
    name: "Steady the Hand", strength: 1, pool: "faith", source: "The Eternal God",
    needs: [],
    /* [RULED 2026-12-27] It ENDS Compelled, as way-cards prints it, and the accusation is built. */
    description: "<p>Ends Compelled on an ally, and accuses whoever put it there.</p>",
    effect: { verb: "lift", condition: "compelled", range: 3, accuses: true }
  },
  {
    name: "Lay On", strength: 1, pool: "faith", source: "The Eternal Spirit", needs: [],
    description: "<p>Hands, without the touch: the air between you carries it.</p>",
    effect: { verb: "heal", param: 2, range: 3 }
  },
  {
    name: "A Word for You", strength: 1, pool: "faith", source: "The Eternal Spirit", needs: [],
    description: "<p>Blessed: a temporary Critical in their fate deck, until it is drawn. The "
      + "spirit says one word, and the next thing they try goes right.</p>",
    effect: { range: 3, condition: "blessed" }
  },
  {
    /*
     * **Wet's payoff, outside the school that sets it.**  **[BUILT 2026-12-11]** Every reader of
     * Wet was Elemental -- *Lightning* and *Frost* -- so a party without that mage got nothing
     * from *Undertow* or a Burst Skin. The sea's own god reads the water her *Undertow* leaves.
     */
    name: "The Sea Takes Back", strength: 1, pool: "faith", source: "Sessyfyn", needs: [],
    description: "<p>A Cast that lands far harder on a Wet target: the water already on them "
      + "remembers where it came from.</p>",
    effect: { verb: "cast", range: 3, mod: 1, when: { needs: "wet", mod: 4 } }
  },
  {
    name: "Undertow", strength: 2, pool: "faith", source: "Sessyfyn", needs: [],
    description: "<p>Wet as well. The water takes them where it was going anyway.</p>",
    effect: {
      verb: "cast", range: 3, area: 2, areaKind: "blast", condition: "wet", duration: 1,
      text: "every target is moved 1 square you choose"
    }
  },
  {
    name: "No Step Back", strength: 2, pool: "faith", source: "Valtor",
    needs: [],
    description: "<p>Every ally around you gains Block until your next turn. Valtor's answer to "
      + "being outnumbered is that nobody moves.</p>",
    effect: { verb: "block", param: 2, area: 2 }
  },
  {
    name: "The Second Thought", strength: 1, pool: "faith", source: "Fagar",
    /* The gap said "an enemy that loses a half", and Dazed IS that: `blocksSecondary` has
     * been on it since there were conditions, `noSecondary` reads it on the actor, and the tray
     * greys the half out. The card described a built mechanic in prose for as long as it existed. */
    needs: [],
    description: "<p>One enemy spends its secondary this round doing nothing.</p>",
    /* Marked on a Partial, as the other three Dazed cards take it. Not a longer Dazed: the
     * description says *this round*, and a duration this card does not print is a rule the player
     * cannot read off it. */
    effect: {
      range: 3, condition: "dazed", duration: 1, saves: { presence: 5, wits: 6 }, lesser: "marked"
    }
  },
  {
    /* **The distance is measured now and the repetition is not.**  [FIXED 2026-11-22]
     * `noAllyNear` asks `alliesOf` within 2, which is the gap this card named -- and what is left
     * is a heal that comes round at the start of every turn for as long as the state holds.
     * `delay` books ONE turn; nothing books every turn, and the gap says that instead. */
    name: "Alone on the Road", strength: 1, pool: "faith", source: "Vulpet",
    /* [RULED 2026-12-29] It lasts until the fight ends: `repeats` books the heal again at the
     * start of each of the caster's turns, and each one waits on the same state as the cast. */
    needs: [],
    description: "<p>The road heals you while you walk it alone. No ally may heal a "
      + "priest of hers; this is healing that needs nobody.</p>",
    effect: {
      /* [RULED 2026-12-29] 1 a turn: 2 every turn for the fight was more than Lay On at the same strength. */
      verb: "heal", param: 1, whileState: "noAllyNear", repeats: "turnStart"
    }
  },
  {
    name: "Full Belly", strength: 1, pool: "faith", source: "Brendan",
    needs: ["a one-off bonus to the next rest"],
    description: "<p>Out of combat: the party's next rest returns one extra token.</p>",
    effect: { timing: "outOfCombat", text: "the party's next rest returns one extra token" }
  },
  {
    name: "Grey Judgement", strength: 2, pool: "faith", source: "The Grey",
    needs: ["moving a figure's place in the round"],
    description: "<p>Whatever its initiative.</p>",
    effect: { range: 1, text: "a Judged adjacent enemy acts last this round" }
  },
  {
    /*
     * **Faith's way to Marked, and it went to the god whose whole register it is.**
     * **[BUILT 2026-12-11]**
     *
     * Every Way sets its own opening and may set another Way's through one school or god
     * (way-cards 1.6): Divination Marks for Mind, the Poison school knocks Off Balance, Sessyfyn
     * leaves things Wet. Faith had Judged and Wet and no Mark, and the Grey is the obvious door --
     * an assassin cult choosing who dies next is what Marked is a picture of.
     *
     * **Adjacent, because every miracle of The Grey is**, and the obedience is the price: *Name the
     * Guilty* lays its opening from six squares away, and this one has to be close enough to touch.
     * So it lasts **two** rounds rather than one, which is what the risk buys -- a priest who walked
     * up to the thing has paid for the party's second round of it.
     *
     * No save, for the reason Name the Guilty has none: an opening is never resisted.
     */
    name: "A Hand on the Shoulder", strength: 1, pool: "faith", source: "The Grey", needs: [],
    description: "<p>Adjacent only. A hand on the shoulder in passing, and the enemy is Marked. No "
      + "save: nobody feels it until the knives arrive.</p>",
    effect: { range: 1, condition: "marked", duration: 2 }
  },
  {
    /*
     * **The Taint came OUT of the field when the field started working.** [FIXED 2026-11-21]
     *
     * `cost.taint` was written here beside a note saying the trigger stays prose, which was safe
     * for exactly as long as nothing charged it. `payToCast` charges it now, at every cast -- and
     * this card's price is owed *only on a Miss*, so the working field would have billed a priest
     * for the two casts in three that land. A cost field means *what casting this costs*, and a
     * conditional price is not that.
     *
     * So the number goes back into the card's own text, where the table applies it, and the gap is
     * named rather than hidden: nothing in the engine can charge after an outcome is known. That is
     * a real mechanism -- *The Kingmaker's Draught* wants its mirror image, a price REFUNDED when
     * the target dies -- and the two of them are the same piece of work from opposite ends.
     */
    /*
     * **Poisoned had a dozen setters and no payoff at all.**  **[BUILT 2026-12-11]** The god of
     * poisons is the one to read it, and *Scorch*'s shape is the one to read it with: the dose
     * doubles on a target already carrying one. Adjacent, like *Taste of the Rot* beside it.
     */
    name: "The Second Dose", strength: 1, pool: "faith", source: "The Purple", needs: [],
    description: "<p>The second dose is the one that was meant.</p>",
    effect: {
      range: 1, condition: "poisoned", intensity: 1, duration: 2, saves: { might: 3, agility: 4 },
      doubleWhen: "poisoned"
    }
  },
  {
    name: "Taste of the Rot", strength: 1, pool: "faith", source: "The Purple",
    /* [RULED 2026-12-27] The god is paid every time, hit or miss: a plain Taint cost. */
    needs: [],
    description: "<p>One adjacent enemy, hurt and thrown off balance, no save. The god is paid "
      + "whether or not it worked.</p>",
    cost: { taint: 1 },
    effect: { verb: "cast", range: 1, mod: 1, condition: "offBalance", duration: 1 }
  },
  {
    name: "The Planted Word", strength: 1, pool: "faith", source: "The Yellow",
    /* The reactions half is built -- `reactionsFor` is what offers one and a type it refuses is a
     * filter -- and it is the upkeep that nothing holds, which is why the gap names the price and
     * not the effect. [FIXED 2026-11-22] [BUILT 2026-12-31] Both halves now: Upkeep holds it,
     * and `silencesType` names the targeted enemy's type, which `canReact` refuses. */
    needs: [],
    description: "<p>Name the type when you cast it.</p>",
    effect: {
      heldUp: true, silencesType: true,
      text: "one enemy type cannot play reactions, for as long as you spend a secondary each round"
    }
  },
  {
    name: "Stand Where I Stand", strength: 1, pool: "faith", source: "Vax",
    /* Was *a floor under an ally's Health*, which is the same mechanism as *Nothing Left to
     * Take*'s floor under your own wearing a second name -- and two names for one job is how a
     * queue comes to be ordered by what got written down first. [2026-11-22] */
    /*
     * **Built, and the mechanism is a condition.**  **[BUILT 2026-12-06]**
     *
     * The gap was *a floor under a figure's Health*, and what it needed first was a single place
     * where Health goes down: six sites wrote the subtraction by hand, so a floor added to three
     * of them would have been true against a sword and false against a fire. `hurt` is that place
     * now and `floorsHealth` is the flag it reads.
     *
     * **Unbowed rather than an aura**, because the game already has one way to hold a timed
     * effect that ticks, shows on the sheet and can be dispelled. The card says *allies adjacent
     * to you*, so adjacency is read where the card reads it -- at the cast, through
     * `adjacentAllies` -- and the clock takes it from there. Walk away afterwards and you keep it
     * until your next turn, which is what *until your next turn* says.
     */
    needs: [],
    cost: { health: 2 },
    description: "<p>Until the end of your next turn. His miracles are paid in yours.</p>",
    effect: { range: 1, targets: "adjacentAllies", condition: "unbowed", duration: 1,
    text: "adjacent allies cannot be reduced below 1 Health" }
  },
  {
    /*
     * The one Health price the field cannot hold: *1 Health per ally* is a cost that depends on
     * where everyone is standing, and `cost.health` is a number. A variable price is a second
     * mechanism, not a bigger number, so it stays in the queue and says so.
     */
    /*
     * Still blocked, and on two different things now that the Block grant exists: the price scales
     * with the line and the AMOUNT is the caster's own armour rather than a number on the card.
     * Both are reasons a fixed `param` cannot hold it, and naming them apart is what the list is
     * for -- the old single string hid that this card needed two unrelated mechanisms.
     */
    name: "The Shield Line", strength: 2, pool: "faith", source: "Vax",
    needs: ["Block equal to the caster's own armour"],
    description: "<p>Each of them keeps it until their own next turn. Health for every ally, so a "
      + "long line is a dear one.</p>",
    cost: { health: 1, scale: "perAlly" },
    effect: { range: 1, targets: "adjacentAllies",
    text: "adjacent allies gain your armour as Block" }
  },
  {
    name: "Measure of the Debt", strength: 2, pool: "faith", source: "The First",
    needs: ["an event when a figure's Health reaches zero"],
    description: "<p>The debt is collected whether or not you were the one who called it in.</p>",
    effect: { text: "a Judged enemy that dies this round: you gain 3 Health" }
  },
  {
    /*
     * The one miracle that charges a god's own coin on the card as well as in the obedience, and it
     * charges it FOR GOOD: each time it saves you there is less of you left to save with. A priest
     * of The First who has survived four times cannot cast at all.
     */
    name: "What Does Not Die", strength: 3, pool: "faith", source: "The First",
    needs: ["an event when a figure's Health reaches zero"],
    description: "<p>The slot is gone for good.</p>",
    effect: { text: "drop to 1 instead of 0, and lose a spell slot for good" }
  },

  /*
   * --- The Eternal God, four miracles, and the one that reads its own opening ---
   *
   * *The Weight of It* only works on a **Judged** enemy, which looks like the gating an opening is
   * forbidden to do (way-cards 1.6) -- and is not, for the reason rule 3a gives: Judged is applied
   * by *Name the Guilty*, which is a miracle of the same god and in the same book. A priest who
   * prepared both arranged this; nobody is waiting on a draw.
   */
  {
    name: "The Weight of It", strength: 2, pool: "faith", source: "The Eternal God",
    needs: ["armour counted as zero against everyone"],
    description: "<p>Named, and then weighed. For one round its armour is worth nothing to "
      + "anybody on the field, which is a gift to the whole line rather than to you.</p>",
    effect: {
      range: 6,
      text: "a Judged enemy's armour counts 0 against everyone until your next turn"
    }
  },
  {
    /*
     * The only content in the game that makes a spell CHEAPER, and it is priced in the one
     * resource a priest of the clean body is supposed to spend: cards. A ten-card deck is four
     * below a Warrior's and the reason to accept that is here.
     */
    name: "The Narrow Path", strength: 1, pool: "faith", source: "The Eternal God",
    needs: ["a slot cost that a deck size changes"],
    description: "<p>Less to carry, less to remember, and the words come easier. A thin deck is "
      + "the clean body, written as arithmetic.</p>",
    effect: {
      whileState: "thinDeck",
      /* Not a price this step pays but a discount on every other: `cost` is what a step charges,
       * and a spell that makes OTHER spells cheaper has nowhere to put that yet. */
      text: "your miracles cost 1 slot less (min 1)"
    }
  },
  {
    /*
     * The clean body, after it has stopped being a body. The Eternal God's four are all about
     * keeping one whole; this is the rite for when that has failed, and it is deliberately the
     * same answer Necromancy's *The Quiet Ground* gives from the other end of the argument --
     * two Ways afraid of the same thing and agreeing about the remedy.
     */
    name: "The Washing of the Dead", strength: 0, nights: 1, pool: "faith",
    source: "The Eternal God",
    needs: [],
    description: "<p>A night's vigil, and the body washed and named. What was taken from them "
      + "goes back into the ground with them.</p>",
    effect: { timing: "ritual", text: "one body laid properly: nothing of them walks or answers" }
  },
  {
    name: "The Clean Field", strength: 4, pool: "faith", source: "The Eternal God",
    needs: ["an enemy that loses a half"],
    description: "<p>For one round nobody on the other side does anything but their main business, "
      + "anywhere on the field.</p>",
    effect: { text: "until your next turn no enemy may play a secondary" }
  },
  {
    name: "The Body Made Clean", strength: 5, pool: "faith", source: "The Eternal God",
    needs: ["healing and lifting over every ally at once",
      "a deck size an effect sets until the day ends"],
    description: "<p>Everybody whole, and nothing on anybody. You will play out the day from a "
      + "handful of cards, which is the god's point: the body is clean and the "
      + "hand is empty.</p>",
    effect: {
      targets: "everyAlly",
      text: "every ally is healed to full and every condition is Lifted and Shaken off. Your "
        + "action deck is 6 cards for the rest of the day"
    }
  },

  /*
   * --- The Eternal Spirit, four miracles, and the only one that takes a condition onto itself ---
   */
  {
    name: "Bear It for Them", strength: 2, pool: "faith", source: "The Eternal Spirit",
    reaction: "mend",
    /* Fourth: the same job as *Shake It Off* -- a condition off the ally -- at a worse price, and
     * with no mechanism for moving one between figures. Below the spell that can actually shed it
     * for that reason, and above *The Turning Tide* because what it promises is at least aimed at
     * the ally rather than at the caster's own luck. */
    reactionPriority: 61,  /* also conditions, and it moves them onto you -- a price of its own */
    needs: ["a condition moved from one figure to another"],
    description: "<p>Whatever is on them is on you instead, at its full duration. The Spirit's "
      + "priests can do this, and they would.</p>",
    effect: { range: 3, timing: "reaction", targets: "oneAlly",
    text: "move one condition off an ally and onto yourself" }
  },
  {
    /*
     * Blessed and Cursed each shuffle a card into a fate deck by themselves (core-rules 6), so
     * lifting the condition takes its card with it -- the condition OWNS the card. That is why
     * this miracle, which reads as though it needed a second mechanism, needs none.
     */
    name: "A Word Withdrawn", strength: 1, pool: "faith", source: "The Eternal Spirit",
    needs: [],
    description: "<p>The marker and the card both: a blessing withdrawn is a Critical taken back "
      + "out of the deck, and a curse withdrawn is a Miss. It works on anybody, including the "
      + "enemy you blessed by mistake.</p>",
    /* [FIXED 2026-12-30] The Lift took Blessed alone: `alsoLifts` is what lets it reach a Cursed. */
    effect: { verb: "lift", range: 3, condition: "blessed", alsoLifts: "cursed", text: "or Cursed" }
  },
  {
    name: "The Air Between", strength: 4, pool: "faith", source: "The Eternal Spirit",
    /* [RULED 2026-12-31] It granted *one extra reaction per trigger*, and every reaction that
     * answers already fires (core-rules 3), so it granted nothing. What it gives now is the price. */
    needs: [],
    description: "<p>For a round the first answer each of them makes comes on the Spirit's breath "
      + "and not their own.</p>",
    effect: { targets: "everyAlly", freeReaction: true,
    text: "until your next turn, each ally's first reaction costs no Stamina" }
  },
  {
    name: "Breath for the Dying", strength: 5, pool: "faith", source: "The Eternal Spirit",
    needs: ["an event when a figure's Health reaches zero",
      "a ban on carrying anything for the rest of the day"],
    description: "<p>Until tomorrow, which in a dungeon is a real price and not a flourish.</p>",
    effect: {
      targets: "everyAlly",
      text: "every ally at 0 Health stands at half Health. You may carry nothing for the rest "
        + "of the day"
    }
  },

  /*
   * --- Sessyfyn, three miracles, and a price that was already a condition ---
   *
   * *The Turning Tide* pays with "a temporary Miss in your own fate deck", which is **Cursed**
   * exactly as conditions.md defines it -- so the god's price needed no mechanism at all. It is the
   * clearest case in the twenty-four of a price that was already in the engine under another name.
   */
  {
    name: "The Turning Tide", strength: 2, pool: "faith", source: "Sessyfyn",
    reaction: "mend",
    /*
     * **Last of the five, and the Cursed is out of the effect.**  **[FIXED 2026-12-06]**
     *
     * The comment here used to read *answers by cursing the other side*, which is not what the
     * card says: the ally redraws and keeps the second, and **the Miss is the caster's**. The
     * price was written into `effect.condition`, where it was the one field the engine reads as
     * *what this puts on the target* -- `resolveCondition` is handed the spell's target at all
     * four call sites, so both the cast path (tray.mjs) and the mend branch were putting Cursed
     * on the ally being saved. A price in the effect slot is a price charged to the wrong person.
     *
     * So it comes out, and the gap is named instead. `cost` holds health, taint, strain and skill
     * cards; a condition charged on the caster is the fifth currency and has no field, which is
     * also why nothing complained.
     */
    reactionPriority: 60,  /* nothing of it reaches the engine yet, so it goes behind the four */
    needs: ["a reaction trigger on an ally's turn",
      "a fate redraw an ally must keep the second of",
      "a condition charged as a price on the caster"],
    description: "<p>The sea is not fair. They draw again and must keep the second card, and a "
      + "Miss joins your own deck for having asked.</p>",
    effect: {
      range: 3,
      timing: "reaction", targets: "oneAlly",
      text: "an ally redraws a fate card and keeps the second. The Cursed is yours"
    }
  },
  {
    name: "The Spring Tide", strength: 4, pool: "faith", source: "Sessyfyn",
    needs: ["two fate draws that both apply"],
    description: "<p>For a round the whole party has the tide with them: every draw doubled, and "
      + "all of it counts.</p>",
    effect: { targets: "everyAlly",
    text: "until your next turn every ally draws fate twice on each action: both cards' values "
      + "add together, and a Miss or a Critical on either counts" }
  },
  {
    /*
     * The god's 5, and the only miracle that changes the game rather than the fight: one deck for
     * everybody means your luck and theirs are the same luck. A priest of the sea thinks that is
     * obviously correct.
     */
    name: "The Sea Decides", strength: 5, pool: "faith", source: "Sessyfyn",
    needs: ["one fate deck shared by the whole field"],
    description: "<p>For the rest of the fight nobody has their own luck, which is the fairest thing the sea has ever done.</p>",
    effect: { text: "shuffle every fate deck on the field into one; everyone draws from it" }
  },

  /*
   * --- Valtor, three miracles, and a price that is NOT a gap ---
   *
   * Every miracle of Valtor's costs Burn, and Burn is a cost a card half pays
   * (data/items.mjs). On a miracle it is an **obedience** -- the GM's, like a vow -- which is why
   * none of these carries a gap for it. The war god counts his priest's blood first and the engine
   * is not asked to do the counting.
   */
  {
    /* [RENAMED 2026-12-27] Was *The Charge*, the Knight's Tactic's name. */
    name: "All at Once", strength: 2, pool: "faith", source: "Valtor",
    needs: [],
    description: "<p>A Burn, and the whole line moves at once, the way one body would.</p>",
    cost: { strain: 2 },
    effect: { area: 2, targets: "alliesInRange",
    text: "every ally within 2 may Move their full value, at once, now" }
  },
  {
    name: "The War Drum", strength: 4, pool: "faith", source: "Valtor",
    needs: ["a second primary in one turn"],
    description: "<p>Burn, and everybody near you strikes again, bought with pain instead of blood.</p>",
    cost: { strain: 3 },
    /* [RULED 2026-12-29] One extra primary each, the party's Second Heartbeat: a whole turn for
     * every ally at strength 4 outran The Last Drop's one turn at 5. */
    effect: { area: 2, targets: "alliesInRange",
    text: "every ally within 2 plays one extra primary, now" }
  },
  {
    name: "Valtor's Own", strength: 5, pool: "faith", source: "Valtor",
    needs: ["two secondaries every turn until the fight ends"],
    description: "<p>Your whole hand, burned, and from then on you act like a small army.</p>",
    cost: { strain: 1, scale: "wholeHand" },
    effect: {
      text: "for the rest of the fight you play a primary and two secondaries each turn"
    }
  },

  /*
   * --- Fagar, three miracles, and the intent cards ---
   *
   * Two miracles of two different gods want to look at the enemy's **intent card** -- Fagar's
   * small one and Divination's thesis -- and they carry one string between them, because showing a
   * player an intent card is one piece of work whichever god asked.
   */
  {
    name: "The Second Face", strength: 1, pool: "faith", source: "Fagar",
    needs: ["an enemy's intent cards, shown in order"],
    description: "<p>You know what one of them is going to do before anybody moves. "
      + "Fagar's whole theology is that this is enough.</p>",
    effect: { text: "read one enemy's intent card for this round before anyone acts" }
  },
  {
    name: "The Mask of the Captain", strength: 4, pool: "faith", source: "Fagar",
    needs: ["playing an enemy's turn for them"],
    description: "<p>With its cards, against its own side. The trick works once and everybody remembers your face afterwards.</p>",
    /* [2026-12-30] Within 3 and on a failed save, as Possession is: it said neither. */
    effect: { range: 3, targets: "oneEnemy",
      text: "on a failed save with Presence 5 or Wits 6, the enemy obeys you for a round -- you "
        + "play its turn" }
  },
  {
    name: "Everyone Wears His Face", strength: 5, pool: "faith", source: "Fagar",
    needs: ["an enemy that attacks its own side"],
    description: "<p>No enemy can tell friend from foe, and nobody is guessing: every blow they "
      + "throw lands on their own.</p>",
    effect: { range: 3, targets: "enemiesInRange",
    text: "until your next turn each attack they make targets another enemy" }
  },

  /*
   * --- Vulpet, three miracles, and the god who makes you worth helping least ---
   */
  {
    name: "Nobody's Friend", strength: 2, pool: "faith", source: "Vulpet",
    needs: ["an ally forbidden to heal or shield one figure"],
    description: "<p>One of them is alone now, and none of its own will come near it. Vulpet's "
      + "priests understand this condition from the inside.</p>",
    effect: {
      range: 3,
      targets: "oneEnemy",
      text: "until your next turn none of its allies may Heal it, take a hit for it, or redirect "
        + "a hit from it"
    }
  },
  {
    /*
     * Vulpet's axis is Preparation and his people are the ones nobody will look for. Two nights
     * of walking badly is the price, and it is the god's whole doctrine: you are not hidden, you
     * are simply not worth the asking after.
     */
    name: "The Outcast's Road", strength: 0, nights: 2, pool: "faith", source: "Vulpet",
    needs: [],
    description: "<p>Nights off the road, sleeping cold and leaving nothing. You and those with "
      + "you cannot be tracked, named or asked after until you stop walking.</p>",
    effect: { timing: "ritual", text: "the party cannot be tracked or asked after while they keep walking" }
  },
  {
    name: "The Driven Out", strength: 4, pool: "faith", source: "Vulpet",
    needs: ["Block that counts how many it caught"],
    description: "<p>Everything near you wants you and nothing else, and you are better shielded "
      + "for each one of them. It is a good trade and a terrible position.</p>",
    effect: {
      /* [RULED 2026-12-27] Every enemy within reach of you, Roar's shape: an area with no kind
       * fell back to whoever was targeted. */
      targets: "enemiesInRange", range: 3, condition: "compelled", duration: 1, saves: { presence: 5, wits: 6 },
      text: "and you gain Block 3 for each enemy Compelled"
    }
  },
  {
    /*
     * The god's 5, and the only miracle whose drawback is the whole point: you have removed the
     * fight and you are lying on the floor by yourself when it comes back. Vulpet is the god of
     * the outcast and this is what she offers.
     */
    name: "The Land Beneath", strength: 5, pool: "faith", source: "Vulpet",
    needs: ["a figure taken off the board and put back later"],
    description: "<p>The ground opens and takes them, and gives them back when it is ready. "
      + "You are left lying there, alone, and it is entirely your own doing.</p>",
    effect: {
      area: 2,
      targets: "enemiesInRange",
      delay: 3,
      /* The delay is when they COME BACK, which is the one thing this card needed a field for.
       * The rest -- gone in the meantime, and you Prone for doing it -- is still prose. */
      text: "every enemy within 2 is gone until then. You are Prone"
    }
  },

  /*
   * --- Brendan, three miracles, and all three resolve on a turn that has not happened ---
   *
   * One string between them, and it is the string *On the Third Day* named: growth out of barren
   * ground is a god whose miracles are all delayed, and a delayed effect is one mechanism however
   * many turns it waits.
   */
  {
    /* [RULED 2026-12-29] Strength 3: a full heal at 2 outweighed everything else at 2. */
    name: "The Slow Mercy", strength: 3, pool: "faith", source: "Brendan",
    needs: [],
    description: "<p>Name them now. They are whole when it comes due, which is either too late "
      + "or exactly right.</p>",
    effect: {
      range: 3, targets: "oneAlly",
      delay: 3,
      text: "healed to full"
    }
  },
  {
    /*
     * Brendan is *growth out of barren ground*, and every miracle of his so far does it to a
     * person in a fight. This does it to the ground, which is the god the villages actually pray
     * to -- and a priest who can do it is a priest who gets fed.
     */
    name: "The Blessed Furrow", strength: 0, nights: 1, pool: "faith", source: "Brendan",
    needs: [],
    description: "<p>A night in a field nobody can farm. By morning it will carry one crop, and "
      + "everyone within a day's walk will know who stood in it.</p>",
    effect: { timing: "ritual", text: "one barren field carries one crop" }
  },
  {
    name: "The Orchard", strength: 4, pool: "faith", source: "Brendan",
    needs: [],
    description: "<p>What you plant now feeds the whole party later. Planting is the god's only "
      + "verb.</p>",
    effect: {
      verb: "heal", param: 4, targets: "everyAlly", delay: 2,
      text: "and sheds one condition"
    }
  },
  {
    /*
     * The god's 5, and it raises the dead on a four-turn delay -- which means casting it is a bet
     * that the fight lasts. Brendan does not do anything quickly and will not start now.
     */
    name: "What Grows Out of Us", strength: 5, pool: "faith", source: "Brendan",
    needs: ["a figure a spell puts on the map"],
    description: "<p>Everybody stands up, the ones who had stopped being people and started "
      + "being ground among them.</p>",
    effect: {
      targets: "everyAlly", delay: 4,
      /* [RULED 2026-12-29] The dead of this fight only: a resurrection of everyone, for good, is
       * more than any other 5 gives. */
      text: "every ally stands at full Health, and an ally who died in this fight stands with them"
    }
  },

  /*
   * --- The Grey, three miracles, all adjacent, and the shortest card in the game ---
   */
  {
    name: "The Close Work", strength: 2, pool: "faith", source: "The Grey",
    reaction: "deflect",
    reactionPriority: 80,  /* the only answer to a Strike, so nothing competes with it */
    /*
     * **Built, and it had gone on saying it was not.**  **[FIXED 2026-12-06]**
     *
     * This read `needs: ["an enemy that attacks its own side"]` while `deflectHit` -- the function
     * whose whole doc comment is *the blow moved onto one of the attacker's own, which is The
     * Grey's whole register* -- has been wired into the resolver since the deflect key was added.
     * The card was the reason that key exists.
     *
     * The gap string survived because it is **shared with three cards that do still want it**:
     * *The Borrowed Face*, *Everyone Wears His Face* and *The Crowded Room* all ask for a
     * **round** of it -- every attack an enemy makes lands on its own side, for a turn, chosen by
     * a rule or by a fate draw. That is a state on a creature's targeting. This is one blow moved
     * on a reaction, and the two are not the same work: building the second did not build the
     * first, so the gap stayed open and this card stayed on it.
     *
     * The queue counted four pieces of content waiting on one mechanism and three were the truth.
     * A shared gap string is right whenever the work really is shared and is the easiest way for a
     * finished card to keep asking -- so the rot check now owns this one (test/validate.mjs).
     */
    needs: [],
    description: "<p>You move his arm. The man behind him takes it, and neither of them "
      + "understands what happened.</p>",
    effect: { timing: "reaction", text: "adjacent: an enemy's Strike hits the nearest other enemy instead" }
  },
  {
    /*
     * The Grey is the silent approach, and this is its other half: the approach nobody ever knew
     * happened. A night, and there is nothing to find -- which is a service a party pays for far
     * more often than they admit.
     */
    name: "The Unnamed Grave", strength: 0, nights: 1, pool: "faith", source: "The Grey",
    needs: [],
    description: "<p>A night, a shovel, and no words said over it. There is no grave to find: no "
      + "trace, no name, and nothing that can be asked about it.</p>",
    effect: { timing: "ritual", text: "one burial nobody can find, name or ask after" }
  },
  {
    name: "The Grey Hour", strength: 4, pool: "faith", source: "The Grey",
    /* [2026-12-27] Both gaps closed: Halted denies the turn, and a reaction-timed spell is cast
     * on anybody's turn, which is The Silent Hour's shape one rung down. */
    needs: [],
    description: "<p>Its whole turn does not happen. Not interrupted &mdash; it simply never "
      + "took place, and the round moves on without it.</p>",
    /* A Lore save 7 since the rules review (C1): a whole lost turn costs the target on its own. */
    effect: { range: 1, timing: "reaction", condition: "halted", duration: 1, saves: { lore: 5, presence: 6 } }
  },
  {
    /*
     * The god's 5, and the only content in the game that kills without a draw. It is a sentence
     * long because there is nothing to resolve: no save, no fate card, no armour, no Block. The
     * price is the god's own, paid continuously, and the knife is the whole theology.
     */
    name: "The Silent Knife", strength: 5, pool: "faith", source: "The Grey",
    /* [RULED 2026-12-27] Only an enemy unaware of you -- one that has not acted this fight, the
     * test One Opening already uses -- and it saves, hard. A kill with no answer at all ended
     * any fight on the first turn, the Queen's included. */
    needs: ["a kill on a failed save, against an enemy that has not yet acted"],
    description: "<p>That is what a god of the silent approach has instead of a spell.</p>",
    effect: { range: 1, saves: { wits: 7, agility: 8 },
      /* [RULED 2026-12-29] Not a boss: an Elite or boss survives it, Wounded and halved. */
      text: "an enemy unaware of you, one that has not yet acted this fight, is dead on a failed "
        + "save. No fate draw. An Elite or a boss is not killed: it takes a Wound and loses half its Health" }
  },

  /*
   * --- The Purple, three miracles, and a disease is not a poison ---
   *
   * `tainting` is a built verb with a slow and a fast form (config.mjs), which is why this god's
   * small miracles need nothing: the mechanism arrived with Taint itself.
   */
  {
    name: "The Brewer's Tithe", strength: 2, pool: "faith", source: "The Purple",
    needs: [],
    description: "<p>Still there next week, which is the distinction the whole cult is built on.</p>",
    effect: { verb: "tainting", param: 2, text: "slow: a disease, not a poison" }
  },
  {
    name: "The Poisoned Well", strength: 4, pool: "faith", source: "The Purple",
    needs: [],
    description: "<p>A stretch of it, fast. Everything standing in the water carries it away.</p>",
    effect: { verb: "tainting", param: 1, area: 3, areaKind: "blast", text: "fast" }
  },
  {
    name: "The Slow Failure", strength: 5, pool: "faith", source: "The Purple",
    needs: [],
    description: "<p>Tainting on them and Taint on you &mdash; enough, with the first taste, to "
      + "bring Signs of Corruption.</p>",
    cost: { taint: 2 },
    effect: { verb: "tainting", param: 3 }
  },

  /*
   * --- The Yellow, three miracles, and two of them are held up by a secondary ---
   *
   * The same mechanism *The Long Con* wants, and the same string: an effect that lasts only while
   * you keep paying a half every round is one piece of work, and this god has three users of it.
   */
  {
    name: "Half a Truth", strength: 2, pool: "faith", source: "The Yellow",
    needs: ["an ally the enemy acts as though absent"],
    description: "<p>Name one of your own. That is as good as cover and better than armour.</p>",
    effect: {
      targets: "enemiesInRange",
      text: "until your next turn enemies act as though one ally you name were not there"
    }
  },
  {
    name: "The Whole Cloth", strength: 4, pool: "faith", source: "The Yellow",
    /* [BUILT 2026-12-31] The upkeep is held (Upkeep); the belief is still the GM's to run. */
    needs: ["an enemy that counts you as an ally"],
    description: "<p>A whole kind of enemy takes you for its own, for exactly as long as you keep "
      + "paying. Stop paying and the room remembers.</p>",
    effect: {
      heldUp: true,
      text: "one enemy type believes the party are its own, for as long as you spend a secondary "
        + "each round"
    }
  },
  {
    /*
     * The god's 5, and the only miracle that edits the fiction rather than the fight: the GM runs
     * the fight as though the lie had always been true. There is nothing for the engine to do and
     * that is not a gap -- it is the largest thing in the twelve gods and it is all table.
     */
    name: "The Lie That Held", strength: 5, pool: "faith", source: "The Yellow",
    /* **The lie is table and the upkeep is not.**  [FIXED 2026-11-22] The note above stands: there
     * is nothing for the engine to do about a fight run as though a lie had always been true. The
     * secondary paid every round to keep it standing is a different thing entirely -- a price, with
     * a moment it comes due and a consequence for missing it -- and that half was hidden behind a
     * state field nothing read, which is how a 5 that edits the fiction came to declare itself
     * finished. [BUILT 2026-12-31] The price is collected now (Upkeep); the lie is the GM's. */
    needs: [],
    description: "<p>Name the lie when you cast it, and the GM runs the fight as though it had "
      + "always been true.</p>",
    effect: {
      heldUp: true,
      text: "a lie named before the fight is true, for as long as you spend a secondary each round"
    }
  },

  /*
   * --- Vax, two miracles, and the god who bills you per man ---
   *
   * *The Line Holds* pays 2 Health per ally, which is the same variable price *The Red Hour* and
   * *The Shield Line* pay and the same string. Three pieces of content from two Ways want one
   * mechanism, which is the clearest sign it belongs in the schema.
   */
  {
    name: "The Line Holds", strength: 4, pool: "faith", source: "Vax",
    /* [RULED 2026-12-27] Anchored: cannot be moved, and Immune to Prone and Compelled. */
    needs: [],
    description: "<p>Nobody beside you is moved, knocked down or turned. It costs Health for "
      + "every man, and Vax expects you to count them first.</p>",
    cost: { health: 2, scale: "perAlly" },
    effect: { range: 1, targets: "adjacentAllies", condition: "anchored", duration: 1 }
  },
  {
    /*
     * The god's 5, and the only miracle in the game that moves damage ONTO the caster as a
     * standing rule rather than once. "It will cost enough" is the document's own pricing and it
     * is right: a priest of Vax holding a line of four is taking four men's hits.
     */
    name: "The Amber District", strength: 5, pool: "faith", source: "Vax",
    needs: ["damage dealt to an ally dealt to you instead",
      "allies that share the caster's armour"],
    description: "<p>Your armour is theirs, your Block is theirs, and everything aimed at them "
      + "arrives in you. It will cost enough, which is how Vax prices war plainly.</p>",
    effect: {
      targets: "adjacentAllies",
      text: "until the fight ends every adjacent ally shares your armour and Block, and damage "
        + "dealt to them is dealt to you instead"
    }
  },
];

/* -------------------------------------------- */

/**
 * Way of Faith's Tactics (way-cards 2.5). Each is shaped by its god's Obedience, because a priest's
 * tactics are not theirs.
 */
/*
 * **Two were renamed, and both for the reason that renamed Infantry's.** The document gives Vax
 * *The Line*, which Way of Strength's Infantry already carries, and gives The First *What Does Not
 * Die*, which is the name of one of The First's own miracles. A player holding a card and carrying
 * a standing feature with one name doing two different things is the defect the collision check
 * exists to refuse, so way-cards 2.5 now prints the names below.
 */
export const FAITH_TACTICS = {
  /* [RULED 2026-12-30] Cover is declared, one mark for figures and obstacles alike, so the rule
   * is said in what the engine can tell apart. [RULED 2026-12-31] Casts only: the Artillerist's
   * *Ranging* is the shot through cover, and a Tactic may not sit wholly inside another. */
  "No Shelter for the Guilty":
    "Enemies get no cover against your Casts.",
  /* [RULED 2026-12-27] The gift already carries his miracles past range and cover; the Tactic
   * carries everything else you heal or help with. */
  "Where the Air Goes":
    "An item or a card you use to heal or help reaches any ally you can see, ignoring cover and "
    + "range.",
  "The Tide Comes In":
    "At the start of each round, move any one willing ally 1 square.",
  "The Drum Does Not Stop":
    /* [RULED 2026-12-29] No guard at all. [RULED 2026-12-31] A modifier now, both ways: the drummer's
     * own reactions and the reactions against the drummer's advance reduce half as much. */
    "The reductions of reactions that answer a hit on you are halved, rounded down -- and so are "
    + "those of reactions that answer your Strike against an enemy you moved toward this turn.",
  "Nobody Remembers Your Face":
    "The first attack an enemy makes on you each fight draws fate with disadvantage.",
  "Alone and Unafraid":
    "While no ally is within 2, you cannot be Compelled and enemies have disadvantage against you.",
  "Roots":
    /* [RULED 2026-12-31] High ground only takes away cover from figures, which nothing traces. */
    "A square you have stood in for a whole round is difficult ground for your enemies, and forced "
    + "movement never moves you off it.",
  "Close Enough to Touch":
    /* [RULED 2026-12-31] A modifier, not a wall: the Strike it sets off deals half. */
    "Moving into a square adjacent to an enemy ignores difficult ground, and a Strike your arrival "
    + "sets off deals half damage, rounded down.",
  /* [RULED 2026-12-27] A creature has no halves; Dazed is what losing one is (core-rules 3). */
  /* [RULED 2026-12-31] The cup is taken, not offered: no choice to make, so no fight slows down. */
  "The Cup Passes":
    "Taint another figure would put on an ally adjacent to you comes to you instead.",
  "Nobody Knows Where You Are":
    "Ranged attacks and Casts against you have disadvantage if you have moved since the round began.",
  "The Line of Vax":
    /* [RULED 2026-12-31] The cover half only: the Infantry's The Line already holds a line still. */
    "While two or more allies are adjacent to you, each of you is in cover against ranged attacks.",
  "What Is Left":
    /* [RULED 2026-12-27] What the round at 0 is: the Wound is taken when you fall, and the dying
     * waits for the round to end (dying.mjs, standingAtZero). */
    "At 0 Health you take your Wound as you fall, then keep acting as though at 1 until the end of "
    + "that round: you are not unconscious, you make no dying draw and damage cannot kill you. Then "
    + "you start dying, unless you have been healed.",

  /* --- the four orders ---
   *
   * A god's Tactic is shaped by its Obedience; an order's is shaped by its rule, which is the same
   * bargain one layer down. None of the four names a number, because that is the standing rule for
   * a thing that is always on (way-cards 2.5).
   */
  "Nobody Lies Twice":
    /* [RULED 2026-12-31] A modifier, not a wall. */
    "When an enemy carrying an opening you put there answers your attack with a reaction, its "
    + "reduction is halved, rounded down.",
  "Nobody Falls Beside You":
    /* [RULED 2026-12-31] Cover from figures is the GM's to declare, so the second half read
     * nothing; it is a guard the engine can see instead. */
    "Forced movement never moves an ally adjacent to you, and an enemy adjacent to you has "
    + "disadvantage against that ally.",
  /* [RULED 2026-12-31] A strong mind, not a still body: nothing that speaks to the mind gets in. */
  "The Empty Cell":
    "You cannot be Heckled or Compelled, and every dose of Fear, Doubt, Rage, Compulsion or "
    + "Confusion another figure deals you is one card smaller.",
  /* [RULED 2026-12-30] Leaving is free in this game, so the old second half answered nothing; a
   * Tactic may grant advantage and never a number, so the pain buys advantage. */
  "Past Caring":
    "While your Health is half or less you cannot be Compelled or Heckled, and your Strikes have "
    + "advantage."
};