/**
 * Way of Mind: its pool, its Signatures and the Tactics its titles carry.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

/* -------------------------------------------- */

/**
 * **Way of Mind's cards.**  **[BUILT 2026-11-26]**
 *
 * The two magical Ways had **no card pool at all**. Mind delivers the thirteen schools and Faith
 * the twelve gods, both as *spells*, so a magician's action deck was the starter Warrior's sixteen
 * and the common pool's six -- every one of them a fighter's card. The trunk said so out loud:
 * `mind.candle` granted **Measure**, a Strike +1, to a scholar.
 *
 * That was survivable while a cast cost nothing. Now a prepared spell is cast off a \u2726 Cast half
 * (core-rules 4), and a deck with no Cast in it is a caster who cannot cast -- so this pool is not
 * a flourish on the ruling, it is the half of it that makes the ruling playable.
 *
 * **What a Cast half may print, and why the list is short.** Only what `#castWith` folds onto the
 * spell: the modifier, the range, and the three straight-throughs. A Cast half can make a spell
 * **better and never different**, so nothing here prints an `area` that would turn a bolt into a
 * blast or a `condition` that would make the card's rider into the spell's effect. What a card
 * wants beyond that it prints as a **second step on the same half**, where it resolves beside the
 * cast and reads as its own line.
 *
 * **Six, and the axis is Preparation.** Mind's resource is spell slots and its claim is that the
 * decision was made before the fight; so these are about **reach, delivery and price** rather than
 * about what the magic does. The school decides that, and the school is a spell.
 */
