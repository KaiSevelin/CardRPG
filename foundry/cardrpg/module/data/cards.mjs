/**
 * Card data models -- Foundry Cards.
 *
 * A card lives in a deck: shuffled, drawn, played, discarded (core-rules 1). Faces render from
 * this data, never from a stored image, because conditions switch individual icons off at runtime
 * (core-rules 10, Blocked icons).
 */

import { CARDRPG } from "../config.mjs";
import { ratingsField } from "../challenges/models.mjs";
import { fields, pick, oneOf, bonusField } from "./fields.mjs";

/* -------------------------------------------- */
/*  A step                                      */
/* -------------------------------------------- */

/**
 * One icon with its number. Both action-card halves and NPC sequences are ordered lists of these.
 *
 * `mod` is a SIGNED number and means a modifier (+1). `param` is a BARE number and means a
 * parameter (Move 3, Range 4). That distinction is the whole numeric convention on a face
 * (card-layout 1.3), so the schema keeps the two apart rather than relying on a renderer.
 */
/*
 * Exported, because a spell slate's effect is the same shape as a card step: a verb line that may
 * also carry a condition. Writing it twice would let the two drift, and the condition fields are
 * exactly the part that must not.
 */
export function stepField() {
  return new fields.SchemaField({
    verb: pick(CARDRPG.verbs, CARDRPG.effects),
    mod: new fields.NumberField({ integer: true, nullable: true, initial: null }),
    param: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    noDamage: new fields.BooleanField({ initial: false }),
    damageFromConditions: new fields.BooleanField({ initial: false }),
    /* **A pact: the caster names a minor god, whose terms replace the step's bonus.**
     * [RULED 2026-12-13] See `MINOR_GODS`. */
    pact: new fields.BooleanField({ required: false, initial: false }),
    range: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    area: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * **Forced movement, as one signed number.**  [BUILT 2026-11-16]
     *
     * core-rules 11 has written the rule out for a long time and nothing could express it: *a
     * push, a pull or a throw moves a figure a stated number of squares in a straight line*, the
     * mover does not choose the path and the moved does not spend Move. Three words, one mechanic,
     * so one field -- **positive pushes away from whoever played the step and negative pulls
     * toward them.** The sign is the direction for the same reason `mod`'s is: two fields that
     * must never both be set are a rule nobody enforces.
     *
     * It is not how FAR a figure ends up. *Undertow* moves everything in its area *1 square you
     * choose*, which is a judgement about the map and stays prose -- the card's own description
     * says so. This field is for movement along a fixed line, such as Shield Bash's push of two.
     */
    shove: new fields.NumberField({ integer: true, nullable: true, initial: null }),
    /* [RULED 2026-12-26] +N damage for each of the attacker's allies adjacent to the target, the
     * attacker not counted: *Swarm*. Read per target in `resolveAttack`. */
    perAdjacentAlly: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * **Rage N, dealt on contact.**  **[RULED 2026-12-13]** A creature with `enrage` plays *Goad*,
     * whose Strike puts Rage into the target's discard when it connects (core-rules 8). No save:
     * Rattle and Fear take none either, and the card coming round at a moment nobody chose is
     * the price.
     */
    rage: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * **`signature` means *the creature's own condition*, filled in at resolve time.**
     * **[BUILT 2026-12-01]**
     *
     * A step that sets it carries no `condition` of its own: `signatureStep` reads the acting
     * creature's `system.signature` and substitutes the condition, its intensity and its duration,
     * which is core-rules 9's split -- *a card is a shape and the creature supplies the numbers*.
     * What the step keeps is the part that is the card's: `resist`, `dc`, and whether the condition
     * rides on a verb or IS the action.
     *
     * Declared here because a content field this schema does not have is **dropped, not rejected**,
     * which is the silence the step-key sweep in the validator exists to break.
     */
    signature: new fields.BooleanField({ required: false, initial: false }),
    areaKind: pick(["blast", "aimed"]),
    /*
     * How much of the target's armour this step goes straight through.
     *
     * The same number `verbLine` carries, one level down: there it is a property of the WEAPON
     * (a crossbow finds a gap in plate) and here it is a property of the SHOT (so do Bodkin
     * Points, fired from a weapon that does not). They add, because a bodkin on a crossbow is
     * both things at once, and both come off armour and never off Block (core-rules 5).
     */
    ignores: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * A condition this step puts on its target (core-rules 7).
     *
     * `condition` names it and `duration` says for how long. `resist` and `dc` are what the target
     * saves against, and they are what decides HOW it lands:
     *
     * - with `resist`, the condition IS the action and the target makes a saving throw;
     * - without it, the condition rides on an attack and lands when the attack does.
     *
     * `lesser` overrides the default partial result, which is half the duration, and
     * `lesserDuration` is the number beside its name.
     */
    condition: pick(CARDRPG.conditions),
    duration: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    /*
     * **How long after this turn the step waits before it happens.** `duration` says how long an
     * effect lasts; this says when it starts.
     *
     * Three steps said it in prose -- *at the start of your second turn after*, *at the start of
     * your third turn after this* -- and a delayed effect that the engine cannot see is one the
     * table forgets, because the card is back in the discard by the time it matters.
     */
    delay: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
    /*
     * **When this step may be played at all**, which is a different question from what it does.
     *
     * Thirty-two steps carried this in prose and the engine could not read any of it: nine said
     * `permanent:`, nine `reaction:`, seven `ritual:`, four `out of combat:`, two `Burn N`, one
     * `before a fight`. A ritual played in the middle of a fight is not a rules argument the
     * software should leave to the table when the card already says so.
     *
     * `permanent` is the odd one and the reason this is not just a boolean: nine steps beginning
     * *permanent: +1 armour* are not steps at all. They are passive grants wearing a step's
     * clothes, and naming the timing is what makes that visible.
     */
    timing: pick(CARDRPG.timings),
    /*
     * **How often it may be played at all.** Three steps say *Once a day* or *Once per pact per
     * fight*, and a limit the engine cannot read is a limit the table forgets at the exact moment
     * it matters, which is the second time somebody wants to use it.
     */
    /*
     * **Ground this step leaves behind**, which seven steps carried in prose because nothing in
     * this system owned map state.
     *
     * `shape` is where it goes and `effects` is what it does, as a ticked list because several
     * cards name two or three properties at once: *difficult ground, cover, and 2 damage at the
     * start of your turn* is one zone, not three. `damage` is what standing in it costs per turn,
     * and the condition a zone applies is the step's own `condition` and `intensity` -- a Standing
     * Flood makes everything in it Wet (2), and Wet is a condition the game already has.
     *
     * The step's `duration` says how long the ground lasts, and `area` or `range` how big it is.
     * Nothing here PLACES it: where a three-square line goes is a judgement about the map, and the
     * one thing worse than no automation is automation that puts a wall through the party.
     */
    ground: new fields.SchemaField({
      shape: pick(CARDRPG.groundShapes),
      effects: new fields.ArrayField(oneOf(CARDRPG.groundEffects)),
      // On cancellation, place the ground on the target's square through the caster's next turn start.
      onCancel: pick(CARDRPG.conditions),
      damage: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
      /*
       * **Whether a trap springs once or stays a trap.**  **[BUILT 2026-12-01]**
       *
       * The two cards that place one say opposite things and the engine read them the same way.
       * *Set* is *an adjacent square; **the first** enemy to enter takes your Strike value*, and
       * *Spoil the Ground* is *one square within reach is a trap now, **and stays** one*. Springing
       * deleted the zone either way, so *stays* was a word with nothing behind it.
       *
       * `true` by default, because that is what a trap usually is and what every zone in the game
       * already was -- so the only card that moves is the one whose own text asked to.
       */
      once: new fields.BooleanField({ required: false, initial: true }),
      /*
       * **The ground is made of the caster's element.**  **[RULED 2026-12-13]** The element's
       * condition rides the zone (`elementStep`, resolve.mjs); a caster with no element lays the
       * ground and nothing more.
       */
      ofElement: new fields.BooleanField({ required: false, initial: false }),
      /*
       * **The ground stands until the caster's next turn.**  **[RULED 2026-12-30]** A round is
       * the wrong clock for a wall: cast late in the order, a one-round wall was gone before the
       * enemies who act ahead of you ever met it. This is the clock `onCancel` already keeps,
       * the start of the caster's own next turn.
       */
      untilNextTurn: new fields.BooleanField({ required: false, initial: false }),

      /*
       * **What the trap does to you if it CATCHES you.**  **[BUILT 2026-12-03]**
       *
       * The third thing a square can do to a figure, and the one the other two could not say.
       *
       *  - `condition` one level up is what the square **is**: gas, fire, a bog. It is renewed by
       *    standing there and no saving throw avoids it, because you cannot dodge the floor.
       *  - `damage` is what the trap costs, and it is the thing the save answers.
       *  - **this** is what the trap does when the save fails -- a snare closing on an ankle, a
       *    stone that takes the words out of your mouth. Once, on a failure, and never on a
       *    Partial, which is exactly where the trap deck's own riders land.
       *
       * Without it a snare was inexpressible: written as the square's `condition` it caught
       * everybody who walked past whatever they drew, and written as damage it did not hold
       * anybody at all. The deck could say it -- *Caught by the Ankle* is a face -- but only for a
       * trap nobody authored, which is the deck's whole purpose and the opposite of a snare you
       * bought in a market.
       */
      /*
       * **`pick` and not `oneOf`**, because almost no step has one and a blank has to be legal.
       * `oneOf` with no initial is the field that rejects its own default -- the fault `oneOf`'s
       * own note describes, found once by a binary search through document creation -- and the
       * step's `condition` one level up has said `pick` for the same reason since it was written.
       */
      catches: pick(CARDRPG.conditions),

      /*
       * **How far the going-off reaches, which is not how big the trigger is.**
       * **[BUILT 2026-12-04]**
       *
       * The shape above is the **trigger**: the squares that set the thing off. This is the
       * **effect**, as a radius around whoever set it off -- `0` is them alone and `1` is the
       * three-by-three block they are standing in.
       *
       * Until the two could differ they were one number, and the number was forced by the
       * geometry: `adjacent` was the only footprint that placed itself without asking a person to
       * draw it, so every trap in the catalogue had a three-square trigger whether or not it was a
       * three-square thing. A bear trap is one square to tread on and one ankle; a jar of gas is
       * one square to tread on and nine squares of gas. Same field before today, and both wrong.
       */
      burst: new fields.NumberField({ required: false, integer: true, min: 0, initial: 0 }),

      /*
       * **How far it can be thrown, in squares along the facing.**  **[BUILT 2026-12-04]**
       *
       * `0` is the default and it means *set it where you stand*, which is what every placement did
       * yesterday: the geometry knows one point, the token's own square, so a pot went on the floor
       * at your feet and the price was standing in your own gas until you moved.
       *
       * **Aimed by the facing rather than by a target**, which is the one decision in this field.
       * The thrown weapons in this game pick a FIGURE -- a Firepot is a Blast at range 3 and
       * `areaTargets` centres it on whoever was selected -- and a trap is the opposite case: the
       * square you want is the doorway nobody is standing in yet. A facing answers that and a
       * target cannot, it is already how the *Snare Line* is aimed, and turning a token is free.
       *
       * Nothing stops a figure throwing one at their own feet: the facing offset is applied to
       * whatever the thrower's square is, so `range` is a maximum the content sets rather than a
       * distance the player has to use.
       */
      range: new fields.NumberField({ required: false, integer: true, min: 0, initial: 0 })
    }),
    /*
     * **Who this step is for**, which twenty-nine steps carried in prose.
     *
     * Blank means one enemy, because that is what every card in the game has always meant by
     * saying nothing -- a step was a Strike before it was anything else. What the field buys is
     * that a blessing stops looking like an attack: the engine can offer the right tokens, and a
     * card that heals every ally within 2 can say so in a form something reads.
     *
     * There is deliberately no field for WHAT the ally gets. Nine steps want one and want eight
     * different values between them, which is one per card -- an enum that size is a free-text
     * special in disguise, so the grant stays prose and the targeting does not.
     */
    targets: pick(CARDRPG.targets),
    /*
     * **A bonus this step's condition carries**, in the shape an item and a feature already use.
     *
     * It is here rather than on a spell slate because a bonus a spell gives should be a thing you
     * can SEE: the Graven line was a standing, invisible, unremovable +2 on the sheet, and nothing
     * on the token said so. Applied as a condition it shows, it has a duration, and it comes off
     * however that condition comes off.
     *
     * The payload rides on the condition instance rather than on the condition's config, because
     * each tattoo grants a different one -- +2 Strike with Heavy items is not +2 Strike, and both
     * are Graven.
     */
    bonus: bonusField(),
    /*
     * **`oncePer` was retired here.**  **[RULED 2026-11-24]**
     *
     * Three steps carried it and **no rule ever read it**, which a sweep for unread fields found.
     * The three were not one case:
     *
     * - *The Bargain* is an automatic **reaction** and printed *once per pact per fight*. A spell
     *   reaction spends by draining the slate, and since 2026-11-24 a drained spell comes back on
     *   a **long rest** -- which is the only rule for a spell, by ruling. So the field was not
     *   merely unread on that card, it contradicted the engine.
     * - the two Household **rituals** printed *once a day*. A ritual is never prepared and never
     *   cast, so nothing in the engine resolves one at all: challenges are run at the table. Their
     *   limit is the GM's and always was, so it belongs in the text the GM reads -- which is where
     *   it is now.
     *
     * A field that cannot be read for two of its three users and is wrong for the third is not a
     * field. `CARDRPG.limits` went with it.
     */
    /*
     * **What this step goes straight through.** `ignores` above is a NUMBER of armour points, which
     * is the ordinary case -- a bodkin finds a gap. These three are all of it, and Block and cover
     * are not armour: core-rules 5 is explicit that `ignores` comes off armour and never off Block,
     * so each needs saying separately or the engine subtracts the wrong thing.
     *
     * All three are read by the resolver. Two of them were not, for a while, and the content had
     * already started using them: *Open the Vein* set `ignoresBlock` and said in its own
     * description that it goes round a shield, while in play it went through one like anything
     * else. A declared field nothing reads is prose that costs a schema entry.
     */
    ignoresArmour: new fields.BooleanField({ initial: false }),
    ignoresBlock: new fields.BooleanField({ initial: false }),
    ignoresCover: new fields.BooleanField({ initial: false }),
    /*
     * **A Read: how many cards, and whose deck.**  (core-rules 6)  **[WIRED 2026-11-22]**
     *
     * `readDeck` named whose deck for a fortnight with nothing reading it, and the two cards whose
     * Read was the whole action wrote `verb: "foresee"` beside it -- which is a **different
     * keyword**. Foresee looks at an NPC type's intent card; Read looks at the top of a fate deck
     * and puts the cards back in any order. So those two formulas revealed an enemy's intent
     * instead, their `param` was ignored, and both declared `needs: []`.
     *
     * Two fields rather than a verb, because core-rules 6 calls Read a named effect and a Read can
     * be the **whole action** (*The Reading*) or **the smaller half of one** (*The Mark of Things
     * to Come*, where it rides on a Mark that has its own step). A rider has no verb slot to put it
     * in, which is the same reason `ground` is beside the verb rather than inside it.
     */
    read: new fields.NumberField({
      required: false, nullable: true, integer: true, min: 1, initial: null
    }),
    readDeck: pick(CARDRPG.readDecks),
    /*
     * **A state of your own this step waits on**: *while your hand is empty*, *while both hands are
     * empty*, *while your hand is exactly one card*. Eleven steps, and whole builds rest on them.
     *
     * Most of these the engine can see for itself, which is the point of naming them: a condition
     * the software can read is a condition it can show, and a card whose entire design is an empty
     * hand should say so on its face rather than in a sentence underneath.
     */
    whileState: pick(CARDRPG.whileStates),
    /* **When the step comes round again**: `turnStart` is the start of each of your turns until the
     * fight ends. Booked and collected by `repeats.mjs`. [RULED 2026-12-29] */
    repeats: pick(CARDRPG.repeats),

    /*
     * **What a `conjure` step calls up, and what it costs to keep.**
     *
     * Two fields, and the shortness is the design. A first pass had five -- `from`, `name`,
     * `count`, `side`, `upkeep` -- and three of them were the software deciding things a table
     * decides better: whether a body is available to rise, how many of them there are, and whose
     * side the thing fights on. A spell that has already said *a corpse within 2* does not also
     * need the engine's opinion on whether there is one.
     *
     * So the card configures **which creature**, and the number is asked at play. `creature` is a
     * name in the roster, which resolves to the creature's compendium id -- the ids are a hash of
     * the pack and the name, so the name IS the id and nobody has to write sixteen characters of
     * hash onto a card.
     *
     * A blank `creature` is not a gap: two cards say *the GM decides*, because a minor god is a
     * person with its own opinions and a spell that commanded one would have misunderstood the
     * arrangement.
     *
     * `upkeep` stays, because a price paid *per round the thing stands* is a rule rather than a
     * judgement -- it is what The Grave's Bargain already printed: *one bound Taint per round they
     * stood*.
     */
    conjure: new fields.SchemaField({
      creature: new fields.StringField({ required: false, blank: true, initial: "" }),
      upkeep: new fields.SchemaField({
        taint: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
        health: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null })
      })
    }),

    /*
     * **What a `shape` step turns you into**: the name of a transformation (content.mjs).
     *
     * One field, because a transformation is a thing in its own right -- a set of cards it adds and
     * a filter of your own it takes away -- and that does not fit on a step. An earlier pass named
     * a ROSTER CREATURE here and lent you its natural weapons, which made a bird that still had
     * hands: a form that only adds is a costume.
     *
     * The step's own `duration` says how long you hold it.
     */
    shape: new fields.SchemaField({
      transformation: new fields.StringField({ required: false, blank: true, initial: "" }),
      /*
       * **What the form costs you while you wear it**, and it is on the step rather than on the
       * transformation because this is where it can be EDITED: `content.mjs` is a source file and
       * nothing in Foundry writes to it, so a quarantine a GM ticks in the card sheet has to be a
       * document field.
       *
       * The trade is that a form used by two cards says "no hands" twice. What it buys is that a
       * greater version of a spell can be gentler -- the same borrowed body, and this time you keep
       * your sword.
       *
       * `slots` and `tags` are enums, so they are checkboxes; `features` and `cards` are named by
       * hand because there are few enough of each to say. No `kinds`: an item's kind is a free
       * string with no enum behind it, so it could never have been a checkbox, and these two reach
       * everything it would.
       */
      quarantine: new fields.SchemaField({
        slots: new fields.ArrayField(oneOf(CARDRPG.slots)),
        tags: new fields.ArrayField(oneOf(CARDRPG.itemTags)),
        features: new fields.ArrayField(new fields.StringField()),
        cards: new fields.ArrayField(new fields.StringField())
      })
    }),
    /*
     * Intensity, for a `valued` condition: Burning 3 (2). Ignored by the ones without it.
     * The floor is 0 because Poisoned 0 -- all nausea, no damage -- is the bottom of that scale.
     */
    intensity: new fields.NumberField({ integer: true, min: 0, nullable: true, initial: null }),
    saves: ratingsField(),
    lesser: pick(CARDRPG.conditions),
    /*
     * **How long the lesser condition lasts.**  **[BUILT 2026-12-01]**
     *
     * `null` means *as long as the greater*, so every step that prints only a name keeps what it
     * had and nothing in the catalogue moves.
     */
    lesserDuration: new fields.NumberField({
      integer: true, min: 0, nullable: true, initial: null
    }),

    /*
     * The combo clause: what this half does EXTRA against a target that already carries an
     * condition. The step still works without it. A payoff can improve damage, the draw,
     * resistance DC, or defence bypass. A hit can also end the setup as part of the payoff.
     */
    when: new fields.SchemaField({
      needs: pick(CARDRPG.conditions),
      mod: new fields.NumberField({ integer: true, nullable: true, initial: null }),
      advantage: new fields.BooleanField({ initial: false }),
      /* [RULED 2026-12-25] The harder save against this condition, a number per approach like the
       * step's own `saves`. */
      saves: ratingsField(),
      allyMove: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
      remove: new fields.BooleanField({ initial: false }),
      /*
       * **The two total forms again, conditionally.** An opening is a gap, so a step that goes
       * through armour *because* of the gap is the natural shape -- *Between the Plates* ignores
       * armour only against a target it has Marked, and said that in `text` where nothing read
       * it. Unconditional versions of both live on the step itself, below.
       */
      ignoresArmour: new fields.BooleanField({ initial: false }),
      ignoresBlock: new fields.BooleanField({ initial: false }),
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    }),
    // Double the printed condition intensity or shove against a target carrying this condition.
    doubleWhen: pick(CARDRPG.conditions),
    // This Move may cross one square occupied by an enemy carrying this condition.
    passThrough: pick(CARDRPG.conditions),
    /* [BUILT 2026-12-27] This Move is not halved by your load (Burdened, Overloaded): *Shoulder
     * the Load*. Slowed and the Tower Shield still halve it. */
    unladen: new fields.BooleanField({ required: false, initial: false }),
    /*
     * **[BUILT 2026-12-27] Seven things cards said in prose and nothing read.**
     *
     * - `lookOnly`: a Sift that shows the cards and bins none (*Count the Odds*, *Scout Ahead*,
     *   *Graven Sight*). It was a phrase the tray looked for in the step's text, and two of the
     *   three cards printed it on the card instead.
     * - `aimedIfStill`: this area is Aimed if you have not Moved this turn (*Ranging Shot*).
     * - `advantageAfterMove`: advantage on this Strike once you have Moved this many squares this
     *   turn (*The Lance*).
     * - `onlyIfStill`: refused, before anything is paid, once you have Moved this turn (*The Long
     *   Silence*). All three read `moved.mjs`.
     * - `doubleOnOpening`: the damage is doubled against a target that carries any opening or has
     *   not acted yet this fight (*One Opening*). A Full Force critical is the same doubling.
     * - `steals`: on a hit, take one item the target carries that it is not wearing (*Up the Sleeve*).
     * - `drawUp`: then draw back up to your action hand size (*Red Mist*).
     */
    lookOnly: new fields.BooleanField({ required: false, initial: false }),
    aimedIfStill: new fields.BooleanField({ required: false, initial: false }),
    advantageAfterMove: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null }),
    onlyIfStill: new fields.BooleanField({ required: false, initial: false }),
    doubleOnOpening: new fields.BooleanField({ required: false, initial: false }),
    steals: new fields.BooleanField({ required: false, initial: false }),
    drawUp: new fields.BooleanField({ required: false, initial: false }),
    /*
     * **[BUILT 2026-12-27] Two more that were prose.**
     *
     * - `accuses`: whoever put the lifted condition there is Judged (*Steady the Hand*).
     * - `foretells`: the next fight's intent cards are shown to the caster, in the order they
     *   will come (*The Whole Thread*, thread.mjs).
     */
    accuses: new fields.BooleanField({ required: false, initial: false }),
    /*
     * **[BUILT 2026-12-30] Four more that were prose.**
     *
     * - `alsoLifts`: a Lift that names its condition may take this one instead (*A Word Withdrawn*:
     *   Blessed or Cursed).
     * - `favours`: the caster's written pacts speak -- `one` asks which, `all` reads every one
     *   (*The Small Pact*, *The Gathered Pact*; pacts.mjs `callPacts`).
     * - `oncePerFight`: a second prepared copy cannot cast it again in the same fight (once.mjs).
     * - `floorsHealth`: while this prepared spell's state holds, Health cannot fall below it
     *   (*Nothing Left to Take*; health.mjs `healthFloor`).
     */
    alsoLifts: pick(CARDRPG.conditions),
    favours: pick(["one", "all"]),
    oncePerFight: new fields.BooleanField({ required: false, initial: false }),
    floorsHealth: new fields.NumberField({ required: false, integer: true, min: 0, nullable: true, initial: null }),
    foretells: new fields.BooleanField({ required: false, initial: false }),
    /*
     * **[BUILT 2026-12-31] `freeReaction`**: each figure the step reaches makes its first reaction
     * free of Stamina until the caster's next turn (*The Air Between*; resolve.mjs `spendAirBetween`).
     */
    freeReaction: new fields.BooleanField({ required: false, initial: false }),
    /*
     * **[BUILT 2026-12-31] `heldUp`**: casting it puts Upkeep on the caster, which takes the
     * secondary on each later turn until it is removed (The Yellow; resolve.mjs `holdUpkeep`).
     * `silencesType` names an enemy type, whose figures cannot react while it stands.
     */
    heldUp: new fields.BooleanField({ required: false, initial: false }),
    silencesType: new fields.BooleanField({ required: false, initial: false }),

    /*
     * What this step needs IN HAND before it can be played at all.
     *
     * The one gate on the schema, and it is allowed exactly where the combo clause above is not.
     * An opening may never gate a primary (core-rules 7, rule 3) because nobody can arrange a
     * draw: a half that waits for one is a card held all fight. Your own kit is the opposite --
     * you chose it at the shop and a Ready changes it mid-fight -- so *this Strike is ranged* is a
     * build decision, not a wait on luck. **Gate on what the player controls, never on what the
     * shuffle controls**, and the two fields sit next to each other so the difference is visible.
     *
     * `tag` is an item tag (`ranged`, `light`, `heavy`), read off the item that would serve the
     * verb. `bothHands` is a boolean rather than a number because there is one hand requirement in
     * the game and it is "both" -- and it means a two-hander actually HELD in two hands
     * (`isTwoHanded`), not an item that could take two while it is slung on a back.
     *
     * This is also what three cards were doing in prose, printing "Ranged." in their text. A
     * printed sentence cannot narrow which weapon the engine picks up, so the engine picked the
     * dagger: prose is not a rule, for the sixth or seventh time.
     */
    requires: new fields.SchemaField({
      tag: pick(CARDRPG.itemTags),
      bothHands: new fields.BooleanField({ initial: false }),
      /* **The off-hand Strike** (rules review B11): it needs a Light weapon, which `tag` says, and
       * it cannot be made at all while a Heavy weapon is in your hands, which this says. */
      offHand: new fields.BooleanField({ initial: false }),
      /* **[RULED 2026-12-13] From the saddle**: the Knight's *The Lance* (mounts.mjs). */
      mounted: new fields.BooleanField({ initial: false })
    }),
    // A situational secondary may require any one of these conditions on its target.
    requiresTarget: new fields.ArrayField(oneOf(CARDRPG.conditions)),

    /*
     * **A Followup: this half swings the weapon the primary already swung.**  **[BUILT 2026-11-26]**
     *
     * Asked for from a table as *a new action, followup, that reuses a main weapon for a second
     * attack*, and it is a **named exception to one rule** rather than a mechanism of its own.
     * That rule is `#claimed` in tray.mjs: *a weapon serves one Strike a turn*, so a sword swung
     * on the first Strike is not available to the second and `#itemFor` falls back to the next
     * weapon -- or, for anyone carrying one, to `BARE_HANDS`.
     *
     * **Which is a live hole in the game's own answer to double attacks.** core-rules 3 settles
     * where a second attack comes from -- *Off-Hand Blow*, Strike and Strike -1, in the common pool
     * any Way may draw from, "the first ordinary card any fighter is handed" -- and for a character
     * holding one greatsword, a musket or a halberd, its secondary resolves to **a punch**. The
     * content had already noticed: way-shade.mjs says *a Second Knife thrown from a greatsword is
     * not a thing, and neither is the follow-up*. So two hands on one weapon had no second attack
     * at all, and the card that is supposed to provide one quietly provided the worst Strike in
     * the game.
     *
     * **A flag and not a shadow copy of the item.** The obvious build is to put a second copy of
     * the weapon in the secondary stack, and it is the wrong one: an owned Item is summed by
     * `sumGrants`, so a copy of a sword granting +1 armour would grant it **twice** while staged,
     * and it would land in carry weight, hand capacity and the Items deck as well. That is the
     * `available()` lesson in new clothes -- *a dealt card is a COPY, and everything that counts
     * documents finds two*. The panel can still draw it as a ghost of the primary's card; what it
     * must not do is create a document to draw.
     *
     * **Legality is a secondary after a Strike, and the order is load-bearing rather than a
     * convenience.** `#claimed` reads *earlier by click order*, so a Followup can only find the
     * weapon if the Strike was staged first. The rule a table was given -- *only as a secondary
     * action if the primary is a strike* -- is therefore also what makes it resolvable, and the
     * refusal says so. core-rules 3's *you can never use both halves of the same card* is why the
     * card that carries one prints it on the secondary and takes its Strike from somewhere else.
     */
    followup: new fields.BooleanField({ initial: false }),

    // A few words only, for what icons can't express (Taunt, Parry). Prose goes on the sheet.
    text: new fields.StringField({ required: false, blank: true, initial: "" })
  });
}

