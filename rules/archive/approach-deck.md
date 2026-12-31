# The approach deck — spec  **[SCOPED 2026-11-29]**

The skill deck becomes the **approach deck**, gains a clock of its own called **Effort**, and the
three things it is read for — checks, saving throws and passives — collapse onto one reading: *the
hand you are holding*.

This document is the scope, not the rule. Nothing below is built. Where a number is a guess it says
so, and where something is already true it says that too, because **a third of this proposal is
already in the game** and the expensive half of it is a rename.

---

## 1. What is settled

| | |
|---|---|
| **The name** | the **approach deck**; its cards are **approach cards** |
| **Checks** | spend a card, refunded on a short rest — *already the rule* |
| **The hand** | dealt per scene; hand size is a stat the graph can raise |
| **Effort** | a count of cards you may **draw** before a rest, exactly as stamina counts cards you may play |
| **Saves** | **two** printed approaches, GM may allow a third; spending a card is **optional** |
| **Passives** | read the hand, draw fate, **can fail**, and burn nothing |
| **No auto-select** | the player picks the card |
| **The graph** | gains grants for Effort, approach hand size, and an approach **prune** |

Open numbers are in §9.

---

## 2. Already true — do not build these twice

**The hand exists.** `CARDRPG.skillHandSize` is **4**, and core-rules §8 already describes a Doubt
card that *"has no effect when drawn, cannot be played, and takes one of your four skill-hand
slots until the scene ends."*

**The card cost already refunds on a short rest.** The rest table gives *"shuffle the skill discard
pile and Spent skill cards back into the skill deck"* on a **short** rest, long rest the same. What
makes it scarce is the **rest token**: a short rest costs one, a character starts with **1**, and
tokens return only on a long rest.

**Hand size is already independent of deck size.** The 4 is a flat constant. Growing the deck
already buys variety rather than draws, which is the principle this spec keeps.

**Adding approach cards is already built**, on **27 nodes** through a `skill` grant key — every
background hands out two (*soldier* → Soldier's Learning, Set Your Feet).

**NPCs already have stats and no deck.** `passiveScore` falls through to a derived per-approach
score; the Goblin reads might 3, agility 3, shadow 2, wits 4, lore 3, presence 4. They draw one
fate card. Nothing to change.

**Opposed checks between players already exist**: *"both play a card and draw fate; the higher
total wins, and the active character wins ties."* The three-way generalisation (a fixed value, a
player's draw, an NPC's stat) is a tidy-up of wording, not a mechanism.

**And the deck already holds things that are not skills**, which is what justifies the rename:
Doubt goes into it today, and Fear and Madness are slated for it.

---

## 3. Effort

> **Effort is how many approach cards you may draw before you rest.** The deck cycles for free
> while Effort lasts: play your last card and the discard becomes the deck again. An empty draw
> pile means only that the discard is about to become one.

That is stamina's sentence with one word changed, and deliberately so — core-rules §8 settled the
same question for the action deck on 2026-11-12: **the deck decides what you can do, the stat
decides how long.** Effort is that stat for the other deck.

Worked both ways round:

| deck | Effort | what happens |
|---|---|---|
| 8 cards | 14 | the deck cycles; you draw 14, seeing some cards twice |
| 20 cards | 14 | you draw 14 and **six cards are never seen** |

So deck size is **variety** and Effort is **endurance**, and neither substitutes for the other.
This also fixes something live today: with no Effort, a bigger approach deck literally buys more
checks per rest, which is deck size as a resource — the thing stamina exists to prevent.

### It cannot be stamina

**[RULED 2026-11-23]**, core-rules §4:

> *A played card goes to your discard and comes back when the fight ends; 1 stamina goes with it
> and comes back the same way, **because stamina measures one fight**. Outside a fight neither of
> those returns — there is no end of a fight to return at.*

Checks happen mostly outside a fight. Drawing them against stamina would overturn that ruling and
couple an afternoon of exploration to combat readiness.

