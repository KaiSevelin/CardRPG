/**
 * Static configuration for Card RPG.
 *
 * Icon keys are the kebab-case game-icons.net filenames, so the filename doubles as the enum key
 * (see rules/icons.md). Nothing here is a tuning value -- numbers that playtesting might move live
 * in system settings or compendium data, never in code.
 */

export const CARDRPG = {};

/* -------------------------------------------- */
/*  Icons                                       */
/* -------------------------------------------- */

/** Card anatomy: the three halves. */
CARDRPG.halfIcons = {
  primary: "rank-3",
  secondary: "rank-2",
  reaction: "electric"
};

/** The six core verbs. A card half says what you do; the item says how well. */
CARDRPG.verbs = {
  strike: { label: "CARDRPG.Verb.Strike", icon: "sword-wound", needsItem: true },
  cast: { label: "CARDRPG.Verb.Cast", icon: "magic-swirl", needsItem: true },
  defend: { label: "CARDRPG.Verb.Defend", icon: "shield-reflect", needsItem: true },
  use: { label: "CARDRPG.Verb.Use", icon: "potion-ball", needsItem: true },
  move: { label: "CARDRPG.Verb.Move", icon: "boot-prints", needsItem: false },
  ready: { label: "CARDRPG.Verb.Ready", icon: "school-bag", needsItem: false }
};

/** Effects and targeting markers. Heal is an effect, not a verb. */
CARDRPG.effects = {
  heal: { label: "CARDRPG.Effect.Heal", icon: "healing" },
  swapPlaces: { label: "CARDRPG.Effect.SwapPlaces", icon: "magic-swirl" },
  passItem: { label: "CARDRPG.Effect.PassItem", icon: "school-bag" },
  /*
   * Block, given to somebody else.
   *
   * The same word as the `block` reaction below and deliberately so: they are one concept reached
   * from two directions -- a shield answering a hit, and a shield held over the man beside you. The
   * engine already has `use` as both a verb and a reaction for the same reason.
   *
   * Four pieces of content were waiting on it (way-cards: Shield Wall, Shoulder to Shoulder, No
   * Step Back, The Shield Line) and three of them are a whole Way's thesis: Infantry, Valtor and
   * Vax are all the same idea, which is that standing next to somebody should be worth something.
   */
  block: { label: "CARDRPG.Effect.Block", icon: "shield-reflect" },
  /*
   * **Conjure: something that was not on the field is on it now.**
   *
   * Six steps did this in prose -- *a corpse within 2 rises and fights for you until the fight
   * ends*, *a minor god becomes present and fights as an ally for the rest of the fight* -- and
   * `summon` is a capability a creature holds and an intent card reads, so the monster side asks
   * for it too. The configuration is on the step (`conjure`), because what separates the lesser
   * necromancy from the greater is entirely a matter of how many, how long and at what price.
   */
  conjure: { label: "CARDRPG.Effect.Conjure", icon: "puppet" },
  /*
   * **Shape: you are something else for a while.**
   *
   * A form names a creature and the creature supplies the numbers, which is the same split a card
   * and an item have had since the beginning. So a form is delivered as an ITEM -- the creature's
   * own natural weapon, equipped -- and that is not a trick to avoid writing a mechanism: a body
   * IS what you fight with, and `Claws` is already an item with a Strike on it.
   *
   * What a form does not touch: your deck, your Health and your conditions. The deck is the
   * character in this game, so a shape that replaced it would be a different character wearing
   * your name; and a bear that forgets it was poisoned is a way out of a condition that no card
   * should hand over for free.
   */
  shape: { label: "CARDRPG.Effect.Shape", icon: "squid-head" },
  /*
   * Foresee: look at one NPC type's intent card for this round (core-rules 6).
   *
   * core-rules says it "needs no icon of its own", meaning no new entry in the six-verb vocabulary
   * -- and it does not get one. It sits here beside Heal, Range and Blast, which are effects rather
   * than verbs and all carry an icon, because a card half has to print SOMETHING. Its worth changes
   * every round by design: a lot when the enemy acts late, nothing when it acts first and reveals
   * the card for free.
   */
  foresee: { label: "CARDRPG.Effect.Foresee", icon: "all-seeing-eye" },
  /*
   * Forestall: discard one NPC type's intent card for this round; it draws a new one, face down
   * (core-rules 3). Foresee's twin, and it carries an icon for the same reason Foresee does -- a
   * card half has to print something. It is a REROLL and not a cancellation: a type that loses its
   * turn outright is worth more than any card should buy, so the turn survives and only the plan
   * dies. Worth more against a swarm than against a boss, because an intent card is drawn per
   * type -- the one enemy-facing effect in the game that does not reward sniping the elite.
   */
  forestall: { label: "CARDRPG.Effect.Forestall", icon: "card-random" },
  /*
   * Sift N: look at N cards of your own draw pile and you may discard any of them (core-rules 8;
   * the deck has no top, ruled 2026-12-12). Deliberately NOT `foresee` with a different deck, and deliberately not Read: an action deck
   * is drawn as a batch at a known moment, so reordering its top is choosing your next hand, which
   * is a tutor and is banned. See and reject, never see and arrange.
   */
  sift: { label: "CARDRPG.Effect.Sift", icon: "card-pick" },
  range: { label: "CARDRPG.Effect.Range", icon: "bullseye" },
  blast: { label: "CARDRPG.Effect.Blast", icon: "mushroom-cloud" },
  aimed: { label: "CARDRPG.Effect.Aimed", icon: "laser-sparks" },
  advantage: { label: "CARDRPG.Effect.Advantage", icon: "thumb-up" },
  disadvantage: { label: "CARDRPG.Effect.Disadvantage", icon: "thumb-down" },
  charging: { label: "CARDRPG.Effect.Charging", icon: "charging" },
  /*
   * Shake Off N: take N off the duration of one condition, which ends at 0 (core-rules 7). It pays
   * in the number the condition already has rather than removing it outright, so a (1) is shrugged
   * away and a (3) takes real effort -- and no card is ever a hard counter to a big condition.
   */
  shake: { label: "CARDRPG.Effect.Shake", icon: "breaking-chain" },
  /*
   * Tainting N: N Taint cards into a deck you play from (core-rules 8). Disease, corruption and
   * cursed places -- NOT poison, which is the `poisoned` condition below. The line between them is
   * whether it outlives the fight: a venom does not, a plague does.
   */
  tainting: { label: "CARDRPG.Effect.Tainting", icon: "virus" },
  /*
   * Corrode N: N off the target's armour, until it is repaired. This is how ACID works, and it is
   * the only thing in the game that spends GEAR -- a resource leveling 5a.1 names ("gear you can
   * lose") and nothing implemented.
   */
  corrode: { label: "CARDRPG.Effect.Corrode", icon: "melting-metal" },
  /*
   * Blunt N: N off the value the target's weapon strikes for, until it is repaired.
   *
   * **The same mechanism as Corrode, one slot over**, and they are two effects rather than one
   * because they eat two different printed numbers: an item can carry both an `armor` and a
   * `strike`, and a shield that has been battered is not the same item as a shield that has been
   * eaten. Neither can take anything below **0** and neither destroys what it has finished with --
   * a breastplate at 0 is still a breastplate, and still repairable (core-rules 8).
   */
  blunt: { label: "CARDRPG.Effect.Blunt", icon: "breaking-chain" },
  /*
   * Repair N: put N back, which is what Corrode and Blunt had no inverse for.
   *
   * It was promised in prose by two tools and a ritual long before anything could do it, and The
   * Mended Seam's own `needs` line said so out loud: *repairing an item, which Corrode has no
   * inverse for*.
   *
   * **An action, not downtime** (core-rules 8, changed 2026-11-09). With a number it is flat, which
   * is the ritual; without one it is a Lore check, which is anybody with a kit and a turn to
   * spend.
   */
  repair: { label: "CARDRPG.Effect.Repair", icon: "anvil" },
  /*
   * Lift: remove a condition that has no duration to spend, which is the other half of Shake Off.
   *
   *   Shake Off spends a duration. Lift removes what has no duration to spend.
   *
   * Only the `liftable` ones -- the two that live in a deck rather than on the character. The
   * openings are excluded on purpose, the derived pair answer to arithmetic, and Unconscious answers
   * to Health. When Cleansing is built, Taint is the third thing this should reach.
   */
  lift: { label: "CARDRPG.Effect.Lift", icon: "magic-palm" },
  /*
   * **Maiming: draw two for the injury and take the worse.**
   *
   * It does not inflict an injury, and that is the whole design. Permanence passes through one
   * moment in the game -- the fate draw when you fall Unconscious (core-rules 8) -- and a thing
   * that reads *permanently blind the target* would put the most consequential rule in the game
   * in as many places as there are cards. This project has paid for that shape twice: the Wound
   * threshold was a constant read in two places, and `wound || taint` was written out three
   * times before the intruder table closed it. One gate, many modifiers.
   *
   * `param` 2 is the normal dose and the disadvantage shape the game already uses everywhere:
   * draw that many, keep the worst. A Healer's Kit in reach is the same dial pointed the other
   * way, and the two cancel without a rule saying they do.
   *
   * It is rare on purpose. Nothing in a pool carries it -- a named threat does, and a trap does,
   * and the price of a drop that forces the draw without the drop is that it belongs to a
   * creature with a name.
   */
  maiming: { label: "CARDRPG.Effect.Maiming", icon: "knee-bandage" }
};

/**
 * What a half costs to play, as icons (core-rules 8).
 *
 * Deliberately NOT in `verbs` or `effects`, which is where the Blocked-icons test looks. A cost is
 * not something the half does, and a condition that switched off every card showing Burn would be
 * a rule nobody wrote. Keeping the two maps apart means such a condition has to be opted into --
 * the icons exist, and a future "Winded" can name them, but nothing blocks them by accident.
 *
 * `strain` takes a BARE number, so it reads as a parameter like Move 3 or Range 4, not as a
 * modifier (card-layout 1.3). `spent` takes none: a card is spent or it is not.
 */
CARDRPG.costIcons = {
  spent: { label: "CARDRPG.Cost.Spent", icon: "card-burn" },
  strain: { label: "CARDRPG.Cost.Burn", icon: "card-discard" }
};

/**
 * The piles that show as a line of icons in the character panel rather than as a deck on the table.
 *
 * A deck back is a big object that says "draw me". These three are not drawn from: Fate is drawn by
 * the rules, not by you, and the two discards are records. Keyed by pile id, which is what the
 * link's `data-pile` carries.
 *
 * Discard shares the Burn icon on purpose -- both mean the discard pile, and that is the point.
 */
CARDRPG.pileIcons = {
  fateDiscard: "card-random",
  actionDiscard: "card-discard",
  actionSpent: "card-burn"
};

/**
 * **The base a ready-made check or save is priced from**: its first approach two below, its second
 * one below and a third at it (launcher.mjs).
 *
 * **[RULED 2026-12-24] Difficulties are numbers.** Easy 3, Normal 5, Hard 7 and Heroic 9 are gone
 * from links, the board and the settings: a GM writes the number each approach needs.
 */
CARDRPG.difficulties = { normal: 5 };

/** Skill-card approaches. Out of scope for the combat playtest, kept for completeness. */
CARDRPG.approaches = {
  might: { label: "CARDRPG.Approach.Might", icon: "mighty-force" },
  agility: { label: "CARDRPG.Approach.Agility", icon: "run" },
  shadow: { label: "CARDRPG.Approach.Shadow", icon: "spy" },
  wits: { label: "CARDRPG.Approach.Wits", icon: "all-seeing-eye" },
  lore: { label: "CARDRPG.Approach.Lore", icon: "book-cover" },
  presence: { label: "CARDRPG.Approach.Presence", icon: "embrassed-energy" },
  any: { label: "CARDRPG.Approach.Any", icon: "misdirection" }
};

/* -------------------------------------------- */
/*  Conditions                                  */
/* -------------------------------------------- */

/**
 * Conditions carry a duration, a creator AND the round they landed in: the duration ticks at the
 * **end** of the creator's turn, or the victim's if the creator has left combat, and never on the
 * turn it was applied (core-rules 7). Foundry's token status overlays
 * can't express that, so the tray owns conditions and these are our own records.
 *
 * `blocks` lists the icon keys a condition switches off (core-rules 10, Blocked icons).
 * `derived` marks the two that are computed from carried weight rather than applied by anyone.
 *
 * `opening` marks the four that do **nothing at all** by themselves (core-rules 7). They exist to
 * be read by other cards, and -- this is the whole reason the set stays small -- an opening carries
 * no rules of its own, so adding a card that reads one costs no table entry anywhere. Every combo
 * in the game is a `when` clause on some card half (see stepField in data/cards.mjs).
 *
 * `valued` marks the two that carry an INTENSITY as well as a duration -- Burning 3 (2) is three
 * damage a turn for two turns. It is opt-in for a reason: a second number on every token is a cost
 * every condition pays, and only fire and ice have a reading between "a candle" and "a dragon".
 * Everything else on the list is binary, and Dazed 3 would mean nothing.
 *
 * `cancels` names conditions this one annihilates with: neither lands on a target already
 * carrying the other, and whichever arrives second ends the first WITHOUT itself landing. It is
 * symmetric data on purpose -- both halves of the pair carry it, so nothing has to search backwards
 * -- and it exists for one pair, Wet against Burning, which every table would rule this way
 * whatever the book said. The rules sentence lives on **Burning**, not on Wet, which keeps the
 * promise that an opening carries no rules of its own (core-rules 7).
 */