/* -------------------------------------------- */
/*  What a half costs to play                   */
/* -------------------------------------------- */

/**
 * The price of playing one half, paid before the half resolves.
 *
 * The action deck is a closed loop: the discard always comes back on a Catch Breath, so nothing
 * leaves the deck unless the player decides it should. These two fields are that decision.
 *
 * `spent` retires the card to the Spent pile instead of the discard -- gone for the fight, back on
 * a rest. It is the once-a-fight card.
 *
 * `strain` discards that many OTHER cards from the hand, the player's choice. Those go to the
 * discard like anything else, so Burn costs the round rather than the fight.
 *
 * Both sit on the half, not on the card, because every other thing a card does sits on the half.
 * A card can be a spell on one side and a step sideways on the other, and burning the card to take
 * the step sideways should be the player's mistake to make, not the schema's.
 */
function costField() {
  return new fields.SchemaField({
    spent: new fields.BooleanField({ initial: false }),
    strain: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
    /*
     * **Burn your hand but one.**  **[BUILT 2026-12-27]** *Nothing Held Back*: every other card in
     * hand is burned but the one you keep, the half's Strike is +1 per card burned, and the kept
     * card must be played this turn or it goes to the discard when the turn ends.
     */
    keepOne: new fields.BooleanField({ initial: false })
  });
}

