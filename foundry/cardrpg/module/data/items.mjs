/**
 * Slate data models -- Foundry Items.
 *
 * A slate is laid out face up and never shuffled (core-rules 1). Items, features, injuries and
 * secrets are slates; anything drawn from a deck is a Card instead. Combat playtest scope covers
 * `item` and `feature`.
 *
 * **This paragraph named four kinds and the file held three**, for as long as it has existed, and
 * core-rules 1's own slate table names the same four -- *"item slates, feature slates, secret
 * slates, permanent injuries"*. An injury is now the fourth, and **a secret the fifth**
 * (`SecretSlateData`, ruled 2026-12-13): the kind the players collect. The kind an NPC holds against
 * a player stays the GM's, in prose, because a slate the player cannot read has no home on the
 * player's sheet.
 */

import { CARDRPG } from "../config.mjs";
import { ITEMS } from "../content/gear.mjs";
import { FORMULAS } from "../content/magic.mjs";
import { stepField } from "./cards.mjs";
import { chargesLeft } from "../charges.mjs";
import { fields, pick, oneOf, bonusField, auraField, extendedGroupField } from "./fields.mjs";

const frostSpell = FORMULAS.find(formula => formula.name === "Frost");
const scorchSpell = FORMULAS.find(formula => formula.name === "Scorch");
const frostDippedBolt = ITEMS.find(item => item.name === "Frost-dipped Bolt");
const markedArrowhead = ITEMS.find(item => item.name === "Marked Arrowhead");
const accusersRing = ITEMS.find(item => item.name === "Accuser's Ring");
const lantern = ITEMS.find(item => item.name === "Lantern");
/* The copies of a reload weapon an existing world made before `reload` was a field. */
const reloadBlurbs = new Set(ITEMS.filter(item => item.reload).map(item => item.blurb));

/* -------------------------------------------- */
/*  Shared                                      */
/* -------------------------------------------- */

/**
 * An active ability: using it Drains the slate until its recharge comes round (core-rules 4).
 * A numeric recharge counts the owner's turns; a boundary waits for combat's end or a rest.
 * At most one active ability per slate, or a sideways slate is ambiguous.
 */
function activeField() {
  return new fields.SchemaField({
    text: new fields.StringField({ required: false, blank: true, initial: "" }),
    turns: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
    boundary: pick(CARDRPG.recharges),
    opening: pick(CARDRPG.openings),
    /* How far the opening reaches, in squares. Null is anyone you can see, the Arrowhead's
     * reach; the Accuser's Ring is 3. */
    range: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null })
  });
}

/**
 * **How many times a trigger fires, and when they come back.**  **[BUILT 2026-12-02]**
 *
 * A row with no `max` fires every time its moment comes round, which is what most of them do: a
 * ring lends a feature while it is worn and nobody is counting. With one, the row is a resource --
 * *once per day* is `{ max: 1, per: "longRest" }`, and *three charges and then it is an ordinary
 * sword* is `{ max: 3, per: "" }`, because a boundary nothing reaches is a boundary that never
 * comes round.
 *
 * **`spent` counts up rather than `left` counting down**, so `max` stays the number printed on the
 * item. A GM who raises a half-used wand from three charges to four has given it one more charge,
 * which is what raising the number ought to mean; with a counter going the other way the same edit
 * would have quietly refilled it.
 */
function chargeField() {
  return new fields.SchemaField({
    max: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
    per: pick(CARDRPG.recharges),
    spent: new fields.NumberField({ integer: true, min: 0, initial: 0 })
  });
}

/**
 * **What a piece of ammunition adds to the swing**, which is the half of a shot that is not a
 * trigger.  **[BUILT 2026-12-02]**
 *
 * `shot` was a whole `stepField`, and that was right while the landing half lived here: a card's
 * half and a piece of ammunition are the same shape, so the resolver already knew how to land
 * what an arrow carried. What changed is that the landing half is a **trigger row at `hit`** now,
 * written exactly the way a sword's rider is -- and it had been dispatched here by a
 * hand-written copy of the trigger runner's own three lines.
 *
 * **These four are genuinely not that, which is why they stay a field.** They are read *before
 * the swing resolves* and they apply **on a miss**: an area shot still covers its squares and a
 * bodkin's pierce is part of the attack rather than something that happens after one. That is the
 * same line `attack` and `hit` are two moments over.
 *
 * **Four and not thirty-one, and the reason is a trap rather than tidiness.** A full step left
 * here would put two dozen fields on an ammunition sheet that look authorable and do nothing,
 * because after the split nothing reads them.
 *
 * `mod` stays although none of the thirteen pieces sets one: it has two readers in the engine --
 * the attack total and the shot's own chat card -- which is what tells it apart from the fields
 * this project retires for having none. A `+1` arrow is the first thing anybody will write.
 */
function shotField() {
  return new fields.SchemaField({
    mod: new fields.NumberField({ integer: true, nullable: true, initial: null }),
    area: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    areaKind: pick(["blast", "aimed"]),
    ignores: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null })
  });
}

/** Bonus group, present only on a slate that grants a numeric bonus (core-rules 5). */
function groupField() {
  return pick(CARDRPG.bonusGroups);
}

/**
 * **Which slate lent this one, if any.**  [BUILT 2026-12-02]
 *
 * One field, declared once and spread into all three slate kinds, because a ring can lend a
 * feature, a sword can lend an item and a staff can lend a spell -- and the thing that has to be
 * answered is always the same: *did something else make you, and is that thing still in play.*
 * `triggers.mjs` is the only writer and the only reader.
 *
 * It holds the lending slate's **id** rather than its name, which is the difference between *the
 * ring on this finger lent this* and *some ring somewhere did*. A character wearing two rings of
 * the same make takes one off and keeps what the other lends.
 *
 * The same shape `liftInjury` uses to pull back the Wound cards an injury dealt, where the field is
 * called `source` -- a word already spoken for twice on these models, as the school that taught a
 * spell and the injury that dealt a card, which is why this one is not called that.
 */
function lentFields() {
  return {
    lentBy: new fields.StringField({ required: false, blank: true, initial: "" })
  };
}

/** State shared by anything with an active ability. */
function drainFields() {
  return {
    active: activeField(),
    drained: new fields.BooleanField({ initial: false }),
    drainedFor: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null })
  };
}

/** Mixin behaviour for Drained slates. */
class SlateData extends foundry.abstract.TypeDataModel {
  /** Does this slate have an active ability at all? */
  get isActive() {
    return !!(this.active?.text);
  }

  /** How the recharge reads on the face: a turn count or a boundary word. */
  get rechargeLabel() {
    if (!this.isActive) return null;
    if (this.active.turns) return String(this.active.turns);
    if (this.active.boundary) return game.i18n.localize(CARDRPG.recharges[this.active.boundary]);
    return null;
  }

  /** Is the ability available right now? */
  get ready() {
    return this.isActive && !this.drained;
  }

  /**
   * **The charged rows, and what is left on each.**  **[BUILT 2026-12-02]**
   *
   * One entry per row that counts, because the count belongs to the row and not to the item: a
   * wand that throws a dart three times a day and curses once a week is two numbers, and a single
   * total on the slate would be a lie about both.
   */
  get chargesLeft() {
    return (this.triggers ?? [])
      .map(trigger => ({ trigger, left: chargesLeft(trigger) }))
      .filter(row => row.left !== null)
      .map(({ trigger, left }) => ({
        at: game.i18n.localize(CARDRPG.moments[trigger.at] ?? trigger.at),
        max: trigger.charges.max,
        left
      }));
  }

  /**
   * **Nothing left here at all**, which is the only thing a spent slate is allowed to say.
   *
   * A slate that reads as used up while a charge remains on it is worse than no marking: the
   * player stops looking. So every way a slate can be used up has to be in this one answer --
   * the ability drained, and every charged row at zero -- and a slate with nothing to spend is
   * never spent.
   *
   * With no charged rows it is exactly `drained`, which is what it was before charges existed and
   * what the three other slate kinds still are: a cast spell has no triggers and must keep reading
   * as spent.
   */
  get allSpent() {
    const charged = this.chargesLeft;
    if (!charged.length) return !!this.drained;
    if (charged.some(row => row.left > 0)) return false;
    return this.isActive ? !!this.drained : true;
  }
}

/* -------------------------------------------- */
/*  Spell slate                                 */
/* -------------------------------------------- */

/**
 * A spell is a slate, like a sword or a potion (core-rules 4) -- but what it occupies is a **spell
 * slot**, not a slot on your body, so it is deliberately absent from CARDRPG.slots. Spell slots are
 * a budget on the actor, the way carry weight and deck size are, and `strength` is what a formula
 * spends out of it.
 *
 * `strength` 1-5 comes straight from the world document, where every magic school states it, and it
 * is the slot cost: a strength-3 formula fills three slots. That is why "some spells cost more than
 * one slot" needed no rule of its own.
 *
 * Unprepared spells are not thrown away -- they sit in the spell book, which is this slate with
 * `prepared: false`. Only prepared spells can be cast.
 *
 * **A ritual is the exception, and it is 0 now rather than a number nobody chose.**
 * **[FIXED 2026-11-27]**
 *
 * `strength` was `min: 1`, so a slate that spends no slots at all still had to write one -- and
 * seven did, from a 1 on *The Clean Pot* to a 5 on *The Door Home*. Two pieces of content carried
 * the gap in prose (*six formulas written as numbers that are standing in for nothing*), the
 * document printed *Hearth and Home*'s strength as the word **ritual** rather than a digit, and
 * the validator had to name that row as a known exception to keep its own parser honest. Four
 * places describing one hole.
 *
 * So the floor is 0, a ritual writes 0, and what a ritual spends is **`nights`**. The ladder a
 * school is held to -- a formula at every strength 1 to 5 -- is a ladder of slot costs, so it is
 * asked of the spells that cost slots; Household Magic teaches nothing but rituals and therefore
 * has a ladder of nights instead, which is pinned as its own check rather than as an exemption.
 */