CARDRPG.conditions = {
  dazed: { label: "CARDRPG.Condition.Dazed", icon: "surprised", blocksSecondary: true },
  slowed: { label: "CARDRPG.Condition.Slowed", icon: "tortoise", halvesMove: true },
  stunned: { label: "CARDRPG.Condition.Stunned", icon: "brain-freeze", blocksReactions: true },
  /*
   * **Halted: the whole turn does not happen.**
   *
   * Dazed costs you a half and Stunned your reactions; this costs the turn. Two cards asked for it
   * in prose -- *an adjacent enemy's action does not happen*, *an adjacent enemy's whole turn does
   * not happen* -- and there was no condition between "one half" and "unconscious" to carry it.
   *
   * It takes `blocksSecondary` as well, which is not belt and braces: a turn that does not happen
   * has no halves in it, and a reader that only knew about `blocksTurn` would grey out the wrong
   * thing. Same reason Unconscious carries `blocksReactions`.
   */
  halted: {
    label: "CARDRPG.Condition.Halted",
    icon: "hourglass",
    blocksTurn: true,
    blocksSecondary: true,
    blocksReactions: true
  },
  /*
   * `grantsAdvantage` rather than a key the resolver looks for by name. advantageFor used to test
   * `includes("invisible")` directly, which is the hardcoded-by-key pattern the condition flags
   * exist to replace -- and it is what left `heckled` below with nowhere to say what it does.
   */
  /*
   * **And `advantageOn`, which says where that advantage reaches.**  [2026-11-15]
   *
   * Invisible helping a fight is the condition's whole point. Invisible helping *every* skill
   * check is what came out of reading `grantsAdvantage` on the check side as well, and it is
   * wrong in a way that is obvious once it is at a table: being unseen does nothing for recalling
   * a genealogy, forcing a door or talking a guard round -- and if it did, it would be the
   * strongest condition in the game by a distance, because it would improve six things at once.
   *
   * What it does help is the one approach that is *about* not being seen. So the flag names the
   * approaches the advantage reaches on a CHECK; an attack asks about no approach and is not
   * narrowed, which keeps the combat side exactly as it was.
   *
   * A condition with no `advantageOn` reaches everything, so this is opt-in narrowing rather
   * than a list every future condition has to remember to fill in.
   */
  invisible: {
    label: "CARDRPG.Condition.Invisible", icon: "invisible", boon: true, grantsAdvantage: true,
    advantageOn: ["shadow"]
  },
  /*
   * Heckled: you draw fate with disadvantage.
   *
   * The Bard's Signature, and the first condition that touches the fate deck rather than the body
   * or the board. Nobody else applies it -- Signature shape 5, *a condition in your hands only*.
   *
   * It is NOT an opening: an opening is a setup worth nothing on its own that a combo pays off, and
   * this one is already worth something by itself. Adding it to that list would sharpen every combo
   * clause in the game, which is not what the Bard is for.
   */
  heckled: {
    label: "CARDRPG.Condition.Heckled", icon: "thumb-down", drawsWithDisadvantage: true
  },
  // Fire annihilates with water in both its states: a wet target steams, a frozen one thaws.
  burning: {
    label: "CARDRPG.Condition.Burning",
    icon: "fire-silhouette",
    valued: true,
    damagePerTurn: true,
    cancels: ["wet", "frozen"]
  },
  /*
   * Poisoned N: Dazed, and N damage at the start of your turn.
   *
   * It is **Burning plus Dazed**, and that is deliberate -- the Dazed rides along at every value,
   * which is what makes a poison not a fire with a different icon, and it is why the scale starts at
   * **0**. Poisoned 0 is the nausea alone: no damage, still sick. Burning has no such rung.
   *
   * The Dazed is `blocksSecondary`, the flag Dazed itself uses, so it costs no code at all.
   *
   * No `cancels`: water puts out a fire and does nothing for a poison. That one absence is the other
   * half of what separates them.
   */
  poisoned: {
    label: "CARDRPG.Condition.Poisoned",
    icon: "vomiting",
    valued: true,
    damagePerTurn: true,
    blocksSecondary: true,
    /* Its lost secondary IS Dazed, so an immunity to Dazed waives that half and not the damage. */
    carries: ["dazed"]
  },
  /*
   * Frozen is cold's answer to Burning and the mirror of it in shape as well as fiction: Burning
   * spends its value on Health, Frozen spends it on Move. It REDUCES rather than halves, which is
   * what makes it worth having beside Slowed, and at value >= your Move you are stuck -- but you
   * still play both halves and keep your reactions, so core-rules 7's ban on taking a turn away
   * holds. That is also what separates it from Grappled, which blocks the Move half outright.
   */
  /**
 * **Exposed: armour counts 0 while it lasts.** (It was *armour counts N less* once; see below.)
 *
 * The alternative to a card that ignores armour, and a better one for a reason the measurements
 * made plain. A piercing **card** is a flag on one step: it fires or it does not, it is invisible
 * until the damage is totalled, and sizing it is hopeless on the NPC side -- an intent is drawn
 * once per *type*, so `ignoresArmour` on a swarm's card is five attackers at full damage in the
 * same round and `ignores: 2` is almost nothing. There is no number between them.
 *
 * A **condition** has every property the flag lacks -- and since it zeroes the defence, it is only
 * fair to say that it *does* override rather than compose, which an earlier version of this comment
 * claimed as a virtue. Three of the four reasons survive that honestly, and they were always the
 * load-bearing three.
 *
 * It is **visible** -- it shows on the token and the sheet, and the armour figure a player reads
 * goes to 0, which is the difference between a rule and a surprise. It is **setup and payoff**, so
 * the big hit costs two actions and the second one can be somebody else's; a flag on a step was
 * one action by one creature. And it can be **Shaken Off**, which means it is answerable, where a
 * flag never was.
 *
 * The fourth reason is replaced by a better one: it is **proportional**. See below.
 *
 * **Exposed takes armour to 0**, not down by a number. Not `valued`: there is no depth to write,
 * only a duration, which is the one dial that matters -- a turn of no armour at all.
 *
 * Zeroing rather than reducing is what makes it *proportional*, and proportion was always the
 * whole argument for a condition here. It costs the character in Plate 4 points and the one in
 * Leather 1, so it is worth exactly as much as what the target was relying on. A flat -2 was
 * worth most to whoever had least to lose, which is backwards.
 *
 * It is also the only shape under which Exposed ever beats doubling a Critical. Doubling adds the
 * printed damage; Exposed adds the armour. So Exposed wins when `armour > printed damage`, and
 * against a goblin spear printing 3 that means rung 4 and nowhere else -- which is precisely the
 * rung this condition was written for.
 *
 * Exposed stays outside the four openings recognized by the Thief's Signature.
 */
  exposed: {
    label: "CARDRPG.Condition.Exposed", icon: "target-prize", zeroesArmour: true
  },
  frozen: {
    label: "CARDRPG.Condition.Frozen",
    icon: "frozen-body",
    valued: true,
    reducesMove: true,
    cancels: ["burning"]
  },
  prone: { label: "CARDRPG.Condition.Prone", icon: "falling" },
  /*
   * noDuration because Unconscious is not timed -- it means 0 Health and lasts until treated
   * (core-rules 8). Without the flag, combat.mjs cleared it when the fight ended and a downed
   * character stood up for free. It is also what keeps Shake Off away from it.
   */
  unconscious: {
    label: "CARDRPG.Condition.Unconscious",
    icon: "knockout",
    blocksTurn: true,
    blocksReactions: true,
    noDuration: true
  },
  /* [RULED 2026-12-25] Held, you cannot step out of reach either: a Sidestep is a move, and the
   * one reaction a blocked icon takes by name (`takesReactions`, read in data/actors.mjs). */
  grappled: { label: "CARDRPG.Condition.Grappled", icon: "luchador", blocks: ["boot-prints"],
    takesReactions: ["sidestep"] },
  /*
   * The one condition a character can be exempt from. `setAsideBy` names the derived flag that
   * excuses them, which is how Tattoo Magic's Tactic reaches the engine instead of being a rule
   * the tray would have to know by key.
   */
  silenced: {
    label: "CARDRPG.Condition.Silenced", icon: "silenced", blocks: ["magic-swirl"],
    setAsideBy: "castsSilenced"
  },
  disarmed: { label: "CARDRPG.Condition.Disarmed", icon: "drop-weapon", blocks: ["school-bag"] },
  /*
   * Compelled takes away WHO you attack, not whether you attack, which is the only shape a
   * compulsion may have while core-rules 7 forbids taking a turn away. It needs no target field:
   * the one you must attack is the creator, and `creatorId` already holds that. Fagar's miracle,
   * which points an enemy at its own ally instead, stays prose for exactly that reason.
   *
   * Not machine-enforced -- targets are chosen by whoever is playing the figure, so this is a
   * reminder on the tray, the same way Taunt has always been.
   */
  compelled: { label: "CARDRPG.Condition.Compelled", icon: "puppet" },
  /*
   * These two are markers for something that happens in the FATE deck: applying one shuffles a
   * temporary card in, and the rules remove it when it is drawn (core-rules 6). `temporaryFate`
   * names which card, so the mechanism is data rather than two special cases in the resolver.
   *
   * The plumbing for the card itself was built long ago -- `temporary` on the face, and drawFate
   * deleting it when drawn -- and nothing ever created one, so Blessed and Cursed were markers with
   * no effect behind them until now.
   */
  /*
   * **Graven: a tattoo, and the bonus it carries.**
   *
   * The Graven line used to be a `bonus` on the spell slate, which made it standing, invisible and
   * unremovable -- nothing on the token said it and nothing could end it. As a condition it shows,
   * and the bonus rides on the condition instance rather than on this config, because each tattoo
   * grants a different one: +2 Strike with Heavy items is not +2 Strike.
   *
   * `noDuration` because a tattoo is permanent, which is the same flag Blessed uses for a thing
   * that lasts until something takes it away. Not `liftable`: it is carved in.
   */
  graven: {
    label: "CARDRPG.Condition.Graven",
    icon: "aura",
    noDuration: true,
    /* [RULED 2026-12-29] Ink on the body: its bonus is in the Body group, so it never adds to Strong. */
    bonusGroup: "body",
    /*
     * **Nothing takes it off**, and it has to say so rather than be recognised by having no flags.
     * The suite sorts every condition into one of the ways it can end -- Health, weight, the clock,
     * a Lift, a Shake -- and a condition in none of them is one whose removal nobody decided. This
     * one's removal IS decided: never. A tattoo is ink in your skin.
     */
    permanent: true
  },
  /*
   * **Imbued: a minor god's power, in you, for as long as it agreed to.**  [BUILT 2026-11-21]
   *
   * Spiritualism's two bargains used to `conjure`, and a god arriving as an ally was the wrong
   * shape twice over. The world document does not have gods walking into fights -- *all summoning
   * of demons and the like is done through rituals*, and calling one of the hundred is the same
   * kind of work -- and the gods have numbers now, Health 55 to 90 against a Dragon's 50, so a
   * body on the board was never a strength-5 spell. It was the end of the encounter.
   *
   * **So it does not come. It fills you.** Which is also what the school is: a spiritualist
   * negotiates with somebody who is actually there, and what they get out of it is power on loan.
   *
   * Built as Graven is built, for Graven's reason: the bonus rides on the condition instance
   * rather than on this config, so what a particular god lends is a property of the bargain and
   * not of the word. Unlike Graven it HAS a duration, because leaving is part of the arrangement.
   */
  imbued: {
    label: "CARDRPG.Condition.Imbued", boon: true,
    icon: "electric"
  },
  /*
   * **Rallied: somebody has a grip on this fight, and you are inside their reach.**
   * **[BUILT 2026-12-02]**
   *
   * The third condition built the way Graven and Imbued are built, and for their reason: **the
   * bonus rides on the instance rather than on this config**, because what a particular leader is
   * worth is a property of the leader and not of the word. A standard is +1 Defend to the men
   * around it; a horn is something else; neither is "Rallied" in the way Burning is 1 damage.
   *
   * **It ends by the clock, and the clock is distance.** Every other timed condition is applied
   * once and counts down. This one is applied with `duration: 1` and renewed under you at the
   * start of every turn you spend in reach -- which is `imposeGround`'s rule verbatim (*stand in
   * the water and it is renewed under you every turn, walk out and it is gone by your next one*),
   * and the reason the removal table needs no new entry for it. Walk away from the man with the
   * standard and it runs out on its own.
   *
   * No `opening`, and that is deliberate rather than unconsidered: an opening is a tell an enemy
   * card keys off, and nothing should get a bonus for attacking a man whose sergeant is nearby.
   */
  rallied: { label: "CARDRPG.Condition.Rallied", icon: "rank-2", boon: true },
  /*
   * **Unbowed: you cannot be put down while it lasts.**  **[BUILT 2026-12-06, RENAMED 2026-12-25]**
   *
   * It was *Steadfast* until the approach-card benefit of that name arrived; one word meant two
   * rules, so the condition took the new name and the benefit kept the printed one.
   *
   * The mechanism two cards have asked for under the name *a floor under a figure's Health* --
   * Vax's *Stand Where I Stand*, whose whole text is *allies adjacent to you cannot be reduced
   * below 1 Health until your next turn*, and it is the god's register entire.
   *
   * **A condition and not an aura**, because an aura would be a fourth way to hold a timed effect
   * and this game already has one that ticks, shows on the sheet, can be dispelled and carries a
   * creator. The spell targets `adjacentAllies`, so adjacency is read where the card reads it --
   * when it is cast -- and what happens afterwards is the condition's own clock.
   *
   * `floorsHealth` is the number, not a flag, for the same reason `valued` conditions carry one: a
   * floor at 1 is what the card prints and a floor at 2 is a card somebody will write.
   */
  unbowed: { label: "CARDRPG.Condition.Unbowed", icon: "griffin-shield", boon: true, floorsHealth: 1 },
  /*
   * **Anchored: nothing moves you, knocks you down or turns you.**  [BUILT 2026-12-27]
   *
   * *The Line Holds* (Vax) printed it and said the immunity was a thing nothing grants; the Immune
   * condition had been granted by items, potions and Tactics for days. This is the timed form, put
   * on by a god for a round: `immovable` is the flag `forceMove` already refuses on, and
   * `keepsOff` puts Immune on you for Prone and Compelled while it lasts, so the refusal names
   * Anchored in chat.
   */
  anchored: { label: "CARDRPG.Condition.Anchored", icon: "anvil", boon: true, immovable: true,
    keepsOff: ["prone", "compelled"] },
  /*
   * **Upkeep: a miracle of The Yellow held up by your secondary.**  [BUILT 2026-12-31]
   *
   * The Yellow's vow: the secondary half on each of your turns AFTER the one you cast it, no card
   * and no Stamina, and the miracle ends when you play that secondary instead. `blocksSecondary`
   * is that price, the rule Dazed already has; `upkeep` is what spares the casting turn, read
   * off the instance's `round` (conditions.mjs `costsSecondary`). No duration: removing it is
   * playing the secondary again, and the fight's end sweeps it with the rest.
   */
  upkeep: { label: "CARDRPG.Condition.Upkeep", icon: "misdirection", blocksSecondary: true, upkeep: true },
  /*
   * **Immune: what an item keeps off you, for as long as you have the item.**  [RULED 2026-12-25]
   *
   * The *Helm of the Watchful* printed *you cannot be Dazed* and nothing read it. An item's `immune`
   * list now puts this on you while the item is in use -- worn, held or on the belt -- naming the
   * condition it keeps off. It is **derived, never stored**: take the item off or lose it and the
   * immunity is gone with it, with nothing to clean up. While it lasts the named condition is
   * refused when something tries to put it on you, and a condition that carries it (Poisoned
   * carries Dazed) loses that half and keeps the rest.
   */
  immune: { label: "CARDRPG.Condition.Immune", icon: "lamellar", noDuration: true, fromItem: true },
  blessed: {
    label: "CARDRPG.Condition.Blessed",
    icon: "aura",
    noDuration: true,
    liftable: true,
    temporaryFate: "crit"
  },
  cursed: {
    label: "CARDRPG.Condition.Cursed",
    icon: "imprisoned",
    noDuration: true,
    liftable: true,
    temporaryFate: "miss"
  },
  signsOfCorruption: { label: "CARDRPG.Condition.SignsOfCorruption", icon: "aura", noDuration: true },
  controlling: {
    label: "CARDRPG.Condition.Controlling",
    icon: "aura",
    noDuration: true
  },
  toxicity: {
    label: "CARDRPG.Condition.Toxicity",
    icon: "vomiting",
    valued: true,
    noDuration: true,
    clearsOnLongRest: true
  },
  /* [RULED 2026-12-27] `disadvantageOn`: the approaches a condition hurts, on checks only
   * (`checksOnly`) -- laden, you are slow, noisy and clumsy (core-rules 4). Read by `conditionSway`. */
  burdened: {
    label: "CARDRPG.Condition.Burdened",
    icon: "weight-crush",
    noDuration: true,
    derived: true,
    halvesMove: true,
    disadvantageOn: ["agility", "shadow"],
    checksOnly: true
  },
  overloaded: {
    label: "CARDRPG.Condition.Overloaded",
    icon: "weight",
    noDuration: true,
    derived: true,
    halvesMove: true,
    disadvantageOn: ["agility", "shadow"],
    checksOnly: true
  },

  // --- Openings. One per Way, and each does nothing until a card reads it.
  wet: { label: "CARDRPG.Condition.Wet", icon: "droplets", opening: true, cancels: ["burning"] },
  /*
   * **Off Balance now takes a point of Block as well as being an opening.**
   *
   * It was `{ opening: true }` and nothing else -- a pure tell, which three cards apply and four
   * key off. That is a legitimate shape for an opening, and it is also a condition whose own name
   * says a defence should be worse: somebody off balance is not getting their shield across.
   *
   * It is the Block half of what Exposed is for armour: **Block counts 0** for the duration, not
   * one less. Not `valued` for the same reason Exposed is not -- there is no depth to write, and
   * the shield is either across you or it is not.
   *
   * **This one is set far more cheaply than Exposed, and that is the thing to watch.** Exposed has
   * few appliers, a Critical, a brute's intent or a trap. Off-Balance has a
   * dozen, several of them free and unsaveable -- a Flask of Oil is 10 g, a Blunt Head arrow 20 g,
   * a Loose Cobble sits on the floor. At one point off Block that was a fair trade for a
   * consumable; at *all* of it, a 10 g flask switches off a Tower Shield's Defend. **[RULED
   * 2026-12-13]** That stays: it is Defend's Block, a bet made that turn, and the shield's Block
   * reaction is untouched (core-rules 7).
   */
  offBalance: {
    label: "CARDRPG.Condition.OffBalance", icon: "foot-trip", opening: true, zeroesBlock: true
  },
  marked: { label: "CARDRPG.Condition.Marked", icon: "crosshair", opening: true },
  judged: { label: "CARDRPG.Condition.Judged", icon: "scales", opening: true }
};

