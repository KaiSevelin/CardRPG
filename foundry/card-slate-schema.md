# Card and slate schema

The data model for everything that isn't an actor. Actor state is in
[actor-schema.md](actor-schema.md); faces are in [card-layout.md](card-layout.md); the icon set is
[../rules/icons.md](../rules/icons.md).

---

## 1. Document mapping

The rules split these by behaviour, and that split *is* the document mapping (core-rules §1):

| Rules term | Behaviour | Foundry |
|---|---|---|
| **Card** | Lives in a deck. Shuffled, drawn, played, discarded. | `Card` subtypes |
| **Slate** | Laid out face up. Never shuffled, never drawn. | `Item` subtypes |

Both `Card` and `Cards` support document subtypes with a `TypeDataModel` on `system`, so every card
kind below is a native typed document and ships in compendium packs.

| `Card` subtypes | `Item` subtypes |
|---|---|
| `action`, `fate`, `skill`, `twist`, `npc`, `wound`, `taint` | `item`, `feature`, `injury`, `secret` |

### Deck validation

An action deck holds **12 or more**, uncapped since 2026-12-11 (core-rules §8); a skill deck holds
**12 or more**, uncapped (skill-rules §8). **Wounds and Taint don't count** toward either,
so validation counts only the playable subtypes.

### Copies are documents, not a count

A starter deck is **a prebuilt `Cards` document** shipped in a compendium, so "3× Strike" is three
`Card` documents. No `copies` field anywhere — the deck is the recipe.

---

## 2. Shared shapes

### 2.1 A step

Both action-card halves and NPC card sequences are ordered lists of **steps**. One step is one icon
with its number:

| Field | Notes |
|---|---|
| `icon` | An icon key (§5) — `sword-wound`, `run`, `shield-reflect`, … |
| `mod` | A **signed** number: a modifier (`+1`). Mutually exclusive with `param` |
| `param` | A **bare** number: a parameter (Move 3, Range 4, Blast 1) |
| `noDamage` | A Strike or Cast with this flag draws Fate for contact and resolves its stated effect without attack damage or hit riders. A Miss prevents its shove |
| `damageFromConditions` | A single-target attack uses the target's active condition count as base damage. Each active condition contributes one point and stays in place |
| `swapPlaces` (effect) | Swap the caster and one visible token on the same level. An enemy avoids it on a Partial or better using `resist` and `dc`. Both destinations must fit, and Immovable prevents the swap |
| `when` | Name a target condition in `needs` to modify the step through bonus damage, advantage, a harder save, or defence bypass. `remove` can end a timed setup on a hit with a damaging Strike. `allyMove` gives one ally adjacent to the foe hit an immediate voluntary Move at the printed value |
| `rage` | Rage cards into the target's discard when a Strike connects (*Goad*, core-rules §8). No save |
| `doubleWhen` | Double the printed condition intensity or shove distance against a target carrying this condition. The magnitude already on the target does not enter the calculation |
| `passThrough` | During this Move only, cross one square occupied by an enemy with the named condition. The Move ends in a free square and still pays the square's movement cost |
| `requiresTarget` | A situational secondary Strike requires at least one of these conditions on the target. An earlier half can apply the condition before the Strike resolves |
| `extra[]` | Further icon+number pairs on the same step: range, area kind |
| `text` | A few words, only for what icons can't express (*Taunt*, *Parry*) |

Sign distinguishing modifier from parameter is a layout rule (card-layout §1.3) and it belongs in the
schema too, so a face can render without a second convention.

#### `text` was carrying the game  **[MEASURED 2026-11-02]**

> **One field on the slate rather than on the step, and the reason is worth stating.**
> **[2026-11-27]** A ritual costs **`nights`**, which is a fact about the *spell* and not about
> the step that resolves it: a step is a thing that happens, and three nights of work is not. So
> `nights` lives on the spell slate beside `strength`, `strength` is 0 on all seventeen rituals,
> and the step carries only `timing: "ritual"` &mdash; from which no slot, no preparation and no
> card half all follow, because they are the timing's flags. A `nights` on a step would have been
> a fourth place to say *this is a ritual*.

**Of 529 steps, 127 carried prose** `-` and a step that is only prose used to do *nothing at all*
when played. `case ""` in the tray broke out of a switch that
is the end of the method: no effect, no prompt, not a line in chat. The branch below it already
announced any verb the engine did not recognise, so the arrangement was exactly backwards `-` **a
step with a made-up verb reached the table and a step with a blank one was discarded.** The
schema's `initial: ""` on `verb` is what hid it, because content omits the key and the data model
fills it in.

**[WIDENED 2026-12-04] The denominator moved from 434 to 470 because the sweep did.** It read the
card decks, the intents, the signatures and the teachings -- every place a step could live when it
was written -- and an **item's trigger rows** carry steps too. Eight of them make ground, seven of
those are traps, and one of them was the only user of a ground shape in the game: the audit reported
`underfoot declared and never used` about content that uses it twice, which is a sweep reporting its
own blind spot as a finding about the game. The two numbers above are the same measurement over a
wider list, and `saves whose Partial can land nothing` went 5 to 7 on the same widening.