export class SpellSlateData extends SlateData {
  static migrateData(source) {
    const effect = source.effect;
    // Older copies of Frost carry Slowed with a Wet save modifier and a Wet Partial.
    if (source.source === "Elemental Magic" && source.element === "frost"
        && effect?.condition === "slowed" && effect.lesser === "wet" && effect.when?.needs === "wet") {
      const { condition, intensity, doubleWhen } = frostSpell.effect;
      Object.assign(effect, { condition, intensity, doubleWhen });
      if (source.description?.startsWith("<p>One target, one round, no damage. Against a Wet target")) {
        source.description = frostSpell.description;
      }
    }
    if (source.source === "Elemental Magic" && source.element === "fire"
        && effect?.condition === "burning" && !effect.doubleWhen
        && source.description?.startsWith("<p>Carries no combo clause at all")) {
      effect.doubleWhen = scorchSpell.effect.doubleWhen;
      source.description = scorchSpell.description;
    }
    /* **[RULED 2026-12-13] The world's five elements**: frost is Water's now and storm is Air's,
     * and a slate saved under the old names would fail the element field without this. */
    if (source.element === "frost") source.element = "water";
    if (source.element === "storm") source.element = "air";
    return super.migrateData(source);
  }

  static defineSchema() {
    return {
      ...lentFields(),
      strength: new fields.NumberField({
        required: true, integer: true, min: 0, max: 5, initial: 1
      }),
      /* **Bound Taint (mind) paid once, when the formula is learned** (Necromancy, way-cards 3.4;
       * `bindTaintFor`). Not a casting price: that is `cost.taint`. Built 2026-12-13. */
      bindsTaint: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /**
       * **Which reaction spell answers first when two of them could.**  **[BUILT 2026-12-05]**
       *
       * `reactionsFor` offers one option per matching prepared spell and every spell path takes the
       * first, so with two wards prepared the one that fired was whichever **document** Foundry
       * listed first -- the order you happened to acquire them. Ward Magic makes that a live case
       * rather than a hypothetical: *Unmake* and *The Mirror* both answer a Cast and a Ward mage
       * would plausibly hold both.
       *
       * **Higher wins, and they are unique**, which the validator holds: a total order is the whole
       * point, and two spells sharing a number would put document order back in the gap. The
       * numbers are spaced by trigger so a tenth reaction spell does not renumber the other nine.
       *
       * **The rule the content follows is narrower first.** Fire the gated, cheaper answer and keep
       * the general one for whatever comes next: *Unmake* wants a Cast you have survived before and
       * outranks *The Mirror*, which wants only that it was aimed at you and does more. It is not a
       * threshold and not a tuned number -- it is an ordering of content, the way `strength` is a
       * rank -- which is why it can be printed on the slate and read at the table.
       *
       * Zero for everything that is not a reaction, which is most of the book.
       */
      reactionPriority: new fields.NumberField({
        required: true, integer: true, min: 0, initial: 0
      }),

      /**
       * **Held back: never offered automatically.**  **[BUILT 2026-12-05]**
       *
       * A card reaction has always had this control and `chooseReaction` leans on it in writing --
       * *a player who disagrees has the only control that matters and it is not a setting: turn the
       * card sideways and it is never offered.* A reaction **spell** had no such thing, because
       * there is nothing to turn: it is prepared or it is not, and un-preparing it to stop it firing
       * costs a long rest to undo.
       *
       * So this is the sideways card for something that is not a card. It is free, reversible at any
       * time, and it is the reason the automatic policy is allowed to stay greedy.
       */
      reserved: new fields.BooleanField({ initial: false }),

      /**
       * **The condition this ward answers, and a field of its own on purpose.**
       * **[BUILT 2026-12-06]**
       *
       * A ward on the `save` trigger either answers one named condition or answers any, and that
       * is the difference between a cheap formula and a dear one. The obvious place to write it
       * was `effect.condition` -- and that field means **what this puts on its target**, which is
       * the exact misuse that had *The Turning Tide* cursing the ally it was saving for a month
       * (content/way-faith.mjs, fixed the same day this was written). A second meaning on one
       * field is how that happens, so this is a second field.
       *
       * Empty is the general ward: it answers whatever failed. Named is the narrow one, and
       * `resolveCondition` offers it only against that key.
       */
      wardsCondition: pick(CARDRPG.conditions),

      /**
       * **How many nights the work takes.** 0 for anything that is not a ritual.
       *
       * The one price in the game paid in **time**, and time is the only currency a ritual has:
       * it costs no slot, it is never prepared, it is never a card half, and it cannot be cast in
       * a fight. Strip those away and *a night* is what is left -- which is what the word ritual
       * meant in the world document before any of it was built.
       *
       * **Why a number and not a boolean.** A boolean is `timing === "ritual"` written twice.
       * What the table needs to know is how much of the calendar the work eats, because that is
       * the decision the party makes: *The Quiet Ground* is a night and *The Door Home* is five,
       * and five nights is a week of somebody else's plans. The GM moves the calendar; the engine
       * says how far.
       *
       * Read by the spell book (what it costs to keep), by the cast line it posts to chat, and by
       * `nightsOf`, which is the one place that answers *how long* so a reader cannot get a
       * different answer by asking the field directly on a spell that has no business having one.
       */
      nights: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /**
       * **Long rests before this ritual is available again.**
       *
       * A ritual drains when cast. Each long rest advances its recovery by one night.
       *
       * **This is what makes `nights` a rule rather than a label.** Printed in three places and
       * counted in none, the field would have been the exact defect the gap it closed was about:
       * a number standing in for nothing, one file over. `decks/play.mjs` is the one counter, and
       * it is the routine that already knew what a long rest means.
       *
       * Not `drainedFor`, which looks like the same thing and is not: that counts the owner's
       * **turns** and is decremented by `combat.mjs` at the top of each one. A ritual measured in
       * turns would come back in the middle of the fight it cannot be cast in.
       */
      nightsLeft: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
      /**
       * A formula is studied and a miracle is granted, which is the whole difference between Way of
       * Mind and Way of Faith: a formula is learned from any school and its price is your own body,
       * and a miracle comes from one god and binds you to that god's Obedience (rules review C8:
       * both prepare into slots and both are spent until a long rest). Mechanically the slate is
       * the same, so this field is what lets content and the validator tell them apart.
       */
      kind: oneOf(["formula", "miracle"], { initial: "formula" }),
      /**
       * The school or god it comes from. A plain string rather than an enum: the twelve schools and
       * twelve gods are content, and an add-on's thirteenth must not need a config edit.
       */
      source: new fields.StringField({ required: false, blank: true, initial: "" }),

      /** In your head, or in the book. Changed between fights, never during one. */
      prepared: new fields.BooleanField({ initial: false }),
      /* [RULED 2026-12-27] Conditions this spell keeps off you while it is prepared and its
       * `whileState` holds (Immune): *Nothing to Carry* and Disarmed. */
      immune: new fields.ArrayField(new fields.StringField({ blank: false })),
      /*
       * **How many slots' worth of it is prepared.**  [RULED 2026-12-11, rules review C8]
       *
       * The same spell may be prepared in more than one slot, and each copy is one cast. `copiesUsed`
       * counts the casts already taken out of them; the last cast drains the slate, so everything
       * that reads `drained` still reads *nothing left to cast*. Fagar's Obedience (*each miracle
       * may be cast once per fight*) is what this rule gives teeth to: his priest cannot double up.
       */
      copies: new fields.NumberField({ integer: true, min: 1, initial: 1 }),
      copiesUsed: new fields.NumberField({ integer: true, min: 0, initial: 0 }),

      /*
       * Which event this one answers, for a spell that is cast on somebody else's turn.
       *
       * The same field an action card carries (data/cards.mjs) and for the same reason, but the
       * spending is different: a card reaction is paid by discarding the card, and a spell reaction
       * by **draining the slate** -- which is what Ward Magic's *Spent* means on something that was
       * never in your hand. The drain machinery was already here for item abilities.
       */
      reaction: pick(CARDRPG.reactions),

      /*
       * Which element this one is, for the schools that have them.
       *
       * *Wall of the Sphere* and *The Sphere Entire* both read "a line of **your element**"
       * (way-cards 3.4) and nothing in the rules said how an elementalist came to have one. An
       * elementalist picks **one** and is closed out of the others for good -- `exclusive: "element"`
       * with the element as the `creed` (leveling.md 3), which is the Way of Faith machinery with
       * its second user and its first that is not a god.
       *
       * Blank for every school that does not have elements, which is eleven of the twelve.
       */
      element: pick(CARDRPG.elements),

      /*
       * Wild fate cards that casting this adds to your own deck (core-rules 6).
       *
       * Shadow Magic's whole price, and it is **every spell**, not one per formula: the more a
       * shadow mage reaches, the less they can predict their own luck. A number rather than a
       * boolean because a strength-3 formula reaching further should cost more of the same thing.
       */
      wilds: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /*
       * **And they go when you sleep, unless this says they stay.**  **[RULED 2026-12-13]**
       *
       * core-rules 6: a Wild from casting stays until a long rest. *Become the Shadow* is the one
       * exception, its five are for good, and it is the only formula that sets this.
       */
      wildsStay: new fields.BooleanField({ initial: false }),

      /** What casting it does. Same shape as a card step, so a spell may apply a condition. */
      effect: stepField(),

      /*
       * **Six pieces of content were waiting on this one field** and the audit named it the largest
       * gap in the game: three of Blood Magic's formulas and three of Vax's miracles. Two Ways
       * arrived at the same mechanism from opposite ends -- a mage spending their own substance to
       * buy power, and a war god who counts his priest's blood first -- which is the clearest sign
       * a thing belongs in the schema rather than on a card.
       *
       * **This block used to end "Health and nothing else, for now"**, and that sentence outlived
       * its truth by three fields: `taint`, `strain` and `scale` were added beside it and the note
       * went on saying a spell could not pay in cards. It is kept as a dated note rather than
       * deleted because it is the reason the three were collected by nothing for so long -- the
       * schema said the engine charged one price, so nobody went looking for the other three.
       * [FIXED 2026-11-21] `payToCast` charges all four.
       */
      /*
       * **What casting it costs you**, beyond the slot its strength fills.
       *
       * `health` is Blood Magic's price and has been here since there were spells. `taint` is what
       * the Grey asks, and `strain` is cards off your own hand -- both were carried in prose on ten
       * spells, which is also where `scale` was: *Costs 1 Health per ally* is the one shape the
       * amount alone could not say.
       *
       * The step does NOT get a cost of its own, deliberately. A price in two places is a spell
       * that can be charged for twice, by two readers, and `costs` on a card half is already the
       * other half of this idea for a card that is not a spell.
       *
       * **What charges what**, so this cannot drift again:
       *
       * | Field | Charged by | When |
       * |---|---|---|
       * | `health` | `payToCast` | at casting, with a floor of 1 |
       * | `taint` | `payToCast`, through `resolveTaint` | at casting, into the body or the head |
       * | `strain` | `payToCast`, through `askStrain` | at casting, cards out of the action hand |
       * | `scale` | `scaledCost`, for all three above | whenever an amount is worked out |
       * | `focus` | `payToPrepare` | at preparing, and only there |
       *
       * `scale` deliberately does not reach `focus`: the Poison school's price is the
       * formula's strength, which is a number the card already knows, and a rate makes no sense of
       * it. No spell writes both.
       */
      cost: new fields.SchemaField({
        health: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        taint: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        strain: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        focus: new fields.NumberField({required:true,integer:true,min:0,initial:0}),
        scale: pick(CARDRPG.costScales)
      }),

      group: groupField(),
      ...drainFields(),

      description: new fields.HTMLField()
    };
  }

