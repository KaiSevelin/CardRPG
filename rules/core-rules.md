# Card RPG – Core Combat Rules (Draft 0.3)

> Status: third draft. Individual initiative and intent cards (section 3) are new; numbers in
> sections 4, 8 and 9 are balance-tested against the simulator in [../sim/](../sim/).
> Items marked **[OPEN]** still need a decision.
> The [current handbook](players-handbook.md) supersedes this draft on saves, Focus, tokens, Mastery and Taint. See the [Table Board guide](gm/table-board.md) for Foundry setup.

---

## 1. Components per character

| Component | What it is |
|---|---|
| **Action deck** | At least 12 personal action cards, and no maximum. Defines how the character fights (see section 8). |
| **Fate deck** | 20 modifier cards. Drawn to resolve attacks and heals. |
| **Item slates** | Everything the character owns. Only **equipped** items can be used. |
| **Feature slates** | Permanent traits (Strong, Good Aim, ...). |
| **Condition tokens** | Temporary effects with a duration counter. |
| **Health** | Hit points. At 0 you are down. |

NPCs use simpler decks (see section 9).

### Cards and slates

Everything in this game is printed the same size and looks like a card. Two words keep them apart, because they behave completely differently:

| | What it is | Examples |
|---|---|---|
| **Card** | Lives in a deck. Shuffled, drawn, played, discarded. | Action, fate, skill, twist and NPC cards — and **Wounds** and **Taint**, which really are shuffled into your decks |
| **Slate** | Laid out face up in front of you. Never shuffled, never drawn. | Item slates, feature slates, secret slates, permanent injuries |

A slate can still be **spent** — a secret slate is used up once you play it — but it never goes into a deck.

---

## 2. Anatomy of an action card

```
┌───────────────────────────┐
│ HEAVY SWING               │
│ ▲ Primary:   Strike +1    │
│ ▼ Secondary: Move 1       │
│ ⚡ Reaction:  Parry        │
└───────────────────────────┘
```

- **Primary**: the strong half. Played as your main action.
- **Secondary**: the weak half. Played as your second action.
- **Reaction**: what the card does on someone else's turn, when its trigger happens. It **fires by
  itself** unless you have turned the card sideways (section 3, *Reactions*).

**Every action card prints a reaction.** One whose printed reaction cannot answer the trigger (the
wrong trigger, or a drawback took it) is **kept**: it stays upright in your hand, unspent, exactly as
a card turned sideways does.

> **[RULED 2026-12-11] There is no Brace.** Every card that printed no reaction used to fall back
> on **Brace**, *reduce incoming damage by 1*, and from 2026-12-05 a Brace could also turn a failed
> trap save into a Partial. The December rules review (R2, A6) removed it: the 85 cards that leaned
> on it were each given one of the eight printed reactions, and a failed **save** is now answered by
> a prepared **Endure** ward and by nothing else (section 4), which makes answering a save the
> casters' part of the party.

---

## 3. The round

1. **Refill** – every character draws back up to hand size (default **5**). Levelling and
   features raise it, and you may never hold more than **7**.  **[RULED 2026-11-12]** It is the
   dearest number on your sheet: a card of hand size is worth about as much as four points of
   Health in a hard fight, and under §8 it costs you nothing to hold, so the ceiling is the price.
2. **Intent** – the GM draws one card per NPC **type** and lays it **face down** (see below).
3. **Turns** – everyone takes a turn, one at a time, in initiative order. **Your hand is topped
   back up to size as your own turn begins**, as well as at step 1.

> **Two refills, and the second one is new.**  **[RULED 2026-11-22]** The round has always
> refilled at the top, and that is what gives everyone a hand before anybody acts — including
> before the first reaction of the fight, which you may be called on for long before your own
> turn. The problem it leaves is that **reacting early and reacting late cost different amounts**:
> spend three cards defending yourself before your turn and you act with two, spend them after
> your turn and you act with five. Same cards, same stamina, a different price, decided by where
> initiative happened to put you.
>
> Topping up again at the start of your own turn puts the refill at the same point in everybody's
> personal cycle, and **what it gives up is the ruling**: a reaction costs **the card and the
> stamina and nothing else**. It no longer also costs you the hand you act with, which was never
> a price anybody chose — it was a side effect of where the refill happened to sit.
>
> Both fills are the engine's: you do not press anything, and the deck cycles for free while you
> have stamina (§8), so there was never a decision in the drawing.
>
> **[NOTED 2026-12-13]** The simulation left the second fill out until 2026-12-13, so every figure
> it published before that date gave the hand one fill a round. Re-measured where a ruling rested
> on it: the Duellist's trade moved by at most 1.3 points and still holds
> ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §1–§2).

### Initiative

Drawn **once** at the start of combat. The order then stays the same for the whole fight, unless a
Tactic changes it: the Scout's *Furthest Forward* acts before every enemy in the first round, and
the Diviner's *Already Seen* may swap places with a willing ally at the start of any round.

1. **Everyone draws one fate card** — players from their own fate decks, every NPC from its type's fate deck (*NPC fate decks*, section 6). Each goblin draws for itself.
2. **Highest card acts first**, then down the order. Miss is lowest, Critical highest.
3. **Ties are redrawn.** Everyone still tied draws again, and only they draw. Repeat until the order is settled.
4. A character draws with **advantage** if a feature or tactic grants it (*Alert*, *Ambusher*), and with **disadvantage** for the reverse. As usual, the two cancel out.
5. Normal fate rules apply: a Miss or Critical shuffles that fate deck.

### Intent

NPCs decide what they'll do **before** anyone acts, and they decide it by type.

- At the start of each round, after refill, the GM draws **one card per NPC type** — one for all the goblins, one for all the wolves — and lays each **face down**.
- Every NPC of that type will act on that card when its own turn comes up. A dozen goblins all do what the goblin card says, but each at its own place in the order.
- The card is only **drawn** per deck, which is per type until a creature is given a deck of its own. **Initiative is still individual**, so goblins act scattered through the round, some before the party and some after.
- A type that joins mid-combat draws its intent card as it arrives. If every NPC of a type dies before acting, its card is discarded unused.

**Why face down.** The intent cards are information worth fighting for. The moment the first goblin acts, the players learn what every other goblin is about to do — so killing it first keeps them guessing, and letting it act buys them foreknowledge. Abilities that **reveal** an intent card (a divination, a tactician's feature, a scout's trick) are strongest when the enemy acts late in the order, and worth nothing when they act first.

This also means **the same goblin card plays differently depending on initiative**. *Swarm* ("Strike at +1 for each ally already adjacent to your target") hits for less on the first goblin and more on the third, because the earlier ones have already moved into place.

#### Foresee

Anything that lets a player read enemy intent uses one keyword:

> **Foresee** — Look at one NPC type's intent card for this round.

Put it on divination spells, a scout's feature, a tactician's card half, a Wits-based trick, an
omen-reading item. It needs no icon of its own: it's a named effect, like *Taunt* or *Stabilize*.

Foresee is deliberately **worth a different amount every round**, which is what makes it interesting
rather than a flat bonus:

- **Worth a lot** when the enemy acts late in the order and the party can pre-empt what's coming.
- **Worth nothing** when the enemy acts first and reveals the card for free.
- **Worth most** against several types at once, since each type hides its own card — a mixed warband
  of spear goblins, archers and a shaman has three secrets, and Foresee buys you one of them.

A caster who can Foresee every round shouldn't exist. Price it as a once-per-combat feature, a card
half that competes with attacking, or a spell with a cost.

#### Forestall  **[BUILT 2026-11-07]**

Foresee's twin, and the only thing in the game that **touches** an intent card rather than reading
it:

> **Forestall** — Discard one NPC type's intent card for this round. That type draws a new one at
> once, **face down**.

It is a **reroll, not a cancellation**, and that is the whole of its balance. A type that loses its
turn outright is a dozen goblins standing still for a round, which is more than any card should buy.
A type that draws again has lost the plan you spoiled and keeps the turn.

| | |
|---|---|
| **When** | Before the first NPC of that type has acted. Once one of them has acted the card is public and already being carried out, and nothing recalls it. |
| **Once per deck per round** | Or it is a rerolling engine: pay a card, see a worse card, pay again. Per deck rather than per type for the reason section 9 gives, and it is the same limit while a type shares a deck. |
| **The new card is face down** | Even to the player who had Foreseen the first one. You spoiled what you knew and you are blind again, which is a cost that needs no number. |
| **Short deck** | The discarded intent goes to that type's discard and the deck reshuffles when it runs out, exactly as section 9 already says. |
| **No icon** | A named effect, like *Foresee*, *Read* and *Taunt*. |

**Foresee and Forestall are two cards in two hands**, which is the shape section 7's openings
already use: one player learns what is coming and another spends a card to undo it. Forestall
without Foresee is a guess — you are discarding a card you never saw, and what replaces it may be
worse.

> **It is the first enemy-facing effect in the game worth *more* against a swarm than against a
> boss**, and that is deliberate. Blessed, Cursed and Read all sharpen as the target grows in
> importance, because precision scales with importance (section 6) — so every one of them rewards
> sniping the elite. An intent card is drawn **per type**, so Forestalling eight goblins spoils
> eight turns and Forestalling a lone ogre spoils one. The party finally has a tool whose best use
> is the mob, which is also the fight they have the fewest answers to.

### Surprise

If one side has clearly caught the other — an ambush, a sprung trap, a charge into an unaware camp — the surprising side takes a full round of turns before the loser of the surprise acts at all. Then the normal order begins. This is the GM's call, and it replaces the initiative draw for round 1.

**A figure that cannot be surprised** (the *Helm of the Watchful*, *Already Seen*) takes its turn in the surprise round even when its side was caught, after the surprising side has acted.

**A Scout acts first in a surprise round**, whichever side was caught, and that uses up *Furthest Forward*: from the first drawn round on, the Scout keeps the place they drew.

**In Foundry** the GM picks *Opens with surprise* on the combat tracker before starting the fight. The surprise round is then laid for you: Scouts first, the surprising side, anyone who cannot be surprised, and the caught last. A caught figure has no turn and fires no reaction in that round. From the second round the drawn order holds.

### Your turn

- Play **one card for its primary** and **a different card for its secondary**.
- You may play them in either order.
- Both cards go to your **discard pile**.
- The rest of your hand stays for reactions.
- **Outside a fight there is no budget at all.**  **[RULED 2026-11-23]** One primary and one
  secondary is what a **turn** buys, and it holds because a turn comes round again. With no
  initiative order there is no turn to spend and nothing to wait for: open a door, then open
  another. Play as many cards as the fiction wants, and the GM says when something costs
  something. The engine enforced the pair out of combat as well, on the reading that *out there
  every turn is the same turn* — which is true, and is exactly why it was wrong, because the same
  turn never ends. The first card you played outside a fight spent its half for good.
- **And the card costs nothing either.**  **[RULED 2026-11-23]** Same sentence, second half. A
  played card goes to your discard and comes back when the fight ends; **1 stamina** goes with it
  and comes back the same way, because stamina measures one fight. Outside a fight neither of
  those returns — there is no end of a fight to return at — so the deck simply ran down: six
  doors opened cost six cards off the draw pile and six stamina, permanently, and the only cure was
  to start a fight and finish it. So out there a played card **stays in your hand** and the stat is
  not touched. Play it again on the next door. A **Spent** half is not spent either, for the one
  reason Spent exists: it is out *for the rest of the fight*, and there is no fight.
- **Two attacks in one turn are allowed** if they come from two different cards, e.g. a Strike primary plus a card with Strike on its secondary. You can never use both halves of the same card.
- **A weapon serves one Strike a turn.** The second attack uses a different weapon — your off hand,
  a knife on your belt (it strikes straight off the belt), or your fists if that is all that is left.
- **A Followup is the exception**, and the only one: a secondary half printed *Followup* swings the
  **same weapon the primary just swung**. It may only be played as a secondary, and only when the
  primary is a Strike.
- **A Followup reuses, or it does not happen.** If the primary swung nothing, or swung something
  this card will not accept, the half is refused — it never reaches for a different weapon.

> **[FOUND 2026-11-26, BUILT 2026-11-26] The game's own answer to double attacks did nothing for
> anyone holding one weapon.**
>
> Asked for from a table as *a new action, followup, that reuses a main weapon for a second attack*,
> and what it turned out to be is a hole rather than an addition.
>
> *A weapon serves one Strike a turn* is the right rule and it was already built, but nothing had
> said what the second Strike reaches for when there is no second weapon: the engine walks down the
> equipped list and, finding nothing, hands over **bare hands** — Strike 0 (1 with *Bare-Knuckle*),
> and the card's own &minus;1 leaves **nothing at all**. So *Off-Hand Blow*, the card the note below names as the
> answer to this question and the first ordinary card any fighter is handed, resolved its secondary
> to a punch for anyone carrying a single greatsword, halberd or musket. Measured on the starter
> Warrior: a Longsword face of 5 against a fist of 0.
>
> **Two hands, two strikes was a card for a character with two weapons**, and the archetype that
> most obviously swings twice — the one with both hands on something enormous — was the one it did
> nothing for. The content had already walked into it: *a Second Knife thrown from a greatsword is
> not a thing, and neither is the follow-up*.
>
> **Priced at &minus;1, which is Off-Hand Blow's price.** The two cards cost the same half and the
> same stamina and differ only in which weapon answers, so the same number is the honest one. A
> Followup is still the better card, because your best weapon is better than your second, and that
> difference is paid for by **where it lives**: Off-Hand Blow is common and handed to everybody,
> while *Follow Through* is earned on a Strength node — which is the progression the note below
> asks for when it says these are meant to be earned through levelling.
>
> **Secondary only, and the primary must be a Strike.** That is not politeness: the engine spends a
> weapon in **click order**, so the weapon a Followup reuses exists to be found only once the
> Strike has been staged. The rule and the resolution are the same fact, and the HUD refuses it
> with the reason rather than greying it silently.
>
> **A card printing Followup cannot print the Strike it follows**, because of the sentence above
> this note: you can never use both halves of the same card. So *Follow Through* offers a Move 1
> primary, and the Strike comes from somewhere else in your hand.
>
> **Four cards, so that it is a family and not a special case.** One card would have made Followup
> a property of *Follow Through*; the point of a rule is that several things can want it, and each
> of these wants it for a different reason:
>
> | Card | Way | The second swing | What it costs |
> |---|---|---|---|
> | *Follow Through* | Strength | &minus;1 | nothing else — the baseline |
> | *The Whole Arc* | Strength | **full value** | Burn 1: a card out of your hand |
> | *Off Their Feet* | Strength | &minus;2, and they are **Off-Balance** | the extra point |
> | *Inside the Guard* | Shade | &minus;2, **answers no raised shield** | the extra point, and it must be a `light` blade |
>
> *The Whole Arc* is **Burn** rather than Spent on purpose. Spent was the first candidate, but
> the Spent ladder is counted against a 16-card deck and *no branch may offer a third* — a sentence
> about deck composition that a fourth Spent card would quietly argue with. A card out of your hand
> is a card off the next refill, which is the exhaustion clock itself, and that is the right
> currency for a full second swing.
>
> *Off Their Feet* is the one that spends its point on a **condition** instead of damage, which is
> §7's *setters belong on secondary halves* — and a Followup is a secondary by construction.
>
> *Inside the Guard* is why **a Followup refuses rather than wandering**. It asks for a `light`
> blade; a character who opened with a greatsword and keeps a knife on their belt was handed the
> knife by the first build, so *the same blade* silently became a different blade. Worse, **bare
> hands are light** — so the fall-through answered a greatsword opening with a fist and called it
> a follow-up. The half is refused now, and the card says *needs light in hand*.

> **Where double attacks come from.** A card with Strike on its *secondary* half is the strongest kind of card in the game: simulation showed one such card shortens fights by a full round. The rule stays open, but these cards are meant to be **earned through leveling**, not handed out in starter decks. Treat Strike-on-secondary as a reward on a Way's tree, the same way a second attack is a milestone in other games. The mechanism is now specified — it is an **action-card benefit on a Way graph node** ([leveling.md](leveling.md) §4) — and the card is written: *Off-Hand Blow*, Strike on the primary and **Strike −1** on the secondary, in the common minor-node pool any Way may draw from ([way-cards.md](way-cards.md) §3.1). The −1 is what keeps it from making a plain Strike obsolete. The starter deck keeps its one double-strike card.

### Reactions

**Reactions resolve by themselves.** You do not get asked. When a trigger happens, every upright
card that answers it fires (*Every reaction that answers fires, and they stack*, below), each card
goes to your **discard**, and play continues.

- The reaction card is **discarded** — never Spent, whatever the card's halves cost. A reaction is
  the cheap way out of an expensive card.
- Reacting is never free: every card you react with costs **1 stamina**, like any card you play
  (section 8), so it brings exhaustion closer.
- **A creature reacts too**, on the same triggers and by the same doctrine, but it pays out of a
  per-round budget instead of a hand: one reaction a round, two for an Elite or boss (section 9).
  **[RULED 2026-12-25]**

**There are five triggers in the game, and this is the whole list.** A short list is what makes an
automatic reaction possible at all. Every other place in these rules that names a trigger points
here.  **[RULED 2026-12-25]**

| Trigger | What fires on it |
|---|---|
| **you are hit**, by a serious hit (one that would Wound you or drop you) | Parry, Block, Use, Deflect — and *Bodyguard* or *Mend* when an ally answers, which they do only for a blow that would **drop** the ally |
| **an enemy arrives next to you** — it ends a step adjacent and was not adjacent before | Sidestep, Counter, Heckle |
| **an enemy enters the ground you watch** | *Overwatch* and *Watch the Mark* (*Facing, and the held shot*, below) |
| **a roll you did not choose fails** | a prepared **Endure** ward, on a failed **saving throw** — and a pact, on a failed **check** |
| **a ✦ Cast is made against you or within your reach** | **prepared spells only**: Ward Magic's *Unmake* and *The Mirror* |

**Only a prepared spell may use the last one**, and nothing drawn from a deck gets it. What lets it
fire by itself is that each warding formula prints its own gate, readable **before** anything is
drawn. See *Reaction spells, and the one that counters* in section 4.

**A reduction answers a serious hit** if it prevents a **Wound** or keeps you above **0 Health**.
Measure the Health the blow would actually take, including any Health floor (section 8). A scratch
is a scratch, and a hand spent on scratches is a hand you do not have when the blow lands.

Two things are true of every reaction in the game:

- **A reaction never draws fate.** A Parry is your item's *Defend* value, a Counter is
  your item's *Strike* value, and a healing Mend restores its printed value up to the ally's maximum
  Health. Flat, every one of them.
- **A reaction's damage is not itself a trigger.** A Counter or Overwatch hit can still cause a Wound
  and, if the target drops to 0, the target makes the injury draw (section 8).

> **Facing, and the held shot.**  **[BUILT 2026-11-09]**
>
> **Facing is a new primitive and it exists for one rule.** Nothing else in this game has ever
> asked which way a figure points: a Parry answers a blow from any direction, a Sidestep is *away*
> rather than backward, and reach is a radius. A held shot cannot be any of those, because the
> whole idea is that you are covering some ground and not the rest of it.
>
> It is read off the **token's own rotation**, rounded to one of eight, because that is the thing a
> player already turns and a stored facing would be a second copy of it that disagreed the first
> time somebody dragged a token.
>
> **The ground you watch** is your weapon's range through **60 degrees**, thirty either side of the
> facing: one square at one pace, three from two out, five from four. The number is the whole of the
> tuning. A quarter turn is too kind -- three squares at one pace covers most of what anyone would
> cross, and facing stops being a decision. A single 45-degree lane is one square wide at every
> range, so a bow watching eight squares of corridor catches nobody not already walking down it.
>
> **`watch` is a trigger and not a mechanism**, raised from the same move as `arrival`: `arrival`
> where the move ends, `watch` on every square of it  **[RULED 2026-12-27]**. The two ask different
> questions of the same event. `arrival` asks *did it stop next to me*,
> which is adjacency and has no ranged answer; `watch` asks *did it walk into the ground I am
> covering*. Entering is what counts in both, so a figure already in the lane that moves within it
> is not a new shot.
>
> **One weapon requirement, not three.** A thrown dagger is tagged `melee`, a longbow `ranged`, and
> what they share is a **range on the strike line** -- which is the thing the rule needs. Gating on
> tags would have taken two requirements to say one thing and would have excluded the knife the
> first of these cards was written for.
>
> **A wall stops a held shot.**
> Cover stays declared for the reason the cover section gives, and none of that reason is about
> walls: a full obstacle carries no disadvantage at all, it *blocks the line and you cannot target
> through it*, which is a gate and not a modifier, so switching it on moves no number anybody has
> measured. A shot that cannot happen was never in a simulation.
>
> It had to be built here because a held shot is **the first thing in this game that picks its own
> target**. Every other ranged attack is aimed by a player who can see the wall, which is why the
> rule could sit in the book for as long as it has with nothing enforcing it. The test is on
> **sight**, which is not an approximation: you can shoot through a window, which stops movement
> and not sight, and you cannot shoot through a curtain, which stops sight and not movement.
>
> It also decides something the arc alone could not. A figure crossing the lane from behind a
> pillar is **entering** the ground you watch at the moment it steps into the open, so a held shot
> answers somebody leaving cover, which is what a held shot is for.
>
> **Watch the Mark** answers only an enemy who carries **Marked** when they enter the watched
> ground. When both forms of Overwatch are armed in the shooter's hand, the selective shot fires
> first against a Marked enemy.
>
> **Every square of a move is entered, not only the last.**  **[RULED 2026-12-27]** A figure that
> crosses the lane and stops beyond it walked into the ground you watch on the way, and it is
> answered there. A watcher answers one approach a move: once its shots have fired, the rest of
> the walk does not ask it again.
>
> And the Archer's Tactic has been **called Overwatch** since that title was written, promising
> *when an enemy ends its movement in your line of sight and within range, Strike it as a reaction*
> with no trigger in the engine that could raise it. Its wording now matches the ground, which is
> narrower than line of sight and is the half that makes it a decision.

#### Turning a card sideways

**A card turned sideways is reserved: it will not react.** That is the whole of the decision a
reaction asks of you, and you take it in advance, at leisure — not in the half-second after a goblin
rolls.

- It still **counts toward your hand size**, and it does nothing to exhaustion. A reserved card is a
  card in hand.
- **Both halves still play.** Sideways is about the ⚡ row and nothing else.
- Turning a card is **free**, and legal at any time, including in the middle of someone else's turn.
- It clears when the card **leaves your hand**, and **your whole hand comes upright when the round
  begins and again when your own turn begins**, as the hand refills. **[RULED 2026-11-22]** Everything you draw arrives upright, and so does everything
  you kept: the declaration below is made for the round you are in, and a round that has ended
  takes its declarations with it. Otherwise the end-of-turn default compounds — a hand held at
  the end of one turn is still held through the next, and a player who never pressed anything
  would find their defence quietly gone two rounds later.
- **When your turn's actions are done, what is left in your hand turns sideways by itself.**
  **[RULED 2026-11-12]** A reaction costs a point of stamina (§8) and the engine reacts for you off
  whatever is upright, so an armed hand was a standing order to spend the number that decides how
  long the fight lasts for you. Turn back upright whatever you mean to spend, before you end your
  turn. A **breath** ends a turn the same way.
- You may turn your **whole hand** sideways. That is a character playing for their turns rather than
  their skin, and it is a real strategy.

> **This is where the judgment went.** An automatic reaction has to decide whether you would rather
> have kept the card, and nothing can know that but you — you are the only one who knows you mean to
> Catch Breath next turn, or that the *Shield Up* in your hand is for its primary. So the question is
> asked **before** the trigger instead of after it: what the rule reads off your hand is not a guess
> about your intentions, it is a declaration you already made. It is also why the threshold above can
> be as blunt as it is.

#### Showing a card  **[BUILT 2026-11-07]**

**Showing a card from your hand is free and legal at any time** — the same latitude turning one
sideways has, and for the same reason: it is a declaration rather than an action.

- It costs nothing, plays nothing and reserves nothing. The card stays in your hand, upright, and
  may still be played or react.
- Any number of cards, to anyone, at any time, including in the middle of someone else's turn.
- Hand **contents** stay private otherwise ([../foundry/hud-spec.md](../foundry/hud-spec.md) §7).
  What you show, you chose to show.

> **This exists because the combos need it.** Section 7's openings are the one place two players'
> cards combine, and they are deliberately split across two hands — one player sets Wet,
> Off-Balance, Marked or Judged, and another reads it. That only works if the second player can
> find out the first is holding the setup, and hands are private. Table talk was doing the work and
> the rules neither permitted nor priced it. Now the channel is a rule, it is free, and it runs
> **one way**: you may show what you hold, and nothing in these rules makes anybody show you.
>
> It also puts a reveal in reach as a **cost** with no new machinery. A half may ask you to show a
> card, and what it takes is information — the cheapest thing there is, and a rung below Burn on
> §1.3's ladder in [way-cards.md](way-cards.md).

**Showing is not a declaration of intent.** A card shown is a card you hold, not a card you have
promised to play; the sideways row is where a commitment is made.

> **And there is nobody to bluff, which is worth writing down.** This is players against the GM, and
> an NPC's action is **drawn rather than chosen** — one intent card per type, face down, before
> anybody acts (*Intent*, above). So there is no read to exploit: a goblin does not go for whoever
> looks dangerous, it does what its card says, and showing a card you mean to Burn away deceives
> nothing. **The hidden-information game runs one way on purpose.** The GM hides intent and the
> players spend cards to learn it (*Foresee*) or spoil it (*Forestall*); nothing runs back the other
> way, because there is nothing at the far end making reads.
>
> Which is also why the deception this game *does* have is built the way it is. *The Rumour* (The
> Yellow, [way-cards.md](way-cards.md) §3.5) names a lie before the fight and **one enemy type acts
> as if it were true**, for as long as a secondary keeps it up — a lie with mechanical force,
> binding by rule rather than by anyone being fooled. That is the only shape a bluff can take
> against an opponent who *draws* their intentions: not a read you mislead, but a card that compels.

**How many fire** is below: every reaction that answers a trigger fires, and they stack.

- A character has **no limit per round**. React to every attack in the round if you can afford it — your upright cards and your stamina, 1 a reaction, are the only limit. **A creature** reacts out of a per-round budget instead (section 9).
- **Several characters may each react to the same trigger.** An ally can Mend the target of a hit,
  and the target can still Parry.

**Order of resolution.** When more than one reaction applies to a hit, resolve them in this order.
**[RULED 2026-12-25]** A hit draws **one answer from an ally**, and then **every reduction** of
whoever takes it.

1. **Redirection** — reactions that change the target or the path of an action, such as *Bodyguard*
   (take a hit meant for an adjacent ally). Resolve a deflection first, then check Bodyguards in
   initiative order. A Bodyguard steps in when the blow would drop the ally.
2. **Mend** — if no Bodyguard stepped in and the blow still threatens to drop its original target,
   the first eligible ally in initiative order can Mend within the spell's range. Resolve the spell
   before the target reacts. Steps 1 and 2 together are the one ally answer: the first Bodyguard
   or, failing one, the first Mend. A second ally keeps their card.
3. **Reduction** — every Parry and Block of whoever takes the hit fires, and their reductions add.
4. **Use** — then one **Use** fires, if what still gets through would still Wound or drop whoever
   takes it. It is not a reduction: the item is drunk or broken open after the damage lands.

So an ally throws themselves in front of a blow before anything of yours is spent on it — and if they
do, you have spent nothing.

**These steps happen after the draw**, because a reduction fires on *a serious hit*. A **Miss costs the defender nothing**: nothing arrived, so nothing answered it. That is the
same shape as a piece of ammunition being gone whether the shot lands or misses — one of them is
spent on the attempt and the other is not, and which is which follows from who the trigger belongs to.

**Every reaction that answers fires, and they stack.**  **[RULED 2026-12-11]** It used to be one
reaction per trigger. Now every upright card whose printed reaction answers the trigger fires: a
serious hit is answered by every Parry and Block in the hand, and their reductions add. A Bodyguard
who intercepts a hit has taken it, so the original target is not asked. **There is no Brace**: a
card whose reaction cannot answer is kept, exactly as a card turned sideways is.

**An arrival has three kinds of answer, and they come in an order:**
**Every Counter, then every Sidestep, then one Heckle.** The enemy is adjacent the moment it
arrives, so every set spear strikes; if that drops it, nothing else is spent. Then every Sidestep
steps, as one step as far as their numbers add up to, because stepping out of reach denies the
attack. A Heckle fires only if nobody stepped: a spoiled draw on an attack that no longer reaches
you is a card for nothing, and two disadvantages are still one.

Why: the card economy is already the cost of reacting, so reactions don't need a second budget to
track. Every defence you left upright answers, and each costs a card and a point of stamina, so a
big hit is frightening for what it **takes from you**, not for how few cards may meet it. Which
cards answer is settled by the hand you turned sideways, not by a question asked while everyone
waits. Allies are the exception: one ally answers for you, so a party is not emptied by one blow.

---

## 4. Verbs and items

Action cards say **what** you do (the verb). Equipped items say **how well** (the outcome).

### Core verbs

| Verb | Needs an item? | Notes |
|---|---|---|
| **Strike** | Yes – uses the item's *Strike* line | Melee or ranged depends on the item |
| **Cast** | Either – the item's *Cast* line, **or** a prepared spell | Wands, staves, holy symbols; or whatever is in your head |
| **Defend** | Yes – uses the item's *Defend* line | Shields, weapons that parry |
| **Use** | Yes – uses the item's *Use* line | Potions, scrolls, tools |
| **Move X** | No | Move up to X squares |
| **Ready** | – | Equip or swap one item (see below) |

If an equipped item has no line for a verb, you can't use that verb with that item.

**✦ Cast is the one verb with two sources**, and it is the only row in that table whose answer is
*either*. The half says you cast; the item or the spell says how well. *Two kinds of casting*,
below, is the whole of the difference.

### Ammunition

**Ordinary ammunition is not tracked.** A quiver is a weight in your pack (*Carrying*, below) and
that is the whole of it: nobody counts arrows, and a bow with a quiver behind it simply works.

**Magical ammunition is tracked, because there is one of it.** A single arrow, bolt or ball that does
something an ordinary one cannot:

- **Nocking it is free.** It rides the ⚔ Strike and costs no half of its own — the same reason a belt
  is free to reach into (§4, *What fits where*). A magic arrow that cost an action would never be
  worth firing.
- **One piece per Strike**, and it is **gone** whether the shot lands or misses.
- **It must suit the weapon**, and there are **four classes** — **bow**, **crossbow**,
  **firearm** and **blade**. An arrow is not a ball. The fourth is how a poison is delivered: a
  coating readied onto an edge is ammunition whose weapon is a blade ([equipment.md](equipment.md)
  §11.6). This rule is only ever about whether a piece fits what is in your hands, so a fifth class
  would have to be a fifth kind of weapon.  **[RULED 2026-12-27]**
- **It has to be within reach**, which is that same belt rule and not a new one: a shaft on your
  belt rides the Strike, a shaft in your pack is a ⇄ Ready you have not paid.

**A thrown weapon leaves your hand.**  **[RULED 2026-12-27]** Arrows are not counted, but a thrown
weapon *is* the weapon. Thrown, hit or miss, it is out of use, and a ⇄ Ready takes it back up.
**A Brace is the exception**: a Light knife is one of several you carry, uncounted as arrows are,
so a Dagger or a Balanced Dagger throws and stays in hand. A Spear or a Net goes. A consumable
thrown is spent by its own rule.

> **This is how an archer gets what a caster has.** A caster prepares spells and chooses before the
> fight what they can do; an archer carries shafts and chooses the same way. It is the one place in
> the rules where **coin buys a condition** — so each piece is narrow, each is spent, and the list is
> in [equipment.md](equipment.md) §8.3.

### Shove, Trip and Grapple

> **A Shove, a Trip and a Grapple are Strikes that spend their damage.**

Any ⚔ Strike may be played as one of these instead. It hits as normally — draw fate, apply armor,
everything — but **deals no damage at all**, and does this instead:

| Instead of damage | What happens | Needs |
|---|---|---|
| **Shove** | Push the target **1 square** (§11). You may step into the square it left. | — |
| **Trip** | **Off-Balance (1)**, no save (§7). | — |
| **Grapple** | **Grappled (1)**, save with ✊ Might 3 or 🌀 Agility 4. | a free hand |

**They are universal, because a fighter's verbs are everyone's verbs**
([design-direction.md](archive/design-direction.md)). A mage with a staff may shove; nobody needs a node for
it. What a node buys is a **better** version of the same thing — *Shoulder Check* trips off a
**secondary** rather than a primary, *Get a Grip* grapples with **no save**, *Sweep the Leg* trips
straight to **Prone** ([way-cards.md](way-cards.md) §3). The universal versions are the floor.

**Spending the damage is the whole cost**, which is why none of these needs a price from anywhere
else. It is also what makes them a real decision rather than a free rider on a Strike.

#### When it is worth it, measured