> **The denominator moved on 2026-11-07 and the numerator did not.** The sweep read 340 steps when
> it was run; writing a second starter deck (`SHADE_DECK`, ten designs) added **21**, and **not one
> of them carries prose** -- it was built from the Warrior deck's own steps, which had already been
> through this. So 127 is still the count of steps that carried prose, measured against a game that
> is 21 steps larger. The check reads the live sweep, which is why this sentence had to be edited
> rather than quietly left behind.
>
> **And again on 2026-11-09**, for the same reason and with the same answer: the three held-shot
> cards added **6** steps, a Ready and a Move 1 apiece, and not one of them carries prose. 380
> now, numerator unchanged. Three edits to one sentence is the check working: a measurement with a
> denominator in it goes stale every time the game grows, and the only two honest options are to
> read it live or to edit the prose each time. This file does both.

The prose turned out to be mostly not special actions. Grouped, 104 of the 127 fell into families
the designer had already named in the words of the prose itself:

| | steps | what it really was |
|---|---|---|
| `until your next turn` | 19 | `duration`, which existed but only beside a condition |
| `reaction:` | 9 | the `reaction` field, which existed |
| `Spent:` | 6 | `costs.*.spent`, which existed |
| `permanent:` | 9 | not a step at all `-` a passive grant wearing a step's clothes |
| `ritual:` / `out of combat:` | 11 | timing |
| gives an ally an action | 20 | one parameterised effect |
| puts something on the map | 8 | one parameterised effect |
| conjures something | 6 | one effect, two fields and a prompt |

So the structure is **fields, not a free-text special slot**. A free-text special would have made
every card that used it permanently unresolvable, which is the one thing this schema exists to
prevent.

#### The three fields that came out of it

| Field | Notes |
|---|---|
| `timing` | **When** the step may be played: `reaction`, `ritual`, `outOfCombat`, `beforeFight`. 31 steps carried this as a prefix on their prose, and `permanent` was retired from the list (see below). **[WIRED 2026-11-21]** each value now carries its own rule and the engine refuses a cast at the wrong moment. **[EXTENDED 2026-11-27]** a timing may now carry four flags rather than two: `notInFight` and `notOnYourTurn` are about the clock, and `notOnCard` and `neverPrepared` are what make **a ritual a timing** &mdash; no card half, no slot, no preparation, all said once |
| `delay` | Turns to wait before it happens. `2` is *at the start of your second turn after this*, which three steps said in prose `-` and a delayed effect the engine cannot see is one the table forgets, because the card is in the discard by the time it matters **[WIRED 2026-11-21]** read by nothing until then: a step carrying one resolved on the spot, so a Signature that heals two turns later healed now. It is booked against the caster's own turns and comes due at nought. **[BUILT 2026-12-27]** What comes due is the whole step, through the same door the tray uses (`steps.mjs`): a booked condition lands, a booked Block is raised, a booked heal mends. It could only heal before; a step that needs the hand is announced for the table |
| `ground` | **What the step leaves on the map**: a `shape` (line, area, adjacent, whole map, one square), an `effects` list and optional `damage` per turn. With `onCancel`, place ground under the target only when the step's incoming condition cancels the named condition. The ground lasts until the caster's next turn and carries only its own effects |
| `targets` | **Who the step is for**: `self`, `oneEnemy`, `enemiesInRange`, `oneAlly`, `alliesInRange`, `adjacentAllies`, `everyAlly`, `selfAndAllies`, `everyone`. Blank means one enemy, which is what every card has always meant by saying nothing |
| `move` / `passItem` | As a single secondary step with `targets: oneAlly` and `range: 1`, give that ally a voluntary Move or transfer one usable belt consumable to them |
| `oncePer` | How often it may be played: `fight`, `day`, `pactPerFight`. Three steps said it in prose |
| `ignoresArmour` / `ignoresBlock` / `ignoresCover` | All of it, where `ignores` above is a NUMBER of armour points. Block and cover are not armour, and core-rules 5 is explicit that `ignores` comes off armour and never off Block |
| `verb: "cast"` | The one verb with two sources. An implement's Cast line, or a **prepared spell** out of the book — which is how a spell is cast in a fight at all since core-rules §4 made a cast cost a half. A ✦ Cast half folds onto the spell's effect by one rule: **it can make a spell better and never different.** `mod` adds, `range` and `ignores` take the greater and the sum, the three straight-throughs are or, and **nothing else carries** — `area` would turn a bolt into a blast and `targets` would point a miracle at somebody the player who prepared it never chose. What a card wants beyond that it prints as a second step on the same half |
| `followup` | This half swings the weapon an **earlier** half already swung, instead of picking its own. A named exception to `#claimed` -- *a weapon serves one Strike a turn* -- and the reason it needs one: for a character holding a single greatsword, halberd or musket, *Off-Hand Blow*'s secondary reached `BARE_HANDS` and struck for 1, so the game's own answer to double attacks did nothing for the archetype that most obviously swings twice. Secondary halves only, and the primary must be a Strike; the order is load-bearing rather than polite, because `#claimed` reads earlier by click order. **It reuses or it does not happen**: a followup step whose `requires` the reused weapon does not meet is refused rather than handed a different one -- bare hands are `light`, so the fall-through answered a greatsword with a fist. Four cards carry it, one per reason (core-rules 3). A flag and **not** a second copy of the item: an owned Item is summed by `sumGrants`, so a shadow sword granting +1 armour would grant it twice |
| `read` | How many cards a Read looks at. Four steps, two of which are the whole action and two of which ride on one |
| `readDeck` | Whose fate deck a Read looks at: `other`, `target`, `all`. Read by `resolveRead`, and `other` is where *a Divinator may never read their own* lives |
| `whileState` | A state of your own the step waits on: hand empty, both hands empty, exactly one card, hand and deck both empty, a thin deck, no ally near. **Seven steps, and whole builds rest on them.** Read by `stateHolds`, gated by `refusesState`, printed on the card |
| `repeats` | When the step comes round again: `turnStart` is the start of each of your turns until the fight ends. Booked at the cast and collected at each turn start by `repeats.mjs`, and the fight's end clears it. Any step that needs no hand may repeat (`steps.mjs`); it was a heal and nothing else until 2026-12-27. One step, *Alone on the Road* |
| `conjure` | `creature`, the roster creature a conjuration fixes (blank = the GM decides), and `upkeep`, what it costs per round it stands |
| `shape` | `transformation`: the transformation by name (content.mjs) |