/**
 * Can this condition be shaken off (core-rules 7)?
 *
 * Derived from the flags already there rather than a flag of its own, so it cannot drift: you may
 * shake off what is being DONE to you, never what is simply TRUE of you. An `opening` is a state
 * and does nothing to shrug off; a `noDuration` condition has no number to take from -- Blessed and
 * Cursed are in a deck, Burdened and Overloaded are on your back, Unconscious is your Health.
 */
CARDRPG.shakeable = key => {
  const cfg = CARDRPG.conditions[key];
  /* [RULED 2026-12-27] Nor a **boon**: what an ally gave you is not being done to you, and a
   * Shake Off spent on your own Rally was a Shake Off lost. */
  /* [BUILT 2026-12-31] Nor an **Upkeep**: a price you chose to pay, which you end yourself. */
  return !!cfg && !cfg.opening && !cfg.noDuration && !cfg.boon && !cfg.upkeep;
};

/**
 * Can this condition be **lifted** (core-rules 7)? The complement of `shakeable`: it has no duration
 * to spend, and something can still take it away.
 *
 * The validator checks these alongside derived, opening, permanent, long-rest and Health rules.
 */
CARDRPG.liftable = key => !!CARDRPG.conditions[key]?.liftable;

/** The openings, as a list, for the places that need to offer or test only those. */
CARDRPG.openings = Object.entries(CARDRPG.conditions)
  .filter(([, cfg]) => cfg.opening)
  .map(([key]) => key);

/* -------------------------------------------- */
/*  Fate                                        */
/* -------------------------------------------- */

/** The fixed 20-card fate deck. Miss and Critical both trigger a reshuffle. */
CARDRPG.fateDeck = [
  { special: "miss", count: 1, icon: "blindfold" },
  { value: -2, count: 1 },
  { value: -1, count: 4 },
  { value: 0, count: 8 },
  { value: 1, count: 4 },
  { value: 2, count: 1 },
  { special: "crit", count: 1, icon: "punch-blast" }
];

/** Better/worse order, for advantage and disadvantage. */
/**
 * The fate deck's special cards: what each is worth when advantage compares two, and whether
 * drawing it reshuffles the deck.
 *
 * This was `fateRank`, a bare map of two numbers, and the "is it special" test was written out
 * three separate times -- in decks.mjs, combat.mjs and the card's own data model. Wild is the card
 * that would have broken all three differently, because it is the first special that does **not**
 * reshuffle: Miss and Critical are swings and clear the deck, a Wild is a permanent passenger.
 *
 * `swing` is what the 2/k readout counts (hud-spec 4.2). Exactly one Miss and one Critical sit in
 * the deck between reshuffles, which is the whole basis of that number -- so a card that is special
 * without being a swing has to be marked, not inferred.
 */
CARDRPG.fateSpecials = {
  miss: { label: "CARDRPG.Fate.Miss", rank: -99, reshuffles: true, swing: true },
  crit: { label: "CARDRPG.Fate.Critical", rank: 99, reshuffles: true, swing: true },
  /*
   * Wild (ideas.md, *Wild magic and miscasts*). Promised in five documents -- Shadow Magic's whole
   * price is a Wild card per cast, until you sleep (core-rules 6) -- and absent from the deck
   * until now, so the school could not be priced at all.
   *
   * **The action resolves at its plain value**: "the spell still happens". That makes a Wild a
   * flattening card rather than a bad one -- no swing in either direction, and no Miss -- and the
   * cost is that it is permanent, it dilutes the deck, and it is the one draw that hands the table
   * a question instead of a number.
   */
  wild: { label: "CARDRPG.Fate.Wild", rank: 0, reshuffles: false, swing: false }
};

/** What a special fate card is worth against another, or the card's own value when it is plain. */
CARDRPG.fateValueOf = card =>
  (card?.system?.special
    ? CARDRPG.fateSpecials[card.system.special]?.rank ?? 0
    : card?.system?.value ?? 0);

/* -------------------------------------------- */
/*  Slates                                      */
/* -------------------------------------------- */

/**
 * Equipment slots, in two kinds.
 *
 * HOT slots change during a fight, and Ready is what pays for the change: hands, belt, and the back
 * you can reach over your shoulder. Their capacity is a decision you make under pressure.
 *
 * WORN slots change between fights and never during one, so there is nothing for Ready to price.
 * Their count is a loot budget instead -- somewhere for treasure to land. A slot says WHERE a thing
 * sits, which is why chain mail and a cloak coexist; what it DOES, and whether two of them stack,
 * is the bonus group (section 5). The two axes are deliberately independent.
 *
 * The pack is unbounded by slots and bounded by weight instead.
 */
/**
 * **Facing, in eight directions, which is a primitive this game did not have.**
 *
 * Nothing until now cared which way a figure pointed. A Parry answers a blow from anywhere, a
 * Sidestep is away rather than backward, and reach is a radius. Overwatch is the first rule that
 * needs a front, because a held shot covers the ground you are watching and not the ground behind
 * your head.
 *
 * **Read off the token's own rotation**, which is the thing a player already turns and the only
 * place a facing can live without becoming a second copy of it. `0` is north and the angle runs
 * clockwise, which is what a rotated token already means.
 *
 * Eight and not four, because a square grid has eight neighbours and a front that cannot be aimed
 * diagonally would leave half the board unwatchable.
 */
/*
 * **`step` is the facing as one grid move**, which the angle could not be used for.
 * **[BUILT 2026-12-04]**
 *
 * The angle is for arcs -- `watchArc` is sixty degrees, thirty either side of it -- and a footprint laid
 * along a facing wants whole squares instead: *north* is one square up, *north-east* is one up and
 * one across. Trigonometry would give the same eight answers with a rounding step in the middle,
 * and the rounding is what this table removes. Screen coordinates, so `y` grows downward and
 * north is -1.
 */
CARDRPG.facings = {
  n: { label: "CARDRPG.Facing.N", angle: 0, step: [0, -1] },
  ne: { label: "CARDRPG.Facing.NE", angle: 45, step: [1, -1] },
  e: { label: "CARDRPG.Facing.E", angle: 90, step: [1, 0] },
  se: { label: "CARDRPG.Facing.SE", angle: 135, step: [1, 1] },
  s: { label: "CARDRPG.Facing.S", angle: 180, step: [0, 1] },
  sw: { label: "CARDRPG.Facing.SW", angle: 225, step: [-1, 1] },
  w: { label: "CARDRPG.Facing.W", angle: 270, step: [-1, 0] },
  nw: { label: "CARDRPG.Facing.NW", angle: 315, step: [-1, -1] }
};

/**
 * **How wide the ground in front of you is: sixty degrees, thirty either side of the facing.**
 *
 * Narrow on purpose, and this is the number that makes it narrow without making it useless. On a
 * square grid it works out as **one square at one pace, three from two paces out, five from four**,
 * which means a watcher covers a lane rather than a quadrant: an archer has to choose which
 * approach they are watching, and an enemy with room to move has somewhere to go.
 *
 * A quarter turn (90) was the first draft and it is too kind -- three squares at one pace and
 * five at two covers most of the ground anyone would cross, so facing stops being a decision. A
 * single lane (45) is the other failure: on a square grid it is one square wide at every range, so
 * a bow watching eight squares of corridor catches nobody who is not already walking down it.
 */
CARDRPG.watchArc = 60;

CARDRPG.slots = {
  hands: { label: "CARDRPG.Slot.Hands", icon: "hand", capacity: 2, worn: false },
  /*
   * Over the shoulder. `stows` means the slot CARRIES rather than USES: a slung blade is on you,
   * but it is not in your hand, so it strikes with nothing and grants nothing.
   *
   * Slinging costs a Ready; drawing from it is free. That is the whole point of the slot -- it is
   * a swap you pay for before the fight and spend during it. Everything else in your pack costs a
   * Ready at the moment you want it, which is the moment you can least afford one.
   */
  back: { label: "CARDRPG.Slot.Back", icon: "scabbard", capacity: 1, worn: false, stows: true },
  // Free: a belt is within reach of the hand already holding something. Everything on it is the
  // kind of thing you grab without thinking -- that is what a belt is for, and charging a Ready
  // for it made the potion you brought a potion you never drank.
  belt: { label: "CARDRPG.Slot.Belt", icon: "belt", capacity: 2, worn: false, freeEquip: true },

  body: { label: "CARDRPG.Slot.Body", icon: "person", capacity: 1, worn: true },
  cloak: { label: "CARDRPG.Slot.Cloak", icon: "cloak", capacity: 1, worn: true },
  head: { label: "CARDRPG.Slot.Head", icon: "light-helm", capacity: 1, worn: true },
  neck: { label: "CARDRPG.Slot.Neck", icon: "gem-pendant", capacity: 1, worn: true },
  fingers: { label: "CARDRPG.Slot.Fingers", icon: "diamond-ring", capacity: 2, worn: true },
  feet: { label: "CARDRPG.Slot.Feet", icon: "fur-boot", capacity: 1, worn: true },

  pack: { label: "CARDRPG.Slot.Pack", icon: "knapsack", capacity: null, worn: false }
};