There is a pleasing symmetry underneath: **the approach deck can charge a card precisely because it
has a rest-shaped refund.** The action deck cannot charge outside a fight because its refund *is*
the fight ending.

### At zero Effort

The action deck's answer is harsh and specific — you cannot play, and the rest of the draw pile is
discarded, which is how you become Exhausted. Effort's should be gentler, because saves are not
chosen:

> **At 0 Effort you draw no more approach cards.** A check is no longer possible. A saving throw
> still happens, at the untrained floor plus fate — you are out of push, not out of luck.

That sentence only works because the save spend is optional (§5). A mandatory one would make this a
death spiral: the more the world threw at you, the less you could resist.

---

## 4. The hand, and what reads it

**Dealt per scene**, which is the framing Doubt already uses. Per-check dealing would make a
character's senses flicker between two doors in the same corridor.

All three readings come off that hand:

| | number from | fate | costs a card |
|---|---|---|---|
| **Check** | the card you play | yes | **yes** |
| **Saving throw** | the card you play, **or the floor** | yes | **optional** |
| **Passive** | the best card in hand | **yes** | no |

**Passives can fail now**, which is the change. [skill-rules.md](skill-rules.md) §7 currently
argues the opposite — *"Noticing is a floor and should be dependable"* — and §2 claims *"a character
who carries one strong Wits card is permanently alert even if their hands are full of something
else."* Both paragraphs invert and must be rewritten rather than amended: **you are alert when you
are holding it.** The GM initiates a passive, and should draw it where the player cannot see, so a
missed notice reads as nothing having been there.

---

## 5. Saving throws

### The spend is optional

You may spend an approach card to add its value. Decline, or have no Effort left, and you save on
the untrained floor plus fate. Measured against the current difficulties, with the 15-card starter
deck:

| at DC 5 | saved / partial / fail |
|---|---|
| decline (floor 2) | 10 / 60 / **30** |
| spend a 2 | 30 / 60 / 10 |
| spend a 3 | **70** / 25 / 5 |

Declining costs 20 to 60 points of save rate, which is a real decision rather than a formality —
and it is the whole of the economy. Nothing is taken from a player who does not choose to spend, so
§7's objection (*"charging a card for something imposed on you"*) stops applying.

### Two approaches, and the GM may widen

Each save prints **two**. Measured off a hand of 4, the second one is not about the headline — it is
about the catastrophe:

| | saved / partial / fail | hand holds neither |
|---|---|---|
| 1 way: Might | 37.6 / 50.7 / 11.7 | 15.4% |
| **2 ways: Might or Agility** | 40.2 / 50.7 / 9.2 | **2.6%** |
| 1 way: Presence | 19.5 / 60.0 / 20.5 | **52.4%** |
| **2 ways: Presence or Lore** | 25.2 / 60.0 / 14.8 | **24.2%** |
| any approach at all | 40.7 / 50.7 / 8.7 | 0.0% |

A Presence save where your hand holds nothing is **52.4%** of the time at one approach and 24.2% at
two. And note the last row: **unlimited flexibility buys almost nothing over two** (40.7 against
40.2) while erasing the approach distinction entirely. Two is the whole of the benefit at none of
the cost.

The printed pair is the default; the GM may allow a third if the fiction supports it, exactly as a
check already adjudicates — *"the approach must fit the description: you can climb a wall with Might
or Agility, but not with Presence."*

**Engine consequence**: `resist` stops being *the* approach and becomes the *suggested* one, so a
save needs an approach picker rather than a field read — the same shape as the difficulty **call**
the GM already makes on a check.

### The 26 pairs, proposed

Every save in the content today, with a second approach to check. The first is what it prints now.