**Conjuration is deliberately small, and smaller than the first attempt.** Six spells conjure, and
the content had already noticed they were one thing `-` *a god standing on the board and a corpse
standing on the board are one piece of work*, says the comment above The Great Bargain.

A first pass gave it five fields: `from` (corpse / god / creature), `name`, `count`, `side` and
`upkeep`. Three of those were the software holding opinions a table holds better `-` whether a body
is available to rise, how many of them are lying there, and whose side the thing fights on. **A
spell that has already said *a corpse within 2* does not also need the engine's view on whether
there is one.** So:

| | |
|---|---|
| **the source is prose** | *a corpse rises*, *a minor god becomes present*. The engine cannot see the floor; the table can |
| **the number is asked** | one prompt at play, in discussion with the GM, capped at 20 because a prompt is not a promise |
| **control is granted** | the conjurer gets **OWNER** on the actor, which is the only part of *under their control* that is not a sentence: a token the player cannot move is a conjuration the GM plays for them |
| **the creature may be fixed** | `creature` names one in the roster. Every conjuring in the game leaves it blank today, which is correct rather than unfinished |
| **the price is a rule** | `upkeep` is paid *per round it stands*, which The Grave's Bargain already printed: *one bound Taint per round they stood*. Announced rather than charged, because nothing knows yet when the thing falls |

A named creature resolves to its **compendium id**, since the pack ids are a hash of the pack and
the name `-` so the name *is* the id, and nobody writes sixteen characters of hash onto a card.

> **The GM still places them.** Where a conjured thing appears is a judgement about the map that no
> card can make: *within 2* is a region, not a square.

#### A transformation is a set added and a set taken away

A first pass lent you a roster creature's natural weapons and nothing else, which made **a bird that
still had hands**. A form that only adds is a costume. So a transformation is a thing in its own
right (`TRANSFORMATIONS` in content.mjs) with two halves:

| | |
|---|---|
| **`grants`** | items, features and action cards, by name. Every name is checked against the tables, because a form that grants a card nobody wrote is a form that silently gives nothing |
| **`quarantine`** | a **filter** `-` `slots`, `tags`, `kinds` select the player's items; `features` and `cards` name those by hand |

A filter and not a list, for the same reason the intent pool is a filter: a list would have to be
revisited every time somebody writes an item, and **a bird has no hands whatever is in the shop.**
The placeholder Doomfly takes the `hands` slot, which reaches 54 of the 166 items `-` every weapon,
shield and implement in the catalogue `-` and leaves armour and potions alone.

**Quarantine is movement, not a flag.** A `quarantined` boolean would have had to be respected by
every place that reads a slate, and there are more than ten of those across combat, grants,
resolution, the sheets and the tray; one of them would have been missed, which is the defect this
project keeps finding. Taking the slate **off the actor** makes it unusable everywhere at once with
no new reader anywhere, and its data is kept on the actor so that *put back* is literal. Action
cards move to a **quarantine pile**, which is the same idea in the medium cards already use `-` and
each card remembers which stack it came from, because a card taken from a hand belongs in that hand
and putting everything in the deck would shuffle somebody's turn away.

Ending one removes what it added and restores what it took. The two halves are written side by side
on purpose: **a mechanism that adds in one place and removes in another will eventually add more
than it removes**, and what is left behind is a player quietly holding a bird's mouth and their own
sword. It is ended by `game.cardrpg.endTransformation(actor)`, because nothing in this system owns
a timer that survives a reload `-` the card's `duration` is what the table reads.

> **What a transformation does not touch, deliberately.** Your **deck**, because the deck is the
> character in this game `-` a form that replaced it would be a different character wearing your
> name. Your **Health and conditions**, because a bear that has forgotten it was poisoned is a way
> out of a condition that no card should hand over for nothing.

#### Who a step is for

**The oldest assumption in the game, and nothing ever wrote it down.** A step targets an enemy,
because the first step anybody wrote was a Strike `-` and **29 steps affect allies** with no way to
say so. *An ally's next check cannot fail*, *every ally within 2 may play a second secondary*,
*adjacent allies gain your armour as Block*: the engine could not tell a blessing from an attack.