/** The icon a step draws, resolved from the verb or effect key. */
export function stepIcon(step) {
  return CARDRPG.verbs[step.verb]?.icon ?? CARDRPG.effects[step.verb]?.icon ?? null;
}

/* -------------------------------------------- */
/*  Action card                                 */
/* -------------------------------------------- */

export class ActionCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      primary: new fields.ArrayField(stepField()),
      secondary: new fields.ArrayField(stepField()),
      costs: new fields.SchemaField({
        primary: costField(),
        secondary: costField()
      }),
      reaction: pick(CARDRPG.reactions),
      /*
       * How much, for a reaction that takes a number. Only `sidestep` does -- it is `valued` in
       * config, the same way a condition that carries an intensity is -- and *Roll With It*
       * (way-cards 3.3) is the one card in the document that needs it: `Sidestep 2`.
       *
       * A second field beside the key rather than a schema around both, which is the house idiom:
       * a condition and its intensity live beside each other too, and the validator is what holds
       * them together -- here, by refusing a number on a reaction that does not take one.
       */
      reactionParam: new fields.NumberField({
        integer: true, min: 1, nullable: true, initial: null
      }),
      reactionWhen: new fields.SchemaField({
        needs: pick(CARDRPG.openings),
        reduce: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null })
      }),
      /*
       * **What the reaction does to the attacker when it fires.**  **[BUILT 2026-12-27]**
       *
       * *Play to the Crowd* is a Block that also Compels whoever hit you, with no save: the blow
       * already landed, so there is nothing left to dodge. Applied only when the card is spent
       * on a hit, and only to the attacker.
       */
      reactionInflicts: new fields.SchemaField({
        condition: pick(CARDRPG.conditions),
        duration: new fields.NumberField({ integer: true, min: 1, nullable: true, initial: null })
      }),
      // Reserved and never written: a card's place in a Way is the node that grants it. Kept so
      // older documents still validate.
      way: new fields.StringField({ required: false, blank: true, initial: "" }),
      tree: new fields.StringField({ required: false, blank: true, initial: "" }),
      /*
       * **Which slate lent this card, if one did.**  [BUILT 2026-12-02]
       *
       * The same field the three slate kinds carry and the same word, because it is the same
       * question: *did something else put you here, and is that thing still in play.* A staff that
       * lends a Cast card has to be able to take it back, and `triggers.mjs` finds it by sweeping
       * every stack for this id -- the shape `liftInjury` uses for the Wound cards an injury dealt.
       *
       * Not `source`, which these models do not have and which already means two other things in
       * this system: the school that taught a spell, and the injury that dealt a harm card. A third
       * meaning on a third family is how `shownName` cost a live run.
       */
      lentBy: new fields.StringField({ required: false, blank: true, initial: "" }),
      /*
       * **[BUILT 2026-12-27] The card's prose is a rule the GM applies.** Set from the content's
       * `needs`: what the engine cannot do yet. Playing it posts the prose to chat, so the
       * person who has to apply it reads it where the play is.
       */
      gmRules: new fields.BooleanField({ required: false, initial: false }),
      /*
       * **What the card says that no reading of its steps could tell you.**  **[FIXED 2026-12-02]**
       *
       * *Every adjacent enemy.* *No damage: push 2 and step into the square it left.* *Speech and
       * a free hand, or the item in it. Silenced stops both.* Sixty-four action cards carry a line
       * like that, `actionCardData` writes it to `system.text` on purpose -- the one line in that
       * builder guarded with `def.text !== undefined` -- the pack sources all hold it, and **this
       * schema did not declare it**, so it was dropped the moment a world loaded.
       *
       * The argument for declaring it rather than inferring it is already written, over the same
       * field on the intent card: *declared rather than inferred from the steps, because what a
       * surge is worth depends on where everyone is standing and no reading of its step can tell.*
       * That is as true of *Shield Bash* as it is of a surge.
       */
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** The icon keys a half shows, for the blocked-icon test. */
  iconsFor(half) {
    return (this[half] ?? []).map(stepIcon).filter(i => i);
  }

  /**
   * Can this half be played right now? A blocked icon switches off any half that shows it, and the
   * other half of the same card may still be playable (core-rules 10).
   */
  isHalfBlocked(half, blockedIcons) {
    return this.iconsFor(half).some(icon => blockedIcons.has(icon));
  }

  /** What playing this half costs. Always an object, so callers never guard. */
  costFor(half) {
    return this.costs?.[half] ?? { spent: false, strain: 0 };
  }

  /** Does playing this half retire the card to the Spent pile rather than the discard? */
  isSpentBy(half) {
    return !!this.costFor(half).spent;
  }

  get hasReaction() {
    return !!this.reaction;
  }
}