  /** What this costs out of the budget right now. Nothing, while it is still in the book. */
  get slotCost() {
    return this.outsideBudget || !this.prepared ? 0 : this.strength * (this.copies ?? 1);
  }

  /**
   * **True for a spell that can never be prepared, and so never costs a slot.**
   *
   * One kind now: a **ritual**, which is overnight work and not a thing you hold ready. `timing`
   * has said so since it was built, and a slate can read its own effect, so this is a getter rather
   * than a field -- a second place to say "this is a ritual" is a second place for it to disagree
   * with the first.
   *
   * It used to name **permanent** too, for the Graven line. A permanent is not a spell any more: a
   * thing that needs no preparing is a feature, and the exemption went with the content. Leaving
   * the word here would have been an arm nothing could reach.
   *
   * **It asks the timing table rather than spelling the word.**  **[CHANGED 2026-11-27]** This
   * read `timing === "ritual"` and so was a third statement of what a ritual is, beside
   * `notInFight` in config and the prose in the content. `neverPrepared` is the fact this getter
   * actually wants, and a second timing that is never held ready would have had to find this line
   * to work rather than simply saying so.
   */
  get outsideBudget() {
    return !!CARDRPG.timings[CARDRPG.timingOf(this)]?.neverPrepared;
  }

  /**
   * **How many nights of work it takes**, and 0 for anything that is not a ritual.
   *
   * The guard is the point: `nights` is a field on every spell and only a ritual has any business
   * writing one, so a non-ritual that carried a 3 -- a typo, a copied block, a school that fancied
   * the sound of it -- would otherwise print *3 nights* on a thing you cast in a fight. Asked
   * through here, a stray number is simply not read. The validator fails it as well, which is the
   * other half: this makes the engine safe, that one makes the content honest.
   */
  get nightsOf() {
    return this.outsideBudget ? (this.nights ?? 0) : 0;
  }

  /**
   * A spell, shaped like an item that can Cast -- which is what lets `resolveAttack` resolve one.
   *
   * **A spell is its own weapon.** Every attack in the game reads its base value off the item in
   * hand, and a formula has no item: *Blood Price* is 4 damage because the formula says 4, not
   * because of what you are holding. Rather than a second resolver for spells, the slate answers
   * the question the resolver asks -- so a spell goes through the same six steps a Strike does,
   * takes the same fate draw, and comes off armour and Block the same way.
   *
   * The step's `mod` is the value, because that is where a formula's number already lived.
   */
  get verbs() {
    const e = this.effect ?? {};
    return {
      cast: {
        value: e.mod ?? 0,
        range: e.range ?? 1,
        area: e.area ?? 0,
        text: e.text ?? ""
      }
    };
  }

  /**
   * A prepared spell needs a free hand and speech; an item's own Cast line needs only the item in
   * hand (core-rules 4). A spell slate is always the first kind -- that is what makes it a spell
   * rather than a wand -- so this is true by construction and stated for the resolver to read.
   */
  get needsFreeHand() {
    return true;
  }
}

/* -------------------------------------------- */
/*  Item slate                                  */
/* -------------------------------------------- */

export class ItemSlateData extends SlateData {
  static migrateData(source) {
    const oldText = "Crossbow. Frozen 1 (1).";
    if (source.blurb === lantern.blurb && source.lightRadius == null) source.lightRadius = lantern.lightRadius;
    if (source.reload == null && reloadBlurbs.has(source.blurb)) source.reload = true;
    if (source.blurb === markedArrowhead.blurb && source.active?.text === markedArrowhead.active.text
        && source.active.boundary === markedArrowhead.active.boundary && source.active.opening == null) {
      source.active.opening = markedArrowhead.active.opening;
    }
    /* The ring's copies in existing worlds were made before it applied anything. */
    if (source.blurb === accusersRing.blurb && source.active?.text === accusersRing.active.text
        && source.active.opening == null) {
      source.active.opening = accusersRing.active.opening;
      source.active.range = accusersRing.active.range;
    }
    if (source.ammoFor?.includes("crossbow") && (source.text === oldText || source.blurb === frostDippedBolt.blurb)) {
      const hit = source.triggers?.find(row => row.at === "hit" && row.step?.condition === "frozen");
      if (hit && hit.step.doubleWhen == null && hit.step.intensity === 1 && hit.step.duration === 1) {
        hit.step.doubleWhen = frostDippedBolt.triggers[0].step.doubleWhen;
        if (source.text === oldText) source.text = frostDippedBolt.text;
      }
    }
    return super.migrateData(source);
  }

