# Card RPG – Skill rules in Foundry

> **Approach card revision, December 2026.** See the [current Foundry rules](../players-handbook.md#3-checks-and-challenges) and [both halves of every card](reference/skills.md). The design history below describes earlier versions. A Borrowed Name, Read the Signs and The Mender's Hand complete the shared thirteen, which is the starting deck. The two occupation cards and the first Way card come with levelling. Each committed card costs one Focus. Draws and replacements are free.

For current play, see [Checks and challenges](../players-handbook.md#3-checks-and-challenges) and [Saves](../players-handbook.md#4-saves). The [Table Board guide](gm/table-board.md) covers setup, costs and updating a world.

## Historical design notes from draft 0.2

The following draft records earlier playtests. Read the current rules in the Player's Handbook and the approach card rules, not here. Retired: passive scores and passive saves, opposed and group procedures, automatic partial results, progress and pressure tracks, Regroup, edges, Push, the one-card check, the Easy to Heroic difficulty table, assistance that adds a rating, and the rule that the skill discard returns only on a rest. Card upgrades, the start-of-scene draw and the Fatigue rule (improvising at value 0) are retired too. Only the ritual, Copy Recipe and Borrowed Dawn paragraphs in section 6 still describe current play.
## Design goals

Out-of-combat play should be fun, not just "draw to pass". The rules aim for:

1. **Choices, not rolls.** You choose *which* card to play and *how* you approach the problem.
2. **Fail forward.** Failure changes the story instead of stopping it. Partial successes come with a cost.
3. **Teamwork.** Your hand rarely has the perfect card, so help from others matters.
4. **Effort is a resource.** Skill cards run out over an adventuring day, so you pick where to push hard.
5. **Same engine as combat.** Cards + items + features + fate + advantage. Nothing new to learn.

---

## 1. Skill deck

Each character has their own **skill deck** of about 15 cards, separate from the action deck.

### Approaches

Every skill card shows one **approach** and a **value** (1–3):

| Approach | Icon (placeholder) | Covers |
|---|---|---|
| **Might** | ✊ | Climbing, breaking, lifting, intimidating, enduring |
| **Agility** | 🌀 | Balance, acrobatics, quick hands, riding, dodging traps |
| **Shadow** | 🌑 | Stealth, deception, disguise, pickpocketing, lockpicking |
| **Wits** | 👁 | Noticing, searching, reading people, tracking, survival |
| **Lore** | 📜 | Knowledge, arcana, religion, history, healing |
| **Presence** | 👑 | Persuading, leading, performing, bargaining, calming |

Every card also carries an **edge**: a line of prose that happens when the card is played, whether or not the check succeeds.  **[FIXED 2026-11-23]** It is **not a bonus** — it is the card's second half, and sometimes its price. *Deck composition* below has the ladder that makes which card to play a decision, and §2's fourth worked check has one being claimed.

```
┌───────────────────────┐
│ 👁 WITS            2  │
│ Sharp Eyes            │
│ Edge: ask the GM one  │
│ yes/no question about │
│ the scene.            │
└───────────────────────┘
```

### Deck composition

- Every deck contains **all six approaches**, so anyone can try anything.
- You start with the same **fifteen** as everybody else, plus **two** your occupation deals in. At creation you are nobody in particular, and the deck says so.
- The **Way** decides what comes after. Walking into a Way deals one card, and each of its branches deals another:
  - Way of Strength — Might and Agility, and the Executioner's branch leans on fear
  - Way of Shade — Shadow, Agility and Wits, and the Duellist's branch on Presence
  - Way of Mind — Lore and Wits, and Spiritualism on Presence
  - Way of Faith — Presence and Lore
- **The deck grows; nothing is taken out.** A Way card joins the fifteen, so a character deep in a Way has **more checks in a day** and draws any one card **less often**. That is the trade in §8 — *a small deck draws your best cards more often, but runs out sooner* — and it is what makes pruning a reward worth granting rather than a chore.
- Specialists play their best approach more often and with higher values. They still sometimes draw a hand without it, which is where teamwork comes in.

| | cards |
|---|---|
| Creation — origin and occupation | **17** |
| A Way, and one of its titles | **19** |
| A Way, and two titles | **20** |

> **[BUILT 2026-11-15] Every character in the game carried the identical fifteen**, because the
> Way trees did not exist when this deck was written and this section said so: *the starter skill
> deck is a generic stand-in until then.* They exist now, so a Way deals its own — **fifteen named
> cards across the four**, one on each trunk and one on each tier-one title.
>
> Faith is wired differently on purpose. Twelve gods stand behind one door, so its three go on the
> Way, the **Vows** and the **Calling** rather than on twelve exclusive titles — a card per god
> would be twelve cards nobody could hold eleven of.
>
> Each obeys the ladder the generic fifteen turned out to be built on: **value trades against
> text**. *Shoulder to It* is a **Might 3** whose edge is a detail; *Read the Room* is a
> **Presence 1** whose edge is the reason you played it.
- Each deck has 1–2 **Inspiration** cards: wild, any approach, value 1. *Edge: draw 1 skill card.*
- **Every card carries an edge**, and the size of the number tells you how much to expect of it. A **3** is nearly all number and its edge is a detail that is occasionally decisive; a **1** is nearly all text and the number is the excuse to play it. You claim the edge when you play the card and the GM rules on it out loud — it is prose, not arithmetic, and nothing resolves it for you.

> **[BUILT 2026-11-15] The ladder was already in the content and nobody had written it down.**
>
> Five of the ten cards carried an edge, and the five were not a sample: **every one of them was a
> value 1** — Break It, Keep Your Footing, Sharp Eyes, The Loud Voice and Inspiration — while every
> 2 and every 3 was a bare number. Content that obeys an unwritten rule exactly is usually obeying
> a real one.
>
> So it is written down and the other five were filled in. The point is the decision it buys: before
> this, the honest answer to every check was *play the highest card that fits*, which is not a
> decision. A hand of four is now four of them.

### Hand and refresh

- **Hand size: 4.** It is a base on your sheet like the action hand's, and levelling can raise it,
  to a cap of **6**. **[BUILT 2026-12-13]** It used to be one number every character shared.
- Played cards go to the skill discard pile.
- **Your skill deck can be clogged too.** Mind **Taint** and **Doubt** both live here
  ([core-rules.md](../core-rules.md) §8). In a fresh four-card hand from the fifteen-card base deck, the
  chance of holding nothing for the called approach averages **33.5%**. Shuffling in one Doubt
  raises it to **36.4%**. If the hand contains that Doubt, the rate is **45.1%**. These figures
  come from enumerating the possible hands in `sim/skill_hand.py`.

---

## 2. Making a check  **[BUILT 2026-11-01]**

> **The skill side was documented in full and entirely unbuilt**, and one piece of the omission was
> load-bearing. `passiveScore` has read `system.decks.skill` since it was written and **that field
> was never declared** — so for every player character it was `undefined`, and the function fell
> through to `system.passive`, which only the NPC model carries. **Every saving throw a character
> ever made used a flat 2**, for every approach, however good their deck was supposed to be. The
> comment above it said *a character derives this from their skill deck*, and a character could not,
> because there was no skill deck.
>
> What exists now: the **skill** card subtype (one approach, a value of 1–3, a `wild` flag for
> Inspiration and an `edge` the table resolves), the three stacks on the character, a fifteen-card
> starter deck, and `resolveCheck` doing the six steps below in that order.
>
> **[CHANGED 2026-12-27] That engine is gone.** The approach cards replaced the card model it
> scored, and after that it had no caller but the tests. A check is scored from the halves played
> (`challenges/selection.mjs` and `challenges/play.mjs`) and settled in one place,
> `challenges/settle.mjs`: refused first if the figure cannot act, then Fate, the `check` moment, a
> bargain that may hold a failure, and whether a token is offered. The training floor went with
> training (approach-cards 0.1).
>
> The first engine's table went with it: the GM's call on the scene, a challenge's Progress and
> Pressure tracks moved by a stamped result, owed twists, help asked of an ally and a Catch Breath
> inside a challenge. Nothing fed any of them once the staged challenge (§3) replaced them.
>
> **The four results are a band, not a threshold**, which is the part worth getting right — and
> because they are a pure function of the margin and the fate card, they are pulled out where the
> validator can ask them rather than read them. A **Critical comes off the card**, so a crit that
> still falls short is a success with a bonus rather than a near miss; a **Miss is a Fail** however
> high the total was.
>
> And the trigger came free. A failed check is an event, which is what Spiritualism's *Hold to the
> Bargain* had been waiting for — it named *a reaction trigger* for one commit, and what it actually
> wanted was a resolver. That is the second time a trigger has fallen out of building the thing it
> fires on, after `cast` fell out of casting.


> **[BUILT 2026-11-02]** The GM's half of a check had nowhere to be said, and two rules went
> missing in the gap.
>
> **Step 1 above is the GM's, and the first build gave it to the player.** The tray offered every
> difficulty from Easy 3 to Heroic 9 to whoever clicked their own card, so a player set the
> difficulty of their own obstacle. Nothing in the software disagreed, because nothing in the
> software had ever been told whose step it was.
>
> **And advantage was unreachable.** `resolveCheck` has taken a mode since it was written; the
> dialog never set one. *A good plan, a clever use of the environment, or a fitting background
> grants advantage* is the GM's main lever and the thing section 3's own worked example turns twice,
> and there was no way to pull it. The same omission, seen twice.
>
> **A call** is that half, and it is one thing rather than a field on everybody's dialog: an
> approach (or any), a difficulty, advantage or disadvantage, and a line saying what the obstacle
> is. It stands in front of the whole party until the GM withdraws it, which is what makes a
> challenge work &mdash; section 3 has several characters answering the same gate in turn, and a
> call that cleared itself would have the GM restate it for each of them.
>
> **A player with no call cannot start a check**, and that is a refusal rather than a default: a
> Normal 5 for an uncalled check would be the same defect wearing a sensible-looking number. Saying
> what you are doing out loud is the step that was always there, and the GM answers it in two
> clicks.
>
> **[RULED 2026-12-24] A player may now play a check nobody called, and it still sets no
> difficulty.** The refusal above was about who sets the number, and that stands: a free check
> draws Fate on the halves played, chat prints the totals, and the GM says what they achieve.
> Nothing in the engine passes or fails it, so no default difficulty creeps back in.
>
> **The player is asked only what is still theirs to decide.** The tool is chosen for them, because
> the engine knows what is equipped and which approach it serves &mdash; it is still shown with its
> situation and still clearable, since *Shadow +2 (locks and mechanisms)* is not a bonus to every
> Shadow check. Push appears only when a same-approach card is in hand, help only when somebody
> could give it, and the approach only when the card is a wild and the call named none. **When none
> of those applies the check resolves on the click**, which is the common case at a table: a called
> obstacle, a card that fits, no tool, no push, nobody helping.
>
> And step 2's approach rule is the engine's to hold now. A card that cannot answer the call is
> **dimmed in place and refused** &mdash; dimmed rather than hidden, because hiding it would hide
> why it cannot be played &mdash; and a wild answers any call, which is the whole reason an
> Inspiration is worth a slot that could have held a 3.

Only make a check when **failure would be interesting** and the outcome is uncertain. Trivial tasks just succeed. Impossible tasks just fail, or need a different plan.

1. The GM describes the obstacle and sets a **difficulty**.
2. You play **one skill card** and **say how** you approach it. The approach must fit the description: you can climb a wall with Might or Agility, but not with Presence.
3. **Total** = card value + **tool** bonus + **feature** bonus.
4. Draw a **fate** card and add **twice** its value (advantage/disadvantage as usual).
5. Compare to the difficulty.

### Difficulty

| Difficulty | Number | Who succeeds reliably |
|---|---|---|
| Easy | 3 | Anyone with a decent card |
| Normal | 5 | Trained, or anyone with a good tool or help |
| Hard | 7 | Specialists with a tool or help |
| Heroic | 9 | Specialists pushing hard with help |

### Results

| Result | When | Effect |
|---|---|---|
| **Critical** | Critical drawn | Success, plus a bonus (extra progress, a useful discovery, ...). |
| **Success** | Total ≥ difficulty | You do it. |
| **Partial** | Total is 1–4 below | You do it, **but** there's a cost: draw a twist card (section 4) or the GM picks a cost. |
| **Fail** | 5+ below, or Miss | You don't do it, **and** the situation changes: draw a twist card. |

How the odds work with the fate deck, counted off all twenty cards. Criticals are folded into
success and Misses into failure, since that is what they are:

| total − difficulty | advantage | normal | disadvantage |
|---|---|---|---|
| **−5** | 10 / 41 / 49 | 5 / 25 / 70 | 0 / 9 / 91 |
| **−4, −3** | 19 / 72 / 9 | 10 / 60 / 30 | 1 / 48 / 51 |
| **−2, −1** | 51 / 48 / 1 | **30 / 60 / 10** | 9 / 72 / 19 |
| **0, +1** | 91 / 9 / 0 | **70 / 25 / 5** | 49 / 41 / 10 |
| **+2, +3** | 99 / 1 / 0 | **90 / 5 / 5** | 81 / 9 / 10 |

**The rows pair up, and that is not a rounding artefact.** A fate card is worth twice its value on
a check, so the swing is always **even** — and the bands are a point apart. Hitting the difficulty
exactly and beating it by one are therefore the same check.

So **a point of total is worth nothing at all, or a great deal, and never a little.** Measured
across the four steps either side of the difficulty it buys **0, 40, 0 and 20** points of success
chance — the fifteen-point average this section records below, and nothing like a fifteen-point
reward at the table. Worth knowing before pricing anything that gives +1.

> **[BUILT 2026-11-02] A check reads its fate card twice as loudly as combat does, and the Partial
> band widened to four to match.**
>
> The deck is sharply peaked &mdash; eight of its twenty cards are a flat nought &mdash; so a draw moved a
> check's total by **0.89** on average and the numbers on a character decided nearly everything. One
> point of card, tool, push or help bought **21 points** of success chance, and a check two below its
> difficulty succeeded one time in ten.
>
> Doubling the card on a **check** gets the swing to **1.79** without touching a single card, which
> is the only reason to do it that way: **the same twenty cards resolve combat damage**
> ([../foundry/hud-spec.md](../foundry/hud-spec.md) §4.3), and reshaping the deck would have widened
> a Strike's spread by half as much again against a combat model measured on this one.
>
> **The band had to widen with it.** A doubled card jumps over a band of two: at one below the
> difficulty the old floor turned 60% partials into 40% partials and 30% flat failures, which is a
> harsher game rather than a swingier one. At four the bands come out at **70/25/5** on the
> difficulty and **30/60/10** one below &mdash; unchanged, which is why the odds above still read as they
> did. The difference is at the far end: **two below went from 10/60/30 to 30/60/10**, so a long shot
> is a real gamble instead of a formality.
>
> Miss and Critical are untouched at **5%** each and the mean a draw adds is still **0.00**, so the
> ladder of 3, 5, 7 and 9 means what it meant. What it costs is that a point of modifier now buys
> **15** points of success chance rather than 21: the scaling of §8 is worth a little less than it
> was the day it was written, which is the trade this change is.
>
> **Saving throws use the same doubled fate swing and four results as skill checks.** The base
> number for a save is the relevant passive score.

> **[FOUND IN CODE 2026-11-02] The odds above are exactly right, and two things about them are
> worth stating that the table does not.**
>
> Asked of the engine against the real twenty-card deck: **70% / 25% / 5%** on the difficulty,
> **30% / 60% / 10%** one below, **10% / 60% / 30%** two below, counting a Critical as the success
> its own row says it is. This is the only place in these rules where a probability is printed as a
> number, and it holds.
>
> **No check is ever certain, in either direction.** A Miss is a Fail whatever the total and a
> Critical is a success whatever the total, so every check carries a **5% floor and a 5% ceiling**
> that no card, tool, push or help will move. A character who needs a 3 and can total 9 still fails
> one check in twenty. That is what makes a **passive score** &mdash; the one number in the game that is
> not drawn for &mdash; the answer to an obstacle that should not be rolled for at all, and it is why the
> GM's panel is worth the space ([../foundry/hud-spec.md](../foundry/hud-spec.md) §5.3).
>
> **And it is a deck, not a die.** The same twenty cards resolve combat damage and skill checks
> ([../foundry/hud-spec.md](../foundry/hud-spec.md) §4.3), drawn without replacement until they run
> out, so a fight spends the deck a later check draws from. The same check, exactly on its
> difficulty, succeeds anywhere between **50% and 100%** of the time depending on which eight cards
> a fight happened to take &mdash; which is the whole argument for the fate panel being a live readout
> rather than a count, and a thing a player can and should count.

### Tools

Items have **skill lines**, just as they have combat lines:

| Item | Skill line |
|---|---|
| Lockpicks | Shadow +2 (locks) |
| Climbing Rope | Might/Agility +1 (climbing) |
| Holy Symbol | Lore +1 (religion, undead) |
| Fine Clothes | Presence +1 (nobles) |
| Healer's Kit | Lore +2 (treating wounds) |

Only equipped or easily reached items count. Pulling something from deep in your pack may take time, which can matter in a challenge.

**A tool helps in its situation, not with its approach.** The line is `Might +2 (climbing)`, and the bracket is the half that matters: a Climbing Rope is worth two points going up a wall and nothing at all shoving a stuck door, which is also a Might check. **Say which tool you are using and what it is doing**; the GM says whether it applies. Nothing is added for you.

> **[FIXED 2026-11-15] The dialog used to pre-select the best tool for the approach**, and the
> comment defending that conceded the case against it in its own last sentence — *a tool's bonus
> is situational, and only the table can say whether this is a lock.* A modifier that defaults to
> **on** is a modifier that gets applied: clearing it requires noticing it, and the player holding
> the rope is the last person who will notice. It is offered first in the list now, and the list
> opens on *no tool*.

> **[BUILT 2026-11-02] Eleven of the fourteen tools could never be trained, so a tool names the
> training that unlocks it.**
>
> The cap above is the one place in the game where a training changes a number, and the first
> implementation decided *trained* by matching the tool's **last word** against the trainings the
> character held. So a Healer's Kit went looking for a training with *kit* in it. Lockpicks,
> Climbing Rope and Hunting Traps happened to work; the other eleven could not, and four of them
> could never reach the bonus printed on them at all: **Healer's Kit, Repair Kit, Smith's Hammer and
> *The Kit***, which is the Burglar's Signature, halved for ever by a string match.
>
> A tool now names its training and the comparison is exact. **A tool that names none is not
> capped**, which is the honest reading for a +1: the cap exists because the training does. And the
> invariant that replaces the guess is the one worth having &mdash; *a bonus printed on a tool must
> be reachable* &mdash; so every tool over +1 names a training and every training it names is taught
> by a node. One of them was taught by nothing: **treating wounds**, now on the cloister's infirmary
> and on the school that already names what a body is made of.

**Training:** anyone can use a tool, but an untrained user gets at most **+1** from it. Trained users get the full bonus. Training comes from backgrounds and from the Way graphs, where it is one of the benefits a node can offer ([leveling.md](../leveling.md) §4).

**And a trained hand does not fumble.** On a check your training covers, **the card you play counts as at least 2**. Say which training you are claiming; the GM says whether it covers this. It cannot lift a 2 or a 3, so a specialist's good hand plays exactly as it did — a floor is worth most on the hand you did not want, which is what competence feels like from the inside.

> **[BUILT 2026-11-15] A training was worth one thing and it needed an object.**
>
> Lifting the cap on a tool is a real reward and a narrow one: **ten of the sixteen trainings a node
> can teach reach no tool at all**, and nine of those never will. *Riding*, *oratory*, *sleight of
> hand*, *the rule of an order* — there is no catalogue entry for having done a thing since you were
> six, and §2's own audit called them *practices* and said so. They were rewards that moved no
> number anywhere in the game.
>
> A floor needs no object, so it is the dial those rewards were missing. **Two and not three**:
> three would make a trained character's every card their best card and the deck stop mattering,
> while two removes the disaster — holding nothing but a 1 for the approach that was called —
> without touching the ceiling.
>
> **The engine does the arithmetic and the table makes the ruling.** It offers only trainings the
> character actually holds, because that is the half it can know; whether *lockpicks* covers the
> thing in front of you is a sentence about the fiction. The claim is printed under the result in
> the words you chose, for the same reason the advantage claim is: a claim the table cannot see is
> the only kind that could be abused.
>
> It does not rescue an improvised check. Drawing from an empty deck is fatigue, and having once
> been taught something is not a card in your hand.

> **[FOUND 2026-11-07] Twenty of the twenty-four training grants on the Way graphs changed no
> number anywhere, and the check that would have found it had only ever been run backwards.**
>
> The invariant written above runs from the **tool**: every tool over +1 names a training, and every
> training it names is taught by a node. Both halves held. Nothing had ever started at a **node**
> and asked the other question — *does the training this node teaches reach anything?* — and the
> sentence directly above is what makes that question load-bearing: **a tool that names no training
> is not capped.** So a training naming no tool over +1 uncaps nothing, and the node that taught it
> handed over a reward that reads like one and is arithmetically zero.
>
> Asked for the first time: **23 distinct trainings, taught by 24 nodes, and 3 reached a tool.** The
> eight most vivid names on the list were among the dead — oratory, disguise, riding, reading,
> appraisal, siege engines, the holy books, sleight of hand.
>
> **Three were fixed by reading the catalogue rather than adding to it.** *Climbing Rope*, *Hunting
> Traps* and *Gaming Set* sat at +1 beside nodes teaching `rope and climbing`, `traps` and `games of
> chance`: the tool and the training had been written as a pair and the link was never made. Each is
> **+2** now and names its training ([equipment.md](../equipment.md) §3), which cost no new content and
> turned three rewards worth nought into three worth a point each — **about 13 points of success
> chance**, by this section's own measure.
>
> **The remaining seventeen are two different problems and neither is a typo.**
>
> | | Which | What they want |
> |---|---|---|
> | **8 want a tool nobody wrote** | appraisal, disguise, tattooing, firearms and their cleaning, siege engines, reading, reading and writing, the holy books | scales, a kit, needles, a cleaning kit, a quadrant, a book. Each is a catalogue entry, and a catalogue entry is a **commission** |
> | **9 are not tool trainings at all** | shield and club, shield and formation, the knife, close protection, riding, oratory, liturgy, sleight of hand, the rule of an order | nothing. They are **practices**, and *a tool type at the full bonus* does not describe a practice. They want a different reward kind, and which one is a design decision |
>
> The list is pinned whole, so it can only get shorter and a node teaching a **new** dead training
> cannot be added quietly. **That is the failure the first direction could never catch**, and it is
> the fourth time this project has met the same shape: a rule stated in one direction, checked in
> that direction, and false in the other.

### Features on a check  **[BUILT 2026-12-05]**

Step 3's **feature** bonus is the one term in a check that is about the character rather than about
the obstacle or the equipment. Ten features add to one, and each belongs to a **bonus group**
(core-rules §5), because a check obeys the same cap an attack does: **at most one bonus from each
group**.

| Approach | Your flesh (1) | Your practice (2) | How the world sees you (6) |
|---|---|---|---|
| **Might** | *Heavy Bones* | *Hard Hands* | — |
| **Agility** | *Loose Joints* | *Light Step* | — |
| **Shadow** | *Small Hands* | *Quiet Worker* | — |
| **Wits** | *Sharp Ears* | *Quick Eye* | — |
| **Lore** | — | *Well Read* | — |
| **Presence** | — | *Well Spoken* | *Good Name* |

Each is **+1**, and the columns **stack**: a character with *Hard Hands* and *Heavy Bones* shoulders
a door at +2, because muscle and practice are different kinds of help. Two features in the *same*
column never stack, and a **tool** (group 3) adds beside any of them — so the deepest a check can go
is **three rungs**, one per group.

**Every approach but Lore carries two kinds of help, and Lore's missing one has a reason.** Might,
Agility, Shadow and Wits pair flesh with practice; Presence pairs practice with station. Lore has no
flesh half and never will, for the reason below.

> **A widening, not a second point.**  **[RULED 2026-12-05]**
>
> A bonus in a group you already fill is worth **nothing** — the engine keeps the best one and shows
> the player the other as *blocked* — while a bonus in a group you do not fill always lands. So the
> way to make a character better at something is **another kind of help**, not a bigger number:
> *Hard Hands II* would be one point in a slot that was already full.
>
> It also leaves *Strong* alone, which matters: *Strong* is a **blow** (+1 damage on a Strike with a
> Heavy item) and *Heavy Bones* is a **check**, and a feature carries one bonus apiece, so the two
> halves of being strong are two slates by construction. They can never block each other, because
> no roll in the game reads both.

> **[RULED 2026-12-05] *Good Name* is **station**, and that is where the sixth group gets its first
> feature.**
>
> It read *+1 on Presence checks* under **training**, and its own text is *people have heard of you,
> and most of it was good* — which is core-rules §5's *how the world sees you*, not *your practice*.
> So it moved **while the move was still free**: nothing else bonuses Presence today, the group is a
> cap on nothing, and no number anywhere changes. The day somebody writes a practised tongue the two
> will stack, where under the old grouping one of them would have been blocked for no reason a
> player could read.
>
> **[BUILT 2026-12-06] And the practice column is filled: *Well Spoken*, +1 on Presence checks.**
>
> This paragraph used to say the column was empty *on purpose, and the reason is doors rather than
> taste* — that the twelve backgrounds grant one feature each and are full, that the only
> alternative was a node on the Duellist or Spiritualism run, and that it would cost a re-pin of
> [leveling.md](../leveling.md) §5b's curve. All three were wrong.
>
> **Five of the six practised features have two doors**, a background *and* a level-7 node, and the
> node's shape is a `knowHow` beside the feature: *Shadowing* and Quiet Worker, *Tumbling* and
> Light Step, *Stablework* and Quick Eye, *The Watch* and Seen Worse. Presence already had both of
> its doors for *Good Name* — Vintner, and *Alley Work*, **a crowd that is about to turn**. Nothing
> rations features by Way; that rule is about masteries and expertises. And §5b's invariant is the
> mean reward at levels **8 to 11**, while every one of those precedents sits at level **7**, so
> the curve never came into it.
>
> **What decided it was the asymmetry.** A check takes one bonus per group, so four approaches
> carry +2 of feature help and two carried +1. Lore is short for a reason anybody can read. Presence
> was short for none. And *how the world sees you* is not an argument against practice — it is the
> argument for the **station** group, which already holds *Good Name*; refusing a trained mouth on
> top of it double-counts the same idea, in the one approach whose trained half is the most ordinary
> training there is. Oratory is taught, in rooms, by other people.
>
> **Its door is *The Drums*** (faith, level 7, *working a crowd into a state*, opening the
> Flagellant) — the thinnest rung at that level and already on the subject. The Duellist's
> *Politician* is the more obvious trained speaker and was passed over because that run already
> hands over *Light Step*, and two of the six on one branch is a concentration nobody asked for.

**Lore is the only approach with no body half, and that is the one clean no on the list.** Nothing in
anybody's flesh has ever taught them what is written down; an approach whose content is *knowledge,
arcana, religion, history* is practice the whole way through.

> **[REOPENED 2026-12-05] Shadow has one after all, and *dexterity* is what showed it.**
>
> The refusal used to read: *Shadow's content is craft — deception, disguise, pickpocketing,
> lockpicking — and the half of going unseen that is not practice is already in your hands and on
> your feet, which is what the tool group is for.* That is a good argument about **stealth** and a
> bad one about **fingers**. §1 prints *pickpocketing* and *lockpicking* under Shadow, which is
> dexterity in every other game's vocabulary, and steady hands you were born with are flesh as
> plainly as heavy bones are. *Small Hands* is the body half of the fine motor work; the refusal
> still stands for the half it was actually about.

> **[RULED 2026-12-05] Whose hand is it — Agility's or Shadow's?**
>
> §1 prints **quick hands** under Agility and **pickpocketing, lockpicking** under Shadow, and those
> are the same hand doing jobs one list apart. The line is **what the hand is for**, not how fine the
> work is:
>
> - **Agility** is a hand that has to be **fast**: catching a dropped lamp, grabbing a ledge, a
>   rein, a thrown rope. Speed under pressure, and nobody minds being seen.
> - **Shadow** is a hand that has to be **unnoticed**: a lock, a pocket, a seal lifted and replaced.
>   Patience and not speed, and being seen is the failure.
>
> So *quick hands* keeps its place and means what it says. A lock under a guard's eye is **Shadow**
> — the difficulty is the guard, not the lock.

### A feature is help when you try; a mastery is what you are

A feature bonus reaches a **check**. *Heavy Bones* helps a Might check you make to push a giant.
Your passive Might supplies the save when the giant shoves you. [Passive scores](#passive-scores-for-every-approach)

That is the division rather than an oversight, and it falls straight out of what a saving throw
already is:

> A check is something you **chose** to attempt. A saving throw is something that **happened to
> you**.

So the two halves of what a traditional stat does are two different rewards here. **A feature is the
*trying* half** — spice, rung 3, one bonus per group. **Mastery adds directly to your passive** —
narrow, rung 1. Improving the card that supplies your passive can raise it too.

> **[RULED 2026-12-05] Every approach has a mastery now, because two of them had a save nothing
> could improve.**
>
> A mastery used to exist for four approaches of six — each Way went deep on one of its two and
> shallow on the other — and that was written up as scarcity: *the deeper step is scarcer.* The trap
> deck ended the argument three weeks later. Every trap in the game is resisted with **Agility or
> Shadow**, a mastery raises the passive a save uses, and **Agility had no mastery**: a character
> could level eleven times and not get better at not stepping on things. Wits was the same.
>
> So a Way may now go deep on **each approach it already has an expertise in** — Strength takes
> might and **agility**, Shade shadow and **wits**, Mind and Faith one each because theirs are lore
> and presence and they share them. *Nobody scales an approach that is not their Way's* is the half
> of the old rule that mattered and it is untouched.

### What else can touch a save  **[2026-12-05]**

A save uses your **passive**, the **effect's difficulty**, and **fate**. Condition saves can draw
with advantage or disadvantage from conditions that affect the named approach. **Traps use a
normal fate draw** and compare it with the better of your Agility and Shadow passives. Feature and
tool bonuses, training, know-how, pushes, Help, and advantage or disadvantage from a skill-check
call or claim apply to checks. A save has no step for choosing those modifiers.

| | Reaches a save today | The shape it should take |
|---|---|---|
| **Circumstance** | Condition saves can draw with advantage or disadvantage from an applicable condition | Two sources of advantage still give one. Advantage and disadvantage cancel. |
| **An item** | no | **Advantage on a named save**, not a number, and only while **worn**. A tool bonus is wrong by construction: a tool applies when you *say* it does, and nobody gets to say anything |
| **A spell** | A spell can leave a **condition** that affects a later condition save | A ward may also intervene after a failed save under its own rules. |
| **A reaction** | **yes** — a prepared **Endure** ward stops the condition outright (since 2026-12-11; from 2026-12-05 a Brace turned the Fail into a Partial, until Brace was removed) | The answer is a **card you chose to spend** rather than a bigger number, and now it is a ward you prepared |

> **[BUILT 2026-12-05, SUPERSEDED 2026-12-11: there is no Brace, and only an Endure ward answers a failed save] A reaction can answer a save now, and it is a Brace.** A failed **check** had
> raised an event since Spiritualism's pact was written and a failed **save** raised nothing, so the
> one roll a player never chose to make was the only one they could not spend anything on. A
> **Brace** turns it into a Partial, which is the conversion the failed check already used, and the
> price is what every reaction costs: the card and the stamina. [core-rules.md](../core-rules.md) §3
> has the rule.
>
> **What decides is the policy that already existed** — *a reaction fires when it stops a Wound or
> stops you being dropped* — so no new threshold was invented. Which is also the limit: it covers a
> save against **damage** and not one against a **condition**, because both halves of that doctrine
> are about Health and what makes a condition worth a card is a number nobody has argued for yet.

**The body column is handed out by where you were born**, which is the one part of character
creation that is about you before you decided anything. Three **origins** grant one each — **The
Iron** gives *Heavy Bones*, **The Amber** gives *Loose Joints*, **Solemn** gives *Sharp Ears* — and
the other twelve places grant none, by the same argument the three languages on that list already
make: most places do not shape the people who grow up in them, and the three that do are named as
such in the world file.

An occupation teaches and a place is in your bones, so the practice column stays where it was: four
of its six are granted by an occupation and the other two by a node in a Way. None of this touches
the reward curve in [leveling.md](../leveling.md) §5b, because an origin is free and the curve is
measured over levels.

### Push and help

- **Push:** play a second card of the **same approach** from your hand to add its value. This costs you more cards and lets a specialist reach Hard and Heroic checks.
- **Help:** another character plays **any** card and describes how they help. Add **+1**, or **+2** if their card has the same approach. Only one helper per check. If the check fails, the helper shares the consequences.
- **Advantage:** a good plan, a clever use of the environment, or a fitting background grants advantage. Disadvantage works the same way for bad conditions.

### Four checks, worked

The three characters below are not pregenerated: each is an origin and an occupation, which is
everything character creation hands over.

| | **Mira** — The Core / Street Urchin | **Osric** — Regensburg / Soldier | **Pell** — The Ruby / Card Sharp |
|---|---|---|---|
| Gear | Fine Clothes *Presence +1*, **Lockpicks** *Shadow +2*, Dagger | Light Helm, **Repair Kit** *Lore +2*, Spear, Leather Armour | Signet Ring *Presence +1*, **Gaming Set** *Presence +2*, Dagger |
| Feature | Light Step *Agility +1* | Steady *(no approach bonus)* | Tough *(no approach bonus)* |
| Trained | lockpicks | armour and its repair | games of chance |

**1. A training is a sentence, and it is worth saying.** *The counting-house door. Shadow, Normal
5.* Mira plays **Out of the Light** (Shadow 1), her Lockpicks are **+2** — she is trained, so she
gets the full bonus — and Osric holds the lantern for **+1**. Total **4** against 5, which is
30 / 60 / 10.

> *"I have been picking locks since I was eight. This is lockpicks."*

The GM agrees, so the card counts as **2** and the total is **5**: 70 / 25 / 5. One sentence took
her from losing the door two times in three to taking it seven times in ten. Said on a night with
nobody holding the lantern it would have moved the total from 3 to 4 and the odds not at all —
which is the even step above, and the reason a floor is worth claiming out loud rather than
assuming.

**2. The best card is not always the card.** *Get the forged writ onto his desk. Any approach,
Normal 5.* Two cards in Mira's hand answer a call that names no approach:

- **Nimble Fingers** (Agility 2) with Light Step: total **3**, which is 30 / 60 / 10
- **Out of the Light** (Shadow 1): total **1**, which is 10 / 60 / 30 — *edge: nobody can say afterwards that it was you*

She plays the 1. A Partial on Nimble Fingers is *the writ is on the desk and the clerk saw who put it
there*; a Partial on Out of the Light is *the room noticed something and nobody can name her*. The
number is worse and the failure is survivable, which is the whole of what an edge is for.

**3. What a training is worth, measured.** Osric borrows the picks for the same door. He is not
trained in them, so the tool **caps at +1**, and he has no training to claim, so no floor:

| | card | tool | total | against 5 | |
|---|---|---|---|---|---|
| Osric | 1 | +1 *(capped, untrained)* | 2 | −3 | 10 / 60 / 30 |
| Mira | 2 *(floored)* | +2 | 4 | −1 | 30 / 60 / 10 |

Three times the success and a third of the failure, out of one word on a node, and not one larger
number printed on a card.

**4. A heckle, and talking your way out of it.** *Convince the house you are losing honestly.
Presence, Normal 5.* Pell plays **The Loud Voice** (Presence 1) with the Gaming Set at **+2** — he
is trained in games of chance and a crooked table is games of chance. He claims the training, so
the card counts as 2: total **4**, which is 30 / 60 / 10.

Then the mark's friend starts needling him. **Heckled** means he draws with disadvantage, and at
one below the difficulty that is 9 / 72 / 19.

> *"I have been buying his drinks all night. He owes me the benefit of the doubt."*

The GM allows it, and **advantage and disadvantage cancel** — they do not sum, here or anywhere —
so he is back to a normal draw at 30 / 60 / 10. Under the result:

```
Presence 2 (printed 1, trained) · Gaming Set +2
advantage claimed: buying his drinks all night; checking while Heckled;
advantage and disadvantage cancel;
this card's edge — Everyone nearby hears you, and knows it was you.
```

That last line is not a reward. The Loud Voice says what it says whether or not he wanted it, and
at a table he is trying to leave quietly it is the price of the card.

### Opposed checks

When someone is actively working against you — a guard watching for you, a merchant haggling back, a thief you're chasing — the opposition isn't a difficulty number, it's a character.

- **The player always plays and draws.** NPCs never draw fate in an opposed check.
- The NPC's **resistance** is a flat number the GM sets, the same scale as difficulties:

| Opposition | Resistance |
|---|---|
| Untrained, distracted, or not expecting trouble | 3 |
| Competent and paying attention | 5 |
| Trained specialist, or alerted and hunting you | 7 |
| The best in the region, forewarned | 9 |

- Compare your total to the resistance and read the result off the normal table (Critical / Success / Partial / Fail).
- **A specialist NPC's tactic or motivation** can give you disadvantage instead of raising the number. Prefer that: it keeps the numbers readable and gives players something to play against.
- **The number starts at the opponent's passive.**  **[2026-11-15]** Target them and the call opens on their passive for the approach you ticked, which is the one number that can be read rather than judged: a passive is what somebody brings to a thing they are not actively trying at. It is a starting point and not a verdict.
- **A creature has six of them, and they differ.**  **[2026-11-15]** Every creature in the roster carries a passive per approach, derived from its weight class and what it can do. So sneaking past the Cat God opens at 8 and past a Smash Beetle at 2, and the number the call offers changes when you change which approach you are attempting &mdash; which is the whole reason to ask the question that way round.

  The six are what the creature is good at, exactly as a character's are, and they double as the difficulty of beating it there. That is one number doing two jobs, and it is the same one number a character's passive has always done: your passive Presence is both how persuasive you are and the difficulty of persuading you. Where the two readings part company &mdash; a fanatic is easy to talk round and impossible to talk round, depending which job you are reading &mdash; the GM raises the number, which is what the call is for.
- **Any number, not only the four rungs.**  **[2026-11-15]** The ladder above is where most calls sit, not a list of the legal values. A watchful guard is a 6 and a patrol of them is an 8, and typing the number is less work than a rule for adding opponents up.
- **More than one opponent is priced by the GM, not by a formula.** Two guards are harder than one and eight are not four times harder than two, and no arithmetic this game could carry would say so better than the person running them. Raise the number, or hand out disadvantage, or both: the call takes all three.
- **Player against player** (an arm-wrestle, a bluff between characters): both play a card and draw fate; the higher total wins, and the active character wins ties.

This keeps all uncertainty on the players' side of the table, so the GM never rolls against them in secret.

### Group checks  **[REWRITTEN 2026-11-15]**

When the whole party has to get past the same obstacle: crossing a chasm, sneaking past one gate, keeping a story straight.

**The old rule was one check for everybody**, with the others helping or dragging it down. That reads well and plays badly: it hands one player the whole scene, and a group of five has four people watching. It also made the consequence collective, so the character who was good at it paid for the character who was not.

- **Anyone whose passive in that approach meets the difficulty is through.** No card, no draw.
- **Everyone else makes a normal check.** The ones already through may help, by the normal rules.
- **Consequences are personal.** Your Partial costs you something; your Fail is your twist. The character who got over the wall cleanly does not pay for the one who did not.
- **At most two twists, however many came up short.** The worst single result draws its own, and everybody else shares one. See section 4.
- **When the group splits up** on purpose, two over the wall and two through the cellar, that is two checks, and usually a challenge rather than a single check.

A value 3 card gives a passive of 5 before Mastery. Set the difficulty against the actual scores to
see who gets through. A character with that card and one Mastery in the approach passes a difficulty 6.

### Passive senses

Some things you notice without trying: an ambush waiting in the trees, a lie in a friendly sentence, a tripwire across a corridor. These never cost a card.

Use the party's highest passive Wits when the whole group could notice the same thing. Compare
that score with the difficulty. A passive Wits of 5 notices anything Normal or easier.

**No card is played and no fate is drawn.** The GM tells you what you notice. If you have to look
or search for something your passive would miss, make a Wits check.

### Passive scores, for every approach

> **[BUILT 2026-11-02] The passive scores were right and nobody could see them.** `passiveScore`
> has computed all six correctly since the skill side was built, and no interface anywhere showed
> one to the person whose decision it serves. That is the same shape as a reward nobody can read:
> the arithmetic was there and the answer never reached anybody.
>
> **The panel's job is subtraction.** This section's own rule is *only make a check when failure
> would be interesting*, and a party whose best Wits is 6 simply notices a Normal 5 &mdash; no call, no
> card, no fate draw. **The fastest check is the one nobody makes**, and that is the only reason
> this is worth building before the things it competes with.
>
> It reads as **one row per approach, the party's best and who holds it**, because six numbers times
> four characters is twenty-four numbers to scan mid-sentence and the question is almost always
> *does anyone notice*. Folded open it gives the grid, so the GM can see who else could be asked.
>
> **Three states against a live call**, and the middle one is the only one that needs a check at
> all: the passive already meets the difficulty, or a card could carry it, or their best card in
> hand still falls short and asking is cruel. It is the comparison the check itself makes, printed
> where the decision is taken.
>
> The panel shows the same passive score as cards move between the draw pile, hand, and discard.
> A GM who wants uncertainty calls for a check.

The passive-sense rule is not really about Wits. It is the game's way of turning **a deck into a
number**, and it works for any approach:

> **Character passive = best matching skill card in your whole deck + 2 + Mastery in that approach.**

Count the draw pile, hand, discard, and Spent cards. A wild card matches any approach. If no card
matches, use 0 for the card value. Add 1 for each Mastery in the approach. Feature and tool
bonuses, training, know-how, conditions, injuries, and advantage or disadvantage do not change
the passive calculation. An NPC uses its listed resistance for that approach, or its base
passive if no approach-specific value is listed. Add the NPC's elite modifier when it has one.

| | |
|---|---|
| **Might** | shoving a door that is already giving way, holding a rope, not being moved |
| **Agility** | keeping your feet, flinching out of the way |
| **Shadow** | not being the one they look at |
| **Wits** | noticing — the case written above |
| **Lore** | knowing a thing without having to think about it |
| **Presence** | not being cowed |

**This is your stat line, and it is a consequence of your deck rather than a thing you buy.** A
character with one Might 3 is strong whenever strength is not the point; a character with four Might 1s
is reliably strong *when they try* and unremarkable the rest of the time. Two characters with the same
passive score can be very different in a challenge, which a stat line cannot express.

Removing your only Might 3 lowers your passive Might if your other matching cards are weaker.

### Saving throws

A check is something you **chose** to attempt. A saving throw is something that **happened to you** —
the trap fires, the spell lands, the floor gives way — and the difference is the whole of the rule:

> **A saving throw is your passive score plus twice the value of the fate card, against the difficulty.**
> It costs no skill card, because you did not choose to make it.

That is deliberate. Charging a card for something imposed on you is what makes saving throws feel
punitive in other games, and here it would be worse than punitive: it would mean **bad luck shortens
your day**, since the skill deck only refreshes on a rest.

Fate *is* drawn, which is what separates a save from a passive sense. Noticing is a floor and should be
dependable; surviving a trap is a moment and should not be.

Everything else is the machinery already in this section:

| | Passive sense | **Saving throw** | Skill check |
|---|---|---|---|
| Who starts it | nobody | the world | you |
| Number from | passive score | **passive score** | the card you play |
| Fate drawn | no | **yes** | yes |
| Costs a skill card | no | **no** | yes |
| Difficulty | the difficulty table | the difficulty table | the difficulty table |
| Results | pass / fail | **the results table** | the results table |

On a **Critical** or **Success** you resist the effect. A **Partial**, 1–4 below the difficulty,
means the effect is reduced as its rules describe. A **Fail** takes the full effect. A Miss is
always a Fail, and a Critical card always resists.

### What this game does instead of a saving throw

Not everything that would be a save elsewhere should be one here. Where another game rolls to **avoid a
lasting effect**, this one often hands you the lasting effect and makes it a card:

| Trad save | Here |
|---|---|
| Poison | the **Poisoned** condition (core-rules §7) — Dazed and N damage a turn, running out when its duration does |
| Disease, corruption | **Taint** goes into a deck (core-rules §8). No roll. It is in you now, and it is still there next week. |
| Massive damage, death | **Wounds** and the Unconscious rules (core-rules §8) |
| Fear, horror | **Fear** in the action deck and **Doubt** in the skill deck (core-rules §8), both dealt by `terrify`: a shriek puts Fear in your legs, a thing you cannot unsee puts Doubt in your head. **[BUILT, noted 2026-12-13]** Doubt is the skill-deck card ideas.md called Madness |

This is the better trade in a deck game, and it is worth reaching for first. A save is a moment that
passes; a card is a thing you keep drawing, and it tells the story of what happened to you every time
it comes up.

---

## 3. Challenges  **[BUILT 2026-11-02]**

> **The tracks are the only part of this section that is arithmetic, and they were the cheapest
> thing in the game to build** &mdash; because `checkOutcome` already decides which of the four results a
> check produced, and the table below is the only other thing that reads it. Critical +2, Success
> +1, Partial +1 and +1, Fail +1 and a twist: a lookup, not four branches.
>
> **A challenge lives on the active scene beside the call**, because it is a state of the table that
> several people act into and nobody's sheet owns. The two tracks render as bars rather than
> fractions: the question a player asks is *how much room is left*, and a length answers that faster
> than a pair of numbers.
>
> **Only the GM's client records a result**, which is a fact about Foundry rather than a policy: a
> scene flag is the GM's to write and a player resolves their own check. So the result travels as a
> flag on the chat message and one hook moves the tracks. That also keeps the check itself ignorant
> of challenges, which is right &mdash; a check is a check whether or not one is running.
>
> **Neither track is clamped.** A full track is reported and the GM decides what it means, because
> both endings this section describes are about fiction: *progress full* is a success whose
> cleanliness is the pressure left over, and *pressure full* should open a new situation rather than
> close the road.

Bigger situations (infiltrating a manor, chasing a thief, negotiating a treaty, crossing a mountain) are played as **challenges** with two tracks:

- **Progress** (e.g. 6): how much you need to achieve.
- **Pressure** (e.g. 4): how much can go wrong before the challenge fails or turns ugly.

Each round, every character may take **one** action: a check, a help, or something else that fits.

| Result | Progress | Pressure |
|---|---|---|
| Critical | +2 | – |
| Success | +1 | – |
| Partial | +1 | +1 |
| Fail | – | +1 (and a twist) |

- **Progress full:** you succeed. The better the remaining pressure, the cleaner the success.
- **Pressure full:** the challenge fails or changes. The alarm sounds, the thief escapes, the duke walks out. This should lead to a new situation (often combat), not a dead end.

The GM can make some steps **require** a specific approach ("the gate guard needs Presence or Shadow"). Then the right card in the right hand matters, and players have to plan as a group.

### Regroup

Instead of a check, a character may **Regroup**. (It was called Catch Breath; that name now means
only the fight's +2 Stamina, so the two are never confused.)
1. **Pressure +1.** The other side gets time: the guards change shifts, the duke grows impatient.
2. Shuffle your skill discard pile into your skill deck.
3. Set aside **1** card of your choice from it as **Spent** until your next rest.
4. Draw up to hand size.

### Example: sneaking into the baron's manor

Progress 5, Pressure 3.

1. **Kira** (Shade): 🌑 Shadow 3 + lockpicks +2 = 5 vs Hard 7. She draws +1 for a total of 6, which is a **partial**. The lock opens, but a twist card reveals that a guard dog has noticed something. Progress 1, Pressure 1.
2. **Brom** (Strength): only has ✊ Might in hand. He describes **helping** Aldren by lifting him up to a balcony.
3. **Aldren** (Mystery): 🌀 Agility 1 + Brom's help +1 = 2 vs Normal 5, with advantage for the good plan. Two fate cards: +2 and −1. He uses +2 for a total of 4, which is a **partial**. He's on the balcony but snagged his cloak, which is left hanging. Progress 2, Pressure 2.
4. ...

---

## 4. Twist deck (GM tool)  **[BUILT 2026-11-02]**

> **Thirty cards of eight kinds, and the counts are checked against the table below** &mdash; because
> the counts are the tone, not arithmetic. Changing one changes what the game feels like, so the
> numbers live in one place and the validator reads them from this document.
>
> **It is never forced by a result.** Nothing in the engine draws a twist: a Partial's and a Fail's
> chat line say one is owed, and the deck is a button on the GM's tray. This section is explicit
> about why &mdash; *the GM can always choose a cost directly... the deck is there for when inspiration
> runs out, not to override the GM* &mdash; and about putting back a card that makes no sense here, which
> is a thing only a person can judge. *Twist ×2* is the same button for a dramatic failure.
>
> **Two of the eight are not only prose**, and both are named here as exceptions: **Time** carries
> the extra point of Pressure, and **Opening** is flagged as the one that gives. Everything else is
> a question for the GM to answer, which is why a twist has a cost in words and no effect field.
>
> Drawn to a discard and reshuffled when the deck runs out, which is the only shuffle rule it has.
> Whispered to the GM, because a twist arrives as a decision rather than an announcement.

A **twist deck** of 30 cards helps the GM improvise costs and complications. On a **Partial**, the twist is the price of success. On a **Fail**, the twist *is* what happens instead.

Each twist is a question, not a script: the card names the kind of trouble, the GM says what it looks like here.

### The eight twists

| Twist | Copies | What it costs | In a sneak scene | In a negotiation |
|---|---|---|---|---|
| **Noise** | 4 | Attention. The opposition now knows something is wrong. | A guard shouts "Who's there?" | Someone overhears. |
| **Time** | 4 | The clock. One fewer failure is allowed in this challenge. | It takes far longer than you had. | They ask for a break to think. |
| **Gear** | 4 | A tool. It breaks or is lost: no tool bonus until repaired or replaced. | A lockpick snaps in the lock. | You had to give something away. |
| **Burn** | 5 | Cards. Burn 1: discard one approach card of your choice. Its slot stays empty until the scene ends or you rest. | The climb takes everything you had. | The argument wears you down. |
| **Hurt** | 3 | Health. Lose 2 Health, or gain a condition that fits. | You fall the last stretch. | Your reputation takes the damage. |
| **Arrival** | 4 | Someone new. A third party walks into the scene. | A patrol turns the corner. | A rival arrives. |
| **Secret** | 2 | Information, in either direction. You learn something unwelcome, or they learn something about you. | The room holds something you weren't meant to find. | They know about your past. |
| **Opening** | 4 | Nothing — this one gives. The complication also creates an opportunity. | The dog bolts, but it opens a door. | An unexpected ally speaks up. |

That's **30** cards. The counts are the deck's tone: *Burn*, *Noise*, *Time*, *Gear*, *Arrival* and *Opening* are common, so most twists push the story sideways rather than hurting anyone. *Hurt* and *Secret* are rare, so they land hard when they come.

### Using the deck

- **Draw one card** and apply it. Shuffle when the deck runs out.
- **Draw two and pick** when the failure was dramatic, or when the first card doesn't fit the scene at all. Never force a twist that makes no sense — put it back and draw again.
- **Opening on a Fail** is the fail-forward valve: you didn't do the thing, but a new road opened. If every twist in a session has been bad news, the GM should reach for this one.
- **The GM can always choose a cost directly** instead of drawing. The deck is there for when inspiration runs out, not to override the GM.
- **At most two twists per obstacle**, however many characters came up short.  **[2026-11-15]** The worst single result draws its own and everybody else collapses into one shared cost. Five twists for five failures is the deck narrating the scene instead of the GM, at length, and the fifth card is never the interesting one.
- **A twist belongs to whoever earned it.** Name the character when you draw, because a cost nobody can place is a cost that lands on nobody.
- **Twists stack with the challenge tracks.** A twist on a Fail is *in addition* to Pressure +1, not instead of it. Only *Time* adds a second point of Pressure.

### Twists outside a scene

In **downtime** (section 6), read every twist as a story hook rather than an immediate cost: *Arrival* is a rival who notices your research, *Secret* is a buyer who shows unusual interest, *Gear* is a supplier who fails you. Downtime twists should create the next adventure.

---

## 5. Social tactics

NPCs in social scenes work like monsters in combat: they have **social tactics** that create challenges and counter-play.

| Social tactic | Effect | Counter-play |
|---|---|---|
| **Proud** | Disadvantage on Presence checks unless you first flatter or show respect. | Flattery, gifts, titles. |
| **Suspicious** | Partial results always add +1 Pressure. | Proof, references, a good disguise. |
| **Greedy** | Advantage on checks that offer money or goods. | Bribes, but they'll want more next time. |
| **Fearful** | Might (intimidation) has advantage, but Pressure fills twice as fast. | Reassure them first. |
| **Loyal to X** | Can't be convinced against X, only around them. | Find what X wants. |
| **Talkative** | Wits checks to learn something have advantage. | Just listen. |

### Motivations

> **[MOVED 2026-12-31]** The live rule is the handbook's [Talk, know and prepare](../players-handbook.md#talk-know-and-prepare), and the GM's side is [Running the people of Firma](../gm/npcs.md).

Every important NPC has **1–2 motivations**: what they want or fear (*wealth, revenge on the guild, protecting their daughter, fear of the church*).

- If you **appeal to a motivation** in a way that fits, you have **advantage** on that check.
- This can be used again and again, as long as the argument still makes sense.
- **Acting against** a motivation gives disadvantage.
- Motivations are usually hidden. You find them by:
  - a Wits check to read the person (often a step in the challenge itself);
  - card edges like *Sharp Eyes*;
  - asking around beforehand (Presence, Shadow), or downtime research;
  - guessing right during play: the GM may reveal a motivation when a player's argument hits it.

### Secrets

> **[HISTORY]** Secrets are no longer spent. The live rule is the handbook's [Talk, know and prepare](../players-handbook.md#talk-know-and-prepare).

A **secret** is something the NPC doesn't want known. Secrets are **slates** the players collect:

```
┌───────────────────────────┐
│ 🗝 SECRET                  │
│ Baron Aldric              │
│ Owes 400 gold to the      │
│ Night Market.             │
└───────────────────────────┘
```

- **Gaining secrets:** through investigation, Wits or Shadow checks, the *Secret* twist (when it goes your way), downtime contacts, or as a reward.
- **Playing a secret:** play it during a check against that NPC to gain **advantage**. Then the secret slate is **spent**. Once revealed, it no longer works as leverage.
- **Stacking:** a secret and a motivation don't stack, since advantage never stacks. A secret can still **cancel** a disadvantage from a social tactic or from acting against a motivation.
- **Consequences:** using a secret makes the NPC remember. They may become an enemy, seek revenge, or start digging up secrets about **you**.
- **[BUILT 2026-12-13] In the engine** a secret the players hold is a slate of its own (`secret`: who it is about, what it is, spent or not), listed on the sheet's Notes tab and offered under *Modifiers* on a check. Played, it is one more source of advantage (so it cancels a disadvantage and never stacks), the chat names it, and the check marks it spent. Spent is kept rather than deleted, because the NPC remembers. Secrets **against** the players stay the GM's, in the sheet's GM notes: a slate the player could not read has no home on the player's sheet.

### Secrets against the players

NPCs can hold secrets about the characters too, e.g. from a background, a past failure or a *Secret* twist.

- The GM keeps them as secret slates.
- Played in a social challenge: the player has **disadvantage** on that check, **or** Pressure +1 (GM's choice).
- Then it's discarded, just like for players.
- Players can find out that an NPC knows something and act first: buy it back, steal it, or discredit the source.

---

## 6. Downtime

> **[2026-12-25]** Current crafting is in [Crafting an item](approach-cards-v0.1.md#crafting-an-item). The Progress and Pressure tracks below are retired.

Activities between adventures (crafting, research, training, earning money, building contacts) are run as **challenges** where time and money are the pressure:

- **Progress:** what you want to achieve, e.g. *craft a fine sword: 6*.
- **Each check = one unit of time** (a day or a week, set by the GM).
- **Pressure:** cost, rising danger, or a deadline, e.g. *4: the materials run out, or the festival starts*.
- Twists in downtime are story hooks: a rival notices your research, a buyer shows unusual interest, ...

| Activity | Typical approaches | Tools |
|---|---|---|
| Crafting | Might, Agility, Lore | Smith's tools, alchemy kit |
| Research | Lore, Wits | Library access |
| Earning money | Any that fits the job | Job-specific |
| Building contacts | Presence, Shadow | Fine clothes, coin |
| Training | The approach being trained | A teacher |
| **Recipe rituals** | The recipe's approach, usually Lore or Presence | The recipe and its required materials |

For an ordinary item, agree on what you are making, which tools or workshop you need,
and what a check costs in time. **Half the item's listed price** is a rule of thumb for
materials. Adjust it for local shortages, salvaged materials or work the party must commission.
Make one check for a small job with meaningful stakes. Use a downtime Challenge if the work
takes several steps, with Pressure representing the deadline, waste or another named cost.
Resolve magical items through the way they are found or awarded.

### Spellbook rituals and recipe rituals

**A ritual is a continuous staged challenge outside combat.** Open a ritual spell, a recipe or a grimoire page, or find the ritual on the Table Board’s Challenge tab. Select the reader, participants, subject and supplies. A recipe takes no preparation slot. Use the stages printed in that particular book. Different versions of a spell share its recovery time.

Each stage has a goal and an opposition deck. Explain your method and play a primary or a secondary half of an approach card. You may add the other half from a second card, or accept one half offered by a participant. Matching approaches add together and mixed approaches each try their own difficulty. **Ritual Magic adds 1 to every ritual check you lead**, including a dance or a craft. Invoke a relevant tag such as Performance or Demonic Lore for advantage. Knowing the language lets you read or speak it.

Before committing, everyone pays one token per missed sleep. On a strenuous step the lead or the whole group pays one extra, as printed. Spend ingredients now. Keep implements. Give offerings only on success. A retry costs another test, with those mandatory costs already paid. Nobody rests during the work. Interruption loses the time and costs already spent.

A win advances one stage. A Critical also earns a benefit. On an ordinary failure the lead may spend one token to add 2 after the draw. If that reaches a difficulty, the result is a **Partial**: the stage succeeds and the GM may draw a Ritual Twist. **A kept Fate Miss always fails.** Count an unpaid failure or Miss against the whole recipe. Exceeding the allowance ends the attempt. Otherwise retry that stage. A ward protects one named attempt at that site and cancels its first matching Twist.

**Copy Recipe** takes an ordinary Manuscript challenge with zero failures allowed, writing tools, a folio, ink and one hour per stage of the original. Understand both languages to translate. Letters gives the Copy Recipe tag for advantage. A Partial produces a reliable copy. Failure spoils the copy and leaves the original intact.

**Draught of Borrowed Dawn** restores one token if there is room. Drink between tests. There is no dose limit. Raise Toxicity by one (to a maximum of 3), then draw personal Fate. Take one Mind Taint on a negative number at 1, also on zero at 2, and on every face except Critical at 3. A Miss always adds one Mind Taint and one Wound. Keep the token. A completed long rest clears Toxicity.

### The ritual twist deck  **[BUILT 2026-11-08]**

When a Partial or Fail in a **recipe ritual** calls for a twist, the GM uses the ritual twist deck.
It contains 24 cards across eight kinds.

| Card | Copies | What it costs |
|---|---|---|
| **Backlash** | 4 | The subject takes 2 damage, ignoring armour. If the subject cannot take damage, the lead takes it. |
| **It Answers** | 4 | An unwanted power learns who called and where. It can act on that knowledge. The intended visitor still answers a successful call. |
| **Residue** | 3 | The subject gains 1 Mind Taint. If the subject has no Skill deck, the lead gains it. |
| **Deeper** | 3 | The lead suffers disadvantage on their next Skill test, even if it takes place after the ritual. Remove this effect after that test. |
| **Spoiled** | 3 | Spend a spare ingredient or replenish it before the next stage. An outsider may fetch it while the group keeps working. On the final stage or without ingredients, the lead takes a Doubt instead. |
| **Not Alone** | 3 | Another participant takes a Doubt. If the lead works alone, they take it. |
| **The Long Way** | 3 | Use a different method on the next ritual test. If none is possible, take disadvantage instead. When the rite ends, an hour of cleanup replaces any unused penalty. |
| **It Sets** | 1 | The site is bound against further rituals until the party completes a task named by the GM. The current working and its result stand. |

#### Preparing wards

Prepare one ward per named recipe and site before starting. The ward protects the whole group once. An unused ward expires when its maker completes a long rest or the attempt ends.

| Ward ritual | Supply spent | Cancels the first of either |
|---|---|---|
| The Ashen Skin | **Iron Stake** | Backlash or Deeper |
| The Hushed Bell | **Ring of Salt** | It Answers or Not Alone |
| The Silver Sieve | **Clay Sump** or **Doubled Components** | Residue or Spoiled |
| The Last Knot | **Knotted Thread** | The Long Way or It Sets |

A Silver Sieve laid with **Doubled Components** guards the whole attempt: it cancels every Residue or Spoiled, not only the first, and is not spent.

Foundry spends a matching ward when drawing a Ritual Twist. The GM settles the remaining consequences. See [Rituals and conjuration](../rituals-v0.4.md).

---

## 7. Travel

The GM can plan encounters or draw from an **encounter deck** for a leg of travel. Mix combat,
challenges, discoveries, social meetings and quiet stretches. Use checks for uncertain weather,
navigation or supplies when they matter. Travel rests follow the usual rules for finding a safe place.

Tell the party what they know about the route, roughly how long it takes, where they can rest
or resupply, and what the alternatives cost. Play out the crossings, wrong turns, meetings and
other decisions that could change the journey. For a long journey, group quiet days into a
leg between meaningful stops and account for time and expenses once for that stretch. A journey
by road, underground, or by ship uses the same procedure.

For a retreat, decide whether the route is clear and whether anyone gives chase. When the
outcome is uncertain, make a fitting skill check or use a short Challenge if the pursuit
has several stages. Set a consequence that fits, such as leaving supplies behind, becoming
separated, or reaching a worse position.

---

## 8. Growing and pruning the skill deck

> **[FOUND IN CODE 2026-11-02] A skill check barely scales with levelling, because nothing in the
> game can grow a skill deck.**
>
> This section writes the rule out in full and [leveling.md](../leveling.md) §4 offers it as a reward
> &mdash; *Skill card: add one, or upgrade one* &mdash; and **the grants accumulator has no key for it**. No
> node can hand a skill card over and none does, so a character's skill deck at level 20 is the deck
> they started with. The card value is the largest term in a check and it never moves; a passive
> score is read off the same deck, so that never moves either.
>
> **What levelling can add to a check, measured:**
>
> | | worth | when |
> |---|---|---|
> | **A training** | **+1**, and only with the tool it names | **eight** tools have a bonus the cap bites, and **six** trainings reach one |
> | **A know-how** | advantage, which the fate deck makes **+0.51** | in its situation only |
> | **A feature** | whatever it prints | **no feature in the game carries a skill bonus** |
> | A language, a rest token | nothing to a total | |
>
> At level 8 the cheapest route to a tier-2 title carries **0.6 trainings, 1.1 know-how, 0.6
> languages and 0.5 rest tokens** &mdash; against **2.9 action cards, 2.2 spell slots, 1.9 carry and 0.7
> Health** on the other side. The combat half compounds and the skill half adds about one point,
> situationally, for the whole of a career.
>
> **[FOUND 2026-11-07] The trainings figure used to read 1.3, and only 0.2 of it reached a tool.**
> It counted trainings, not trainings that do anything, and §2's audit found **20 of the 24 training
> grants in the game uncapped nothing at all** &mdash; so the skill half of levelling was thinner than
> this paragraph already said, by about a factor of six. Two passes closed most of it:
>
> - **Three were paired with tools that already existed.** *Climbing Rope*, *Hunting Traps* and
>   *Gaming Set* each sat at +1 beside a node teaching `rope and climbing`, `traps` and `games of
>   chance`. The tool and the training had been written together and never linked.
> - **Eight were not tool trainings at all**, and became **know-how**. `shield and club`,
>   `shield and formation`, `the knife`, `close protection`, `liturgy`, `sleight of hand`,
>   `the rule of an order` and `oratory` named *practices*, and *a tool type at the full bonus*
>   does not describe a practice. A know-how is a situation, which is what each of them was really
>   describing &mdash; so the know-how figure rises from 0.5 to **0.8** as the trainings figure falls
>   from 1.3 to **0.9**, and the route is worth more than it was while granting the same number of
>   things.
>
> **Nine were still dead and are pinned in §2**, for two stated reasons: eight want a tool nobody has
> written, and `riding` waited on **mounts**. **[2026-12-13]** Mounts are built, and fighting from
> the saddle without `riding` is at disadvantage, so riding is alive and has left the pin.
>
> **Four of the numbers above had also gone stale**, and the way they managed it is the finding:
> languages, action cards, spell slots and carry each moved by a tenth as the graph grew. A check
> *was* reading three of them &mdash; and it was reading them **out of this paragraph**, confirming that
> the sentence still said what it had always said while the content underneath it moved. A pin on
> prose is not a pin on a number. The check computes all four off the graph now and compares them to
> what is written here, which is the difference between the two kinds of pin.
>
> **And §2's ladder is calibrated to a starter deck.** A specialist's best card is 3, a trained tool
> makes **5**, a push makes **7**, help makes **9** &mdash; which is Easy, Normal, Hard and Heroic exactly.
> The span of the four difficulties is the span of one level-1 character's stacking options, and
> levelling moves them along it by the +1 a training is worth. That is defensible on purpose (*push*
> and *help* are the levers, not a rising number) but it should be a decision rather than a
> consequence of §8 never being built.
>
> **[CLOSED 2026-11-13]** The mechanism this section needed is a `grants.skill`: a node names cards from the skill pool and they are dealt into the skill deck. The twelve **backgrounds** are its first users, two cards each. What is still open is the *upgrade* half — `expertise` raises a card the player picks, and nothing yet prunes as this section describes.
>
> The paragraph that follows describes the shape it was waiting for: a node names a card from the
> Way's list, or an upgrade, and the level-up pane hands it over the way it hands over a spell. The
> **Mnemonic Stone** (*one extra skill card in your skill deck*) is waiting on the same thing and is
> the only piece of content that is.
>
> **[FIXED 2026-11-02] Step 3 of a check could never contribute anything.** `resolveCheck` asked
> `collectBonuses` for feature bonuses and passed it an **approach**, while that function matches
> `bonus.verb`, whose schema choices are the six core verbs. The verbs and the approaches are
> disjoint sets, so the test was unreachable rather than merely unmet: no document could ever hold
> `verb: "wits"`. A check now reads `bonus.approach`, which is the field a tool's skill line has
> always used, and it is worth nothing today only because no feature prints one &mdash; which is a
> content gap and no longer an engine one.

Skill decks change over a character's life: they **grow** and they can be **pruned** (cards removed or replaced).

### When you level up

Choose **one**:
- **Add** a skill card from your Way's card list.
- **Upgrade** a card: replace it with a card of the same approach and value +1, or with one that has an edge.

You may also **prune** **1** card as part of leveling.

### Expertise and mastery  **[BUILT 2026-11-02]**

**Two steps a skill card can climb**, and they are deliberately different kinds of thing.

| | What it does | Where it bites |
|---|---|---|
| **Expertise (approach)** | Raise one skill card of that approach by **1**, to the cap of **3** | checks using that card, and your passive if it raises your best matching value |
| **Mastery (approach)** | Your **passive score** for that approach is **1** higher | passive comparisons and saves that use that approach |

**Expertise is the upgrade this section already described** &mdash; *replace a card with one of the same
approach and value +1* &mdash; done in place, so the card keeps its name and its edge. It is the same card
having got better rather than a different card arriving, and it **asks** the player which one, the
way a prune does: only they know which of their Lore cards they actually play. A card already at 3
is not offered, and a wild is left out altogether, because an Inspiration is *any approach, value 1*
and the whole point of it is that it is never the wrong card and never a good one.

**Mastery raises the passive directly**, without changing any skill card. Each Way grants these
benefits through nodes for the approaches it teaches. Some nodes grant both Expertise and Mastery
in the same approach.

**And six features now carry a skill bonus**, one per approach at **+1**, grouped so two of an
approach cannot stack. The schema has held `bonus.approach` since tools were built and no feature
had ever used it, so step 3 of a check had nothing to add even after the engine was repaired to look
in the right field.

### Training (downtime)

**Training** is a downtime challenge (section 6) that lets you **prune** or **swap** a card between levels, e.g. *Progress 4, one check per week, needs a teacher*. This lets a character change direction without waiting for a level.

### Deck size

- **Minimum 12** skill cards, **no maximum** — unlike the action deck, which is capped at 20
  (core-rules §8). The difference is deliberate: an action deck's size drives the exhaustion clock
  inside a single fight, so it needs a ceiling, while a skill deck refreshes only on rests and
  balances itself across a day.
- Size balances itself:
  - **A small deck** draws your best cards more often, but runs out sooner. The skill deck only refreshes on rests, so you get fewer checks per day.
  - **A big deck** lasts longer through the day, but your hands are less focused.
- Pruning weak cards is therefore a choice between being reliable and lasting long, not a free upgrade.

The same grow/prune principle now applies to the **action deck** too: both decks grow and prune
through benefits on a Way graph node ([leveling.md](../leveling.md) §4), so *Add or Upgrade, and prune
1* above describes what a **skill-card benefit** looks like rather than a separate per-level
entitlement.

---

## 9. What's left

The procedures are done. These are decided:

| Was open | Decision |
|---|---|
| Passive senses | Best matching Wits card in the whole deck **+2 + Mastery**, with no card spent and no fate draw (section 2). |
| Opposed checks | Flat resistance number; only the player draws (section 2). |
| Group checks | Each character whose passive falls short makes a check. Consequences are personal (section 2). |
| Twist deck size | 30 cards, 8 types with weighted counts (section 4). |

### Blocked on the world

- **Each Way's card list** — which skill cards a Way of Strength, Shade or Mind character can add on level-up. Needs the Way trees, which need the world. The starter skill deck in [starter-cards.md](../starter-cards.md) is a generic stand-in until then.
- **Fear and Madness cards** in the skill deck (see [ideas.md](ideas.md)). The mechanism is the same as Taint; what causes it depends on which horrors the world holds.
- **Approach coverage per background** — the four examples in [backgrounds.md](../backgrounds.md) are placeholders.