/* -------------------------------------------- */
/*  Wild Magic card                             */
/* -------------------------------------------- */

/**
 * A Wild Magic card, drawn when a Wild comes out of a fate deck (core-rules 6).
 *
 * `steps` and nothing else, which is the same observation that made ammunition cheap: a card's
 * half, a piece of ammunition and a wild surge are all **a step**, so the code that lands a
 * condition from a card lands these too. Two of the twelve are a single step; the rest are two, or
 * a sentence the table resolves because the engine has no verb for it.
 */
export class WildCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      steps: new fields.ArrayField(stepField()),
      /**
       * Good, bad, or both -- declared rather than inferred from the steps, because what a surge is
       * WORTH depends on where everyone is standing. *Glare* widens your own Blast: a gift with a
       * clear field and a disaster beside an ally, and no reading of its step can tell which.
       *
       * It is also the only way to hold the deck to its design: a slight edge to the good
       * (specializations.md), which is a claim about the counts and therefore checkable.
       */
      turn: oneOf(["good", "bad", "both"], { initial: "good" }),
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** What the face reads, which is the words when there are words and the steps otherwise. */
  get line() {
    return this.text || "";
  }
}

/* -------------------------------------------- */
/*  Fate card                                   */
/* -------------------------------------------- */

export class FateCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      value: new fields.NumberField({ integer: true, nullable: true, initial: 0 }),
      special: pick(CARDRPG.fateSpecials),
      /**
       * Blessed and Cursed shuffle in TEMPORARY copies which the rules remove when drawn
       * (core-rules 6) -- impossible if they are indistinguishable from the permanent ones, so the
       * face has to show it too.
       */
      temporary: new fields.BooleanField({ initial: false }),
      /**
       * **Gone at the next long rest**, wherever it is sitting.  **[RULED 2026-12-13]** A Shadow
       * formula's Wild (core-rules 6). Not `temporary`, which goes the moment it is drawn: this
       * one is drawn as often as the deck comes round and leaves only when you have slept.
       */
      untilRest: new fields.BooleanField({ initial: false }),

      /**
       * **What put this card in the deck, for the one case that has to take it back out.**
       *
       * Every intruder card in the game carries a `source` and this one did not, because until
       * now nothing permanent was ever added to a fate deck and then removed. A Hex is a
       * permanent Miss (core-rules 8), and `resolveHex` announces *"only a cure takes one out"* --
       * which nothing could do, because a dealt Miss was indistinguishable from the Miss the deck
       * is built with. There is exactly one natural Miss in a fate deck, and a lift that guessed
       * wrong would have quietly cured the deck instead of the character.
       *
       * Blank for the twenty-one cards a fate deck is born with, which is how the natural Miss
       * stays out of reach of every lift.
       */
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** Miss < -2 < -1 < 0 < Wild < +1 < +2 < Critical, for advantage and disadvantage. */
  get rank() {
    if (this.special) return CARDRPG.fateSpecials[this.special]?.rank ?? 0;
    return this.value;
  }

  /**
   * Apply this card to a value. A Miss does nothing; a Critical doubles; a **Wild leaves it alone**
   * -- "the spell still happens" (ideas.md), and what follows is the Wild Magic draw, not a number.
   */
  apply(value) {
    if (this.special === "miss") return 0;
    if (this.special === "crit") return value * 2;
    if (this.special === "wild") return Math.max(0, value);
    return Math.max(0, value + this.value);
  }

  /**
   * Miss and Critical trigger a reshuffle, which is what makes the fate counter a risk dial -- and
   * a Wild does not, which is why this cannot simply ask whether the card is special.
   */
  get reshuffles() {
    return !!CARDRPG.fateSpecials[this.special]?.reshuffles;
  }

  get label() {
    if (this.special === "miss") return game.i18n.localize("CARDRPG.Fate.Miss");
    if (this.special === "crit") return game.i18n.localize("CARDRPG.Fate.Critical");
    return this.value > 0 ? `+${this.value}` : String(this.value);
  }
}