What each of these is worth depends entirely on **how much the target's position was worth**
([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §7, §9). Against a damage rung at
**7.4** points of win rate, averaged over five seeds:

| Condition | Costs its victim | |
|---|---|---|
| **Off-Balance (1)** | *unmeasured* | it zeroes Block, and this simulator cannot price Block — see below |
| **Dazed (1)** | 4.0 | half a rung |
| **Prone (1)** | 6.0 | **0.8 of a rung** — so a Trip loses a little against Striking |
| **Grappled (1)** | 9.1 | **1.2 rungs** — a Grapple beats Striking |
| **Grappled (2)** | 18.3 | two and a half rungs |

> **[MEASURED 2026-11-08] Off-Balance's row is a blank, not a zero, and the blank is the finding.**
> It read 0.0 for as long as the condition did nothing but be an opening. Now it takes Block to 0,
> and the figure cannot be re-taken, because **the simulator cannot price Block at all**: sweeping
> the hero's shield from Block 1 to Block 4 moves the win rate by less than the noise at every
> armour rung &mdash; 37.6 / 38.8 / 38.3 at armour 0, and 61.9 / 65.0 / 62.6 at armour 1, which is
> not even monotonic. Its planner rarely spends a turn Defending, so persistent Block is seldom up
> when a hit lands, and the 3.6 points a fight that Block does prevent arrive through the
> *reaction* path instead. A number taken from that sweep would be a number about nothing.
>
> So Off-Balance's Block half is priced by argument rather than by measurement &mdash; and the
> argument says **its appliers are now mispriced**. Exposed has few appliers, a Critical, a brute's
> two-round setup or a trap, and since 2026-11-08 that is a **pinned
> rule rather than a count that happens to be low**: no player card applies it and the validator
> says so from both ends. Off-Balance has a dozen, several free and
> unsaveable: a **Flask of Oil at 10 g**, a **Blunt Head arrow at 20 g**, a **Loose Cobble** left
> on the floor, *Slick*, *Shoulder Check*, *Taste of the Rot*, and the universal **Trip**. One
> point off Block was a fair trade for a 10 g consumable. *All* of Block is not: that flask now
> switches a Tower Shield off for a turn, with no save.
>
> **[RULED 2026-12-13] They stay as they are.** What Off-Balance zeroes is the Block a figure
> raised with **Defend**, which is a turn spent on a bet; a shield's ⚡ Block *reaction* is not
> touched, and **[RULED 2026-12-27]** nor is Block an ally gave you, which is the ally's shield
> across you and not your footing. A cheap answer to a bet is fair, and the flask still costs an action and a turn of
> setting up. The choices weighed and declined were one point off rather than all of it, a save on
> the cheap appliers, and two strengths of the condition. Exposed stays the rare one because
> armour, unlike a Defend, is never a choice made that turn.
>
> **Position-denial is worth exactly what the target's position was worth.** Those numbers are from a
> mixed group, where mobility is worth 29.5 points (§11). Against a brute that wanted to stand next
> to you anyway, a Grapple is worth nothing and the Strike would have been better. **Grapple the
> archer; hit the ogre.** That is the decision these three exist to create, and it is why they are
> options on a Strike rather than cards of their own.

### Block

**Defend** gives you **Block X**, where X is the item's *Defend* value. Block is subtracted from incoming damage (step 6 of section 5).

Defend bonuses (a Rally, Warden's Seal) add to the Defend's Block.  **[RULED 2026-12-29]**

**Armour gives Block against the first attack.**  **[RULED 2026-12-29]** Body armour prints two
numbers: **Armor**, always on, and a **Block** that meets the **first attack** of each round. It is
up when the fight starts and again at the start of each of your turns, the first attack that
reaches you spends it, and it is tied to no Defend. Plate is Armor 2 and Block 2: the first blow
meets 4 and the rest meet 2. It is your own Block, so Off-Balance keeps it out of a hit.

How long it lasts depends on how you played it:

| Played as | Block lasts |
|---|---|
| **Primary** | Against **every** attack until the start of your next turn. |
| **Secondary** | Against the **next** attack only. |
| **Reaction** | Against the attack that triggered it. |
| **Given by an ally** | Against **every** attack until the start of **the giver's** next turn. |

A Defend primary is a real defensive stance: it costs you your strong half, so it has to hold up against a whole enemy turn. A Defend secondary or reaction is a one-off.

**Block an ally gives you is the ally's to time.**  **[RULED 2026-12-27]** A card that covers the
people beside you says *until your next turn*, and it means the giver's: your own turn starting
takes away your own Block and leaves theirs, and theirs goes when the giver's turn starts.

**Blocks add.**  **[RULED 2026-12-27]** Block is in no bonus group, and only a group caps stacking
(section 5), so every Block you are given adds to the one you hold, whether it comes from a second
Defend, a second shield, a card that prints Block or an ally. **Each part keeps its own duration:** a
Defend primary of 3 with a Defend secondary of 2 behind it meets the next attack with 5 and every
attack after that with 3.

Each Defend still reads **one** item's line, because an item's lines are in the Tool group (section 5),
so two shields in hand are two Defends to play, not one bigger one, unless an **extended group** lets
the Defend read both. A Parry or Block **reaction** reads the best item you hold for it.

Two things fall out of the order in section 5 rather than needing their own rule:

- **A Critical is doubled before Block is subtracted**, because fate is step 5 and defences are step
  6. Block is therefore worth proportionally less against a Critical, which is what makes a Critical
  frightening to a defended target.
- **Damage that does not come from an action never meets Block at all** — a Taint card's 1 damage is
  resolved where it is drawn, not through section 5.

#### Going through, and going round

Two different things, and the difference is the whole of why they are named separately.

| | What it beats | Written as |
|---|---|---|
| **ignores N armor** | N points of armour. Never Block. | A number: a bodkin finds a gap in plate |
| **ignores armour** | All of it, whatever is worn | *Bring It Down* against a door |
| **ignores Block** | All Block, and only Block | *Measure*, *Open the Vein* |

**A step that ignores Block ignores all of it and nothing else.** The Block standing on the
defender does not apply, and the Block **reaction** is not offered — a shield raised in answer is
still a shield. **Parry is untouched**, because a Parry is not a Block: it is a blade turned, and
nothing about going round a shield says anything about that.

Either kind may hang off an **opening** instead of the step, which is the more interesting shape:
*Between the Plates* ignores armour **only against a target it has Marked**, because the Mark is
the gap. An unconditional version of that card would be a different and much stronger card.

> **An unconditional total bypass may not reach a creature that runs in packs**, and on the NPC
> side that is a rule rather than a preference. Intent is drawn once per **type** (§3), so every
> creature of that type acts on the card: against a character in Plate, `ignores 2` is 1 damage an
> attacker and `ignores armour` is 3, which is 5 against **15** for five of them &mdash; and 15
> kills a 12-Health hero outright. So a **number** is safe on a broad capability and a **total** is
> only safe where a swarm cannot reach it. That is a fact about the roster, which means it can be
> checked, and since 2026-11-08 it is: the validator lists the gates carrying an unconditional
> bypass and the ones that reach a creature with `pack`.
>
> A bypass that waits on an **opening** is exempt, and that is how a broad gate carries one safely:
> *Worry It* is on `feral`, 10 of whose 44 creatures pack, and it cannot fire until something has
> put the target Off Balance.
>
> **[RULED 2026-12-12] The Digger does not pack.** *Bring It Down* carries an unconditional
> bypass, and the **Mole Man Digger** had both `siege` and `pack`, so a pack of diggers could swing
> it at a person in Plate for full damage each. Of the three ways out (hold the card to objects,
> gate it on an opening, take `pack` off the Digger) the third was chosen. The card stays as
> written, and the Digger is a sapper, not a swarm. It gained `ambusher` in the same change, because
> without `pack` it fought exactly like the Processor Driller. The validator's pin now reads `none`.

> The pair to learn the rule from is *Heavy Swing* and *Measure*. Both are `Strike +1`. The first
> ignores 2 armor and the second ignores Block, so the first is the answer to plate and the second
> is the answer to a shield — and which of them is in your hand is a different question against a
> knight than against a shieldwall. They were the same card until these fields existed.

### Equipped items and Ready

Only equipped items can be used. There are two kinds of slot, and they work differently.

**Hot slots** hold what you are using. They change during a fight, and **Ready is what pays for the
change**.

| Slot | Count | To put it there | Example |
|---|---|---|---|
| Hands | 2 | 1 Ready | Sword + shield, or a two-handed staff (takes both) |
| Back | 1 | 1 Ready — **but drawing from it is free** | A slung two-hander, a spare blade |
| Belt | 2 | free | Potions, scrolls |
| Spells | your spell slots | **between fights only** | Prepared spells (see below) |

**Your back is a swap you pay for in advance.** Slinging something over your shoulder costs a Ready
like anything else; taking it back off costs nothing. Sling the bow before the fight and it is in
your hands for free in the middle of one.

What you give up is the use of it while it hangs there: **a slung weapon is carried, not held.** It
strikes with nothing, defends with nothing and grants no bonus until it is in your hand. The back
carries one thing.

**The belt is free.** Hanging something on it, or swapping what is on it, costs no Ready — a belt
sits under the hand that is already holding something, and everything on it is the kind of thing you
grab without thinking. That is what a belt is for. Charging a Ready for it only ever meant the
potion you brought was the potion you never drank.

**Worn slots** hold what you are wearing. They change **between fights and never during one** —
nobody swaps rings while being stabbed — so there is nothing for Ready to price.

| Slot | Count | Example |
|---|---|---|
| Body | 1 | Armor |
| Cloak | 1 | A cloak over the armor |
| Head | 1 | Helm |
| Neck | 1 | Amulet |
| Fingers | 2 | Rings |
| Feet | 1 | Boots |

A slot says **where a thing sits on you**, which is why chain mail and a magical cloak coexist
without a special rule. What it *does*, and whether two of them stack, is the **bonus group**
(section 5) — two rings of different groups both apply, two of the same group do not. The two
questions are independent on purpose.

> Worn slots start **empty**, and the usual way to fill one is loot. That is the job: the hot slots
> are where your turn gets decided, the worn slots are where a campaign accumulates.

### What fits where

An item lists the slots it fits, and that list **is** the rule — there is no second rule by item
type. Most things fit one place. Some fit two, and then **you choose when you put it on**, because
where a thing sits changes what it can do:

| Item | Fits | Why it matters |
|---|---|---|
| Dagger | Hands, **Belt** | **It strikes straight off the belt**, the way a potion is drunk off it, with no Ready  **[RULED 2026-12-27]**. Only an extended group's second weapon must be in hand, so a sword, a shield and a belt knife are never a pair |
| Healing Potion | **Belt**, Hands | **Use it straight off the belt**, with no Ready and no free hand. In a hand it works the same and costs you the hand |
| Longsword, Shield, Bow | Hands, **Back** | Slung, it stays in reach without occupying a hand |
| Plate mail | Body | One slot, so it is never asked about — and never goes in a hand |

A two-hander takes **both hands**, but slung over a back or hung on a belt the same weapon is one
object. Two hands is a fact about using it, not about carrying it.

### What a Ready does

**Everything you are not using is in your pack**, and everything in your pack can be reached. There
is no third place to keep things and nothing is out of bounds — what retrieving costs is a card.

**One Ready does one of three things:**

| | Costs |
|---|---|
| Put an item into an **unused** slot | 1 Ready |
| **Change one** equipped item — swap it for another | 1 Ready |
| **Put an equipped item away** in your pack | 1 Ready |

**Dropping it is free** and never an action (*Carrying*, below). The Ready buys keeping it.
**[2026-12-25]**

And nothing else. A Ready that would turn over **two** equipped items is not one Ready: drawing a
two-hander while holding a sword *and* a shield means putting one of them away first, and that is
its own Ready.

Two things cost nothing: **the belt**, either way, and **drawing off your back**, because that Ready
was already paid. Drawing into Hands still needs room. Moving an item from Belt into Hands uses
the Hands rule, and a weapon never has to be moved to strike: it strikes from the belt.

**During combat you can choose a gear change in advance.** Your current equipment stays in use
until you play the Ready that pays for the change. You can cancel the planned change before you play
it. Between fights, equipping is free.

This is why the second weapon you bring matters less than the hand you have free to take it in —
and why what you sling before the fight is a real decision.

### Spells and preparation

A spell is a **slate**, like a sword or a potion, and it has a slot of its own. Carrying a spell is
not the same as being able to cast it: **you prepare spells, and only prepared spells can be cast.**

A spell in your book is not the same as a spell in a wand: see *Two kinds of casting* below.

| | |
|---|---|
| **Spell slots** | How many you may prepare, counted in **formula strength**, not in spells. More come from leveling ([leveling.md](leveling.md) §4); a first Way of Mind or Way of Faith node grants **2**. **Your slots from leveling stop at a limit of 3, plus 1 for each casting title you own** ([way-cards.md](way-cards.md) §1.4). **[RULED 2026-12-25]** Slots from an **item**, such as the Pale Crown or a Reliquary Band, count on top of that limit, and a slot taken away (*Shaken Faith*) is taken after it. |
| **Strength** | Every spell has one, **1 to 5**, and it **is** the slot cost — a strength-3 formula fills three slots. It is also the power band ([way-cards.md](way-cards.md) §1.4). |
| **When** | **Between fights.** Preparation is not something you change while being shot at. |
| **Unprepared** | Stays in your **spell book**, which is where spells live when they are not in your head. |

This is the caster's version of the choice a fighter makes about what to sling on their back, and it
is made at the same time — before anything starts. A fighter who brought the wrong weapon can draw
another for a Ready. **A caster who prepared the wrong spells has prepared the wrong spells.** That
is the trade: a caster decides in advance and a fighter decides in the moment.

#### Casting spends the preparation  **[RULED 2026-11-24]**

**You cast a prepared spell once.** The spell stays in its slot, used up, and a **long rest** puts
it back in your head. Any Health, Taint or Burn the spell prints is paid on top of that, every
time — but for most of the list the preparation *is* the whole price.

So **your slots are what you can cast between sleeps.** A caster with four slots casts four
strength-1 spells, or one strength-4 spell, and then they are a person with a free hand.

- **In a fight it also costs a card half**, and that part *was* wrong — see *Casting costs a half*
  below. Out of a fight the preparation is still the whole price, because out there nobody is
  counting halves at all.
- **A used-up spell cannot go back in the book**, which is what makes the rest matter rather than
  the sleep being a formality: a spell that merely left your head would free its slot, another
  would go in on the spot, and a caster with three slots and twenty spells would have twenty casts
  a day. Rearranging what is prepared is still free for anything you have **not** cast.
- **A warded cast is still spent.** *Unmake* stops a spell from resolving, not from being cast —
  the same reason the Health goes either way.
- **A spell reaction is the same rule**, and always was: it spends by draining the slate, which is
  what *Spent* means on a thing that lives in a book.

> **Why this was ruled.** Nothing limited how often a prepared spell could be cast. Strength is a
> slot cost, so slots bounded how many spells you **held** and no rule anywhere bounded the
> casting — and **117 of the 147 spells in the game print no price at all.** For most of the
> list a cast was free, repeatable and unlimited, on your turn, inside a two-halves budget that
> every other character obeys. The sentence *a prepared spell is there every fight and costs no
> half* was written about **reactions** and had quietly become the rule for every cast.
>
> Measured against the alternatives: a per-day count would be a second budget beside the slots, and
> draining on a printed recharge would need a boundary written onto all 147. Spending the
> preparation needs neither — it makes the slot budget mean something it already looked like it
> meant.

> **[RULED 2026-12-13] Nothing re-prepares a spell mid-fight.** The way to cast a spell twice is to
> prepare it twice: a second copy in a second slot is already the price of a second cast, and a
> free cast back would undo the ruling above. Weighed and declined: a once-a-fight Way of Mind
> Tactic and a relic.

#### Casting costs a half  **[RULED 2026-11-26]**

**In a fight, a prepared spell is cast off a card half printed ✦ Cast.** Not out of the book: the
book is where your spells live and where you read them, and in a fight it is not a road.

| | **In a fight** | **Out of a fight** |
|---|---|---|
| How a prepared spell is cast | play a ✦ Cast half from your hand | click it in your book |
| What it costs | the card, the half, and the preparation | the preparation |
| What bounds how many | your hand and the two-halves turn | your slots |

**A ritual is neither column.** It is never prepared and never fits in a half, so it has a rule of
its own: see *A ritual is continuous work*, below.

**The preparation is still spent either way.** Everything in *Casting spends the preparation* above
holds unchanged: the spell stays in its slot, used up, and a long rest is what puts it back. The
half is a price on top of that and not a replacement for it — a cast in a fight costs a card, a
half and the preparation, and a cast in a corridor costs the preparation.

**A reaction spell is excused the half, and nothing else.**  **[RULED 2026-12-05]**

It costs no **half**, because it was never in your hand to play: it fires on a trigger, and a
trigger is not a turn. It still costs **the card, its 1 stamina and the preparation**, the same as any
other cast.

> **The excuse used to cover all three prices and the argument only reaches one.** *A trigger is not
> a turn* is about the **half** — the two-halves turn is the thing a trigger sits outside. The card
> and the point of stamina have nothing to do with whose turn it is, and a **card** reaction already
> pays exactly that way: the card, not the half, because a reaction is the cheap way out of an
> expensive card (section 3). So a reaction cast was the one effect in the game that arrived for
> nothing, in a game whose rule is that an effect is a card you played.
>
> **Any card in your hand pays for it**: **the card is the act while the spell is the quality of the
> answer**. A ward clears what it was prepared for, and it costs you the card like every other
> reaction.
>
> **A caster holding nothing has no wards**, which is the same rule from the other side: no card in
> your hand is dead, and no card in your hand is also no answer. It is also what hands the player
> back the one control an automatic reaction relies on — *turn the card sideways and it is never
> offered* — which a free reaction spell never had.
>
> The timing is still tested by the **printed timing** rather than by whose turn it is: an ordinary
> spell cast on the enemy's turn would be a free half, one turn over.

**What the card half adds, and the one rule about it: a ✦ Cast half can make a spell better and
never different.**

- a printed **modifier** adds to the spell's own, so *Cast +1* is one more point of whatever the
  formula deals — and **nothing at all** to a formula that deals no damage;
- a printed **range** is a floor and not a replacement: whichever reaches further wins, so a card
  that reaches 6 lengthens a touch spell and does not shorten a bolt that already flies 8;
- **straight-through** — armour, Block or cover — is added if the card has it and the spell does
  not;
- and **nothing else**. A card cannot turn a bolt into a blast, point a miracle at somebody else,
  or hang its own condition on the spell's effect. What a card wants beyond this it prints as a
  **second step on the same half**, where it resolves beside the cast and reads as its own line.

> **Why this was ruled.** The 2026-11-24 ruling above bounded the **day** and left the **round**
> untouched: slots say how many spells you get between sleeps, and nothing said how many you get in
> a turn. A caster took two card halves *and* a cast while everyone else took two halves, and four
> slots could all go in round one on top of them.
>
> And the costs the game charges for a turn did not reach a caster at all. **Dazed** takes your
> secondary half; a cast had no half, so Dazed took nothing from it. The same was true of anything
> else that will ever be written to cost a half.
>
> **What made it possible to rule, and what made it necessary to build.** On the day this was
> written there were **25 ✦ Cast steps in the whole game and not one of them was on a card**: 18
> spell effects, 5 signature effects, two `+1 to Cast` bonuses and one goblin shaman's intent —
> against 87 Strikes, 86 Moves and 20 Readies, every one of them a card half. The verb had an icon,
> a reach and a resolver, and **none of the 234 cards could reach it.** So a cast cost no half
> because there was no half to spend, not because anybody had decided a caster should act three
> times a turn.
>
> That is also why this ruling arrived with two **card pools**: Way of Mind and Way of Faith
> delivered the thirteen schools and the twelve gods as *spells* and had no cards at all, so a
> magician's action deck was the starter Warrior's sixteen and the common pool's six — every one of
> them a fighter's card. The trunk said so out loud: a scholar's guaranteed card was **Measure**, a
> Strike +1. See [way-cards.md](way-cards.md) §3.1, §3.4 and §3.5.

#### A ritual is continuous work

**A ritual is a continuous staged challenge outside combat.** Open a ritual spell, a recipe or a grimoire page, or find the ritual on the Table Board’s Challenge tab. Select the reader, participants, subject and supplies. **A bag of Ritual Supplies is spent as the working begins and stands in for every implement and ingredient the group lacks**, except a ward. A recipe takes no preparation slot. Use the stages printed in that particular book. Different versions of a spell share its recovery time.

Each stage has a goal and an opposition deck. Explain your method and play a primary or a secondary half of an approach card. You may add the other half from a second card, or accept one half offered by a participant. **Ritual Magic adds 1 to every ritual check you lead**, including a dance or a craft. Invoke a relevant tag such as Performance or Demonic Lore for advantage. Knowing the language lets you read or speak it.

Before committing, everyone pays one **rest token** per missed sleep. On a strenuous step the lead or the whole group pays one extra rest token, as printed. Spend ingredients now. Keep implements. Give offerings only on success. A retry costs another test, with those mandatory costs already paid. Nobody rests during the work. Interruption loses the time and costs already spent.

A win advances one stage. A Critical also earns a benefit. On an ordinary failure the lead may spend one rest token to add 2 after the draw. If that reaches a difficulty, the result is a **Partial**: the stage succeeds and the GM may draw a Ritual Twist. **A kept Fate Miss always fails.** Count an unpaid failure or Miss against the whole recipe. Exceeding the allowance ends the attempt. Otherwise retry that stage. A ward protects one named attempt at that site and cancels its first matching Twist.

See [Rituals and conjuration](rituals-v0.4.md) and [Recipe Challenges](#recipe-challenges).

> **[CLOSED 2026-11-27] A caster's deck was not dense enough in ✦ Cast, and now there is a deck
> for it.** A fighter has a Strike in hand almost always — 9 of the Warrior's 16 cards print one,
> so a hand of five misses about once in two hundred. A caster got one guaranteed Cast on the trunk
> and bought the rest a node at a time, which is a hand of five with nothing to do with it.
>
> The fix is the **“Caster” starter deck** ([starter-cards.md](starter-cards.md)): sixteen
> cards, nine of them ✦ Cast, built to the Warrior's budget field by field so that the only
> things that differ are the chassis — Strike halves to Cast halves, and the game's first
> **Burn** card.
>
> **One sentence in this note was wrong when it was written**: *there is one starter deck and it is
> the Warrior's*. There were two. The **“Shade”** deck has existed since 2026-11-07,
> measured over 3000 fights at −3.4 points of win rate, and this note was written without
> checking. The caster deck is the third.
>
> **No routine deals it**, which is the decision the Shade deck already carries: choosing a chassis
> is character creation, and §12 defers that until after the first playtest. A GM running a
> caster from level 1 hands out this deck in place of the Warrior's.
>
> **[MEASURED 2026-11-28] And it is worth +2.0 points of win rate against the Warrior's deck, with
> a spread of seventy.** The simulator can cast, so the deck has a number
> ([../sim/analysis-2026-11-28.md](../sim/analysis-2026-11-28.md)): 3000 fights a cell under the
> stamina rule, **+13.3** against five spears, **+43.2** against six, **+25.0** against archers, and
> **−38.8** and **−32.6** against two brutes and against armour. A Fire Wand casts for 2 and armour comes off
> every hit, and this deck prints no ⚔ Strike to fall back on — so it is the best of the three
> chassis against numbers and the worst of the three against anything wearing a coat.
>
> **A GM handing out this deck hands out an implement with it.** Nine ✦ Cast halves with no
> implement and nothing prepared wins **0 of 3000** fights, which is the same thing a Warrior deck
> with no weapon does. That is what *in place of the Warrior's* means in full: the deck and the
> hands are one object.

#### Two kinds of casting

✦ Cast comes from two different places, and they ask for different things.

| | **The item's Cast line** | **A prepared spell** |
|---|---|---|
| Where the magic is | in the object | in your head |
| Examples | Staff of Healing, Fire Wand, a holy symbol, a scroll | whatever you prepared this morning |
| Needs | the item **in hand** — which is just the slot rule | a **free hand**, and speech |
| Limited by | what you are carrying | your spell slots |
| Costs | the ✦ Cast half | the ✦ Cast half, **and** the preparation |
| Repeatable | yes, as often as you draw a Cast half | **no** — once, until a long rest |

**Both arrive through the same icon**, which is the point of this table being two columns rather
than two rules: a ✦ Cast half asks *which* when you have both, and the answer is the one decision
a caster holding a wand actually makes. The staff is reliable and repeatable; what is in your head
is better and is gone when you have used it.

A **free hand** means an **empty** one. You gesture with it, and you cannot gesture holding a sword in
one hand and a shield in the other. An implement does not count — a staff in both hands is casting
*its own* magic, not leaving you a hand for yours.

> | In your hands | Item Cast | Prepared spells |
> |---|---|---|
> | Staff of Healing (2) | yes — Heal 3 | **no** |
> | Fire Wand (1) + free | yes — Blast 1 | yes |
> | Sword + shield | — | **no** |
> | Sword + free hand | — | yes |

So the staff and the wand are not two spellings of the same thing. **The staff is a better item and a
worse hand**: it casts reliably without preparing anything, and it costs you your whole repertoire
while you hold it. The wand leaves a hand open. And a shield costs a caster nothing until they also
want a weapon — that is the decision the rule exists to create.

**Speech** is what **Silenced** already takes away (section 7). It blocks ✦ Cast wherever the magic
came from, because a wand has a command word too; gags, water and held breath hang off the same hook.

**Who is excused, and it is a short list.**  **[2026-11-16]** Two rings set the free hand aside, the
*Ring of the Open Hand* and the *Ring of Open Hands*, and so does **Vax**, whose holy symbol is the
club already in your fist. Two titles set it aside as their **Tactic**: the **Half-mage**, whose one
trick is cast with a blade in the other hand, and **Tattoo Magic**, which is also the only thing in
the game that **Silenced** does not stop, because a tattoo is neither held nor spoken. Every one of
those is a flag the engine reads rather than a line a table has to remember
([leveling.md](leveling.md) §4, *A rule set aside*).

Note what being excused is **not**. A tattoo mage with Silenced on them still has it: it still ticks
down, it still answers a dispel, and anything else ever hung on that hook still happens. The
condition blocks nothing for them, which is a narrower thing than not having it.

#### Reaction spells, and the one that counters  **[BUILT 2026-11-07]**

A prepared spell may be a **reaction**. It costs no half, because it was never in your hand to play
— it is in your head, and it fires on a trigger the way a card's ⚡ row does. It does cost **a card
and the preparation**: see *A reaction spell is excused the half, and nothing else* above. A miracle
already works this way, and it is a counter in everything but its name: *The Silent Hour* (The Grey,
strength 2), *"Reaction, adjacent only: an enemy's action does not happen."*

Which answers the question a Way of Mind player will ask first. **Can a spell be countered?** It
already can: **Ward Magic** is a school of eleven formulas built around reactions, two of them
answering a Cast — *Unmake* and *The Mirror* ([way-cards.md](way-cards.md) §3.4). *Unmake* stops a ✦ Cast you have
survived before, *The Mirror* turns one back on its own caster, *The Standing Ward* stops every Cast
on the field including yours, and the title feature *The Standing Guard* makes the first ward
against a Cast each round free: **no card and no stamina**, though it still spends its
preparation. **[RULED 2026-12-25]** It used to grant *an extra reaction each round*, which gave
nothing, because a character has no reactions to count.

- **Never a drawn card** — which is about **where a counter lives**, not about what it costs.
  Simulation settled this for dispels and the reasoning transfers whole: a one-of-sixteen card is in
  hand 31% of turns and must coincide with its trigger, so it is played **0.22 times a fight at
  best** ([../sim/](../sim/)). A counter that is usually not in your hand is not a counter — and
  Ward Magic is the school that finding vindicated. **[2026-12-05]** The counter still lives in the
  book and is there every fight; what it spends is **any** card rather than one named card, so the
  0.22 arithmetic never applies to it. *That* was the finding — one card in sixteen — and paying a
  price out of a full hand is a different question from holding the one card that is the answer.
- **The trigger is the last on section 3's list and the only one it gets.** That list stays short
  because an automatic reaction has to be decidable without asking you, and this one is: every gate Ward
  Magic prints is knowable **before anything is drawn** — whether you have survived this Cast
  before, whether it is aimed at you, or no gate at all.
- **Two that could both answer: the higher **priority** goes first.**  **[BUILT 2026-12-05]** Every
  reaction spell carries a number, printed on its slate, and they are **unique** — so when *Unmake*
  and *The Mirror* are both prepared and an enemy casts, which one answers is a rule rather than an
  accident of which you learned first. **One card apiece**, so a caster fires as many wards as they
  have cards to pay with.
- **And the ordering rule is per trigger, because each trigger selects for something different.**
  **[RE-SCORED 2026-12-06]** A Cast is ordered **narrower gate first**: *Unmake* wants a Cast you
  have survived before and goes ahead of *The Mirror*, which wants only that it was aimed at you
  and does more — so the conditional answer is spent and the general one is still there for the
  next cast. A **mend** is not: it is only ever offered when an ally is about to be **dropped**,
  because that is the one half of *does this stop a Wound or stop you being dropped* that the event
  can be. At that moment the question is not which gate is narrower but **which spell answers the
  thing that is happening**, and only one of the five does. So *Breath of the Spirit* leads, then
  *Turn Aside* — the only other one whose printed text would keep the body up — then the three that
  do something else, however well they do it.

> **The five were scored the other way round for a day, and the mistake is worth keeping.** They
> were ordered by narrowness, which is the Cast's rule applied where it does not belong: it put the
> spell that fires least often at the top and the only answer to a dying ally at the bottom. A
> general rule copied from the trigger next door is the easiest wrong thing to write, and the
> symptom was invisible until each spell ran its **own** effect instead of adding a number to
> Health.
- **A ward can be held back**, which is the control a card reaction has always had. Turning a card
  sideways means *never offer this*; a prepared spell had nothing of the kind, and un-preparing one
  costs a long rest to undo. **Held back** is the sideways card for a thing that is not a card:
  free, reversible at any time, and shown on the slate so a ward that will not answer cannot be
  mistaken for one that will.

#### A failed saving throw can be answered  **[BUILT 2026-12-06]**

A **saving throw** is the one roll nobody chooses to make: something is landing on you and the only
question is whether it sticks. Until today a failed one could be answered against a **trap**, where
what you failed is damage, and against nothing else — so a character could be Halted for a whole
turn holding five cards and spend none of them.

- **No card braces it.**  **[RULED 2026-12-11]** From 2026-12-05 any card could turn the Fail into
  a Partial. There is no Brace now, so a failed save is answered by a prepared **Endure** ward and
  by nothing else.
- **A prepared ward stops it outright.** **Ward Magic** has two: *The Cold Word* (strength 1) answers **Burning** and nothing
  else, and *It Does Not Take* (strength 3) answers whatever came. A ward that names a condition is
  cheap because it is useless nine times in ten; one that names none is dear for the same reason in
  reverse.
- **The ward is spent like every other reaction** — a card out of your hand, its point of stamina,
  and the preparation drained until a long rest.

> **What makes a condition worth a card is the same two events as a blow.**  **[RULED 2026-12-06]**
>
> Reactions resolve by themselves, so there has to be a policy, and the one the game already has is
> *does this stop a Wound or stop you being dropped*. A condition is neither of those on its face,
> so it is measured into them:
>
> - **A turn.** A condition that takes your turn is worth answering, and one that takes a half is
>   worth answering when it takes two of them. *Halted* is a turn by itself; *Dazed (4)* is two
>   halves and a ward gives both back. **Anything less is a scratch** — the same thing the damage
>   half says about two points.
> - **A Wound's worth.** A condition that ticks is a Wound paid in instalments: *Burning 3* for two
>   rounds is six, and six is past the line. *Burning 1* for two rounds is two, and nobody should
>   spend a card on it.
>
> Both are read off what the condition already declares, so a new condition is priced by being
> written rather than by anything being added here. And both measure **the difference the reaction
> makes**, not the condition — which is what stops a card being spent to turn Dazed (2) into
> Dazed (1).
- **And the price is measured: it is real, and it is small.**  **[MEASURED 2026-12-06]** One of
  the reaction spells can be simulated — *The Close Work*, the `deflect`, because the others
  need a party or an enemy caster that the simulator has neither of
  ([../sim/analysis-2026-12-06.md](../sim/analysis-2026-12-06.md)). Against five goblin spears the
  formula is worth **+21 points of win rate** and the whole price is **2.3** of them — a tenth of
  what the strongest of the nine buys. A second card costs another 1.2, so the dial measures
  something rather than nothing.
- **And the price is the card, which is one thing and not two.**  **[RULED 2026-12-06]** The spell
  charges **no stamina**. A card played costs a point of stamina, one per card, and a reaction is a
  card played — so the stamina is the card's, the same point a Block or a Parry costs, and the only
  thing the spell itself spends is **the preparation**. Separating the two in the simulator is an
  isolate and not a pair of rules, and what it shows is worth knowing: of the 2.3 points that card
  costs you, **1.7 is its stamina and 0.7 is the card**. The stamina is dearer because it is the
  resource every *other* reaction already spends — a Block, a Parry and a Counter each cost one, so
  the point is paid again every time a later blow finds you one short.

> **[MEASURED 2026-12-06] The gate, not the price, is what makes a reaction spell worth
> preparing — and it is a far bigger lever.**
>
> The same ward at the same price is worth **+1.3 points against three goblin spears and +19
> against five**. Against three it fires **once every seven fights**, because a spear against
> Leather is two points and a reaction is offered when a blow would **Wound or drop** you. The
> published encounter is the one field where a reaction spell does almost nothing, which is worth
> knowing before reading a ward's price and concluding it is not worth a slot.
>
> This is true of every reaction in the game and not only of a prepared one: *does this stop a
> Wound or stop you being dropped* is the whole doctrine (section 3), and against small enemies it
> is a door that rarely opens. It is also the right way round — a reaction that answered every
> scratch would spend your hand on nothing — but the consequence is that a reaction's worth is a
> property of **who you are fighting** rather than of the reaction.
> **[RULED 2026-12-05] A Cast has no threshold, and the formula's own gate is the policy.**
>
> Every other reaction is decided by one question — *does this stop a Wound or stop you being
> dropped* — which is two events the rules name and a number the engine can read **after** the fate
> draw. A Cast offers neither: nothing has been drawn, and what the spell is about to do is not a
> number yet. There is no honest global threshold to write, and a tuned one is the thing that rule
> exists to avoid.
>
> So **the printed gate is the whole gate** — a Cast you have survived before, a Cast aimed at you,
> or none — and when two wards could both answer, **priority** decides which (above). The same is
> true of a **failed check**: what a stumble cost is the table's business and not a number, so a
> pact answers the first one it can and *once per pact per fight* is the price. Both are the content
> deciding where the engine cannot, which is the right way round.

- **The gate is per formula, not one global threshold.** Every other reaction resolves *after* the
  fate draw, which is what makes *stops a Wound or stops you being dropped* a number at all. A
  counter must fire **before** the draw or it is not countering, it is reducing — so it cannot use
  that threshold, and Ward Magic's answer is to print a condition on each formula instead. Any new
  Cast-answering spell owes the same: a gate that can be read off the table with nothing drawn.

**And the Cast trigger has no order, which the hit and the arrival do.** A hit resolves redirection before
reduction, and an arrival resolves every Counter, then every Sidestep, then one Heckle (section 3).
One ward still answers one Cast — but *several characters may each answer the same trigger*, and two warders
in one party can both reach for it. **Prevention outranks redirection**: a Cast that does not
resolve has nothing left to aim anywhere, so *Unmake* and *The Standing Ward* resolve before *The
Mirror*. If an ally unmakes it, your Mirror is unspent — the same courtesy the redirection step
already pays on a hit.

### Carrying

Slots govern what you can **use**. Weight governs what you can **haul**.

Your **limit** is **40 kg**, counting everything on you: equipped items, belt, pack and loot.
**Features can raise it** — like *Tough* and *Quick* these are flat traits rather than bonuses to an
action, so they are **not** bonus-grouped (section 5).

| Load | | Effect |
|---|---|---|
| Up to your limit | **Unburdened** | — |
| Over it, up to half again your limit (41–60 kg at the base 40) | **Burdened** | **Slowed**, and disadvantage on 🌀 Agility and 🌑 Shadow checks |
| Over half again, up to double your limit (61–80 kg at 40) | **Overloaded** | Burdened, **and −2 maximum stamina** for as long as the load is on your back |
| Over double your limit (81 kg + at 40) | — | You can't pick it up. Make two trips. |

Neither state has a duration: both last until you drop enough weight. You can shed a load at any
time, including as a free part of your turn — dropping things is never an action.

**Burdened** lands on moving and sneaking, because laden you are slow, noisy and clumsy. Might is
untouched, since a load doesn't make you weak, and Strike is untouched, so a hauling party is never
helpless — just easy to catch.

> **[MEASURED] Burdened is the most expensive state in the game**, by a factor of two over anything
> else measured ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §13). Against a mixed
> group it costs **81.7 points** of win rate in Mail and **68.6** in Plate. The reason is arithmetic
> rather than subtle: Slowed **halves** a printed Move, the starter deck's Moves are 1, 2 and 3, and
> halving turns every **Move 1 into a Move 0** — so a burdened hero cannot close on an archer at
> all. "Just easy to catch" is an understatement; against anything with reach it is fatal.
>
> **And Overloaded costs something on top.**  **[MEASURED 2026-12-12]** October measured it at
> nothing (31.4% against 34.4%), when the price was two cards nobody played. At **2 stamina** the
> second rung costs **−8.5** in Mail and **−3.1** in Plate against four spears, and nothing only where
> Burdened has already lost ([../sim/analysis-2026-12-12.md](../sim/analysis-2026-12-12.md) §1).
> **The first rung is still most of the price**, and the second is a real one.

**Overloaded takes 2 off your maximum stamina**, for as long as the load is on your back.  **[RULED 2026-11-12]**

- **It always said *stamina*** and used to charge it in cards, because the deck was the stamina.
  Now that they are two things, the sentence charges the one it names.
- **[MEASURED 2026-11-12]** Two cards set aside as Spent is worth **−0.1 / −0.2 / +0.8 / −0.5** —
  nothing at all, because a card nobody played costs nothing. Two stamina off fourteen is
  **−2.0 / −5.7 / −10.2 / −8.3**, against the old reading's measured −2.3 / −6.5 / −11.2 / −8.5. The
  number did not move; only the currency did.
  ([../sim/analysis-2026-11-12.md](../sim/analysis-2026-11-12.md) §5.)
- **Nothing is chosen and nothing is taken from a pile**, and both of those used to need saying.
  While the cost was cards it mattered *which* cards and *where from*: picking them would have let
  you shed your dead ones, which is a reward for being overloaded rather than a price, and a load
  taken up mid-fight had to come off the draw pile and then the hand. **A stamina cost has neither
  question.** It is two off the ceiling while the weight is on you and back when you put it down,
  so there is no pile to take from and nothing to choose.
- Two is a measured number, not a guess. In simulation two random cards off a 16-card deck cost
  **7.5 points of win rate in a hard fight and 2.5 in a moderate one**; three starts taking the
  fight away. That difficulty-scaling is the point — hauling loot through a quiet dungeon is nearly free,
  hauling it into a real fight is a coin flip. See
  [../sim/analysis-2026-10-27.md](../sim/analysis-2026-10-27.md).

> **[CLOSED 2026-11-28] Three places charged the old currency, and the engine was not one of
> them.** This ruling has said **2 stamina** since 2026-11-12, and §4's carry table, §8's condition
> summary and two of this ruling's own bullets still charged **2 random cards** — so a reader met
> the retired version twice before reaching the live one, and the ruling carried an explanation of
> a mechanism it had replaced.
>
> **It was recorded as a decision for a day and it was not one.** `data/actors.mjs` does
> `stamina.max -= overloadedStamina`, `config.mjs` sets that to **2**, and **nothing anywhere in
> the system Spends a card for being Overloaded**. The engine, the ruling and the measurement all
> said stamina; only the prose disagreed, so this was three stale cells rather than a choice about
> the price. All three now say what the engine does, and a check holds the three of them together.
>
> Found while writing a title's play note for the **Ironclad**, the one build that is Overloaded on
> purpose — the note had repeated the stale version in good faith.
>
> **[CLOSED, found 2026-12-11]** `combat_sim.py` now defaults `stamina` to `DEFAULTS['stamina']`,
> which is 14, so the simulator plays the ruled game unless a scenario asks otherwise. The note as it
> stood:
>
> **[OPEN] The simulator still plays the pre-ruling game by default**, and that is a real decision
> rather than a stale cell. `sim/combat_sim.py` has `stamina = 0`, which means *the deck is the
> stamina* and Overloaded spends two cards; the figures above say that costs about **nothing** where
> two stamina costs **−2.0 to −10.2**. Turning the default on would move every number the file has
> published, so it is worth doing deliberately and re-measuring rather than as a side effect of
> tidying this ruling.

### Weights

- Item slates give a weight in **whole kilograms**. Anything under a kilo counts as **0** on its own —
  bundle them and the bundle gets a weight: a quiver, a roll of picks, a purse.
- **Coins:** 100 gold weighs 1 kg. Pocket money is free; a chest of treasure is a problem.
- **A person** weighs 70–90 kg. Carrying a fallen ally therefore means dropping your own kit first,
  and still leaves you Overloaded; a heavier one takes two to carry. That is intended: getting
  someone out should cost something.

Weight and the **Heavy** / **Medium** / **Light** tags measure different things and shouldn't be confused:

| | What it measures | Read by |
|---|---|---|
| **Weight (kg)** | What the thing costs to haul | The carry limit |
| **Heavy / Medium / Light tags** | How the thing handles when wielded | Features like *Strong*, and every **extended group** (section 5) |

A Heavy weapon usually weighs more, but the tag is about swinging it, not carrying it.

> A full kit of adventuring gear comes to roughly 10 kg, so 40 kg is not a constraint on how you
> equip a character. It is a constraint on **loot**: what you can carry out of the dungeon, how much
> ore the caravan takes, whether you can drag an unconscious ally. Set the weights of treasure and
> cargo with that in mind — they are what the rule is for.

### Readying in and out of a fight

**Ready** is a special action. You can only Ready by playing a card half that shows the **Ready icon**. The icon can be on either the primary or the secondary half. What one Ready buys is in *What a Ready does* (section 4).

**Outside combat, equipping is free.** Rearrange your slots as often as you like between fights, and
start a combat with whatever you were carrying. Ready exists because doing it **under pressure** costs
you a card half — not because buckling on a shield is hard.

**In a check or a challenge it is free as well.**  **[RULED 2026-12-25]** Getting out the rope or
the lockpicks is part of the method you describe, and it costs no card and no Focus of its own. The
GM may still say that something buried in your pack is out of reach for this attempt.

When you build a deck, include enough Ready cards for the character's style. A weapon-swapper needs more of them than a sword-and-board fighter.

---

### Active abilities and recharge

Most of what a slate gives you is **passive**: it is simply true. *Tough* raises your max Health,
*Strong* adds a point of damage with Heavy items, a Longsword strikes for 3. Nothing to track, and
nothing to remember to use.

An **active** ability is one you choose to use, and it doesn't work every time.

> **Drain** — using the ability turns the slate **sideways**. It gives nothing more until its
> **recharge** comes round. Every slate with an active ability prints its recharge, next to the
> ⟳ **Charging** icon.

A recharge is either a **count of turns** or a **boundary**:

| ⟳ | Comes back |
|---|---|
| **1** | At the start of your next turn |
| **2, 3, …** | After that many of your turns |
| **Combat** | When the combat ends |
| **Short rest** | On a short rest — and so costs a rest token |
| **Long rest** | On a long rest |

**Counting turns** works exactly like a condition's duration: the number ticks down by 1 at the start
of each of **your own** turns, and at 0 the slate turns upright again. It runs in combat rounds, the
one place the game counts turns: a check or a challenge outside a fight has none.

**Outside a fight, a turn-counted ability is simply ready**, and every one still sideways turns upright
when the fight ends. Nobody is counting turns
while the party walks down a corridor, and a two-turn cooldown was never meant to budget a day. That
is the division: **turns pace a fight, rests budget a day.** If an ability needs limiting outside
combat, give it a rest recharge instead.

- **Turn the slate sideways; don't flip it.** A slate's back carries its description, so flipping
  already means "let me read this", not "I used it".
- **One active ability per slate**, or a sideways slate is ambiguous. If you want two, that's two
  slates.
- **Consumables don't recharge at all.** A Healing Potion is gone when you drink it — the far end of
  the same scale.

Short counts are for the rhythm of a fight — a weapon trick you can lean on every second or third
turn. The three boundaries are for things that should feel like a decision: once this fight, once
between rests, once a day.

#### Passive or active is the main dial for pricing a slate

| | Passive | Active |
|---|---|---|
| Size of effect | Small | Can be large |
| Tracking | None | A sideways slate |
| Examples | *Tough*, *Quick*, *Strong*, *Good Aim*, *Arcane Focus* | *Steady*, *Boots of the Long Step*, *Marked Arrowhead* |

**A big effect must be active.** If a slate would swing a fight on its own, give it a recharge. If
it's worth a point here and there, leave it passive and let the player forget it exists.

#### Recharge and bonus groups are different dials

A slate can carry both, and they limit different things:

| | Limits |
|---|---|
| **Bonus group** (section 5) | How many bonuses **stack** on one action |
| **Recharge** (here) | How **often** an ability works |

---

## 5. Resolving an action

Always in this order:

1. **Base value** – the item's line for the verb (e.g. Longsword Strike: 3 damage).
2. **Card modifier** – any bonus on the action card (e.g. *Strike +1*).
3. **Features** – permanent modifiers (e.g. Strong: +1 on Strike with *Heavy* items).
4. **Conditions** – temporary modifiers on you or the target.
5. **Fate** – draw one card from your fate deck and apply it.
6. **Target's defenses** – subtract armor, then Block (section 4). The result can't go below 0.
   A step may **ignore** either of them; see *Going through, and going round* in section 4.

### Bonus groups

**Only a bonus group caps stacking.**  **[RULED 2026-12-27]** Bonuses in different groups add, and so
does everything in no group at all: Block and armour. Advantage is not a number and stays
one advantage however many sources give it, and a halving halves once. **A condition given twice is
still one condition**: its durations add (section 7). **Penalties from different conditions add**
**[RULED 2026-12-27]**, since no group caps them: a figure on fire and poisoned takes both.

Bonuses don't stack from the same kind of source. Every slate that grants a **numeric bonus** belongs
to one of the groups below, shown as a coloured rim with the group's icon in the corner (see
[../foundry/card-layout.md](../foundry/card-layout.md)), unless a ruling says it stacks.

**A bonus with no group stacks with everything.**  **[RULED 2026-12-25]** That makes it stronger than
any grouped bonus, so going without a group is a ruling, never an omission. The ruled ones are each
*Mastery*, whose every copy adds its point ([leveling.md](leveling.md)); *Ritual Magic*, whose +1
reaches every approach of a ritual stage you lead ([specializations.md](specializations.md)); and
*Bare-Knuckle*, which sets your bare-handed Strike and so is a base value (below). Every item with a bonus has a group.

> **One action or check may take at most one bonus from each group.**

**On a check, a stage or a save an item joins the same way.**  **[RULED 2026-12-25]** Any item with an
approach line helps through its group, one item per group for the whole attempt, adding what it
prints: there is no separate *tool* or *worn gear* kind, and no cap but the group
([equipment.md](equipment.md) §7).

**Training groups a bonus in a fight only.**  **[2026-12-25]** On a check or save, practice is a
skill tag, and a tag earns advantage rather than a number (approach-cards, *Skill tags*).

| # | Group | Where the bonus comes from |
|---|---|---|
| 1 | **Body** | Your flesh |
| 2 | **Training** | Your practice |
| 3 | **Tool** | The implement in your hands, doing its job |
| 4 | **Make** | How well that thing was made or enchanted |
| 5 | **Power** | A force you channel |
| 6 | **Station** | How the world sees you |
| 7 | **Wonder** | Nothing else — it is singular |

- **An item's own Strike and Defend lines are in the Tool group**  **[RULED 2026-12-27]**: one
  action reads one weapon or one shield. Lines and bonuses are capped apart, so a weapon and a
  feature can never lock each other out of being used.
- Features that grant advantage or a flat trait (*Alert*, *Tough*, *Quick*) aren't grouped at all.
- Action cards and skill cards are never grouped.
- **Tool is what a thing does; Make is how good it is.** A lantern that gives Wits +1 in the dark is
  a Tool. A lantern of everburning silver giving a further +1 is Make.
- **Wonder is for the extraordinary, not the awkward.** No rule guards it, because rarity and the
  group cap already do: only one Wonder bonus applies to any action, however many you own. Classify
  carefully for the player's sake rather than for balance — two Wonder slates are worth less than two
  differently-grouped ones, since only one can ever contribute.

#### Extended group  **[BUILT 2026-12-27]**

A slate can let one action take **one more** from a group. It is called an **extended group**, a
feature carries it while you hold it and an item while it is in use, and it is five fields:

| Field | What it says |
|---|---|
| **Enabled** | The whole rule is off until this is ticked. |
| **Group** | Which group gets the second place: any but **Wonder**, which is singular. |
| **For** | Which actions or checks: Strike, Defend, Parry, Block, or an approach. **None picked means it does nothing** **[RULED 2026-12-27]**, so a rule meant for a check never widens a Strike by being left blank. |
| **Required tags** | One of the two things used must carry every tag listed. |
| **Prohibited tags** | Nothing used may carry any tag listed. |

Training groups a bonus in a fight only, so a Training rule for an approach does nothing, and the
sheet's sentence says so.

It is always **one** more, never two. The second thing adds what it prints: a second weapon its own
Strike line, a second shield its Defend line, a second tool its bonus. It adds only what it could have
done alone: it is in use, it reaches, and a weapon that must be loaded never joins, because one Strike
spends one shot.

**The second item has served its Strike too.**  **[RULED 2026-12-27]** A weapon serves one Strike a
turn, so a dagger that joined your primary's Strike is not there for a second Strike on the
secondary (*Off-Hand Blow*, *Weapon Swap*), as its weapon or as its partner. A **Followup** is the
exception it always was: it swings the primary's weapons again, and that is the pair, so the dagger
joins the Followup too. The same holds for a shield in a Defend. The sheet writes the rule out as a sentence, and the chat names the slate when it
applies.

| Written as | Allows | The feature, and where it is earned |
|---|---|---|
| Tool · for Strike, Parry · required *Light* · prohibited *Heavy*, *Shield* | A Medium and a Light weapon, or two Light ones, and a Parrying Dagger's parry beside a sword's | *Two Blades*, Duellist |
| Tool · for Strike · required *Light* · prohibited *Heavy*, *Medium* | Two Light weapons and nothing else, stabbed or thrown | *A Knife in Each Hand*, the Street Urchin |
| Tool · for Defend, Block · required *Shield* · prohibited *Heavy*, *Melee* | Two shields, neither a Tower Shield, and never a weapon | *Bulwark*, Guardian |
| Tool · for Lore, Wits | Two tools on one Lore or Wits check | *Master's Bench*, *A Steady Hand* |
| Tool · for Agility, Shadow | The Kit with a cloak on Shadow, or picks on the Agility half and the Kit on the Shadow half | *Light Fingers*, Thief |

**Every weapon carries a weight tag**, *Light*, *Medium* or *Heavy* ([equipment.md](equipment.md) §2),
and the validator holds it, so a rule that prohibits Medium and Heavy leaves two Light weapons.
*A Knife in Each Hand* comes from the Street Urchin, earlier than *Two Blades* and on another path:
the alley's pair first, the duellist's later.
| Station · for Presence | Two marks of station on one Presence check | *Dressed for It*, the Vintner |
| Power · for Lore | Two tokens of faith on one Lore check | *Pilgrim's Bundle*, *Pilgrimage* |

This is the same principle the fate deck already uses for advantage — two sources of advantage still
give one — applied to numbers. Bonuses have to come from **different kinds** of help: muscle and a
tool, not two kinds of muscle.

In a fight, fate is drawn for **damaging and healing actions**. Reactions use flat values (section 3).
Movement, Ready and Defend never draw fate. Checks, saves, initiative, the injury draw and the dying
draw also draw fate, each by its own rule.

**One draw per action, not per target.** An action that hits several creatures — any Area — draws fate **once** and applies the same result to everyone it hits. A Critical doubles the damage to all of them; a Miss means the whole attack does nothing.

---

## 6. Fate deck

Each character has their own 20-card fate deck:

| Card | Count | Effect |
|---|---|---|
| Miss | 1 | Action has no effect. Shuffle the fate deck after the action. |
| −2 | 1 | |
| −1 | 4 | |
| +0 | 8 | |
| +1 | 4 | |
| +2 | 1 | |
| Critical | 1 | **On an attack, draw from the critical deck** (below). **On a check or save, you succeed**, with no card needed. On a heal or any other value, double it. Shuffle the fate deck after the action. |

- **Blessed**: shuffle a temporary *Critical* into your fate deck. It is removed when drawn.

#### The critical deck  **[BUILT 2026-11-08]**

**A Critical on an attack draws one card from the critical deck, face up, and reads it out.**
Twelve cards, seven faces:

| Face | Copies | What it does |
|---|---|---|
| **Full Force** | 4 | Double the damage. |
| **The Weak Spot** | 2 | **Exposed** &mdash; their armour counts **0** until the end of your next turn. Not doubled, and not this hit. |
| **Thrown Off** | 2 | **Off-Balance** &mdash; their own Block counts **0** until the end of your next turn, and it is an opening. Not doubled, and not this hit. |
| **Stopped Cold** | 1 | **Halted** &mdash; their next turn does not happen. Not doubled. |
| **The Armour Gives** | 1 | **Corrode 1** &mdash; their armour is a point worse until it is repaired. Permanent. Not doubled. |
| **The Weapon Gives** | 1 | **Blunt 1** &mdash; their weapon strikes for a point less until it is repaired. Permanent. Not doubled. |
| **Twice Over** | 1 | Draw two **others** and take both. |

> **The last two are the only faces that do not wear off**, which is why the deck grew by two rather
> than being re-cut, and why they are one copy each. Everything else here is spent by the end of the
> round after it; a critical that leaves a mark on the gear is a different kind of memorable. They
> take nothing below 0 and destroy nothing &mdash; see *Damage that costs you gear* in &sect;8, and
> note that **Reaver's Edge** has corroded on a Critical since long before this deck existed, which
> is where the idea comes from.
>
> **[MEASURED 2026-11-09] One copy each is about once every thirteen fights, which is the right
> rate for a permanent loss.** Per fight, against the hero, 2500 fights a cell:
>
> | | 3 spears | 5 spears | 2 spear 2 bow |
> |---|---|---|---|
> | *The Armour Gives*, armour 1 | 0.025 | 0.062 | 0.066 |
> | *The Armour Gives*, armour 4 | 0.023 | 0.081 | 0.073 |
> | *The Weapon Gives*, armour 1 | 0.028 | 0.061 | 0.063 |
> | *The Weapon Gives*, armour 4 | 0.022 | 0.067 | 0.076 |
>
> So a hero in the hardest published encounter loses a point of armour to this about **once in
> twelve fights**, and a point off their weapon about as often. That is an **event**, not an
> attrition tax: it is remembered, it sends somebody to a smith, and it does not quietly grind a
> party's gear down over a campaign. The rate is a property of one copy in twelve on a 5% draw, so
> a second copy of either would double it &mdash; which is the argument for leaving them at one.

**The draw decides the damage; the condition lands after it.** The doubling is settled before
armour and Block are read, because that is what the face changes about *this* blow. The condition
is applied once the damage is done, so **the hit that found the gap still meets the armour the
target is wearing** &mdash; the gap is what the *next* attack walks through.

> **[CHANGED 2026-11-09] It used to land before the armour read**, which made *The Weak Spot* take
> the armour off the very hit that found it: the face gave up its doubling and collected the whole
> benefit immediately, on one target, once. That made this deck **the only thing in the game that
> applied a condition before its own damage** &mdash; the tray applies a step's printed condition
> after the attack resolves, and ammunition's lands at the bottom of `resolveAttack` &mdash; so it
> was an exception nobody had argued for.
>
> The face is a **trade** now instead of a discount: give up the double, and your next attack on
> that target meets nothing. That is only worth drawing because of the other half of the same
> change &mdash; `duration: 1` reaching the creator's own next turn (&sect;7). Under the old clock
> the condition expired before the attacker could use it and the face was a gift to whoever moved
> next.

**One draw per action**, like the fate draw it hangs off: an Area attack that crits draws once and
every target gets the same answer. The conditions land on the first target.

**It has no back and never will.** It is turned face up the instant it is drawn and read aloud, so
it is never face down in front of anybody &mdash; the same reason a hand, a discard and a Spent pile
have none. A back for it would be a picture nobody would ever see.

**Attacks only.** A Critical on a heal simply doubles, as before. On a check or a save a Critical
succeeds and earns a benefit ([players-handbook.md](players-handbook.md) §3). This deck is about what
a critical *hit* did to a body; a Lore check that drew *Thrown Off* would be a deck reaching
somewhere it has no business.

**Both sides draw from it.** One deck for the table, not two tunings of one rule &mdash; and that is
what the measurement below is about.

> **[MEASURED 2026-11-09, and the whole table was re-taken] Exposed beats doubling exactly when
> the armour is larger than the printed damage &mdash; but it beats it on the NEXT attack now, not
> on the hit that drew it.**
>
> The arithmetic that built this deck is unchanged and no longer applies where it was pointed.
> Doubling adds the printed damage; taking armour to 0 adds **the armour**. A goblin spear prints 3,
> so against Plate doubling gets 6&minus;4 = 2 through where armour-0 would have got the full 3 —
> which is why rung 4 was the rung this deck was built to fix. With the condition landing after the
> damage, that 3 is no longer collected by the blow that found the gap: it is collected by whatever
> attacks next, and only if something does.
>
> Both halves of the 2026-11-09 timing change are in these numbers, so **the baseline moved too**.
> The goblins' own conditions now reach their next turn as well: *Dirty Trick* is worth more than it
> was, and the unarmoured hero against two spears and two bows went from 34.8 to **31.4** before any
> deck is drawn. A table that only re-took the deck rows would have credited that to the deck.
>
> 2500 fights a cell, over the **twelve**-card deck, with **both sides drawing it**:
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow |
> |---|---|---|---|---|
> | **armour 1** | | | | |
> | *before the deck* | 98.1 | 88.4 | 61.9 | 31.4 |
> | **as written (either/or)** | **98.6** | **89.8** | **66.2** | **31.8** |
> | *effect rides along* | 97.5 | 85.1 | 60.6 | 28.4 |
> | **armour 3** | | | | |
> | *before the deck* | 99.9 | 99.0 | 94.4 | 90.6 |
> | **as written** | 99.9 | 98.7 | 94.4 | 90.0 |
> | *rides along* | 99.8 | 97.6 | **89.5** | **86.1** |
> | **armour 4** | | | | |
> | *before the deck* | 100.0 | 99.6 | 97.1 | 96.2 |
> | **as written** | 100.0 | 99.4 | 96.8 | 94.5 |
> | *rides along* | 99.9 | 99.0 | 95.8 | **91.7** |
>
> **Read the deltas, not the rows.** As written the deck is worth **+0.5 / +1.4 / +4.3 / +0.4** to
> the hero at armour 1, **0.0 to &minus;0.6** at armour 3, and **0.0 to &minus;1.7** at armour 4. So
> it still tilts towards the lightly armoured character, which is the open question below &mdash;
> but the 5-spear figure at armour 1 was **+6.8** before the ordering changed, and the archer
> encounter has come almost all the way back, from +1.9 to +0.4.
>
> **And rides-along is plainly the monsters' deck**, which it was not when this table was first
> taken. Every face doubling *as well as* carrying its effect costs the hero 4.9 points at armour 3
> and 4.5 at armour 4 against two spears and two bows &mdash; worse than drawing no deck at all at
> every rung. The dial stays, because the question is a weighting; the answer it gives has changed
> sign.
>
> > **[2026-11-09] And this table says something it could not say before: the hero draws too.** For
> > as long as this deck has existed the simulator gave a hero's Critical an automatic double and
> > only ever drew a face for the goblins &mdash; so every figure published here was the deck's
> > effect on the hero as a **defender**, with its cost to them as an **attacker** unmeasured, under
> > a heading that said *both sides draw from it*. Modelling the hero's own draw is what took the
> > archer cell from +1.9 to +0.4.
> >
> > What was still not modelled was the **rider** on the hero's own draw: a goblin had no armour
> > to The Armour Gives, no Block to take and nothing in the simulator read a condition on a goblin. So
> > these figures understate what the deck **gives** the hero and are honest about what it
> > **costs** them, which is the safe direction for a number used to settle a weighting.
> >
> > **[CLOSED 2026-11-28] Two of those three have stopped being true.** A creature carries
> > armour in three of the simulator's six profiles and carries conditions now, so the hero's
> > *The Weak Spot* lands an Exposed and *The Armour Gives* corrodes — 3 of the 12 faces, where before
> > only *The Weapon Gives* did anything. The Block half stays unmodelled because it is not a gap:
> > a goblin has no Block to take. The figures above are **unchanged**, because the rows that
> > carry them are measured against goblins in rags and an Exposed on armour 0 is worth
> > nothing — which is the proportionality the condition was chosen for.
>
> **Rung 4 moves for the first time**, which no version of this deck managed while Exposed took
> only 2 off. Back then the Critical floor already let a spear through for 1 and *Exposed 2* against
> armour 4 bought exactly that same 1, so the deck was pure redundancy there. **Zeroing is what
> gets past the floor**, and that is the whole value of this change.
>
> **The either/or weighting still makes a character in Leather safer**, by up to 6.8 points against
> five spears. That has not changed and will not, because against a lightly armoured target the
> armour is small and the doubling is not: a critical that trades 3 damage away for 1 point of
> armour is a critical that got weaker. The dial is one word in the content &mdash; whether a face
> applies its effect **as well as** doubling rather than instead of it &mdash; and riding along
> restores the threat at rung 1 and is the only row that bites at rungs 3 and 4 together.
>
> Left as written, because *either/or* is the design as asked for and this is a weighting call, not
> a bug. Recorded here because the number disagrees with it at rung 1 and agrees with it at rung 4.
- **Cursed**: shuffle a temporary *Miss* into your fate deck. It is removed when drawn.
- **Wild**: not removed when drawn — it stays until you sleep — and the third special card.

#### Wild

A **Wild** is not a swing. The action **resolves at its plain value** — no bonus, no penalty, and
never a Miss — and then the table draws from the **Wild Magic deck**
([ideas.md](archive/ideas.md), *Wild magic and miscasts*), which is where the interesting part lives.

Three things make it different from the other two specials, and all three matter:

| | Miss / Critical | Wild |
|---|---|---|
| reshuffles the deck | **yes** | **no** |
| stays in the deck | one of each, always | through every reshuffle, **until you sleep** (a Flagellant's for good) |
| what it does to the value | nothing / doubles | **nothing at all** |

**It is a cost you accept, not one inflicted on you.** Wilds arrive because somebody reached for
more power than they had: **every Shadow Magic spell puts one in your deck** — the one school whose whole cost is written in this card. Not one per
formula learnt but one **per cast**, so a shadow mage's luck gets stranger the more they reach, and
a Wild stays until you have **slept** (a long rest), which is what keeps it from accumulating
forever.

#### The Wild Magic deck

Drawing a Wild sends you to the **Wild Magic deck**: twelve cards, **five good, four bad, three
both**, shared by the whole world rather than owned by a caster. One deck means the table meets the
same twelve possibilities every time, which is what makes them learnable — and it cycles, so a table
that has seen *Misfire* knows it is out of the deck for a while.

**[RULED 2026-12-14] *The action* is whatever you drew for, if it had a target.** A Wild comes out
on any draw, not only a Cast's, so *Echo*, *Misfire* and *Glare* (once printed *the Cast*) change a
Strike, a heal or a potion just as they change a spell. A misfired sword finds a friend, and a
misfired potion can close a foe's wound. On a draw with nothing targeted (initiative, a save) those
three do nothing. **Echo repeats the result** rather than drawing again: one draw, and no Wild
chained off it.

> **The slight edge to the good is deliberate, and it is not what makes Shadow Magic cheap.** A Wild
> resolves at plain value, so adding Wilds dilutes the Miss and the Critical **equally** and takes
> variance *out* of your fate deck — which means the school's price was never going to be found in an
> average. Shadow Magic costs you the ability to **predict your own turns**, and that is what
> *Misfire* (the action hits the nearest creature, ally or not) and *Backlash* are for: a tail, not
> a penalty. A mage who needs to know what will happen should learn something else.
>
> **[MEASURED 2026-12-14] And in a party, that is what it is.** A Fire Wand caster carrying one,
> two or four Wilds, with friends beside it
> ([../sim/analysis-2026-12-14b.md](../sim/analysis-2026-12-14b.md),
> [../sim/analysis-2026-12-14d.md](../sim/analysis-2026-12-14d.md)), wins as often as one carrying
> none, or a little more: **+0.9 / +1.6 / +1.1** with one Wild across parties of two, three and
> four, and **+3.9 / +4.0 / +2.5** with four. The tail is **Misfire**: one draw of it costs the
> party about **four points**, more than a Hex costs for a whole fight. **Glare** is truly both:
> its wider fire catches more foes and more friends, and the two nearly cancel (+0.2 to +0.9).
> **Echo** is the jackpot at about +6.5 a draw, and **Backlash** costs a caster about nothing.

> **A Wild does not break the `2/k` readout, and this is why.** That number is true because exactly
> one Miss and one Critical sit in the deck between reshuffles; a Wild is **not** a swing and does
> **not** reshuffle, so it joins the `k` and never the `2`. The practical effect is that a deck
> carrying Wilds is **less** swingy per draw and takes longer to come round — which is the shape of
> the bargain: a wild mage's luck is flatter, stranger, and harder to read.
- **The reshuffle on Miss and Critical is load-bearing.** It means the order of a fate deck is never
  reliable for long, which is what keeps anything that *looks at or rearranges* a fate deck — a
  divination, a feature, a blessing — from banking two good draws. You can aim one.
- **A feature can soften one weak card, and one does.** *No Worse Than That* makes your **−2**
  read as **±0**. It is granted by **Card Sense** on Way of Shade, the node that opens the
  **Gambler** — the one title whose resource is the fate deck itself. This is the whole of per-character luck so far — twenty identical cards was the
  last thing on a character sheet that could not vary — and it is the **−2** rather than the Miss
  on purpose.

> **[BUILT 2026-12-05] Why the −2 and not the Miss**, measured before it was written
> ([../sim/analysis-2026-12-05.md](../sim/analysis-2026-12-05.md)).
>
> | swapped for a plain card | 3 spears | 4 spears | 5 spears | 4 mixed |
> |---|---|---|---|---|
> | **the −2** | +0.3 | +2.8 | +4.5 | +3.1 |
> | the Miss | +0.8 | +5.1 | +8.7 | +3.7 |
>
> The −2 is a point of stamina almost row for row, which is **rung 2**; the Miss is hand-size money
> at rung 3. But the reason only one of them is printed is the paragraph above this one.
>
> **A third of what the Miss costs you is the reshuffle, not the card.** A cycle ends when the Miss
> or the Critical is drawn, so the Miss lands **7.16%** of the time where the −2 — an equally weak
> card, and not a swing card — lands **4.76%**. Take the Miss out and the deck reshuffles 9.5 times
> per 100 draws instead of 14.3, which also hands over **a third more Criticals**. One swap, three
> rules moved.
>
> **So the readout above survives.** *Exactly one Miss and one Critical sit in the deck between
> reshuffles* is still true of a softened deck: the −2 stays physically in the deck and is neither
> of them. A swapped **Miss** would make `2/k` false, and that is the sentence it would cost.
>
> **And the card is not replaced — it is read differently.** The −2 is still in your deck and still
> reshuffles nothing; what the feature changes is what it means when it turns up, which is why a
> **prune** gives it its teeth back. A fate card softened this way prints a line saying so, because
> it is the one case where the number does not follow from the card on the table.

### Advantage and disadvantage

- **Advantage:** draw **2** fate cards and use the **better** one.
- **Disadvantage:** draw **2** fate cards and use the **worse** one.
- Better/worse order: Miss < −2 < −1 < +0 < +1 < +2 < Critical.
- Both cards are discarded. If **either** card was a Miss or Critical, shuffle the fate deck after the action. Bless/Curse cards drawn this way are removed even if not used.
- **No stacking:** two sources of advantage still give one advantage.
- **Cancelling:** if you have both advantage and disadvantage, they cancel. Draw one card as normal.
- It applies to any fate draw a rule or a card grants it on: attacks and heals, checks and saves, and
  the initiative draw.

Common sources:

| Advantage | Disadvantage |
|---|---|
| Melee Strike against a Prone target | Target has cover (section 11) |
| A 🌑 Shadow check or save while Invisible | Ranged or Area attack while adjacent to an enemy (section 11) |
| Card or feature says so | Card, feature or condition says so |

### NPC fate decks

**Each NPC type has its own fate deck**, the same 20 cards. One for the goblins, one for the wolves,
one for the ogre. Every NPC of that type draws from it.

This matches how everything else about an NPC works — its action deck, its intent card, its tactics
and its gear are all per type — and it is what makes **Blessed** and **Cursed** usable against
enemies. A Cursed goblin shuffles a temporary Miss into the *goblin* deck; it has no effect on the
ogre standing beside it.

**Precision scales with importance**, which is the happy consequence. Curse one goblin in a warband
and the hex spreads to its kin, because they share a deck — a reasonable fiction, and cheap. Curse a
boss and it lands on the boss alone **only if it is the only one of its kind**, as the Queen and the
Troll King are. **[2026-12-25]** Elite is a tick on any creature, and an Elite goblin still draws
from the goblins' deck, so a curse on it reaches every goblin. The enemies
worth cursing are the ones where the curse is exact.

A typical fight has two to four types, so the GM handles two to four decks — the same number of piles
as the NPC action decks already in front of them.

### Reading a fate deck

Anything that lets a character look into a fate deck uses one keyword, the way enemy intent uses
*Foresee*:

> **Read N** — Look at the top **N** cards of one fate deck and put them back in **any order**.

| | |
|---|---|
| **Whose deck** | Any one fate deck in the fight — your own, a companion's, or an NPC *type*'s. A card or feature may narrow that, and divination does: a Divinator may **never** read their own ([specializations.md](specializations.md)). |
| **Read 1** | Looking at one card and putting it back is just looking, so the cheap version needs no keyword of its own. |
| **Who knows** | You do. Saying what you saw is a decision at the table, not a rule — but the order they go back in is **yours** either way. |
| **Short deck** | Fewer than N cards left: read what is there. |
| **No icon** | A named effect, like *Foresee*, *Taunt* and *Stabilize*. |

**The reshuffle is the fence.** A Miss or a Critical reshuffles the deck, so an order you arranged
survives only until the first swing card is drawn. You can aim **one** good draw and never bank two,
and no feature needs to say so because §6 already did.

Two consequences worth knowing before putting Read on a card:

- **Advantage draws two and uses the better**, so a Read of 2 or more sets up an advantage draw as
  well as a plain one. Against disadvantage it works in reverse — put the two worst on top of an
  enemy's deck and their advantage is spent on nothing.
- **Precision scales with importance**, the same way it does for Blessed and Cursed. Reading a goblin
  warband's deck aims one draw for whichever goblin swings next; reading a boss's deck aims it at the
  boss. The enemies worth reading are the ones where the reading is exact.

Like Foresee, Read is **worth a different amount every round**: worth most when a hard-hitting enemy
is about to act or an ally is about to spend a Spent card, and worth nothing when nobody with a stake
in it draws before the deck reshuffles.

> **[FOUND 2026-12-01, FIXED 2026-12-01] Read did nothing, and neither did the shuffle a new deck
> gets.**
>
> A deck's order, in the engine, is the `sort` number on each card: the draw takes the lowest and a
> Read redeals the numbers the cards it looked at already hold. **Measured in a running game: every
> card in every deck held the same number.** The hero's fate deck had one distinct value across
> twenty cards, the skill deck one across fifteen, a creature's intents one across eleven.
>
> So a deck had **no order at all**, and two rules were silently nothing:
>
> - **Read N arranged nothing.** Redealing one value over itself changes no order, so a player
>   paying a card to put a good draw on top got the draw they would have got anyway. Measured
>   directly: a named card moved to the front stayed where it was.
> - **A deck dealt in the order the content file is written in.** With nothing to sort by, the draw
>   fell through to the order the cards were created in — so the fate deck dealt its twenty faces
>   in the same sequence in every world, until the first reshuffle put that right by accident.
>
> **One missing line, in the less obvious of two doors.** A deck is shuffled when it is *created*,
> and the note saying why has been in the engine since 2026-11-22. A deck is also rebuilt whenever
> the world picks up a content change — and that path never shuffled. A world is created once and
> rebuilt on **every release**, so the door that was covered is the one that opens once.
>
> Both are fixed, and a deck that has somehow lost its order is given one the next time anything
> draws from it, so a world already in this state repairs itself rather than needing to be rebuilt.
>
> **And the check that should have caught it passed the whole time.** A live probe asserted that the
> three cards a Read looked at *come back in the deck's own order*, and what it actually tested was
> that their numbers were **not decreasing** — which is true of three cards that all hold the same
> number. One character, `>=` where it should have been `>`. Of all the lessons this project keeps
> relearning, that is the oldest: a check that cannot tell the broken case from the working one is
> not a check.

---

## 7. Conditions

Conditions are tokens with a number (duration). Every condition remembers **who created it**.

**Three of them carry a second number.** **Burning**, **Poisoned** and **Frozen** have an
**intensity** as well as a duration, printed in front of it — *Burning 3 (2)* is three damage a turn
for two turns. **Duration says how long; intensity says how hard.** Nothing else on the list has one,
because nothing else has a reading between a candle and a dragon, and *Dazed 3* would mean nothing
([conditions.md](conditions.md) §2). Two rules cover the second number and there are no others:

- **A Partial shortens a burn; it does not cool one.** Only the duration halves, rounding down, and
  a condition halved to 0 does not land.
- **A second application adds the durations, up to 3, and keeps the fiercer intensity.** A fresh
  application that prints more than 3 still lasts its own length; the ceiling only stops the adding.
  A candle thrown after a dragon leaves the dragon's fire burning, a little longer.
  **[CHANGED 2026-12-11]** This was *the max of each number*; the rules review (B6) made repeating a
  condition worth something without letting it run forever.

Cards, ground and auras use the same cancellation and refresh rules. Burning cancels Wet or
Frozen, and Wet or Frozen cancels Burning. The incoming condition is spent removing its opposites.
When the same condition is reapplied, its durations add as above and any supplied bonus replaces
the old one. **Ground and auras renew rather than reapply**: the zone or aura that keeps a condition
on you each round keeps the longer duration and never adds, or standing in smoke would stack it to
the ceiling every round.

> **Poisoned is the one whose scale starts at 0.** *Poisoned 0* is Dazed and nothing else — a sickness
> that slows your hands without killing you — and every rung above it adds that many damage a turn on
> top. **Poisoned N is Burning N plus Dazed**, which is why it costs one rung more than Burning does
> for the same number, and why the bottom rung exists at all: Burning has nothing to be at 0.

> **The complete list is [conditions.md](conditions.md)** — all twenty-eight with their engine keys,
> their flags, what the system actually enforces and what in the content applies each one. This
> section is the **rule**; that document is the **reference**, and the validator keeps it in step with
> the engine. Effects are repeated here because a rule you have to follow a link for is a rule nobody
> reads.

- The duration ticks down by 1 at the **end of the creator's turn**, and never on the turn it was applied. At 0 the condition is removed.
- So *Dazed (1)* from a goblin **starts when that goblin's turn ends and lasts until the end of its next one**. The victim suffers it for one of their own turns and the goblin gets one turn of it as well, which is the half that used to be missing.
- Conditions you put on yourself (e.g. Invisible from a Smoke Bomb) run to the end of your own next turn.
- Conditions with no creator (fire, poison gas, a trap) count the affected character as the creator.
- If the creator leaves combat, its conditions tick at the end of the **affected** character's turn instead.

> **[CHANGED 2026-11-09] This used to tick at the START of the creator's turn**, which read as the
> tidier rule — *it always costs the victim exactly one of their own turns* — and quietly broke every
> setup card in the game. A condition set by a creature expired before that creature acted again, so
> *setup and payoff* could only ever be paid off by a **different** creature. On the monsters' side
> that meant *Prise It Open* worked for 2 of the 24 creatures that can play it; on the players' side
> it meant the critical deck's condition faces handed their benefit to whoever moved next. Starting
> the clock at the end of the creator's turn costs the symmetry and buys the mechanic.

### Putting a condition on someone

A condition **printed on an action** says three things: which condition, for how long, and what
resists it.

```
✦ Cast · 👥 Grappled (2) · save ✊ Might 3 or 🌀 Agility 4
```

- **If the condition rides on an attack that connected, it lands with it.** No separate check: the
  goblin's *Dirty Trick* is a Strike that dazes, the Strike already drew fate, and asking for a second
  draw would slow the turn down to say the same thing twice. **[RULED 2026-12-11]** *Connected* is
  any draw but a **Miss**, even one armour takes to nothing; on a Miss the condition does not land.
  A step that prints a resist as well asks for both: the hit, then the failed save.
- **If the condition *is* the action, the target makes a saving throw.** **[RULED 2026-12-25]**
  The card prints **a number for each approach the save takes**, such as *Might 3 or Agility 4*.
  The target plays approach cards and draws Fate, and meeting either number saves
  ([approach-cards-v0.1.md](archive/approach-cards-v0.1.md)). A harder save against a condition the target
  already carries prints its own numbers too: *Might 5 or Agility 6 against Burning*. That is the
  whole resolution; a spell whose only purpose is the condition is exactly the moment a save is for.

| Result | What lands |
|---|---|
| **Success** | nothing |
| **Partial** (a token's +2 reached) | **half the duration, rounded down**, or the lesser condition. At 0 it does not land. |
| **Fail** | the full condition |
| **Critical** / **Miss** | as the results table: a Miss is a fail, a Critical a clean success |

Halving on a Partial means a short condition is shrugged off and a long one still bites, with nothing
extra to print. An action may **name a lesser condition instead** if that reads better — *Grappled (2),
or Slowed (1) on a partial.*

- **The lesser condition keeps its own duration**, which is the *(1)* in that example.
  **[CHANGED 2026-12-01]** It used to last as long as the one it replaced, so the example could not
  be written: a Partial would have given Slowed (2), costing the target exactly what failing the
  save would have. A card that prints only a name, with no number beside it, still gives the lesser
  condition for as long as the greater one would have lasted.
- **A one-round condition has no Partial unless it names one.** Half of one round is none, so a
  token spent on that save buys a clean escape. The tray says so on the step, so a GM reading a card
  can see which of the results it really has.

> **[RETIRED 2026-12-25] The measured Partial table.** It priced a Partial against passives and an
> automatic middle band. A Partial on a save now comes only from a token's +2 reaching a number,
> so a card's Partial pays only when somebody chose to spend one.

**And which opening a Partial pays.**  **[RULED 2026-12-01]** An opening is the rung below a
condition: never resisted, nothing on its own, and the payoff card reads it — which is the whole
reason §7 lets a setup be cheap. Which one is not a free choice:

- **The one the card already reads**, where it reads one, so a half-landed card sets up its own next
  swing. *Sweep the Leg* and Off Balance, *Pin the Shadow* and Marked, *Frost* and Wet — a frost
  that did not hold is water, and the next Frost or Lightning reads it.
- **Otherwise, follow the readers.** **Marked** for the social conditions (Dazed, Compelled), whose
  three payoff cards are all Shade; **Off Balance** for the physical ones (Prone, Disarmed, Stunned),
  whose three are all Strength. A setup lands where the deck that caused it can spend it.
- **Never an opening nothing reads.** An opening with no payoff card is worth exactly nothing, so
  handing one out as a Partial is a result that only looks like it paid. **Judged** was that opening
  until 2026-12-11, and it has readers now: *Follow the Verdict*, *Take the Blow* and the Church's
  *Scourge the Accused*. The suite counts the readers and refuses a Partial that pays into a zero.
- **It is not free value, and that is measured.** Off Balance zeroes Block and **no creature in the
  roster has any** (0 of 75), so a lesser opening pays through a payoff card rather than by itself.

Ten cards were given one on 2026-12-01 — nine an opening, and *The Shut Mouth* a second round to
halve, because nothing is a lesser Silenced. **Five saves still pay nothing on a Partial**: three of
them (*Roar*, *Grave Chill*, *The Driven Out*) reach every enemy in an area and print no lesser
condition yet, and two are deliberate. *Play to the Crowd*'s primary is a one-round Compelled with no lesser condition, and
its reaction asks for no save at all. The Bard's *Needle* applies Heckled, which is itself the
bottom rung, so there is no lesser version of it.

**Which approach resists** is the author's choice and should follow what the thing actually does:

| | Resists |
|---|---|
| ✊ **Might** | being held, moved or worn down — Grappled, Burning |
| 🌀 **Agility** | anything you could get out of the way of — Prone, areas |
| 👁 **Wits** | being fooled or caught out |
| 👑 **Presence** | being cowed or compelled — **Compelled** |
| 📜 **Lore** | magic you understand well enough to shed |
| 🌑 **Shadow** | not being the one it finds |

**Unconscious is never applied this way.** It means 0 Health and nothing else (section 8).

> **There is one "hold person", and only one.** **Halted** takes a whole turn away: the turn does
> not happen. Everything else in the list leaves you a turn &mdash; Dazed costs you a secondary,
> Stunned your reactions, Grappled your feet, and all three at once still leaves you a primary.
> Halted comes today from the critical deck's *Stopped Cold* and the Grey's *The Grey Hour*. A save
> applies only where the source prints one (*The Grey Hour* does; a critical hit is not saved
> against), and it always lasts one turn, because a turn where you do nothing is the dullest thing a fight can hand you.

> **Frozen at a value above your Move is not an exception to this.** You cannot cross the room, and
> you still draw a hand, play a primary and a secondary and keep every reaction — a *Move 2, then
> Strike* primary still gets the Strike. That is also what separates it from **Grappled**, which
> blocks the Move half outright.

> **Which leaves magic a problem, and the answer is the one rule worth remembering here.** Sleep,
> paralysis, petrifaction and *hold person* are what spells classically do, and all four are turn
> removal, so none of them can exist. **A fighter's conditions take away what you may *do*; a
> caster's take away what you may *choose*.** Dazed subtracts a half and Grappled subtracts your
> feet, but **Compelled** subtracts nothing at all — you draw your cards, play a primary and a
> secondary, keep your reactions, and simply do not pick the target. The turn is full and the
> decision is gone, which is both unmistakably magic and the only shape §7 permits.

| Condition | Effect |
|---|---|
| **Dazed** | You can't play a secondary. |
| **Slowed** | All Move values are halved (round down). With **Frozen** as well: **halve first, then reduce**, floor 0. |
| **Stunned** | You can't play reactions. |
| **Heckled** | You draw fate with **disadvantage**. The only condition that touches the fate deck rather than the body or the board. The Bard's *Needle* applies it, and so does every **Heckle** reaction. |
| **Invisible** | Enemies can't target you. Ends early if you Strike or Cast at an enemy. |
| **Burning** | **Burning N:** take N damage at the start of your turn. It meets neither armor nor Block. **Fire cancels water in either state:** neither Burning nor **Wet**, and neither Burning nor **Frozen**, lands on a target already carrying the other — whichever arrives second ends the first without itself landing. A wet target steams; a frozen one thaws. |
| **Frozen** | **Frozen N:** all Move values are **reduced by N**, to a minimum of 0. You still play both halves and keep your reactions. Cancels with Burning. Frost and Frost-dipped Bolt double their printed intensity against a Frozen target. Gust doubles its printed push. Shatter adds +4 damage and ends Frozen on a hit. |
| **Poisoned** | **Poisoned N:** you are **Dazed** — no secondary — **and** take N damage at the start of your turn, past armor and Block. **N may be 0**, which is the sickness with nothing behind it. Water does nothing for it. |
| **Prone** | Melee Strikes against you have advantage. Ends when its duration runs out, or sooner when you spend Move 1 to stand up; in Foundry the GM removes it when you stand. |
| **Unconscious** | At 0 Health. You cannot act or react and are Prone. Characters keep their initiative place for dying draws (section 8). |
| **Grappled** | Blocks 👣 Move (see section 10), and the ⚡ Sidestep reaction: held, you cannot step out of reach. |
| **Silenced** | Blocks ✦ Cast — you cannot speak, and casting needs speech (section 4). |
| **Disarmed** | Blocks ⇄ Ready, and ⚔ with the item it knocked away. You cannot simply draw another: Ready is the verb it takes away. You can still fight with what is left in your other hand, or with your fists. |
| **Compelled** | Your **primary** must Strike or Cast at whoever compelled you; if you cannot reach them, it must move you toward them, and if no primary can do either, you may still play a secondary. Everything else about your turn is yours. |
| **Burdened** | Over your carry limit: Slowed, and disadvantage on 🌀 Agility and 🌑 Shadow checks. No duration – it lasts until you drop weight (section 4). |
| **Overloaded** | Over half again your limit: Burdened, and **−2 maximum stamina** while the load is on you. No duration (section 4). |
| **Blessed / Cursed** | See fate deck (no duration – they last until the card is drawn). |

### Shake Off

A condition's duration can run longer than a turn, and until now nothing in the game could shorten
one. **Shake Off N** takes **N off the duration of the last condition put on you that can be shaken
off.** At 0 it ends, and what is left of N is lost: it never carries on to the next one. A card that
names a condition (*Shake Off 1, Compelled only*) reaches that one alone. **[CHANGED 2026-12-11]**
It was *one condition of your choice*; the rules review (B13) made it a rule, so a reaction and a
turn shake off the same thing.

> **A dispel pays in the number the condition already has.** It does not remove conditions, it
> *spends* their duration — so a **(1)** is shrugged away by the cheapest card and a **(3)** takes
> three efforts or one real spell. No card is ever a hard counter to a big condition, which is what
> keeps conditions worth applying at all.

That matters more than it sounds. **Conditions are where the Ways live** — half the content in
[way-cards.md](way-cards.md) applies one — so a cheap *remove any condition* would be an attack on
half the game, and every condition printed after it would have to be priced against the assumption
that somebody holds the answer. Spending duration has no such effect: it is a trade of a half for a
turn, which is roughly even, and it stays even however strong the condition is.

**What may be shaken off, and what may not:**

> **You can shake off what is being *done* to you. You cannot shake off what is simply *true* of
> you.**

| | Shake Off |
|---|---|
| every timed **hindrance** — every condition with a duration that is neither an opening nor a boon, such as Dazed, Slowed, Grappled, Burning, Poisoned or Exposed. [conditions.md](conditions.md) §9.1 lists them all | **yes** |
| the **boons** — Invisible, Imbued, Rallied, Unbowed, Anchored  **[RULED 2026-12-27]** | **no.** They are given to you, not done to you, and a Shake Off reaches past them to the hindrance under them: a hero Dazed and then Rallied shakes off the Daze |
| the four **openings** — Wet, Off-Balance, Marked, Judged | **no.** Nothing is being done to you; you are simply wet. An opening is outside this machinery the same way it is outside saving throws |
| **Blessed**, **Cursed** | **no.** The card is in a deck, not on you |
| **Burdened**, **Overloaded** | **no.** Drop weight; a spell cannot argue with arithmetic |
| **Unconscious** | **no.** That is Health (§8) |
| **Toxicity**, **Signs of Corruption**, **Controlling**, **Graven** | **no.** A long rest, a full cleansing, the controller's concentration and nothing at all, in that order |

Those exclusions are one rule, not several: everything on the *no* side is either not being done to
you or has **no duration to spend**, and both are flags the condition already carried before this
keyword existed.

**Shake Off never resists and never rolls.** The duration simply goes down. A dispel that could fail
is a card you played for nothing, and the game has enough of those.

> **A dispel belongs on a reaction, a prepared spell or a feature — not on an ordinary card's
> secondary.** Simulation puts a Shake Off 1 bought with a card slot at **−2.1 points of win rate**,
> played **0.22 times a fight at best**: one copy in sixteen is in your hand 31% of turns, and it has
> to be there on a turn the condition is also on you
> ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md)). The half a Shake Off costs is
> cheap; the **card** is not.

#### Lift

**Shake Off spends a duration. Lift removes a condition that has no duration to spend.**
**[RULED 2026-12-25]** It reaches Blessed and Cursed and nothing else, below. Openings and
Unconscious can be neither shaken off nor lifted.

**Blessed** and **Cursed** have no clock — they last until the card they put in your fate deck is
drawn — so nothing could take them off. **Lift** does: the marker comes off the character *and* the
temporary card comes out of the deck, because removing only the marker would leave a Miss in there
that nothing would ever account for.

> **A curse lasts about a fight, and could easily last three.** The temporary card is one of three
> cards that reshuffle the deck when drawn, so it is the one to come up about a third of the time —
> roughly **sixteen fate draws** on average, with a long tail. Lifting a curse is the oldest job a
> priest has, and until Lift existed the rules had no way to do it.

Lift reaches **only** the two: an opening has nothing being done to you, the encumbrance pair answer
to arithmetic, and Unconscious answers to Health.

#### Every way out, and there are no others

Every condition in the game leaves by exactly one of these. The list is **exhaustive**, and the
validator checks that it stays so — a condition in no bucket is a condition whose removal nobody
decided:

| How it ends | How many | Which |
|---|---|---|
| **Shake Off** — spend its duration | **18** | the timed subtractions |
| **Lift** — it has no duration to spend | **2** | Blessed, Cursed |
| **Drop weight** — free, any time, never an action (§4) | **2** | Burdened, Overloaded |
| **The clock, by design** | **4** | the four openings |
| **Health above 0** | **1** | Unconscious |
| **A long rest** | **1** | Toxicity |
| **A full cleansing** | **1** | Signs of Corruption |
| **Concentration ends** | **1** | Controlling |
| **Nothing** | **1** | Graven, which is permanent by design |

> **So no: not everything can be dispelled, and that is the design rather than a gap.** Twenty of
> the thirty-one come off to a card. The other eleven each answer to something that is not a card, and
> the openings are the only ones where *nothing* will hurry them — deliberately, because an opening
> is cheap to set and worth little on its own, and letting an enemy spend one secondary to undo the
> party's whole combo would make combos unplayable.

**Marked and Judged are the purest case of that**, and the fiction says why: they are **calls**, not
states (§7). You can wash off water and you can regain your footing, but you cannot wash off
somebody's opinion of you — you can only wait for them to stop saying it.

#### A dispel must not sit on the half the condition takes

Five conditions defeat the dispel that would answer them, and not by accident — it falls out of what
each one does:

| Condition | Defeats | Because |
|---|---|---|
| **Invisible** | any dispel that needs a **target** | being untargetable *is* the condition |
| **Silenced** | your own ✦ Cast dispel | casting needs speech |
| **Compelled** | a dispel on your **primary** | your primary is already spoken for |
| **Dazed** | a dispel on your **secondary** | you have no secondary |
| **Disarmed** | **picking your weapon back up** | it blocks ⇄ Ready, which is the verb that would undo it |

So:

> **You cannot reliably dispel yourself.** The reliable answers are other people's cards — and the
> two conditions that beat *every* self-dispel, Invisible and Silenced, can only be answered by
> somebody who is not suffering them.

That is the same shape as openings (§7): the game's answer to conditions is your allies. It also
means **Invisible needs an area**, not a target, because there is no other way to reach it — see
[way-cards.md](way-cards.md) §3.6, where that constraint writes the card.

### Openings

Every condition above takes something away. These four take nothing:

| Opening | Effect |
|---|---|
| **Wet** | Nothing by itself. |
| **Off-Balance** | Your own **Block counts 0**; Block an ally gave you stands. Nothing else. |
| **Marked** | Nothing by itself. |
| **Judged** | Nothing by itself. |

An **opening** is a condition that exists to be **read by another card**. A mage's *Rain* leaves a
goblin Wet; Wet does nothing at all; and then somebody's *Lightning* hits a Wet goblin harder than a
dry one. That is the whole mechanic, and these four rules are what make it work.

**1. An opening carries no combo of its own. Every combo is printed on the card that reads it.**
The table above is the entire text of all four openings. **Off-Balance** is the one with an effect
of its own, and it is a single line: Block counts 0  **[RULED 2026-12-25]**. *Lightning* says what *Lightning* does to a
Wet target, and nothing else in the book mentions the pair. So a new card adds **one** combo and
changes nothing else, and a new opening adds none at all. This is the rule that stops the system
growing into an interaction table, which is how combo systems usually die.

**2. An opening is never resisted.**
There is nothing to save against — it does nothing. The saving throw happens on the **payoff**,
where the real effect is. So the setup always works, and the uncertainty sits where uncertainty
belongs. It is also why a setup is allowed to be cheap.

**3. An opening never gates a primary. It only sharpens one.**
No primary half reads *"only against a Wet target."* A payoff does its job against anyone and does it
**better** against an opening — more damage, advantage, or a harder saving throw for a condition it
was already trying for. A primary that does nothing without its partner is a card you hold all fight
waiting for a draw that never comes, and in a game played from a shuffled deck that is the one
mistake a combo must not make.

**A secondary may be situational**, because a card is dead only when *both* halves are. *Strike −1
against a Prone or Grappled target* is a fine secondary behind an ordinary Strike: worth having when
it applies, and costing nothing but the Move 1 it replaced when it does not. That asymmetry is the
same one setters rely on — the secondary is the cheap space on a card, in both directions.

**3b. A reaction answers an event, and section 3 lists all five.**  **[BUILT 2026-11-01]**
A **hit** (an ally about to be dropped is a hit), an **arrival**, an enemy entering **watched
ground**, a **roll you did not choose failing**, and a **Cast**. That list is short
because a trigger is not a mechanism — it is a **place in the code that raises it**. Five documents
across this project asked for "a new trigger" and none of them got one, because each was really
asking for an event site: *when an enemy acts* and *any time on another's turn* are not moments, and
the two cards that said so were rewritten rather than the rules. **Cast** is the newest and could not
have come earlier at any price: nothing cast a spell until spells became castable.

A reaction may be printed on a **card in your hand** or on a **prepared spell**. The second is new
and it is where a counterspell belongs: a dispel on a drawn card is in hand about a third of turns
and is therefore nearly worthless, while a prepared one is there every fight and costs no half. A
card reaction is spent by discarding the card; a spell reaction by draining the slate, which is what
*Spent* means on something that was never in your hand.

**And *costs no half* means exactly that and nothing more.**  **[2026-11-24]** It says a prepared
spell is not a card out of your hand. It does not say a prepared spell is unlimited, and for a while
the engine read it that way for every cast in the game — see *Casting spends the preparation*.
A spell reaction has always spent the slate, and an ordinary cast spends it the same way now.

**3a. One thing may gate a primary: what you are holding.**  **[BUILT 2026-11-01]**
*Take the Shot* requires a **ranged** item, *Second Knife* a **Light** one, *Two-Hand It* **both
hands**. That is the opposite case to rule 3 and worth stating as a pair, because the difference is
not how harsh the gate is — it is **who decides**:

| A primary may be gated on | Because |
|---|---|
| **your own kit** | you chose it at the shop, and a **Ready** changes it mid-fight |
| ~~the target's condition~~ | nobody can arrange a draw, so the card waits all fight |

**Gate on what the player controls, never on what the shuffle controls.** A bow you did not bring is
a mistake you made; a Wet target you never drew is a card that was never yours to play.

A requirement reads the item that would serve the verb, so it also decides **which** item: a Shade
holding a bow and a dagger has a better Strike with the dagger, and *Take the Shot* fires the bow
anyway. **Both hands** means two hands occupied **now** — a slung greatsword is one object on a
back, so *Two-Hand It* is dead with a shield up, which is what its own **Ready** secondary is for.

**4. An opening is not used up. The duration is the window, and the window is the whole round.**
Conditions tick at the end of the **creator's** turn, never the turn they were applied, so an
opening you lay down on your turn lasts through everybody else's and expires as your next turn ends. **One setup, one round, the whole
party.** The mage's rain is the archer's rain.

> **Openings are the only place in these rules where two players' cards combine.** Fights are
> otherwise played side by side: a Tactician's call, a Bodyguard stepping in, and little else. An
> opening is a thing one character does to make another character's turn better, and it costs the
> first character almost nothing — which is what makes it get done.

**They are a closed list of four, one per Way**, because a player has to be able to hold in their
head which ones their own cards read:

| Opening | The Way that makes it most easily | Read best by |
|---|---|---|
| **Wet** | Mind — Elemental magic | lightning and cold |
| **Off-Balance** | Strength | knockdowns, grapples, follow-up blows |
| **Marked** | Shade | ranged and precise attacks |
| **Judged** | Faith | that god's miracles — and, usually, any ally's attack |

**Any card may read any opening**, whatever its Way. The Ways differ only in which they *make*
easily, and that asymmetry is the point: the combo you want is usually the one somebody else sets up
for you.

**Setters belong on secondary halves.** A turn is a primary and a secondary, and most secondaries are
*Move 1* — the cheapest space on a card. An opening set from there costs you a step you were not
taking. Put it on a primary instead and it competes with a Strike, which means it never gets played.

**An opening is not always good.** Water and fire cancel, so a Wet enemy is a *worse* target for
fire, not a better one — one application of flame goes into steam and the water with it. There is no
autopilot in which laying down an opening is simply correct, and that is deliberate.

> Note where that rule is written: on **Burning**, in the table above, not on Wet. Wet's entry is
> still *nothing by itself*, which is rule 1 holding even at the one place the rules bend — the
> interaction lives on the thing that reads the opening, exactly as it does for a card.

> **Enemies use openings too, by the same rules.** A goblin shaman's rain and a goblin archer's
> shock are the same two cards, and the monster side needs no special case.

---

## 8. Exhaustion, lingering damage and rests

**Your stamina is how many cards you can play in a fight, and it has nothing to do with the size
of your deck.**  **[RULED 2026-11-12]**

It is a number on your sheet, like Health, and it starts at **14**. Every card you play costs 1 — as
a primary, as a secondary, or as a reaction, and whether it goes to your discard or to your Spent
pile. **Nothing you did not play costs anything**: a Wound discarded at the end of your turn, a Fear
that resolves as it is drawn, a card knocked out of your hand.

**Your deck is a cycle, and the cycle is free.** When your draw pile runs out and you still have
stamina, shuffle your discard and it is your draw pile again. In a long fight you will see your whole
deck more than once, and seeing it costs nothing. Playing is what costs.

- **You can't spend what you don't have.** **[RULED 2026-12-28]** With **1** stamina left you can
  play one more card, as a primary, a secondary or a reaction.
- **At 0 you are finished.** You play no card and fire no
  reaction. The one thing you may still do is catch your breath.
- **Catch Breath**: spend your whole turn, playing nothing, and regain **2 stamina** — never above
  your maximum. **[RULED 2026-12-24]** It is taken on your own turn before either half is played,
  and taking it ends the turn.

> **What this replaced, and why.**  **[RULED 2026-11-12]**
>
> This section used to open *your action deck is your stamina*, which made a card's contents and a
> character's endurance **the same number**. Acquiring any card made you last longer and pruning a
> bad one made you last less, so pruning was a punishment and every card that arrived was a little
> endurance nobody had designed.
>
> Split, each one says one thing: **the deck decides what you can do, the stat decides how long you
> can keep doing it.**
>
> **[MEASURED 2026-11-12]** Fourteen is not a guess, and it is deliberately not the deck's sixteen:
> stamina 14 reproduces the four published encounters within 3.7 points, because a hero under the old
> rule plays about **17** cards in a hard fight — sixteen, plus what the breaths put back.
> [../sim/analysis-2026-11-12.md](../sim/analysis-2026-11-12.md) §1.

  **Breathing early is wasted.** The recovery stops at your maximum, so a turn spent breathing while
  your stamina is full buys nothing at all and hands the enemy a free round. There is one moment
  worth doing it, and it is when you have run out.

  **It is a way to keep playing, never a way to get back on top.** Two stamina is one full turn: you
  give up this turn to have a normal one next round. There is no limit on how often — so running out
  is an **interval**, not an ending, and a hero at the end of their stamina fights on at half rate
  for as long as the fight lasts. That is a decision and not an accident; the alternative is a wall,
  and a wall ends the character's participation rather than slowing it.

  **Nothing general will ever let you
  search your discard** — under this rule the discard is not a
  waiting room, it is the back half of your deck: it returns on its own, every cycle, without
  anybody spending a turn to fetch it. A deck you can search is a deck with no weak cards in it, and
  that rewrites every deck in the game rather than one card.

  > **But a named thing may.** This is a rule worth one owner, the way *Over and Past* owns walking
  > through enemies (section 11) and *The Wall* owns how long a Block lasts (section 4): a specific spell,
  > a specific node or a specific combo may reach into a discard **by name**, and then it is that
  > character's trick rather than everybody's habit. Two of the three conditions on it still hold,
  > and the one that set the **number** has lost its anchor:
  >
  > - it costs a **card or a slot**, never a free rider on something else;
  > - and it may not be repeatable within a fight, or the deck stops having a bottom.
  > - **[RULED 2026-12-13] One card, at either depth.** The old answer was *one, not two, because a
  >   breath's whole yield is two*, and a breath no longer moves cards. So the reach was measured
  >   ([../sim/analysis-2026-12-13d.md](../sim/analysis-2026-12-13d.md)): once a fight, the discard's
  >   best cards swapped for the hand's worst is worth **+2.7** for one chosen card, **+3.3** for
  >   two and **+3.5** for three, on the mean of the four published encounters. The second card adds
  >   only +0.6. A **random** card is worth **+1.8**, so the two depths below have a measured gap:
  >   the early combo reach takes a card you do not pick, the deep one a card you choose, and the
  >   deep one is the size of the luck already handed out (softening the −2 is +2.7).
  >
  > **Seven nodes get it, and none of them the same way.** *Asceticism* and *Divination* in Mind,
  > *Scout* and *Gambler* in Shade, the **local gods** and *Fagar* in Faith, and the *Tactician* in
  > Strength ([specializations.md](specializations.md)). Reaching into a discard is therefore a
  > **shared** capability, which the sibling rule allows — no two of the seven are siblings — and
  > what makes each one its own trick is the **shape** of the reach, not the fact of it.
  >
  > **Two depths, and the lower one is the rule.** A card that reaches *early* in a branch does it
  > **on a combo** — the reach happens because something else already happened, and you do not pick
  > the card. **Direct choice is reserved for the deep cards**, where it reads as the branch's
  > mastery. That is the same ladder [specializations.md](specializations.md) uses for Divination —
  > *read* at the trunk, *order* at the title, *avert* and *hold* beyond it.

#### Sift  **[BUILT 2026-11-07]**

**Read** (section 6) points at a **fate** deck and never at an action deck, and that omission is a
decision now rather than an oversight:

> **A fate deck is drawn one card at a time mid-action; an action deck is drawn as a batch at a
> known moment.** Arranging the top three of a deck you are about to refill three cards from is not
> aiming a draw, it is **choosing your next hand** — a tutor by another route, and the rule above
> has already ruled tutors out. The fence that holds *Read* is missing here too: nothing scrambles
> an action deck on a swing, so an order you set stays set.

So the operation that is safe on your own deck is **see and reject**, never see and arrange:

| | |
|---|---|
| **Look at a card of your draw pile and change nothing** | free, and needs no keyword — section 6 already says that looking at one card and putting it back is just looking. It tells you something about what the next refill is drawn from, and whether the reaction in your hand is worth holding. |
| **Sift 1** — look at a card of your draw pile; you may put it in your **discard** | a **named** owner's trick, on the terms above: one card, paid for with a card or a slot, and never repeatable within a fight |
| **Read N with reorder, on an action deck** | **never.** It is a tutor. |

Sift costs the fight nothing — what it moves goes to the discard, which the next cycle brings back
on its own — so what it buys is a worse next hand traded for a better one after that. The no-repeat clause is what
stops it being a dig.

> **[RULED 2026-12-29] Every deck has a top.** A deck is shuffled when its discard comes back and
> is drawn off the top, the way the fate deck already was. **Sift N** looks at the top N cards, and
> the ones you keep stay on top in the order they were. *Graven Sight* is the top two, seen. The
> ruling below is the one this replaces.
>
> **[RULED 2026-12-12] This deck has no top, and the rule says so now.** **Sift N** is *look at N
> cards of your draw pile, and discard any of them*; the cards you keep stay in the pile and are
> drawn at random like the rest. The section above is reworded to match, and the action deck keeps
> its random draw. The finding as it stood:
>
> **This deck has no top, and the rule above describes one.**  **[FOUND 2026-11-16]**
>
> `decks.mjs` draws by picking random ids, and says why: *drawing n random cards without
> replacement is distributionally identical to drawing from a shuffled deck, and it keeps the
> randomness somewhere we control.* It is a good decision and nothing here asks for it back. But it
> means there is **no next card to look at** — so *look at the top card of your draw pile* cannot
> be implemented as written.
>
> What was built on 2026-11-16 is the honest neighbour: **n cards out of the pile, seen, and binned
> if you like.** It buys what this section says Sift buys — a worse next hand traded for a better
> one after that — because binning a card you have judged bad is the whole of the trade. What it
> cannot be is foreknowledge of the very next draw, and the *see and reject, never see and arrange*
> fence holds by construction rather than by rule: the dialog has tick boxes and no way to reorder
> anything.
>
> Whether to reword this section or to give the action deck a real order is the open question. The
> second is the larger change by far, and it would also hand back the thing the random draw was
> keeping: an order a player can learn.

**The owner is not open either, and it was settled before this keyword existed.**
[specializations.md](specializations.md) worked through *a diviner peeks, but at what?* and ruled
three targets out — an enemy's intent is **Foresee**, another player's hand is private by design, and
**your own action deck or hand is the Deck shape axis, which Tattoo Magic and Asceticism already
hold**. A Divinator is explicitly *not a deck-shaper*. So a Sift is a **carving or a discipline**,
never a prophecy, and the two schools split it along the line this table already draws:

| | holds | because |
|---|---|---|
| **Tattoo Magic** | the **seeing** — permanently, and more of it | its teachings are always-on carvings, and knowing is not doing, so it needs no limit |
| **Asceticism** | the **binning** — *Sift 1*, once a fight | a card binned out of the draw pile is the draw pile getting emptier, which is the condition that school exists to exploit |

You may Catch Breath on any turn of yours, before you play either half, even with stamina left —
but there is rarely a reason to. Two stamina is two stamina whenever you take it, and a
turn spent breathing while you still have stamina is a turn the enemy gets for free.

### What a fight actually costs you

The deck is a closed loop. Nothing leaks out of it by itself — **what leaves it, you chose to
spend**:

- **Spent** — a card printed *Spent* goes to your **Spent pile** instead of your discard when you
  play it. It does not come back this fight. These are the once-a-fight cards: the big heal, the
  spell that ends an encounter, the trick that only works because nobody saw it coming. Spending one
  is a decision about the whole fight, not about this turn.
- **Burn N** — printed on a half, and paid as part of playing it: **discard N other cards from
  your hand, your choice**. They go to the discard like anything else, so the next time the deck
  cycles they come back; what Burn costs you is *this round*, not the fight. If you can't pay it in full, you can't
  play the half. A powerful spell that burns 2 is asking for half of what is left in a hand of five.
- **Overloaded** — **−2 maximum stamina** while the load is on your back (*Carrying*, section 4). The one leak you did
  not choose, and the reason weight is a real decision.

So a long fight wears you down two ways, and neither is a tax on breathing. You burn your own good
cards to stay ahead, and the **Wounds and Taint** you take shuffle into the same cycle and keep
coming back (see *Lingering damage* below) — the deck does not get smaller, it gets worse.

- **Spent** cards stay out until your next **short or long rest**, even after the combat ends (see
  *Rests* below).

#### Where a played card goes  **[BUILT 2026-11-07]**

A card you play has two destinations, and a half may name either:

| Destination | | What it costs you |
|---|---|---|
| **Discard** | the default | the round — the next cycle brings it back |
| **Spent** | in use | the fight |
| Your hand | **never** | nothing, which is the problem |

- **[RETIRED 2026-12-25] The top and the bottom of the draw pile.** This table offered both as open
  destinations, but the action deck has no top: it is drawn at random (*Sift*, above), so a card put
  "on top" or "at the bottom" lands nowhere in particular. The deck has a top again since 2026-12-29, and the
  two stay retired: putting a card on top is a tutor. A rung between Burn and Spent
  ([way-cards.md](way-cards.md) §1.3) would need a deck with an order first.
- **A card that returns to your hand is a card played every turn for ever.** Nothing in the game
  does it, and anything that ever does needs a once-per-turn clause — or it is not a card, it is a
  feature with a picture.

### Lingering damage

Some harm stays with you after the fight. It is represented by **intruders** — cards nobody chose,
shuffled into your own decks, where they clog your hand until you get rid of them.

> **[BUILT 2026-11-08] Three kinds, and the four dials that make a kind of it.**
>
> Wounds, Taint and Fear are one mechanism at three settings rather than three rules, which is why
> a fourth kind is a row in a table and not a new section:
>
> | | Deck | When it surfaces | Replacement | Afterwards |
> |---|---|---|---|---|
> | **Wound** | action | nothing — it sits dead in your hand until the end of your turn | yes | back to the discard, until a rest or treatment lifts it |
> | **Taint** | either | 1 damage, past armour | yes **[RULED 2026-12-25]** | back to the discard, until a cure or Cleansing lifts it |
> | **Fear** | action | one square away from the nearest enemy, your own step and not forced movement | yes | **gone** — spent the moment it is drawn |
> | **Doubt** | **skill** | nothing — it sits dead in your approach hand until the scene ends | at the next scene | back to the skill discard, until a short or long rest lifts it |
> | **Rage** | action | a Strike 4 at the nearest ally within reach, or nothing | yes | back to the discard, until a long rest lifts it |
> | **Compulsion** | action | nothing — but you may not Catch Breath while you hold it | yes | back to the discard, until a long rest lifts it |
> | **Confusion** | *an NPC type's* | that type has no plan: each may only Move this round | — | stays in its deck for the rest of the fight |
>
> And a fourth dial that belongs to whatever deals it rather than to the card itself: **which
> pile**. The discard, where it comes round at a moment nobody chose, or straight into the hand,
> where it resolves now. *A shriek is fast and a haunting is slow, and those are the same card in
> a different pile* — the sentence Taint's own fast/slow dial was built around, and every kind of
> intruder gets it for nothing.
>
> **Which deck it lands in sets the clock, and the clock is most of the price.** The action deck
> launders itself every cycle, so an intruder there is paid for within one fight and a card
> that replaces itself costs almost nothing at all — dilution cannot bite until the draw pile
> empties, which is why a Wound measures at −0.7 against the published encounters and actually
> *helps* a hero who is being hit hard enough. A **Doubt** sits in the approach hand until the
> scene ends and goes back into the deck after it, so one Doubt can affect multiple scenes. Shuffling one Doubt into the
> base deck increases the chance a fresh hand has no card for the called approach by **2.9
> percentage points**. In a hand that contains the Doubt, the increase is **11.6 points**.
>
> After the deck, the replacement. Anything meant to be felt inside one fight has to hurt as it
> arrives like Taint, or refuse to leave, or cost a Spend to be rid of. And a kind whose price is
> *tempo* rather than cards — Fear — is priced by a different mechanism entirely and may replace
> itself freely, because a square is not a tax on everybody equally and a card is.

#### Wounds

```
┌───────────────────────┐
│ ✖ WOUND               │
│ Can't be played.      │
│ End of your turn:     │
│ discard this card.    │
└───────────────────────┘
```

- **You gain 1 Wound** when any one source takes **5 or more Health** at once or drops you to
  **0 Health**. Count the Health you actually lose after armor, Block, reactions and any Health
  floor. This includes hits from Counter and Overwatch. A blow that meets both criteria gives one
  Wound.
- **[RULED 2026-12-11] Any source, not only a hit.** A condition tick, ground damage, a trap, a fall
  or Taint that takes 5 or more at once is a Wound exactly as a blow is. They used to Wound only
  when they dropped you.
- The Wound goes into your action **discard pile**, and comes round with the rest of it when your
  draw pile runs out and the discard is shuffled back in, and after the combat. **[2026-12-13]** This
  said *it comes back when you Catch Breath*, which stopped being true when a breath stopped moving
  cards and started restoring stamina.
- **When drawn:** it takes up a slot in your hand. It can't be played and never reacts. At the end of your turn, discard it.
- **Wounds stay** between fights. Removing one:
  - **long rest:** remove 1 Wound;
  - **treatment:** with a Healer's Kit, Lore 4 or Agility 4, and the kit adds 1 to either. A success
    or a Partial removes 1 Wound. One attempt per patient between long rests;
  - healing magic or items that say so.

**A creature takes a Wound too, and it goes in a deck of its own.**  **[CHANGED 2026-12-01]**

- The creature steps onto its **own three stacks** — its intent deck, that deck's discard, and
  the one card drawn off it — copied from the deck its kind shares, and the Wound is shuffled
  **into the deck**, not the discard. A creature's deck comes back only when it runs out, so a Wound
  in its discard would wait out the fight behind every card it had not played yet and cost it
  nothing.
- **When it comes round as the creature's intent**, that is the creature's whole turn. It holds no
  hand, so there is no other card to play instead and nothing to spend the dead card on. The card
  is discarded when the next round's intent is drawn.
- Its **fate deck stays its kind's** (section 6: *a hex on the goblins must not touch the ogre*).
  Only the three stacks a turn runs on become private.
- **Its siblings are untouched.** The goblin beside it still draws the kind's plan out of the
  kind's deck, which is what makes a wound belong to the one that took it.
- A creature **not on the board** cannot be wounded: a creature that is not an individual has no
  deck but its kind's, and the engine says so rather than wounding the species.
- A private deck **lasts as long as the creature does**. A wounded goblin still standing at the end
  of a fight is still wounded in the next one; a dead one takes its stacks with it.

> **[FOUND 2026-11-07, BUILT 2026-11-07] Everything about a Wound was built except the thing that
> makes one. It makes them now.**
>
> The card type was finished in seven places and a reader could not tell. The sheet counted wounds,
> the upright filter refused to let one react, the deck limits excluded them, the tray printed the
> card's own sentence, a prune could not take one, the data model had its one field, and the art
> brief deliberately gave them the **action** back — *a Wound you could see coming would not be a
> Wound*. Each of those was a passing check. **No code path made one**, and the threshold above was
> read in exactly two places: the reaction policy, to decide whether a reaction is worth spending,
> and one chat row, to label a hit. The contrast that made it a gap rather than a missing vocabulary
> was **Taint**, which sits in this same section and *was* created, with a flavour and a source.
>
> It surfaced from a long way off — a career balance pass asking why **Executioner** measured as
> paid in neither the combat nor the out-of-fight ledger.
>
> Both rules measure Health loss. For example, a hit can still cause a Wound if Unbowed holds you
> at 1 Health, provided the hit took at least 5 Health. Burning can also drop you to 0 and give you
> a Wound and an injury draw.
>
> ### An NPC cannot be wounded, and the reason is in the rules  *(reversed 2026-12-01 — see below)*
>
> This was the question that had to be answered before anything could be written, and it is not a
> balance judgement. A Wound is a dead card in **your action discard pile**. Section 3 draws NPC
> intent **one card per type** — *one for all the goblins* — so an NPC's deck belongs to its species
> while a Wound belongs to an individual. Putting one in would make hurting a single goblin degrade
> every goblin on the board, which conflates *what this type does this round* with *how hurt one of
> them is*.
>
> So there is nowhere to put it, and the guard in the engine is that fact rather than a check on
> type: the routine asks for the target's own action discard and stops if there is none. A creature
> without a deck of its own is a creature that cannot hold a dead card.
>
> > **[FOUND 2026-11-26, FIXED 2026-11-26] That guard leaned on an accident, and the accident was
> > deliberately removed nineteen days later.**
> >
> > Reported from a table as *all goblins should not be wounded when one dies*, which is this
> > ruling being asked for a second time.
> >
> > The paragraph above is right about the rule and wrong about what was enforcing it. An NPC had
> > no action discard **because nothing in the engine had ever built one** — not because anything
> > checked. On **2026-11-23** that was fixed on purpose: a creature dragged out of the bestiary
> > compendium arrived with no stacks at all, so a saving throw against it drew no fate card and
> > dropping it drew no injury, and `buildCreatureDecks` now gives every creature in the world its
> > five. From that day a dropped goblin had somewhere to put a Wound, and the Wound went into the
> > pile its whole **kind** shuffles back into its intent deck. One goblin's death became a dead
> > round for every goblin of that kind — the exact outcome the paragraph above forbids, arrived at
> > by fixing something else.
> >
> > The chat line added the same day made it worse than silent. It read *should take a Wound, and
> > has no discard pile to put one in — re-saving the creature gives it them*, so the engine was
> > **instructing the GM to cause this**.
> >
> > **The guard now tests something true by construction.** A character's deck schema declares an
> > `actionHand`; an NPC's does not, because an NPC has no hand — it has an intent pile holding one
> > card for its whole kind. A Wound's entire text is a sentence about a hand (*Can't be played. End
> > of your turn: discard this card*) and its entire cost is a hand slot and the refill that follows,
> > so **a figure with no hand has nowhere to hold a dead card**. That is not a `type` test in
> > disguise; it is the reason itself, asked at the one place the two kinds of figure differ.
> >
> > **A solo creature with stacks of its own is refused too**, and Confusion says why: *it cannot be
> > used to simply delete a round of a boss's existence*. A dead card in a five-card hand costs a
> > breath. A dead card in an intent deck of ten costs a whole round, to a figure that gets one card
> > a round for its entire kind. Those are not the same price, and a Wound is priced as the first.
> >
> > **Nothing is posted when a creature is not wounded**, unlike the no-stack line above: here
> > nothing is supposed to happen, and a line saying so would be a rules lecture attached to every
> > goblin death in the campaign. **The injury draw was moved out from behind it** — it used to sit
> > after the early return, so refusing the Wound would have taken the injury draw with it. Section
> > 8 gives *drop to 0* as the trigger for both, separately: a figure with nowhere to hold a dead
> > card still fell over.
> >
> > **And the lesson about the suite.** The offline pin read *and the guard is the target having a
> > deck of its own* and tested that the line `deckOf(target, "actionDiscard")` was still written
> > there. It passed every day the rule was broken, because a pin on the **shape** of a guard cannot
> > tell you the guard still guards anything — the thing it was guarding against had become
> > reachable somewhere else entirely. The pin is now on the condition, and there is a live probe
> > that drops a goblin and counts the shared pile.
>
> > **[CHANGED 2026-12-01] And the storage changed, so the ruling did.**
> >
> > Everything above is still true and is no longer the end of it. The argument was never *a
> > creature cannot be hurt in a way that lasts* — it was **a species shares the deck a Wound
> > would have gone in**, and that is a fact about storage rather than about wounds. `deckOf` reads
> > an **id**, NPC tokens are unlinked, and so every goblin inherits one id and reads one deck.
> >
> > **An ActorDelta can override that id**, measured in the running game on 2026-12-01. So the
> > individual that took the blow can step onto three stacks of its own and hold its own wound,
> > and decks are **shared by default and individual on demand** rather than one or the other. The
> > rule above is the result; section 9 states the draw on the deck rather than on the type for the
> > same reason, so nothing needed a second clause.
> >
> > **The boss objection is answered rather than overruled.** *A dead card in an intent deck of ten
> > costs an entire round* — which is true, and is now the price rather than the reason not to.
> > A seven-card goblin deck feels a wound about one round in seven and a character's hand of five
> > feels one about one card in five: that is the same arithmetic, and it is why the price did not
> > need inventing. What a creature's Wound does **not** do is take Health or make it Afflicted —
> > the character model counts Wound cards into both and the creature model counts nothing, which
> > keeps *Wounds are a player-side mechanic* below exactly as true as it was.
> >
> > **Confusion is untouched and still the card for the other thing.** What Confusion corrupts is
> > the **type's plan**, which is a thing a species really does share; a Wound belongs to one
> > creature, and now there is somewhere to put it.
>
> **[DECIDED] Wounds are a player-side mechanic.** *The Long Table* (every Wound shed and every rest
> token returned) is unaffected and always was — it is about the people at the table.
>
> ### What that costs Executioner, Knight, Musketeer and Berserker
>
> *Cleave to the Bone* reads **for you, the Wound threshold is 4, not 5** and its own `needs` line
> recorded that the threshold is read as the defender's constant rather than the attacker's. That is
> now the smaller half of the problem. The feature is attacker-side, and **every creature in the
> roster is an NPC**, so against the game as written it has no target at all — 75 of 75. Four careers
> grant it, and for **Executioner** it is the whole of the level, which is exactly why that career
> measured as paid in neither ledger.
>
> **[RULED 2026-12-13]** **It does to a monster's kind what a dead card does to a person.** Since 2026-12-01 a
> creature on the board holds its own Wound, so the target exists; what Executioner now adds is
> that a Wound it deals also puts **one Confusion** into the creature's **kind's** deck, gone once
> drawn. Only Executioner grants it now, not four careers. The threshold stays 5 for everybody.
> Weighed and declined: building the threshold-4 text as written, and a different Signature.