/**
 * Item tags. Heavy and Light are mechanical -- Strong reads them -- and are NOT weight.
 *
 * **`natural` was declared by fourteen items and was not in here**, so the schema refused it on
 * every one of them: every natural weapon, and the four pieces of gear a monster owns rather than
 * carries. Foundry drops an invalid choice rather than failing the document, so offline the tag read
 * back from the content tables exactly as written while in the game it was simply gone -- and the
 * suite's own check *required* it, which is a check enforcing a value the schema rejects.
 *
 * **[GAP] Nothing reads `natural`.** `npcGear` is what keeps monster kit out of the player pickers,
 * and `hands: 0` is what makes a weapon part of a body. The tag means *a monster's own, not loot*,
 * which is true of all fourteen, and it is in the vocabulary now because fourteen entries and one
 * check say it should be -- but until something asks for it, it is a field nothing reads.
 */
/*
 * **Every weapon is Light, Medium or Heavy**  **[RULED 2026-12-11]** (rules review B11). Light can be
 * the off-hand; Medium is the default and has no rule of its own; Heavy is what Strong and Shatter
 * read, and a Heavy weapon in your hands means no off-hand Strike at all.
 */
CARDRPG.weaponClasses = ["light", "medium", "heavy"];
CARDRPG.itemTags = [
  "heavy", "medium", "light", "melee", "ranged", "thrown", "arcane", "shield", "armor", "consumable",
  "natural",
  /* **[RULED 2026-12-13]** Usable only from the saddle: the Lance. */
  "mounted",
  /* **[RULED 2026-12-27]** One of several carried, so throwing it leaves the rest: a Light knife
   * is thrown without leaving the hand, and any other thrown weapon goes (resolve.mjs, `throwAway`). */
  "brace",
  /* **[RULED 2026-12-29]** Powder and ball. Muscle does not add to a bullet, so Strong and the
   * Graven bonuses never work with one: they name it as the tag they refuse. */
  "firearm",
  /* **[FIXED 2026-12-19]** The empty hand: `BARE_HANDS` carries it and Bare-Knuckle requires it.
   * It was in neither list, so the schema refused the feature and "Rebuild world content" stopped
   * on it. */
  "bare"
];
/** What a tag is called where a player reads it. The stored value keeps its old spelling, so a
 * world's items stay valid; only the word on the sheet is spelled as the Handbook spells it. */
CARDRPG.itemTagWords = Object.freeze(Object.fromEntries(CARDRPG.itemTags.map(t => [t, t === "armor" ? "armour" : t])));
CARDRPG.itemTagLabel = tag => { const word = CARDRPG.itemTagWords[tag] ?? tag; return word.charAt(0).toUpperCase() + word.slice(1); };

/*
 * Which ammunition a ranged weapon takes (core-rules 4, "an arrow is not a ball").
 *
 * Three classes and no more, because the rule they serve is a rule about SUITABILITY and nothing
 * else: a piece either fits the weapon in your hands or it does not. They are deliberately NOT
 * item tags -- `heavy` already does two unrelated jobs in that list, marking weight class and
 * gating Strong's bonus, and a fourth meaning for the same flat enum is how that happened.
 *
 * A weapon names the one class it takes; a piece of ammunition names every class it suits.
 */
/*
 * **`blade` is the fourth class, and it is how a poison is delivered.**  **[BUILT 2026-12-02]**
 *
 * equipment.md 11.6 has said this since the poisons were written: *applying a poison is a Ready --
 * the same verb a crossbow reloads with -- and the next Strike that connects delivers it. One
 * application, whether it lands or not.* And beside it, in a block quote: *ammunition is how an
 * archer buys a condition, poison is how everybody else does. The two lists rhyme on purpose.*
 *
 * They rhyme so exactly that the seven poisons were inert for want of **one word**. A piece that
 * suits a weapon, is readied onto it, is spent on the swing either way and lands a condition where
 * it connects is what this engine already calls ammunition -- so a poison is ammunition whose
 * weapon class is `blade`, and the whole of the mechanism is `ammoFor: ["blade"]` plus a trigger
 * row at `hit`.
 *
 * **What it is NOT is a requirement.** A weapon's `ammo` is read in exactly two places, both of
 * them about *offering* a piece: `reachableAmmo` and `suits`. Nothing anywhere refuses a swing for
 * want of ammunition -- *a quiver is kilograms and a bow simply works* -- so naming a class on ten
 * swords adds a dialog when you have a vial and changes nothing when you have not.
 */
CARDRPG.ammoKinds = {
  bow: { label: "CARDRPG.Ammo.Bow" },
  crossbow: { label: "CARDRPG.Ammo.Crossbow" },
  firearm: { label: "CARDRPG.Ammo.Firearm" },
  blade: { label: "CARDRPG.Ammo.Blade" }
};

/*
 * The four pieces of ammunition that are not a step.
 *
 * Nine of the thirteen are a condition, which is a `shot` step and needs nothing here. These four
 * each do something no step shape can say, so each gets one named behaviour the resolver switches
 * on -- an enum rather than four booleans, because no piece has two of them and an enum keeps the
 * switch exhaustive.
 */
CARDRPG.shotEffects = {
  // Cancels the disadvantage a target in cover gives (core-rules 11).
  ignoresCover: { label: "CARDRPG.Shot.IgnoresCover" },
  // Pulls the SHOOTER to the target, the only thing in the catalogue that moves the person firing.
  pullsShooter: { label: "CARDRPG.Shot.PullsShooter" },
  // Permits a target that Invisible would otherwise protect. Inert until conditions.md 10 is
  // settled -- while Invisible hands out advantage instead of stopping a target, there is nothing
  // for this to permit, and the validator holds the field to that.
  seesInvisible: { label: "CARDRPG.Shot.SeesInvisible" },
  // Delivers another slate's Use line at range: whatever you hit drinks it.
  carriesPotion: { label: "CARDRPG.Shot.CarriesPotion" }
};

/**
 * Bonus groups. One action or check may take at most one bonus from each (core-rules 5).
 * Only bonus contributions are grouped; whatever supplies a base value is exempt.
 */
/* **[BUILT 2026-12-27] And an icon each**, in the bottom-right corner of every card that carries a
 * group: the rim's colour alone left a grey Tool card looking like a card with no group at all. */
CARDRPG.bonusGroups = {
  body: { label: "CARDRPG.Group.Body", number: 1, icon: "muscle-up" },
  training: { label: "CARDRPG.Group.Training", number: 2, icon: "teacher" },
  tool: { label: "CARDRPG.Group.Tool", number: 3, icon: "toolbox" },
  make: { label: "CARDRPG.Group.Make", number: 4, icon: "anvil-impact" },
  power: { label: "CARDRPG.Group.Power", number: 5, icon: "rolling-energy" },
  station: { label: "CARDRPG.Group.Station", number: 6, icon: "crown" },
  wonder: { label: "CARDRPG.Group.Wonder", number: 7, icon: "star-swirl" }
};

/** [RULED 2026-12-27] An item's own Strike and Defend lines are in the Tool group (core-rules 5). */
CARDRPG.lineGroup = "tool";

/**
 * **The groups an extended group may widen**  **[RULED 2026-12-27]**: every one but Wonder, which
 * is singular by its own rule -- *only one Wonder bonus applies to any action* -- and a field that
 * offered it would let a slate say the opposite of the rule it lives under.
 */
CARDRPG.extendableGroups = Object.fromEntries(Object.entries(CARDRPG.bonusGroups).filter(([key]) => key !== "wonder"));

/**
 * **What an extended group may be for**  **[BUILT 2026-12-27]** (module/extended-group.mjs): the
 * two verbs that read an item's line, the two reactions that do, and the six approaches a check
 * is made with. **[RULED 2026-12-27]** Blank on a slate means none of them.
 */
CARDRPG.extendedUses = {
  strike: { label: "CARDRPG.Verb.Strike" },
  defend: { label: "CARDRPG.Verb.Defend" },
  parry: { label: "Parry" },
  block: { label: "Block" },
  /* Not `any`: that is how an item's line says it reaches every approach, not an approach. */
  ...Object.fromEntries(Object.entries(CARDRPG.approaches).filter(([key]) => key !== "any")
    .map(([key, a]) => [key, { label: a.label }]))
};

/** Recharge boundaries for an active ability. A numeric recharge counts the owner's turns. */
/**
 * **The moments a slate can act on.**  **[BUILT 2026-12-02]**
 *
 * **Called moments and not triggers, because `trigger` is taken and the collision is a trap.**
 * `CARDRPG.reactions` carries a `trigger` apiece and `CARDRPG.Trigger.*` is its lang namespace:
 * *you are hit*, *an enemy ends its move next to you*, *a check fails*. Those are when a
 * **reaction** may fire, and the overlap is not the problem -- the **meaning** is. A reaction's
 * `hit` is *you are hit*; a slate's is *a hit with it lands*. Two tables, one word, opposite
 * directions, which is the shape of the two collisions that have already cost this project a live
 * run (`shownName`) and a wrong field (`source`).
 *
 * So the list of rules on an item is still `triggers`, which is what it is, and the word for one
 * **moment** is its own. `moment` is this codebase's own term for it already: *a feature that
 * applied a timed condition would need something to apply it at a moment, and a moment is what a
 * feature does not have.*
 *
 * `lends`, `rider`, `shot` and `powers` were four fields saying one thing: *when X happens, do Y to
 * Z*. `shot` and `rider` were the same thing twice -- an arrow's step and a sword's step, written
 * separately -- which is what made the shape visible.
 *
 * **Every word here names a place the engine already fires**, which is the rule this vocabulary
 * obeys and the reason it is short. A trigger word for a moment nothing observes is a field nothing
 * reads, which is the defect this project keeps digging out: `move` is deliberately absent, because
 * nothing in this system reacts to a figure moving -- the one `updateToken` hook exists to *forget*
 * a cached highlight.
 *
 * | Word | Fires at |
 * |---|---|
 * | `equip` / `unequip` | the `updateItem` hook, where lending already hung |
 * | `attack` | `resolveAttack`, after it resolves, hit or miss |
 * | `hit` | `resolveAttack`, after the damage, where the crit deck's riders land |
 * | `crit` | `resolveAttack`, beside the crit deck's own riders, on the first target |
 * | `defend` | `resolveAttack`, on each target, aimed back at whoever swung |
 * | `use` | `resolveUse` |
 * | `cast` | `payToCast`, inside `consume` -- the one door every cast comes through |
 * | `check` | `settleCheck` (challenges/settle.mjs), after the draw: every check, and a save the GM calls as one |
 * | `turnStart` | `onTurnStart`, on the beat the ground and the auras renew |
 * | `fightEnd` | `afterCombat` |
 * | `shortRest` / `longRest` | the `cardrpgRest` hook, which `rest()` calls |
 * | `down` | `resolveWound` |
 *
 * **`attack` and `defend` fire after the swing resolves, not before it.** A trigger that fired
 * first would change the numbers the draw has already read -- advantage is settled before the
 * cards come out -- and a rule that mutates the action it is part of is the hardest kind to reason
 * about at a table. So both of them mean *a swing happened*, hit or miss, and `hit` is the one
 * that asks whether it landed.
 *
 * **`defend` is the only moment that fires on somebody else's gear**, which is the point of it: a
 * cloak that answers whoever strikes you is the thing `hit` cannot say. Its targets are the
 * attacker, so a step aims back the way the blow came.
 *
 * **`crit` is the one moment that does NOT reach every target**, and it takes that rule from the
 * deck it fires beside.  **[BUILT 2026-12-03]** The critical deck's own riders land on the
 * **first** target alone, argued on card balance: *a face that stripped the armour off everything
 * it hit would be a different and much larger card.* A critical is one blow that found one gap, so
 * an item's row at that moment is held to the same reading -- which is also the only way a 1300
 * gold wonder can print *on a Critical, Corrode 1* without being a relic.
 *
 * **Three words are deliberately missing.** `draw` -- drawing happens several times a turn and a
 * row firing on each of them is noise, which `turnStart` already covers once. `fateDrawn` -- the
 * hook carries what was drawn and a trigger row has no way to ask about it, so the moment would
 * fire at random from the table's point of view. And `condition` -- a row that imposed a condition
 * at that moment would impose one at that moment again, and a re-entrancy guard is machinery for a
 * want nothing has expressed yet.
 *
 * **`cast` and `check` share a word with the reaction table on purpose**, and it is the collision
 * this vocabulary's name was chosen to survive: `CARDRPG.Trigger.cast` is *somebody is casting,
 * may I interrupt*, and `CARDRPG.moments.cast` is *this thing I am carrying does something when I
 * cast*. Two tables, two questions, and neither borrows the other's keys.
 *
 * `hit` lands on **every** target, which is a deliberate difference from the critical deck's riders
 * -- those fire on the first alone, and that was argued on card balance: *a face that stripped the
 * armour off everything it hit would be a much larger card.* An item's trigger is not a card.
 */