/* -------------------------------------------- */
/*  NPC card                                    */
/* -------------------------------------------- */

export class NpcCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      /** The creature type that owns this deck. Its back shows this and nothing else. */
      kind: new fields.StringField({ required: true, blank: true, initial: "" }),
      /** Ordered and numbered on the face: "Move 3, then Strike" is not "Strike, then Move 2". */
      sequence: new fields.ArrayField(stepField()),
      /**
       * What a creature must be able to do to hold this card (core-rules 9).
       *
       * Kept on the card as well as in the pool so a GM who builds a creature by hand can be told
       * why a card does or does not belong to it. The deck itself is already the subset, so nothing
       * at the table reads this -- it is the card explaining itself, which is the job the `kind` on
       * its back has always done.
       */
      /*
       * `intentNeeds`, not `capabilities`: the two differ by `move`, which is derived rather than
       * granted, and drawing from the capabilities alone refused it on eight cards -- and a Card
       * whose `needs` is refused does not load at all.
       */
      needs: new fields.ArrayField(oneOf(CARDRPG.intentNeeds)),
      /**
       * The kinds that alone draw this card, for a card that belongs to a creature instead of to a
       * capability (`deckFor` in monsters.mjs).
       *
       * Empty on all but three cards, and it must stay that way: a pool of cards named after
       * creatures is the authored deck this whole scheme exists to avoid. It is declared here
       * rather than left as a property of the pool because **a key the schema does not know is
       * dropped rather than refused** -- it would read back perfectly offline and be gone in play,
       * which is exactly how the conditional armour fields were lost once already.
       *
       * No `choices`: the values are creature kinds, and `kind` above has none either.
       */
      only: new fields.ArrayField(new fields.StringField()),
      /** [RULED 2026-12-25] Extra reactions this card gives its creature for the round, once revealed. */
      holdsReaction: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      /** The shape in words, for the face: the engine resolves the sequence, the GM reads this. */
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/* -------------------------------------------- */
/*  Skill card                                  */
/* -------------------------------------------- */