> **[MEASURED 2026-11-07] What issuing Wounds costs, and the one thing about the rule that is
> backwards.**
>
> Every combat figure this project has published was measured in a game where a Wound never arrived,
> so the first question was whether those figures need re-measuring. They do not. Against the
> published encounters, 6000 fights a cell:
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | mean |
> |---|---|---|---|---|---|
> | no Wounds | 99.0 | 91.3 | 68.0 | 40.5 | 74.7 |
> | **Wounds** | 99.0 | 90.0 | 66.8 | 40.3 | **74.0** |
> | | −0.0 | −1.3 | −1.2 | −0.2 | **−0.7** |
>
> **The threshold is why it is so small.** A Goblin Spear is 3 against leather, so only a
> **critical** — which doubles — reaches five past armour. **0.2 Wounds a fight.** The rule barely
> fires against the enemy the game is calibrated on, which is the right place for it to be quiet.
>
> **And then it inverts.** Against something that reaches the threshold without a critical, the sign
> flips: at a raw 5 the hero wins **+0.4** more with Wounds on, at 6 **+0.5**, at 8 **+1.2**, taking
> 1.74 Wounds a fight. **The harder you are hit, the more a Wound helps.**
>
> That is not a simulator artefact; it is the rule as written. A Wound takes a hand slot, and *at
> the end of your turn, discard this card* — so the next refill draws a replacement. **A Wound is a
> free extra draw** that costs one turn of having four live cards instead of five. Its only real
> price is diluting the deck, and dilution needs the draw pile to run out before it can bite.
>
> The control says exactly that. Cutting a card **permanently** — dead weight that never cycles —
> costs **−2.2** against four spears and **−0.1** at raw 8. At raw 8 the fight is over in 4.7 rounds
> and the draw pile does not empty until round 5.9, so there is no dilution to pay and the extra
> draw is pure profit.
>
> **[RULED 2026-12-13] The end-of-turn discard stays, because the inversion has gone**
> ([../sim/analysis-2026-12-13c.md](../sim/analysis-2026-12-13c.md)). Re-measured in today's
> game, Wounds dealt in a fight cost **0 to −0.9** and never help: at a raw 8 the hero wins
> **−0.9** with them on, where it used to win +1.2. A Wound dealt mid-fight is mostly still in the
> discard when the fight ends, so its real price is paid **in the next fight**, and that was
> measured too:
>
> | Wounds carried in | discarded at end of turn (**as written**) | held until a Catch Breath |
> |---|---|---|
> | 1 | −1.3 | −4.3 |
> | 2 | −2.3 | −9.2 |
> | 3 | **−3.7** | **−17.0** |
>
> *Mean change in win rate on the four published encounters.* As written, a carried Wound costs
> about **1.2 points**, and the cost grows linearly, which is a price a long rest can be asked to
> clear. Held, it costs about four times that and **compounds**: three dead cards in a hand of
> five, until the breath you have not had time to take. That turns one bad fight into a spiral,
> so the one-word change was weighed and declined.