  static defineSchema() {
    const verbLine = () => new fields.SchemaField({
      value: new fields.NumberField({ integer: true, nullable: true, initial: null }),
      range: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
      /*
       * How far this line reaches in MELEE, and the nearest square it still works in.
       *
       * `range` was doing both jobs and the difference lived in the verb's `text`: "range 3 thrown"
       * on a dagger and "reach 2" on a halberd are the same field with opposite meanings, and
       * `resolveAttack` reads `range > 1` as "this is a ranged attack" -- so a halberd took the
       * ranged-in-melee disadvantage for being long, which is the opposite of what reach is.
       *
       * `reachMin` is the Pike's "useless adjacent", also prose until now: a reach band of 2-3
       * means somebody has to be in front of you. It is what stops a pikeman countering an arrival
       * (core-rules 11) -- the enemy arrives adjacent, which is the one place a pike cannot hit.
       */
      reach: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
      reachMin: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
      area: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
      areaKind: pick(["blast", "aimed"]),
      /*
       * How much of the target's armour this line goes straight through (equipment.md 1.3).
       *
       * It was prose on the verb's `text` for as long as firearms have existed, and prose is not a
       * rule: resolve.mjs subtracted the whole of a target's armour and eight items quietly
       * promised otherwise. Simulation is what made it urgent -- against armoured infantry an
       * arquebus wins 46.5% of fights and a longsword 0.8%, and that entire gap is this number
       * (../../sim/analysis-2026-10-30.md 13).
       */
      ignores: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    });

    return {
      /**
       * Where this belongs by default, and where it goes if it only goes one place. Plate mail is
       * `body` and nothing else; a dagger is `hands` and also fits a belt.
       */
      slot: oneOf(CARDRPG.slots, { initial: "pack" }),
      /**
       * The OTHER slots this will go in. Content, not state: it says what is physically possible,
       * which is why a potion can list `hands` and armor lists nothing. Together with `slot` it is
       * the whole answer to "can this go there" -- there is no separate rule by item type.
       */
      fits: new fields.SetField(oneOf(CARDRPG.slots)),

      hands: new fields.NumberField({ required: true, integer: true, min: 1, max: 2, initial: 1 }),
      equipped: new fields.BooleanField({ initial: false }),
      /** Which slot it is in RIGHT NOW. Blank means `slot`, which covers everything inflexible. */
      equippedTo: new fields.StringField({ required: false, blank: true, initial: "" }),

      tags: new fields.SetField(oneOf(CARDRPG.itemTags)),

      /*
       * Reactions this slate takes away while it is worn (core-rules 3).
       *
       * Heavy Armor's whole drawback was the sentence "Blocks Sidestep reactions." on Brigandine
       * and Plate, and prose is not a rule: nothing in the engine could read it, so the simulator
       * charged Plate for it (combat_sim.py, `heavy_armor`) and the game handed it back for free.
       * That is the same gap `ignores N armor` and the ammunition `For` column each had.
       *
       * A SET of named reactions rather than a boolean, because a condition takes them ALL
       * (Stunned) and a worn thing takes the ones it names -- two different sentences that must not
       * share one field. Deliberately NOT an item tag: `heavy` already does two unrelated jobs.
       */
      /*
       * **Casting needs a free hand (core-rules 4), and this is what sets that aside.** A
       * boolean rather than a set, because unlike `blocksReactions` there is only one rule
       * to lift: you either gesture with an empty hand or you do not need to.
       */
      freehandCast: new fields.BooleanField({ required: false, initial: false }),
      blocksReactions: new fields.SetField(
        oneOf(CARDRPG.reactions)
      ),

      /**
       * Whole kilograms; anything under a kilo is 0 unless bundled (core-rules 4).
       * Weight is NOT the heavy/light tags: weight is what a thing costs to haul, the tags are how
       * it handles when wielded, and Strong reads the tags. Neither derives from the other.
       */
      weight: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      value: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /*
       * Which class of ammunition this weapon takes (core-rules 4). Blank for everything that is
       * not a ranged weapon, which is most of the catalogue.
       *
       * "It must suit the weapon: an arrow is not a ball" was prose in two documents and prose on
       * the item's own `text`, which is exactly what `ignores N armor` was until last commit --
       * nothing stopped a Silvered Head going down a musket. This is the weapon's half of the
       * answer and `ammoFor` below is the piece's.
       */
      ammo: pick(CARDRPG.ammoKinds),
      /*
       * **A reload weapon, and whether it is loaded.**  **[RULED 2026-12-12]** *"Ready to reload"*
       * was text on five weapons and nothing read it. `reload` is what the weapon IS and `loaded`
       * is its state, which only means anything in a fight: equipment.mjs has the rule.
       */
      reload: new fields.BooleanField({ initial: false }),
      loaded: new fields.BooleanField({ initial: true }),
      /*
       * **A quiver: every arrow and bolt you carry is within reach.**  **[RULED 2026-12-13]**
       * The belt holds two, and the Unquiet Quiver is sold on a dozen (equipment.md 9.11), so
       * while it is worn the shafts are in it, and one fired from it comes back when the fight
       * ends. `equipment.mjs` has the rule.
       */
      quiver: new fields.BooleanField({ initial: false }),

      verbs: new fields.SchemaField({
        strike: verbLine(),
        cast: verbLine(),
        defend: verbLine(),
        use: verbLine()
      }),

      armor: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /**
       * How much of this slate's armor has been eaten away, by acid or anything else that spends
       * gear (core-rules 8). Printed `armor` stays what the item IS, so a repair is a reset to 0
       * rather than guesswork about what the number used to be.
       */
      corroded: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /**
       * And how much of what it STRIKES for has been battered away -- the same idea one printed
       * number over, which is why it is a second field and not a second meaning for the first: an
       * item may carry an `armor` and a `strike` at once, and a shield that has been dented is not
       * a shield that has been eaten.
       *
       * **Neither counter can take its number below 0, and neither destroys the item.** The
       * appliers cap what they take at what is left, so these never exceed what is printed and the
       * derived figures never go negative. A breastplate at armour 0 is still a breastplate: it
       * takes up its slot, it weighs what it weighed, and a repair brings it back. Gear in this
       * game is spent, not deleted (core-rules 8).
       */
      blunted: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      /* [RULED 2026-12-28] Broken by a Gear Twist: it adds no bonus until a repair (twist-costs.mjs). */
      broken: new fields.BooleanField({ initial: false }),

      /*
       * What wearing this raises, the same shape a feature uses -- a ring that grants a spell slot,
       * a belt that grants carry. Counted only while EQUIPPED, which is the difference between an
       * item's grant and a feature's.
       */
      grants: new fields.SchemaField({
        health: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        handSize: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        skillHandSize: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        carry: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        spellSlots: new fields.NumberField({ required: true, integer: true, initial: 0 })
      }),
      consumed: new fields.BooleanField({ initial: false }),
      vessel: new fields.NumberField({ integer: true, initial: 0, min: 0, max: 3 }),
      vesselForm: new fields.StringField({ initial: "", blank: true }),
      borrowedDawn: new fields.BooleanField({ initial: false }),
      /* [RULED 2026-12-25] Conditions this item keeps off its wearer while it is in use (Immune). */
      immune: new fields.ArrayField(new fields.StringField({ blank: false })),
      quickHand: new fields.BooleanField({ initial: false }),
      lightRadius: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      lit: new fields.BooleanField({ initial: false }),

      /*
       * Ammunition: which weapons this piece suits, what it adds to the swing, and the one thing
       * it does that no step can say.
       *
       * `ammoFor` is non-empty on exactly the thirteen pieces and empty everywhere else, so it is
       * also the test for "is this ammunition" that does not go through the back-face `kind`.
       *
       * **What an arrow does when it lands is a trigger row**, the same as a sword's rider, which
       * is why `shot` is four numbers rather than a step -- see `shotField`. It rides the Strike
       * and costs no half of its own: a magic arrow that cost an action would never be worth
       * firing.
       *
       * `shotEffect` is the one thing that is neither. Four pieces deliver a potion, ignore cover,
       * pull the shooter or see the invisible -- engine behaviours that change *how the attack
       * works*, resolved by a switch before and during the swing. Making them steps would mean
       * inventing four one-off verbs, which is the opposite of what folding the dialects together
       * was for.
       */
      ammoFor: new fields.SetField(
        oneOf(CARDRPG.ammoKinds)
      ),
      shot: shotField(),
      shotEffect: pick(CARDRPG.shotEffects),

      /*
       * Identified, and what it looks like until it is.
       *
       * `initial: true` because most items are a sword, and a sword needs no examining. Loot sets
       * it false, and an unidentified item may still be USED -- you can swing an unmarked blade,
       * you simply do not know what you are swinging. That is what makes a curse work at all.
       */
      identified: new fields.BooleanField({ initial: true }),
      unidentifiedName: new fields.StringField({ required: false, blank: true, initial: "" }),

      /**
       * **The category of permanent injury this item is the recipe for**, or blank.
       *
       * This closes the `[OPEN]` the four rituals were carried at: they were **spells**, and on a
       * spell `strength` is the **slot cost** -- *a strength-3 formula fills three slots*. But a
       * ritual is the first slate in the game that is never **prepared** and never **cast**: what
       * resolves one is winning a challenge, not `payToCast`. So a slot cost had nothing to mean,
       * and any number above zero quietly told a non-mage with no slots that the ritual was closed
       * to them -- the exact opposite of the world document's *"anyone literate can do it."*
       *
       * **The gate is the recipe, so the recipe is a thing you find.** That sentence was in the
       * design before this field existed, and it names an item rather than a formula: a recipe is
       * bought, stolen, copied and lent, and a GM hands one out the way they hand out a key. It
       * also puts the scarcity somewhere a party can act on, which a spell slot never was.
       *
       * The challenge's numbers stay in `CARDRPG.injuryCategories`, where one category names one
       * ritual, so there is still exactly one place that says what a Regrowth costs.
       */
      /*
       * Both tables: a category of permanent injury, or one of the lesser things a ritual mends.
       * One field because a recipe is a recipe -- what differs is what it is for, and that is
       * what the value says.
       */
      ritual: pick(CARDRPG.injuryCategories, CARDRPG.lesserRituals),

      /*
       * The curse, as the obligation it is. Its PRESENCE is what makes an item cursed, so there is
       * no second boolean to disagree with -- the same shape `temporaryFate` uses on a condition.
       *
       * leveling.md 4 already says what an obligation means: it cannot be removed, the GM holds it,
       * and the text names the one thing that lifts it. A cursed item is an obligation you picked
       * up, so it needs no machinery of its own.
       */
      curse: new fields.StringField({ required: false, blank: true, initial: "" }),

      group: groupField(),
      /* [BUILT 2026-12-27] One more from a group, in one action (extended-group.mjs). */
      extendedGroup: extendedGroupField(),
      ...drainFields(),
      ...lentFields(),

      /** As on a feature: a numeric bonus to one verb, capped by this slate's group. */
      /*
       * The widest of the four, and the only one that takes all three widenings: a tool has a
       * skill line ("Shadow +2 on locks and mechanisms"), a weapon can carry a range modifier,
       * and `training` and `situation` exist for nothing but a tool. What each argument is for,
       * and what it cost to find out, is written over `bonusField`.
       */
      bonus: bonusField({ skill: true, ranged: true, tool: true }),
      approachDrawback: pick(CARDRPG.approaches),

      /*
       * **Two things a slate can refuse.**  **[BUILT 2026-12-02]**
       *
       * equipment.md 11.4 has six cursed items whose curses are prose and whose *Lifted by* lines
       * are prose, and the one thing none of them could say in a field is **you cannot put it
       * down**. These are that, as settings rather than as a rule about curses: a relic can be
       * bound to its bearer without being cursed, and a cursed item can be perfectly easy to drop.
       *
       * **Two and not three, and that is worth saying plainly.** *Dropped* and *destroyed* are one
       * operation in Foundry -- the embedded Item leaves the Actor -- because this system has no
       * ground to drop a thing onto and no world-item for it to become. So `noDiscard` gates both,
       * and telling them apart would need a mechanism that does not exist yet rather than a second
       * boolean that reads as if it did.
       *
       * Refused at the document, in `triggers.mjs`, because `system.equipped` is written from four
       * places and a macro can delete from a fifth.
       */
      noUnequip: new fields.BooleanField({ required: false, initial: false }),
      noDiscard: new fields.BooleanField({ required: false, initial: false }),

      /*
       * **When this happens, do that.**  **[BUILT 2026-12-02]**
       *
       * One list replacing four fields that were saying the same sentence in four dialects:
       * `lends` (on equip, give somebody a document), `rider` and `shot` (on a hit, do a step to
       * what you hit -- the same thing twice, once for a sword and once for an arrow), and
       * `powers` (a switch with prose). The shape underneath all of them is *at this moment, do
       * this, to these people*, and a fifth field would have been a fifth dialect.
       *
       * **Neither payload is new.** `give` is the old `lends` entry, unchanged; `step` is
       * `stepField`, the thirty-one-field vocabulary every card in the game is written in, which
       * already knows about conditions, durations, saves, areas, shoves and `targets`. A trigger
       * uses one or the other, nested rather than spread so each stays separately validated and the
       * sheet can address `system.triggers.0.step.param`.
       *
       * **`at` and not `when`**, because `when` is already a step field -- the combo clause, *if
       * this opening is on the target*. That collision is the one that cost a live run with
       * `shownName` and nearly cost another with `source`, so it is worth a sentence here.
       *
       * **List order is firing order**, which makes it the order the sheet shows and the order a GM
       * can drag. The alternative was a fixed precedence nobody can see.
       *
       * What stays OUT of this list is the standing half: `bonus`, `grants` and `aura` are
       * continuously true while the slate counts and are **derived on every read**, which is the
       * property `grants` was built for -- *derived is what makes it true in both directions
       * without a single write.* A trigger fires; a state holds.
       */
      triggers: new fields.ArrayField(new fields.SchemaField({
        at: oneOf(CARDRPG.moments, { initial: "equip" }),
        /*
         * **A row with a name is a thing the table reads. A row without one is plumbing.**
         *
         * These three fields are what `powers` was, and the whole of what it was: a name, a
         * sentence, and a switch saying whether the table knows yet. They are on the trigger row
         * now instead of a list of their own, and the fold buys the half that was missing -- **a
         * revealed power can do something.** *The Second Name* was a sentence and nothing else,
         * not because an artifact's second name ought to be inert, but because the only list that
         * could carry an effect had no way of being a secret.
         *
         * **`hidden` is one boolean doing both halves of what `on` did**, with the polarity turned
         * over. An ordinary row -- a ring's lend, a blade's rider -- is neither named nor secret,
         * so the default has to be *visible and live*; `on: false` as a default would have put
         * every trigger in the game to sleep.
         *
         * Hidden means **invisible to players and inert**, which is what asleep has always meant
         * here: `shownPowers` filtered an off power out of a player's sheet, and prose does
         * nothing in any case. Now that a row can carry a payload, the inert half has to be said
         * out loud -- an unrevealed power that tainted what you hit would be a secret that acts.
         * *Revealed but switched off* is a state the table cannot act on, so it is not a state.
         */
        name: new fields.StringField({ required: false, blank: true, initial: "" }),
        text: new fields.StringField({ required: false, blank: true, initial: "" }),
        hidden: new fields.BooleanField({ required: false, initial: false }),
        give: new fields.SchemaField({
          name: new fields.StringField({ required: false, blank: true, initial: "" }),
          kind: pick(["feature", "item", "spell", "card", "skill", "condition"]),
          catalogueId: new fields.StringField({ required: false, blank: true, initial: "" }),
          equip: new fields.BooleanField({ required: false, initial: false }),
          onFull: oneOf(["refuse", "displace"], { initial: "refuse" })
        }),
        step: stepField(),
        charges: chargeField()
      })),

      /*
       * **And what it does to the people around whoever is carrying it.**
       * **[BUILT 2026-12-02, RULED 2026-12-03]**
       *
       * The field above is a bonus to the holder and this one is a bonus to their neighbours, which
       * is the whole difference -- a standard is worth nothing to the man holding it.
       *
       * **It is also on `FeatureSlateData`, and which slate a piece of content uses is a ruling
       * rather than a preference.** The question is whether the aura takes in the man
       * holding the thing:
       *
       *  - **it leaves him out** -- the *Company Standard* rallies everyone but its bearer, the
       *    *Wolf Peak Censer* chokes everyone near it -- and then the thing radiating is the
       *    **object**. The field belongs on this slate, and putting the object down stops it by
       *    `slateCounts`: *an item has to be equipped.*
       *  - **it takes him in** -- the *Marshal's Field Colours*, because a Marshal stands in the
       *    line -- and then what reaches the people around him is a fact about **him**. The object
       *    lends a **feature** that carries the aura (§7.1), the way the Ring of the Ox lends
       *    *Strong*, and `reclaim` takes it back when the pole is dropped.
       *
       * Both homes cost the engine nothing, which is what let the second one exist at all:
       * `aurasReaching` walks `emitter.items` -- every slate a figure has, of every kind -- and
       * gates on `slateCounts` alone. The two reach-shapes that exclude the bearer
       * (`alliesInRange`, `enemiesInRange`) are item auras today and `selfAndAllies` is the
       * feature one, which is the ruling above restated as a table with no rows left over.
       */
      aura: auraField(),

      /*
       * **What the item says, which fifty-three of them have been saying to nobody.**
       * **[FIXED 2026-12-02]**
       *
       * `slateData` has written `system.text` since there was a `slateData`, the pack sources all
       * carry it -- *Blocks Sidestep reactions*, *Apply with a Ready. Next Strike that hits:
       * Poisoned 3 (2), resist Might 9* -- and **this schema did not declare it**, so Foundry
       * dropped the key on load and `get shotLine()` below has been falling through to `blurb` for
       * every item in the catalogue that has a rule on it. **Sixty-five documents**, twelve of
       * them a starter character's own gear rather than a catalogue entry.
       *
       * That getter has two readers and both of them were showing the wrong register: the chat
       * card for a shot (`resolve.mjs`) and the label in the nock dialog (`tray.mjs`) printed the
       * ammunition's **blurb** -- *A dark bottle*, the flavour on the back -- where its rule should
       * have been.
       *
       * It is the clean form of this project's signature defect: the content was right, the
       * builder was right, the stored document was right, and the model in the middle silently
       * discarded the key. **A dropped key reads as absent rather than as wrong**, so the handbook
       * printed the rule off the content and the game printed nothing, and the two could disagree
       * for as long as nobody held a card up against a page.
       *
       * The same field, the same day, for the same reason on `ActionCardData`: sixty-four action
       * cards carry one, which makes 129 documents between them.
       */
      text: new fields.StringField({ required: false, blank: true, initial: "" }),

      /** NPC gear is tuned separately from player gear, so it must not leak into player pickers. */
      npcGear: new fields.BooleanField({ initial: false }),

      // Back-face fields (card-layout 2, tier 3).
      kind: new fields.StringField({ required: false, blank: true, initial: "" }),
      blurb: new fields.StringField({ required: false, blank: true, initial: "" }),
      description: new fields.HTMLField()
    };
  }