/**
 * A skill card carries a printed rating and may have other approach ratings.
 * Checks and saves add feature bonuses even to a printed zero.
 *
 * `edge` is a sentence that happens when the card is played *even if the check fails*, which is
 * what makes a skill card a card rather than a die: skill-rules prints *Edge: ask the GM one
 * yes/no question about the scene.* The engine does not resolve it, the table does -- the same
 * footing as a Move.
 *
 * `wild` is the Inspiration card: any approach, value 1, one or two per deck. A separate flag
 * rather than an `any` approach, because `any` already means something else in `CARDRPG.approaches`
 * (a tool that helps with everything) and the two must not be confused.
 */
export class SkillCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ratings: ratingsField(true),
      benefit: new fields.StringField({ initial: "", blank: true, choices: ["", "advantage", "steadfast", "decisive"] }),
      support: new fields.SchemaField({
        approach: pick(CARDRPG.approaches),
        value: new fields.NumberField({ integer: true, min: 1, max: 3, initial: 1 }),
        wild: new fields.BooleanField({ initial: false }),
        benefit: new fields.StringField({ initial: "", blank: true, choices: ["", "advantage", "steadfast", "decisive"] })
      }, { required: false, nullable: true, initial: null }),
      /* As on an action card: an intelligent weapon that lends a Lore card takes it back. */
      lentBy: new fields.StringField({ required: false, blank: true, initial: "" }),
      approach: pick(CARDRPG.approaches),
      value: new fields.NumberField({ required: true, integer: true, min: 0, max: 3, initial: 1 }),
      /** Any approach, value 1. The one card in a skill deck that is never the wrong card. */
      wild: new fields.BooleanField({ initial: false }),
      /** What playing it does regardless of the result. Prose: the table resolves it. */
      edge: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** Does this card serve that approach? A wild serves all six. */
  serves(approach) {
    return this.wild || this.approach === approach || this.ratings?.[approach] != null;
  }

  /** Every approach has a rating. A blank is zero before feature bonuses. */
  worth(approach) {
    return this.wild || this.approach === approach ? this.value : this.ratings?.[approach] ?? 0;
  }
}