#### Taint

```
┌───────────────────────┐
│ ☣ TAINT               │
│ When drawn: take 1    │
│ damage (ignores       │
│ armor), then discard  │
│ this card and draw a  │
│ free replacement.     │
└───────────────────────┘
```

- **You gain Taint** from sources with the **Tainting** keyword: corrupted monsters, disease, cursed places, dark magic. The source says how much, and which deck: the **action deck** for the body (disease, rot, bodily corruption) or the **approach deck** for the mind (dark magic, horrors). The two have different card faces (see [icons.md](icons.md)), so you can see at a glance what is wrong with you.
- **Poison is not Taint.** It is the **Poisoned** condition (§7), which runs out when its duration
  does. The line between them is the only one that matters here:

  > **Taint outlives the fight. A condition does not.** A venom is a condition; a plague is Taint.

  So a poison that is still with you next week was never a poison — it is a **disease**, and that is
  what body Taint is for.
- The **fast/slow dial** still belongs to Taint, because corruption has the same two speeds: **slow**
  puts the card in your **discard**, where it comes round at a moment nobody chose, and **fast** puts
  it straight into your **hand**, where it resolves at once for 1 past armor and a hand one card
  short. A curse that strikes you down in the temple and a rot that takes a month are the same card
  in a different pile.