`targets` is on 32 steps now, which is the largest single conversion of these three increments.

**There is deliberately no field for what the ally gets.** Nine steps want one and want eight
different values between them `-` a second secondary, a whole turn again, Move at full value, an
extra reaction per trigger, fate twice, a check that cannot fail, a failure that becomes a Partial.
One value per card is a free-text special wearing an enum's clothes. **The uniform half is who; the
varied half stays prose.**

> **[2026-11-21] Both totals moved by the same nine steps.** Demonology's seven formulas arrived,
> the Engineer's Signature with them, and *The Great Bargain* traded a `conjure` for an `imbued`
> condition. Seven of the nine carry prose, because what Demonology spends is a debt that
> compounds and no `cost` field holds an obligation with an opinion.

**138 steps still carry prose, 31 of them prose alone** `-` one fewer on 2026-12-27, when *The Whole Thread*'s order became the `foretells` field; one fewer on 2026-12-30, when *Unmake the Ground*'s *all fight* became a ground with no duration and *The Mask of the Captain* gained a range; one fewer on 2026-12-29, when *Alone on the Road*'s turn-start heal became the `repeats` field; one fewer on 2026-12-27, when *The Long Night*'s drain moved to the god's gift and *The Silent Knife* gained a range and a save; three fewer the same day, when *Taste of the Rot*, *The Line Holds* and *Shield Up* became fields or lost a line the rules already say; one fewer the same day, when *Graven Sight*'s *seeing only* became the `lookOnly` field; two more on 2026-12-06, and both are
the same thing: the two Ward Magic formulas on the new `save` trigger are **reactions whose whole
effect is that something does not happen**, which is a sentence and cannot be anything else -- the
step says when it is played and the engine reads the trigger, not the step. Before them, ten more
than the first count, and every one of the ten is a **ritual**: the ten schools and gods that gained one on 2026-11-27 each gained a step
whose whole content is a timing and a sentence, because what a ritual does is the GM's and what the
engine holds is *the work of a night*. The first number was flat for a fortnight before that, which
is not a failure to make progress, and a second number that went **up** by five. That is honest
rather than a regression: `timing: "permanent"` was the only field on five of the Graven steps, and
it was a slot budget wearing a timing's clothes rather than a rule about when anything happens. Nine
teachings that are never prepared are features now, a feature is permanent by having no gate to
pass, and the word was retired `-` which left those five steps carrying what they always really
carried, a sentence. 22 steps lose a prefix to `timing`, and the five conjurings kept a sentence on
purpose. **What moved is the part that was a rule** `-` when a step may be played, what
it costs to keep a thing standing `-` **and what stayed is the part that was a judgement.** The
rest are the real one-offs: *one enemy is dead, no save, no fate draw, no roll of any kind*. They
now reach the table as a chat line instead of silence.

### 2.2 An active ability

Carried by `item` and `feature` slates (core-rules §4, *Active abilities and recharge*):

| Field | Notes |
|---|---|
| `active.text` | What it does, one short line |
| `active.turns` / `active.boundary` | A **number of turns**, or `combat` / `shortRest` / `longRest` |
| `active.opening` | On an equipped item, draining it applies this opening for 1 round to one visible enemy on the user's level without spending a card half or Stamina |
| `drained` | Boolean, stored |
| `drainedFor` | Turns remaining, stored, only while a numeric recharge counts down |

**At most one active ability per slate** — a sideways slate must be unambiguous.

### 2.3 A bonus group

Carried only by slates that grant a **numeric bonus** (core-rules §5):

| Field | Notes |
|---|---|
| `group` | `body` / `training` / `tool` / `make` / `power` / `station` / `wonder`, or null |

Null is the common case: a weapon supplying a base value is not a bonus, and neither is a feature
that grants advantage or a flat trait. **One slate, one group** — a border is one colour.

#### A spell carries neither

A spell slate has **no `bonus` and no `grants`**, and that is the law in §2.4 rather than an
oddity of this one subtype. A standing `grants` on a spell only ever described a permanent formula
that is never prepared, and by the law that content is not a spell at all.

The reason the bonus moved is that a bonus on the slate was invisible. The Graven line put +2 Strike on a sheet with
nothing on the token to say it was there, no duration, and no way to take it off. As a condition it
shows in the HUD, the condition's own key is the bonus group — so two tattoos on one verb cap
each other — and the removal question has an answer, which for `graven` is *nothing*
([conditions.md](../rules/conditions.md) §9.1).

So `stepField().bonus` is `{ verb, value, requiresTag }`, the same three questions an item's bonus
asks, and `conditionField().bonus` is where they land. The payload is on the **instance**, not on
the condition's config: +2 Strike with a Heavy item and +2 Strike flat are both Graven.

---

## 2.4 The law: three gates

> 1. **A bonus or penalty over a duration is a condition.**
> 2. **A thing that must be equipped or prepared is an item** — `item`, or `spell` for the
>    preparable kind.
> 3. **A thing usable without being equipped or prepared is a feature.**

Read as a definition of the three `Item` subtypes it says something stronger than it looks: **the
only thing that distinguishes them is the gate.** A bonus, a grant, a step, where a thing was taught
and at what rank — none of that is about equipping or preparing, so none of it belongs to one
subtype. The vocabulary is shared and the gate is the difference:

| Subtype | The gate | The field that is the gate |
|---|---|---|
| `item` | equip it | `equipped`, `equippedTo`, `slot` |
| `spell` | prepare it | `prepared` |
| `feature` | none — it is simply true | *(it has neither, and that is the definition)* |

**What the law moved.** Nine teachings were spells and are features: all seven of Tattoo Magic and
the two renunciations Asceticism's ladder ends in. None of them is ever prepared. They had been
spells because a spell was the only slate with a **step**, and a tattoo needs a step — the bonus
it gives rides on the `graven` condition, which is what ink in your skin is. That was the tail
wagging the dog, so a feature has a step now, and `source` and `strength`, because a school teaches
features too.

**What a feature cannot do is apply a timed condition**, and that falls out of the law rather than
being a restriction on top of it: a timed condition needs a moment to be applied at, and a moment is
what a feature does not have. A feature's permanent condition is **derived** in `activeConditions`
— gated on the condition's own `permanent` flag — which is why there is no grant-time hook
and nothing to clean up when the feature is deleted. A tattoo is on you because the tattoo is on you.

**And `delay` was the same story, found by asking the same question.**  **[WIRED 2026-11-21]**
Five steps carry one and nothing read the field, so the two with a verb the engine performs resolved
**immediately** and the other three announced themselves two, three and four turns early. It was not
an unbuilt field but a **dropped** one, which is worse: the card looked like it had worked.

What made it survivable for so long is that the suite's gap map accepted the field's PRESENCE as
proof of work — write `delay: 2` and the audit declared *an effect that resolves on a later turn*
built. Each closer now names the thing the engine must contain for its claim to hold, and that is
what found the price ledger.

### The four purses, and the three nothing opened  **[FIXED 2026-11-21]**

`payToCast` charged `cost.health` and `wilds`. **`cost.taint`, `cost.strain` and `cost.scale` were
read by no code path at all** — three spells said they tainted their caster and did not, three
said they strained a deck and did not, and the five whose price scales were charged the rate instead
of the bill: *The Shield Line* billed one Health for a line of four men. The schema said so in as
many words, in a doc block that outlived its truth by three fields: *Health and nothing else, for
now*.

| Field | Charged by | When |
|---|---|---|
| `health` | `payToCast` | at casting, with a floor of 1 |
| `taint` | `payToCast`, through `resolveTaint` | at casting, into the body or the head |
| `strain` | `payToCast`, through `askStrain` | at casting, cards out of the action hand |
| `scale` | `scaledCost`, for the three above | whenever an amount is worked out |
| `focus` | `payToPrepare` | once for each new Poison preparation |

Three things fell out of the wiring that the field names alone do not say.

**A scale either multiplies the amount or replaces it.** `perAlly` is a rate — *this much, per
man covered* — and the `1` written beside `wholeHand` is the schema's minimum and means nothing,
because the amount IS whatever you are holding. As a multiplier it would have made *Valtor's Own*
strain one card. (`halfCurrent` was the second of that kind, *The Last Drop*'s half your current
Health, until the card took a flat 2 Health on 2026-12-13.) A scale also never creates a price the card did not write:
zero stays zero whatever the rule says, which is what lets one scale sit beside four currencies and
charge only the one the card names.

**Which deck a Taint goes into is the slate's own `kind`.** core-rules 8 splits Taint in two —
body taint rides in the action deck, mind taint in the skill deck — and a spell's price lands
exactly on that line: a god's price is paid in the body and a formula's in the head. No new field
and no list of schools in the engine.

**Burn is asked for in one place.** The tray has asked for the cards a card half costs since
halves were built; the asking moved to `askStrain` and a spell asks it too, because a second dialog
would have been a second set of rules about what may be spent. The hand is counted before anything
is asked, nothing is charged until the picking is done, and a bill that IS the whole hand opens no
dialog at all — choosing four cards out of four, one at a time, is not a decision.

And one card came OUT of the field: *Taste of the Rot* pays its Taint **only on a Miss**, which the
working field would have charged on every cast. A cost field means *what casting this costs*, and a
conditional price is not that, so the number went back into the card's own text with a gap naming
what the engine cannot do — the mirror image of *The Kingmaker's Draught*, whose price is
**refunded** when the target dies.

**Every closer in the map now names a reader and finds one**, which has never been true before.
The check is asked as *all of them* rather than as a number, so a closer added without a reader
fails on the day it is added instead of becoming a number somebody repins.

## Read N, and the keyword it had been doing instead [BUILT 2026-11-22]

`readDeck` was the last field pinned as outstanding, and the note beside it said it was probably
for deleting, on the grounds that `foresee` already asks whose deck to read. That was wrong, and
wrong in a way worth keeping: **Foresee and Read are two keywords** (core-rules 6). Foresee looks
at an NPC type's **intent card**; Read looks at the top N of a **fate deck** and puts the cards
back in any order.

The two formulas whose Read is the whole action wrote `verb: "foresee"` beside `readDeck`. So *The
Reading* — *three cards down somebody else's luck* — revealed one enemy's intent instead, its
`param: 3` dropped on the floor, and it declared `needs: []`. A field read by nothing is quiet; a
field read by nothing next to a verb pointing at a different mechanic is a card that does the wrong
thing and reports itself finished.