  /**
   * Is this magical ammunition? Suiting at least one weapon is the whole of it -- a piece that
   * suits nothing is not a shot, it is a pebble, and the validator refuses one.
   */
  get isAmmunition() {
    return (this.ammoFor?.size ?? 0) > 0;
  }

  /** Does this piece suit that weapon? Both halves have to agree, or an arrow goes down a musket. */
  suits(weapon) {
    const takes = weapon?.system?.ammo;
    return !!takes && !!this.ammoFor?.has(takes);
  }

  /** What a piece of ammunition promises, for the nock dialog and the chat card. */
  get shotLine() {
    return this.text || this.blurb || "";
  }

  /** Is this a cursed item? The curse text being there is the whole of it. */
  get cursed() {
    return !!this.curse;
  }

  /**
   * **What this item is called to whoever is looking at it.**  **[BUILT 2026-12-02]**
   *
   * `identified` and `unidentifiedName` have been on this schema since the cursed items were
   * written, **twelve entries set them** -- the six cursed items and the six bad potions -- and
   * **nothing anywhere called the getter that read them**. A plain silver ring announced itself as
   * a *Ring of Open Hands* on the sheet of the player about to put it on, which is the one thing
   * the field exists to stop.
   *
   * **There was already a `shownName` here**, forty lines down, and its comment had the whole
   * intent right: *what to put in front of the player; an unidentified item shows what it LOOKS
   * like and nothing it does -- including, pointedly, its curse.* It had no callers, so the
   * contract it chose was never tested by use: `null` when identified, meaning *substitute
   * nothing*. A second getter of the same name was added here by accident, and because a later
   * definition in a class body wins, **the sentinel version is the one that ran** while every
   * source-text pin passed against this one. A live probe is what found it, and the duplicate
   * sweep in the validator is what makes the next one cheap.
   *
   * One getter now, and it always returns a string, because a caller that has to test for `null`
   * before printing a name is a caller that will forget: `{{slate.system.shownName}}` has to be
   * the whole of it in a template.
   *
   * **The GM always sees through it**, and that is what makes this a switch rather than a secret
   * the system keeps from everybody: an unidentified item is unidentified *to the table*, and the
   * person who decided it was is the person who must be able to read it.
   *
   * Derived rather than stored, per client, which is the only version that cannot go stale: each
   * browser answers for the user sitting at it, and identifying the thing is one field change that
   * every sheet picks up. The same argument `downedConditions` makes about Unconscious.
   */
  get shownName() {
    return game.user?.isGM ? (this.parent?.name ?? "") : this.tableName;
  }