CARDRPG.moments = {
  equip: "CARDRPG.Moment.Equip",
  unequip: "CARDRPG.Moment.Unequip",
  attack: "CARDRPG.Moment.Attack",
  hit: "CARDRPG.Moment.Hit",
  crit: "CARDRPG.Moment.Crit",
  defend: "CARDRPG.Moment.Defend",
  use: "CARDRPG.Moment.Use",
  cast: "CARDRPG.Moment.Cast",
  check: "CARDRPG.Moment.Check",
  turnStart: "CARDRPG.Moment.TurnStart",
  fightEnd: "CARDRPG.Moment.FightEnd",
  shortRest: "CARDRPG.Moment.ShortRest",
  longRest: "CARDRPG.Moment.LongRest",
  down: "CARDRPG.Moment.Down",
  /* [RULED 2026-12-26] A blow of this weapon killed a creature (resolve.mjs, after the damage). */
  kill: "CARDRPG.Moment.Kill"
};

CARDRPG.recharges = {
  combat: "CARDRPG.Recharge.Combat",
  shortRest: "CARDRPG.Recharge.ShortRest",
  longRest: "CARDRPG.Recharge.LongRest"
};

/**
 * **The rules a feature slate carries for the engine to read.**  **[RULED 2026-12-27]**
 *
 * A vow or a gift changes what a card does, and the player should see what changed it. So the
 * engine never asks which node a character owns to settle a card: it asks for the slate that
 * carries the rule, and the slate's text says the same thing on the sheet. `projectedSlatesOf` in
 * graph.mjs puts these slates on a character while the node is owned and takes them off when it
 * is not; `ruleSlate` in rule-slates.mjs is the one reader.
 */
CARDRPG.slateRules = {
  deckVow: "The action deck stays small",
  unburdenedVow: "No armour past Leather, never Burdened",
  refusesHelp: "Accepts no help from allies",
  firstMiracleTaints: "The first miracle each fight Taints",
  cloister: "Approach cards are cloistered each morning",
  solidarity: "Miracles on fellow believers stay prepared",
  miracleBurn: "Every miracle costs Burn 1 more",
  miracleHealth: "Every miracle costs at least 1 Health",
  oneCastPerFight: "Each miracle once a fight",
  /* [BUILT 2026-12-27] The First's gift: a miracle of his that drains Health gives it back. */
  drainReturns: "A miracle's drained Health comes back to you",
  /* [RULED 2027-01-01] The second pieces of three titles with no Tactic. */
  twoRoomsAgo: "A trap laid before the fight",
  coldKept: "Bound Taint does not mark you",
  slowMeasure: "Your Poisoned lasts a round longer"
};

/* -------------------------------------------- */
/*  Characters and NPCs                         */
/* -------------------------------------------- */

/**
 * The elements an elementalist may hold, and the exclusivity is the whole point: taking one closes
 * the others for good (leveling.md 3, `exclusive: "element"` with the element as the `creed`).
 *
 * No new mechanism was needed. The nested exclusive group was built for Way of Faith -- a family
 * with a creed per religion -- and generalised on purpose so an add-on's pantheon would be
 * correctly exclusive without a rules change. This is its second user, and the first that is not
 * a god.
 *
 * The rule it supplies was already overdue: *Wall of the Sphere* and *The Sphere Entire* both read
 * "a line of **your element**" (way-cards 3.4) and nothing anywhere said how an elementalist came
 * to have one.
 */

/*
 * **The world's five.**  **[RULED 2026-12-13]** Firma names Air, Water, Earth, Fire and Ether, and
 * the engine carried a different four (fire, frost, storm, water). Frost is Water's cold side now
 * and storm is Air's; Earth and Ether are new. Each element's `condition` is what your Sphere
 * ground puts on a figure that enters it or starts a turn in it (`elementStep`, resolve.mjs).
 */
CARDRPG.elements = {
  fire: { label: "CARDRPG.Element.Fire", condition: "burning" },
  water: { label: "CARDRPG.Element.Water", condition: "wet" },
  air: { label: "CARDRPG.Element.Air", condition: "stunned" },
  earth: { label: "CARDRPG.Element.Earth", condition: "slowed" },
  ether: { label: "CARDRPG.Element.Ether", condition: "dazed" }
};

CARDRPG.ways = {
  strength: "CARDRPG.Way.Strength",
  shade: "CARDRPG.Way.Shade",
  mind: "CARDRPG.Way.Mind",
  /* A whole chapter of rules/specializations.md, and it was missing from the vocabulary -- so the
   * sheet's Way dropdown could not offer it and the graph's fourth root had no label. */
  faith: "CARDRPG.Way.Faith"
};

/**
 * What a reaction fires on. There are two events in the whole game -- a hit landed, and an enemy
 * arrived -- and `allyHit` is the first of them seen from one square over.
 *
 * Two is what makes automatic reactions tractable. It was four until Use was given Brace's trigger
 * (core-rules 3): Use fired on "any time on another's turn", which is not an event, so there was
 * nothing an engine could dispatch on and nothing a prompt could open at.
 */
/*
 * **A trigger is not a mechanism, it is an event site**, and that is why five documents asked for
 * "a new trigger" over this project's life and none of them got one. `reactionsFor(actor, trigger)`
 * has been generic since it was written, so a key here costs one line; what each one needs is
 * somewhere in the code that RAISES it. `hit` is raised in the attack resolver, `arrival` by a
 * token ending its move, `allyHit` inside the redirect step -- and `cast` could not be raised at
 * all until a spell could be cast, which is a thing that started working one commit ago.
 */
CARDRPG.reactionTriggers = {
  hit: "CARDRPG.Trigger.Hit",
  allyHit: "CARDRPG.Trigger.AllyHit",
  arrival: "CARDRPG.Trigger.Arrival",
  cast: "CARDRPG.Trigger.Cast",
  /* A failed skill check, which could not be an event until something resolved a check. */
  check: "CARDRPG.Trigger.Check",
  /*
   * **Raised by a token ending its move, like `arrival`, and asking a different question.**
   * `arrival` asks *did it stop next to me*, which has no ranged answer and never could.
   * This asks *did it walk into the ground I am covering*, where the ground is the weapon's
   * range through `CARDRPG.watchArc` on the facing. Same event site, different geometry.
   */
  watch: "CARDRPG.Trigger.Watch",
  /*
   * **A failed saving throw, which has been an event site longer than it has been a word here.**
   * **[DECLARED 2026-12-06]**
   *
   * `reactionsFor(figure, "save")` has been called since a Brace was widened to cover a trap, and
   * this table never named it -- so the one roll nobody chooses to make was a trigger in the
   * resolver and not in the vocabulary. The audit that catches a reaction naming a trigger that
   * does not exist could not see it, because no reaction named it: Brace is universal and is not
   * in `CARDRPG.reactions` at all.
   *
   * It has **two** event sites, which is what a trigger is: a trap's save, where the failure is
   * damage, and a condition's save, where the failure is the condition. The second is why it had
   * to be declared -- `endure` names it, and a named trigger is the thing a formula can be
   * written against.
   */
  save: "CARDRPG.Trigger.Save"
};

/**
 * Printed reactions. Brace is universal and never blocked, so it isn't listed here -- it is what
 * every upright card in your hand can do, which is why no card is ever dead.
 *
 * `kind` is the resolution class (core-rules 3): redirection resolves before reduction, because it
 * changes WHO is being hit. `use` sits in the reduction step without reducing anything, because it
 * is the ALTERNATIVE to reducing -- one reaction per trigger is what makes that a choice.
 *
 * `bonus` is what the reaction adds to the item's own Defend line, and `melee` marks the one that
 * only answers a melee Strike. Both are fields rather than cases in the resolver, so a Way card
 * that prints a better Parry is content.
 */
CARDRPG.reactions = {
  parry: { label: "CARDRPG.Reaction.Parry", kind: "reduce", trigger: "hit", melee: true },
  /* The shield's Defend, nothing added.  **[RULED 2026-12-11]** It was Defend + 1 "for being a
   * shield", which made one shield block 2 as a stance and 3 as a reaction. */
  /* `valued` since 2026-12-27: a Block card may print its own number and block that much without a
   * shield -- the Gorget of the Turned Blade's card (resolve.mjs, `reactionsFor`). */
  block: { label: "CARDRPG.Reaction.Block", kind: "reduce", trigger: "hit", needsTag: "shield", valued: true },
  sidestep: { label: "CARDRPG.Reaction.Sidestep", kind: "other", trigger: "arrival", valued: true },
  /*
   * The only reaction that answers by dealing damage, and the only one with a weapon requirement:
   * `needsReach` 2, because a free Strike at every arrival for anyone holding a knife is a large
   * amount of power (a card with Strike on its secondary shortens a fight by a whole round), while
   * the same thing on a shaft is what the four reach weapons in the catalogue were missing. It is
   * written on *Set Spear* (way-cards 3.2) and it reaches over the man in front of you.
   */
  counter: { label: "CARDRPG.Reaction.Counter", kind: "other", trigger: "arrival", needsReach: 2 },
  use: { label: "CARDRPG.Reaction.Use", kind: "reduce", trigger: "hit" },
  /*
   * The Bard's. way-cards printed it as a reaction "when an enemy acts", which is not an event the
   * game has -- the identical defect already fixed on Quick Hands, whose trigger used to be "any
   * time on another's turn". An enemy ARRIVING is an event, and it is the moment the heckle lands:
   * the enemy walks into reach and attacks on the same turn, with its draw already spoiled.
   */
  heckle: { label: "CARDRPG.Reaction.Heckle", kind: "other", trigger: "arrival" },
  /* [RULED 2026-12-29] `when` words the trigger for one reaction where the shared one is too
   * loose: a bodyguard is adjacent, and a mend reaches as far as its spell. */
  bodyguard: { label: "CARDRPG.Reaction.Bodyguard", kind: "redirect", trigger: "allyHit",
    when: "CARDRPG.Trigger.AllyAdjacent" },

  /*
   * The two that live on a **spell** rather than on a card, which is the first time a reaction has
   * not been something you hold in your hand.
   *
   * way-cards 3.4 argued for this from the simulation and it is worth repeating: *a dispel on a
   * drawn card is nearly worthless because it is in hand 31% of turns* -- so a counterspell on an
   * action card is a card you have when you do not need it. On a **prepared** spell it is there
   * every fight, costs no half, and is paid for out of the slot budget. That is the only surface
   * worth putting a dispel on, and it is why Ward Magic's axis is Reactions.
   *
   * `spell: true` is what tells `reactionsFor` to look in the spell book instead of the hand.
   */
  unmake: {
    label: "CARDRPG.Reaction.Unmake", kind: "other", trigger: "cast", spell: true
  },
  mend: {
    label: "CARDRPG.Reaction.Mend", kind: "other", trigger: "allyHit", spell: true,
    when: "CARDRPG.Trigger.AllySpell"
  },
  /*
   * Spiritualism's, and the third reaction that lives on a prepared spell. It answers a FAILED
   * CHECK, which is the one trigger that is not about an attack at all -- a god intervening in the
   * ordinary business of trying something and not managing it.
   */
  bargain: {
    label: "CARDRPG.Reaction.Bargain", kind: "other", trigger: "check", spell: true
  },
  /*
   * **[FOUND 2026-11-09] The Grey's *The Close Work* printed `parry` and could never fire.**
   *
   * `parry` has no `spell: true`, so `reactionsFor` looked for it among `uprightCards(actor)` --
   * the action hand -- and a prepared spell is never in the hand. The card has read *you move his
   * arm, the man behind him takes it* since it was written, and the engine had no way to express
   * that: the three spell reactions answered a cast, an ally being hit, and a failed check, and
   * none of them answered **you** being hit.
   *
   * So this is the fourth, and it is the trigger that was missing rather than a new idea: `hit`,
   * which every card reaction already uses, on a spell. `redirect` is the kind bodyguard already
   * carries, and it means the same thing here as there -- somebody else takes this -- except that
   * the somebody is one of the attacker's own.
   */
  deflect: {
    label: "CARDRPG.Reaction.Deflect", kind: "redirect", trigger: "hit", spell: true
  },
  /*
   * **The ward against a condition, and the fifth reaction that lives on a prepared spell.**
   * **[BUILT 2026-12-06]**
   *
   * `save` has existed since a Brace was widened to cover a trap, and **nothing prepared could
   * answer one**: the five `mend` spells want an ally being hit, the two `unmake` wards want a
   * Cast, the `bargain` wants a failed check and the `deflect` wants a Strike. So the one roll
   * nobody chooses to make -- the save against something landing on you -- had a card reaction
   * and no formula, which is backwards for the one school whose axis is Reactions.
   *
   * It is also the only honest home for the three cards that promise **immunity to a named
   * condition**: an immunity is a thing you prepared this morning, not a card you happened to be
   * holding. A Brace is the generic answer and halves it; this is the specific one and stops it.
   */
  endure: {
    label: "CARDRPG.Reaction.Endure", kind: "other", trigger: "save", spell: true
  },
  /*
   * **The held shot, and the first reaction in the game that answers at range.**
   *
   * Every other arrival reaction is about somebody reaching you: `sidestep` steps away from a
   * figure now adjacent, `counter` is a braced spear, `heckle` is a word at closing distance. All
   * three ask one question -- *did it stop next to me* -- and that question has no ranged answer,
   * so an archer holding a drawn bow had no rule to hold it with.
   *
   * `watch` asks a different one: *did it walk into the ground I am covering*. The ground is the
   * weapon's own range through `CARDRPG.watchArc` on the facing, so the weapon and the direction
   * decide rather than adjacency.
   *
   * **`needsRange` rather than a tag.** A thrown dagger is tagged `melee`/`thrown` and a longbow
   * `ranged`, and both can be loosed at something four squares off -- what they share is a `range`
   * on the strike line, which is the thing this rule actually needs. Gating on tags would have
   * taken two requirements to say one thing, and would have left the dagger out.
   */
  overwatch: {
    label: "CARDRPG.Reaction.Overwatch", kind: "other", trigger: "watch", needsRange: 2
  }
};