| save | lands | now | proposed second | why |
|---|---|---|---|---|
| Frost | Slowed | agility | **might** | keep your footing, or force through it |
| Pin the Shadow | Slowed | agility | **might** | slip the shot, or tear free of it |
| Sweep the Leg | Prone | agility | **might** | step over it, or stand firm |
| Beat the Blade | Disarmed | might | **agility** | grip it, or snatch it back |
| Boil | Burning | might | **agility** | smother it, or roll clear |
| Get a Grip | Grappled | might | **agility** | break the grip, or slip it |
| Overbear | Grappled | might | **agility** | the same pair, same reason |
| Grave Chill | Dazed | might | **lore** | endure it, or know what it is |
| The Long Dose | Poisoned 0 (3) | might | **lore** | shrug it off, or recognise the dose |
| The Quick Dose | Poisoned 2 (2) | might | **lore** | " |
| The Shared Cup | Poisoned 1 (3) | might | **lore** | " |
| Wither | Poisoned 1 (2) | might | **lore** | " |
| The Grey Sickness | Taint | might | **lore** | a disease, not a poison — its own text says so |
| Lightning | Stunned | lore | **agility** | understand it, or be elsewhere |
| The Shut Mouth | Silenced | lore | **presence** | unpick it, or shout through it |
| Heckle | Heckled | presence | **wits** | outface it, or see the trick |
| Jeer | Dazed | presence | **wits** | " |
| Mock | Dazed | presence | **wits** | " |
| The Second Thought | Dazed | presence | **wits** | " |
| Wrong Face | Dazed (2) | wits | **presence** | see through it, or refuse it |
| Play to the Crowd | Compelled | presence | **wits** | outface the room, or read it |
| Taunt | Compelled | presence | **wits** | " |
| The Driven Out | Compelled | presence | **wits** | " |
| The Outcast's Due | Compelled (2) | presence | **wits** | " |
| Roar | Compelled | presence | **might** | hold your ground |
| The Crooked Word | Off-Balance | agility | **see below** | this one should not be a save at all |