/* -------------------------------------------- */
/*  Twist                                       */
/* -------------------------------------------- */

/**
 * A twist (skill-rules 4): the price of a Partial, or what happens instead on a Fail.
 *
 * **Almost all prose, and that is the design rather than a shortfall.** *Hurt* is *lose 2 Health,
 * or gain a condition that fits*, and nothing in an engine chooses between those -- the card names
 * the kind of trouble and the GM says what it looks like here. The two fields that are not prose
 * are the two the rules make arithmetic: `pressure` is Time's extra point in a challenge, and
 * `gives` marks Opening as the one twist that hands something over.
 */
/**
 * **One face of the critical deck: what a critical hit did.**
 *
 * A Critical doubled and that was the whole of it -- the right common answer and a poor only
 * answer, because doubling scales backwards against the defence a critical ought to beat: against
 * four points of armour a doubled Strike of 3 gets **2** through.
 *
 * **Every face is a mechanism the game already had**, which is the test a new deck has to pass.
 * `doubles` is the old behaviour; the conditions are Exposed, Off Balance and Halted; `draws` is
 * the deck reading itself again. Nothing here needed a rule written for it, which is why there is
 * no new vocabulary in the schema either -- the effect is a **step**, the same `stepField` a card
 * half and a spell use, so a face that wanted to apply a condition with a duration and an
 * intensity already had somewhere to say so.
 */
