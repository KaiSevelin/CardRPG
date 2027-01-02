/**
 * The pregenerated Warrior, the features a character can hold, and the languages.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

/**
 * Features. A passive feature is simply true and stays small; anything that would swing a fight
 * needs a recharge. `grants` holds the flat traits the derived stats read -- those are NOT
 * bonus-grouped, because a group caps bonuses to one action while these change a standing number.
 */
export const FEATURES = [
  { name: "Ritual Magic", text: "+1 to every ritual check you lead, including mundane stages." },
  /* ---- the one that reaches the people around you -------------------------
   * **An aura that takes in the man holding the thing is a fact about the man**, which is the
   * ruling this feature exists to hold and the only reason it is a feature at all. The *Marshal's
   * Field Colours* rally him along with everyone near him -- a Marshal stands in the line -- so
   * what reaches them is something he is, and it belongs on his sheet where the table can read it.
   * The object lends it the way the Ring of the Ox lends *Strong*, and putting the pole down takes
   * the feature back through `reclaim`, and the aura with it.
   *
   * The two auras that leave their bearer out -- the *Company Standard* and the *Wolf Peak Censer*
   * -- stay on the **item** slate, because what radiates there is the object. The field is on both
   * models for exactly that difference and `aurasReaching` reads them the same way.
   *
   * It is not reachable from the levelling graph: it is what one object makes you while you carry
   * it, and `lentBy` is what says so. It carries no `group`, which the object that lends it does
   * not either -- a group is a bonus cap and a mark of findable loot, and an aura's bonus caps by
   * the condition's own key.
   */
  {
    name: "The Marshal's Line",
    text: "You and every ally within 1 are Rallied: Defend +1. A Marshal stands in the line.",
    aura: { condition: "rallied", targets: "selfAndAllies", range: 1,
      bonus: { verb: "defend", value: 1 } }
  },

  /**
   * **Adapted, the only feature in the game that points at another slate.**
   *
   * ideas.md asked for it as *"a levelling option, Adapted: ignore one injury's penalty"*, and it
   * is the counterweight that had to exist before Maimings could be uncapped: a *Bad Leg* alone
   * measures -8.1 win rate against the published encounters and -21.1 against archers, so three
   * of them stacked is a character nobody wants to play.
   *
   * > **[RETIRED 2026-11-12] *Adapted* is gone, and a prune replaced it.**
   * >
   * > It read *name one injury you carry; its penalty no longer applies*, and it was the only
   * > levelling option in the game that pointed at **another slate** -- which cost it a field on
   * > the feature schema, a predicate in `grants.mjs` and a question in all five readers of an
   * > injury's numbers. An option that reached four of the five would have worked on a sheet and
   * > not in a fight, and that was a standing risk for one reward.
   * >
   * > **A prune does the same job and removes the injury rather than muting it.** leveling 4's
   * > prune now takes an injury as well as a card, through `liftInjury`, which already takes the
   * > intruder cards an injury dealt out with it. So the brake on an uncapped Maiming is still
   * > fitted, it is a reward this game already had, and *healing* and *learning to live with it*
   * > stopped being two mechanics that needed telling apart.
   * >
   * > What it costs: the scar no longer survives its own repair. Under *Adapted* the slate stayed
   * > on the sheet with its arithmetic off, which was a thing a GM could write into a scene. A
   * > pruned injury is gone.
   * >
   * > **[RULED 2026-11-12] No slate with no mechanical impact.** A *scar* kind carrying no numbers
   * > was the obvious patch and it is refused: a slate is a thing the engine reads, and one that
   * > changes nothing costs a schema, a picture, a row in the handbook and a line in every count,
   * > for nothing a fight can see. What a healed injury leaves is fiction, and fiction needs no
   * > document.
   */
  // Each copy grants one point, including on cards with a blank rating.
  {
    name: "Might Mastery", group: "",
    text: "+1 on Might checks and saves. Lifting, breaking, and not letting go.",
    bonus: { approach: "might", value: 1 }
  },
  {
    name: "Agility Mastery", group: "",
    text: "+1 on Agility checks and saves. Where to put a foot, decided before you need it.",
    bonus: { approach: "agility", value: 1 }
  },
  {
    name: "Shadow Mastery", group: "",
    text: "+1 on Shadow checks and saves. Slowly is quietly, and you have the patience for it.",
    bonus: { approach: "shadow", value: 1 }
  },
  {
    name: "Wits Mastery", group: "",
    text: "+1 on Wits checks and saves. You notice the thing that is about to happen.",
    bonus: { approach: "wits", value: 1 }
  },
  {
    name: "Lore Mastery", group: "",
    text: "+1 on Lore checks and saves. Somebody has written this down, and you have read them.",
    bonus: { approach: "lore", value: 1 }
  },
  /*
   * **[MOVED 2026-12-05] *Good Name* was in `training` wearing a reputation's text.**
   *
   * *People have heard of you, and most of it was good* is **station** -- core-rules 5's *how the
   * world sees you* -- and not *your practice*. It was raised as an open question in skill-rules 2
   * when the body half of the other approaches was written, with the note that the mistake was
   * invisible while station held no other feature and would become real the first time Presence
   * got a second one.
   *
   * **So it moves while the move is still free**, which is what that note asked for: today nothing
   * else bonuses Presence, so the group is a cap on nothing and the change is a no-op in every
   * number. The day somebody writes a practised tongue it stops being free, and the two will stack
   * -- a reputation and a trained mouth are different kinds of help -- where under `training` one
   * of them would have been blocked for no reason a player could read.
   *
   * It is also the first feature in group 6 at all, which is the gap the move closes: a group
   * nothing is in is a cap on nothing.
   *
   * **And the practice column is filled, which took three wrong reasons out of this note.**
   * **[BUILT 2026-12-06]**
   *
   * It read: *a practised Presence feature was written and taken back out. It had no door -- the
   * six training features are handed over by the twelve backgrounds, which grant exactly one
   * feature each and are full, and the alternative was a node on the Duellist or Spiritualism run,
   * which is reward rationing and a re-pin of 5b's curve.* Three claims, and the graph answers no
   * to all three:
   *
   *  - **The door exists and it is not a background.** Five of the six approach features have
   *    **two** doors -- a background and a **level-7 node** -- and the node's shape is the same
   *    every time, a `knowHow` beside the feature: *Shadowing* (following someone through a city)
   *    gives Quiet Worker, *Tumbling* (falling) Light Step, *Stablework* (a horse about to refuse)
   *    Quick Eye, *The Watch* (standing a watch) Seen Worse. Presence already had both of its
   *    doors -- Vintner, and *Alley Work*, *a crowd that is about to turn* -- for `Good Name`.
   *  - **Nothing rations features by Way.** That rule is about masteries and expertises. Shade has
   *    five nodes that grant a feature, strength seven, mind two, faith one, and now two.
   *  - **5b's curve does not move.** Its invariant is the mean reward at levels **8 to 11**, and
   *    every one of those five precedents is at level **7**, outside the band. A dry run of this
   *    change failed nothing in 5b and nothing in the levelling audit at all.
   *
   * **What decided it was the asymmetry between the two approaches that were short a rung.** A
   * check takes one bonus per group, so Might, Agility, Shadow and Wits each carry +2 of feature
   * help -- flesh and practice -- while Lore and Presence carried +1. Lore is short **for a stated
   * reason**: nothing in anybody's flesh has ever taught them what is written down. Presence was
   * short for no reason at all, once the three above went.
   *
   * And *how the world sees you* is not an argument against practice, it is the argument for the
   * `station` group, which already holds `Good Name`. Refusing a trained mouth on top of that
   * double-counts the same idea in the one approach whose trained half is the most ordinary
   * training there is: oratory is taught, in rooms, by other people. The pairing is deliberate --
   * *Well Read* is the Lore practice and this is its answer.
   */
  {
    name: "Presence Mastery", group: "",
    text: "+1 on Presence checks and saves. You have said this before, to a worse room.",
    bonus: { approach: "presence", value: 1 }
  },
  {
    name: "Good Name", group: "station",
    text: "+1 on Presence checks and saves. People have heard of you, and most of it was good.",
    bonus: { approach: "presence", value: 1 }
  },
  /*
   * --- three more, in the group the other six are not ---
   *
   * **[BUILT 2026-12-05] The six above are all `training`, and `body` held exactly one feature in
   * the whole game.**
   *
   * Core-rules 5 sorts help by **kind** -- group 1 is *your flesh*, group 2 is *your practice* --
   * and the stat line those two kinds sit under is the six approaches: core-rules 14 answers *stat
   * checks and saving throws* with *there are no stats, the six approaches are the stat line*. So
   * every approach had a practised half and nobody was born with anything. *Strong* was the whole
   * of `body`, and it is a blow rather than the other half of a stat: *Hard Hands* and *Strong* are
   * the only two slates in the game that could have been a pair, and they never meet, because one
   * is read by `collectSkillBonuses` and the other by `collectBonuses`.
   *
   * **This is a widening and not a second point, and the group system is the reason.** A bonus in a
   * group you already fill is worth **nothing** -- `collectSkillBonuses` sorts by value and keeps
   * one per group, and the loser is shown to the player as blocked. A bonus in a group you do not
   * fill always lands. So *Hard Hands* and *Heavy Bones* are +1 each and a Might check takes both,
   * because muscle and practice are different kinds of help; a second *Hard Hands* at +2 would have
   * been one bigger number in a slot that was already full. That is core-rules 5 read forwards
   * rather than as a cap, and it is why the ladder on a Might check is now three rungs deep --
   * flesh, practice, and the thing in your hands, which is the `tool` group and was always there.
   *
   * **Three and not six, and the three that are missing are the finding rather than the gap.**
   *
   *  - **Lore has no body half, and it is the one clean no on the list.** Nothing in anybody's
   *    flesh has ever taught them what is written down. An approach whose content is *knowledge,
   *    arcana, religion, history* is practice all the way through, and a `body` Lore feature would
   *    be a number with no sentence behind it.
   *  - **Shadow's is already a tool.** Its content is craft -- deception, disguise, pickpocketing,
   *    lockpicking (skill-rules 1) -- and the half of going unseen that is not practice is in your
   *    hands and on your feet, which is the `tool` group doing its job. A small frame is a
   *    sentence, and this game's word for a sentence with no number is fiction.
   *  - **Presence has a group and it is not this one.** `station` is *how the world sees you*, it
   *    holds no feature at all, and *Good Name* -- "people have heard of you" -- is sitting in
   *    `training` wearing a reputation's text. That is a question about a slate that already ships
   *    rather than a hole for a new one, so it is raised in skill-rules 2 and not answered here.
   *
   * **What a body feature still cannot reach is a passive score**, which is to say a saving throw:
   * `passiveScore` is the best card of the approach plus 2 plus any **mastery**, and it reads no
   * slates at all. That is a division rather than an omission and skill-rules 2 now states it: a
   * feature is help when you **try**, a mastery is what you are when something **happens to you**,
   * and leveling 4 already prices the second one as its own reward.
   */
  {
    name: "Heavy Bones", group: "body",
    text: "+1 on Might checks and saves. Not practice -- there is simply more of you than of other people.",
    bonus: { approach: "might", value: 1 }
  },
  {
    name: "Loose Joints", group: "body",
    text: "+1 on Agility checks and saves. You bend where other people brace.",
    bonus: { approach: "agility", value: 1 }
  },
  {
    name: "Sharp Ears", group: "body",
    text: "+1 on Wits checks and saves. You heard it through a door, and you were not listening.",
    bonus: { approach: "wits", value: 1 }
  },
  /*
   * **[REOPENED 2026-12-05] Shadow has a body half after all, and *dexterity* is what showed it.**
   *
   * The note above refused one: *Shadow's content is craft -- deception, disguise, pickpocketing,
   * lockpicking -- and the half of going unseen that is not practice is in your hands and on your
   * feet, which is the `tool` group doing its job.* That is a good argument about **stealth** and a
   * bad one about **fingers**, and Shadow is where this game keeps the fine motor work: skill-rules
   * 1 prints *pickpocketing, lockpicking* under it, which is dexterity in every other game's
   * vocabulary. Steady hands you were born with are flesh, as plainly as heavy bones are.
   *
   * So the refusal stands for the half it was about and does not stand for this one. Lore is now
   * the only approach with no body half, which is the one clean no on the list: nothing in anybody's
   * flesh has ever taught them what is written down.
   */
  {
    name: "Small Hands", group: "body",
    text: "+1 on Shadow checks and saves. Narrow fingers, and a wrist that goes where it is pointed.",
    bonus: { approach: "shadow", value: 1 }
  },
  {
    name: "Strong", group: "body",
    /* [RULED 2026-12-29] Muscle does not add to a bullet. */
    text: "+1 damage on Strike with Heavy items, but not with a firearm.",
    bonus: { verb: "strike", value: 1, requiresTag: "heavy", prohibitedTag: "firearm" }
  },
  /*
   * **The fist that counts for something** (rules review B15). Bare hands Strike 0 for everybody
   * else; the Street Fighter's hands are 1, which is what that Signature's own text has always
   * assumed. No group: it is what a title teaches you, not a thing an object can lend.
   */
  {
    name: "Bare-Knuckle",
    text: "Your bare-handed Strike is 1 rather than 0. You have done this in the street before.",
    bonus: { verb: "strike", value: 1, requiresTag: "bare" }
  },
  /*
   * **[FIXED 2026-12-05] Its text said *Ranged and Thrown* and its field said `ranged`**, and the
   * tags are not a hierarchy: a Dagger is `light, melee, thrown` and a Spear is `melee, thrown`, so
   * **no thrown weapon in the catalogue carries `ranged`** and the half of the sentence after the
   * *and* reached nothing. It had never been noticed because `bonus.range` had no reader until
   * 2026-11-08 and the reader threw until today (data/actors.mjs) -- a promise nothing could keep,
   * printed on a shipped feature and granted by the Hunter.
   *
   * `rangeOnLine` checks both weapon tags before adjusting Strike range. Good Aim has no narrower
   * tag requirement, so it applies to both bows and thrown daggers and leaves bare hands alone.
   */
  {
    name: "Good Aim", group: "training",
    text: "+2 range on Ranged and Thrown items.",
    bonus: { verb: "strike", range: 2 }
  },
  {
    name: "Quick",
    /*
     * **The node's own price.**  **[RULED 2026-12-12]** leveling.md 4: hand size is the dearest
     * reward in the game, and the Executioner run's node pays a point of stamina for it. A
     * background feature handing it over for nothing undercut the node; the Crown of the Quiet Mind
     * stays free, because a wonder is meant to beat a level.
     */
    text: "Action hand size +1, max Stamina -1.",
    grants: { handSize: 1, stamina: -1 }
  },
  {
    name: "Tough",
    text: "+4 max Health.",
    grants: { health: 4 }
  },
  {
    name: "Arcane Focus", group: "power",
    text: "+1 to all Cast values.",
    bonus: { verb: "cast", value: 1 }
  },
  {
    name: "Steady",
    text: "Once per fight, the next time you would become Dazed, you don't -- even the Dazed that comes "
      + "with Poisoned, which still lands and still hurts.",
    active: { text: "Drains by itself when it refuses a Dazed.", boundary: "combat" }
  },
  {
    name: "Alert", initiative: "advantage",
    text: "You draw with advantage on initiative."
  },
  /* [RULED 2026-12-29] The Seat's reward, read by `advantageFor` in resolve.mjs. */
  {
    name: "Riding",
    text: "You fight from the saddle as well as on foot. Without this feature, attacks you make "
      + "while mounted draw Fate with disadvantage."
  },
  {
    name: "Packhorse",
    text: "+20 kg carry allowance.",
    grants: { carry: 20 }
  },
  /*
   * **The first per-character luck in the game.**  **[BUILT 2026-12-05]**
   *
   * core-rules 6 has carried the idea as a note for as long as the fate deck has existed -- *later
   * idea: some features or level-ups replace weak fate cards with better ones* -- and twenty cards
   * everybody owns identically was the last thing on a character sheet that could not vary.
   *
   * **The -2 and not the Miss**, which is a measurement rather than a preference
   * ([../../../../sim/analysis-2026-12-05.md](../../../../sim/analysis-2026-12-05.md)):
   *
   *  - A swapped **-2** is worth **+0.3 / +2.8 / +4.5 / +3.1** win rate on the four published
   *    encounters, which is a point of stamina almost row for row -- **rung 2** by leveling 5b.
   *  - A swapped **Miss** is worth **+0.8 / +5.1 / +8.7 / +3.7**, which is hand-size money and
   *    rung 3 -- and a third of that is its **reshuffle**: a cycle ends when the Miss or the
   *    Critical is drawn, so the Miss lands 7.16% of the time against the -2's 4.76%. It also
   *    hands over a third more Criticals, because a deck that stops reshuffling on the Miss runs
   *    ten and a half draws instead of seven.
   *  - So the Miss moves three rules at once and the -2 moves one. The -2 is the card to print.
   *
   * It carries **no group**, because it is not a bonus: it does not add to an action, it changes
   * what one card in your deck means, and core-rules 5's groups cap bonuses.
   *
   * **It is granted by *Card Sense* on Way of Shade**, which opens the **Gambler** -- the one title
   * whose declared resource is the fate deck. The node already knows *games of chance, and who is
   * cheating at them*, so the swap is the same idea with a number on it.
   *
   * **[WAS OPEN, SETTLED 2026-12-05]** This used to read *no node grants it and that is
   * deliberate*, on the grounds that a measured rung 2 would be paid 3 by leveling 4's Feature
   * row. §5b answers that in its own words about stamina -- *this table sorts rewards by **kind**,
   * and the measurement belongs to the question of how much to hand out* -- so luck is a feature
   * slate and rung 3 as a kind, and the price is **scarcity**: one swap per character, ever, which
   * is now a row in §4. The rung was never the obstacle; the missing row was.
   */
  /*
   * **Morale, which this game answers with cards rather than a number.**  **[BUILT 2026-12-05]**
   *
   * There is no Morale approach and there should not be: being frightened here means a **Fear card
   * in your action deck** (core-rules 8), so being hard to frighten means taking fewer of them.
   * `steels` is the field and `steeledAgainst` the sum; the three routines that deal an intruder
   * by an amount all ask it, so this works against a creature card, a trap's rider and a GM's
   * button alike.
   *
   * **Fear and not the other four**, because Fear is the one that has been measured: `AA`-`AD` in
   * combat_sim.py price a dose of 2 at between nearly nothing in a scrum and savage when the hero
   * has to close, which is the same shape the swapped Miss has and for the same reason -- a wasted
   * turn compounds. One card off the worst case is worth having and is not worth two features.
   *
   * **What it is NOT is a saving throw.** Presence's passive is printed as *not being cowed* and
   * `resolveFear` has never offered a save, which is a real gap -- and closing it changes a number
   * four published scenarios measure, so it wants measuring before it wants writing. This is the
   * half that can ship without moving anybody else's game.
   */
  {
    name: "Seen Worse",
    text: "Every dose of Fear you take is one card smaller. Whatever this is, you have stood in front of worse.",
    steels: "fear"
  },
  {
    name: "No Worse Than That",
    text: "Your −2 Fate card reads as ±0. Your luck has a floor, and that is where it is.",
    fate: { softens: -2 }
  },
  /*
   * **Two-weapon fighting, written as an extended group.**  **[BUILT 2026-12-27]** Nothing in it
   * knows what a weapon is: Tool is the group an item's own lines are in, Light is required of one
   * of the two, Heavy of neither. So a Medium sword with a Light dagger, or two Light blades,
   * strike as one; a Heavy weapon never takes a second. A Light blade with a Defend line joins a
   * Parry the same way, and none in the book has one yet.
   *
   * **On the Duellist**  **[RULED 2026-12-27]**: the title that refuses a shield, so the other hand
   * holds a blade instead. A second weapon's whole line on every Strike is a large number, and a
   * shield given up is what pays for it.
   */
  {
    name: "Two Blades",
    text: "A Light weapon in your other hand joins your Strike and adds its own Strike line, and "
      + "joins your Parry with its Defend line if it has one, as a Parrying Dagger does. Neither "
      + "may be Heavy, and a shield never joins.",
    /* [RULED 2026-12-27] Prohibited Shield: a Wooden Shield is Medium and strikes for 1, so without
     * it a dagger and a shield were a pair. The Parry half is what the Parrying Dagger is for. */
    extendedGroup: { enabled: true, group: "tool", uses: ["strike", "parry"],
      requiredTags: ["light"], prohibitedTags: ["heavy", "shield"] }
  },
  /*
   * **Six more extended groups, each on the node whose kit it pairs.**  **[BUILT 2026-12-27]**
   * Two cost something real -- both hands full, or a weaker melee -- and four cost nothing but the
   * slot and pay only a character who carries two of the right things, so none is a flat +1.
   */
  /* Guardian. Wooden Shield and Kite Shield Defend for 4 between them; both hands are full, so the
   * Strike is a shield's edge at best, and a Tower Shield never takes a partner. **[RULED
   * 2026-12-27]** Prohibited Melee as well: every weapon with a Defend line is Melee and no shield
   * is, and without it a sword and a shield summed their Defend as if the sword were a shield. */
  {
    name: "Bulwark",
    text: "A second shield in your other hand joins your Defend and your Block, adding its own "
      + "Defend line. Neither shield may be Heavy, and a weapon never joins.",
    extendedGroup: { enabled: true, group: "tool", uses: ["defend", "block"],
      requiredTags: ["shield"], prohibitedTags: ["heavy", "melee"] }
  },
  /* **[RULED 2026-12-27] The Street Urchin's**, which is earlier than the Duellist and on another
   * path: two Light weapons and nothing else, the alley's pair. Two Blades takes a Medium blade
   * beside a Light one and a parry; this never does. Every item with a Strike line carries a
   * weight tag (the validator holds it), so prohibiting Medium and Heavy leaves two Light ones. */
  {
    name: "A Knife in Each Hand",
    text: "Two knives, one in each fist. When both weapons in your Strike are Light, the second "
      + "adds its own Strike line, stabbed or thrown. Nothing Medium or Heavy joins.",
    extendedGroup: { enabled: true, group: "tool", uses: ["strike"],
      requiredTags: ["light"], prohibitedTags: ["heavy", "medium"] }
  },
  /* A Steady Hand, off the Guild Floor. Repair Kit and Smith's Hammer on a repair; Loupe and
   * Lantern on a setting. */
  {
    name: "Master's Bench",
    text: "Your bench is laid out before the work begins. On a Lore or Wits check a second tool "
      + "lies ready beside the first, and its bonus counts as well.",
    extendedGroup: { enabled: true, group: "tool", uses: ["lore", "wits"],
      requiredTags: [], prohibitedTags: [] }
  },
  /* Thief. The Kit beside a Travelling Cloak on Shadow, or Lockpicks on the Agility half of an
   * attempt with The Kit on its Shadow half. **[RULED 2026-12-27]** The text says that: the only
   * Agility tool is Lockpicks, so *both tools work the lock* never happened. */
  {
    name: "Light Fingers",
    text: "Picks in the fingers, the kit at the belt. On an Agility or Shadow attempt a second "
      + "tool counts beside the first: the kit with a cloak, or picks on the Agility half and the "
      + "kit on the Shadow half.",
    extendedGroup: { enabled: true, group: "tool", uses: ["agility", "shadow"],
      requiredTags: [], prohibitedTags: [] }
  },
  /* The Vintner, beside Good Name. Fine Clothes with a Signet Ring, or a Gaming Set at the table. */
  {
    name: "Dressed for It",
    text: "Good cloth, a ring on the hand, and the bearing to wear them. On a Presence check two "
      + "marks of station speak for you together, and both are counted.",
    extendedGroup: { enabled: true, group: "station", uses: ["presence"],
      requiredTags: [], prohibitedTags: [] }
  },
  /* Pilgrimage. The Pilgrim's Token and a Holy Symbol, both carried on the road. */
  {
    name: "Pilgrim's Bundle",
    text: "A token on a cord and a symbol in the fist, carried down the same road. On a Lore "
      + "check the two are held up together, and the second's blessing counts too.",
    extendedGroup: { enabled: true, group: "power", uses: ["lore"],
      requiredTags: [], prohibitedTags: [] }
  },
  /*
   * **The four titles with no Tactic, each given a second piece.**  **[RULED 2027-01-01]**
   *
   * Cutpurse, Trapmaker, Necromancy and Poison lost their Tactics on 2026-12-31 and got nothing
   * in their place, so each handed over no more than the minor node before it. None of these is
   * about where you stand, so none is a Tactic by another name.
   */
  /* Cutpurse. The Burglar's Kit beats doors; this beats people, and the price is the empty hand. A
   * situation only the table can judge, so it is added to a check by hand, as a situational item. */
  {
    name: "Empty Hands",
    text: "While one of your hands is empty, gain +2 Shadow on obstacles that are people: a mark, a "
      + "watcher, a crowd.",
    bonus: { approach: "shadow", value: 2, situation: "obstacles that are people: a mark, a watcher, a crowd",
      freeHand: true }
  },
  /* Trapmaker. The turn spent early, spent before the fight (tactic-board.mjs, `twoRoomsAgo`). */
  {
    name: "Two Rooms Ago",
    rule: "twoRoomsAgo",
    text: "When a fight starts and you are not surprised, you may place one trap, as Set does, on a "
      + "square next to you before the first round."
  },
  /* Necromancy. Bound Taint never lifts, so three formulas used to mean Signs of Corruption for
   * good; the school's price is kept and the mark is not (resolve.mjs, `resolveTaint`). */
  {
    name: "The Cold Is Kept",
    rule: "coldKept",
    text: "The Taint your formulas bind does not count towards Signs of Corruption."
  },
  /* Poison. Patience, which is the poisoner's trade (resolve.mjs, `resolveCondition`). */
  {
    name: "The Slow Measure",
    rule: "slowMeasure",
    text: "Poisoned that you inflict lasts one round longer."
  }
];