  /**
   * **What the table knows it is, whoever is asking.**
   *
   * The third of three questions that look like one, and the distinction is forced by chat: a
   * message is a **string baked by whichever client created it**, so it cannot be one thing to a
   * player and another to the GM. `shownName` is therefore exactly wrong there -- a GM who strikes
   * with the party's unidentified sword would bake its real name into everybody's log.
   *
   * So chat asks this one, which has no viewer in it: *an old sword, very sharp* until the table
   * learns otherwise, for the GM's messages as much as a player's. The GM loses nothing by it,
   * because the GM is the one who knows already.
   */
  get tableName() {
    if (this.identified) return this.parent?.name ?? "";
    return this.unidentifiedName || "something you cannot place";
  }

  /**
   * **The trigger rows the person looking is allowed to see.**  **[BUILT 2026-12-02]**
   *
   * The whole of what the engine owns about a power, now that a power is a named row. A **GM sees
   * every row**, asleep or awake, because they are the one who decides when each lands. A player
   * sees **only the ones that are awake**, which is what makes an unrevealed power a secret rather
   * than a spoiler sitting on their own sheet.
   *
   * **Each row carries its own index**, because every edit to this list is by index and the list a
   * player holds is shorter than the one on the document. An index taken off the filtered copy
   * would have been an edit to the wrong row the first time anybody had a sleeping row above an
   * awake one.
   *
   * **And an unidentified item shows none of them at all.** A row reading *a plain silver ring*
   * with two named powers underneath has told the table it is an artifact, which is most of what
   * `identified` is for. `secret` already draws that line for the name, the printed rule and the
   * price; a power is on the far side of it too.
   *
   * Derived per client, like `shownName`, because each browser answers for the user sitting at it.
   */
  get shownTriggers() {
    if (this.secret) return [];
    const rows = (this.triggers ?? []).map((row, index) => ({ ...row, index }));
    return game.user?.isGM ? rows : rows.filter(row => !row.hidden);
  }

  /**
   * **Is this item's nature hidden from the person looking right now?**
   *
   * The companion to `shownName`, and a separate getter because the name is not the whole tell:
   * a row reading *a dark bottle* beside *Poisoned 3 (2), resist Might 9* has identified itself,
   * and so has one reading *an old sword* beside **3000 g**. So the printed rule and the price go
   * with the name, and weight does not -- you can tell what a thing weighs by picking it up.
   */
  get secret() {
    return !this.identified && !game.user?.isGM;
  }

  /** Is this a ritual recipe? The same shape of question as `cursed`. */
  get isRecipe() {
    return !!this.ritual;
  }

  /** Resolve the physical item to its named working even if a player renamed the item. */
  get ritualChallenge() {
    const entry = CARDRPG.injuryCategories[this.ritual] ?? CARDRPG.lesserRituals[this.ritual];
    if (!entry?.ritual) return null;
    return {
      name: entry.ritual,
      lifts: this.ritual,
      needsName: !!entry.needsName,
      /* Whether it is one of the four that touch something permanent, which is the only place a
       * caller needs to tell them apart: the cap and the one-per-category rule are about those. */
      permanent: Object.hasOwn(CARDRPG.injuryCategories, this.ritual)
    };
  }


  /**
   * Armor this slate actually gives, after anything that has eaten it. Printed `armor` stays what
   * the item IS, so repairing is a reset of `corroded` to 0 rather than guesswork about what the
   * number used to be.
   */
  get armorNow() {
    return Math.max(0, (this.armor ?? 0) - (this.corroded ?? 0));
  }

  /**
   * What this item actually strikes for, after anything that has battered it.
   *
   * The twin of `armorNow` and deliberately shaped like it: printed stays printed, the loss is its
   * own number, and the floor is 0 rather than a negative. A line this item does not have returns
   * `null`, which is the answer `verbs[verb].value` gives and what every caller already tests for
   * -- so this can stand in for the raw read without a second kind of nothing.
   *
   * `blunted` is read for every verb that delivers a value, which in practice is `strike` and
   * `cast`: those are what `resolveAttack` is called with. It is not subtracted from a potion's
   * `use`, because nothing blunts a potion and a shared field with a per-verb exception list would
   * be a rule in two places.
   */
  valueFor(verb) {
    const printed = this.verbs?.[verb]?.value;
    if (printed === null || printed === undefined) return null;
    return verb === "strike" || verb === "cast"
      ? Math.max(0, printed - (this.blunted ?? 0))
      : printed;
  }

  /** Is anything on this item waiting for a repair? */
  get needsRepair() {
    return (this.corroded ?? 0) > 0 || (this.blunted ?? 0) > 0 || !!this.broken;
  }

  /** Which verbs this item can actually serve. */
  get availableVerbs() {
    return Object.entries(this.verbs)
      .filter(([, line]) => line.value !== null || line.text)
      .map(([verb]) => verb);
  }

  /** Every slot this could go in, default first. */
  get allowedSlots() {
    return [this.slot, ...this.fits].filter((s, i, all) => all.indexOf(s) === i);
  }

  /** The slot it occupies now, or null when it is not equipped at all. */
  get equippedSlot() {
    if (!this.equipped) return null;
    return this.allowedSlots.includes(this.equippedTo) ? this.equippedTo : this.slot;
  }

  /** A two-hander is only two-handed while it is in the hands. Slung, it is one object on a back. */
  get isTwoHanded() {
    return this.equippedSlot === "hands" && this.hands === 2;
  }

  /**
   * **Whether this item lets its wearer cast with both hands full.**
   *
   * Two items say so in prose and said it nowhere a resolver could read: the *Ring of the Open
   * Hand* at six hundred gold and the cursed *Ring of Open Hands* that came out of the same
   * workshop. Matching the sentence would have been a second copy of the rule, and the sentence is
   * for the player, so the flag sits beside it.
   */
  get castsFreehanded() {
    return !!this.freehandCast;
  }
}

/* -------------------------------------------- */
/*  Feature slate                               */
/* -------------------------------------------- */