**And the field could not have been wired first.** A fate deck had no order: every draw went
through `moveRandom`, so there was no top to look at and nothing an arrangement could change — on a
mechanic whose own rule is *the reshuffle is the fence: an order you arranged survives only until
the first swing card is drawn*. That sentence had been describing something the engine did not
have. Both fate draws come off the top of a shuffled deck now:

| | |
|---|---|
| **Same odds** | A shuffled deck's top card is a random card, so the distribution under every draw in the game is unchanged. What is new is that the deck *has* an order |
| **Two draws, not one** | `drawFate` is one; **initiative is a fate draw too** and `CardRPGCombat` does its own. A Read before the fight aims the initiative draw, and that second draw is the one place an arranged order would have been silently ignored |
| **The first shuffle** | Nothing shuffled a *new* deck, which never mattered while draws were random. Off the top it would deal twenty faces in the order the setup file writes them — the first draw of a new world always the same card — until the deck first ran dry, up to twenty draws later |

Three fields do the work: `read` (how many), `readDeck` (whose), and nothing else. It is two fields
rather than a verb because a Read can be the whole action or **the smaller half of one** — *The
Mark of Things to Come* is a Mark that also reads, and a rider has no verb slot to put it in. That
is the same argument the `ground` clause makes, and the Read sits beside the verb for the same
reason.

Every clause of the rule is the document's own, and each is pinned against it rather than against
my memory of it: **Read 1 is just looking**, so no dialog opens and there is no order to arrange;
**a short deck reads what is there**; **who knows is the player**, so the cards are whispered while
the table is told only that a Read happened; and **the fence needs no code**, because a Miss or a
Critical already reshuffles. *A Divinator may never read their own deck* lives in the `other` value
rather than in engine code that would have to remember whose school it was serving.

One more thing the ordering turned up, in the audit rather than in the game: a check that matched
**900 characters between the delay booking and the verb switch** broke when the Read clause went in
between — a pin that fails when a step gains a neighbour rather than when the precedence breaks.
That is the third span-matched pin to cry wolf in two days, so it asks for the order of five
fragments now instead of a window.

## The state a step waits on, and the three values that were not states [FIXED 2026-11-22]

`whileState` was the other field a reader check caught. Nine values, eleven steps, a select on the
step sheet, a row in this document — and **no reader anywhere**, so *The Empty Deck* promised *you
cannot be harmed at all* and the engine neither knew when that was true nor stopped it being
claimed when it was false. It was worse than inert: the closer map accepted the field's own name as
proof that *an effect held up by spending a secondary* had been built, so four cards declaring the
gap in words sat above a field that read as the answer.

**The field went two ways, and that is the finding worth keeping.** Six of the nine values are a
question about the actor and nothing else, and those are read, shown and gated now:

| Value | What the engine asks |
|---|---|
| `handEmpty` | the action hand's size is 0 |
| `oneCard` | the action hand's size is 1 |
| `handAndDeckEmpty` | hand and draw pile both 0 |
| `handsEmpty` | `handsUsed` is 0 — a number the sheet already derived |
| `thinDeck` | the deck is at or below its own minimum |
| `noAllyNear` | `alliesOf` finds nobody within 2 |

The other three — `spendSecondary`, `spendSecondaryEachRound`, `upkeep` — were **one rule written
three ways**: a secondary spent every round to keep a thing standing. That is not a state to look
up but a price to collect, with a moment it comes due and a consequence for missing it, and nothing
collects anything per round. Those four cards carry the rule in their own sentences now and name it
as a gap, which put it in the queue at four mentions on the day it stopped being invisible. **A
field can be half built and half wished for**, and no count of readers can see that — only reading
the values can.

Three smaller findings fell out of the wiring:

- **The answer has three values, not two.** A creature owns a deck and a discard and *no hand at
  all*, so *is your hand empty* has no answer for one. Folded into false the guard would refuse
  every gated spell in an NPC's hands; folded into true it would make every one of them
  permanently on. `null` means *cannot say*, and the two callers part company on it: the card
  prints the rule without greying, and the cast is allowed.
- **One label named a number the rules forbid.** *While your action deck is 10 cards or fewer*,
  against an `actionDeckMin` of **12** — so the state could not hold for any legal character, and
  wiring the label faithfully would have built a card that never works. The floor is the authority,
  so thin means *pruned as far as the rules allow*: four cards given up out of a starter sixteen.
- **Steps carrying prose and nothing else went UP, 26 to 30**, for the first time. That is the
  honest direction: a sentence the engine drops on the floor is bad, and a field it drops on the
  floor while the audit calls the card finished is worse, because only the first is visible to
  anybody reading the card.

*The Rumour* came off *content the engine does everything for* — the only piece ever to leave that
list — and The Yellow rejoined *lists waiting on the engine from end to end*, a god it had left
two increments earlier because every gap it still named had been built. What it had stopped naming
was the upkeep.

**And the map's blind spot ran both ways.** Six Poison formulas named *skill cards set aside to pay
for a formula* as a gap while `payToPrepare` had been collecting it since the price was built —
six mentions, which put it at the joint top of the queue, and the rot check could not see it because
**nothing had mapped `cost.skillCards` at all**. A gap is only checked against the engine if
somebody thought to map it. The queue is a claim about what to build next, so a finished job sitting
in it is worse than a missing one.