/** NPC tactic keywords. `revealed` is tracked per actor, not here. */
CARDRPG.tactics = {
  packTactics: "CARDRPG.Tactic.PackTactics",
  skirmisher: "CARDRPG.Tactic.Skirmisher",
  ambusher: "CARDRPG.Tactic.Ambusher",
  sniper: "CARDRPG.Tactic.Sniper",
  shieldWall: "CARDRPG.Tactic.ShieldWall",
  bodyguard: "CARDRPG.Tactic.Bodyguard",
  brute: "CARDRPG.Tactic.Brute",
  grappler: "CARDRPG.Tactic.Grappler",
  commander: "CARDRPG.Tactic.Commander",
  cowardly: "CARDRPG.Tactic.Cowardly",
  tainting: "CARDRPG.Tactic.Tainting"
};

/**
 * What a creature can do, which is what earns a card its place in that creature's deck
 * (core-rules 9).
 *
 * **Every one of these is read by an intent card.** That is the rule the list obeys and the reason
 * it is shorter than the roster's vocabulary: a creature's description may call it armoured, clever,
 * big or slow, and those are stats, AI quality or flavour -- they belong in `armorBase`, in a
 * tactic keyword, or nowhere. A capability no card asks for would be a field nothing reads, which
 * is the defect this project keeps digging out of its own history.
 *
 * `move` is deliberately absent: it is derived from having legs, wings, fins or a tunnel
 * (monsters.mjs `capsOf`), and the Queen -- rooted, unique -- is the creature that proves deriving
 * it was worth the trouble.
 */
/**
 * **When a step may be played**, which the cards used to say in prose and the engine could not read.
 *
 * Six values, every one of them a phrase already written on a card rather than a category invented
 * for the table: a Signature that reads *ritual: overnight a ruin becomes a house* is a ritual, and
 * one that reads *permanent: +3 armour* is not a step at all.
 */
/**
 * **How a spell's price is worked out**, for the three that are not a flat number.
 *
 * This is what the prose was actually carrying. *Costs 1 Health per ally*, *half your current
 * Health, rounded up*, *Burn your entire hand* -- the amounts were always expressible on
 * `SpellSlateData.cost`; it is **per ally** that had nowhere to go.
 *
 * `perAlly` multiplies by whoever benefits, which is how a Blood Mage pays for helping a crowd;
 * `wholeHand` is Valtor's Own asking all of it. A blank scale is a flat amount. (`halfCurrent`,
 * The Last Drop asking half of what is left, went when that card took a flat price, 2026-12-13.)
 */
CARDRPG.costScales = {
  perAlly: "CARDRPG.CostScale.PerAlly",
  wholeHand: "CARDRPG.CostScale.WholeHand"
};

/**
 * **The shape a piece of ground takes.** Five, and every one is a shape a card asks for: a line
 * across the field, an area of your element, the squares next to you, the whole map, one square.
 */
CARDRPG.groundShapes = {
  line: "CARDRPG.Ground.Line",
  area: "CARDRPG.Ground.Area",
  adjacent: "CARDRPG.Ground.Adjacent",
  wholeMap: "CARDRPG.Ground.WholeMap",
  square: "CARDRPG.Ground.Square",
  /*
   * **The one square you are standing on.**  **[BUILT 2026-12-04]**
   *
   * `square` is *a* square and has to ask a person which one -- *Set* says *an adjacent square*,
   * which is a judgement about the map. This is the square under your own feet, which needs
   * nobody, and it is what a thing you PUT DOWN covers: a bear trap is one square, and a trap
   * whose trigger was three squares wide because that was the only shape that placed itself was
   * geometry apologising for the engine.
   */
  underfoot: "CARDRPG.Ground.Underfoot"
};

/**
 * **What the ground then does**, as a ticked list rather than a field each.
 *
 * Every value is a property a card already names, and several cards name two or three at once --
 * *difficult ground, cover, and 2 damage at the start of your turn* is one zone with three
 * properties, which is exactly what a list is for and a column of booleans is not.
 *
 * `shadowed` is the Way of Shade's whole terrain: three other cards READ a shadowed square without
 * making one, which is why making one has to be sayable.
 */
/**
 * **What a square costs to cross, for the two properties that are about crossing it.**
 * [BUILT 2026-11-16] Ground phase 3.
 *
 * These are multipliers handed to Foundry's own `modifyMovementCost` region behaviour, so what
 * they move is **the ruler**: drag a token across difficult ground and the measurement charges
 * double. They do not enforce anything in this game's terms and are not meant to -- core-rules 11
 * is explicit that *movement is a sentence the table applies*, and nothing here spends a Move for
 * anybody. What changes is that the number a player needs is now on the screen while they drag
 * instead of in somebody's head.
 *
 * `impassable` is a cost rather than a wall because Foundry ships no behaviour that forbids
 * movement, and a number this size is refused by any Move a card has ever printed. A wall that is
 * really a very steep hill is the honest version of what the engine can do here.
 */
CARDRPG.groundCost = {
  difficult: 2,
  /*
   * **Five is Foundry's ceiling, not a choice.** The field is capped at 5 with a step of 0.25, so
   * *impassable* cannot be said as a cost at all -- what the ruler can be made to say is **as dear
   * as it is allowed to get**. The wall itself stays the table's, which is the same division every
   * other part of this makes: the engine knows what the square is, a person decides what that
   * means for somebody walking.
   */
  impassable: 5
};

/**
 * **The two colours the reachable-square highlight paints in.**  [BUILT 2026-11-21]
 *
 * Two and not one, because *you can reach that* and *you can reach that and it will cost you the
 * whole card* are different answers, and the second is the one a player choosing between Advance
 * and Sprint actually needs. Dear squares are the ones where ground took something on the way.
 *
 * Here rather than in `board.mjs` for the reason every other number in this file is here: a colour
 * argued about on a projector at a table is argued about once.
 */
CARDRPG.reachColour = {
  /* The warm straw the cards are painted on, so the highlight reads as this game's and not as
   * Foundry's default template blue. */
  plain: 0xd9b26a,
  /* Dearer ground, pulled towards the bog green the difficult chip already uses. */
  dear: 0x6f7a4a
};

CARDRPG.groundEffects = {
  cover: "CARDRPG.Ground.Cover",
  difficult: "CARDRPG.Ground.Difficult",
  shadowed: "CARDRPG.Ground.Shadowed",
  /*
   * **[2026-11-16] Added because two Tactics had been naming it since before this vocabulary
   * existed.** Brendan's *Roots* made a square you have held *high ground for you* (until
   * 2026-12-31, when it became a square nothing moves you off), and
   * Spiritualism's *Something Is Always Listening* once told you whether a square was *shadowed,
   * high ground or difficult ground* -- a list of three, of which this set held two. (Ruled
   * 2026-12-27: the GM marks all three for everyone to see, so that Tactic finds the Invisible now.)
   *
   * **[RULED 2026-12-30] And what it does to an attack**, core-rules 11: a ranged attack from it at
   * a target off it ignores cover from figures (`advantageFor`, resolve.mjs). Cover from obstacles
   * stands. A GM can mark the hill and everybody standing on it can see they are on it.
   */
  high: "CARDRPG.Ground.High",
  impassable: "CARDRPG.Ground.Impassable",
  trap: "CARDRPG.Ground.Trap"
};

/**
 * **Who a step is for.**
 *
 * The oldest assumption in the game, and the one nothing ever wrote down: a step targets an ENEMY,
 * because the first step anybody wrote was a Strike. Twenty-nine steps affect allies and had no way
 * to say so -- *an ally's next check cannot fail*, *adjacent allies gain your armour as Block* --
 * so the engine could not tell a blessing from an attack.
 *
 * Blank still means one enemy, which is what every card in the game has always meant by saying
 * nothing. The value exists anyway, for the card that wants to be explicit about it.
 */
CARDRPG.targets = {
  self: "CARDRPG.Target.Self",
  oneEnemy: "CARDRPG.Target.OneEnemy",
  enemiesInRange: "CARDRPG.Target.EnemiesInRange",
  oneAlly: "CARDRPG.Target.OneAlly",
  alliesInRange: "CARDRPG.Target.AlliesInRange",
  adjacentAllies: "CARDRPG.Target.AdjacentAllies",
  everyAlly: "CARDRPG.Target.EveryAlly",
  selfAndAllies: "CARDRPG.Target.SelfAndAllies",
  /* [2026-12-30] One figure on your side, and it may be you: *Hold to the Bargain* answers a
   * failed check of the caster's as readily as an ally's, and printed *(one ally)*. */
  selfOrAlly: "CARDRPG.Target.SelfOrAlly",
  everyone: "CARDRPG.Target.Everyone"
};

/**
 * **How often a step may be played**, for the three that say so.
 *
 * Two values, not three: no card in the game says "once per fight" on its own -- the one that comes
 * closest says *once per pact per fight*, which is a different and narrower thing. A plain
 * per-fight limit arrives with the first card that wants one, because a value nobody writes is an
 * entry in a dropdown and nothing else.
 */
/*
 * **`CARDRPG.limits` was retired on 2026-11-24**, with the `oncePer` step field it was the choices
 * for. Nothing ever read either: a spell's limit is the long rest that re-enables it, and a
 * ritual's is the GM's, because no ritual is resolved by the engine at all. See data/cards.mjs.
 */

/**
 * **Whose fate deck a Read looks at** (core-rules 6).  **[WIRED 2026-11-22]**
 *
 * Four steps carried this in prose and two of them carried it as a rider on something else, which
 * is why the field is here rather than inside the foresee effect: a Read can be the action or it
 * can be the smaller half of one.
 *
 * `resolveRead` is the reader and these three are its rules. **`other` is the rule that matters**:
 * a Divinator may never read their own deck (specializations.md), and every card that writes this
 * value is a Divination formula -- so the restriction is in the value rather than in a line of
 * engine code that has to remember whose school it is looking at.
 */
/*
 * **`own` was dropped on 2026-11-07, and what it cost is worth recording.** It had exactly one user
 * -- Divination's *Where It Will Land* -- and that was the formula contradicting its own node's
 * stated price: *no divination of yours may look at or reorder your own fate deck, ever*. Fixing
 * the formula left the value with nobody. The Gambler's Coin still reads its holder's own deck, but
 * it is an Item and this enum is a Card field, so its Read stays prose. A value that is only an
 * entry in a dropdown is the defect this project keeps digging out of its own history.
 */
CARDRPG.readDecks = {
  other: "CARDRPG.Read.Other",
  target: "CARDRPG.Read.Target",
  all: "CARDRPG.Read.All"
};

/**
 * **A state of your own that a step waits on**, which eleven steps described in prose.
 *
 * Every value is a phrase off a card rather than a category invented for the table, and the list
 * is specific because the cards are: *while your hand is empty* and *while your hand is exactly
 * one card* are two different builds, and a Way is built on each.
 *
 * All six the engine can see for itself -- hand size, draw pile, whether both hands are empty,
 * deck size, whether an ally is near -- which is the point: a condition the software can read is a
 * condition it can SHOW, and a card whose whole design is an empty hand should say so on its face.
 * `stateHolds` is the reader and `refusesState` is the gate (resolve.mjs).
 *
 * **It was nine, and the other three were not states.**  [FIXED 2026-11-22] `spendSecondary`,
 * `spendSecondaryEachRound` and `upkeep` were one rule written three ways -- *a secondary spent
 * every round to keep a thing standing* -- which is not something the engine can look up but a
 * price it would have to collect every round and drop the effect when you stop. The four cards
 * that wrote them carry the rule in prose and name that gap. A value nothing can read is a choice
 * in a dropdown and nothing else, which is the lesson `timing` taught from the other side; here it
 * was worse, because the audit counted the field as the gap being closed.
 */
/**
 * **When a step comes round again after it resolves.**  **[RULED 2026-12-29]** *Alone on the Road*
 * heals again at the start of each of the caster's turns until the fight ends; `repeats.mjs` books
 * it at the cast and collects it at each turn start, and the fight's end clears it.
 */
CARDRPG.tacticRules = {
  /*
   * **The Tactics the engine plays by name.**  **[BUILT 2026-12-30]**
   *
   * A title's `tacticGrants.rules` lists these keys, read off every title held, as every node's
   * grants are (`grantsOf`, graph.mjs; ruled 2026-12-31). The value is the Tactic the rule belongs to, which is also what chat says when
   * the rule does something. One list rather than a flag apiece, because each rule is read in
   * exactly one place (tactic-rules.mjs) and a flag apiece would be a copy of the same four
   * lines for every rule.
   */
  furthestForward: "Furthest Forward",
  oneAtATime: "One at a Time",
  fromBehind: "From Behind",
  commentary: "The Running Commentary",
  longOdds: "The Long Odds",
  theLine: "The Line",
  ranging: "Ranging",
  charge: "The Charge",
  forwardOnly: "Forward Only",
  bloodNearest: "Your Own Blood Is Nearest",
  sphereHolds: "The Sphere Holds",
  neverQuiteThere: "Never Quite There",
  stillPoint: "The Still Point",
  homeInDark: "At Home in the Dark",
  bindingTerms: "The Terms Are Binding",
  nothingIsScrap: "Nothing Is Scrap",
  noShelter: "No Shelter for the Guilty",
  airGoes: "Where the Air Goes",
  drum: "The Drum Does Not Stop",
  firstAttacker: "Nobody Remembers Your Face",
  aloneUnafraid: "Alone and Unafraid",
  roots: "Roots",
  closeTouch: "Close Enough to Touch",
  cupPasses: "The Cup Passes",
  nobodyKnows: "Nobody Knows Where You Are",
  lineOfVax: "The Line of Vax",
  nobodyLies: "Nobody Lies Twice",
  nobodyFalls: "Nobody Falls Beside You",
  pastCaring: "Past Caring",
  emptyCell: "The Empty Cell",
  secondThought: "No Second Thought",
  theDoor: "The Door",
  theAlley: "The Alley",
  /* [RULED 2026-12-30] Read by the reach walk (board.mjs `reachFrom`). */
  throughWindow: "Through the Window",
  /* [BUILT 2026-12-31] The six that are a choice, asked of their holder (tactic-asks.mjs). */
  neverCornered: "Never Cornered",
  neverLeave: "Never Leave Them",
  theCall: "The Call",
  houseHelps: "The House Helps",
  alreadySeen: "Already Seen",
  tide: "The Tide Comes In"
};