- **Mind Taint counts.** **[FIXED 2026-12-13]** The engine counted Taint on the action side only, so
  mind Taint in the approach deck never counted toward the threshold. Both decks count now, toward
  Signs of Corruption, as this section always said.
- **When drawn**, take 1 damage immediately, ignoring armor. Put body Taint in your **action
  discard** and mind Taint in your **approach discard**, and draw a free replacement.
  **[RULED 2026-12-25]** The engine has drawn one since the approach-card revision, and the
  handbook says so; Taint's price is the damage and the dilution, never a short hand.
- **Taint survives rests.** Only these remove it:
  - a **cure**: priest magic, a rare potion or a special item;
  - **Cleansing** takes two stages, Delicacy and Hazard, with a healer or a temple.
- **Bound Taint** is the exception: Taint an **obligation** put in your deck is not a sickness and
  neither a cure nor Cleansing lifts it. The obligation names the one thing that does, and the price
  is whatever the Taint bought — a necromancer's formula is forgotten along with the hole it left
  ([leveling.md](leveling.md) §4). Bound Taint counts toward Signs of Corruption like any other.
- **Signs of Corruption:** at **3 or more Taint** across your decks you gain the condition
  **Signs of Corruption**, once. **[RULED 2026-12-25]** It carries **no Health penalty** and no
  number at all: it is a sign the world can read, and the GM plays what the corruption looks like
  and who notices it. It stays when a single card is removed, and only a **full Cleansing** heals it
  ([conditions.md](conditions.md)).

> **[RETIRED 2026-12-25] Afflicted, and its six families.** At 3 Taint you used to be *Afflicted*,
> −3 max Health until you fell below 3 again, and the family holding most of your Taint named the
> affliction. The engine had already replaced it with Signs of Corruption, and this section now
> says so. A Taint card still records what dealt it, which is a story the GM may tell with the sign.

#### Fear  **[BUILT 2026-11-08]**

```
┌───────────────────────┐
│ ✖ FEAR                │
│ Can't be played.      │
│ When drawn: move 1    │
│ square directly away  │
│ from the nearest      │
│ enemy, then discard.  │
└───────────────────────┘
```

- **You gain Fear** from sources with the **`terrify`** keyword: a shriek, a glamour, a thing whose
  shape is wrong. The source says how much, and which pile — the **discard** for a dread that comes
  round later, or straight into the **hand** for a shriek that moves you *now*.
- **Action deck only.** A Fear card moves you, and your approach deck is not drawn in a fight. Mind
  Taint can live in the approach deck because damage does not care where you are standing; this does.
- **When drawn:** move **1 square directly away** from the nearest enemy, then discard it. A
  replacement **is** drawn, so your hand does not come up short. What Fear costs you is the square
  you chose to be standing in, and nothing else.
- **Cornered counts.** If every square further from that enemy is occupied or off the map, you stand
  where you are and the card is still spent. So does having nothing to be afraid of: Fear drawn with
  no enemy on the board does nothing but go. The card's text is what it tells you to do, not what it
  achieves.
- **Fear does not last**, and it is the only intruder with no removal line. It is spent the moment
  it is drawn, and any still sitting in your deck when the fight ends go with it — a fright nobody
  is owed any more. Nothing cures it because nothing has to.
- **A feature can take one card off the dose.** *Seen Worse* makes you take **one less Fear**: a
  dose of 1 is refused outright and a dose of 2 lands as 1. It is granted by **The Watch** on Way
  of Strength, the node that opens the **Guardian** — and a figure whose claim is that they hold a
  doorway is the one a fright costs most, since Fear is a square you give up. It is the only thing in the game that
  refuses an intruder, and it works wherever one is dealt — a creature card, a trap's rider, a GM's
  button — because all three go through the same count.

> **[BUILT 2026-12-05] Morale is cards here, so a feature answers it in cards.**
>
> There is no Morale approach and there should not be one. Being frightened in this game means **a
> card in your deck**, and the five intruders that are dealt by an amount — Fear, Doubt, Rage,
> Compulsion, Confusion — are the whole of what being shaken costs you. So *being hard to frighten*
> is **taking fewer of them**, which is a thing the engine can do exactly, because the engine is
> what puts them there.
>
> **One card per feature, and scarcity is the price**, the way it is for stamina. What a second one
> would be worth has not been measured, and Fear is the only one of the five that has: a dose of 2
> is nearly free in a scrum and savage when the hero has to close
> ([../sim/analysis-2026-11-01.md](../sim/analysis-2026-11-01.md) and the `AA`–`AD` scenarios),
> which is the same shape a wasted swing has and for the same reason — lost tempo compounds.
>
> **[RULED 2026-12-12] Fear has no saving throw: morale is answered in cards.** A feature that takes
> fewer Fear, as *Seen Worse* does, is the opt-in answer, and no rule for everybody is added. The
> note as it stood:
>
> **Fear has no saving throw, and Presence's passive is already printed as *not being
> cowed*** (skill-rules §2). That is the other way to answer morale and the better-looking one, and
> it is not built: a save would change a number four published scenarios measure, so it wants
> measuring before it wants writing. A feature is opt-in content; a save is a rule for everybody.
>
> **[RULED 2026-12-25] *Steady* refuses one Dazed a fight.** It printed *you don't become Dazed*
> with no reader anywhere in the engine. It is an active slate, so the engine now refuses the first
> Dazed that would land in a fight and drains Steady as it does; the fight's end stands it up again.
> The note as it stood: *a different family from this one, since a condition is not dealt as a
> card, and the same shape of job. Still open.*

> **Why it is the one intruder that costs no cards.** It is the first kind of harm in the game
> whose price depends on the shape of the fight rather than on its size. Dilution is a tax on
> everybody equally; a square is not, so Fear needed no card cost bolted on top of it.

> **[MEASURED 2026-11-08] What Fear costs, and the one fight where it is brutal.**
>
> Fear cards shuffled into the deck at the start, 6000 fights a cell:
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | published mean |
> |---|---|---|---|---|---|
> | no Fear | 98.7 | 90.3 | 66.3 | 39.9 | 73.8 |
> | **Fear 1** | 98.8 | 89.9 | 67.2 | 35.5 | **72.9** |
> | **Fear 2** | 98.5 | 89.6 | 66.2 | 30.9 | **71.3** |
> | **Fear 4** | 98.1 | 88.6 | 65.9 | 23.4 | **69.0** |
> | *control: 1 card cut* | 98.2 | 87.3 | 62.0 | 34.7 | *70.5* |
>
> **Two Fear cost −2.5 on the published mean and −9.0 of it lands in one cell.** Against four
> spears it is −0.7, against five −0.1, and against two spears and two bows **−9.0**. That is not
> noise and it is not about how many enemies there are: it is about whether the hero needs to
> *close*. Pushed a square back from the goblin in front of you, you have given two archers
> another free shot and you have to walk it again. In a scrum of five there is nowhere further to
> go — `step_away` finds no square and the card does nothing — so the same intruder is almost
> free. **0.15 of every two doses are drawn cornered**, and in the scrum nearly all of them are.
>
> **And against something that hits hard it is a favour.** At a raw 6 it costs −0.8; at a raw 8 it
> is **+0.7**, because being dragged out of reach of a thing that deals 8 is what you should have
> done yourself. That is the second time this project has found an intruder helping the hero it
> lands on (see the Wound measurement above), and this time it is not the end-of-turn discard
> doing it — it is that fleeing is sometimes correct. A card that makes you do the right thing by
> force is only a punishment when you were already in the right place.
>
> **The control says the cost is not dilution.** A card permanently cut costs −3.3 on the
> published mean against Fear 2's −2.5, and it costs it *evenly* — −0.5, −3.0, −4.3, −5.2 across
> the four cells, always negative. Fear's spread is −0.2, −0.7, −0.1, −9.0. So two Fear are worth
> about three-quarters of one lost card on average and nothing like it in distribution, which is
> the whole argument for pricing harm by tempo rather than by cards: it is the one dial that can
> be cheap against one encounter and savage against the next.
>
> **[MEASURED 2026-12-13] From the other side of the hero, Fear is a favour.** *Fear routs a front
> line and leaves the back one where it was* undersold it: a hero who wanted the distance is given
> it for free. Mean win rate across 3, 4 and 5 spears and two spears and two bows, 5 × 600 fights,
> measured with the second fill of §3
> ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §9):
>
> | Fear | Warrior | Shade, knife | Shade, bow |
> |---|---|---|---|
> | 1 | −0.7 | −1.7 | **+5.6** |
> | 2 | −1.9 | −2.8 | **+9.3** |
> | 4 | −4.3 | −5.0 | **+15.7** |
>
> The archer's figure is too big: the simulation's archer kites badly by itself, so a free step back
> is worth more to it than to a player. But the sign is not an accident. The step costs no card and
> no stamina, so to somebody who was going to back away anyway it is a Move half given back.
>
> **[RULED 2026-12-13] Fear stays as it is.** It is the front line's intruder, and fleeing is
> sometimes correct, which the paragraph above already found for big hitters. The back line's is
> **Doubt**, dealt by the same `terrify`: a GM who wants the archer shaken uses a source that puts
> something in the head rather than the legs.

#### Doubt  **[BUILT 2026-11-08]**

```
┌───────────────────────┐
│ ✖ DOUBT               │
│ Can't be played.      │
│ Discard it when the   │
│ scene ends.           │
└───────────────────────┘
```

- **You gain Doubt** from the same **`terrify`** keyword that deals Fear, and which one you get
  depends on what the source attacks. *A shriek puts Fear in your legs; a thing you cannot unsee
  puts Doubt in your head.* It is the split `tainting` already draws between body and mind, read on
  a different pair of decks — which is why neither needed a keyword of its own.
- **Approach deck**, and that is the whole of what makes it different. It has no effect when drawn, it
  cannot be played, and it takes one of your approach-hand slots until the scene ends. The
  source says how much, and whether it goes into the approach **discard** or straight into the **hand**
  you are holding now — the second costs you *this* scene instead of a later one.
- **Discard it when the scene ends**, and it goes to the approach discard like a played card. The
  discard is shuffled back in when the approach deck runs out and on every rest, so a Doubt costs
  you one scene now and can come back to cost you another.
- **Removing one:** a **short or long rest** removes 1 Doubt **[RULED 2026-12-24]**. Refresh cannot exchange it. Or the fiction that caused it is settled, and
  the GM says so — the thing you could not unsee is explained, the accusation is answered. That is
  Bound Taint's shape rather than a cure's: what lifts it is named by what caused it.

> **[MEASURED 2026-11-08] Doubt makes it harder to answer a called approach.**
>
> **[MEASURED 2026-11-08, under the four-card hand of the time.]** A check was one card out of a hand of four, so this is arithmetic rather than a
> simulation: every hand the fifteen-card starter deck can produce, enumerated, against each of the
> six approaches. `sim/skill_hand.py`.
>
> | What the hand was drawn from | reach, 0 Doubt | 1 | 2 | shutout, 0 Doubt | 1 | 2 |
> |---|---|---|---|---|---|---|
> | Doubt shuffled into the deck | 0.895 | 0.854 | 0.816 | **33.5%** | **36.4%** | **39.1%** |
> | Doubt already in the hand | 0.895 | 0.730 | 0.530 | **33.5%** | **45.1%** | **59.7%** |
>
> Reach averages the best card value across all hands, counting an unavailable approach as zero.
> A **shutout** means the hand has no card for the called approach. With no card on the table,
> Fate is still drawn and only a Critical succeeds. The change in check success depends on the
> difficulty and the fate draw.
>
> **And the baseline is a finding of its own.** A Warrior already holds nothing for the called
> approach **33.5%** of the time, and 52.4% of the time when the call is Presence. That is not a
> fault: skill-rules' third design goal says *your hand rarely has the perfect card, so help from
> others matters*, and this is the first number anybody has put on it. A Doubt does not introduce
> that pressure, it leans on a third of the game that was already leaning.

#### Rage  **[BUILT 2026-11-08]**

```
┌───────────────────────┐
│ ✖ RAGE                │
│ Can't be played.      │
│ When drawn: Strike 4  │
│ the nearest ally in   │
│ reach. If none is,    │
│ the fury passes.      │
│ Then discard.         │
└───────────────────────┘
```

- **You gain Rage** from what the fiction says gives it: a battle-fury, a possession, a drug, a
  god who does not care who you hit. There is no keyword for it, unlike Fear — a thing that
  enrages you does it by what it *is* and not by something it can do, so there is no creature
  capability to gate it on.
- **When drawn:** you Strike the **nearest ally within reach** — a standing one; the fallen are
  passed over — and of any equally near, the one with the **lowest Health**. With no ally in
  reach, the fury passes and the card goes to the discard. It is a real Strike: fate is drawn,
  armour applies, and the target may react to it as to any other hit — an ally *can* Block their
  friend's swing.
- **[RULED 2026-12-13] Allies only, and only in reach.** It was *the nearest creature, ally or
  enemy*, at any distance, and measured in a party that card was barely a curse: half its swings
  were a free Strike at a foe, and a pair carrying one won *more* often than a pair without.
  Allies in reach costs about **2.5 to 4.5 points a card**; staying out of the holder's reach is
  a choice, and it has a price of its own — fighting out of formation costs about what the swing
  would have.