export class FeatureSlateData extends SlateData {
  static defineSchema() {
    return {
      ...lentFields(),
      /*
       * **Which node keeps this slate on the sheet, if one does.**  **[RULED 2026-12-27]**
       *
       * An Obedience, a god's gift and the Tactic are slates, so what changes a card is something
       * the player can read. They are kept rather than given: the node is the source and the
       * slate its face, so `syncProjectedSlates` in graph.mjs makes it while the node is owned and
       * takes it back when the node goes, the way `lentBy` takes back what an object lent. The value
       * is `<node id>:<obedience|gift|tactic>`; a slate the GM made by hand has none and is left be.
       */
      grantedBy: new fields.StringField({ required: false, blank: true, initial: "" }),
      /* **The rule the engine reads off this slate** (`CARDRPG.slateRules`, read by `ruleSlate`). */
      rule: pick(CARDRPG.slateRules),
      text: new fields.StringField({ required: false, blank: true, initial: "" }),
      group: groupField(),
      /* [BUILT 2026-12-27] One more from a group, in one action (extended-group.mjs). */
      extendedGroup: extendedGroupField(),
      /*
       * **And what it does to the people around whoever has it.**  **[BUILT 2026-12-03]**
       *
       * The second home for the field the item slate also carries, and the note that kept it off
       * this model for a day was right on its own terms -- *one call, and no content asks for it* --
       * until content asked. What content asked for was a distinction, not a move: an aura that
       * **takes in the man holding the thing** is a fact about him rather than about the thing, so
       * the *Marshal's Field Colours* lends this feature instead of radiating on its own. The long
       * note on `ItemSlateData.aura` states the rule and names the pieces on either side of it.
       *
       * The engine needed nothing: `aurasReaching` walks every slate a figure has and gates on
       * `slateCounts`, which says *a feature is simply true*. `reclaim` is what ends it, because a
       * lent feature goes back when the object is put down.
       *
       * **A spell cannot carry one, and that is a ruling rather than an omission.** `slateCounts`
       * answers false for every spell -- *a spell does its work when cast* -- so a working that
       * wants to surround its caster has to **grant** something that stands. A card cannot carry
       * one either, for the same reason said twice: a card resolves and goes to the discard. Both
       * reach an aura through this field, the way the colours do.
       */
      aura: auraField(),


      /*
       * **[RETIRED 2026-11-12] `adapts` is gone with *Adapted*.**
       *
       * It held the name of the one injury a feature switched off, and it was the only field in
       * the game that pointed at another slate: no amount of negative `grants` can express *ignore
       * that other thing*. A prune removes the injury instead (leveling 4), so nothing needs to
       * name one any more and the five readers of an injury's numbers stopped having a question to
       * ask. Removing a field is a migration on any world that stored one, and this one stored a
       * name on exactly one feature nobody can own now.
       */
      ...drainFields(),

      /**
       * **Where it was taught, and at what rank.**
       *
       * These are a spell's two fields and a feature has them for the same reason a spell does: a
       * school teaches, and what it teaches is not always a formula. All seven of Tattoo Magic's
       * teachings are ink, and Asceticism's ladder ends in two renunciations -- none of them is
       * ever prepared, so by the law none of them is a spell.
       *
       * `strength` is a **rank**, not a cost. On a spell it is both, because the rank is what the
       * slot budget spends; a feature has no budget to spend, so what is left is the school's
       * ladder -- which the menu still sorts by, and which is what the GM prices the thing at.
       * Zero for a feature no school taught, which is most of them.
       */
      source: new fields.StringField({ required: false, blank: true, initial: "" }),
      strength: new fields.NumberField({
        required: true, integer: true, min: 0, max: 5, initial: 0
      }),

      /**
       * A numeric bonus to one verb. This is what makes Strong computable rather than prose, and
       * it is the thing a bonus group caps: one bonus per group per action.
       */
      /*
       * **The copy that was missing `approach` for the life of the project**, which is why there
       * is a factory at all: it was declared on the item sixty lines up and not here, the reader
       * was pointed at the item's, and step 3 of every skill check returned 0 twice over. The
       * whole account is over `bonusField`, where a widening is now an argument rather than an
       * edition somebody has to remember to make in two places.
       *
       * `requiresTag` reads the item in hand and not the feature: Strong wants a Heavy weapon.
       */
      bonus: bonusField({ skill: true, ranged: true }),

      /**
       * What this feature does to the armour it is worn with, read in `prepareDerivedData`.
       *
       * `doubleWhenOverloaded` is the Ironclad's Signature and the only thing in the game that
       * WANTS you over the carry limit. Both halves of it were already derived -- the armour total
       * and the encumbrance tier -- so this is a line rather than a mechanism, which is what makes
       * it the cheapest of Way of Strength's twelve to build.
       */
      armor: new fields.SchemaField({
        doubleWhenOverloaded: new fields.BooleanField({ initial: false })
      }),

      /**
       * Advantage this feature grants on an attack, read by `advantageFor` in resolve.mjs.
       *
       * `vsOpening` is the one case the card-level `when` clause cannot express. That clause names
       * **one** opening on purpose (cards.mjs explains why: one card, one combo, no interaction
       * table), and a build whose entire claim is *I hit whatever you set up* needs any of them.
       * Openings have been a computed list in config since conditions were written and nothing read
       * it at the feature level -- which is why the Thief's Signature had nowhere to live.
       */
      advantage: new fields.SchemaField({
        vsOpening: new fields.BooleanField({ initial: false })
      }),
      /**
       * **A Wound you deal to a creature confuses its kind.**  **[RULED 2026-12-13]** The
       * Executioner's *Cleave to the Bone*: one Confusion into the kind's deck, which leaves once
       * drawn. `confuseTheKind` in resolve.mjs reads it.
       */
      woundsConfuse: new fields.BooleanField({ initial: false }),

      /**
       * **One intruder card fewer, which is what being hard to frighten is here.**
       * **[BUILT 2026-12-05]**
       *
       * Morale is the one traditional stat this game answers with **cards** rather than a number.
       * Fear, Doubt, Rage, Compulsion and Confusion are dealt into your decks (core-rules 8), so
       * *steady* means taking fewer of them, and the only honest place for that is where they are
       * dealt. `steeledAgainst` in grants.mjs is the sum, and the three routines that deal an
       * intruder by an amount all ask it through one helper.
       *
       * **One card per slate, with no count field.** A number would be the dial to argue about and
       * the content rule is scarcity, the way it is for stamina: one slate per kind. What a second
       * one would be worth is a measurement nobody has made.
       *
       * **It names the kind and not a condition, and the difference is the mechanism.** *Steady*
       * says *you don't become Dazed* -- a **condition**, refused in prose that no reader has ever
       * read. This is the other family: a card dealt into a deck, which the engine can refuse
       * because it is the engine that puts it there. Giving *Steady* a reader is the same shape of
       * job and a different field, and it is still open.
       *
       * **Not a saving throw, deliberately.** Presence's passive is already printed as *not being
       * cowed* (skill-rules 2) and `resolveFear` offers no save at all, so a Fear save is the other
       * way to answer this -- and it would change a number four published scenarios already
       * measure (`AA`-`AD` in combat_sim.py). A feature is opt-in content; a save is a rule for
       * everybody, and this project measures those first.
       */
      steels: pick(["fear", "doubt", "rage", "compulsion", "confusion"]),

      /**
       * **A weak fate card that reads as a plain one, for whoever holds this.**
       * **[BUILT 2026-12-05]**
       *
       * core-rules 6 has carried this as a note since the fate deck was written -- *later idea:
       * some features or level-ups replace weak fate cards with better ones* -- and it is the first
       * per-character **luck** in the game: twenty cards everybody owns and nothing has ever varied
       * them. Measured first ([../../../sim/analysis-2026-12-05.md](../../../sim/analysis-2026-12-05.md)):
       * swapping the **-2** is worth +0.3 / +2.8 / +4.5 / +3.1 win rate on the four published
       * encounters, which is a point of stamina almost row for row.
       *
       * **It is a printed VALUE and not a card key, and that is the ruling rather than a shortcut.**
       * The deck's other weak card is the Miss, which is worth nearly twice as much -- and a third
       * of what it is worth is its **reshuffle**, because a cycle ends when the Miss or the Critical
       * is drawn and that makes the Miss land 7.16% of the time against the -2's 4.76%. A field
       * keyed on a value cannot reach the Miss, whose printed value is 0 and whose whole behaviour
       * is `special`, so the one swap this field can express is the one whose worth does not depend
       * on the reshuffle at all. That is deliberate: see the two refusals below.
       *
       * **Exactly this value, not this-or-worse.** One card was priced, so one card is softened. A
       * feature softening the -1s would reach four cards and is a different measurement.
       *
       * **Derived, never written into the deck.** The obvious build is the Hex's, inverted -- a Hex
       * shuffles real Miss cards in through `addFateCards` when it lands -- and it is wrong here for
       * the reason `prepareDerivedData` already gives for a tattoo's permanent condition: *a
       * feature's permanent condition is derived rather than applied*, and nothing in this system
       * applies anything at grant time. Deriving it also means a **prune** gives the -2 its teeth
       * back, no world needs migrating, and the deck a player counts is the deck they have.
       *
       * **And it leaves core-rules 6's `2/k` readout alone**, which is the other half of why the -2
       * is the card to build. The sentence is true *because exactly one Miss and one Critical sit in
       * the deck between reshuffles*; the -2 is neither, it stays physically in the deck, and the
       * cadence measures 14.3 reshuffles per 100 draws with the feature and without it. A swapped
       * Miss would move that number to 9.5 and the readout with it.
       */
      fate: new fields.SchemaField({
        softens: new fields.NumberField({
          required: false, integer: true, nullable: true, initial: null
        })
      }),

      /**
       * Flat traits the derived stats read. These are NOT bonus-grouped: a group caps bonuses to
       * one action, while these change a standing number (core-rules 4, 5).
       */
      grants: new fields.SchemaField({
        health: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        /* A price as often as a reward: *Quick* pays a point of it for a card of hand size, the
         * trade the Executioner run's node makes (leveling.md 4, ruled 2026-12-12). */
        stamina: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        handSize: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        skillHandSize: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        carry: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        spellSlots: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        /*
         * **Flat armour, which had no home anywhere.** A worn item's `armor` is a number and this
         * `armor` schema above is `doubleWhenOverloaded` and nothing else -- so a feature or a
         * formula that simply makes you harder to hurt had nowhere to say so, and three of the
         * Graven line said it in prose. It is a grant and not a bonus because it changes a
         * standing number rather than one action (core-rules 4, 5).
         */
        armor: new fields.NumberField({ required: true, integer: true, initial: 0 })
      }),
      /* [RULED 2026-12-27] Conditions this feature keeps off you (Immune): *The Whole Skin* and
       * Burning. A feature is simply true, so the immunity is too. */
      immune: new fields.ArrayField(new fields.StringField({ blank: false })),

      /**
       * **What it does beyond a standing number**, in the one vocabulary the game has for that.
       *
       * A feature could grant and it could bonus, and it could do neither of those things at all:
       * *Graven Strength* puts ink in your skin, and the +2 Strike it gives rides on the `graven`
       * condition that ink is. Without a step a feature had no way to apply one, which is why the
       * Graven line sat among the spells -- a spell has a step, and a tattoo needed what a step
       * does rather than anything a spell does.
       *
       * It is the same `stepField()` a spell's effect uses. The law's point is that the three
       * subtypes are one vocabulary with three gates, and a step is not about a gate.
       */
      effect: stepField(),

      description: new fields.HTMLField()
    };
  }