export class CritCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      /** The old behaviour: the damage is doubled and nothing else happens. */
      doubles: new fields.BooleanField({ initial: false }),

      /**
       * What it does instead, as a step.
       *
       * A step rather than a condition key and two numbers, because a step is the one vocabulary
       * this game has for *a thing a card does*, and a face that later wants a different kind of
       * effect should not need the schema widened to say it.
       */
      effect: stepField(),

      /**
       * **Draw this many others and take all of them.**
       *
       * Others, so it cannot find itself. One number rather than a recursion rule, and the same
       * decision the fate deck makes about a Wild: the strange face does not compound.
       */
      draws: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /** What it says on the face, because this deck is read aloud. */
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** A face that does nothing at all would be a card nobody can resolve. */
  get acts() {
    return this.doubles || this.draws > 0 || !!this.effect?.condition || !!this.effect?.verb;
  }
}

export class TwistCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ward: new fields.StringField({ initial: "", blank: true }),
      /** What it costs, in the GM's hands. */
      cost: new fields.StringField({ required: true, blank: true, initial: "" }),
      /** Pressure beyond the normal cost. Only Time has any (skill-rules 4). */
      pressure: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      /** The fail-forward valve: this one gives rather than takes. */
      gives: new fields.BooleanField({ initial: false })
    };
  }
}

/* -------------------------------------------- */
/*  Wound and Taint                             */
/* -------------------------------------------- */

/**
 * A Wound takes a hand slot, can't be played -- not even for Brace -- and is discarded at the end
 * of your turn. No fields: the text and face are fixed.
 */
/**
 * **One face of the trap deck: what walking into it did to you.**  **[BUILT 2026-12-03]**
 *
 * Two fields, and the shape is `CritCardData`'s minus the arithmetic. That is deliberate rather
 * than lazy: a critical card may change what the blow is WORTH (`doubles`, `draws`), and a trap
 * card may not, because the zone's own `damage` is the GM's statement of how hard the thing bites
 * and a card that doubled it would be a deck overruling an author. So there is no multiplier here
 * and no `draws`: one face per sprung trap, every time.
 *
 * `effect` is a step, for the same reason the critical deck's is: a step is the one vocabulary this
 * game has for *a thing a card does*, and a face that later wants a different KIND of effect
 * should not need the schema widened to say it.
 */
export class TrapCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      /** What it does beyond the damage, as a step. Blank on the four faces that do nothing. */
      effect: stepField(),

      /** What it says on the face, because this deck is read aloud like the critical one. */
      text: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /**
   * **Whether this face has teeth**, which four of the twelve have not -- and that is the old rule
   * kept as a face rather than deleted. `acts` on a critical card asks the same question and means
   * the opposite thing by a false answer: a crit face that did nothing would be unresolvable,
   * where a trap face that does nothing is *Clean Through*.
   */
  get bites() {
    return !!this.effect?.condition || !!this.effect?.verb;
  }
}

export class WoundCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/**
 * Taint resolves the moment it is drawn: 1 damage ignoring armour, discard, draw a free replacement.
 * One subtype with a flavour field rather than two subtypes; the flavour picks the face.
 */
export class TaintCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      flavour: oneOf(["body", "mind"], { initial: "body" }),
      source: new fields.StringField({ required: false, blank: true, initial: "" }),
      /**
       * Bound Taint came from an obligation, not from a sickness: no cure or Cleansing lifts it,
       * only whatever the obligation names (core-rules 8, leveling 4). It still counts toward
       * Afflicted, so a school that buys power this way shows it on the third purchase.
       */
      bound: new fields.BooleanField({ initial: false }),
      /**
       * Which affliction family dealt it (afflictions.mjs), stamped when the card is made because
       * that is the one moment the school behind a spell is in hand. Blank is "nobody recognised
       * it", and a card from before the stamp is read by its `source` instead.
       */
      affliction: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }

  /** Body taint goes in the action deck, mind taint in the skill deck (core-rules 8). */
  get deck() {
    return this.flavour === "body" ? "action" : "skill";
  }

  get icon() {
    return this.flavour === "body" ? "vomiting" : "squid-head";
  }
}

/**
 * Fear resolves the moment it is drawn and moves you one square away from the nearest enemy, then
 * discards itself -- and a replacement IS drawn, so what it costs is the square and not the card.
 *
 * Same single field as a Wound, and for the same reason: the text and the face are fixed, and the
 * only thing worth recording is what frightened you. The *pile* it arrives in is the dial that
 * matters and that belongs to whatever deals it (core-rules 8), not to the card.
 */
export class FearCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/**
 * Doubt is a dead card in the SKILL deck, and that is the whole of what makes it new.
 *
 * It does nothing when drawn, cannot be played, and takes one of four slots until the scene ends.
 * No effect of its own, because it needs none: the skill discard comes back on a rest and not on a
 * shuffle (skill-rules 1), so the clock it is on is the session rather than the fight. One field,
 * the same one, for the same reason -- what is worth recording is what put it there.
 */
export class DoubtCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/**
 * Rage strikes the nearest ally within reach when drawn, and then discards itself.
 *
 * The same one field, and for the fourth time: what is worth recording about an intruder is what
 * put it there. Everything else about this one is the rule, not the card -- the target is named by
 * core-rules 8 rather than chosen, so there is nothing here to choose it with.
 */
export class RageCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/**
 * Compulsion cannot be played and stops you catching breath while it is in your hand.
 *
 * It is the only intruder that takes an **option** instead of a resource, which is why it has no
 * fields and no effect to resolve: the whole of it is a sentence `canCatchBreath` reads.
 */
export class CompulsionCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}

/**
 * Confusion sits in an NPC **type's** deck and is drawn as that type's intent.
 *
 * The one intruder on the other side of the table. It needs no resolution code at all: an intent
 * card is read rather than executed (core-rules 3), so a card whose text says the type has no plan
 * is a complete rule the moment it is drawn.
 */
export class ConfusionCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      source: new fields.StringField({ required: false, blank: true, initial: "" })
    };
  }
}