- **The target is a rule and never a choice.** Not the holder's, and not the GM's, because then
  every death it causes is an accusation. The tie-break matters more than it looks: ties are
  common on a square grid, and *nearest* alone would have left the choice sitting there unmade.
- **[RULED 2026-12-13] Strike 4, the card's own number.** Not your weapon, and nothing of yours
  adds to it — no feature (Strong included), no item, no condition. Like the target, the swing is a
  rule, for the same reason, and a fixed number means one Rage costs the same whoever a Goad gives
  it to. It is the starter warrior's swing (Longsword 3 and Strong), and a rules number the GM can
  change (*Rules numbers*, `rageStrike`).
- A replacement **is** drawn, so your hand does not come up short. What Rage costs is a swing
  aimed at the wrong person — drawing no replacement as well was measured, and costs nothing.
- **Removing one:** a **long rest** removes 1 Rage, the same as a Wound.

> **[MEASURED 2026-12-13, CORRECTED 2026-12-14] Priced in a party, and the card as written was
> barely a curse.** `sim/party_sim.py` is the party the solo simulator could not be: two, three or
> four starter Warriors against a goblin swarm calibrated so the clean party wins near 60%
> ([../sim/analysis-2026-12-13f.md](../sim/analysis-2026-12-13f.md)). Win rate against that party,
> per Rage card in one hero's deck, across the three sizes:
>
> | Rage reads | Rage 1 | Rage 2 |
> |---|---|---|
> | *nearest creature, ally or enemy* (as it was) | +1.3 / −2.0 / −2.6 | +2.5 / −2.0 / −3.2 |
> | **nearest ally within reach (ruled)** | **−2.5 / −4.3 / −4.5** | **−5.3 / −6.9 / −7.6** |
> | nearest ally, any distance | −7.4 / −8.6 / −8.2 | |
> | as it was, the swing costing 1 stamina | −1.9 / −5.1 / −5.4 | |
>
> The solo note was right that a one-hero simulator would read it as a benefit, and the party
> confirmed it: as written, the swing hit a goblin about half the time, often killed it, and cost
> the friend it hit about 2.6 Health they could spare. The first measurement packed the goblins
> shoulder to shoulder and read the ruled card at about −2.5; with them spread the solo way, it is
> −2.5 to −4.5, and the ruling is unchanged.
>
> **[RULED 2026-12-13] A creature can enrage you.** The capability is `enrage`, beside `terrify`,
> and its card is ***Goad***: *Strike, and the target gains Rage 1 in their discard*, on contact
> like any condition on a Strike, with no save. Three creatures carry it: the **Berserker**, the
> **Tempter** and the Flagellants' **Ecstatic**. The *Eager Hand* injury deals two as well. The
> list was kept short while the card was unpriced; it is priced now (the note above).

#### Compulsion  **[BUILT 2026-11-08]**

```
┌───────────────────────┐
│ ✖ COMPULSION          │
│ Can't be played, and  │
│ you may not Catch     │
│ Breath. Discard at    │
│ the end of your turn. │
└───────────────────────┘
```

- **You gain Compulsion** from a geas, an obsession, a vow held too tightly, a thing you cannot
  stop doing. Two injuries deal it  **[CORRECTED 2026-12-27]**: the curse *Compelled Step* and the
  obligation *The Debt* each put one in your deck. It is not the **Compelled** condition
  (section 7), which makes you attack whoever compelled you and runs out with its duration.
- **While it is in your hand you may not Catch Breath.** That is the whole card. It takes an
  **option** rather than a resource, which makes it the cheapest kind of intruder to write and
  the most unpleasant to hold: your stamina *is* the loss condition, and Catch Breath is the
  only thing that refills it.
- **Discard it at the end of your turn**, exactly like a Wound — so it costs you the one breath
  you most wanted to take, and not every breath after.
- **Removing one:** a **long rest** removes 1.

> **Why it is also what makes the others cost anything.** Every action-deck intruder is priced by
> dilution, and dilution cannot bite until the draw pile empties — the Wound measurement above is
> the whole argument. A Compulsion is the card that stops you emptying it on your own terms, so a
> hand holding one makes every other intruder in the deck worth more than it was.

> **[MEASURED 2026-11-08]** 4000 fights a cell, against the published encounters.
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | mean |
> |---|---|---|---|---|---|
> | **Compulsion 1** | −0.2 | −1.2 | −2.2 | −2.8 | **−1.6** |
> | **Compulsion 2** | −0.4 | −2.8 | −6.6 | −6.4 | **−4.1** |
>
> **One copy costs more than twice a Wound** (−0.7), and it costs it where the fight is hard:
> almost nothing against three spears and −2.8 against archers. That is the right shape for a
> card about not being allowed to stop.
>
> **And it almost never actually stops a breath.** Breaths a fight: 2.13 at base, 2.10 with one
> Compulsion, 2.09 with two. The prohibition fires perhaps three times in a hundred fights — and
> doubles the price of the card anyway, because the breath it forbids is *the one you needed*. A
> hero who cannot breathe this turn breathes next turn instead, and the cost is the turn in
> between, spent on a hand that was already too small. A number that barely moves hiding a cost
> that doubles is worth keeping in mind next time an average looks reassuring.

#### Confusion  **[BUILT 2026-11-08]**

```
┌───────────────────────┐
│ ✖ CONFUSION           │
│ No plan: every        │
│ creature of this type │
│ may only Move this    │
│ round.                │
└───────────────────────┘
```

- **The intruder that goes into a TYPE's deck**, and it answers the question a Wound could not.
  Section 3 draws intent **one card per deck** — which is one per type, *one for all the goblins*
  — so a species shares the deck a Wound would have gone in. What you are corrupting is the
  type's **plan**, and a plan is a thing a species really does share.
  - **[CHANGED 2026-12-01]** It is no longer the *only* intruder in an enemy deck: a Wound found its
    own answer, which is that the wounded creature steps onto a deck of its own (section 8). The
    distinction this bullet draws is the one that survived and it is sharper than before —
    Confusion is dealt to a **species** and a Wound to an **individual**, and each now goes in the
    deck that belongs to its own subject.
- **When it is drawn as that type's intent:** the type has no plan this round. Every creature of
  it may **Move** and nothing else — no Strike, no reaction, no card.
- **It is not a lost turn.** They still move, so a confused enemy repositions rather than standing
  still, and it cannot be used to simply delete a round of a boss's existence.
- **Worth more against a swarm than against an elite**, because intent is per type: five goblins
  lose their plan together and the one ogre loses only its own. That is the same shape as
  Forestall, and it is the only kind of enemy-facing effect in this game that does not reward
  sniping the biggest thing on the board.
- **It stays in that type's deck for the rest of the fight.** NPC decks reshuffle rather than
  running out, so a confused type keeps being confused — which is what the card is for.

> **[MEASURED 2026-11-08] It is far too strong, and the measurement is the reason to say so
> before anything deals it.** 4000 fights a cell, from the hero's side:
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | mean |
> |---|---|---|---|---|---|
> | **Confusion 1** | +0.5 | +2.2 | +6.6 | +16.9 | **+6.5** |
> | **Confusion 2** | +0.7 | +4.7 | +12.3 | **+29.7** | **+11.8** |
>
> Two copies take the archer fight from 40.0% to 69.7%. Nothing else in this document moves a
> number that far, and the reason is arithmetic rather than design: **an NPC deck is small**, so
> two cards in it are drawn as the type's intent **5.86 rounds out of 9.7**. A card that costs a
> player one slot of sixteen costs a monster type most of its fight.
>
> It is also worth most exactly where the hero is weakest — +29.7 against archers, +0.7 against
> three spears — which is the mirror of Fear's own measurement (−9.5 in that same cell). Both act
> on tempo, and the archer fight is the one where tempo is everything. A card that fixes your
> worst matchup is not a tax, it is an answer, and answers are priced differently.
>
> **So if anything deals it, it deals exactly one and not for the whole fight.** The dial is
> `after`: a Confusion that left the deck once drawn would cost the type one round rather than
> most of them, and that is the version worth pricing next.

> **[RULED 2026-12-13]** ***Cleave to the Bone* deals it now**, one card into the kind's deck when an
> Executioner's blow Wounds a creature, and a Confusion **leaves the game once drawn**, so it costs
> the type one round rather than most of its fight. The note as it stood: Nothing dealt it, and
> this was still the obvious thing for *Cleave to the Bone* to become. That feature lowers the Wound threshold for its holder and has no legal target at
> all — 75 of 75 creatures are NPCs — and this is what it was reaching for: the thing that does
> to a monster what a dead card does to a person. It affects four careers, so it is a design call
> and not a patch — and on these numbers it is a call about **one** card that does **not** stay.

> **[RESOLVED 2026-11-08] Two more kinds were drafted and both were already in the game.**
>
> **A Hex** — an intruder in the **fate deck** — is not a new card and working out why is most of
> what it taught. The fate deck has no hand and no slots, so nothing in it can be *dead*: an
> intruder there has to be a fate card with a bad face, and the game has had one since the deck
> was built. A **Miss** makes the action do nothing and then reshuffles, so it stays in. `Hex N`
> is therefore N permanent Miss cards and nothing else, which is a name for the GM to call rather
> than a mechanism to build.
>
> It has also been *priced* the whole time, and bought willingly: Shadow Magic's entire cost is
> **a Wild card per cast, until you sleep** (§6). That is this transaction with the
> consent left in. A Hex is a school's price charged to somebody who did not choose it.
>
> **[MEASURED 2026-11-08] And it is the most expensive single card in this section.** 4000
> fights a cell: **Hex 1 costs −3.5** on the published mean (−1.1, −3.4, −6.3, −3.1) and **Hex 2
> costs −8.2**. One extra Miss in twenty-one cards is about five per cent of every action in the
> fight doing nothing, it is drawn for attacks and checks alike, and it never leaves. Set against
> the rest: a Hex is five Wounds, two Compulsions, or nearly three Fear — per card.
>
> **[MEASURED 2026-12-13] And Shadow Magic's card costs nothing.** Its price is a **Wild** per
> cast, kept until you sleep — not a Miss, and the gentler card: *the action resolves at its plain
> value*. −3.5 was only ever an upper bound, so it was measured
> ([../sim/analysis-2026-12-13b.md](../sim/analysis-2026-12-13b.md)): **one to four Wilds move the
> published mean by +0.5 to +1.0**, inside the seed noise, while Hex 1 re-measured in the same
> harness at −3.7. A Wild thins the Miss and the Critical **equally**, so a Strike of 4 still
> averages 4.00 and only its spread narrows (1.75 to 1.60 with four).
>
> So *the Wild Magic deck* is the school's whole price, which is what §6 already says: *a tail, not
> a penalty*. The solo sim cannot reach it — its hero casts nothing, and *Misfire* and *Glare* do
> their harm to allies, which a fight of one does not have. The party simulator can, and the deck
> costs about nothing in a party too, with a Misfire's four points now and then (§6,
> [../sim/analysis-2026-12-14b.md](../sim/analysis-2026-12-14b.md)). So the next Shadow formula is
> priced by its own effect.
>
> **A Burden** — a dead card you can only discard by putting something down — is what **weight**
> already does, and it does it from the other direction. Being Overloaded Spends **2 random**
> cards for as long as the load is carried (section 4, *Carrying*), and the engine keeps them out
> of a rest on purpose: *cards set aside by being Overloaded come back when the load is dropped,
> not on a rest*. Removing cards and inserting dead ones are the same tax, and a Burden card would
> have been a fourth name for a rule this document already states twice. It is not built, and that
> is the finding.

#### And the kind that is not a card at all  **[BUILT 2026-11-08]**

Every kind above is a card somebody put in a deck you play from. The sixth kind of lasting harm is
a **slate**: a permanent **injury**, which is a negative feature on your sheet rather than anything
that can be drawn. It arrives at one moment only &mdash; the fate draw when you drop to 0 Health
&mdash; and it leaves only to a ritual. See *Unconscious and death* below.

The two are not rivals, they are the two ends of one line: **a card that keeps coming back is a
slate, and a slate is what a ritual can name.** Five injuries own intruder cards for exactly that
reason, so a permanent condition can be something that *happens* to you and not only a number
subtracted from you.

#### Damage that costs you gear

**Corrode N** takes **N off the target's armor**, and **Blunt N** takes **N off what the target's
weapon strikes for**. Neither comes back on a rest.

Acid needs no condition of its own. What acid does to *you* is already written — **Burning** is the
right mechanic and even the right fiction, because water ends it and washing is how you treat an acid
burn (§7). What acid does that nothing else in the game does is eat your **equipment**:

> **Corrode is the only effect that spends gear.** [leveling.md](leveling.md) §5a.1 lists *"gear you
> can lose — a mount, a cannon, a shield: ordinary without it, and the GM can take it"* as a
> resource a specialization may be priced in. Until now nothing in the rules could actually take any.

- It eats the **armour itself**, not your armor score, so the loss follows the armour when it comes
  off and a borrowed breastplate is only as good as its last fight. **Blunt** is the same rule one
  printed number over: it eats the weapon, so it follows the weapon when it changes hands.
- **Repair is an action, taken in play**: a check at **Lore 4 or Wits 4**, the same 4 as treatment. **[RULED 2026-12-28]**
  No tool is required, and the right one — a Repair Kit, a smith's tools — adds its bonus to either
  approach. Printed armor says what the item *is*; corrosion is tracked against it, so a repair is a
  reset rather than a memory test. A **Critical** puts back 2; a Success or a paid **Partial** puts
  back 1. A smith and coin still does
  it for anyone who would rather pay than try.

  > **[CHANGED 2026-11-09] This was *a downtime matter* and is not.** Downtime was the wrong home
  > for it twice over. It made the only answer to the one loss that outlives a fight into something
  > that happens off-screen, between sessions, with no decision in it — and it put the repair on
  > the far side of the next fight from the damage, so a stoved-in breastplate was simply worse
  > armour for a whole adventure. As an action it is a real choice with a real price: a turn not
  > spent fighting, a check that can come to nothing, and a tool you had to have bought.
  >
  > **The Mended Seam keeps its ritual timing**, which is now the exception rather than the rule. A
  > ritual being overnight is a fact about rituals (§8, Ritual Magic) and not about repairing.
- **Both are permanent, both are cumulative, and neither destroys anything.** They stop at 0 and
  cannot pass it: an armour at protection 0 is still armour, still worn, still taking up its slot
  and its weight, and still repairable. A weapon battered to Strike 0 is a club with no weight
  behind it, and it is still yours.

  > **Why nothing is destroyed.** An item that vanished at 0 would make a 10 g flask of acid the
  > cheapest way in the game to delete 300 g of plate, and it would leave the repair skill with
  > nothing to repair. Gear here is **spent, not deleted** — which is the same shape as every other
  > loss in this section: a Wound is a card in your deck, not a character sheet torn up.

- **Which weapon takes a Blunt, when both hands are full: the best one, and a tie goes to the
  first.** Armour needed no such rule — one body slot, one answer — but hands are not like that, so
  this is a rule rather than an accident, and nobody is asked: it happens. The **best** weapon
  because *weakest* or *random* would let anyone opt out of the effect by carrying a knife, and an
  effect you can dodge by owning junk is not an effect. Best means what it strikes for **now**, so a
  sword already battered below the axe behind it stops being the one that takes the next hit. A
  **tie** goes to whichever is first in your own gear, which is stable and needs no coin flip.
- **Armor behaves like a cliff edge** — a point of it is worth far more against four goblins with
  Strike 3 than against one ogre — so Corrode 1 is already a strong effect and **Corrode 2 belongs to
  a monster.**

> **Why gear and not Health.** Everything else in this section takes something a rest gives back, or
> a card out of a deck. Acid takes a *decision you made before the fight*, which is the one kind of
> loss the rules had no way to inflict — and it is why an acid monster changes how a party packs
> rather than how it fights.

#### Deck size and pruning

> **Your action deck holds at least 12 cards, and so does your approach deck. There is no maximum.**  **[RULED 2026-12-11]**

Wound and Taint cards **don't count** toward the floor, so being hurt never makes a deck illegal.

**A bigger deck is worse in a fight, and a smaller one is better.** Your stamina is fixed, so in a
fight you see a fixed number of cards, and the bigger the deck the smaller the share of it you see:
the Shield Up you needed is likelier to be one you never drew. Measured with stamina 14
([../sim/analysis-2026-11-12.md](../sim/analysis-2026-11-12.md) §4), on the two hardest
of the four published encounters, as win-rate points against the starter's sixteen:

| Deck | 5 spears | 4 mixed |
|---|---|---|
| 12 cards, pruned well for the fight | &minus;2.4 | **+20.0** |
| 12 cards, pruned at random | +0.3 | +1.8 |
| **16 cards (the starter)** | 65.0% | 26.6% |
| 20 cards, the extra four the deck's best | &minus;7.7 | **&minus;12.4** |
| 24 cards | &minus;12.3 | &minus;18.3 |

So nothing needs to stop a deck growing: the growing is its own cost. **What a small deck costs is
the level.** Every prune is a level you did not spend on a new card, spell or feature, and that is
the whole price &mdash; deliberately, because a level is the one currency every character has to
spend and none can spend twice.

> **[RULED 2026-12-11] What the maximum was, and why it went.** The deck held 12 to 20 cards and
> feature slates could raise the ceiling. Nothing in the graph ever raised it, the engine never
> enforced it, and it was the only thing holding a deck's shape: the graph hands out forty-eight
> action cards and the Ways' own nodes four prunes, so a Strength or Shade character who took the
> cards they were offered passed 20 by level 9. The size of a deck is now the player's choice, made
> with Way of Oblivion.

Nothing removes a dead card from your deck during play. **Pruning** is the only way to get rid of
one, and it is a **node reward** ([leveling.md](leveling.md) §4): a card adds one card, a prune
removes one. A prune also reaches the cards nobody chose &mdash; a Wound, a Taint, a Fear &mdash; and
those do not count against the floor on the way out any more than on the way in.

Most prunes are on **Way of Oblivion** ([leveling.md](leveling.md) §6a), a Way of nothing else: one
line of ten that each prune a card, and one line of ten that each lift a permanent injury. A step
down it is a level you did not spend getting stronger, and that is the price of a trim. Four nodes
on the other Ways prune as well, each riding with something.

**Fit matters more than size.** Pruned well for the fight it then meets, a 12-card deck is worth
twenty points on the long one; pruned at random it is worth almost nothing. The gain comes when the
deck cycles and hands back its best cards, which is why it lands on long fights and not short ones.
You prune before you know what you will face, so the gamble is part of the price.

**Some cards a prune cannot reach**, because something else owns their way out: a **bound** Taint,
which only its obligation lifts, and a card dealt by an **injury you still carry**, which leaves
when the injury does. Everything else in the deck &mdash; your own cards, a Wound, an ordinary
Taint &mdash; is yours to cut.

The starter deck is 16 because that is the breadth a new character starts with
([design-direction.md](archive/design-direction.md)), not because 16 is the best size. It is not: a character
who levels by trimming it will fight better for it.

### Unconscious and death

- Health **never goes below 0**. A condition such as **Unbowed** can set a higher floor.
- Dropping from positive Health to **0 Health** makes you **Unconscious** and gives you one Wound.
  While Unconscious, you are Prone and cannot act or play reactions.
- **A character at 0 Health is dying** until they are stabilized, healed or dead.
  **[RULED 2026-12-25]**
- A **dying character** keeps their place in initiative. At the start of their turn, draw **one
  Fate card**. **Miss** means death. **Critical** restores **1 Health** and the character can
  take the turn. All other faces leave them Unconscious and they pass. **[RULED 2026-12-28]**
  Outside combat there are no dying draws: a character who drops to 0 there is **stabilized** at
  once, and a fight that ends while a character is still dying stabilizes them.
- **Stabilize** an adjacent dying ally by playing the **primary** half of any action card on them.
  It costs **1 stamina**, as any play does, and the card goes to your discard. **[RULED 2026-12-25]** They remain Unconscious at 0 Health and stop making dying draws. A
  stabilized character wakes with **1 Health** when combat ends, or outside combat when the GM
  ends the scene. Healing can wake them sooner.
- Further damage kills a dying character. Damage to a stabilized character makes them dying
  again. One instance of damage can only do one of those things.
- **NPCs** die at 0 Health unless the GM decides otherwise, such as when they are taken prisoner.
- **Optional rule: one death refused.**  **[RULED 2026-12-12]** A table may adopt this, and should
  say so before play begins. **Once per character**, when a dying draw's **Miss** or further damage
  would kill them, they live instead: they are **stabilized** at 0 Health and take a **permanent
  injury**, chosen by the GM to fit what nearly killed them, exactly as a Miss on the injury draw
  leaves one (below). **[BUILT 2026-12-27]** In Foundry it is the world setting *One death
  refused*, off by default: the engine stabilizes them instead of the death, records that the
  refusal is spent, and says in chat that a permanent injury is due, with the categories still
  open, for the GM to pick.

#### The injury draw  **[BUILT 2026-11-08]**

**When you drop from positive Health to 0, draw a fate card for injury.** This moment can change a
character permanently.

| The card | What it leaves |
|---|---|
| **Miss** | a **permanent injury** |
| **&minus;2** or **&minus;1** | a **lasting injury**, which heals after 14 days of rest |
| anything else | nothing. The Wound you already gained is all of it |
| a **Wild** | nothing &mdash; see below |

Which injury it is is the GM's, chosen to fit what hit you or drawn from the Injuries compendium.
**How bad** is this draw's; **which** is fiction's.

**A Wild leaves nothing**, and that is the one face worth stating outright. A Wild has no value and
a rank of 0, so it falls through the table above &mdash; which is right, and for the reason a Wild
exists: it is the card whose result is *a question for the table* (section 6), and the single draw
in this game that must not become a question is the one that changes a character for ever.

> **Why this is the only gate, and why nothing else inflicts an injury.**
>
> A card reading *permanently blind the target* would put the most consequential rule in the game
> in as many places as there are cards. This document has paid for that shape twice already: the
> Wound threshold was *a constant read in two places*, and the test for a dead card was written out
> three times before the intruder table closed it (section 8).
>
> So things that want to maim you **bend this draw** instead:
>
> | | What it does to the draw |
> |---|---|
> | **Maiming** (a keyword) | draw two, take the worse |
> | a **Healer's Kit** in reach | draw two, take the better |
> | a **curse** | a Miss here lands as a Curse rather than a Maiming |
>
> The two dials are the same advantage dial the rest of the game uses, so they cancel without a
> rule saying they do.
>
> **Maiming is rare on purpose.** Nothing in a card pool carries it. A named threat does, and a
> trap does, and the price of a thing that forces this draw *without* dropping you to 0 is that it
> belongs to a creature with a name.

#### Permanent injuries  **[BUILT 2026-11-08]**

**An injury is a negative feature: a slate on your sheet, not a card in a deck.** Section 1's slate
table has said so since it was written &mdash; *item slates, feature slates, secret slates,
permanent injuries*.

| | Wound | Taint | **Injury** |
|---|---|---|---|
| Where | action deck | action or approach deck | **the character sheet** |
| Lasts | until a rest or healing | until a cure or a Cleansing | **until a ritual, or never** |

> **It is deliberately not a condition.** A condition carries a duration and can be **Shaken Off**
> (section 7), so a *permanent condition* would be a duration field that lies sitting next to a
> Shake Off that has to be told to refuse. A slate is simply true, and that is already what
> permanent means in this game's vocabulary.

##### The five categories

A category does exactly one job: **it names the ritual that lifts it.**

| Category | What it is | Lifted by | The challenge |
|---|---|---|---|
| **Maiming** | flesh and bone that did not grow back | **Regrowth** | Workshop then Hazard +1, one failure allowed |
| **Breaking** | nerve, memory, conviction | **Quieting** | Distrust then Vigilance, one failure allowed |
| **Curse** | somebody did this on purpose | **Unbinding** | Vigilance, Delicacy +1 and Distrust +1, no failures allowed &mdash; *and you must name who laid it* |
| **Corruption** | Taint gone past where a cure reaches | **Cleansing** | Delicacy then Hazard |
| **Obligation** | a pact, a debt, a bargain you made | **nothing** | &mdash; |

**You may carry at most two injuries of each category &mdash; except Maimings, which are
uncapped, and an Obligation, which is one.**  **[RULED 2026-11-12]**

The cap is what keeps an injury from becoming a death spiral, and it read absurdly in exactly one
place: one Regrowth regrows an eye and a leg alike, so they are one category, and a cap that
followed the ritual was telling a one-eyed character that their legs were safe for ever. A Regrowth
still lifts **one**, so three maimings is three rituals.

> **It was one, and one was a denial rather than a cap.**  **[RULED 2026-11-12]** At one, a
> character whose nerve had gone could never also come to fear the dark, and a cursed one could not
> be both hexed and compelled &mdash; which is the same absurdity the Maiming uncap was granted
> for, one category further along. **Two** is the smallest number that is not a denial, and the cap
> still does the job it was set for: four liftable kinds at two apiece is eight slates at the very
> worst, against five before.
>
> **And it is measured now rather than reasoned.** **[MEASURED 2026-11-12]** Injuries **add and do
> not multiply**: every pair lands within noise of the sum of its parts, and the worst legal
> character is *sub-additive* &mdash; &minus;21.1 against the Deadly encounter where the parts sum
> to &minus;30.3, because an injured hero loses faster and there are fewer rounds left in which to
> suffer. The spiral this cap was set blind against is a **floor**. Raising three caps to two costs
> about **two points** of win rate at the very worst
> ([../sim/analysis-2026-11-12.md](../sim/analysis-2026-11-12.md) §9).
>
> **The obligation is the exception, and the reason is the missing ritual rather than the
> severity.** Every other injury has a way out, so a second one is a harder fight and a longer
> road. A second obligation is a second slate nothing in the game can remove &mdash; not a ritual,
> not a rest, not a prune &mdash; and the asymmetry that makes one of them interesting is what
> makes two a trap.
>
> **And the proposed alternative is withdrawn.** The dial on record was a **Maiming/Blinding
> split** with a second ritual behind it, which would have added a category, a ritual, a recipe, an
> icon and a row to five documents &mdash; to fix a complaint that was never about Maiming, the one
> category already uncapped.