**And the other four were read by nothing until 2026-11-21.**  **[WIRED]** Content wrote a timing
on twenty-three spells, the schema took its choices from the vocabulary, and the suite checked that
every value was *used* by something — *a timing nobody writes is a choice in a dropdown and nothing
else*. Nobody had asked the question from the other side, which is the same defect: a value every
card writes and nothing acts on is also a choice in a dropdown. `ritual` was the one exception and
only half of one, since `outsideBudget` reads it to zero a slot cost, which is a fact about the
budget rather than about the moment. **Four spells declared `needs: []`** — *the engine does
everything for me* — while the only statement of when they could be cast was inert.

Each value carries two possible flags now, and two is all the engine can honestly know: `notInFight`
(a ritual, out of combat, before the fight) and `notOnYourTurn` (a Reaction). Everything else a
timing implies — that *Ask the Dead* needs a corpse, that *The Long Masquerade* lasts a day — is
the table's, and is prose on the card. The label prints on the spell card, which it never had, and
a spell whose moment this is not is not clickable and says why.

**`timing: "permanent"` is gone** with them. It never said when a step happens; it said *this formula
can never be prepared*, which is a slot budget in a timing's field. A feature is permanent by having
no gate to pass.

---

## 3. `Card` subtypes

### `action`

| Field | Notes |
|---|---|
| `primary[]`, `secondary[]` | Steps (§2.1). Either may be empty on a Wound-like card |
| `reaction` | A reaction key (`parry`, `block`, `sidestep`, `use`) or null |
| `reactionWhen` | On Bodyguard, `needs` names the opening on the attacker and `reduce` lowers the damage transferred. On Overwatch, `needs` limits the trigger to an enemy who carries that opening when entering the watched ground |
| `way`, `tree` | Reserved and never written. A card's place in a Way is the node that grants it (`nodes.mjs`), so nothing sets these; they stay so older documents still validate |

Never grouped, never has an informative back, never has a recharge. Prose goes in the document's
description, read on the sheet.

### `fate`

| Field | Notes |
|---|---|
| `value` | −2 … +2, or `miss` / `critical` |
| `temporary` | Boolean. **Load-bearing**: *Blessed* and *Cursed* shuffle in temporary copies that the rules remove when drawn, which is impossible if they look and read identically to the permanent ones |

The deck is a fixed 20: 1 Miss, 1 −2, 4 −1, 8 ±0, 4 +1, 1 +2, 1 Critical.

### `skill`

| Field | Notes |
|---|---|
| `approach` | `might` / `agility` / `shadow` / `wits` / `lore` / `presence` / `any` |
| `value` | 1–3 |
| `edge` | One short sentence, or null |
| `way`, `tree` | Reserved, as `action` |

`any` is the wild approach on Inspiration cards. Never grouped — approach colour is a *header* tint,
never a border (card-layout §4.3).

### `twist`

| Field | Notes |
|---|---|
| `twist` | `noise` / `time` / `gear` / `strain` / `hurt` / `arrival` / `secret` / `opening` |
| `prompt` | A few words — *"Who hears it?"* |

The 30-card deck is weighted (5 Burn, 4 each of Noise/Time/Gear/Arrival/Opening, 3 Hurt, 2 Secret),
and ships as a prebuilt `Cards` document.

### `npc`

| Field | Notes |
|---|---|
| `kind` | The creature type that owns this deck |
| `sequence[]` | Steps (§2.1), **numbered on the face** — order is the entire content |

The **only** card subtype with an informative back: it shows the type name, which is what gives
*Foresee* something to reveal (card-layout §3).

### `wound`

One field, `source`: what dealt it, such as *dropped to 0*, or an injury's name when the injury
dealt it. Fixed text, fixed face, always in the action deck. Takes the standard action-card back —
being indistinguishable in the draw pile is the point.

### `taint`

| Field | Notes |
|---|---|
| `flavour` | `body` (poison, disease → action deck) or `mind` (dark magic, horrors → skill deck) |
| `source` | What dealt it. When that is an injury's name, lifting the injury removes the card with it, and a prune cannot reach the card while the injury is held (leveling §6a) |
| `bound` | Taint taken on as an obligation. No cure or Cleansing lifts it, a prune cannot reach it, and it still counts toward Afflicted (core-rules 8) |

One subtype with a flavour field, not two subtypes; the flavour picks the face.

---

## 4. `Item` subtypes

### `item`

| Field | Notes |
|---|---|
| `slot` | `hands` / `body` / `belt` / `pack` |
| `hands` | 1 or 2 — a two-handed item fills both hand slots |
| `tags[]` | `heavy`, `light`, `melee`, `ranged`, `thrown`, `arcane`, `shield`, `armor`, `consumable` |
| `weight` | Whole kilograms. 0 for anything under a kilo |
| `value` | Gold |
| `verbs` | `strike` / `cast` / `defend` / `use` → `{ value, range?, area?, areaKind?, text? }` |
| `skill[]` | `{ approaches[], bonus, situation }` — a tool's skill line |
| `armor` | Flat value, always on (Leather Armour: 1) |
| `lightRadius` | Dim light radius in squares. Bright light reaches half as far. Set to 0 for ordinary gear. |
| `lit` | Toggle from the Items tray. A lit item produces light on the map while equipped in a usable slot. |
| `consumed` | Boolean — gone when used, the far end of the recharge scale |
| `group` | §2.3 — present only if it grants a bonus |
| `active` | §2.2 |
| `npcGear` | Boolean. **NPC gear is tuned separately from player gear** (core-rules §9), so it must not leak into shops or player pickers |
| `kind`, `blurb` | Back-face fields: type word, one-sentence description |