**Shadow appears nowhere**, as a first or second approach, though the resist table lists it (*"not
being the one it finds"*). That is not an oversight in the pairs — it is that none of the 26 is an
**area** or a **targeting** effect, which is what Shadow is for. It stays unused until creature-side
content arrives (§6), where traps and areas are its natural home.

### Two content defects found while writing this

**1. *The Crooked Word* made a save against an opening.**  **[FIXED 2026-11-29]** It applied
**Off-Balance** with `resist: agility, dc 5`, and core-rules §7 is explicit: *"**An opening is never
resisted.** There is nothing to save against — it does nothing. The saving throw happens on the
**payoff**."* The resist came off the card, which makes the setup land every time — and that is the
rule's own intent rather than a buff: *"the uncertainty sits where uncertainty belongs ... it is
also why a setup is allowed to be cheap."*

It was the only one of its kind in the content, and a pin now holds that: **no step that applies an
opening may carry a resist.** The comment directly above the card already said *Off-Balance is an
opening* while the data disagreed, which is why the pin reads the whole content rather than the one
card.

**2. A save already guards more than conditions.** *The Grey Sickness* prints `verb: "tainting",
resist: "might", dc: 7` and lands no condition at all. That is a useful precedent: the saving-throw
machinery is not condition-shaped, which is what makes traps and ground (§6) cheap to add.

### The difficulties want a rung off  **[RULED 2026-12-13]**

**Re-rung with phase 3, in the same change.** Saves still read the passive score today, where 5 and
7 sit at the right level, so nothing moves now. The day a save reads the hand (§9, phase 3), every
save drops one rung, 5 to 3 and 7 to 5 (9 to 7), and the pins move with it. Weighed and declined:
raising the deck's value curve instead, and keeping the passive read for saves for good.

Reading the save off a hand rather than the whole deck drops a specialist's Might save from **70%
to 40%**, and more ways to save does not recover it. The cause is the deck's curve, not the
approach: the starter deck is **one 3, four 2s, ten 1s**, and a hand of 4 holds that single 3 only
**26.7%** of the time, where the static passive read it every time.

Every save in the game prints **5** (×17) or **7** (×9), while `easy: 3` and `heroic: 9` sit unused
by saves. **Dropping each save one rung — 3 and 5 — restores the level**, and declining to spend
then lands at 30 / 60 / 10, which is exactly where a save sits today. It is a search-and-replace
across 26 steps plus a re-pin, and it moves nothing else in the game.

The alternative is raising the deck's value curve, which fixes saves *and* checks together and
wants its own measurement. Recommended: re-rung now, curve later if at all.

---

## 6. Creature-side saves — build this first

**[DONE 2026-12-01] Two creature cards force one now, and the ordering below was wrong.**

The spec said ground and traps were the cheapest surface. They are not: a trap's condition is
applied by `imposeGround`, whose own note gives a stated reason for having no save — *"the
condition is the zone's, not an attack's, so there is nobody to resist and nothing to draw against.
You are either in the water or you are not."* That reasoning is right for standing water and wrong
for a trap, but changing it means routing ground through the saving throw, and **`resolve.mjs`
imports `ground.mjs`** — so the save would have to move to a module both can see. A real
refactor for a surface with no content on it yet.

**Intent cards turned out to cost nothing.** `#resolveStep` already hands a step's condition to
`resolveCondition`, which already makes the save — so a card printing `condition`, `resist` and
`dc` forces one with **no engine change at all**. What the engine was missing was something else
entirely, found on the way: `signature: { condition, intensity, duration }` was in the NPC schema,
authored on eight creatures, copied by `applyVariant`, and **read by nothing**, so *Envenom*'s
*"it carries whatever you carry"* resolved to a plain Strike.

So phase 0 shipped as: `signatureStep` reads that field, `signature` becomes a **derived
capability** on the precedent `move` already set, *Envenom* keeps its promise, and two new pool
cards force a save — *Foul the Air* (`spray` + `signature`, an Agility save, 3 creatures) and
*Bear It Down* (`grapple`, a Might save, 8 creatures). Eleven creatures, **none of them `pack`**,
which is the constraint this document set.

Ground and traps are still worth doing and are no longer the gate. The note below is kept as the
measurement that made this phase first.

**Measured on 2026-11-29: 26 player-side steps forced a saving throw, and 0 creature-side ones.**

Every creature condition today either rides on an attack that connected (*Dirty Trick*'s Daze,
*Envenom*) or is an **opening**, which is never resisted. Ground zones carry `condition, intensity,
duration` and **no `resist` field**. And the figure that makes a save is the **target**, so a
player's *Overbear* is resisted by a goblin — which has a stat and no deck, and spends nothing.

So **a player currently never makes a saving throw** except when a GM improvises one. Until that
changes, the save economy in §5 has nothing to act on: it cannot be measured, and the card cost
cannot be judged. This is the gate on the rest of the spec.

### What to add

Three surfaces, cheapest first:

| | what | why it is cheap |
|---|---|---|
| **Ground and traps** | a `resist` and `dc` on the region flag | the flag already carries `condition, intensity, duration`; the `trap` effect already exists; *The Grey Sickness* proves a save need not be condition-shaped |
| **Creature features** | a resisted condition on a feature, the monster-side *Venomous X* / *Tainting X* shape | features already carry condition fields |
| **Intent cards** | a save-forcing shape in the common pool | one new pool card joins every creature that qualifies |

Traps first: they are the classic save, they need no creature, and they give the GM a surface that
is not an attack.

### The constraint that must shape the content

**An intent is drawn once per *type*** (core-rules §3), so a save-forcing intent played by five
goblins is **five saves in one round**. [conditions.md](../conditions.md) already measured the
analogous problem for `ignoresArmour` — *"an intent on a swarm's card is five attackers at full
damage in one round, 99.9% to 94.4% against Plate"* — and the same multiplier applies here, against
Effort instead of armour.

With an optional spend that is survivable, because a player can decline. But it is the thing that
would make Effort evaporate through no choice of theirs, so:

> **Save-forcing intents belong on creatures that come alone.** Gate them behind a capability or a
> temperament few creatures have, prefer elites and solos, and **never put one on a `pack`
> creature.**

Approach spread is worth authoring deliberately too. The 26 player-side saves lean hard on Might
(10) and Presence (9); the creature side is a chance to give **Shadow** and **Wits** something to
do, and areas and traps are where Shadow belongs.

---

## 7. The levelling graph

Three grants, following patterns that already exist (`stamina` is granted by 2 nodes at ±1,
`restTokens` by 5, `handSize` by 1):

| grant | state |
|---|---|
| `effort` | **new** — a number, positive or negative, like `stamina` |
| approach hand size | **[BUILT 2026-12-13]** as `skillHandSize`: a base on the sheet, a grant key, and a cap of 6. No node grants it yet |
| approach **prune** | **[BUILT 2026-12-13]** not as a new key: every `prune` reaches the skill deck too, at the player's choice |

The prune is worth doing on its own merits, whatever happens to the rest. The graph's own note on
`shade.footwork` explains why:

> *A card AND a prune, which section 4 says is how a branch keeps a deck from drifting upward every
> level without spending a whole level on pruning.*

That discipline was applied to the action deck and never to this one, while **27 nodes add approach
cards**.

---

## 8. The rename, and how to keep it cheap

The word *skill* appears **1,232 times across 80 files** — 294 in `test/validate.mjs` alone, then
`tray.mjs` 69, `resolve.mjs` 65, `live.mjs` 56, `skill-rules.md` 52.

**Recommendation: rename what a player reads, and leave what a world stores.**

| rename | leave |
|---|---|
| the deck and its cards, in all prose | the card subtype `"skill"` |
| deck slot **labels** (*"Skill Hand"* → *"Approach Hand"*) | deck slot **keys** (`skillHand`, `skillDiscard`) |
| the handbook, core-rules, conditions.md, leveling.md | `decks.skill` on the actor |
| `CARDRPG.skillHandSize` → `approachHandSize` | the `skill` grant key, and `skill-rules.md`'s filename |

Renaming the subtype or the deck slot keys is a **world-data migration** — every existing
character's cards and stacks — for no player-visible gain, since nobody reads a subtype. The prose
and the labels are where the confusion lives, and they are free.

Whether *skill check* becomes *approach check* is a separate call. The deck holds approach cards
either way; the activity has been a skill check since the first draft, and §2's five principles are
written about skills.

---

## 9. Order of work, and what is not decided

| | | unlocks | |
|---|---|---|---|
| **0** | Creature-side saves, as **intent cards** | a player can make a save at all | **done 2026-12-01** |
| 0b | `resist`/`dc` on ground and traps | the GM's non-creature surface | needs the save moved out of `resolve.mjs` |
| **1** | Optional spend, two approaches, the GM's approach picker | the save economy | — |
| **2** | Effort: the counter, the cycling, the 0 sentence, the grant | the clock | — |
| **3** | Passives off the hand with fate; rewrite §2 and §7 | one reading of the deck | — |
| **4** | The graph's three grants, the approach prune first | deck shaping | — |
| **5** | The rename, prose and labels only | the name | — |

Phase 0 before phase 1 is the whole point of this ordering: **the economy cannot be judged until
something can force a player to save.**

### Numbers this spec does not decide

- **Effort's starting value.** Stamina's 14 was measured, not chosen, and Effort's wants the same
  treatment. Setting it to **15** makes level 1 behave exactly as it does today, which turns phase 2
  into a pure refactor; the interesting values are lower. Measuring it properly needs a scene-shaped
  model the simulator does not have — `careers_offduty.py` is the nearest thing and it does not
  count draws.
- ~~**The DC re-rung** (§5)~~ **[RULED 2026-12-13]** one rung down, landing with phase 3.
- **The 26 pairs** (§5), which is authoring.
- Whether *skill check* is renamed too (§8).