  /** Passive or active is the pricing dial: a passive feature is simply true. */
  get isPassive() {
    return !this.isActive;
  }
}

/* -------------------------------------------- */
/*  Injury slate                                */
/* -------------------------------------------- */

/**
 * **An injury is a feature you did not choose.**
 *
 * It extends the feature slate rather than standing beside it, and that inheritance is the whole
 * argument for building it this way: every one of the six injuries in ideas.md says what it does
 * in a field a feature already had. *Lost eye* is a negative `bonus.range`. *Lost hand* is a
 * negative `grants`. *Shattered nerves* is a blocked reaction. *Bad leg* is a step. Nothing here
 * is a new mechanism -- though one of the fields turned out to have no reader, which is its own
 * note on `rangeOnLine` in data/actors.mjs.
 *
 * What it adds is the three things a feature cannot say:
 *
 * 1. `category` -- so a ritual can name it, and so the cap can count it.
 * 2. `healsIn` -- days of rest, or 0 for permanent. The *lasting* injury from the same fate draw
 *    is not a different mechanism, it is this number.
 * 3. `blocksReactions` -- which only worn gear had, because only worn gear could take one away.
 *
 * **It is not a condition, and that is deliberate.** A condition carries a duration and can be
 * Shaken Off (core-rules 7); a permanent condition would be a duration field that lies and a
 * Shake Off that has to be special-cased. Nothing here needs special-casing: a slate is simply
 * true, which is what permanent means in the vocabulary this game already has.
 */
/* -------------------------------------------- */
/*  Secret slate                                */
/* -------------------------------------------- */

/**
 * **A secret the party holds about somebody.**  **[RULED 2026-12-13]**
 *
 * skill-rules 5: a secret is a slate the players collect, played during a check against the person
 * it is about for **advantage**, and then **spent** -- once revealed it is no longer leverage. So it
 * has three things to say and no more: who it is about, what it is, and whether it has been used.
 *
 * Only the players' kind is a slate. A secret an NPC holds against a player is the GM's (skill-rules
 * 5, *Secrets against the players*) and the player must not read it, which is the one thing a slate
 * on their own sheet cannot promise; it stays in the GM's notes, where the sheet's Notes tab has
 * kept *what NPCs know* since it was written.
 *
 * **Spent, not deleted.** The rule says the NPC remembers, and a spent slate is the record of who
 * was leaned on and with what. The player can still delete it.
 */
export class SecretSlateData extends SlateData {
  static defineSchema() {
    return {
      shared: new fields.BooleanField({ initial: false }),
      /* Who it is about: the person a check must be against for it to be played. A name and not
       * an actor link, because most of the people worth knowing something about are never on a
       * scene. */
      about: new fields.StringField({ required: true, blank: true, initial: "" }),
      /* What it is, in one line: the thing the sheet and the check both show. */
      text: new fields.StringField({ required: false, blank: true, initial: "" }),
      spent: new fields.BooleanField({ initial: false }),
      description: new fields.HTMLField()
    };
  }

  /** A secret has no ability to drain; spent is the only way it is used up. */
  get allSpent() {
    return !!this.spent;
  }
}

export class InjurySlateData extends FeatureSlateData {
  static defineSchema() {
    return {
      ...super.defineSchema(),

      /**
       * Which of the five kinds this is, and therefore which ritual lifts it (config.mjs).
       *
       * Required and not blank, because an injury no ritual can name is the one thing this field
       * exists to prevent -- and `obligation` is a real answer, not the absence of one.
       */
      category: oneOf(CARDRPG.injuryCategories, { initial: "maiming", blank: false }),

      /**
       * Days of rest that heal it, or **0 for permanent**.
       *
       * The fate draw on falling Unconscious has three outcomes and this is the field that tells
       * two of them apart (core-rules 8): a Miss leaves a 0 and a -2 or -1 leaves a count of
       * days. One number rather than two subtypes, because a lasting injury and a permanent one
       * do the same thing to a character for as long as they last.
       */
      healsIn: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /**
       * Reactions this injury switches off, the same SetField worn gear uses.
       *
       * It is here and not on the feature slate because of what the two mean: a feature is
       * something you can do, and the things that take a reaction away are the things done TO
       * you -- a condition, Plate, and now this. *Shattered nerves* is the first of them that is
       * neither temporary nor removable by taking it off.
       */
      blocksReactions: new fields.SetField(
        oneOf(CARDRPG.reactions)
      ),

      /**
       * Whether the block is only for the opening round.
       *
       * ideas.md wrote *"blocks reactions on your first turn of each combat"* and the engine knows
       * **rounds**, not per-character firsts, so this reads round 1. The difference is a half-turn
       * for whoever acts late in the order, and naming the round is worth more than hiding that:
       * a rule the engine can enforce beats a rule that reads better and has to be remembered.
       */
      firstRoundOnly: new fields.BooleanField({ initial: false }),

      /**
       * **What an injury takes, which is `grants` pointed the other way.**
       *
       * A negative `grants` already covers the five standing numbers a feature can raise, so
       * *Lost hand* takes its carry that way and needs nothing here. These two are the numbers
       * `grants` has no key for, because until now nothing could lower them:
       *
       * - `move` comes off every Move value you play, which `movePlayed` already computes for
       *   Frozen. It joins that number rather than adding a second one, and so inherits its
       *   rule: **the highest applies, they do not add.** A bad leg and a frozen one are one bad
       *   leg, which is both the simpler sentence and the kinder one.
       * - `handSlots` comes off the capacity of the hands slot. Only the hands, because that is
       *   the only slot an injury can close -- a belt does not care whether you have a hand, and
       *   a back even less.
       *
       * **Not expressed as a condition with no duration.** That was the other way to build all of
       * this and it is a worse one: a condition carries a duration and can be Shaken Off
       * (core-rules 7), so a permanent one is a duration that lies next to a Shake Off that has
       * to be told to refuse. A slate is simply true, and that is already what permanent means.
       */
      takes: new fields.SchemaField({
        move: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        handSlots: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        /* [RULED 2026-12-26] *Lost Fingers*: no item of the Tool group helps your checks
         * (challenges/selection.mjs `toolless`). */
        tools: new fields.BooleanField({ required: true, initial: false }),
        /**
         * **Permanent Miss cards in your fate deck**, which is what a Hex is (core-rules 8).
         *
         * Not a new mechanism: `resolveHex` deals these already, built on `addFateCards`, which
         * has dealt them since the deck existed. What this field adds is that the slate now
         * *remembers* them, so lifting the injury can take back exactly what applying it dealt.
         *
         * It is also the most expensive thing an injury can carry, and the number is known:
         * **-3.5 win rate per card** against the published encounters, measured 2026-11-08.
         * One is five Wounds. Two should be a story the whole table remembers.
         */
        fateMiss: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      /**
       * **Intruder cards this injury owns**, and the answer to a question equipment.md asks.
       *
       * equipment.md 11 carries an `[OPEN]`: *"Nothing in the engine enforces a curse. `curse` is
       * a string and `identified` a boolean, and both are honest records the GM reads... or it is
       * a text obligation after all."* This is the enforcement. A curse whose obligation is a
       * **card in your deck** enforces itself, because the engine already moves the card: the
       * Blade of the Eager Hand's *"you must Strike the nearest living creature every turn, ally
       * or not"* is `applyRage`'s rule word for word, written in prose two months earlier.
       *
       * It is also what makes a permanent condition **dynamic** rather than a flat penalty. A
       * negative number on a slate is the same every round; a card that comes up when the deck
       * decides is the thing the intruder table was built for, and an injury is how one stops
       * leaving. The escalation reads in one line: **a card that keeps coming back is a slate,
       * and the slate is what a ritual can name.**
       *
       * `kind` has no `choices`, deliberately. The list lives in `INTRUDERS` in decks.mjs, and a
       * data model that imported it would reach a module full of Foundry globals from the one
       * layer that must not need them. The validator checks every kind against that table
       * instead, which is this project's answer to content pointed at a value that does not
       * exist -- and the check is the better place for it, because it can also refuse a kind
       * whose deck makes no sense for a person.
       */
      intruder: new fields.SchemaField({
        kind: new fields.StringField({ required: false, blank: true, initial: "" }),
        amount: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      /**
       * **What it cost to get, in the GM's own words.** An injury that nobody can tell the story
       * of is a penalty, and the one thing ideas.md asks of this list is that it *"becomes part of
       * the character"*. Free text, because what hit you is fiction.
       */
      cause: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** Permanent, or merely lasting? Zero days of rest is what permanent means here. */
  get permanent() {
    return this.healsIn === 0;
  }

  /** The ritual that lifts this kind, or null for an obligation -- which lifts for nobody. */
  get liftedBy() {
    return CARDRPG.injuryCategories[this.category]?.ritual ?? null;
  }

  /** The prepared remedy sets the stages and the cost. */
  get ritual() {
    const cat = CARDRPG.injuryCategories[this.category];
    if (!cat?.ritual) return null;
    return {
      name: cat.ritual,
      needsName: !!cat.needsName
    };
  }
}