/* -------------------------------------------- */
/*  Actors                                      */
/* -------------------------------------------- */

/**
 * The pregenerated starter Warrior. Character creation is deferred until after the first playtest,
 * so this is what you play: copy it rather than building one.
 *
 * 12 Health, Leather Armour (armour 1), Longsword, Wooden Shield, a Healing Potion and Strong -- the
 * same loadout every simulation run used, so the measured win rates apply to it directly.
 */
export const WARRIOR = {
  name: "Starter Warrior",
  type: "character",
  system: {
    health: { value: 12, base: 12 },
    way: "strength",
    rest: { tokens: 1, max: 1 },
    cash: { gold: 20 }
  },
  equipped: ["Longsword", "Wooden Shield", "Leather Armour", "Healing Potion"],
  pack: ["Dagger"],
  features: ["Strong"]
};

export const LANGUAGES = [
  { name: "Imperial", of: "the old language and the diplomatic lingua franca" },
  { name: "Valgar", of: "lost language from the Furnace District" },
  { name: "Perga", of: "the language at wolf's peak" },
  { name: "Veche", of: "the local tongue in Saag et Haar" },
  { name: "Elvish", of: "lingua franca within the elf group and most of lesser gods" },
  { name: "Demonic", of: "lingua franca in the demon group" },
  { name: "Troll", of: "lingua franca in the troll group" },
  { name: "Reversed", of: "reversed elvish used by undead" },
  { name: "Burrowing", of: "lingua franca of the burrower group" }
];