`weight` and the **heavy / light tags are independent**. Weight is what a thing costs to haul; the
tags are how it handles when wielded, and *Strong* reads the tags. Neither derives from the other.

### `feature`

| Field | Notes |
|---|---|
| `text` | One short line |
| `group` | §2.3 — null for anything granting advantage or a flat trait |
| `active` | §2.2 — present makes it an active feature, absent leaves it passive |
| `carry` | Bonus to the carry allowance, if any (core-rules §4) |

Passive or active is the pricing dial: passive effects stay small, anything that would swing a fight
takes a recharge.

### `injury`

| Field | Notes |
|---|---|
| `text` | The penalty |
| `permanent` | Boolean — ideas.md has lasting injuries that heal after days of rest, as well as permanent ones |

**Never grouped.** The group system caps bonuses; an injury is a penalty.

### `secret`

| Field | Notes |
|---|---|
| `subject` | Who it concerns — an actor reference |
| `text` | The secret |
| `about` | `npc` (players hold it as leverage) or `character` (the GM holds it against a player) |
| `spent` | Boolean — playing a secret uses it up |

An `about: character` secret lives on a character but sits in the **GM tier** (actor-schema §7.1):
data on a PC that its own player must not see.

---

## 5. The icon enum

Keys are the **kebab-case game-icons filenames**, so the filename doubles as the enum key and no
mapping table is needed: `sword-wound`, `all-seeing-eye`, `boot-prints`, `charging`.

[../rules/icons.md](../rules/icons.md) is the source of truth for the list — 50 entries in three
tiers. Don't copy them here; the two would drift.

**Icons are data, not decoration.** Conditions and features switch off individual icons at runtime
(core-rules §10), so the engine tests against these keys and faces render from them. That is why
there is no `image` field on an action card.

---

## 6. Deck topology

Foundry's Cards API has three kinds — **deck**, **hand**, **pile** — and gives native shuffle, draw
and pass. Use it as intended rather than modelling piles as fields:

| Owner | Documents |
|---|---|
| **Character** | action deck, action hand, action discard, action Spent · fate deck, fate discard · skill deck, skill hand, skill discard, skill Spent — **10** |
| **NPC type** | action deck, action discard · fate deck, fate discard · intent — **5** |
| **World** | twist deck, twist discard — **2** |

**Discard and Spent must be separate piles.** They behave differently: Catch Breath shuffles the
discard back, and Spent cards survive it until a rest. Flagging cards inside one pile would mean
filtering on every shuffle.

Ten documents per character is a lot — five players is fifty-odd `Cards` documents in a world. That
is the cost of native card movement, and it is worth paying; but know it going in, and if it becomes
a problem the fate pair is the one to collapse first, since fate is drawn and discarded with no hand
and no Spent.

### What belongs to a type, not an actor

Per core-rules §3, §6 and §9, an NPC's **action deck, fate deck and intent card all belong to its
type**. Five goblins reference one of each. Give each type one `Cards` set and have the actors point
at it, or you will draw five intents and the mechanic collapses.

---

## 7. Compendium packs

Compendium building, advancement rewards, and trigger lends use the same authored catalogue.
Entries distinguish document kind and authored source. The gear item and the Burglar's Signature
called *The Kit* each retain their own artwork and compendium ID. Dropping either document into a
trigger records the matching entry. Older triggers still resolve by kind and name.

Card addition through compendiums is a requirement, so the packs are part of the design. Nine ship
(`system.json`), built from `packs/_source` by `npm run packs`:

| Pack | Type | Holds |
|---|---|---|
| `decks` | Cards | Every card, as prebuilt stacks: the fate, critical, twist, ritual-twist, trap and wild-magic decks; the intent pool; the three starter action decks; the skill cards; the four Way pools and the common pool; Way cards and signature cards |
| `items` | Item | Player gear |
| `features` | Item | Features a node grants |
| `spells` | Item | Formulas and miracles, rituals included |
| `signatures` | Item | Each specialization's signature slate |
| `injuries` | Item | The injury slates the injury draw deals |
| `creatures` | Actor | Statblocks, each pointing at its kind's decks |
| `characters` | Actor | The Starter Warrior, ready to copy |
| `macros` | Macro | *The Third Landing*, which opens the first adventure |

There is no `backgrounds` pack: a background is a node in the advancement graph (leveling §3), so
it lives with the other nodes in the content rather than as a document.

---

## 8. Open

Nothing. **[CLOSED 2026-12-12]** The three items that were here are built: character creation
(core-rules 12), the Way trees with level and title derived from the nodes a character owns
(actor-schema), and backgrounds as nodes rather than documents (§7).