> **It is not free, and a prune is what pays for it.**  **[RULED 2026-11-12]** A *Bad Leg* alone
> measures &minus;8.1 win rate against the published encounters and &minus;21.1 against archers, so
> three stacked maimings is a character nobody wants to play. Uncapping without a brake would have
> been taking one out and not fitting another.
>
> The brake used to be *Adapted*, a levelling option that switched one injury's arithmetic off and
> left the slate on the sheet. It is **retired**: an **injury prune** ([leveling.md](leveling.md)
> §4, on Way of Oblivion's line since 2026-12-11) now removes a permanent injury outright, which is a reward this game already had, and the removal
> goes through the same door a ritual uses so the cards an injury dealt leave with it.
>
> **So there are two ways out of a Maiming and they cost different things.** A **Regrowth** is a
> downtime challenge gated on a recipe you have to find, and it is the GM's to hand out. An
> **injury prune** is a level, and it is yours. Neither reaches an Obligation.

> **Obligation lifts for nobody, and that asymmetry is load-bearing.** **Bound Taint** has had it
> since it was written (section 8): *neither a cure nor Cleansing lifts it. The obligation names the
> one thing that does.* Keeping it is what stops four rituals becoming a laundry service. The four
> that lift are a service; this one is a story, and it is the GM's.

##### Recipe Challenges

Use [the prepared stages](ritual-recipes-v0.4.md). Select the injury before committing. Success lifts the chosen injury and its associated cards. The recipe identifies any required name, person or place. An Obligation survives these remedies.

The Recipe Book grants Mending, which removes all Wounds from one patient. Quiet Nights grants Quiet Night for a lasting injury. Knots and Bindings grants Unknotting for a condition that can be Lifted. Each uses one stage. **[RULED 2026-12-25]** Each reaches a patient once between long rests, as a treatment does; without that, an hour and a bandage would clear every Wound after every fight. Find greater remedies as treasure. See [Rituals and conjuration](rituals-v0.4.md) for copying, wards, supply costs and continuous work.

##### Living with one

- **Items** help with the consequence and not the injury: a hook hand, a glass eye, a crutch.
- **An injury prune**  **[RULED 2026-11-12, SPLIT 2026-12-11]** &mdash; leveling.md §4's injury
  prune removes **one permanent injury**, and Way of Oblivion's second line is ten of them
  (leveling.md §6a). A prune used to take a card *or* an injury from one list; they are two rewards
  now, so healing a Maiming never competes with shaping a deck. It is the brake on an uncapped Maiming, and it is the second way out of one:
  a Regrowth is the GM's to hand out because it is gated on a recipe, and a level is yours.
  - **It removes the injury rather than muting it**, and it takes the cards the injury dealt with
    it &mdash; five injuries put an intruder in a deck, so those are one thing and not two.
  - **It does not reach an Obligation.** *The Debt* says no ritual lifts it, and a prune is not a
    ritual: the one injury nothing can lift must not become the easiest one to walk away from.
  - **It does not reach a lasting injury either**, which heals itself after so many days of rest.
    Spending the rarest reward in the game on one is a mistake the game should not offer.

  > **[RETIRED 2026-11-12] This used to be *Adapted***: *name one injury you carry; its penalty no
  > longer applies*, with the slate left on the sheet and its arithmetic switched off, because
  > *healing* and *learning to live with it* should not be the same mechanic.
  >
  > It was the only feature in the game that pointed at **another slate**, and that cost it a field
  > on the feature schema, a predicate of its own, and the same question asked in all five readers
  > of an injury's numbers &mdash; four out of five would have been a reward that works on a sheet
  > and not in a fight. A prune does the job with a mechanism that already existed.
  >
  > **What it cost to retire.** The scar no longer survives its own repair: *Adapted* left something
  > for a GM to write into a scene, and a pruned injury is gone.
  >
  > **[RULED 2026-11-12] And it stays gone: no slate with no mechanical impact.** A *scar* kind
  > carrying no numbers was the obvious patch and it is refused. A slate is a thing the engine
  > reads, and one that changes nothing is a row on the sheet that the rules must keep describing,
  > the art pipeline must keep a picture for, and the validator must keep counting, in exchange for
  > nothing a fight or a check can see. What a healed injury leaves behind is **fiction**, and
  > fiction does not need a document: the GM remembers the eye, the same way they remember every
  > other thing that happened and left no number.
- Five injuries carry **intruder cards** rather than a flat number (section 8) &mdash; *Night Fears*
  puts a Fear in your deck, *The Eager Hand* two Rage. A flat &minus;1 is the same every round and a
  card is not.
- **An injury's cards leave when it does, and only then.** No rest removes them and no cure reaches
  them: they belong to the slate, so a Cleansing that lifts a Corruption takes its Doubt with it
  and a bandage does not. A **lasting** injury takes its cards away when the fourteen days are up,
  for the same reason &mdash; it is the injury leaving, and that is the only thing that moves them.
- And a **lasting obligation** heals like any other lasting injury. It is only a **permanent** one
  that no ritual can touch, because what the asymmetry above is about is permanence rather than the
  word *obligation*.

> **This is also what gives a curse teeth.** equipment.md §11 carries an `[OPEN]`: *nothing in the
> engine enforces a curse.* A curse whose obligation is **a card in your deck** enforces itself,
> because the engine already moves the card. The Blade of the Eager Hand's *"you must Strike the
> nearest living creature every turn, ally or not"* is the Rage card's rule word for word, written
> in prose two months before the card existed.

> **[MEASURED 2026-11-08] What a permanent injury costs.** 4000 fights a cell, against the
> published encounters, from the hero's side.
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | mean |
> |---|---|---|---|---|---|
> | **Bad Leg** | &minus;0.5 | &minus;4.8 | &minus;5.9 | &minus;21.1 | **&minus;8.1** |
> | **Rotted** | &minus;0.9 | &minus;5.2 | &minus;6.8 | &minus;8.6 | **&minus;5.4** |
> | **Hexed Blood** | &minus;1.1 | &minus;3.4 | &minus;6.3 | &minus;3.1 | **&minus;3.5** |
> | **Lost Hand** | &minus;0.5 | &minus;2.4 | &minus;3.2 | &minus;0.3 | **&minus;1.6** |
> | **Compelled Step** | &minus;0.3 | &minus;0.3 | &minus;2.0 | &minus;3.1 | **&minus;1.5** |
> | **Shattered Nerves** | &minus;0.5 | &minus;1.2 | &minus;1.0 | &minus;2.2 | **&minus;1.2** |
> | **Night Fears** | +0.2 | &minus;0.1 | +0.9 | &minus;4.8 | **&minus;1.0** |
>
> Set against a **Wound** at &minus;0.7, the whole range is one Wound to eleven. Two of them are
> cross-checks rather than new numbers and both came back to the decimal: *Hexed Blood* is the Hex
> measured on its own (&minus;3.5), and *Compelled Step* is one Compulsion (&minus;1.6). The
> instrument agrees with itself.
>
> **Bad Leg is the most expensive thing measured in this game, and it is the shape that is
> interesting.** Almost free against three spears and &minus;21.1 against archers &mdash; because
> the archer fight is about closing, and a leg is what closes. Nothing else in this document has a
> spread that wide, and it is the mirror of *Confusion*'s +29.7 in the same cell for the same
> reason. **Tempo is worth more than cards, and it is worth most to whoever is behind.**
>
> **[FOUND BY MEASURING] And it caught a dropped clause.** ideas.md writes *all Move values
> &minus;1 (**minimum 1**)*. Built without that parenthesis, folded into the reduction Frozen
> already uses &mdash; which floors at 0, because Frozen must be able to stop you &mdash; a bad leg
> measured **&minus;25.4**, and **&minus;38.5** against archers, taking them from 40.0% to
> **1.5%**. The cause was not that &minus;1 is harsh: the starter deck's commonest printed Move
> **is** 1, so a floor of zero deleted half the hero's movement instead of slowing it. A bad leg
> slows you; a frozen leg stops you, and they are two subtractions with two floors.
>
> **Hollow Eyes has a number from the other instrument.** Two Doubt take the **shutout** rate
> &mdash; the share of an approach's calls with no card that can answer them &mdash; from 33.5% to
> **39.1%** when shuffled into the base deck, or **59.7%** once both are in hand (skill-rules.md §1).
>
> **Four have no number, each for a stated reason.** *The Eager Hand* strikes your allies and the
> simulator models **one hero**, so it would resolve as a free extra Strike and measure as a
> *benefit* &mdash; worse than no number; what would fill it is a party. *Lost Eye* costs range and
> the published hero carries a sword, so there is no range to lose; what would fill it is a ranged
> career. *Shaken Faith* costs a spell slot, which a fight simulator has no model of. *Lost Fingers*
> takes the Tool group, which a fight never uses, and *Scarred Face* is prose, so there is
> nothing to dial.

> **[ANSWERED 2026-11-08]** Whether one Maiming is too coarse: it was, and the fix was the **cap**
> rather than the category. Splitting Maiming into limb and sense would have bought two rituals and
> a longer table to say one thing, which is that a one-eyed character can still break a leg. One
> ritual regrows both, so one category is right; what was wrong was a cap that followed the ritual.

> **[RULED 2026-12-12]** Taking a **permanent injury instead of death** is an **optional rule**, once
> per character, written under *Unconscious and death* above. It is the one piece of this that
> changes what a death means, which is why it is a table's decision rather than a rule's: the rules
> state it, and a table adopts it or does not. Once per level was the other candidate and would make
> a character nearly unkillable at high level, so it is once per character.

### After combat

- Shuffle your hand and action discard pile back into your action deck.
- Your **stamina** returns to its maximum.
- **Spent** cards stay out. Several fights in a row without rest wear you down.

### Rests

Both rests need a **safe place**. Resting in a dangerous place is up to the GM: it may be interrupted, or simply impossible.

| | Short rest | Long rest |
|---|---|---|
| **Takes** | About an hour | A night's sleep |
| **Limit** | You need a **rest token** | Once per day |
| **Action deck** | Spent cards return | Spent cards return |
| **Approach deck** | Shuffle the approach discard pile and Spent approach cards back into the approach deck | Same, and the hand too: shuffle both hands into their decks and deal fresh hands **[BUILT 2026-12-24]** |
| **Focus** | Restore to your maximum, less any Focus held by prepared Poison | Same |
| **Doubt** | Remove **1** for good | Remove **1** for good |
| **Rest tokens** | Spend **1** | Regain all |
| **Health** | Heal **1** | Heal **5** |
| **Wounds** | – | Remove **1** |
| **Rage**, **Compulsion** | – | Remove **1** of each |
| **Taint** | – | – (needs a cure) |

- **Rest tokens:** each character starts with **1** **[RULED 2026-12-24]**. More are gained through **leveling**, as a benefit on a Way graph node ([leveling.md](leveling.md) §4).
- You can't rest in the middle of a combat or a challenge:
  - **In combat:** you **Catch Breath**, which is your whole turn, so no damage and no movement (see above).
  - **In a challenge:** nothing replaces a rest. Regroup is retired. The GM can end the challenge first, and then you rest.

---

## 9. NPC decks

NPCs don't have hands. Each NPC **type** has a deck of 8 to 18 cards (*A common intent pool*, below), and each card is a full turn:

```
┌──────────────────────────┐
│ GOBLIN – Stab & Scurry   │
│ Strike, then Move 2      │
└──────────────────────────┘
```

- One card is drawn per NPC **deck** per round, at the start of the round, face down (*Intent*, section 3). Every NPC sharing that deck acts on it, each on its own initiative.
  - **Which is once per type**, because creatures of a type share a deck. The rule is written on the deck rather than on the type so that a creature which has been given a deck of its own — a curse, a wound, anything that belongs to an individual rather than a species — draws its own card without needing a second rule.  **[CHANGED 2026-12-01]**
- Shuffle when the deck runs out. NPCs don't get exhausted.
- **A creature reacts, out of a budget.**  **[RULED 2026-12-25]** It has no hand and no stamina,
  so it cannot pay a card: it has **one reaction a round**, an **Elite or boss** one more, and
  *Set and Wait* holds one more back once it is revealed. It reacts with its gear, by the same rules
  a player's card follows — a **Parry** off anything that defends, a **Block** off a shield, a
  **Counter** off a reach weapon — and under the same doctrine: a serious hit, or an arrival. The
  budget refreshes at the start of every round. **[BUILT 2026-12-30]** A **boss** is marked on
  the sheet, and the legends (the eight minor gods and the Queen) come marked. Elite is the GM's
  tick and changes the numbers; boss changes none. A creature that is both still has one more.
- NPCs still use items for their Strike and Cast values, so the same goblin deck works for a spear goblin and a bow goblin.

#### A deck of its own  **[BUILT 2026-12-01]**

Creatures of a type share their three turn stacks: the intent deck, its discard, and the card drawn
off it. A creature can be given **its own copy of all three**, and then it draws its own intent and
the rule above still reads once — one card per deck.

- **One thing does it today**: taking a **Wound** (section 8). Anything that belongs to an
  individual rather than to a species wants the same door — a curse, a mark, a bargain — and
  none of those exist yet.
- **All three or none.** A private intent fed from a shared deck would be two creatures drawing
  from one pile, so the three move together.
- **Fate is not one of them** (section 6). The kind keeps it.
- **The copy is the deck's content, reshuffled.** A creature's deck has no position worth keeping:
  it reshuffles when it runs out and a creature is never exhausted, so nothing a player could have
  counted is lost. It inherits the round it is standing in — if the kind's plan is drawn, the
  creature draws its own, hidden if the kind's is hidden.
- **It lasts as long as the creature.** The stacks belong to the figure on the board and go when it
  does.
- **Forestall still reads a swarm.** Eight goblins on one deck are still spoiled by one card; a
  creature that has stepped onto its own deck has stepped out of the pack's plan, which is what a
  wound means.

#### What a creature can make you resist  **[BUILT 2026-12-01]**

**Until now, nothing a creature did ever asked a player for a saving throw.** Every condition on
this side of the board rode on an attack that connected — *Dirty Trick*'s Daze, *Envenom*'s venom
— or was an **opening**, which is never resisted. Twenty-six player cards could force a save on a
creature and no card could force one back.

Two cards in the pool do now, and they are the shape section 7 describes: **the condition IS the
action**, so there is no Strike to hide behind and the target's own save decides it.

| | | resists |
|---|---|---|
| *Foul the Air* | everything in reach breathes what the creature breathes | 🌀 **Agility 3** or 🌑 **Shadow 4** |
| *Bear It Down* | no blow: it simply has you, Grappled (1) | ✊ **Might 3** or 🌀 **Agility 4** |

**Both are gated so that no swarm can draw them.** An intent is drawn once per *type*, so a
save-forcing card on five goblins is five saving throws in one round; `spray` and `grapple` are
capabilities no `pack` creature has. `venom`, `caster` and `terrify` are the obvious next homes and
all three include pack creatures, so they wait for a way to say *not a swarm*.

**And *Envenom* finally carries what it carries.** A creature's `signature` condition — the
slitherer's poison, the Terror Fly's fire — is a real field that the engine reads now, so one card
serves every creature that has one. A step that says *the creature's own* takes the condition, its
intensity and its duration off the statblock and keeps only the resist it printed, which is this
section's own split: *a card says what a creature does; the creature says how far and how hard.*

#### What a condition does to a creature  **[RULED 2026-11-28]**

**The same thing it does to you**, read against the turn the creature actually has. Armour counts 0
under Exposed, a burn bites for its intensity, a blocked icon blocks the step that shows it, and the
duration ticks at the end of its creator's turn like everybody else's (section 7).

**One of them has to be translated, and it is the one players apply most.** *Dazed* says *you can't
play a secondary*, and a creature holds no hand of halves: it has one intent card, and an intent is
a sequence.

> **A Dazed creature plays the first step of its intent and nothing after it.**

**No card in the pool is longer than two steps**, so that is the same sentence as the player's and
not a rule for a different shape -- the first step is the primary, the second is the secondary.
*Poisoned* carries a Dazed and costs the same step.

**What it is worth depends on the intent, and the intent is face down when you daze it** (section
3). Across the 112 creatures the roster builds, **48.8% of all intent cards are two-step** -- median
50% per deck, from 2 of 7 for the Horde's Queen to 9 of 13 for a Scrip Watcher, and no deck in the
game is without one. So Dazing a creature costs it half a turn about half the time. Against a
character Dazed costs a half every turn it is up, and a creature's whole turn is about a character's
half: no hand, no Ready, no reactions. **Half as often against a thing with half as much turn is
the symmetry, not a discount.**

**A turn the GM plays off the card instead is one step**, so Dazed does not refuse it -- a Dazed
character keeps their primary too. Playing two of those is left to the GM, the same way an intent
that does not fit the moment already is.

#### What Elite is worth  **[RULED 2026-11-24]**

Ticking **Elite or boss** makes that creature tougher, by a fixed amount measured against what it
already is:

| | |
|---|---|
| **Health** | **×1.5**, rounded up, after anything its features grant |
| **Armour** | **+1** |
| **Every save** | **+1** |
| **Reactions** | **+1** a round (section 9, *A creature reacts*) |
| **What it deals** | **unchanged** |

**A share of its Health rather than a number**, because the roster runs from a Scrip to a god and
Health is the stated measure of a weight class — every number in it is a multiple of the one
creature that was measured. A flat +10 would make a goblin unkillable and the Troll King no
different. Armour and every save are flat **+1** because both are short integer ladders: armour
runs 0–4 across the whole catalogue and a save's numbers not much wider, so one step is a real step
at either end. The save is most of what a boss needs that Health does not give it — harder to hold,
to trick, to outrun and to shout down.

**It deliberately does not touch what the creature deals.** An elite that hits harder is a
different card: intent values are content, and a tick box that quietly rewrote what a creature's
own cards do would make one card mean two things. If a boss should hit harder, give it a boss's
gear or a boss's deck.

**Unticking it takes all of it back**, because none of it is stored: the numbers are derived every
time they are read. The one thing that does not come back is Health already lost — a boss cut to
30 of 45 that stops being a boss is a creature on 30 of 30, which is the same creature with the
same wounds.

### A common intent pool  **[BUILT 2026-11-02]**

> **One pool of shapes, and a creature draws the subset it has earned.** The NPC side was a single
> creature with a cosmetic variant: two statblocks identical but for the weapon, sharing one deck of
> six, so a Goblin Archer threw rocks exactly as often as the spearman did.

**A card says what a creature does; the creature says how far and how hard.** `Close In` is *move
your speed, then Strike* &mdash; three squares for a goblin, eight for a rush spider, off one card,
because `move` with no number means the creature's own `speed` and the Strike comes off whatever it
fights with. That is the split a player's card has always had: *a card half says what you do, the
item says how well*.

**A card earns its place by capability.** Each one lists what a creature must be able to do &mdash;
`flight`, `burrow`, `spray`, `pack`, `commander`, `drain` &mdash; and a deck is the subset those
capabilities allow. So **declaring a monster is declaring what it can do**, and a card added to the
pool joins every creature that already qualifies without anybody revisiting them.

**Two shapes need nothing at all, and three need only that the creature can move** &mdash; five
cards for anything with legs. The decks run from **7 to 17**, which overshoots the *5 to 8* above on
purpose: a deck that repeats inside one fight is a deck the players have read by round three.

That universal floor used to be eight, and eight was too many. Measured across the world's
forty-seven built creatures, those eight cards were between **67% and 100% of every deck in the
game**, median 80%: four cards in five were the same four cards whichever creature you were looking
at, and the Processor's deck was the universal eight and nothing else at all. Special cards sat on
top of that sameness instead of displacing it.

#### Temperament  **[BUILT 2026-11-04]**

**Every creature has exactly one of three temperaments, and some cards are only for one of them.**

| | |
|---|---|
| **Drilled** | It is part of something, and will spend a turn on the thing it is part of. Equivalent to holding a `shieldWall`, `bodyguard` or `commander` tactic &mdash; line infantry, walls that walk, and every officer. |
| **Feral** | No plan beyond the body, and the body is enough. |
| **Wits** | It can see past the thing in front of it. |

Three of the eight universals were never really universal, only universal in the data: *Set and
Wait* holds a reaction back for whoever comes, *Hold the Line* spends the turn putting Block on the
creature beside you, and *Take Stock* does nothing this round in order to shake a condition off.
Those are things a disciplined thing does. A Flat Bug drew all three, and so did a Goblin Chief, and
nothing in either deck could tell you which was which.

So those three are drilled-only and wits-only now, and each temperament carries cards of its own:
the feral side **gorges** on what is already down, **thrashes** everything within reach and goes,
and **knocks you down** &mdash; the only Prone in the pool, which for a roster of charging animals
was a gap rather than a decision. The clever side **picks the soft one** (going round a shield
rather than through it) and **spoils the ground** with a trap.

#### Three cards that belong to a creature

**One exception to earning a card, and it is three cards long.** Each exists because a creature's
whole stated point could not be said in capabilities:

| | |
|---|---|
| *The Hive Obeys* | The Queen *spends every turn on the army instead* &mdash; and draws the smallest deck in the game. |
| *Open the Hold* | A Skaah is *full of something worse*, and nothing in the pool let it out. |
| *Carry It Off* | A Processor *is what a scene looks like before the fight*, and had no card of its own at all. |

The budget is closed at three. A fourth would mean the capability that should have carried it is
missing, and the honest fix for a missing capability is a capability.

**`move` is the capability nothing declares.** It is derived from having legs, wings, fins or a
tunnel, and fourteen cards ask for it &mdash; eleven directly, and three through `flight`, `burrow`
or `swim`, which are ways of moving and so grant it. The reason to bother deriving it at all is the
Horde's Queen: she has none of the four, so she is the one creature who cannot draw *Close In*, and
hers is the smallest deck, eight cards since *Single It Out* gave every commander a Mark. A card whose text moves the creature and whose requirements do not say
so is a card she walks somewhere on no legs with.

> **And one card says *moves* and asks for nothing.** *Order* spends the commander's turn moving
> somebody **else**, which is why the requirement is written on what a card does and not on how it
> reads. The Queen draws it.

**One card carries no condition of its own.** *Envenom* is *Strike, and it carries whatever you
carry* &mdash; so a goblin's dirty trick, a slitherer's venom, a Keres' disease and a Strigoi's bite
are the same card and four different creatures.

#### One card reaches into a hand  **[BUILT 2026-11-07]**

Nothing an enemy did ever subtracted from a player's hand. Wounds and Taint **add** to a deck, and
Overloaded Spends two cards but the load is on your own back — so **every card a player lost, they
chose to lose**. That left one strategy with no counter at all: section 3 says you may turn your
whole hand sideways and calls it *"a character playing for their turns rather than their skin"*, and
against an enemy that can only deal damage, holding reactions is free.

| Card | Needs | Does |
|---|---|---|
| *Rattle* | `terrify` | ⚔ Strike. The target **discards 1 card**, their choice. |

- **Discard, never Spent.** Spent, off a card an enemy can draw every other round, takes the fight
  away; what a discard costs is the round, because the next cycle brings it back. It is the line section 8
  already draws between Burn and Spent, read from the other side of the table.
- **The player chooses which.** It is still a tax — a card out of your hand *now* is the thing
  Burn is priced on — and letting them choose is what keeps it from being a fishing expedition.
  **GM's choice is a different card**, and it belongs to an elite with a face-up reaction rather
  than to the pool.
- **It needs a capability and no temperament.** A shrieking thing and a calculating thing can both
  make you flinch, so `terrify` is what earns the card and nothing else gates it. The same keyword
  is what lets a creature put **Fear** or **Doubt** in your decks (section 8) — one keyword, a
  card and two intruders, the way `tainting` is both a printed effect and the keyword a sickness
  arrives under. Which of the two a source deals is what it attacks: the legs or the head.
- **It aims itself.** A player holding four reserved reactions has four things to lose; a player who
  spent their hand on their own turn has nothing to take and eats a plain Strike. Nothing has to be
  printed to make it the answer to a held hand — it simply is one.

**And nothing mills a draw pile.** The draw pile *is* the loss condition (section 8), so burning it
accelerates a defeat the player cannot interact with. The card that did it would be at once the
scariest and the dullest in the pool; if it ever exists it is a boss's once-a-fight, not a shape
anything earns.

#### Variants are deltas

A monster is a base and a handful of deltas. Numbers are **offsets**, so correcting a base moves
every variant with it; capabilities are `+added` and `-removed`, which is the only form that lets a
variant take something **away** &mdash; a Goblin Warrior is the one that does not run, and `-cowardly`
is how that is said.

And a variant has its own **`kind`**, because `kind` owns the deck and the intent card: the pair in
this world shared one, which is the defect the scheme replaces rather than inherits. The archer earns
*Loose* by being able to shoot, and the spearman cannot draw it.

> **A unique creature has no variants.** The Horde's Queen is *the one who rules it all*, and
> nothing in the code stops somebody giving her three; the validator does.

#### Every number is a ratio to the one that was measured

The goblin is **Health 5, Strike 3, armour 0**, and four of them against a starter Warrior is the
only fight this project has run. Nothing else in the roster has been simulated, so nothing else is
claimed: the table below is **ratios**, and the rule it obeys is the one in the next section.

| | Health | Strike | armour |
|---|---|---|---|
| a goblin, measured | 5 | 3 | 0 |
| Horde infantry | 5 | 3 | 1 |
| a lieutenant | 15 | 5 | 2 |
| a general | 25 | 5 | 3 |
| the Queen | 65 | 4 | 4 |

**What a starter world holds:** the goblin line, five creatures from one base. Forty-seven creatures
in a new world is a world nobody can find anything in, so the rest arrive one at a time through
`game.cardrpg.buildMonster("Mole Beast")`, with the deck its capabilities earn.

**And the twelve demons are absent.** Firma.md gives Watchers, Wanderers, Tempters, Djinn, Gheul,
Naga, Div, Estries, Familiars, Incubi/Succubi, Cambion and Imp as names with no description. Nothing
can be read off a name, so nothing is claimed.

### NPC gear and the armor rule

**A creature with no hands still fights with an item.** A mandible, a sting, a tail club and a
breath are all items with a **`natural`** tag: grown rather than carried, so they cannot be
disarmed, broken or looted. That costs no new mechanism &mdash; the sentence above already says NPCs
take their Strike from an item &mdash; and it keeps one knob setting how dangerous every monster is.
**A Disarm passes a natural weapon over**  **[RULED 2026-12-27]**: a dragon does not drop its teeth,
and a Disarm on a figure whose only weapon is its own body lands nothing. Gear a creature carries,
such as a Goblin Shield or a Mole Pick, is not natural: it can be knocked away or taken.

**NPC weapons are their own items, tuned separately from the ones players carry.** A Goblin Spear and a player's spear can both be called a spear and have different Strike values. This is deliberate: an NPC's weapon is the one knob that sets how dangerous it is, and it shouldn't be tied to what a hero of the same level wields.

Tune it with this rule:

> **Keep a weak enemy's Strike value at least 2 above the heroes' armor.**

Armor is subtracted flat from every hit, so against many small attacks it doesn't reduce damage, it *cancels* it. At Strike 2 against armor 1, half of every hit is gone before fate is drawn, and a swarm of enemies is no threat at all. At Strike 3 the same swarm is dangerous. Simulation of the starter Warrior (armor 1) against goblins showed this clearly: at Strike 2 the warrior won every fight losing 2 of 12 Health, and raising goblins to Strike 3 was what made groups of four a real fight.

**[RULED 2026-12-30] A creature's armour is its base plus what it wears**, the way a hero's is,
so a human's written armour is split: the kit's share is its armour, and the base is the rest. A
Holy Shield meets you with 4 -- Plate 2 and a Great Helm 2 over a base of 0 -- and the knight you
strip of its plate is softer by what you took.

The rule cuts the other way too: a hero who stacks armor turns whole enemy types off. Heavy armor's cost is its weight (equipment.md §3), not the Sidestep it blocks (*Blocked icons*, section 10), and don't let armor climb much past 2 or 3.

### Tactics

Monsters should be dangerous because of **how** they fight, not just their numbers. Every NPC type has:

1. **1–2 tactic keywords**: rules that give the NPC an edge in a specific situation, usually advantage.
2. **A target priority**: who it attacks when it has a choice.
3. **A deck that supports the tactic**: a pack creature has cards that move to surround, a sniper has cards that keep its distance.

A good tactic also gives players something to **play against**. If wolves get advantage when they surround you, standing in a corridor beats them.

Starter list of tactic keywords (to grow over time):

| Keyword | Effect | Counter-play |
|---|---|---|
| **Pack Tactics** | Advantage on Strike if another ally is adjacent to the target. | Fight in corridors, kill the flankers. |
| **Skirmisher** | After it Strikes, it may Move 1. | Ranged attacks, Grappled. |
| **Ambusher** | Advantage against targets that haven't acted yet this combat. It draws with advantage on initiative. | Scouting, acting before it does. |
| **Sniper** | Ignores cover from figures. Moves away when an enemy comes adjacent. | Close the distance, use walls. |
| **Shield Wall** | Adjacent allies count as in cover against ranged attacks. | Area attacks, flank around. |
| **Bodyguard** | Reaction: takes a hit instead of an adjacent ally. | Kill the bodyguard first. |
| **Brute** | Its hits push the target 1 square. | Stand with your back to a wall. |
| **Grappler** | On hit: target is Grappled (1). | Kill it, keep Ready/Move cards. |
| **Commander** | When it acts, one ally may Move 1. Allies lose this while it's down. | Focus it down. |
| **Cowardly** | When half or more of its group is down, the survivors break and flee. | Let them run, or chase for the loot. |
| **Tainting X** | On hit: the target gains X Taint — disease or corruption (section 8). | Avoid its hits, carry a cure. |
| **Venomous X** | On hit: **Poisoned X** (section 7) — Dazed, and X a turn past armor. | Kill it first, or carry an antidote. |

**[RULED 2026-12-26] Foundry applies every tactic, and the chat line names it.** *Pack Tactics*,
*Ambusher* (both halves), *Shield Wall*, *Grappler* and *Brute* are a draw, a condition or a push.
*Tainting* and *Venomous* ride the creature's own intent cards. **[BUILT 2026-12-27]** The five that
are about where a creature goes are played the same way:

- **Skirmisher**: after its Strike, hit or miss, it steps 1 square to the free square furthest from
  its enemies, if one is further than where it stands.
- **Sniper**: an enemy arriving next to it is answered with a step out of reach, a Sidestep paid
  from its reaction budget. **[BUILT 2026-12-30]** Its shots ignore cover from figures, which is
  *Shield Wall* and a Tactic's formation (*Cover*, section 11).
- **Bodyguard**: the blow that would drop an adjacent ally is taken by the bodyguard instead, paid
  from its reaction budget, exactly as a player's Bodyguard answers it.
- **Commander**: at the start of its turn, the ally nearest the enemy nearest the commander, not
  already beside an enemy, steps 1 square toward that enemy.
- **Cowardly**: when half or more of its group (every creature of its kind on the scene) is down,
  the Cowardly ones still up break. Each of their turns is a walk away from the nearest enemy at
  full speed, and their intent is not played.

Every one of those steps is a real walk, so arrivals, traps, ground and held shots answer it.

Target priorities: **Nearest**, **Weakest** (lowest Health), **Caster** (anyone who Cast last round), **Last attacker**, **Leader** (GM's choice).
**[BUILT 2026-12-30]** At the start of a creature's turn Foundry aims it for the GM and chat says
who and why. Ties go to the nearest, and so does a Caster with nobody casting or a Last attacker
nobody has struck yet. Leader is still the GM's, and the GM may always aim elsewhere.

**A target priority is a rule, and that is why the GM may not see a hand.** Hand *contents* are
private from the GM as well as from the other players
([../foundry/hud-spec.md](../foundry/hud-spec.md) §7), because every priority above reads something
**public** — distance, Health, who Cast, who struck last. Let the GM see hands and *Weakest* quietly
becomes *whoever has no Parry left*, which is the one read that would make holding a reaction
worthless. The privacy is not there so that players can bluff — there is nobody to bluff (section 3,
*Showing a card*). It is there so that a declared priority stays declared.

### [RULED 2026-12-12] Cowardly is group morale

**Cowardly** now reads *when half or more of its group is down, the survivors break and flee*, the
replacement below, and it is off the **Goblin Archer**, which inherited it from the goblin and is
exactly the ranged type the last paragraph keeps it off. The GM plays it, as before: the engine does
not move a fleeing creature. The finding as it stood:

Simulation shows **Cowardly as written hands back more than Pack Tactics takes**. Against one starter
Warrior, four goblins with Pack Tactics win 20.3% of fights; the same four with Pack Tactics **and**
Cowardly win only 7.4% — worse than four goblins with no tactics at all (9.0%). Each goblin runs as
soon as *it* is hurt, so the group is ground down one deserter at a time and never reaches the
dangerous part of the fight.

The proposed replacement, which makes the threat scale with group size instead (four goblins win
11.5%, five goblins 37.3%):

> **Cowardly** — When half or more of its group is down, the survivors break and flee.

The pack holds while it is strong and breaks together, which keeps the early fight dangerous and
turns the rout into a moment the players earn. Either way, **a Cowardly monster is worth less than
its stats suggest** — price it lower, or make the escape cost the players something: the ones that
got away warn the next camp, carry off the loot, or come back with friends.

Simulation also shows **Cowardly should never go on a ranged NPC**: a *Sniper* already retreats when
something closes on it, so a flee tactic on top is redundant, and with group morale it makes the
archers walk away healthy — turning the hardest fight in the test set into one of the easier ones.
Keep Cowardly for melee types.

See [../sim/analysis-2026-10-27.md](../sim/analysis-2026-10-27.md), finding 4.

---

## 10. Icons

Card space is limited, so card halves use **icons** wherever possible. Text is only for effects icons can't express.

The full set, with counts and where to source it, is in [icons.md](icons.md). The glyphs below are placeholders.

| Icon (placeholder) | Meaning |
|---|---|
| ⚔ | Strike |
| ✦ | Cast |
| 🛡 | Defend |
| 🧪 | Use |
| 👣 + number | Move X |
| ⇄ | Ready |
| ⚡ | Reaction |
| +1 / −1 next to an icon | Modifier to that action |
| ◎ + number | Range |
| ✸ + number | **Blast**: area of that size, hits **everyone** in it, allies included |
| ✵ + number | **Aimed**: area of that size, hits **only your enemies** |
| ✚ + number | Heal X |
| ⊕ | Advantage |
| ⊖ | Disadvantage |
| 🔥 | **Spent**: playing this half puts the card out until you rest |
| ⤵ + number | **Burn X**: discard X other cards from your hand to play this half |

Example card written with icons:

```
┌──────────────┐
│ DRAW STEEL   │
│ ▲  ⚔         │
│ ▼  ⇄         │
│ ⚡ –          │
└──────────────┘
```

### [RULED 2026-12-12] Silenced is the one condition that can leave a hand with nothing to play

**Besides Halted, which takes the turn away by design (section 7), Silenced is the one condition
that can empty a turn.** **[2026-12-25]**

**Silenced blocks ✦ Cast**, and a caster plays spells off card halves that show it — so a Silenced
caster whose hand is all ✦ has the turn the blockquote above forbids. Nothing does this to a
fighter: Disarmed costs you that item's ⚔ and your ⇄ Ready, and you can still fight with what is left
in your other hand, or with your fists.

It is not quite nothing, because a blocked icon takes card halves and never the card's printed
reaction, so the hand still answers on other people's turns. But a reaction is not a turn.

The fix is a **content** rule rather than a rules change: a floor for the caster deck. A hand is 5
of 16, so for *k* cards carrying a non-✦ **primary**:

| Non-✦ primaries in 16 | A Silenced turn is playable |
|---|---|
| 4 | 81.9% |
| 6 | 94.2% |
| **7** | **97.1%** |
| 8 | 98.7% |
| 10 | 99.9% |

**Seven is the floor.** Seven cards with an ordinary primary (a Move, a Ready, a staff's ⚔) make a
Silenced turn playable 97.1% of the time. The caster deck has exactly seven: Turn the Blow ×2, Back
Away ×2, Wand Work, The Second Breath and The Crooked Word. Eight would buy 1.6 points at the cost of
one of the nine spell halves, and that cost is a caster who casts less in every fight to be safer in
the few where someone Silences them. Below six it is a coin-flip whether magic's hard counter is
also a lost turn, and *that* is the version of Silenced nobody should playtest. The validator pins
the floor for every starter deck.

### Blocked icons

Because each card half is built from icons, **features and conditions can block icons**:
- If an icon is blocked, you can't play any card half that shows it.
- The other half of the same card may still be playable.
- A blocked icon never takes the card's printed reaction. Only a drawback, an injury, being Stunned
  or Unconscious, running low on stamina (§8) and **Grappled** take a reaction. **[RULED 2026-12-25]**
  Grappled takes the **Sidestep** by name: held, you cannot step out of reach either.

Examples:

| Source | Blocks |
|---|---|
| **Grappled** (condition) | 👣 Move |
| **Silenced** (condition) | ✦ Cast |
| **Disarmed** (condition) | ⇄ Ready, and ⚔ with the disarmed item |
| **Heavy Armor** (item rule; its price is the weight) | ⚡ Sidestep reactions |

---

## 11. Grid, ground and movement

> **Leaving is free. Arriving is answered.** There are no opportunity attacks in this game — you may
> walk away from an adjacent enemy for nothing — but an enemy that **arrives next to you** hands you
> a *Sidestep* or a *Set Spear*. **Arriving means it took a step and was not adjacent before**: an
> enemy already in your face that shuffles a square has not arrived and hands you nothing.
>
> That asymmetry is the whole positional grammar, and it is the reverse of most games: it is why a
> bow is dangerous, why closing is the hard part, and why
> **mobility is the most valuable thing in a starter deck** — worth **29 points of win rate** against
> a mixed group and **nothing at all** against pure melee
> ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §6).

**[MEASURED] The *answer* half of that grammar is now measured too, and it is the same card**
(*Sidestep*, below). ⚡ Sidestep had no implementation at all until 30 October — it was a word printed on *Advance*, so
every figure this project had published was measured with one of the starter deck's four reactions
inert ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §10). Firing it is worth
**+3.6 points** against five spears, **+1.5** against four, and **nothing measurable** against a
mixed group — the exact mirror of its own primary:

> **Advance's two halves are valuable in opposite fights.** Move 3 is worth 29.5 points against
> archers and nothing against spears; the Sidestep is worth 3.6 against spears and nothing against
> archers. One card, never dead, and never good at both ends at once — which is what a positional
> card should look like.

**The sentence above used to say "ends its movement next to you", and that wording was worth a point
or two of win rate on its own.** Read literally it also answers an enemy that was already adjacent
and merely shuffled, which is a free disengage rather than an answer to an approach — 67.5% against
69.5% on five spears, and 0.45 sidesteps a fight against 0.77. **Arrival** is what the heading always
meant, so that is what it now says, and the same clarification governs *Set Spear*.

Combat uses a square grid. All distances use **Chebyshev distance**: distance = the larger of the horizontal and vertical difference, so a diagonal step costs 1, the same as a straight one. (In Foundry: grid diagonal rule "Equidistant".)

- **Movement:** Move X = up to X squares.
- **Adjacent:** the 8 squares around you. Melee Strikes target an adjacent enemy unless the item says otherwise.
- **Range X:** count squares to the target, the same way as movement.
- **Line of sight:** ranged Strikes and Casts need a clear line from the center of your square to the center of the target's. Walls block it.
- **Area X:** hits the target square and all squares within X of it. Fate is drawn once for the whole attack (section 5).

### Blast and Aimed

Whether an area spares your friends is a property of the **item or card**, and it has its own icon:

| Icon | Kind | Hits |
|---|---|---|
| ✸ X | **Blast** | Everyone in the area — enemies, allies and you, if you're in it. |
| ✵ X | **Aimed** | Only your enemies. |

**Your own Blast ignores your armour.**  **[RULED 2026-11-27]** You set it off and you are standing
*inside* it rather than facing it, so there is no front to put a coat between. An ally caught in it
keeps their armour; so does an enemy. This is the one place an area goes through a coat, and it goes
through yours.

> **Why, and it is a measurement rather than a flourish.** The half of the Blast rule that is
> supposed to deter you was switched off exactly where it was needed. A Fire Wand casts for **2**,
> armour comes off every hit, and a caster in **Plate** has four points of it — so the
> best-armoured caster in the game stood in their own fire for **nothing at all**, and a caster in
> Leather paid one point. `sim/combat_sim.py` measured what that was worth: a caster who refuses to
> catch themselves loses **12.8 points of win rate**, because the extra enemy the footprint covers
> is worth more than the point or two it costs them
> ([../sim/analysis-2026-11-28.md](../sim/analysis-2026-11-28.md) §5).
>
> So the deterrent had to scale with the spell rather than with the coat. It is deliberately
> **narrow**: nothing an area does to an enemy changes, so this does not become a free armour bypass
> competing with the eight items that buy *ignores N armor* and pay for it.
>
> **And it is worth 2.8 points of the Caster starter deck**, measured at 3000 fights a cell: that
> chassis reads **+4.8** against the Warrior's deck with the coat applying and **+2.0** with it
> ignored. A rule that cost nothing would not have been worth writing; this one costs about what
> the deck's own wand is worth being careless with.

Blast is the default and the cheaper one: a Fire Wand doesn't care who it burns. Aimed belongs on precise or discriminating magic, and what it costs depends on the size of the area.  **[RULED 2026-12-14]**

- **Aimed 1** costs a small premium over the same Blast, with no step in tier. A careful caster can almost always slide a nine-square footprint off their friends and still catch the foe, so Aimed only saves the casts where they can't.
- **Aimed 2 and up** costs more: a higher-tier item, a specialization, or a formula with a price attached. Don't make it common. A wide Blast among friends has no open ground to slide to, and that is the main reason to care where your party is standing. What it costs is downs and healing more than lost fights.

> **[BUILT 2026-11-27] Blast was prose the engine did not resolve, and now it resolves.** An area
> was **targeted by hand**: `resolveAttack` took the targets the player selected, and `area` was
> read for one thing only — the disadvantage a Ranged or Area attack takes with an enemy adjacent.
> Nothing computed a footprint, so nothing ever put an ally or the caster inside one. A player
> aiming a Fire Wand simply did not target themselves, and *allies and you, if you're in it* cost
> nothing unless a GM enforced it by eye.
>
> **An Area now resolves against everything standing in its footprint.** The player still picks a
> creature and the area is measured from the square that creature is in — the smallest change that
> makes the rule real. One fate draw for the whole action, as §6 already required, and a Blast
> catches allies and the caster where an Aimed area passes over them.
>
> **[BUILT 2026-12-12] Aiming at an empty square** was the half that was missing, and it was a
> targeting question rather than a resolution one: a player who wants to catch two and spare
> themselves can now put the centre on open ground. An area Strike or Cast (or an area condition)
> played with nobody targeted asks for a square, and the footprint is measured from it. With no
> figure chosen, the one the advantage read and the fate draw come off is **the caught figure
> nearest the square**. The square is asked for **before anything is paid**, the card and a
> spell's price alike, so a player who backs out of the square has spent nothing. And a Strike with
> no area and nobody targeted is refused at the same point: it used to warn *Target a token first*
> after its card had already gone to the discard. Item Uses with an area (a Firepot) are not
> covered: they still take a target.
>
> **[CHANGED 2026-12-24] Nobody targeted is a play, not a refusal.** A single-target Strike or Cast
> with nobody targeted now resolves: it draws its Fate, the result card says the damage and that
> the GM places it, and a bare condition with nobody targeted is said in chat for the GM to apply.
> The tray also plays one staged half on its own; the other half stays open for the turn.
>
> **[MEASURED 2026-12-14] What a Blast costs in a party.** `sim/party_sim.py` put a Fire Wand
> caster in a party of two, three and four against brutes, calibrated near 60%
> ([../sim/analysis-2026-12-14.md](../sim/analysis-2026-12-14.md), re-measured with the fixed
> caster planner in [../sim/analysis-2026-12-14d.md](../sim/analysis-2026-12-14d.md)). Win rate
> against the Blast as written, the caster minding the party:
>
> | | 2 / 3 / 4 heroes |
> |---|---|
> | area 1, Aimed | +0.9 / +1.5 / +2.0 |
> | area 1, a caster who never looks | −0.4 / −2.1 / −3.0 |
> | area 1, power 3 (the exchange rate) | +23.8 / +25.5 / +24.9 |
> | area 2, Aimed | −0.9 / +0.6 / +0.2 |
>
> **At area 1, Aimed is a convenience**, worth less than a tenth of a point of power. A caster who
> minds the party already slides the footprint onto open ground and still catches the foe. **From
> area 2 up it is what the table says it is:** a careful Blast puts 1.6 to 5.5 Health a fight into
> the party, and Aimed takes *someone went down* from 77–93% of fights to 69–88%. The price is
> paid in downs and healing more than in wins, which is why an area-2 Blast still wins nearly nine
> fights in ten.
- **Blocking:** you can move through allies but not through enemies. **[BUILT 2026-12-30]** The
  reach Foundry highlights walks through an ally's square and never ends in it.
- **Big figures:** a figure covers every square its token covers.  **[RULED 2026-12-12]** Distance,
  adjacency and reach count from its **nearest** square, so a 2×2 troll is adjacent to everything
  around its whole edge. The legends (Baal Fagor, Mother Longhand, The Land Jelly, The Queen, The
  Cat God, The Troll King) are **3×3**; the Dragon, Sea Serpent, Mountain Troll and Div are **2×2**; everything
  else is one square.

### Sidestep

**Leaving is free; arriving is answered.** An enemy that **arrives** next to you hands you
a ⚡ Sidestep, and *arriving* is the load-bearing word: the square has to be new **and** the enemy has
to have been out of reach before it. A goblin already in your face that shuffles one square has not
arrived, and answering that would cost a card for nothing.

The step is to **any free square out of that enemy's reach**. A Sidestep neither redirects nor
reduces — what it does is break the reach, so the Strike that was coming finds nobody — which is why
a step that leaves you adjacent would spend a card for nothing. Cornered, with no legal square, the
card stays in your hand.

**One square, unless the card prints a number.** *Sidestep 2* is a longer step and nothing else:
still any free square out of that enemy's reach, just further out.

**Or you answer instead of leaving.** ⚡ **Counter** is the other thing an arrival can be met with —
*an enemy that arrives next to you takes your Strike* — and it is flat, draws no fate, and nothing
answers it (section 3). Both may fire on one arrival: **every Counter strikes first**, and then,
if the enemy is still standing, every Sidestep steps (section 3, *Every Counter, then every
Sidestep, then one Heckle*, gives the order).

It asks two things of the weapon, and both ends matter: **reach 2 or more**, because a counter is
what a shaft is for and not what a knife is for — and the ability to hit the square **next to you**,
which is where the enemy has just arrived. So a **Halberd** or a **Trident** counters and a **Pike**
does not: a pike is useless adjacent, which its own entry has said since it was written
([equipment.md](equipment.md) §2).

### Cover

**A figure in cover is behind something, and ranged Strikes and Casts against it have
disadvantage.** The advantage table (§6) has cited this section for cover since the first draft;
this is the rule it was pointing at.

| Cover from | What it is |
|---|---|
| **figures** | anyone standing in the way — an ally as readily as an enemy |
| **obstacles** | a low one: a crate, a table, a cart, a parapet, the lip of a trench |

It is the same disadvantage either way, and the two are distinguished for exactly one reason:
**high ground** takes away cover from figures and leaves cover from obstacles standing (*Ground*,
below). Some things ignore both, for example *Moth-wing Fletching*
([equipment.md](equipment.md) §8.3) and the Eternal Spirit's miracles.

Two limits on it:

- **Melee Strikes against an adjacent target ignore cover.** You are both behind the same crate.
- A **full** obstacle — a wall, a pillar — is not cover at all. It blocks the line, and you cannot
  target through it. **[BUILT 2026-11-09]** This is the one half of this section the engine does
  compute, and it computes it in one place: a held shot (*Facing, and the held shot*, section 3),
  which is the only attack in the game that chooses its own target. Everywhere else the player is looking at the wall.
  **[BUILT 2026-12-30]** A ranged attack whose line crosses a wall still resolves, and its chat card
  says so, the way it says a Strike was out of reach.

**[BUILT 2026-12-30] Which kind is which in Foundry.** The cover box on a token and a square of
cover ground are **obstacles**: somebody put the thing there. A creature's *Shield Wall* and a
Tactic's formation (*The Line of Vax*) are **figures**. A ranged attack from high ground at a
target off it, or a *Sniper*'s, ignores cover from figures; cover from obstacles stands.
*Shield Wall* covers against ranged attacks only, so an area comes over the shields, and a
shield on the target's far side from the attacker covers nothing: flanking it means coming round
to the side the shield is not.

> **The GM marks cover; the grid does not compute it.** Tracing the line past every figure on the
> board would put a disadvantage on most shots in a crowded fight — which is a defensible rule, but
> not one to switch on quietly. So cover is **declared**, the way Prone is visible, and a fight
> where nobody declares it plays exactly as it did before. The list above is what the GM is
> deciding *about*; it is not an instruction to the grid.
>
> **[CORRECTED 2026-11-28] This used to end *every win rate this project has published was
> measured without it*, and that was false when it was written.** `has_cover` has been in
> [combat_sim.py](../sim/combat_sim.py) since its first commit, and it is asked on one side: a
> goblin archer whose line crosses another goblin shoots at disadvantage. So cover from figures
> is in **every published figure**, for the monsters' shots — and it is not small.
> Switching it off costs the hero **5.2 points** of win rate against 2 spears and 2 bows and
> **2.9** against four bows, because the bodies in the way are the archers' own allies
> ([analysis](../sim/analysis-2026-11-28.md) §8).
>
> **The hero's side was the half that was missing**, and it is built now behind
> `cover_both_ways`, off by default. It costs a hero with a **bow** about a point, and it moves
> **no published scenario at all**, because the hero swings a sword in every one of them.

### Ground

Three kinds of square, and all three were being used by spells before any of them was defined.

| | What it is | What it does |
|---|---|---|
| **Difficult ground** | rubble, water, thorns, ice — or a spell that says so | each square of it costs **2** of your Move instead of 1 |
| **Shadowed** | any square with no clear line to a light source. Indoors by day or out by night, the GM marks them; at night in the open, **every** square is shadowed | nothing on its own — it is what **Shadow Magic** reads (way-cards §3.4) |
| **High ground** | a square the GM has marked above its neighbours | shooting from it down, **the target gets no cover from figures** — only from obstacles |

**Difficult ground is the only one that costs anything**, and it costs Move rather than forbidding it,
so a Move 3 crosses one square of rubble and stands on the second. Spells can create it, and some
cards and Tactics ignore it, for example *Light Feet* (way-cards §3.3) and the Burglar's *Through the Window*.

**Shadowed carries no rules at all**, which is deliberate and is the same decision as an **opening**
(§7): a whole school reads it, and if the square itself did anything the school would be reading a
bonus instead of a battlefield.

**High ground removes a penalty rather than adding a bonus.** That is on purpose — positioning is
already the strongest axis in the game, so the reward for taking the hill is that figures stop
shielding your target, not a flat plus.

> **There is no universal flanking rule, and there is not going to be one.** Positional rewards in
> this game belong to the **specializations** where they come naturally: an Assassin has advantage
> against an enemy while an ally stands on its far side, an Archer holds a shot on the ground they watch,
> a Guardian stops an enemy sliding past ([way-cards.md](way-cards.md) §2.5). Each reward is
> somebody's and rewards its own position, which adds decisions; one flanking rule would reward every
> character for the same thing, which only adds power to the axis that already has the most. It is what the **ground** resource a specialization pays in
actually buys ([leveling.md](leveling.md) §5a.1).

### Falling and environmental damage

A fall deals **2 Health per 10 feet (3 metres)** actually fallen. Count full increments. A short
drop onto a safe surface needs no damage draw. If the landing is itself dangerous, the GM can
call it a separate hazard. A shove over an exposed edge can cause a fall, and a handhold or
secured rope can stop one.

For a fall, drowning, smoke or exposure, draw **one Fate card** from the affected figure's
deck when they take the damage. **Add the printed number** to the base damage and stop at 0.
Miss, Critical and Wild leave the base damage as printed. Their usual deck effects still apply.
Environmental damage ignores armor and Block. A fall that deals damage leaves the figure Prone.
Use the ordinary Wound and injury rules if the damage drops a figure to 0.

For ongoing danger, tell the players the base damage, when it applies and what ends their
exposure. A submerged passage might deal 2 Health each turn after a chance to reach air. Choking
smoke might deal 1 Health each turn inside it. Severe cold might deal 2 Health for an exposed
leg of travel. Adjust the base to the danger at hand and draw separately for each exposure.

### Forced movement

A push, a pull or a throw moves a figure a stated number of squares in a straight line. The **mover**
does not choose the path and the **moved** does not spend Move.

- It **is** movement for everything that cares: it can set off a *Sidestep*, and it ends a turn's
  worth of standing still.
- It **ignores difficult ground** — you are being thrown across the rubble, not walking it.
- **Fear is not forced movement.** The square a Fear card sends you is your own step, so a Tactic
  that stops forced movement (*Immovable*, *The Line*, *Roots*) does not stop it.
- It cannot push a figure into a wall or another figure. It stops in the last square it can reach.

*Undertow* (way-cards §3.5) is the first miracle that does this, and it was written before the rule
was.

> **[BUILT 2026-11-16] The rule is the engine's now, and the one field that says it is `shove`.**
>
> `forceMove` walks the figure one square at a time along the line between the two of them, and
> every clause above is a line of it: positive **pushes** away and negative **pulls** toward, so a
> push, a pull and a throw are one mechanic with a sign rather than three fields; nobody's Move is
> touched; difficult ground costs nothing because that is a multiplier on Foundry's ruler and this
> does not use the ruler; and it **stops in the last square it can reach**, which is a result and
> not a refusal — the chat line says it moved two of three and what stopped it.
>
> **`immovable` is the one thing that refuses it**, and that completes the Ironclad's *Immovable*.
> **[SUPERSEDED 2026-12-31]** It once read *and difficult ground costs you nothing* as well; that
> half was cut, and *Immovable* is forced movement only.
>
> *Shield Bash* draws Fate for a Strike without damage. On contact it **pushes 2**. The striker
> can use a separate Move to step into the vacated square. *Undertow* moves everything in its area
> **1 square you choose**, so the caster chooses each direction.
>
> **[BUILT 2026-11-16] *It can set off a Sidestep* works, and proving it fixed the arrival hook
> for everything else.** A shove updates the token, so the arrival machinery runs on it exactly as
> it does for a drag. Asked by pushing a figure onto a zone and looking for the condition, it
> answered true once and false once — and chasing that down found that `onArrival` had been
> comparing a position that lags during a move, and had therefore been returning early for **every**
> arrival, however caused. See §4's note on the hook. Driven now, twice running.

### Ranged in melee

If you make a **Ranged** Strike or an **Area** Cast while an enemy is **adjacent** to you, you have **disadvantage**.
This is the one generic rule. Items or features can make exceptions (e.g. a feature "Point Blank: ignore the ranged-in-melee rule").

A weapon you can both swing and throw — a Dagger, a Spear — is **not** ranged against the enemy
beside you: that is a stab, and a stab is a melee Strike. It is a throw, and ranged, when the target
is further away. **[2026-12-12]**

### Ground, from a vocabulary nothing read to five phases built  **[CLOSED 2026-11-28]**

**This section was titled *[OPEN] Ground is written down at every layer and read at none*, while
its own order-of-work table below marked all five phases built.** The heading and the state
table outlived what they described, which is the failure this document warns about everywhere
else: a plan left standing where a result belongs reads as the result.

The scope is kept below as the record of the reasoning, because the reasoning still holds.
**What changed is the state column.** When it was written:

| Layer | State |
|---|---|
| `CARDRPG.groundShapes` | six: line, area, adjacent, wholeMap, square, underfoot |
| `CARDRPG.groundEffects` | six: **cover, difficult, shadowed, high, impassable, trap** |
| The card schema | a `ground` field with validated choices, plus `damage` |
| Content | **eight** steps make ground; **twelve** entries read a shadowed square |
| The engine | **nothing** — and now `groundAt`, `groundFor`, `layGround` and `groundChips`, all five phases |

*Longer Shadow* and *The Borrowed Dark* are the only steps in the game whose whole content is a
`ground` block, so they are the only two that announce literally nothing when played.

**Two decisions are already made and this scope keeps both.**

**It must not place the zone.** The schema says why: *where a three-square line goes is a judgement
about the map, and the one thing worse than no automation is automation that puts a wall through
the party.* The card says the shape and what it does; a person says where.

**It only has to know which squares are in which state.** Shadow Magic says why: *movement is a
sentence the table applies, so the only thing the engine would have to know is which squares are
shadowed.* This is not a terrain-cost system with a rules change behind it. It is square state, and
the precedent is **cover**, which has always been *a declared state, not a line traced across the
canvas*.

#### Where it lives: a Foundry Region

Measured in the running game rather than assumed, on **Foundry 14.369**: `scene.regions` and
`RegionDocument` are there, a grid-aligned region can be created and deleted, `testPoint` answers
whether a square is inside one, and the behaviours shipped with it include **`modifyMovementCost`**,
`defineSurface`, `teleportToken` and `executeScript`.

That last list is the finding. **Difficult ground is a built-in**, which is the opposite of what
this project assumed when it wrote eight Tactics around terrain it believed it would have to
invent. A zone is therefore a Region carrying our own flag:

    region.flags.cardrpg.ground = { effects, damage, condition, intensity, duration, round, by }

Regions draw themselves, persist with the scene, survive a reload, and a GM can edit or delete one
by hand without the system's help — which is the same reason cover is a checkbox rather than a
calculation.

#### The shape of the reader

One question, asked in one place, answerable by somebody else:

    groundAt(scene, point)   the set of properties active on that square
    groundFor(actor)         the same, for wherever they are standing
    Hooks.callAll("cardrpgGroundAt", scene, point, answer)

Consumers ask for properties and never name a zone. **A property is a declaration in config, not a
branch in code** — the pattern `conditions` already uses for `blocks`, `setAsideBy` and
`damagePerTurn` — so a seventh property is a config entry, and a module may add one or redefine
what an existing one does. That seam is deliberate and it is the lesson of `turnOf`: this project
has twice written the same answer in two places and been wrong in both.

#### Order of work

| | | Unlocks | |
|---|---|---|---|
| **0** | The zone, the reader, both seams, expiry by comparison, and the two shapes that place themselves | the eight steps stop being silent | **built** |
| **1** | `cover`, and every property readable on the HUD | six Shadow Magic formulas, and cover joins the branch that already reads a declared one | **built** |
| **2** | `damage` and the zone's condition | *The Sphere Entire*, *The Standing Flood* | **built** |
| **3** | `difficult` and `impassable` through `modifyMovementCost`; `trap` sprung on arrival | *Set*, *Spoil the Ground*, *Unmake the Ground* | **built** |
| **4** | `ignoresGround`, a rule a node sets aside; and `high` joins the vocabulary | *Through the Window*, *Immovable* | **built** |

**Twenty-one Tactics name ground, and phase 4 wired two of them**, which is worth being exact
about. Four want the same single thing -- *you ignore difficult ground* -- and that is a shape this
project already had: a node grants an exemption, the character derives it, and the one reader
applies it, exactly as `freehandCast` and `castsSilenced` do. The **Burglar** and the **Ironclad**
say it unconditionally and are built. **Household Magic** says it *indoors* and **The Grey** says
it *into a square adjacent to an enemy*, and both of those conditions are a person's judgement, so
both stay the table's.

**`high` was added because two Tactics had been naming it all along.** Brendan's *Roots* makes a
square you have held *high ground for you* (**[RULED 2026-12-31]** no longer: high ground only takes away cover from figures, which the engine never traces, so *Roots* now holds you on the square instead), and Spiritualism's *Something Is Always Listening*
read *shadowed, high ground or difficult ground* -- a list of three of which this set held two.
(**[RULED 2026-12-27]** The GM marks all three where everyone sees them, so knowing them was
worth nothing: that Tactic now finds an Invisible enemy within 6 instead.)
No card makes high ground and none should: a hill is something a map has, not something a spell
leaves behind. A GM ticks it, and whoever stands there sees it.

The rest are still waiting, and on three things rather than on ground:

| What they want | Who | State |
|---|---|---|
| **forced movement** | *The Line*, *The Door*, *Nobody Falls Beside You* and four more | **built 2026-11-16** — `forceMove` and the `shove` field, and `immovable` refuses it, which is the Ironclad's half. This row read *no representation at all* two screens below the note that built it |
| **cover from figures** | *No Shelter for the Guilty*, *The Line of Vax* | deliberately absent **from the engine**, which declares cover rather than tracing it. **[RULED 2026-12-30]** So the two are said in what it can tell apart: *The Line of Vax* puts you **in cover against ranged attacks**, and *No Shelter for the Guilty* takes **every** cover from enemies against your Casts (Casts only since 2026-12-31). Both are built (`tactic-rules.mjs`) |
| **a zone that is difficult for its maker's enemies only** | *Roots* (and, until 2026-12-31, *The Ground You Chose* and *The Dead Are Furniture*) | **built 2026-12-30.** A zone may name its owner and say it is ground only for the owner or only for the owner's enemies (`zoneAppliesTo`). Foundry's ruler charges everybody alike, so a one-sided zone is charged by this system's reachable-square highlight instead. The trail lasts until the Trapmaker's next turn, *Roots* for the fight, and a corpse is difficult ground for a necromancer's enemies wherever it lies |

Phases 0 to 2 needed no movement machinery at all, which is what made them the sweet spot: they
are most of the card content, and the rule this document already states about **forced movement
ignoring difficult ground** stays a sentence the table applies.

**And it stays one after phase 3, which is the limit worth stating plainly.** What
`modifyMovementCost` moves is **the ruler**: drag a token across difficult ground and Foundry's
own measurement charges double. Nothing in this system spends a Move for anybody, so what the
engine now does is put the number on the screen during the drag instead of in somebody's head.

**`impassable` cannot be said at all.** That behaviour's cost is capped at five with a step of a
quarter, so the most a region can be made to cost is five times an ordinary square -- dear, and
not a wall. A wall is still the table's, and a GM who wants one has Foundry's own walls.

Three properties are therefore enforced outright (`cover`, `trap`, and the zone's damage and
condition), two are measured and spent by a person (`difficult`, `impassable`), and the HUD's chip
says which of the three a square is doing to you.

#### Traps  **[BUILT 2026-12-01]**

A square may be a **trap**. Whoever enters it sets it off, **on the way as much as at the end of a
move**  **[RULED 2026-12-27]**: a figure dragged across a pit meets the pit. A trap that drops the
figure, or leaves it unable to Move, holds it on that square and the walk ends there. Ground is
entered on the way too, so wading through water leaves you Wet; arriving next to an enemy is still
read where the move ends. Only a walk or a shove crosses the squares between: a figure set down
somewhere else (a swap, a flight, a Sidestep) passes over nothing and meets only where it lands.

- **A trap is a saving throw: Agility 3 or Shadow 4**, unless the trap prints its own numbers (the
  Bear Trap's are *Might 3 or Agility 4*). You got out of the way, or you saw the trick. The figure
  plays approach cards and draws Fate like any other save (§7), meeting either number saves, and
  the chat line names which approach answered it.
  - *Why those two.* Agility is the obvious one. **Shadow** is there because the Way of Shadow is
    where traps are made — *Set* is the Trapmaker's card — and the people who set them are the
    people who spot them.
- **Partial halves the damage**, rounded down, through the same band every other save uses.
- **It springs whether or not it catches you**, which is what *the first to enter* means: you set it
  off and jumped clear. A dodged one-time trap is still spent — otherwise a good save would leave
  it armed for the next figure, and the card would be worth more against a nimble enemy than a
  clumsy one.
- **A trap springs once, unless it says it stays.** *Set* is *an adjacent square; **the first**
  enemy to enter takes your Strike value*; *Spoil the Ground* is *one square within reach is a trap
  now, **and stays** one*. A one-time trap clears the square; a persistent one keeps biting. A GM's
  own region has a tick for it, on by default.
- **The damage meets no armour**, which is true of every zone's damage and always was. What it meets
  now is the saving throw.
- **A sprung trap draws a card.**  **[BUILT 2026-12-03]** Twelve cards, seven faces, shared by the
  whole table like the critical deck — and the card is turned face up and read out whatever the
  save did, because the trap was what it was before you jumped. **The teeth only reach you on a
  failure:** a Partial halves the damage and also means the mechanism missed, so the save's four
  results stay four things rather than three and a half.
- **What sets a trap off and what it covers are two different footprints.**
  **[BUILT 2026-12-04]** The **trigger** is the zone you can see drawn on the map; the **effect** is
  how far the going-off reaches around whoever set it off, and it may be larger, smaller or the
  same.
  - A **Bear Trap** is one square and one ankle: trigger 1×1, effect 1×1.
  - A **Choke Jar** is one square to tread on and nine squares of gas: trigger 1×1, effect
    3×3. So is a *Striker Pot* and a *Hush Stone*.
  - **Caltrops** are a 3×3 trigger that never stops being one — the iron bites whoever walks
    on it, every time anyone does — and each bite reaches one boot.
  - A **Snare Line** is three squares in a row, **aimed by the facing**: turn the token and the line
    turns with it.
  - **Everyone in the effect gets their own saving throw**, because a figure two squares from the pot
    is not the figure who trod on it. One card is drawn for the whole going-off, which is the
    critical deck's rule about a Blast said again: one card, and everybody it caught gets the same
    answer.
  - **And what a burst LEAVES is ordinary ground.** A jar that breaks lays its gas over the effect
    for the rounds its own duration says, counted from the moment somebody tread on it rather than
    from the moment it was set down.
  - **Most of them can be thrown, along the facing.**  **[BUILT 2026-12-04]** A placement may name
    a **range** in squares, and it lands that far ahead of the thrower: caltrops two squares off, a
    Choke Jar three, a Spike Board shoved one. The facing aims it rather than a target, because the
    square a trap wants is the doorway nobody is standing in yet — and a Snare Line and a Bear
    Trap name no range at all, one being rigged where it lies and the other going off when it
    lands. No save avoids what a square is.

> **[WHY 2026-12-04] Every trap in the catalogue was a 3×3 of both, and the number was the
> engine's rather than the design's.** `adjacent` was the only footprint that placed itself without
> asking a person to draw a region, so a plank of nails covered nine squares and a bear trap could
> not be written at all. `underfoot` is the square you are standing on, a `line` is laid along the
> facing, and the effect is a radius of its own — three small additions, and the geometry stops
> apologising for itself.

##### The trap deck  **[BUILT 2026-12-03]**

**The zone says where the trap is and how hard it bites; the deck says what it turned out to be.**
That is the critical deck's division of labour — the swing's numbers are the swing's, and the
card is what the blow DID beyond them — and it is why no face here doubles the damage or draws
another. A face that doubled would be a deck overruling the GM who set the pit; a face that drew
again would be a second trap in the same square.

| Face | Copies | What it does |
|---|---|---|
| **Clean Through** | 4 | Only the damage. |
| **Caught by the Ankle** | 2 | **Grappled** — you are held where you stand until you are out of it. |
| **Off the Lip** | 2 | **Off-Balance** — your Block counts **0** until the end of your next turn, and it is an opening. |
| **Something on the Teeth** | 1 | **Poisoned 1** — whoever set it did not trust the drop to be enough. |
| **Fouled in the Line** | 1 | **Slowed** — you walk out of it, but not quickly. |
| **It Keeps the Blade** | 1 | **Disarmed** — you got your hands free and left something behind. |
| **A Strap Gone** | 1 | **Exposed** — your armour counts **0** until the end of your next turn. It went through a buckle. |

> **Every face is read as what happened to YOU, never as a kind of trap.** *Caught by the Ankle*
> is true of a snare, a bear trap and a gap in a stair alike, so a GM who set a spike pit is never
> told by a card that he set something else. One deck can therefore serve every trap in the world.
>
> **Four of the twelve are the old rule, kept as a face rather than deleted.** A third of sprung
> traps read exactly as they did before this deck existed — the same shape *Full
> Force* has in the critical deck, and the same reason: the common answer is a good answer and a
> poor *only* answer.
>
> **Nothing here is new vocabulary.** Six conditions, every one already carrying a rule the engine
> reads. *Prone* is deliberately absent: it has an icon and no rule anywhere, so a face that laid
> you prone would be a face that did nothing — and *Clean Through* already says *nothing*
> honestly.
>
> **Both sides walk into traps**, so the deck belongs to the table rather than to anybody. A goblin
> stepping on *Set* draws from the same twelve faces a character does.
>
> **[WHY 2026-12-03] It closed the last path by which something reached a player with no card.**
> The damage and the save were already the zone's and the figure's; the trap itself was a region
> outline drawn before the session, and nothing was played, turned over or read out. A world built
> before this deck exists still works — damage, the save, and no card — which is the
> critical deck's rule about a missing deck, said again.

> **[FOUND 2026-12-01, FIXED 2026-12-01] *Stays* was a word with nothing behind it.** Both cards were
> read the same way: springing deleted the zone, so *stays one* lasted exactly as long as *the first
> enemy to enter*. One of the two words had to be wrong and it was the one the engine could not say.
>
> And a trap took its damage with **no draw and nothing to resist** — the only harm in the game
> that could not be answered. Which also means the figures this document publishes for ground were
> measured against a trap that always hit.

> **[CLOSED 2026-11-16] The arrival hook never worked, and forced movement is what found it.**
>
> This note used to say that nothing in the live suite drove an arrival end to end and that a
> programmatic `token.update({x, y})` did not seem to reach `onArrival`. Both were symptoms.
>
> `onArrival` compared *where the figure is now* against *where it came from*, and read the first
> of those off the actor's **placeable**. A placeable reports its old square — or 0,0 — until the
> canvas has drawn the move. **And the document is no better during a move:** Foundry moves a token
> through a movement pipeline, `updateToken` fires as the movement *begins*, and the document's own
> position lags behind it.
>
> So the comparison said *same square* and the routine returned having done nothing — **no
> Sidestep, no held shot, no ground under the square it landed in, no trap sprung.** Four rules,
> silent, depending on whether a frame had been drawn. That is what made it look like flakiness
> from outside.
>
> The update itself has the answer: `change.x` is the square it is going to, and the hook has had
> it all along. Driven now, in the live suite: a shove lands a figure on a zone and the ground
> takes hold, twice running.



---

## 12. Open questions (next sessions)

- **[RULED 2026-12-12]** **Figure size: token size is the footprint.** A figure covers every square
  its token does, and distance counts from the nearest of them (section 11, *Big figures*); a
  creature's `size` sets its token. Mounts stay their own question
  ([conditions.md](conditions.md) §4.2): a mounted knight is a rider on a mount, not yet a size.
- **[ANSWERED 2026-11-21]** **Move is not resolved by the engine, and it is not going to be.**
  This item used to call it the largest remaining engine gap, on the grounds that mobility is the
  most valuable action in the game (§11) and the tray printed the played value and nothing else.

  The ruling is that **movement stays a sentence the table applies, as long as it is clear to the
  player how far they can move.** That turns the whole thing from a resolution problem into a
  display one, which is the better trade: enforcing movement means a pathfinder with a special case
  for every exception in the book — a shove, a trap, a Burglar who ignores difficult ground, an
  Ironclad who cannot be moved, a mount — and a table that overrides it anyway.

  So three things show the player the number instead, and none of them moves a figure or spends
  anything:

  | What | Where |
  |---|---|
  | The played value, with what reduced it | the card's own face, since phase 1 |
  | What a square costs to cross | Foundry's ruler, charged double over difficult ground by a region behaviour |
  | **Which squares that reaches** | painted on the board when a Move is staged (`module/board.mjs`) |

  The third is new. It is a walk out from the figure costing each square what the ground costs,
  stopping at the staged value, painted in two shades so that *you can get there* and *you can get
  there and it is the whole card* are different colours. It never moves anybody, never refuses a
  drag, and takes itself off the board the moment "from here" stops being true. A square held by
  another figure is neither a destination nor a route, which is the only rule it assumes and the
  one every table plays anyway.

  **What made it possible was that this game had no distance.** Chebyshev was computed in two
  places and both were special cases — adjacency, and the overwatch arc — so nothing could answer
  *how many squares is that*. It is one function now, and the second thing it bought was **range**,
  which had the same fault and which nobody had decided either: a card reading *within 4* printed
  the 4 and nothing ever compared it to a board, so *can I hit that from here* was a question for
  somebody squinting at a map. The HUD prints each target's distance now, and `3/4` once something
  staged has a reach, marked when it does not reach.

  Both are measurements and neither is a gate. Nothing is greyed, no play is refused and there is no
  warning, because the engine knows how many squares it is and does not know about the ledge, the
  rope, or the GM who has just said yes.

- **The Way graphs.** Every node, benefit and specialization for Strength, Shade and Mind. The
  leveling *mechanism* is settled in [leveling.md](leveling.md) — a milestone step along a directed
  graph, two benefits offered and one taken — and with it the double-attack decision (section 3),
  the action-deck grow/prune rules (section 8) and rest tokens. What is left is content, and it
  waits on the world.
- **Affliction list for Taint sources** (section 8). **[RULED 2026-12-13]** Six families, each a
  tell and a standing, named by where most of your Taint came from.
- **Character creation** — **[BUILT 2026-12-11]** Birth, an origin, an occupation, then a Way, with
  starting gold from the origin and the occupation and the Way's starter deck (rules review B17;
  [leveling.md](leveling.md) §6). It was deferred until after the first playtest and was built
  before one, because a character could not otherwise be finished.
- **[RULED 2026-12-12]** **The opening hand: variance is the game.** No mulligan and no guaranteed
  Move. The worry below was a first hand with no 👣 Move in it, and 11 of each starter deck's 16
  cards carry a Move half, so that is **1 opening hand in 4,368**. The validator holds every starter
  deck at 11 or more, so the odds cannot quietly worsen. The note as it stood:

  **The opening hand.** Round 1 step 1 is the same refill as every other round, so a
  character's first hand is five cards off a shuffled sixteen with no mulligan, no redraw and
  nothing that looks at it. It is the one draw in a fight where nobody holds information and nobody
  has spent anything, and it may matter more here than in most games: taking the hero's one movement
  card away is worth **29.5 points** of win rate against two spears and two bows (section 11), and
  an opening hand with no 👣 Move in it is that position for as long as it takes to cycle. Three
  answers are open — a mulligan, a rule that guarantees the first hand a Move, or *variance in the
  opening hand is the game* — and the third is a real answer. **This waits on the playtest, with
  character creation**, because all three are cheap to write and only evidence tells them apart.
- **[RULED 2026-12-12]** **No drawing on demand: the refill is the economy.** Cards come in at
  refill. A card that draws is a named exception, priced as one, as *Red Mist* is. The note as it
  stood:

  **Drawing on demand.** *Red Mist* is the only thing in the game that draws a card
  outside a refill, and nothing general does it. That is probably right rather than missing —
  refilling to hand size **is** the economy, and a half that draws competes with it directly — but
  it has never been decided, only left unbuilt. Decide it before a Way graph wants it, not after.

- **[RULED 2026-12-30] Reactions stay out of checks, challenges and saves, for now.** A failed
  check is answered by a pact (*Hold to the Bargain*) and a failed save by an Endure ward, both
  prepared spells; no card reaction answers either, which is the B16 ruling of the December review
  (*answering a save is the casters' part of the party*). Kept as it is, though one reaction system
  for actions and challenges alike would have a benefit of its own: the same cards, the same
  triggers and the same sideways control in a fight and out of one. Reopen it as a whole, not
  one reaction at a time.

Settled since draft 0.1:

| Was open | Decision |
|---|---|
| Skill deck for out-of-combat play | Written: the approach deck, in [players-handbook.md](players-handbook.md) §3 and [approach-cards-v0.1.md](archive/approach-cards-v0.1.md). [skill-rules.md](archive/skill-rules.md) keeps the earlier drafts. |
| Condition timing | Ticks at the end of the **creator's** turn, never on the turn it was applied, so a duration-1 condition always costs the victim exactly one turn (section 7). |
| How Block works and how long it lasts | Section 4, *Block*. |
| Stat checks and saving throws | There are no stats. The six **approaches** are the stat line: checks and saves are made by playing approach cards, and each save prints a number per approach. See [approach-cards-v0.1.md](archive/approach-cards-v0.1.md). |
| How to tune NPC damage against armor | Section 9, *NPC gear and the armor rule*. |
| Final icon set and card layout | [icons.md](icons.md) lists all 50 icons with their sources; [../foundry/card-layout.md](../foundry/card-layout.md) specifies every face. |
| Action deck size | At least 12 cards, no maximum (section 8). |