export const MIND_CARDS = [
  {
    /*
     * The scholar's plain card, which is *Measure* answered: a point on the cast, and a Ready
     * rather than a Move on the bottom, because the half before a formula is the half spent
     * getting the focus into the right hand.
     */
    name: "The Prepared Word", reaction: "overwatch", copies: 1, pool: "mind", needs: [],
    primary: [{ verb: "cast", mod: 1 }],
    secondary: [{ verb: "ready" }],
    text: "What was decided this morning, said well."
  },
  {
    /*
     * *Lunge* and *Press* for a caster, and the one card that answers the oldest complaint about
     * casters in a game with squares: you have to stand still to be any good and standing still is
     * what kills you. Move first, because a formula spoken from where you were is a formula spoken
     * into a sword.
     */
    name: "Step and Speak", copies: 1, pool: "mind", needs: [], reaction: "sidestep",
    primary: [{ verb: "move", param: 2 }, { verb: "cast", mod: -1 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "Two squares first, and the words from where you end up."
  },
  {
    /*
     * **The first Strain card in the game's card content**, which starter-cards.md called for by
     * name: *no starter card carries Strain yet -- it is the cost for cards that lean on a whole
     * hand, and the first ones belong in a caster deck.* A caster's hand is where a caster's
     * exhaustion lives, so a formula pushed further is paid for out of the next refill.
     *
     * **Strain and not Spent.** way-cards 1.3 counts the Spent ladder against a 16-card deck and
     * says *at most 2*; a pool that spends that ceiling on a modifier has spent it badly, and a
     * card out of your hand is the clock a fight actually runs on.
     */
    name: "The Long Formula", reaction: "use", copies: 1, pool: "mind", needs: [],
    primary: [{ verb: "cast", mod: 2 }],
    secondary: [{ verb: "move", param: 1 }],
    costs: { primary: { strain: 1 } },
    text: "Strain 1. The longer saying of the same formula, and it costs you the next card."
  },
  {
    /*
     * Range, which is the one gift on this list that improves a spell the modifier cannot touch: a
     * condition formula with no number at all reaches six squares through this half. `#castWith`
     * takes the **greater**, so a formula that already reaches further is not shortened by being
     * put behind it -- a card that made a long spell short would be a card nobody plays twice.
     */
    name: "Across the Room", reaction: "sidestep", copies: 1, pool: "mind", needs: [],
    primary: [{ verb: "cast", range: 6 }],
    secondary: [{ verb: "move", param: 1 }],
    text: "Out to 6, whatever the formula's own reach. It is not shortened, only lengthened."
  },
  {
    /*
     * A spell is not a blade, and a raised shield was never the thing in its way. The \u22121 is the
     * price: *Measure* makes exactly this trade one verb over, at +1 rather than \u22121, because a
     * shield is a smaller obstacle to a sword than it has any right to be and a bigger one to a
     * bolt of fire than it should be. The asymmetry is the card.
     */
    name: "Past the Shield", reaction: "parry", copies: 1, pool: "mind", needs: [],
    primary: [{ verb: "cast", mod: -1, ignoresBlock: true }],
    secondary: [{ verb: "move", param: 1 }],
    text: "No shield was ever raised against a word. Answers no Block."
  },
  {
    /*
     * The pool's one **Spent** card, and the only rung above *The Long Formula*: the whole formula
     * at once, out for the fight. Not Spent AND Strain, which way-cards 1.3 reserves at *once in a
     * deck* and `topRung` keeps off every menu -- a pool card that could never be offered from the
     * menu its own title carries would be a card in a list nobody can order from.
     */
    name: "The Last Word", reaction: "heckle", copies: 1, pool: "mind", needs: [],
    primary: [{ verb: "cast", mod: 3 }],
    secondary: [{ verb: "move", param: 2 }],
    costs: { primary: { spent: true } },
    text: "Spent. Everything the formula had, and the card does not come back this fight."
  }
];

/* -------------------------------------------- */

/**
 * Way of Mind's minor-node formulas (way-cards 3.4).
 *
 * **A minor node grants its TIER-1 school's formula, never the destination's**, and that is the
 * whole of leveling.md 7's note about this Way: *the only cross edges worth wanting in Mind would
 * arrive at a school's deeper nodes -- formulas without the school's cost, the forbidden kind.* A
 * node on the run from Blood Magic to Necromancy is still a Blood node, so it hands out Blood's
 * list. You cannot buy a necromancer's formulas without buying the Taint that pays for them.
 *
 * Elemental Magic needed none of these: **Rain, Lightning, Frost and Scorch already exist**
 * (`FORMULAS`, written to demonstrate the combo mechanic), so its four runs hand those over and the
 * Rain-plus-Lightning pair is reachable by levelling for the first time rather than by fiat.
 *
 * Some of these are dearer than a young caster's whole budget -- *The Red Hour* is 4 against the
 * three slots this branch has granted by then. That is deliberate and it is what a spell book is
 * for: **the book holds what the budget cannot**, and the slots that arrive later are what make it
 * castable. A formula is never wasted, only unprepared.
 */
export const MIND_POOL = [
  { name: "Sever the Bond", strength: 3, pool: "mind", source: "Demonology", needs: [],
    description: "<p>Target a controller within 4. On a failed save with Presence 5 or Wits 6, remove Controlling. The creature remains independent.</p>", effect: { range: 4, text: "Target a controller within 4. On a failed save with Presence 5 or Wits 6, remove Controlling. The creature remains independent." } },
  { name: "Banish", strength: 4, pool: "mind", source: "Demonology", needs: [],
    description: "<p>Force one conjured visitor within 4 back to its home plane on a failed save with Presence 5 or Wits 6. Its vessel stays empty.</p>", effect: { range: 4, text: "Force one conjured visitor within 4 back to its home plane on a failed save with Presence 5 or Wits 6. Its vessel stays empty." } },
  { name: "Control Demon", strength: 5, pool: "mind", source: "Demonology", needs: [],
    description: "<p>A demon kneels as its shadow is pinned. Choose a demon within 3. It falls under your control for three rounds if it fails Presence 7.</p>", effect: { range: 3, text: "A demon kneels as its shadow is pinned. Choose a demon within 3. It falls under your control for three rounds if it fails Presence 7." } },
  { name: "Command Undead", strength: 3, pool: "mind", source: "Necromancy", needs: [],
    description: "<p>Point a bone baton at one undead creature within 3. A failed save with Lore 3 or Presence 4 puts it under your direction for three rounds.</p>", effect: { range: 3, text: "Point a bone baton at one undead creature within 3. A failed save with Lore 3 or Presence 4 puts it under your direction for three rounds." } },
  { name: "Dominate Beast", strength: 2, pool: "mind", source: "Spiritualism", needs: [],
    description: "<p>Meet the gaze of a snarling beast within 3. If it fails a save with Presence 3 or Wits 4, it obeys for three rounds.</p>", effect: { range: 3, text: "Meet the gaze of a snarling beast within 3. If it fails a save with Presence 3 or Wits 4, it obeys for three rounds." } },
  { name: "Possession", strength: 5, pool: "mind", source: "Spiritualism", needs: [],
    description: "<p>On a failed save with Presence 5 or Wits 6, control an NPC within 3 for three rounds. Your own body cannot act while you possess it.</p>", effect: { range: 3, text: "On a failed save with Presence 5 or Wits 6, control an NPC within 3 for three rounds. Your own body cannot act while you possess it." } },
  { name: "Animate Object", strength: 3, pool: "mind", source: "Elemental Magic", needs: [],
    description: "<p>An unattended object within 3 unfolds into a walking figure under your control until the fight ends.</p>", effect: { range: 3, text: "An unattended object within 3 unfolds into a walking figure under your control until the fight ends." } },
  { name: "Elemental Servant", strength: 4, pool: "mind", source: "Elemental Magic", needs: [],
    description: "<p>A whorl of earth or water within 3 becomes a controlled elemental until the fight ends.</p>", effect: { range: 3, text: "A whorl of earth or water within 3 becomes a controlled elemental until the fight ends." } },
  { name: "Illusory Servant", strength: 2, pool: "mind", source: "Glamour", needs: [],
    description: "<p>A pale duplicate steps out of your shadow within 2. It has 1 Health and lasts three rounds.</p>", effect: { range: 2, text: "A pale duplicate steps out of your shadow within 2. It has 1 Health and lasts three rounds." } },
  {
    name: "Open the Vein", strength: 1, pool: "mind", source: "Blood Magic",
    /*
     * Not the armour gap: `ignores` comes off armour and never off Block, which core-rules 5 is
     * explicit about -- so going round a shield is a second field. It is read now, and the
     * description has stopped being a claim the engine contradicted.
     */
    needs: [],
    cost: { health: 1 },
    description: "<p>Your own blood, thrown. It goes round a shield rather than through it.</p>",
    effect: { verb: "cast", range: 2, mod: 3, ignoresBlock: true }
  },
  {
    /*
     * The one piece of content the Health cost finished outright, and it is worth knowing why:
     * everything else on the list wanted a second thing as well. A condition with a saving throw
     * is the oldest finished part of the engine, so this had only ever been waiting on the price.
     */
    name: "Boil", strength: 3, pool: "mind", source: "Blood Magic",
    needs: [],
    cost: { health: 2 },
    description: "<p>Not your blood this time. Theirs, and it does not stop.</p>",
    effect: {
      verb: "cast", condition: "burning", intensity: 3, duration: 2, resist: "might", dc: 7, saves: { might: 5, agility: 6 }
    }
  },
  {
    /*
     * The only card or formula in the game that grants a second primary, which is what Blood
     * Magic's axis means: Tempo is bought with blood and nothing else buys it at all.
     */
    name: "The Second Heartbeat", strength: 3, pool: "mind", source: "Blood Magic",
    needs: ["a second primary in one turn"],
    cost: { health: 4 },
    description: "<p>Two hearts for one turn. The second one is paid for.</p>",
    effect: { text: "Spent: play a second primary this turn" }
  },
  {
    name: "The Red Hour", strength: 4, pool: "mind", source: "Blood Magic",
    /* A Health cost per ALLY, so the same variable price The Shield Line pays and the same gap. */
    needs: [],
    description: "<p>You open a vein for each of them, and for an hour nobody is tired.</p>",
    cost: { health: 1, scale: "perAlly" },
    effect: { range: 2, duration: 1, targets: "alliesInRange",
    text: "every ally within 2 may play a second secondary" }
  },

  {
    name: "The Small Pact", strength: 1, pool: "mind", source: "Spiritualism",
    needs: [],
    description: "<p>Name the god you are pacted with, and it does the thing written on the pact. "
      + "The same thing, every time &mdash; which is what makes this a spell and not a wish.</p>",
    effect: { text: "the god grants the favour written on your pact" }
  },
  {
    name: "Hold to the Bargain", strength: 2, pool: "mind", source: "Spiritualism",
    /*
     * The card that proved a merged gap can be three jobs: it wanted a RESOLVER, not a trigger,
     * because nothing in the engine resolved a skill check. Now something does, and the trigger
     * it needed fell out of the resolver the way `cast` fell out of casting.
     */
    needs: [],
    reaction: "bargain",
    reactionPriority: 70,  /* the only answer to a failed check */
    description: "<p>It was going to fail. Something intervened, once, because it owes you.</p>",
    effect: {
      timing: "reaction",
      targets: "oneAlly",
      /* No *once per fight* on it any more: casting a prepared spell spends it and a long rest is
       * what brings it back, which is the only rule a spell has (core-rules, *Casting spends the
       * preparation*). A reaction spends the same way. */
      text: "an ordinary failed check becomes a Partial without spending a token. A kept Fate Miss still fails"
    }
  },
  {
    name: "The Nine Names", strength: 1, pool: "mind", source: "Spiritualism",
    needs: [],
    description: "<p>Out of combat. A minor god names who in this place it is angry with, and will "
      + "not say why.</p>",
    effect: { timing: "outOfCombat", text: "a minor god names who here it is angry with" }
  },
  /**
   * **[PLACEHOLDER]** One spell so `shape` is written by content as well as read by the engine --
   * a field nothing writes is the same defect as a field nothing reads.
   *
   * The Doomfly is named because it is in the roster and it flies, which is the clearest thing a
   * borrowed shape can be worth. Spiritualism is the school because the minor gods *are* a hundred
   * or so nature spirits (Firma.md) and this is asking one for the loan of its body. Replace the
   * creature, the strength and the name freely: what the increment settles is the mechanism.
   */
  {
    name: "The Borrowed Body", strength: 3, pool: "mind", source: "Spiritualism",
    needs: [],
    description: "<p>A spirit lends you its shape. Your deck, your Health and whatever is wrong "
      + "with you come along &mdash; a body is what you fight with, not who you are.</p>",
    effect: {
      verb: "shape", duration: 2,
      /* Both hands, which is the whole point of being a fly: every weapon, shield and implement
       * you were carrying is on the floor until you are yourself again. */
      shape: { transformation: "Doomfly", quarantine: { slots: ["hands"] } }
    }
  },
  {
    /*
     * The school where *the pact IS the spell* (config.mjs), so its ritual is a pact made the
     * slow way: a night at a place instead of a bargain struck in a fight. What attends and what
     * it wants is the GM's, which is the same division of labour *The Small Pact* already has.
     */
    name: "The Standing Offer", strength: 0, nights: 1, pool: "mind", source: "Spiritualism",
    needs: [],
    description: "<p>A night's offering at a place that has somebody in it. One of the Nine "
      + "attends the party until they leave the place behind: the GM says what it notices, and "
      + "what it will want for noticing.</p>",
    effect: { timing: "ritual", text: "one of the Nine attends the party while they stay" }
  },
  {
    name: "The Gathered Pact", strength: 4, pool: "mind", source: "Spiritualism",
    needs: [],
    description: "<p>Every pact at once, called in on the same turn. Each god does exactly what it "
      + "promised and no more, which is why this is worth four slots and not five.</p>",
    effect: { text: "every god you are pacted with grants its written favour, this turn" }
  },

  /*
   * Blood Magic's thesis: the whole turn again, bought with blood. It asked half of whatever you
   * had left until 2026-12-13, when the strength-5 measurement (sim/analysis-2026-12-13.md) found
   * that casting it spends the turn's own Cast, so the second turn nets one more half and no
   * price at all lands it beside the other 5s -- and half your Health was a price the simulation
   * never once chose to pay. **Ruled 2026-12-13: a flat 2 Health**, the cheapest measured.
   */
  {
    name: "The Last Drop", strength: 5, pool: "mind", source: "Blood Magic",
    needs: ["a whole turn taken again, now"],
    description: "<p>A little blood, and the world waits while you move twice.</p>",
    cost: { health: 2 },
    effect: { text: "take your whole turn again, now" }
  },

  /*
   * --- Necromancy, five formulas, and every one of them taints ---
   *
   * The school prices itself and the arithmetic is the point: a bound Taint per formula, three
   * Taint is Afflicted (core-rules 8), so a necromancer who learns four of these cannot stand up.
   * Nobody balanced that; it falls out of the price.
   *
   * **[BUILT 2026-12-13] `bindsTaint`** is the price, paid once, when the formula is learned
   * (`grantEntry`, graph.mjs): a Taint (mind), **bound**, so no cure or Cleansing lifts it. It was
   * the gap *a spell that taints its caster* on all five, and that gap is the per-cast `cost.taint`,
   * which is a different price: this one is the formula's place in your head, not its casting.
   */
  {
    name: "Grave Chill", strength: 2, pool: "mind", source: "Necromancy", bindsTaint: 1,
    needs: ["a condition applied to an area"],
    description: "<p>The cold that comes off a body, aimed. Two squares of it, and everything in "
      + "them is slow to understand what happened.</p>",
    effect: {
      verb: "cast", area: 2, areaKind: "aimed",
      condition: "dazed", duration: 1, resist: "might", dc: 5, saves: { might: 3, agility: 4 }
    }
  },
  {
    name: "The Long Preparation", strength: 1, pool: "mind", source: "Necromancy", bindsTaint: 1,
    needs: ["a bonus against one enemy type, named before the fight"],
    description: "<p>You read about them the night before. It is not insight; it is homework, and "
      + "it only works on the thing you did it for.</p>",
    effect: { timing: "beforeFight", text: "name one enemy type: your Casts against it are +2 all fight" }
  },
  {
    /*
     * Out of combat, three questions, and the engine has nothing to do. A corpse answering is the
     * GM's job in the same way Move is the table's -- so this is a FINISHED formula with one gap,
     * and the gap is the price rather than the spell.
     */
    name: "Ask the Dead", strength: 1, pool: "mind", source: "Necromancy", bindsTaint: 1,
    needs: [],
    description: "<p>It answers three questions truthfully, as far as it knew &mdash; which is "
      + "usually less than you hoped and occasionally much more.</p>",
    effect: { timing: "outOfCombat", text: "a corpse answers three questions, as truthfully as it knew" }
  },
  {
    /*
     * **The answer to this school's own worst idea.** Necromancy can raise a rank of corpses and
     * stand a dead ally up; a village that has heard of the school wants the other thing, and
     * until now a necromancer had nothing to offer them. A ritual rather than a formula because
     * what settles a ground is a night in it, and because this is the one piece of Necromancy a
     * party can be paid for.
     */
    name: "The Quiet Ground", strength: 0, nights: 1, pool: "mind", source: "Necromancy",
    needs: [],
    description: "<p>A night's work over the ground, and what is buried in it stays buried: "
      + "nothing rises, nothing walks, and nothing that was laid here answers anybody. It holds "
      + "until the ground is opened.</p>",
    effect: { timing: "ritual", text: "one burial ground: nothing in it rises or answers" }
  },
  {
    name: "The Risen Rank", strength: 4, pool: "mind", source: "Necromancy", bindsTaint: 1,
    needs: [],
    description: "<p>One formation of the fallen within three squares rises for one round. Then they are "
      + "bodies again, and the ground is worse than it was.</p>",
    effect: {
      verb: "conjure", range: 3, duration: 1,
      /* One formation uses the Risen Rank deck and one token. */
      conjure: { creature: "Risen Rank" },
      text: "one formation of corpses rises, and falls again when the round ends"
    }
  },
  {
    /*
     * The school's 5, and its price is the only one in the game that grows while the spell is
     * still running: a Taint for every round your friend stayed up. Stopping early is a decision
     * the caster makes against their own deck, which is what makes this Preparation.
     */
    name: "The Grave's Bargain", strength: 5, pool: "mind", source: "Necromancy", bindsTaint: 1,
    needs: [],
    description: "<p>They stand up at one Health, and they are themselves, and they know. When "
      + "the fight ends they are dead again, and you are a little less alive for it.</p>",
    effect: {
      verb: "conjure",
      conjure: { creature: "", upkeep: { taint: 1 } },
      /* The one thing no field carries: it is an ALLY's body, and they come back at 1. No monster
       * document on purpose: what stands up is your friend, whose sheet is already in the world. */
      targets: "oneAlly",
      text: "A dead ally returns on 1 Health and acts for themselves until battle ends. The caster takes 1 Mind Taint now and at the start of each later round."
    }
  },

  /*
   * --- Demonology, six formulas, and not one of them summons anything ---
   *
   * **The summoning is a ritual and this school is what you do afterwards.** Firma.md is flat
   * about it -- *all summoning of demons and the like is done through rituals* -- so a formula
   * that put a demon on the board would be this file contradicting the world document in order to
   * save a card. What the ritual buys is a **debt**, and these six are the ways of spending one.
   *
   * **A fourth school off the trunk, beside Blood Magic rather than under it.** Blood Magic is
   * where the world document put the arrangement -- the demons hold the Third Side and let the
   * necromancers use it *in exchange for human sacrifices* -- but Poison already holds **Control**
   * among Blood Magic's children, and siblings differ on both halves of the cell. Demonology is
   * the school that stops paying in bodies and starts paying on credit, and it is its own root.
   * See `nodes.mjs`.
   *
   * **Control and not Preparation**, which was the only real choice here: Preparation plus a pact
   * is Spiritualism, and the two would have collided on axis and currency at once. It is also why
   * the axis was not quietly changed to make room under Blood Magic: a condition an enemy cannot
   * shrug off is the whole of what a demonologist does to a fight.
   *
   * **The debt is the GM's ledger and not a field, and that is deliberate.** `cost` holds Health,
   * Taint, Strain and skill cards, and none of them is what is owed here -- a thing on the Third
   * Side does not want a resource with a cap, it wants an obligation with an opinion, and it
   * compounds. That is the same gap Spiritualism's *a pact* and Glamour's *an elven debt* have
   * carried since both schools were written, and it is the school rather than a hole in it.
   */
  {
    name: "The Lesser Name", strength: 1, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds"],
    description: "<p>One of its smaller names, said out loud. For a round the thing that hears "
      + "it is Compelled: it can spend its primary on nobody but you. The debt grows by as much as a "
      + "small name is worth.</p>",
    effect: { range: 3, condition: "compelled", duration: 1, resist: "presence", dc: 5, saves: { presence: 3, wits: 4 } }
  },
  {
    /*
     * The school's out-of-combat rung, and the one formula that asks rather than spends. It is
     * honest because honesty is free to the thing answering: what it wants is not a secret it is
     * keeping, it is the terms it has been waiting to be asked for.
     */
    name: "Terms", strength: 1, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds"],
    description: "<p>Out of combat: one question to whatever you are indebted to, about what it "
      + "wants. It answers honestly, because honesty costs it nothing.</p>",
    effect: {
      timing: "outOfCombat", text: "one honest answer about what it wants from you"
    }
  },
  {
    /*
     * Priced against *Blood Price*, which is the other strength-2 reaching through something: four
     * damage at three squares past armour for two Health. This one goes one square further and
     * past a shield instead, and pays a Taint -- the engine's own word for having been touched by
     * the other side of something.
     */
    name: "The Borrowed Hand", strength: 2, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds"],
    cost: { taint: 1 },
    description: "<p>Something reaches through for exactly as long as a blow takes. Four damage "
      + "at four squares, round a shield rather than through it, and the hand is not yours &mdash; "
      + "which is the entire legal defence and has never once worked.</p>",
    effect: { verb: "cast", range: 4, mod: 4, ignoresBlock: true }
  },
  {
    name: "The Binding Circle", strength: 2, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds"],
    description: "<p>Chalk, salt and a name. What is inside it is Grappled and does not leave it. "
      + "A hold is a contract, and a contract wants attending.</p>",
    /* Grappled with a Lore save 7 since the rules review (C3): it was Halted (2) with no save, two
     * whole lost turns, which is a crit's effect and not a strength-2 formula's. */
    effect: { range: 3, condition: "grappled", duration: 2, resist: "lore", dc: 7, saves: { lore: 5, presence: 6 } }
  },
  {
    /*
     * The school's 4 and its only piece of ground. What it opens is not a gate -- a gate would be
     * summoning, which this school does not do. It is a hand's width of somewhere else, and what
     * comes through is the weather.
     */
    name: "The Open Door", strength: 4, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds"],
    description: "<p>A hand's width of the Third Side, here, for three rounds. Lava under the "
      + "flagstones and an air nothing breathes: what stands in it is burned and slowed, and "
      + "nothing comes through, because nothing has been asked to.</p>",
    effect: {
      verb: "cast", range: 2, area: 2, duration: 3,
      ground: { shape: "area", effects: ["difficult"], damage: 2 }
    }
  },
  {
    /*
     * The school's 5, and the only one of Way of Mind's fives whose price is collected by the GM
     * rather than printed. That is the ledger arriving: the formula is the moment you stop
     * choosing what the debt costs.
     */
    name: "The Reckoning", strength: 5, pool: "mind", source: "Demonology",
    needs: ["a debt that compounds, which no cost field holds",
      "a price the GM collects afterwards, which nothing in the engine can hold"],
    description: "<p>You call in the whole tab at once and something large enough to settle it "
      + "attends to one thing. Six damage at six squares, past armour and past a shield. Then the "
      + "ledger is settled &mdash; out of you, or out of whoever is standing nearest, and the GM "
      + "chooses which.</p>",
    effect: {
      verb: "cast", range: 6, mod: 6, ignoresArmour: true, ignoresBlock: true,
      text: "and the GM then collects the whole ledger"
    }
  },

  {
    /*
     * **The calling, which the levelling graph has pointed at for weeks.** `mind.vigil`'s own note
     * says *the calling is ritual work*, and Demonology's six are all things done in a fight or in
     * an afternoon: there was no slate anywhere for the thing the school is named for. Three
     * nights, because a greater name is not a thing you shout at a fight.
     *
     * It does not resolve and it is not supposed to: what comes, what it will take and whether it
     * keeps its word are the GM's, the way *Terms* already is. The engine's share is the three
     * nights and the refusal to let any of it happen in a round.
     */
    name: "The Long Calling", strength: 0, nights: 3, pool: "mind", source: "Demonology",
    needs: ["a price the GM collects afterwards, which nothing in the engine can hold"],
    description: "<p>Three nights of chalk, salt and the right name said correctly. One of the "
      + "greater names attends, does not touch you, and will bargain. What it asks for is the "
      + "GM's and it is never small.</p>",
    effect: { timing: "ritual", text: "one greater name attends and will bargain" }
  },

  /*
   * --- Elemental Magic, five more, and the one that belongs to no sphere ---
   *
   * *Flesh of the Earth* was the school's one element-free formula while the engine carried four
   * spheres and Earth was not one of them. **[RULED 2026-12-13]** The world's five include Earth,
   * so the acid that comes up out of the ground is Earth's.
   */
  {
    name: "Flesh of the Earth", strength: 2, pool: "mind", source: "Elemental Magic",
    element: "earth",
    needs: [],
    description: "<p>Acid, out of the earth. It eats the armour as well as the man, and "
      + "the man notices second.</p>",
    effect: {
      verb: "cast", range: 3, condition: "burning", intensity: 1, duration: 2, resist: "agility", dc: 5, saves: { agility: 3, shadow: 4 },
      text: "and Corrode 1: it eats the armour as well as the man"
    }
  },
  {
    /*
     * Water used sideways, and the shortest proof that this school's axis is Position: it deals
     * nothing, saves nothing, and takes a man out of a grapple he was going to lose.
     */
    name: "Slippery", strength: 1, pool: "mind", source: "Elemental Magic", element: "water",
    needs: [],
    description: "<p>Not enough water to drown in. Exactly enough to be impossible to hold.</p>",
    effect: {
      verb: "shake", param: 1, condition: "grappled", range: 2,
      text: "until your next turn they cannot be Grappled again"
    }
  },
  {
    name: "The Sphere Entire", strength: 4, pool: "mind", source: "Elemental Magic",
    needs: [],
    description: "<p>Five squares of whichever sphere is yours, and standing in it costs you "
      + "something every turn you stay.</p>",
    effect: {
      range: 3, area: 5,
      ground: { shape: "area", effects: ["difficult", "cover"], damage: 2, ofElement: true },
      /* **[RULED 2026-12-13]** Your element's condition rides the ground, as the wall's does. */
      text: "of your element: whoever enters it or starts a turn in it takes your element's condition"
    }
  },
  {
    name: "The Standing Flood", strength: 3, pool: "mind", source: "Elemental Magic",
    element: "water",
    needs: [],
    description: "<p>Deep water where there was a floor. Everything in it is Wet, which is the "
      + "opening half this school is built to set up.</p>",
    effect: {
      /*
       * **[2026-11-16] `duration: 2`, for the reason Slowed's is.** Wet is an opening and a
       * cancel, not a quantity, so an intensity on it did nothing. What two rounds buys is narrow
       * on purpose: standing in the water keeps you Wet anyway, since the zone renews it every
       * turn, so this is only about somebody who **walks out** -- and staying wet after you climb
       * out of deep water is the version of the rule nobody has to be talked into.
       */
      range: 3, area: 3, condition: "wet", duration: 2,
      ground: { shape: "area", effects: ["difficult"] },
      text: "deep water: and its Move is halved"
    }
  },
  {
    /*
     * The school's 5, and the only spell in the game that is as often worse for the caster as for
     * the enemy: the line does not care which side asked for it.
     */
    name: "Unmake the Ground", strength: 5, pool: "mind", source: "Elemental Magic",
    needs: [],
    description: "<p>A line across the battlefield that is no longer there. For the rest of the "
      + "fight, nobody crosses it &mdash; you included, which is the half of this that gets "
      + "casters killed.</p>",
    effect: {
      targets: "everyone",
      ground: { shape: "line", effects: ["impassable"] },
      text: "all fight"
    }
  },

  /*
   * --- Poison, six formulas, and a price the engine DOES keep ---
   *
   * Skill cards set aside, equal to the strength (specializations.md 2) -- which is a price on the
   * deck a character makes checks with, and the engine keeps that deck (data/actors.mjs). So it is
   * a gap rather than a sentence, and it is the same gap six times.
   *
   * Everything else in this school is a condition with a saving throw, which is the oldest
   * finished part of the engine. Four of the six need nothing else at all.
   *
   * **And those four are finished, which this column went on denying for four increments.**
   * [FIXED 2026-11-21] `payToPrepare` has set these cards aside since the Poison price was built;
   * all six formulas went on naming *skill cards set aside to pay for a formula* as a gap, and the
   * audit's own rot check could not see it because its map had no entry for `cost.skillCards` --
   * a gap is only checked against the engine if somebody thought to map it. Six mentions made this
   * the joint-largest piece of work in the game, and it had been done all along.
   */
  {
    name: "Slick", strength: 1, pool: "mind", source: "Poison",
    cost: { skillCards: 1 },
    needs: [],
    description: "<p>Oil of something. No save: a man whose feet have gone is not resisting "
      + "anything.</p>",
    effect: { range: 3, condition: "offBalance", duration: 1 }
  },
  {
    name: "The Quick Dose", strength: 3, pool: "mind", source: "Poison",
    cost: { skillCards: 3 },
    needs: [],
    description: "<p>Adjacent, because it has to go in them. Two rounds, two damage a round, and "
      + "armour is no part of the conversation.</p>",
    effect: {
      verb: "cast", condition: "poisoned", intensity: 2, duration: 2, resist: "might", dc: 7, saves: { might: 5, agility: 6 }
    }
  },
  {
    /*
     * Poisoned 0 -- all nausea, no damage -- is why `intensity` has a floor of 0 rather than 1
     * (data/cards.mjs). This is the formula that floor was written for, and it was written before
     * this one existed to need it.
     */
    name: "The Long Dose", strength: 1, pool: "mind", source: "Poison",
    cost: { skillCards: 1 },
    needs: [],
    description: "<p>No damage at all. Three rounds of a man who cannot use his off hand, which "
      + "in a fight is worse than three damage and lasts longer.</p>",
    effect: {
      verb: "cast", range: 2, condition: "poisoned", intensity: 0, duration: 3,
      resist: "might", dc: 5, saves: { might: 3, agility: 4 }
    }
  },
  {
    name: "The Grey Sickness", strength: 2, pool: "mind", source: "Poison",
    cost: { skillCards: 2 },
    needs: [],
    description: "<p>Not a poison. A disease, which is the difference between a bad afternoon and "
      + "something still with them next week.</p>",
    effect: {
      verb: "tainting", param: 1, resist: "might", dc: 7, saves: { might: 5, agility: 6 }, text: "slow: a disease, not a poison"
    }
  },
  {
    name: "The Shared Cup", strength: 4, pool: "mind", source: "Poison",
    cost: { skillCards: 4 },
    needs: ["a condition applied to an area"],
    description: "<p>Everyone who drank. Three rounds of it, over three squares, and the save is "
      + "the only mercy in the formula.</p>",
    effect: {
      verb: "cast", area: 3, areaKind: "aimed",
      condition: "poisoned", intensity: 1, duration: 3, resist: "might", dc: 7, saves: { might: 5, agility: 6 }
    }
  },
  {
    /*
     * The school's 5, and the only price in the game that is REFUNDED: kill the man and you set
     * nothing aside. A poisoner who finishes the job pays nothing, and one who does not pays five
     * skill cards -- which is the school's axis, Control, written as a bill.
     */
    name: "The Kingmaker's Draught", strength: 5, pool: "mind", source: "Poison",
    cost: { skillCards: 5 },
    needs: ["a price refunded when the target dies carrying the condition"],
    description: "<p>The poison lasts three rounds. Pay no preparation cost if it "
      + "finishes him. If it does not, you have paid five cards for an angry survivor who knows "
      + "your face.</p>",
    /* A Might save 9 since the rules review (C1): it was the one offensive formula with no save at
     * all. Heroic, because it is the school's capstone and five cards; a Partial still leaves one
     * round of three. */
    effect: {
      condition: "poisoned", intensity: 3, duration: 3, resist: "might", dc: 9, saves: { might: 7, agility: 8 },
      text: "if it dies while poisoned, set aside no skill cards for this formula"
    }
  },

  /*
   * --- Glamour, seven formulas, and the school the engine was readiest for ---
   *
   * An elven debt is the price, and nobody computes a debt -- the GM holds it, the way a secret and
   * a pact are held -- so it is not in the gap column (way-cards 3.4). What is left is conditions
   * and saving throws, and three of the seven need nothing at all.
   *
   * **Blessed and Cursed exist and nothing cast them** (way-cards 1.7), which was true of Cursed
   * until this list: *A Word for You* blesses and nothing anywhere cursed. *The Evil Eye* is the
   * other half of a pair that has been half-built since conditions.md was written.
   */
  {
    name: "Wrong Face", strength: 2, pool: "mind", source: "Glamour",
    needs: [],
    description: "<p>Your face is briefly somebody they were not expecting. Two rounds of trying "
      + "to work out what they are looking at.</p>",
    effect: { verb: "cast", condition: "dazed", duration: 2, resist: "wits", dc: 7, saves: { wits: 5, lore: 6 } }
  },
  {
    name: "The Evil Eye", strength: 2, pool: "mind", source: "Glamour",
    needs: [],
    description: "<p>A temporary Miss in their fate deck, until it is drawn. The condition "
      + "shuffles the card in by itself (core-rules 6), which is why the pair of these needed no "
      + "mechanism of their own.</p>",
    effect: { range: 3, condition: "cursed", resist: "wits", dc: 5, saves: { wits: 3, lore: 4 } }
  },
  {
    name: "Ink Spray", strength: 1, pool: "mind", source: "Glamour",
    needs: ["ending a condition over a whole area",
      "a condition nobody may gain for a round"],
    description: "<p>Two squares of ink in the air. Nobody in it is invisible, and nobody in it "
      + "is going to be.</p>",
    effect: {
      verb: "blast", area: 2,
      text: "end Invisible in the area, and nothing in it may become Invisible until your next turn"
    }
  },
  {
    /*
     * The ending is built -- `shake` has ended a named condition since the first potion -- and the
     * second half is not. Granting ONE ally an extra secondary is not the job *The Red Hour* wants
     * (every ally in an area, at a Health cost per head), so it is a second gap rather than the
     * same one worded twice: building this would finish this card and not that one.
     */
    name: "A Clear Head", strength: 1, pool: "mind", source: "Glamour",
    needs: ["an ally granted an extra secondary this turn"],
    description: "<p>You say the thing they needed to hear, and they come back to themselves in "
      + "time to do something about it.</p>",
    effect: {
      verb: "shake", param: 1, condition: "dazed", range: 3,
      text: "and they may play a secondary this turn even if they already have"
    }
  },
  {
    /*
     * *The Long Masquerade* is this school's out-of-combat 5 and lasts a day. Two nights buys the
     * same lie with no slot behind it and no end but your own -- which is exactly the trade a
     * ritual is, and exactly the kind of debt the elf-kin are glad to write down.
     */
    name: "A Face Kept", strength: 0, nights: 2, pool: "mind", source: "Glamour",
    needs: [],
    description: "<p>Two nights' work and something of theirs. The face is yours until you take "
      + "it off &mdash; no slot, no concentration, nothing to keep up. The elf-kin keep the "
      + "tally, and a face held this long is an expensive line in it.</p>",
    effect: { timing: "ritual", text: "one borrowed face, held until you take it off" }
  },
  {
    name: "The Crowded Room", strength: 4, pool: "mind", source: "Glamour",
    needs: ["an enemy that attacks its own side"],
    description: "<p>For one round nobody can tell who is who, and the fate deck decides who "
      + "swings at whom. It is as likely to help them as you.</p>",
    effect: {
      text: "until your next turn every enemy attacks a random figure in reach, chosen by a "
        + "fate draw"
    }
  },
  {
    name: "The Face of a Friend", strength: 3, pool: "mind", source: "Glamour",
    needs: ["an enemy that counts you as an ally"],
    description: "<p>It will not attack you. It will take a hit meant for you. It will do both "
      + "until the moment you attack it, and then it will remember everything.</p>",
    effect: {
      range: 3,
      targets: "oneEnemy",
      text: "one enemy treats you as an ally -- it will not attack you and will take a hit for "
        + "you -- until you attack it"
    }
  },
  {
    /*
     * The school's 5 and the only one of the eighty-five that has no combat behaviour at all. That
     * is Glamour's thesis: the fight you do not have is the one a glamourist wins.
     */
    name: "The Long Masquerade", strength: 5, pool: "mind", source: "Glamour",
    needs: [],
    description: "<p>Out of combat: you and your whole party are other people for a day. Only "
      + "magic sees through it, and most places have none.</p>",
    effect: {
      timing: "outOfCombat", text: "you and your whole party appear to be other people for a day"
    }
  },

  /*
   * --- Tattoo Magic, seven teachings, and not one of them is a formula ---
   *
   * **A tattoo is never prepared**, and that one fact decides what these are. *A thing usable
   * without being equipped or prepared is a feature* -- so all seven are features, and the school
   * is the one school in the game that teaches no spells.
   *
   * They kept `kind: "spell"` for a long time because a spell was the only slate with a **step**,
   * and a tattoo needs a step: the bonus it gives rides on the `graven` condition, which is what
   * ink in your skin IS. That was the tail wagging the dog. A feature has a step now, and what a
   * spell has that a feature does not is `prepared` -- nothing these seven will ever use.
   *
   * `strength` stays, as the school's ladder and the GM's price. It is no longer a slot cost,
   * because a feature has no budget to spend; what it costs you is the secret the GM writes down,
   * which is not a cost in the engine's sense at all. It is a hostage.
   */
  {
    name: "Graven Eye", kind: "feature", strength: 1, pool: "mind", source: "Tattoo Magic",
    needs: ["a trait that stops you being surprised",
      "a spell slot spent for good"],
    description: "<p>An eye on the back of your neck that is not decorative. You are never "
      + "surprised again, and you never sleep quite as well.</p>",
    effect: { text: "you are never surprised" }
  },
  {
    /*
     * The seeing half of Sift, and it is a tattoo rather than a card because core-rules 8 gives
     * the plain top-card peek to EVERYBODY -- a carving that granted what everyone already has
     * would be worth nothing. So this one grants more of it, permanently, and still cannot tutor:
     * knowing is not doing, and there is no reorder here to turn it into a choice.
     */
    name: "Graven Sight", kind: "feature", strength: 1, pool: "mind", source: "Tattoo Magic",
    needs: ["seeing further than the top card of your own draw pile",
      "a spell slot spent for good"],
    description: "<p>Two small eyes carved behind the ear, looking the way you came. You always "
      + "know the next two cards you will draw. You may not change their order, and the knowing "
      + "is worth exactly as much as what you do about it.</p>",
    effect: { verb: "sift", param: 2, text: "seeing only -- you may not reorder them" }
  },
  {
    name: "Graven Shield", kind: "feature", strength: 2, pool: "mind", source: "Tattoo Magic",
    needs: ["a spell slot spent for good"],
    description: "<p>A shield you cannot put down, drawn across your back by somebody who knew "
      + "what they were doing.</p>",
    /* No step at all: what it does is a grant, and a feature is permanent without saying so. */
    grants: { armor: 1 }
  },
  {
    name: "Graven Road", kind: "feature", strength: 1, pool: "mind", source: "Tattoo Magic",
    needs: ["a trait that ignores a halved Move",
      "a spell slot spent for good"],
    description: "<p>A road down the inside of both legs. Slowed, Burdened and Overloaded all "
      + "still land on you; none of them slows you down.</p>",
    effect: { text: "your Move is never halved" }
  },
  {
    /*
     * The one tattoo with a drawback rather than a price, and it is a drawback the engine would
     * have to tell a lie to carry: Burdened is DERIVED from what you are carrying (data/actors.mjs),
     * so a Burdened that an empty pack does not lift is a second mechanism wearing its name.
     */
    name: "Graven Armour", kind: "feature", strength: 4, pool: "mind", source: "Tattoo Magic",
    needs: ["Burdened that no amount of dropping weight lifts",
      "an encumbrance tier set by something other than weight",
      "a spell slot spent for good"],
    description: "<p>Plate, in ink, over everything. It weighs nothing and you are never again "
      + "anything but weighed down.</p>",
    grants: { armor: 3 },
    effect: {
      /* The price stays prose: counting as Burdened whatever you carry is the encumbrance tier
       * set by something other than weight, and nothing in the game can say that yet. */
      text: "you count as Burdened always, whatever you carry"
    }
  },
  {
    name: "Graven Heart", kind: "feature", strength: 3, pool: "mind", source: "Tattoo Magic",
    needs: ["a spell slot spent for good"],
    description: "<p>A second heart, drawn over the first. The GM writes down a secret worth six "
      + "Health, and you will find out which one when it matters.</p>",
    grants: { health: 6 }
  },
  {
    /*
     * The school's 5, and the one teaching in the game that takes the school away: a mage covered
     * in the whole skin is a fighter with good armour and no book.
     */
    name: "The Whole Skin", kind: "feature", strength: 5, pool: "mind", source: "Tattoo Magic",
    needs: ["immunity to a named condition, which nothing grants",
      "a ban on preparing any further spell",
      "a condition that can never land on you",
      "a spell slot spent for good"],
    description: "<p>There is no skin left to write on. It is the last thing you ever learn, and "
      + "afterwards you are something else wearing a mage's name.</p>",
    grants: { armor: 2, health: 4 },
    effect: {
      condition: "graven",
      bonus: { verb: "strike", value: 2 },
      /* Two things no field holds: a condition that never lands on you, and a spell budget closed
       * for good. Both are the price of the school's 5 and both are still prose. */
      text: "Burning never lands. You may never prepare another spell"
    }
  },

  /*
   * --- Asceticism, six formulas, and the school that reads your own hand ---
   *
   * Two different emptinesses, and keeping them apart is the whole of this school's wiring:
   *
   * - an empty **card hand**, which *Nothing Left to Take* and *The Empty Deck* read; and
   * - empty **hands**, meaning no item held, which *Empty Hand* and *Nothing to Carry* read.
   *
   * The engine knows about a free hand (`needsFreeHand`, `requires.bothHands`) because casting and
   * two-handed weapons needed it, and it has never been asked whether BOTH hands hold nothing.
   * Those are two gaps with two names on purpose; one word covering both would be the kind of merge
   * that finishes neither card.
   *
   * **[FIXED 2026-11-22] Both are read now, and separately**, which is what keeping them apart
   * bought: `handEmpty`, `handAndDeckEmpty` and `handsEmpty` are three rules in `WHILE_STATES`, and
   * `handsUsed` -- a number the sheet already derived -- answers the second. What each card then
   * DOES is still prose, and each names that now rather than the state: a floor under a figure's
   * Health, a figure that cannot be harmed, a bare Strike, a bonus a state switches on. Four cards
   * that looked blocked on one thing were blocked on two, and the shared one is the one built.
   *
   * The price is parts of your body, and unlike a secret or a debt this one the engine does keep:
   * hands are what hold items.
   */
  {
    name: "Empty Hand", strength: 1, pool: "mind", source: "Asceticism",
    needs: ["a Strike made with no item, at your own Might"],
    description: "<p>No weapon, and no need of one. It is not a better Strike than a sword; it is "
      + "a Strike you cannot be parted from.</p>",
    effect: {
      whileState: "handsEmpty", text: "you may Strike with no item, at your own Might"
    }
  },
  {
    name: "Nothing to Carry", strength: 1, pool: "mind", source: "Asceticism",
    /* The state is read; the two things it switches on are not. The bonus is deliberately NOT
     * written as a `bonus` field: a spell's bonus was made a condition on purpose (the Graven
     * line, resolve.mjs), and a bonus a state turns on and off again is a third shape that
     * neither a standing slate bonus nor a condition with a duration holds. */
    needs: ["a standing bonus a state of your own switches on and off",
      "immunity to a named condition, which nothing grants"],
    description: "<p>Nothing in either hand, and nothing anybody can take out of them. The bonus "
      + "to Casts is incidental; the point is that Disarm stops being a word.</p>",
    effect: {
      whileState: "handsEmpty",
      text: "+2 to all Casts, and you cannot be Disarmed"
    }
  },
  {
    /*
     * The binning half of Sift, and this school is where it belongs: a card binned out of the
     * draw pile is the draw pile getting shorter, which is the state *The Empty Deck* reads. The
     * once-a-fight limit is core-rules 8's price for choosing rather than counting -- without it,
     * a repeatable Sift is a dig through your own deck and the deck stops having a bottom.
     */
    name: "One Less Thing", strength: 1, pool: "mind", source: "Asceticism",
    needs: ["Sift -- looking at cards of your own draw pile and discarding what you saw",
      "a once-a-fight limit on a prepared spell"],
    description: "<p>You look at what is coming and decide you do not want it. The card is not "
      + "lost -- it is in the discard with everything else, and a breath brings it back -- but the "
      + "draw pile is one shorter, which is the direction this school always walks.</p>",
    effect: { verb: "sift", param: 1, text: "once a fight" }
  },
  {
    name: "The Last Card", strength: 2, pool: "mind", source: "Asceticism",
    needs: ["playing one card for both halves"],
    description: "<p>One card left, and it does both jobs. A hand of one is the worst hand in the "
      + "game and this is the formula that makes it the best.</p>",
    effect: {
      whileState: "oneCard",
      text: "you may play that card for both halves"
    }
  },
  {
    /*
     * The same gap *Nothing Left to Take* named, and deliberately the same STRING: a rule that can
     * read an empty hand finishes both, which is the test for whether two gaps are one.
     *
     * **[FIXED 2026-11-22] It did finish both, and neither card is done.** `handAndDeckEmpty` and
     * `handEmpty` are read, which is exactly what the shared string asked for -- and the two cards
     * then wanted different things behind the gate, so the shared string is gone and each names
     * its own. The test was right; what it proved is that these were two gaps stacked, not one.
     */
    name: "The Empty Deck", strength: 4, pool: "mind", source: "Asceticism",
    needs: ["a figure that cannot be harmed at all"],
    description: "<p>Nothing in your hand, nothing left to draw, and nothing anybody can do to "
      + "you. It is the shortest window in the game and it is absolute.</p>",
    effect: {
      whileState: "handAndDeckEmpty",
      text: "you cannot be harmed at all"
    }
  },
  {
    name: "The Hand Given", kind: "feature", strength: 3, pool: "mind", source: "Asceticism",
    needs: ["a hand given up, which the engine counts for holding things",
      "a bare Strike that counts as a weapon"],
    description: "<p>It costs a hand. What is left strikes like a Heavy weapon, for ever, and you "
      + "will never hold a shield again.</p>",
    /* No timing: a feature is permanent by having no gate to pass, and `permanent` is not a
     * timing the step schema offers any more. */
    effect: { text: "and it costs a hand: your bare Strike is a Heavy weapon at Strike 4" }
  },
  {
    /*
     * The school's 5, and the only content in the game that argues with the deck floor: the
     * minimum exists so a character cannot prune themselves into a deck of nothing (core-rules 8),
     * and this spell sets a deck of four on purpose. The floor is a rule and this is an exception
     * to it, which is exactly the kind of thing that must be in the schema rather than in prose.
     */
    name: "Nothing At All", kind: "feature", strength: 5, pool: "mind", source: "Asceticism",
    needs: ["a hand given up, which the engine counts for holding things",
      "a deck size below the floor the rules set"],
    description: "<p>Four cards, all of them in your hand, every turn. You have given away a hand "
      + "and most of a deck, and what is left is a man who always has exactly the right card.</p>",
    /* *Any two halves* came off 2026-12-13: with it the four measured +21 to +76 against a
     * wand-only caster, where the other 5s sit at +1 to +24. Holding all four stays, and is the
     * card; one primary and one secondary is what everyone plays (sim/analysis-2026-12-13.md). */
    effect: {
      text: "your action deck becomes 4 cards and you hold all four: what you play comes back "
        + "to your hand as your turn ends. Costs a hand"
    }
  },

  /*
   * --- Shadow Magic, six more, and a price that is already a field ---
   *
   * `wilds` was built when *Step Through* needed somewhere to put the school's price, and it was
   * built as a NUMBER rather than a flag on purpose: "a strength-3 formula reaching further should
   * cost more of the same thing" (data/items.mjs). *Become the Shadow* is what that was for -- five
   * Wild cards, for good, which is a third of a fate deck a shadow mage can no longer predict.
   *
   * What the school does NOT have is a shadowed square. Every one of these reads one, and the map
   * does not know which squares are dark; that is one gap shared by six formulas.
   *
   * **And *The Long Step* is the rule-3a case in a spell.** It does nothing unless you begin and
   * end in shadow, which looks exactly like the gating an opening is forbidden to do (way-cards
   * 1.6) -- except that where you are standing is yours to arrange and a drawn card is not. A
   * caster who prepared this chose to fight in the dark.
   */
  {
    name: "Longer Shadow", strength: 1, pool: "mind", source: "Shadow Magic",
    wilds: 1,
    needs: [],
    description: "<p>The dark you are standing in reaches one square further, all the way "
      + "round, which is enough to make the next formula work.</p>",
    effect: { duration: 1, ground: { shape: "adjacent", effects: ["shadowed"] } }
  },
  {
    name: "The Long Step", strength: 1, pool: "mind", source: "Shadow Magic",
    wilds: 1,
    needs: ["shadow as a state a square is in"],
    description: "<p>Four squares, through whatever is in between, so long as both ends are "
      + "dark. Movement is a sentence the table applies (core-rules 11), so the only thing the "
      + "engine would have to know is which squares are shadowed.</p>",
    effect: { verb: "move", mod: 4, text: "through anything, if you begin and end in shadow" }
  },
  {
    name: "Cast No Shadow", strength: 2, pool: "mind", source: "Shadow Magic",
    wilds: 1,
    needs: ["a limit on who may target you at all"],
    description: "<p>For one round you are only there if they are standing next to you. Archers "
      + "and casters are simply out of the conversation.</p>",
    effect: { text: "until your next turn nothing further than 1 square away can target you" }
  },
  {
    name: "The Shadow Road", strength: 4, pool: "mind", source: "Shadow Magic",
    wilds: 1,
    needs: ["shadow as a state a square is in"],
    description: "<p>You take them with you. The whole front rank arrives behind the enemy line "
      + "at once, which is the only thing in this school that wins a fight outright.</p>",
    effect: {
      area: 1,
      targets: "selfAndAllies",
      text: "you and every ally within 1 teleport to any shadowed square on the map"
    }
  },
  {
    name: "The Borrowed Dark", strength: 3, pool: "mind", source: "Shadow Magic",
    wilds: 1,
    needs: [],
    description: "<p>Every square on the map, dark at once &mdash; for your allies as much as for "
      + "you, and for anyone else who knows what to do with it.</p>",
    effect: { duration: 1, ground: { shape: "wholeMap", effects: ["shadowed"] } }
  },
  {
    /*
     * The school's 5, and the only formula whose price is the reason not to cast it: five Wilds is
     * a third of a fate deck gone unpredictable for ever. A shadow mage who casts this twice is
     * playing a different game afterwards.
     */
    name: "Become the Shadow", strength: 5, pool: "mind", source: "Shadow Magic",
    wilds: 5, wildsStay: true,
    needs: ["shadow as a state a square is in", "a limit on who may target you at all"],
    description: "<p>Not in a shadow: in every shadow, at once, until the fight ends. Nothing "
      + "can reach you and you can reach anything standing in the dark.</p>",
    effect: {
      text: "until the fight ends you are in every shadow at once: Strike from any shadowed "
        + "square, and nothing can target you"
    }
  },

  /*
   * --- Spiritualism's last rung ---
   *
   * The same gap Call the Unquiet named, and the same string: a god standing on the board and a
   * corpse standing on the board are one piece of work. What is different is who decides what it
   * does, and that is the GM both times.
   */
  {
    name: "The Great Bargain", strength: 5, pool: "mind", source: "Spiritualism",
    needs: [],
    /*
     * **Three rounds, not the fight.** It said *for the rest of the fight* while the gods had no
     * numbers, which made the duration somebody else's problem. They have numbers now and they
     * outclass everything else in the file -- Health 55 to 90 against a Dragon's 50 -- so an
     * open-ended one is not a strength-5 spell, it is the end of the encounter. What a god will
     * actually give is a few rounds, and leaving is part of the bargain.
     *
     * **[CHANGED 2026-11-21] And it does not arrive at all any more.** This was a `conjure`, and a
     * god walking onto the board contradicted the world document in the same way a demonologist
     * casting a summons would: *all summoning of demons and the like is done through rituals*, and
     * calling one of the hundred is that kind of work -- days, a recipe and the ritual twist deck,
     * not a card. The three rounds survive, as the length of the loan rather than of the visit.
     *
     * So the god imbues its spiritualist instead, which is the better reading of the school: what
     * *a pact* buys is not a bodyguard, it is power you are briefly allowed to hold. `imbued`
     * carries it, and the bonus is on the step because what a particular god lends is the bargain's
     * business. See `config.mjs`.
     */
    /*
     * **[RULED 2026-12-13] Name the god, and the god sets the terms.** Each of the eight lends its
     * own bonus and takes its own price (`MINOR_GODS`, magic.mjs); the bonus here is only what a
     * cast that names nobody would carry, and the tray always asks.
     */
    description: "<p>It does not come. It fills you &mdash; three rounds of a minor god's own "
      + "power in your hands. <strong>Name the god</strong>: each lends its own strength and "
      + "takes its own price when it leaves, and the price is not negotiable.</p>",
    effect: {
      condition: "imbued",
      duration: 3,
      targets: "self",
      pact: true,
      bonus: { verb: "cast", value: 3 },
      text: "the god you name lends its bonus, and takes its price when it leaves"
    }
  },

  /*
   * --- Household Magic, six formulas, and not one of them is cast in a fight ---
   *
   * **[FIXED 2026-11-27] The gap all six carried is closed, and what closed it was a currency.**
   *
   * It read: *`strength` is required and runs 1 to 5, and a ritual costs no slots at all -- six
   * formulas written as numbers that are standing in for nothing.* True, and the floor was the
   * reason: the schema would not take a 0, so six slates that spend nothing out of the budget had
   * to write a number that was spent out of nothing.
   *
   * So the floor is 0 and the number that means something is **`nights`**. A ritual's price is
   * time -- it is the only price in the game paid in it -- and that is not a consolation for
   * having no slot cost, it is the thing a ritual always cost in the world document and nowhere
   * could say. The six are a night each except *The Door Home*, which is three, because a door
   * that opens onto every door you have ever opened is not a night's work.
   *
   * This was also the school the engine noticed least, and that part has changed twice over: a
   * ritual can no longer be prepared, cast in a fight, or reached from a card half, and each of
   * those is now a refusal in words rather than a sentence in a comment.
   */
  {
    name: "The Clean Pot", strength: 0, nights: 1, pool: "mind", source: "Household Magic",
    needs: [],
    description: "<p>Food never spoils and water is always safe. A day's rations for the party, "
      + "every day, for ever &mdash; which quietly deletes a whole column of the equipment "
      + "list.</p>",
    effect: { timing: "ritual", text: "a day's rations for the party, every day" }
  },
  {
    /*
     * Corrode eats armour permanently (core-rules 8) and nothing in the game ever put it back.
     * This is the inverse, and it is the one Household formula whose effect the engine would have
     * to compute rather than narrate.
     */
    name: "The Mended Seam", strength: 0, nights: 1, pool: "mind", source: "Household Magic",
    /* **[CLOSED 2026-11-27]** It read *repairing an item, which Corrode has no inverse for*, and
     * the formula built that itself: `verb: "repair"` below, `case "repair"` in the tray since
     * 2026-11-16. The note under the effect had said so for eleven days while the gap stayed in
     * the ledger -- a piece of content waiting on a thing it is the implementation of. The audit
     * could not catch it because no closer in the map asked this question; one does now. */
    needs: [],
    description: "<p>One item, overnight, including corroded armour &mdash; which until now was "
      + "the only damage in the game nothing undid.</p>",
    /* **And it plays the verb now rather than describing it.** `effect` is a `stepField`, so the
     * ritual that was written for *repairing an item, which Corrode has no inverse for* can say
     * so in the one vocabulary the engine reads. `param: 1` because the ritual is a promise and
     * not an attempt: a night, an item, a point back, no check. The Lore check is the other route
     * -- for a character with a kit and no spell -- and it is the one that can fail. */
    effect: { timing: "ritual", verb: "repair", param: 1,
      text: "repair one item overnight, including corroded armour" }
  },
  {
    name: "The Unlatched Door", strength: 0, nights: 1, pool: "mind", source: "Household Magic",
    needs: [],
    description: "<p>Any door or lock that was ever opened by somebody who lived there opens for "
      + "you. Most doors were, which is the joke and also the spell.</p>",
    effect: { timing: "ritual", text: "a door ever opened by one who lived there opens for you" }
  },
  {
    name: "The House That Was", strength: 0, nights: 1, pool: "mind", source: "Household Magic",
    needs: ["a rest that counts as a night in a town"],
    description: "<p>Overnight a ruin is a house again: warm, defensible, and worth sleeping in. "
      + "The party rests as though they had reached somewhere.</p>",
    effect: { timing: "ritual", text: "overnight a ruin becomes a house, and the party rests as in a town" }
  },
  {
    name: "The Long Table", strength: 0, nights: 1, pool: "mind", source: "Household Magic",
    needs: [],
    description: "<p>Prepare a meal through the night. The cooks keep the vigil while the invited guests recover.</p>",
    effect: {
      timing: "ritual",
      text: "Invited guests shed every Wound and recover all tokens. Participants cannot benefit."
    }
  },
  {
    name: "The Door Home", strength: 0, nights: 3, pool: "mind", source: "Household Magic",
    needs: [],
    description: "<p>A door you have opened before becomes a door to any other door you have "
      + "opened before. It is the school's thesis: a householder is never far from anywhere "
      + "they have been.</p>",
    effect: {
      timing: "ritual",
      text: "Open a passage between two doors you have opened before. Recover after three long rests."
    }
  },

  /*
   * --- Ward Magic, seven formulas, and the only school whose axis is reactions ---
   *
   * Two reaction keys live on a spell rather than a card (config.mjs): `unmake`, which answers a
   * **cast**, and `mend`, which answers an **ally being hit**. Both were built for this school and
   * both are event sites rather than effects -- which is why three of these name a `reaction` and
   * then name a gap for what the reaction DOES.
   *
   * Spent is the price, and on a thing that was never in your hand Spent means the slate drains
   * until a rest. That machinery has been here since item abilities.
   */
  {
    name: "Turn Aside", strength: 2, pool: "mind", source: "Ward Magic",
    reaction: "mend",
    /* Second: the only other one of the five whose printed text would stop the drop. It has no
     * mechanism and so it prints the line and the table reads it -- which is still the better
     * answer to a dying ally than a spell that fires correctly and does something else. */
    reactionPriority: 63,  /* wants an ally with a Block worth doubling */
    needs: ["an ally's Block counted double for one attack"],
    description: "<p>You do not stop the blow; you make their shield worth twice what it was for "
      + "exactly as long as it takes.</p>",
    effect: { range: 3, timing: "reaction", targets: "oneAlly",
    text: "one ally's Block counts double against this attack" }
  },
  /*
   * --- the two wards on a saving throw, and the trigger they were written for ---
   *
   * **[BUILT 2026-12-06]** `save` is the one roll nobody chooses to make, and until today it had
   * a card reaction and no formula: a Brace could be spent against a **trap**, where the failure
   * is damage, and nothing at all could be spent against a **condition** landing on you. For the
   * school whose axis is Reactions that was the obvious hole, and these two are the two shapes a
   * ward takes everywhere else in this game -- the narrow one that is cheap and the general one
   * that is not.
   *
   * **The narrow one is worth writing down as a rule.** `wardsCondition` names what it answers,
   * so a formula against fire is a formula against fire: it is strength 1 because it is useless
   * against nine conditions out of ten, and it is worth preparing anyway because the tenth is the
   * one that was going to cost you a turn.
   */
  {
    /*
     * Burning because it is the condition this game prices highest: valued, ticking, and the only
     * common one whose cost grows with how long it is carried -- Burning 3 for two rounds is six,
     * which is past the Wound line, and `worthAnswering` reads exactly that.
     */
    name: "The Cold Word", strength: 1, pool: "mind", source: "Ward Magic",
    reaction: "endure",
    reactionPriority: 51,  /* the narrower gate: one condition, so it goes before the general one */
    wardsCondition: "burning",
    needs: [],
    description: "<p>Reaction: fire does not take. One word said flatly while it is still "
      + "deciding, and whatever was about to catch does not.</p>",
    effect: { timing: "reaction", text: "a Burning that would land on you does not" }
  },
  {
    /*
     * The general one, and dearer for the reason the narrow one is cheap: it answers the save you
     * actually failed rather than the one you guessed at this morning. Strength 3 puts it beside
     * *The Mirror*, which is the same trade one trigger over -- a ward that wants only that the
     * thing was aimed at you.
     */
    name: "It Does Not Take", strength: 3, pool: "mind", source: "Ward Magic",
    reaction: "endure",
    reactionPriority: 50,  /* the general answer, so it is kept for whatever the narrow one is not */
    needs: [],
    description: "<p>Reaction: whatever was about to settle on you does not settle. It works once "
      + "and then the words are gone until you have slept.</p>",
    effect: { timing: "reaction", text: "one condition that would land on you does not" }
  },
  {
    name: "The Shut Mouth", strength: 2, pool: "mind", source: "Ward Magic",
    needs: [],
    description: "<p>A caster who cannot speak is a man in a robe. Lore resists it, because the "
      + "ones who understand the word are the ones who can get out from under it.</p>",
    /*
     * **Two rounds, so that halving one of them means something.**  **[CHANGED 2026-12-01]**
     *
     * The only card in this pass that takes a duration instead of a lesser condition, and the
     * reason is that nothing is a lesser *Silenced*: the ladder has no rung between a caster who
     * cannot speak and one who can. So the rule's own default is restored by giving it something
     * to halve -- Silenced (2), or Silenced (1) on a Partial.
     *
     * It costs nothing printed: the description says what Lore resists and never says how long,
     * unlike *The Second Thought* and *Frost*, which both say *this round* and would have had to
     * be rewritten to take the same treatment.
     */
    effect: {
      verb: "cast", range: 3, condition: "silenced", duration: 2, resist: "lore", dc: 7, saves: { lore: 5, presence: 6 }
    }
  },
  {
    /*
     * Shake Off 3 ends anything the game can print, and the verb has existed since the first
     * potion. What is new is the TIMING: this is the same mechanism on somebody else's turn, which
     * `mend` is the event site for.
     */
    name: "Shake It Off", strength: 2, pool: "mind", source: "Ward Magic",
    reaction: "mend",
    /* Third: the narrowest gate of the five, which used to put it first. It is the best-working
     * of the four non-answers -- a real `shake 3` through `resolveShake` -- but shedding Dazed off
     * a figure that is about to be dropped is not what the trigger asked for. */
    reactionPriority: 62,  /* does nothing unless something is on them: the narrowest mend */
    needs: [],
    description: "<p>The last thing put on them, off, on the turn it happened rather than on "
      + "yours. Three is enough for anything the game can print.</p>",
    effect: { verb: "shake", param: 3, range: 3 }
  },
  {
    name: "The Unbound Tongue", strength: 1, pool: "mind", source: "Ward Magic",
    needs: [],
    description: "<p>The cheapest formula in the school and the one that beats the school: a "
      + "warder with this prepared cannot be silenced out of the fight.</p>",
    effect: { verb: "shake", param: 1, condition: "silenced", range: 3 }
  },
  {
    /*
     * A ward on a **place** rather than on a moment, which is the one thing this school's seven
     * could not do: every other Ward formula answers an event, and an event needs somebody awake.
     * This is what a warder is for on the nights nobody is.
     */
    name: "The Threshold", strength: 0, nights: 1, pool: "mind", source: "Ward Magic",
    needs: [],
    description: "<p>A night marking a door, a gate or the edge of a camp. Nothing hostile "
      + "crosses the line unfelt, and whoever laid it wakes when something does &mdash; which is "
      + "the whole of what it does. It does not stop anybody.</p>",
    effect: { timing: "ritual", text: "one threshold: nothing hostile crosses it unfelt, and the warder wakes" }
  },
  {
    name: "The Standing Ward", strength: 4, pool: "mind", source: "Ward Magic",
    needs: ["no Cast resolving at all, for a round"],
    description: "<p>Spent: for one round there is no magic on the field. Yours included, which "
      + "is what makes this a ward and not an attack.</p>",
    effect: { text: "Spent: until your next turn no Cast resolves at all, anywhere -- yours too" }
  },
  {
    name: "The Mirror", strength: 3, pool: "mind", source: "Ward Magic",
    reaction: "unmake",
    reactionPriority: 91,  /* wants only that it was aimed at you, and does more: kept for anything */
    needs: ["a Cast that resolves against its own caster"],
    description: "<p>Not stopped. Returned, in full, to the man who sent it &mdash; which is "
      + "worse for him than for you and is the whole reason to prepare this instead of Unmake.</p>",
    effect: { timing: "reaction", text: "Spent: a Cast aimed at you resolves against its own caster" }
  },
  {
    /*
     * The school's 5, and the only content in the game that reaches into another character's
     * SHEET: the slot stays and the spell leaves it. That is a day-long edit to somebody else's
     * prepared list, which nothing else in the engine does.
     */
    name: "The Broken Word", strength: 5, pool: "mind", source: "Ward Magic",
    needs: ["a spell unlearned by its caster for a day"],
    description: "<p>They still have the slot. They no longer have the words, and will not until "
      + "tomorrow &mdash; which to a caster is worse than a wound.</p>",
    effect: {
      text: "Spent: one spell or miracle is unlearned by its caster for the rest of the day"
    }
  },

  /*
   * --- Divination, five more, and the school that pays in somebody else's turn ---
   *
   * **[FIXED 2026-11-22] Reading a fate deck is built, and two of these cards were doing something
   * else entirely.** *Where It Will Land* and *The Reading* wrote `verb: "foresee"` beside
   * `readDeck`, and Foresee is a **different keyword**: it looks at an NPC type's intent card
   * (core-rules 6), which is what they did -- their `param` ignored, their deck field read by
   * nothing, and `needs: []` on top. Read is two fields now, `read` and `readDeck`, and `foresee`
   * keeps the one card that always meant it, Shade's *Point Man*.
   *
   * The prophecy half is still the GM's and is not a gap: a prophecy the player does not get to
   * read is not something the engine could keep.
   */
  {
    name: "Where It Will Land", strength: 1, pool: "mind", source: "Divination",
    needs: [],
    description: "<p>Somebody else's deck, one card down. The cheapest certainty in the game, and "
      + "never your own: the seer is blind to themselves.</p>",
    /* Read 1, which core-rules 6 says is just looking: no order to arrange, so no dialog. */
    effect: { read: 1, readDeck: "other" }
  },
  {
    name: "The Mark of Things to Come", strength: 2, pool: "mind", source: "Divination",
    needs: [],
    description: "<p>Marked at any range, and you know what its luck is about to do. The "
      + "condition lands by itself; the reading is the half that does not.</p>",
    effect: {
      range: 99, condition: "marked", duration: 1,
      /* The Read rides on the Mark rather than being the action, which is why the amount is a
       * field beside the condition and not a verb: this step's verb is already spoken for. */
      read: 1, readDeck: "target"
    }
  },
  {
    name: "Rupture", strength: 2, pool: "mind", source: "Divination",
    needs: [],
    description: "<p>Choose one figure within 3 squares. The Cast deals 1 base damage for each "
      + "active condition on that figure. Every condition stays in place. Resolve Fate, armour "
      + "and Block as for any other Cast.</p>",
    effect: { verb: "cast", range: 3, damageFromConditions: true }
  },
  {
    name: "The Long Look", strength: 3, pool: "mind", source: "Divination",
    needs: [],
    description: "<p>One question about the next scene, answered truthfully &mdash; and the GM "
      + "writes a prophecy you do not get to read. The price is the better half of the "
      + "formula.</p>",
    effect: {
      timing: "outOfCombat", text: "one true answer about the next scene, and the GM writes a prophecy"
    }
  },
  {
    /*
     * Divination's price is *someone else's turn, and a prophecy* -- a thing read rather than
     * done -- and two nights of reading is the shape that price was always describing. The answer
     * is the GM's, as it is for every formula in this school: what the engine can hold is when it
     * may be asked and how long the asking takes.
     */
    name: "The Night Chart", strength: 0, nights: 2, pool: "mind", source: "Divination",
    needs: [],
    description: "<p>Two nights with the sky and a chart. Name one question about the days ahead "
      + "and the GM answers it truthfully &mdash; as far as it is settled, which is never as far "
      + "as you wanted.</p>",
    effect: { timing: "ritual", text: "one question about the days ahead, answered as far as it is settled" }
  },
  {
    name: "The Open Book", strength: 4, pool: "mind", source: "Divination",
    needs: ["advantage granted to every ally for a round"],
    description: "<p>For one round the whole party is lucky and you can see why. Two cards down "
      + "each of their decks, and a better draw on top of it.</p>",
    effect: {
      duration: 1, read: 2, readDeck: "all",
      targets: "everyAlly",
      /* The advantage is the half that is still prose, and the gap above names it. */
      text: "every ally draws fate with advantage"
    }
  },
  {
    /*
     * The school's 5, and it is read before the fight starts rather than during it -- which is
     * what Preparation means in a school whose axis is Support. Three prophecies is the largest
     * price in the twelve that the engine does not touch at all.
     */
    name: "The Whole Thread", strength: 5, pool: "mind", source: "Divination",
    needs: ["an enemy's intent cards, shown in order"],
    description: "<p>The whole fight, in order, before it starts. The GM writes three prophecies "
      + "for it, and a diviner who uses this twice in a week is in a story they no longer "
      + "steer.</p>",
    effect: {
      timing: "beforeFight", text: "the GM shows the enemy's intent cards for the whole fight, in order"
    }
  },
];

/* -------------------------------------------- */

/**
 * Way of Mind's twelve Signatures (way-cards 2.3). Every one is a **spell**, which is the first
 * time a node has granted a document of that type -- Shade handed out cards, a feature and an item.
 *
 * **Eleven entries for twelve schools**, because *Step Through* has been content since Shadow
 * Magic's price needed somewhere to live (`SHADOW_FORMULAS`). The Shadow node points at it rather
 * than at a second copy, exactly as Strength's reach cards were not written twice.
 *
 * The audit is thinner here than in the other two Ways and the reason is structural: a school's
 * content is a spell, and **a spell does fewer things the engine already has verbs for**. Where a
 * card modifies a Strike you already resolve, a formula puts a figure on the map, places terrain,
 * reads a deck or spends its slots for good. Those are mechanisms, not modifiers.
 *
 * What is NOT in this column is a school's **price**, unless the engine would have to charge it. A
 * secret the GM writes down, an elven debt, a pact, a finger: nobody computes those, so they are
 * not gaps (the definition is in way-cards 2). Health, a bound Taint, skill cards set aside and a
 * Wild until you sleep **are** tracked by the engine, so those prices are gaps and are named as such.
 */
export const MIND_SIGNATURES = [
  {
    name: "Blood Price", kind: "spell", node: "mind.blood", strength: 2, source: "Blood Magic",
    /* Both halves are built now: the Health always was, and the armour is `ignoresArmour`. */
    needs: [],
    cost: { health: 2 },
    description: "<p>Four damage at three squares, and nothing between you and it matters. The "
      + "two Health are not a drawback; they are the school.</p>",
    effect: { verb: "cast", range: 3, mod: 4, ignoresArmour: true }
  },
  {
    name: "Call the Unquiet", kind: "spell", node: "mind.necromancy", strength: 3,
    source: "Necromancy",
    needs: [],
    description: "<p>It does not know it died. It will stop when the fight does.</p>",
    effect: {
      verb: "conjure", range: 2,
      /* A body on the field is what it needs, and the table can see whether there is one. */
      conjure: { creature: "Risen Corpse" },
      text: "a corpse rises and fights for you"
    }
  },
  {
    /*
     * **The one name the thing did not give up willingly**, which is why it is the Signature and
     * why it costs three. *The Lesser Name* buys a round; this buys three, and it does not care
     * what is in the way -- a name is not something you have to see the owner of to say.
     *
     * It still summons nothing. What it does is the school's whole claim: for three rounds the
     * creature is not its own, and afterwards it knows you know.
     */
    name: "The True Name", kind: "spell", node: "mind.demonology", strength: 3,
    source: "Demonology",
    needs: ["a debt that doubles, which no cost field holds"],
    description: "<p>The name it carried before it was ever on the Third Side. For three rounds "
      + "the creature you name is Compelled: it can spend its primary on nobody but you, and then "
      + "it remembers that you know. The debt doubles.</p>",
    effect: { range: 4, condition: "compelled", duration: 3, ignoresCover: true, resist: "presence", dc: 7, saves: { presence: 5, wits: 6 } }
  },
  {
    /*
     * **The one Signature in Way of Mind that casts nothing**, because the Engineer is a craft and
     * not a school: specializations.md has listed four crafts with no content since the Way was
     * written, and this is the first to get a card.
     *
     * So it needed a slate with a primary and a secondary, which every other Mind Signature has
     * deliberately left empty -- a caster's Signature is a prepared spell and a reaction. A craft
     * has no prepared anything, and a reaction-only card in the hand of somebody who never casts
     * is a blank.
     *
     * **What it claims is `Use` pointed somewhere else.** Use has meant *on yourself* since the
     * six verbs were written -- forty-six consumables, all drunk by whoever was holding them --
     * and the Support axis is the one place that is the wrong default. The item is still yours and
     * still spent; who it helps is the change.
     */
    name: "Shim and Wedge", kind: "card", node: "mind.engineer",
    needs: ["a Use that resolves on somebody else",
      "Corrode and Blunt repaired with no check, which the Tactic promises and nothing performs"],
    primary: [{ verb: "use", range: 1, targets: "oneAlly" }],
    secondary: [{ verb: "ready" }],
    reaction: "block",
    text: "Use an item on an adjacent ally instead of on yourself. The item is yours and is spent "
      + "as normal."
  },
  {
    /*
     * "A line of **your element**" is the oldest piece of prose in this document that is not a
     * rule, and it is NOT in the gap column -- because the mechanism exists. `CARDRPG.elements`
     * and `exclusive: "element"` were built for exactly this; what is missing is a node that
     * hands one over, which is content and is in the open list rather than here.
     */
    name: "Wall of the Sphere", kind: "spell", node: "mind.elemental", strength: 2,
    source: "Elemental Magic",
    needs: [],
    description: "<p>Three squares of whichever sphere is yours. Stand behind it and the ground in "
      + "front of you is no longer anybody's.</p>",
    /* **[RULED 2026-12-13]** And the wall is made of it: `ofElement` puts your element's
     * condition on the ground, which a figure takes when it enters or starts a turn there. */
    effect: {
      range: 3, area: 3, duration: 1,
      ground: { shape: "line", effects: ["cover", "difficult"], ofElement: true },
      text: "of your element: whoever enters it or starts a turn in it takes your element's condition"
    }
  },
  {
    /*
     * The one Signature in this Way the engine does everything for, and it is worth noticing why:
     * Poison's whole content is conditions with saving throws, and conditions with saving throws
     * are the part of the engine that has been finished longest.
     */
    name: "Wither", kind: "spell", node: "mind.poison", strength: 2, source: "Poison",
    needs: [],
    /* The school's thesis Signature, and it pays the school's price like the other six -- it never
     * named the gap, which is why the sweep found it only when the check counted the school. */
    cost: { skillCards: 2 },
    description: "<p>Dazed while it lasts, and one damage a turn that armour does not stop.</p>",
    effect: {
      verb: "cast", condition: "poisoned", intensity: 1, duration: 2, resist: "might", dc: 5, saves: { might: 3, agility: 4 }
    }
  },
  {
    name: "Not Here", kind: "spell", node: "mind.glamour", strength: 2, source: "Glamour",
    needs: ["a condition that ends when you act"],
    description: "<p>You are standing exactly where you are standing. Nobody can be told so.</p>",
    effect: {
      condition: "invisible", duration: 1, text: "until you Strike or Cast at someone"
    }
  },
  {
    /*
     * A tattoo is the one spell that is never prepared: it spends its slots for good and is always
     * on. The slate can hold the slots (`strength`) and the drain machinery, but it has nowhere to
     * put a BONUS -- SpellSlateData has no `bonus` field, because until now a spell only ever did
     * something when cast. That is this school's gap, and it is the whole school's.
     */
    name: "Graven Strength", kind: "feature", node: "mind.tattoo", strength: 1,
    source: "Tattoo Magic",
    needs: ["a spell slot spent for good"],
    description: "<p>It is on your arm. It does not need remembering, and it never comes off.</p>",
    effect: {
      condition: "graven",
      /* The bonus rides on the condition, so the tattoo SHOWS on the token instead of being a
       * standing number nobody can see -- and `activeConditions` derives it from the feature, so
       * nothing has to apply it and nothing can leave it behind. */
      bonus: { verb: "strike", value: 2, requiresTag: "heavy" }
    }
  },
  {
    name: "Nothing Left to Take", kind: "spell", node: "mind.asceticism", strength: 1,
    source: "Asceticism",
    /* The same string *Stand Where I Stand* carries, because it is the same rule pointed at
     * yourself rather than at the man beside you. [2026-11-22] */
    needs: ["a floor under a figure's Health"],
    description: "<p>There is nothing in your hand and nothing left to lose, and the second "
      + "follows from the first.</p>",
    effect: {
      whileState: "handEmpty", text: "you cannot be reduced below 1 Health"
    }
  },
  {
    name: "The Bargain", kind: "spell", node: "mind.spiritualism", strength: 3,
    source: "Spiritualism",
    needs: [],
    description: "<p>A minor god acts, once, from wherever it is. <strong>The GM decides "
      + "how</strong>, and that is not a hole in the spell &mdash; it is the spell.</p>",
    effect: {
      targets: "self",
      /* **No `conjure`.** It never put a body on the board -- a god acting is a god acting, at
       * whatever distance it happens to be -- and while the verb was on it the engine offered to
       * build one. What arrives is an outcome, which is the GM's to narrate and nobody's to place. */
      text: "a minor god acts once, and the GM decides how"
    }
  },
  {
    /*
     * **[FIXED 2026-11-27]** This read: *a ritual has NO slot cost, and `strength` is required
     * and runs 1-5, so the one out-of-combat Signature is the one piece of content the slate
     * cannot store honestly -- it is written as a 1 and the gap says what the 1 is standing in
     * for.* The slate can store it honestly now: 0 slots, one night, and the document prints the
     * word **ritual** where the other twenty-four Signatures print a digit.
     */
    name: "Hearth and Home", kind: "spell", node: "mind.household", strength: 0, nights: 1,
    source: "Household Magic",
    needs: [],
    description: "<p>Out of combat: a camp nobody unfriendly can find, for one night. A ritual, so "
      + "anyone literate could do it &mdash; but somebody has to know the words.</p>",
    effect: { timing: "ritual", text: "a camp nobody unfriendly can find, for one night" }
  },
  {
    /*
     * Two triggers exist, `hit` and `arrival` (config.mjs). A ward answers a CAST, which is
     * neither -- and it is the fourth document to ask for a trigger the engine does not have,
     * after Quick Hands, Heckle and On My Call. The difference is that this one is a whole
     * school's axis rather than one card's flavour.
     */
    name: "Unmake", kind: "spell", node: "mind.ward", strength: 2, source: "Ward Magic",
    needs: [],
    /*
     * The first reaction in the game that is not a card in your hand, and way-cards 3.4 argued for
     * exactly that from the simulation: a dispel on a drawn card is in hand 31% of turns and is
     * therefore nearly worthless, while a PREPARED one is there every fight and costs no half.
     * Spent, on a thing that was never in your hand, is the slate draining until a rest.
     */
    reaction: "unmake",
    reactionPriority: 92,  /* a Cast you have survived before -- the narrowest gate on the list */
    description: "<p>You have felt this one before. That is the only reason you can stop it: a "
      + "warder's book is a record of what the party has survived &mdash; which is a condition on "
      + "LEARNING it, held by the GM, not something the engine tests.</p>",
    effect: { text: "a Cast you have survived before does not resolve" }
  },
  {
    name: "The Reading", kind: "spell", node: "mind.divination", strength: 2, source: "Divination",
    needs: [],
    description: "<p>Three cards down somebody else's luck. Never your own &mdash; a diviner who "
      + "could stack their own deck would be a damage school wearing a robe.</p>",
    effect: { read: 3, readDeck: "other" }
  }
];

/* -------------------------------------------- */

/**
 * Way of Mind's Tactics (way-cards 2.5), derived from the deepest title like the other two Ways.
 *
 * Every one is about **where a caster stands**, which the document states as the Way's thesis: a
 * caster's hard problem is not what to cast but ranged-in-melee, line of sight and their own Blast.
 * None of the twelve adds a number, which is the rule that keeps forty-eight of these from being
 * power creep (way-cards 2.5, rule 2).
 */
export const MIND_TACTICS = {
  "Your Own Blood Is Nearest":
    "You may always Cast on yourself whatever the spell's range, and never take disadvantage "
    + "for it.",
  "The Dead Are Furniture":
    "Corpses are cover for you and difficult ground for your enemies.",
  "The Sphere Holds":
    "Your own Blast spares you alone, whatever the card says.",
  "The Patient Hand":
    "An enemy you have put a condition on this fight has disadvantage against you.",
  "Never Quite There":
    "Ranged attacks against you from more than 3 squares always have disadvantage.",
  "Nothing to Prepare":
    "You may Cast with both hands full, and Silenced does not stop you -- your spells are on your "
    + "skin, not in your mouth.",
  "The Still Point":
    "If you did not Move this turn, you cannot be moved and attacks against you have disadvantage.",
  "At Home in the Dark":
    "While you stand in a shadowed square, enemies more than 2 squares away cannot target you "
    + "at all.",
  "Something Is Always Listening":
    "You know whether any square within 6 is shadowed, high ground or difficult ground before "
    + "anyone steps on it.",
  "The House Helps":
    "Indoors you ignore difficult ground, and you know where every door is before you see it.",
  "The Standing Guard":
    "One extra reaction each round, usable only to answer a Cast.",
  "The Terms Are Binding":
    "A condition you have put on an enemy cannot be removed by that enemy's own action.",
  "Nothing Is Scrap":
    "Corrode on your armour and Blunt on your weapons, and on those of an ally adjacent to you, "
    + "are repaired at the end of a fight with no check and no kit.",
  "Already Seen":
    "You are never surprised, and at the start of any round you may swap your place in the "
    + "initiative order with a willing ally's."
};