CARDRPG.repeats = {
  turnStart: "CARDRPG.Repeat.TurnStart"
};

CARDRPG.whileStates = {
  handEmpty: "CARDRPG.While.HandEmpty",
  handsEmpty: "CARDRPG.While.HandsEmpty",
  oneCard: "CARDRPG.While.OneCard",
  handAndDeckEmpty: "CARDRPG.While.HandAndDeckEmpty",
  thinDeck: "CARDRPG.While.ThinDeck",
  noAllyNear: "CARDRPG.While.NoAllyNear"
};

/**
 * **When a spell may be cast, and what each value means to the engine.**
 *
 * **[WIRED 2026-11-21]** These were four label keys. Content wrote them on twenty-three spells, the
 * schema took its choices from them, the suite checked that every one of them was USED by
 * something -- *a timing nobody writes is a choice in a dropdown and nothing else* -- and nothing
 * anywhere read one. Which is the same defect one line up from the other side: a value every card
 * writes and nothing acts on is also a choice in a dropdown. Four spells declared `needs: []`, *the
 * engine does everything for me*, while the only statement of when they could be cast was inert.
 *
 * `ritual` was the exception and only half of one: `outsideBudget` reads it so a ritual costs no
 * slots, which is a fact about the BUDGET and not about the moment. Nothing stopped one being cast
 * in the middle of a fight.
 *
 * **Four flags.** Two are about the clock and are all the engine can honestly know of it:
 * whether a fight is running, and whose turn it is. Two more are about a ritual, and they are
 * here rather than on the slate because **a ritual is a timing** -- *the work of a night* -- and
 * everything else about one follows from that. Everything a timing implies beyond these -- that
 * *Ask the Dead* needs a corpse, that *The Long Masquerade* lasts a day -- is the table's, and is
 * prose on the card.
 *
 * - **`notInFight`** -- refused while a fight is on. The three that mean *not now*: a ritual is
 *   overnight work, *out of combat* says so, and *before the fight* has to be cast before this one
 *   started, which is the same condition read the other way round.
 * - **`notOnYourTurn`** -- refused on your own turn. A Reaction answers somebody else, and the HUD
 *   does not otherwise care whose turn it is, so this is the one place that can be said.
 * - **`notOnCard`** -- can never be reached from a **card half**.  **[RULED 2026-11-27]** A half
 *   is a sixth of a six-second round even when no fight is running, and a night is not a thing a
 *   turn can contain. `notInFight` was the whole of the old rule and it left the out-of-fight
 *   door open: with casting moved onto a ✦ Cast half, a ritual was one click from being a
 *   move in a turn. This is the flag that shuts it, and it shuts it in both states rather than
 *   in the one the engine happens to be measuring.
 * - **`neverPrepared`** -- never held ready, and so never costs a slot.  **[RULED 2026-11-27]**
 *   `outsideBudget` reads this, which is why the word *ritual* no longer appears in that getter:
 *   the slot exemption and the overnight work were two statements of one fact kept in two files,
 *   and the content had been carrying a gap about the second since Household Magic was built.
 *
 * It is a refusal and not a warning, unlike the two board measurements (core-rules 12). The
 * difference is that a distance has a ledge and a rope behind it and the engine cannot see them,
 * where *is a fight running* is a thing the engine knows exactly and the card is unambiguous about.
 */
CARDRPG.timings = {
  reaction: { label: "CARDRPG.Timing.Reaction", notOnYourTurn: true },
  ritual: {
    label: "CARDRPG.Timing.Ritual",
    notInFight: true, notOnCard: true, neverPrepared: true
  },
  outOfCombat: { label: "CARDRPG.Timing.OutOfCombat", notInFight: true },
  beforeFight: { label: "CARDRPG.Timing.BeforeFight", notInFight: true }
};
/**
 * **A spell's timing, read in one place.**  **[BUILT 2026-12-27]** What the effect prints, or
 * `reaction` for a spell with a reaction key and nothing printed: a spell that answers a trigger
 * is a reaction whether or not its author also wrote the word. *Shake It Off* and *Unmake* carried
 * the key without the word, and on your own turn the book cast them like any spell. Takes a slate
 * or its system. Nothing else reads `effect.timing` (the validator holds that).
 */
CARDRPG.timingOf = slate => {
  const system = slate?.system ?? slate;
  return system?.effect?.timing || (system?.reaction ? "reaction" : "");
};
/*
 * There was a `permanent` here, and it was a slot budget wearing a timing's clothes: it said *this
 * formula can never be prepared* rather than when anything happens. The content it described is
 * nine features now, and a feature is permanent by having no gate to pass, so the word had nothing
 * left to mean on a step.
 */

/**
 * **Permanent harm, and the ritual that lifts each kind.**
 *
 * An injury is the fourth slate kind. core-rules 1 has listed it as one since the slate table was
 * written -- *"item slates, feature slates, secret slates, permanent injuries"* -- and items.mjs
 * names the same four in its own first paragraph. Three of them had a data model.
 *
 * **A category exists for exactly one reason: so a ritual can name one.** That is the whole of its
 * job, and it is why the ritual is a field here rather than prose somewhere else -- a category
 * whose `ritual` nothing reads would be a value that is only an entry in a dropdown, which is the
 * defect this project keeps finding. `liftRitual` reads it, and the one-per-category cap on the
 * sheet reads the keys.
 *
 * **`cap` is how many of this kind you may carry, and only one category is uncapped.**
 *
 * Every other cap is 1, which is what keeps a character from stacking into a death spiral. A
 * **Maiming** is uncapped because the cap read absurdly there and nowhere else: one ritual regrows
 * an eye and a leg alike, so they are one category, and a cap that follows the ritual was telling
 * a one-eyed character their legs were safe for ever.
 *
 * It is not free. Measured against the published encounters, a *Bad Leg* alone is **-8.1** win
 * rate and **-21.1** against archers; *Rotted* is -5.4 and *Lost Hand* -1.6. Three maimings is
 * more than two of the most expensive card in the game, stacked. What keeps that from being a
 * spiral is the thing ideas.md specified for it and nothing had built: **Adapted**, which switches
 * one injury's penalty off and leaves the injury on the sheet. Uncapping without it would have
 * taken out a brake and not fitted the one designed to replace it.
 *
 * A `null` cap is uncapped; it is not the absence of an answer, which is why every category
 * states one.
 *
 * The named recipe supplies its own stages, opposition and failure allowance.
 *
 * **Obligation lifts for nobody, and `ritual: null` is how it says so.** Bound Taint already has
 * this exact asymmetry -- *neither a cure nor Cleansing lifts it; the obligation names the one
 * thing that does* -- and keeping it is what stops a ritual list becoming a laundry service. The
 * four that lift are a service. The fifth is a story, and it is the GM's.
 */
CARDRPG.injuryCategories = {
  /* Flesh and bone that did not grow back: an eye, fingers, a hand, a leg that sets wrong. */
  maiming: {
    label: "CARDRPG.Injury.Maiming", icon: "severed-hand",
    ritual: "Regrowth",
    /* The one uncapped kind. A Regrowth lifts ONE, so three maimings is three rituals. */
    cap: null
  },
  /* Nerve, memory and conviction. The body is whole and something behind it is not. */
  /*
   * **[RULED 2026-11-12] Two, not one.** The cap exists to stop a death spiral and it was set at
   * one, blind, before anything had measured a stack -- and at one it says a character whose
   * nerve went can never also come to fear the dark, which is the same absurdity the Maiming
   * uncap was granted for. Two is the smallest number that is not a denial.
   *
   * The release valve moved the same day and in the harder direction: *Adapted* was repeatable and
   * a **prune** is scarce, four nodes in the whole graph. So this is deliberately two rather than
   * `null` -- see the note on `obligation` for the one that stays at one.
   */
  breaking: {
    label: "CARDRPG.Injury.Breaking", icon: "broken-bone",
    ritual: "Quieting", cap: 2
  },
  /*
   * Somebody did this on purpose, which is the only category that names a person -- so the ritual
   * has to name them too, and `needsName` is the dial that says a recipe alone is not enough.
   * That is also the one gate in the four that a party cannot buy its way through.
   */
  curse: {
    label: "CARDRPG.Injury.Curse", icon: "voodoo-doll",
    ritual: "Unbinding", needsName: true,
    cap: 2
  },
  /* Taint nobody ever cured, gone past the point a cure reaches. Cleansing's own numbers. */
  corruption: {
    label: "CARDRPG.Injury.Corruption", icon: "virus",
    ritual: "Cleansing", cap: 2
  },
  /*
   * A pact, a debt, a curse you picked up knowingly. No ritual, on purpose.
   *
   * **And the one category that stays at one**, while the other three went to two on 2026-11-12.
   * The reason is the missing ritual rather than the severity: every other injury has a way out,
   * so a second one is a harder fight and a longer road. A second obligation is a second slate
   * **nothing in the game can remove** -- not a ritual, not a rest, not a prune -- which is not a
   * harder fight, it is a sheet that only accumulates. The asymmetry that makes one obligation
   * interesting is what makes two of them a trap.
   */
  obligation: {
    label: "CARDRPG.Injury.Obligation", icon: "manacles",
    ritual: null, cap: 1
  }
};

/**
 * **How much a permanent injury costs you, as the one number the engine can price.**
 *
 * Every injury in content.mjs says what it does in fields that already existed -- a negative
 * `bonus`, a negative `grants`, a blocked reaction, a step. This is the exception that is not a
 * field: *lasting* injuries heal after days of rest and permanent ones do not, and the difference
 * between them is a number of days rather than a different mechanism.
 *
 * Zero means permanent. It is zero and not null because the sheet subtracts it from a rest count,
 * and a null would have to be special-cased in the one place that reads it.
 */
CARDRPG.injuryHealsIn = { lasting: 14, permanent: 0 };

/**
 * **The lesser rituals: the ones that are not about a permanent injury.**
 *
 * A second table rather than more rows in `injuryCategories`, because a category of injury and a
 * thing a ritual can mend are not the same kind of key -- the four above exist so a **ritual can
 * name a category**, and these name no category at all. Putting them in one table would have made
 * `cap`, `needsName` and the one-per-category rule meaningless on three of its seven rows.
 *
 * **Each one has to earn itself against something that already exists**, which is the test a
 * Burden card failed and a Hex passed by turning out to be a Miss:
 *
 * - `wounds` against **treatment** (Lore 4 and a Healer's Kit) and a **long rest**, both of which
 *   take **one** Wound. This takes *all* of them, which is a different thing to want: a party
 *   limping out of three fights has a deck nobody can play, and one Wound a night is not an
 *   answer to it.
 * - `lasting` against the fourteen days a lasting injury takes anyway. It spends them at once,
 *   and nothing else in the game accelerates that -- the four category rituals lift the
 *   **permanent** kind and have nothing to say about the other.
 * - `held` against **Shake Off**, which spends a condition's duration. These are the conditions
 *   with **no duration to spend** -- Blessed, Cursed, the `liftable` ones -- which is the other
 *   half of that rule and exactly what the `lift` effect was written for.
 *
 * There is deliberately **no Taint recipe**: a Cleansing already removes Taint (core-rules 8), and
 * a second one would be the fourth name for a rule this game states twice already.
 *
 * Each lesser remedy takes one stage.
 */
CARDRPG.lesserRituals = {
  wounds: {
    label: "CARDRPG.Ritual.Mending", ritual: "Mending",
    text: "Removes every Wound from one character's deck."
  },
  lasting: {
    label: "CARDRPG.Ritual.QuietNight", ritual: "Quiet Night",
    text: "A lasting injury's remaining days of rest are spent at once."
  },
  held: {
    label: "CARDRPG.Ritual.Unknotting", ritual: "Unknotting",
    text: "Lifts one condition that has no duration to spend \u2014 what Shake Off cannot reach."
  }
};

CARDRPG.capabilities = {
  /* how it gets about */
  legs: "CARDRPG.Capability.Legs",
  flight: "CARDRPG.Capability.Flight",
  swim: "CARDRPG.Capability.Swim",
  burrow: "CARDRPG.Capability.Burrow",
  /* how it reaches you */
  ranged: "CARDRPG.Capability.Ranged",
  reach: "CARDRPG.Capability.Reach",
  spray: "CARDRPG.Capability.Spray",
  /* how it closes */
  fast: "CARDRPG.Capability.Fast",
  brute: "CARDRPG.Capability.Brute",
  siege: "CARDRPG.Capability.Siege",
  /* what it does with numbers */
  pack: "CARDRPG.Capability.Pack",
  grapple: "CARDRPG.Capability.Grapple",
  /* what it leaves behind */
  venom: "CARDRPG.Capability.Venom",
  drain: "CARDRPG.Capability.Drain",
  /* arriving and leaving */
  stealth: "CARDRPG.Capability.Stealth",
  dormant: "CARDRPG.Capability.Dormant",
  /* what it does to somebody else */
  commander: "CARDRPG.Capability.Commander",
  summon: "CARDRPG.Capability.Summon",
  caster: "CARDRPG.Capability.Caster",
  transport: "CARDRPG.Capability.Transport",
  /* **[RULED 2026-12-13] Somebody can ride it** (mounts.mjs). It carries a rider on the rider's
   * turn and never takes one of its own. */
  mount: "CARDRPG.Capability.Mount",
  shelter: "CARDRPG.Capability.Shelter",
  /*
   * **`zealot`: it fights for a church, and a church accuses.**  **[BUILT 2026-12-11]**
   *
   * Judged was the one opening no creature could set or read, and the creatures it belongs to
   * were already in the bestiary: the Church of the Eternal God's Holy Shield, its spearhead, and
   * the Flagellants, its most committed. Neither a temperament nor a weapon says *this one names
   * the guilty*, and core-rules 3 closes the creature-only budget at three -- *the honest fix for
   * a missing capability is a capability* -- so it is one.
   */
  zealot: "CARDRPG.Capability.Zealot",
  /*
   * `terrify` is the only capability that reaches a player's HAND, and it exists because holding
   * reactions had no counter. core-rules 3 calls turning your whole hand sideways "a character
   * playing for their turns rather than their skin" and means it -- but against an enemy that can
   * only deal damage, holding is free. It is a capability rather than a temperament because a
   * shrieking thing and a calculating thing can both make you flinch.
   */
  terrify: "CARDRPG.Capability.Terrify",
  /*
   * **`enrage`: it can make you swing at your friends.**  **[RULED 2026-12-13]** The other
   * capability that reaches a player's deck. *Goad* deals Rage 1 on contact (core-rules 8). Three
   * creatures carry it: the Berserker, whose drums are the point, the Tempter, and the Flagellants'
   * Ecstatic. Priced in a party since 2026-12-13 at about 2.5 to 4.5 points a card
   * (sim/analysis-2026-12-13f.md), so the list can grow on that number.
   */
  enrage: "CARDRPG.Capability.Enrage",
  /*
   * --- temperament: what it does when nothing obvious presents itself ---
   *
   * **Every creature in the game has exactly one of these three, and the suite holds them
   * exclusive.** They are here because eight cards in the pool were drawn by all forty-seven
   * creatures -- the same eight were between 67% and 100% of every deck in the game, median 80%,
   * and the Processor's deck was the generic eight and nothing else. A roster whose decks agree
   * four times in five does not feel like a roster, however many special cards sit on top.
   *
   * Three of those eight were never universal in the fiction, only in the data: *Hold the Line*
   * spends your turn giving an ally Block, *Set and Wait* holds a reaction for whoever comes, and
   * *Take Stock* does nothing this round in order to shake a condition off. A Flat Bug drew all
   * three, and so did a Goblin Chief, and nothing in the deck could tell you which was which.
   *
   * So temperament is the gate, and it had to be a capability rather than a field of its own,
   * because `needs` reads capabilities and nothing else (`intentNeeds` below). Three flags where
   * one enumeration would do is the price of that, and the exclusivity check is what keeps the
   * price honest.
   *
   * `drilled` is not declared freely: it is **equivalent to holding a `shieldWall`, `bodyguard` or
   * `commander` tactic**, which is the same statement said in the field the AI already reads, and
   * the suite fails if the two ever disagree. That is the one place in this file where a tactic
   * became load-bearing, and it earned it -- `shieldWall` meant *it holds a line* and did nothing
   * mechanical with the meaning.
   */
  drilled: "CARDRPG.Capability.Drilled",
  feral: "CARDRPG.Capability.Feral",
  wits: "CARDRPG.Capability.Wits"
};

/**
 * The three temperaments, and the tactics that decide the first of them.
 *
 * Exported as data rather than written into the validator, for the reason `MOVERS` is in
 * monsters.mjs: an invariant the suite can **ask about** is one a new creature cannot quietly
 * break.
 */
CARDRPG.temperaments = ["drilled", "feral", "wits"];
CARDRPG.drilledTactics = ["shieldWall", "bodyguard", "commander"];

/**
 * **What an intent card may require.** The capabilities, plus `move`.
 *
 * `move` is not a capability and must not become one: `capsOf` (monsters.mjs) derives it from legs,
 * flight, swim or burrow, so no creature is ever *given* it and the roster sweep excludes it by
 * name for exactly that reason. But `needs` is a different question from `capabilities` -- it asks
 * what a card demands, not what a body has -- and it drew its choices from the capabilities alone.
 *
 * So eight of the twenty-eight intents named a value the schema refused, and a Card whose `needs`
 * is refused does not load at all: Close In, Strike and Step, Give Ground, Charge, Bull Through,
 * Swarm, Fade and Carry were absent from every NPC deck in play, which is every way a monster has
 * of closing distance. Offline the content read back exactly as written.
 */
/*
 * **Two of these are derived rather than declared**, and they are the only two: `move`, from
 * having legs, wings, fins or a tunnel, and `signature` (2026-12-01), from having a signature
 * condition to apply. Both are facts about a statblock rather than lines in its capability list,
 * and both are added here because `needs` is validated against this enumeration -- a Card whose
 * `needs` is refused does not load, so a card asking for an undeclared capability takes a
 * creature's whole deck with it.
 */
CARDRPG.intentNeeds = [...Object.keys(CARDRPG.capabilities), "move", "signature"];

CARDRPG.targetPriorities = {
  nearest: "CARDRPG.Priority.Nearest",
  weakest: "CARDRPG.Priority.Weakest",
  caster: "CARDRPG.Priority.Caster",
  lastAttacker: "CARDRPG.Priority.LastAttacker",
  leader: "CARDRPG.Priority.Leader"
};

/* -------------------------------------------- */
/*  Defaults                                    */
/* -------------------------------------------- */

/** Rules defaults. Exposed so a world can override them without a system release. */
/** The deck a Wild fate card sends you to (ideas.md, core-rules 6). */
CARDRPG.wildDeck = "wildMagic";

CARDRPG.defaults = {
  /*
   * **[2026-11-11] What a character starts with**, moved here out of the schema so the handbook's
   * table of a player's numbers can be generated rather than retyped. Both were literals in
   * `CharacterData.defineSchema` and neither was written down anywhere a reader could find it.
   * The NPC's 5 Health stays a literal there: it is a template's default, not a player's stat.
   */
  startingHealth: 12,
  restTokens: 1,
  focus: 12,
  /*
   * **What *Elite or boss* is worth.**  **[BUILT 2026-11-24]**
   *
   * The checkbox existed on every creature's sheet and **nothing in the game asked about it**: a
   * GM ticked *Elite or boss* and the monster was exactly as hard as before. Found by sweeping
   * for declared fields no rule reads.
   *
   * **A share rather than a number, because the roster spans a Scrip and a god.** Health is the
   * stated measure of a creature's weight class -- *every number is a multiple of the one creature
   * that was measured* -- so a proportion is the only boost that means the same thing to a goblin
   * on 6 and a Troll King on 59. A flat +10 would make the goblin unkillable and the king
   * unchanged.
   *
   * **Armour and the passives are flat +1**, because both are small integer ladders rather than
   * magnitudes: armour runs 0-4 across the whole catalogue and a passive 2-7, so +1 is a real step
   * at either end. +1 passive is the elite being harder to hold, trick, outrun and shout down,
   * which is most of what a boss needs that Health does not give it.
   *
   * **What it deliberately does NOT touch is damage.** An elite that hits harder is a different
   * card, and intent values are content: a tick box that quietly rewrote what a creature's cards
   * do would make the same card mean two things. Tougher is what was asked for and tougher is what
   * this is.
   */
  eliteHealth: 1.5,
  eliteArmor: 1,
  eliteSave: 1,
  /* [RULED 2026-12-25] A creature's reactions: one a round, one more for an Elite or boss. */
  npcReactions: 1,
  eliteReactions: 1,
  handSize: 5,
  /*
   * **[2026-11-12] The ceiling on hand size, and the first one the stat has ever had.**
   *
   * Hand size is the dearest stat measured anywhere in this project and it was uncapped: base 5,
   * plus *Quick*, plus *Crown of the Quiet Mind*, and nothing stopping a fourth source. Under the
   * retired rule that was survivable because a big hand bought earlier exhaustion -- every card
   * held was a card out of a finite draw pile. Drawing is free now, so hand size is pure selection
   * quality with no counterweight at all, and the curve stopped saturating: a card was worth
   * +9.6 / +11.9 / +11.1 at 5->6, 6->7 and 7->8 on the Deadly encounter, accelerating
   * ([../../../sim/analysis-2026-11-12.md](../../../sim/analysis-2026-11-12.md) 7).
   *
   * **Seven, and three arguments arrive at it.** It is where the curve flattens once the reward is
   * PRICED -- a hand bought at 1 stamina a card is +0.1 / +0.0 / -2.0 / +3.3 from 7 to 8. It is
   * what the content already builds to, so it cancels nothing that is already written and paid
   * for. And the tray's hand wraps, so the HUD does not break there either -- which means the cap
   * is a balance number wearing a legibility argument, and worth saying so plainly.
   */
  handSizeMax: 7,
  /*
   * **[2026-11-12] Stamina: how many cards you may play in a fight**, and nothing to do with the
   * size of your deck (core-rules 8). Every card you play costs 1 -- primary, secondary or
   * reaction, discarded or Spent -- and nothing you did not play costs anything.
   *
   * **Fourteen, and deliberately not the deck's sixteen.** It reproduces all four published
   * encounters within 3.7 points, because a hero under the retired rule plays about 17 cards in a
   * hard fight: sixteen, plus what the breaths put back
   * ([../../../sim/analysis-2026-11-12.md](../../../sim/analysis-2026-11-12.md) §1).
   *
   * It is the steepest dial in the game and the only one measured here that does not flatten as it
   * rises -- a point is worth about two points of Health -- so it is a dangerous thing to grant
   * and must never be granted two at a time.
   */
  stamina: 14,
  /* What Overloaded takes off it (core-rules 4, 8): the number the old reading charged in cards. */
  overloadedStamina: 2,
  /* The skill hand is four and it refills per SCENE, not per round (skill-rules 1). It is a base
   * on the sheet now, like the action hand, and levelling raises it (approach-deck 7). */
  skillHandSize: 4,
  /*
   * **[2026-12-13] The skill hand's ceiling**, for the reason the action hand has one: a stat that
   * levelling can raise wants a stop before the first content that raises it is written. Six
   * rather than the action hand's seven, because approach-deck phase 3 has passives read the hand,
   * so a skill card of hand size will buy a better passive as well as a better choice.
   */
  skillHandSizeMax: 6,
  /*
   * **The slot budget's starting limit.**  **[RULED 2026-12-12]** Every title in a casting Way
   * raises it by one (`slotLimit` on the node), and the budget stops there whatever the slot nodes
   * add up to (way-cards 1.4, *where a crossing's slots stop*). It was `CARDRPG.spellSlotLimit`
   * until 2026-12-13 and moved in here so a world can tune it with the rest (rules-numbers.mjs).
   */
  spellSlotLimit: 3,
  carryLimit: 40,
  actionDeckMin: 12,
  goldPerKilo: 100,
  afflictedAt: 3,

  // Two Stamina is one full turn (core-rules 8): a breath trades this turn for a normal one next round.
  breathRecovery: 2,
  /* **What a Rage card strikes for**, whoever holds it: its own number, no weapon and no bonus.
   * **[RULED 2026-12-13]** The starter warrior's swing, Longsword 3 and Strong, so the party
   * simulator's price is the price of this number (sim/analysis-2026-12-13f.md). */
  rageStrike: 4,
  /* What one token adds to a failed skill check, after the Fate draw. Reaching the difficulty
   * this way is a Partial, and Decisive upgrades it. **[RULED 2026-12-17]** A token buys a
   * modifier rather than a success, so a far miss stays a miss. */
  tokenBoost: 2,
  /* A Wound when one source takes this much Health at once, after armour, Block and reactions --
   * a hit, a tick, a trap or a fall alike.  **[RULED 2026-12-11]** (There is no Brace now, and no
   * default for it: every reaction reads its number off an item or its card.) */
  woundAt: 5
};

/* -------------------------------------------- */
/*  And then it stops changing                  */
/* -------------------------------------------- */

/**
 * **`CARDRPG` is one mutable object that thirteen modules read, and nothing wrote to it twice.**
 *
 * That is the arrangement working, not the arrangement being safe. This file imports nothing, so
 * it is always the first thing evaluated and the table is always complete before anybody looks --
 * but that is a property of the import graph holding still, and the graph is not a promise. A
 * single `CARDRPG.conditions = ...` anywhere, at any time, would rewrite the vocabulary of the
 * whole system for the rest of the session, silently, with no event and nothing to grep for
 * afterwards.
 *
 * Frozen, it is a throw at the line that did it. Deeply, because the interesting mutation is not
 * `CARDRPG.conditions = {}` -- nobody writes that by accident -- it is
 * `CARDRPG.conditions.halted.blocksTurn = false`, one flag, in a branch, under a condition that
 * fires twice a session.
 *
 * Nothing in the system writes to it today: that was swept before this was added, which is why
 * this could be added at all. The freeze is what stops the fourteenth reader deciding to become a
 * writer, and what makes the sweep stay true without anybody re-running it.
 */
const freezeDeep = o => {
  for (const v of Object.values(o)) if (v && typeof v === "object") freezeDeep(v);
  return Object.freeze(o);
};
/*
 * **Except the numbers a world may tune, and those are sealed one step later.**  **[2026-12-13]**
 *
 * `defaults` and `difficulties` are left open here so that `applyRulesNumbers` can write a world's
 * overrides into them once, at init, and it freezes both as soon as it has. So the promise above
 * still holds for them from the end of init onward -- a write anywhere afterwards throws at the
 * line that did it -- and the only writer in between is the one that exists to write.
 */
const TUNABLE = new Set(["defaults", "difficulties"]);
for (const [key, value] of Object.entries(CARDRPG)) {
  if (!TUNABLE.has(key) && value && typeof value === "object") freezeDeep(value);
}
Object.freeze(CARDRPG);
