# Way Cards and Spells (Draft 0.2)

What the nodes hand out. [leveling.md](leveling.md) settles what a level-up *is* and
[specializations.md](specializations.md) settles what the 48 major nodes *are*; this settles the
**content** — the cards, the spells and the miracles that make a node something you can play.

Three parts:

1. **The standard** — value bands, cost budgets, the spell format and how a combo is written, so that
   content written months apart stays comparable and can be balanced as a set.
2. **The 54 Signatures**, and the **54 tactics** — one card and one standing feature per title.
   (This line said 48 and §2's heading 52, each the count when it was written; the validator counts
   54 of each, corrected 2026-12-13.)
   The Signature is what the node lets you *do*; the tactic is how it makes you *stand*
   ([leveling.md](leveling.md) §5a).
3. **The minor-node pools** — the ordinary cards, formulas and miracles the nodes *between* the
   titles hand out, which is most of a character.

**Some of it is simulated now** — the bands, the 4s and 5s, and most Signatures, in the dated
analyses under `sim/` — and §4 says which parts are and which still need to be.

---

## 1. The standard

### 1.1 One card, one gift

> **A Way card does exactly one thing a starter card cannot, and pays for it in exactly one way.**

That is the whole budget. It is not a points system, and deliberately not: the thing a Way card is
allowed to be is listed in [leveling.md](leveling.md) §5a.4 as ten **shapes**, and a card that fits
one shape and carries one cost is in band by construction. A card that needs two sentences to explain
what it does is two cards.

The failure this guards against is the **+2 trap**. *Strike +2* is not a gift, it is the same card
everyone already has with a bigger number, and a Way whose twelve nodes all do that has one node.

### 1.2 Value bands

Anchored on [starter-cards.md](starter-cards.md), which is simulated, so these are relative to
something measured rather than invented:

| | Starter deck | A Way reward |
|---|---|---|
| **Strike modifier** | +0, or +1 on a dedicated card | +1 flat, or **+4 conditional** on an opening or condition you had to arrange (§1.6) |
| **Strike on a secondary** | never | **yes, from the pool at −1** (§3.1) — worth about half a round, 2 to 6 points |
| **Two verbs on one half** | *Lunge* (Move 2, then Strike) | the commonest Way shape, and the cheapest to balance |
| **Defend** | *Shield Up* | Defend **and** something else |
| **Heal** | 2, and the card is Spent | 3, Spent, plus Burn 1 |
| **A condition with a saving throw** | never | **yes** — conditions are where the Ways live (core-rules §7) |
| **A combo** | never | **yes** — a half that sets an **opening**, or reads one (§1.6) |
| **Move** | 1–3 | 3 with a verb attached |

**And under the whole table, a floor: a learnt card costs about 1.5 points before it does
anything.** A card a Way hands out is *added* to the deck, and it dilutes the starter sixteen.
Two plain Strikes added to one Warrior cost −3.5 / −3.2 / −2.2 in parties of two, three and four
([../sim/analysis-2026-12-14c.md](../sim/analysis-2026-12-14c.md)), and a twenty-card deck costs
12.4 alone ([design-direction.md](archive/design-direction.md)). A reward has to beat that to be worth
taking at all.

Two of those lines are quoted from decisions already taken, not proposed here: *Strike on a
secondary half is a levelling reward, not a starter card*, and *a Defend primary blocks every attack
until your next turn* ([design-direction.md](archive/design-direction.md)).

> **[FOUND IN CODE 2026-11-02] The Strike-on-a-secondary band outlived the measurement it was
> anchored on, and it is the line this table leans hardest on.**
>
> The band calls it *a Way reward* and *the classic reward, worth most of a round over a fight*. Two
> later runs and one later decision have overtaken both halves:
>
> - **It is a pool card, not a Way reward.** §3.1 settles it at **—1** as *the first ordinary card a
>   fighter of any Way is handed*. Four pool cards print it — *Off-Hand Blow*, *Hold the Line*,
>   *Second Knife*, *Pull Them Down* — and **no Signature in the game does**, which is the content
>   agreeing with §3.1 and disagreeing with this table.
> - **It is worth half a round, not most of one.** [../sim/analysis-2026-10-26.md](../sim/analysis-2026-10-26.md)
>   §5: *double strike is now worth half a round, not a full one* — goblins die faster, so there is
>   less fight to shorten. And [../sim/analysis-2026-11-01.md](../sim/analysis-2026-11-01.md) §1 puts
>   it at **2 to 6 points** of win rate where armour is worth about **30**, with the curve peaking at
>   two copies and falling.
>
> This matters more than it looks, because this table is the standard all fifty-two Signatures were
> priced against: a band that overstates a reward makes everything priced beside it too cheap. **The
> tell is the one this project keeps meeting — a number in prose with no check reading it**, and it
> is the fourth time. The line now has one.
>
> **[RULED 2026-12-14] The row says what was measured:** a pool card at −1, worth about half a
> round, 2 to 6 points. The *most of a round* anchor is dropped rather than kept as an aim. Nothing
> in the content is known to reach it, and a target nobody can meet prices everything beside it too
> cheap. The table gains a floor instead, measured the same day: a learnt card dilutes the deck by
> about 1.5 points, and a reward has to beat that.

### 1.3 The cost ladder

Four rungs, cheapest first. **Pick one.**

> **Below the ladder sits a rung that is not a card at all**: a half may ask you to **show** a card
> from your hand, and what it takes is information (core-rules §3, *Showing a card*). And the ladder
> prices what a cost *is* — where the card itself **goes** is a separate dial with two unused
> settings, in core-rules §8, *Where a played card goes*.

| Cost | Buys | How often |
|---|---|---|
| *nothing* | a re-arrangement of verbs you already have — *Move 2, then Strike* | freely |
| **Burn 1** | an effect worth about one card | a few per deck |
| **Spent** | an effect worth the rest of the fight | **at most 2 in a 16-card deck** |
| **Spent + Burn** | a Signature, or one card a node hands out | **once in a deck** |

> **[FOUND IN CODE 2026-11-02] The top rung has never been spent.** Of the **22** card Signatures
> in the game, **19 cost nothing at all**; *One Opening* and *Red Mist* pay Spent and *The Scourge*
> pays Burn, and **not one pays Spent + Burn** — the rung this table reserves for a Signature
> and for nothing else.

> **[BUILT 2026-11-07] The rung has an occupant now, and it is not a Signature.** *Nothing Held
> Back* (§3.2) pays **Spent** and Burns the hand but one, which is this rung exactly. Writing it
> meant reading the restriction again: what the top rung guards is **how often**, not **which kind
> of card**, so the row now reads *once in a deck*. The finding above still stands — no Signature
> pays it, and the first card that does is one a minor node hands over.
>
> That is permitted and not broken: the ladder says what a Signature **may** cost, not what it must.
> But the consequence had never been written down, so it is here now: **a Signature is priced like
> an ordinary card**, and a Signature is the one card a character always has. Either the rung is
> wrong to exist or nineteen cards are under-priced, and the difference between those two readings
> is a simulator that models a Way.

The starter Warrior has exactly **one** Spent card in sixteen and no Burn at all, which is the
floor. Two Spent cards is the ceiling for a deck of that size: Spent cards do not come back on a
Catch Breath, and a deck that burns three of them is a deck that runs out of good cards before the
fight runs out of enemies.

> **Why Burn is the caster's cost and Spent is the fighter's.** Burn asks for cards out of your
> hand *now*, which is a tax on the turn and hurts most when you were holding options. Spent asks for
> the card itself, for good, which is a tax on the fight. A caster plans a fight; a fighter survives
> one. The costs point the same way the Ways do.

### 1.4 Spells: the format

A spell is a **slate**, like a sword or a potion (core-rules §4), and what it occupies is a **spell
slot** rather than a slot on your body.

| Printed | |
|---|---|
| **Strength** | **1–5**, from the world document, and it **is** the slot cost: a strength-3 formula fills three slots |
| **Kind** | **formula** (studied — Way of Mind) or **miracle** (granted — Way of Faith) |
| **Source** | the school or the god, which is who may teach it |
| **Effect** | a verb line, which may carry a condition, its duration and what resists it |
| **Prepared** | in your head, or in the book |

Strength is the one number a spell needs, and it does three jobs: it is the slot cost, it is the
power band, and it is what the world already wrote down for every school. *"Some spells cost more
than one slot"* needed no rule of its own.

| Strength | Slots | What it may do |
|---|---|---|
| **1** | 1 | one target, one small thing: damage about a weapon's Strike, or a 1-round condition — **Burning** or **Frozen** at intensity 1 |
| **2** | 2 | a condition with a saving throw, a useful area, or a heal worth a card |
| **3** | 3 | a condition that lasts, a heal that saves someone, or an area that decides a corner of the map — **Burning 3** is the ceiling outside a monster ([conditions.md](conditions.md) §2.1) |
| **4** | 4 | changes the fight for a round |
| **5** | 5 | once in a fight, and the reason the branch exists |

**A first Way of Mind or Way of Faith node grants 2 spell slots.** Two is the smallest number that is
a decision — one strength-2 formula, or two strength-1s — and it makes *"a caster who prepared the
wrong spells has prepared the wrong spells"* bite from the first level.

**And each of the three trunk nodes behind the first school or vow grants one more, so a caster
holds five when their list arrives.** Five is the number the lists are written to: a strength-5 is
the whole budget, prepared alone and nothing beside it. The ladder sits on the trunk rather than on
a school or a god's branch because the trunk is the part every caster of that Way walks — a slot
granted anywhere else reaches one school or one priest, which is how the hole below stayed open.

> **[FOUND IN CODE 2026-11-01, FIXED 2026-11-02] The graph paid for a ladder of 2 to 4, and both
> lists are written to a ladder of 1 to 5.**
>
> Strength is the slot cost, so a caster's ceiling is whatever the graph hands them — and slots are
> granted by **nodes** ([leveling.md](leveling.md) §4). Nobody had counted the two against each
> other. There were **ten** slot-granting nodes in a graph of 193, four of them on two gods'
> branches, and the ceiling for a caster who stayed in their own Way was **4** in Way of Mind and
> **2** — 3 behind three of the twelve gods — in Way of Faith, against lists running to 5 in
> twenty-three of the twenty-four.
>
> **Thirty-seven of the hundred and forty-seven could not be prepared by any caster of their own
> source**, every strength-5 in the game among them — the band §3.4 calls *the school's thesis, and
> the argument for choosing the branch at all*. **And four titles handed over a Signature their
> holder could not cast**: **Fagar**, **Vulpet** and **Brendan** grant a strength-3 miracle to a
> priest whose whole Way then allowed two, which is not a wait but a dead letter, since a Signature
> is what a title *is* and arrives the moment you swear.
>
> Neither half of the design was wrong on its own. *Two slots is the smallest number that is a
> decision* (above) and *a branch has to be worth walking to the end* (§3.4) are both sound; nothing
> connected them, so the band the content spends most of its argument on was the band nobody could
> reach.
>
> **The fix was five fields, and the shape of the two casting Ways is why it could be.** Each has a
> trunk of three ordinary nodes before its first school or vow — *Letters, The Candle, The Long
> Vigil* and *Vows, Pilgrimage, The Calling* — and only Mind's carried slots. Both now carry the
> same ladder of 2, 1, 1, 1, so the ceiling arrives **with** the list instead of four nodes after
> it. Nothing was added to the graph:
>
> | | when the list arrives | staying in the Way | the list runs to |
> |---|---|---|---|
> | Way of Mind | **5** (6, Ward Magic) | 6 | 5 |
> | Way of Faith | **5** (3, The First) | 5, or 6 behind two gods | 5 (3, The First) |
>
> All thirty-seven are preparable and all four Signatures are castable at the moment they are
> granted. The margin over a list's own thesis is **nought or one**, which is the point: a 5 fills a
> whole budget, so the fix is a ladder and not a flood.
>
> **The rule it settles is an invariant rather than a number** — *no list may run past the ceiling
> of the caster it is handed to* — and **The First obeyed it before anything else did**: a vow
> capping slots at 3 and a list that stops at 3. That is the reason to trust the shape rather than
> the arithmetic, and it is what the validator now checks.
>
> **Slots by level was tried first and measured wrong**, which is worth keeping: level in this
> system *is* the number of nodes owned ([leveling.md](leveling.md) §7), and a caster who never
> leaves their Way can own 46 of them, so *one slot every three levels* hands a mage **nineteen**.
> It does not raise a low ceiling, it deletes the scarcity that makes preparation a decision at all.
>
> **[RULED 2026-12-12] Where a crossing's slots stop: at your slot limit.** Slots are additive and
> Ways stack, so a character who walks everything open to them reaches **fifteen** — their own
> trunk's ladder plus the half-mage, the Duellist's formula and a second Way's trunk. Fifteen is
> three whole books prepared at once. So the budget has a ceiling of its own, the **slot limit**:
> **3, and +1 for every casting title you hold** (Scholar, Sworn, each school, each god, each order,
> and the Half-mage). Your slots count up to the limit and no further.
>
> **[RULED 2026-12-25] An item's slots are on top of it.** The limit is about Ways adding up, and
> a Pale Crown or a Reliquary Band is not a Way: its slots count past the limit. A slot taken away
> (*Shaken Faith*) is taken after the limit, so a caster at the cap still feels it.
>
> | | slots on the ladders | limit | budget |
> |---|---|---|---|
> | a mage at their school, a priest at their god | 5 | 5 | 5 |
> | Ward Magic, behind Elemental | 6 | 6 | 6 |
> | a mage who also swore to a god | 10 | 7 | **7** |
> | and took the Half-mage too | 13 | 8 | **8** |
>
> **Nobody who stays in one Way loses a slot**: each casting list arrives with a limit equal to its
> ladder. What the limit stops is a trunk walked for its slots: a second Way's trunk is three
> levels of lists to prepare *from*, and slots only as far as the titles you earn there. Fifteen
> is still reachable, by somebody holding a dozen casting titles, which is a level of commitment
> the number deserves. The First's vow still caps below the limit.

> **A miracle's list is shorter than a school's**, which the world says outright: priest magic is
> *"a shorter list than a mage's"*. The compensation is that a miracle costs nothing to **learn** — a
> god grants it — where a formula is paid for in Health, Taint, secrets, body parts or coin. Faith
> pays continuously in obedience instead ([specializations.md](specializations.md)).

### 1.5 What belongs on a minor node

A major node gets a Signature. The ordinary nodes between them get the small things, and the list is
already written: a skill card, a training, a know-how, **a language**, a feature, an action card, a
prune, a spell slot, Health, a rest token ([leveling.md](leveling.md) §4).

**Cards are the backbone and features are the spice**, and that is a ratio, not a slogan: a feature
never dilutes anything, so a feature-heavy branch makes a character monotonically stronger, while a
card costs you something to gain. Aim for roughly **two cards per feature** along a trunk.

The pools themselves are in §3.

### 1.6 Combos, and the four openings

Four conditions do **nothing at all** by themselves and exist to be read by other cards
(core-rules §7): **Wet**, **Off-Balance**, **Marked**, **Judged**. One per Way. A mage's *Rain*
leaves a goblin Wet; Wet does nothing; and then somebody's *Lightning* hits a Wet goblin harder than
a dry one.

The rules for them are in core-rules §7 and they are short. What belongs here is the **content**
side: who writes a setter, who writes a reader, and what each is worth.

**A setter goes on a secondary half.** Nothing else. A turn is a primary and a secondary, and most
secondaries are *Move 1* — the cheapest space in the game. An opening set from there costs a step
you were not taking, which is the only price a setup can afford. Put it on a primary and it competes
with a Strike, which means it never gets played.

**A setter needs no rung on the cost ladder** (§1.3), and it is the one exception in this document.
It does nothing on its own, so the secondary it occupies *is* the cost.

**A reader is worth about a card.** Where what it adds is a number there are exactly three bands,
and a clause that fits one of them is in band without further argument:

| A reader may give | Band | Note |
|---|---|---|
| **+4 damage** | the standard | the same +4 §1.2 allows for *"something you had to arrange"* |
| **advantage** | the standard | but it does **not** stack with Prone or Invisible, so it is wasted on a build that already arranges those |
| **a harder saving throw** | Normal → Hard, or Hard → Heroic | on a condition the half was attempting anyway |

> **[RULED 2026-12-14] The damage band is +4, adopted for feel.** It was +2. Measured in a party
> ([../sim/analysis-2026-12-14e.md](../sim/analysis-2026-12-14e.md)), +4 or double damage changes
> no win rate by more than a point against +2. Against spears +2 already kills, and against brutes
> reads are too rare to matter. So the band costs nothing, and a combo that lands should feel like
> one. Every player reader moved with it: *Hammerblow*, *Put Them Down*, *Shatter*, *Lightning* and
> *The Sea Takes Back*. Foes' readers stay at +2, since foes are tuned on their own. Not measured:
> armoured foes, where a +4 is worth more than a +2.

Combo clauses can also read existing conditions such as Burning and Frozen. **Smoke in the Lungs**
raises its save against Burning, to Might 5 or Agility 6. **Shatter** adds damage with a heavy weapon and spends Frozen
on a hit. **Scorch**, **Frost**, and **Gust** double the magnitude printed on the card when their
named setup is present.

**A fourth kind exists and is not banded: a reader whose payoff is not a number at all.** *Between
the Plates* ignores armour, *The Weight of It* sets a target's armour to 0 for everybody,
*Grey Judgement* moves an enemy to the end of the round, *Measure of the Debt* pays you Health for
a kill. These are worth whatever the fight makes them worth — nothing against a goblin, a great deal
against a knight — so a band cannot price them and only the simulator can. **Write them as prose and
send them to §4**, which is where all four of them are. They are also the ones to be stingy with: three or four in the whole game, not one per
node.

**Poison is priced in Poisoned N, and the scale starts at 0** (core-rules §7). *Poisoned 0* is Dazed
and nothing else; each rung above adds that much damage a turn on top. **Poisoned N is Burning N plus
Dazed**, so it costs one rung more than Burning for the same number:

| Poisoned | Costs | Is about |
|---|---|---|
| **0** | a card, or strength 1 | a Burning 1 — and the rung Burning does not have |
| **1** | strength 2 | a Burning 2 |
| **2** | strength 3 | a Burning 3 |
| **3+** | **monsters only** | |

**Disease is priced in Tainting, and it is a different thing from poison** — the line is whether it
outlives the fight (core-rules §8). Taint is the only thing a card can do that does, which is what
keeps the numbers tiny: **Tainting 1 is a real effect** and **Tainting 2 is a big spell.** Three Taint
gives a character **Signs of Corruption**, which only a full Cleansing heals — so a caster who
deals four has marked the sheet rather than taken from a Health pool. The **fast/slow** dial
decides which pile the card lands in: the hand, resolving at once, or the discard, waiting.

**Acid is priced in Corrode, and it is the only effect that spends gear** (core-rules §8). It needs
no condition of its own: what acid does to a person is **Burning**, which even gets the water rule
right, and what makes acid *acid* is that it eats the armour. **Corrode 1 on a formula, Corrode 2 on
a monster** — armour behaves like a cliff edge, so one point is already a great deal.

**A dispel is priced in Shake Off, and the half is the cheap part** (core-rules §7,
[conditions.md](conditions.md) §9.2):

| Shake Off | Costs |
|---|---|
| **1** | a secondary — but see below: the half is cheap and the **card** is not |
| **2** | a primary, and **Spent** |
| **3** | a strength-2 formula, which is where *ends anything* belongs |

Three is the ceiling because nothing in the game prints a duration above 2, so **Shake Off 3 is
already "remove it"** — and it costs a spell slot and a school to say so. That is the whole reason
the keyword counts down instead of deleting: the strong version is reachable, expensive, and owned.

> **Measured, and it changes where a dispel belongs.** A Shake Off 1 on an action card's secondary,
> bought by cutting a copy of *Strike*, is worth **−2.1 points of win rate** and is played **0.00 to
> 0.22 times a fight** ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md)). One copy in
> sixteen reaches your hand 31% of turns, and it has to be there on a turn the condition is *also* on
> you. Against Dazed and Poisoned it cannot fire at all — both take the secondary it sits on.
>
> **So a dispel wants a surface that is there when the condition is:**
>
> | Surface | Available | Costs |
> |---|---|---|
> | an action card's secondary | 31% of turns | a card **and** a half — not worth it |
> | a **reaction** line | 31% of turns | the card only, no half |
> | a **prepared spell** | **always** | a slot, not a draw |
> | a **feature** | **always** | a node |
>
> Ward's *Shake It Off* is a **reaction spell** and is therefore right by both measures. *Slip the
> Knot* (§3.3) is the shape the simulator argues against, and it stays in the pool as the cheap
> option a Shade may take rather than as the answer anyone should rely on.

**No reader gates a primary, whatever kind it is.** No primary reads *"only against a Wet target"* —
an opening sharpens, it never switches a card on (core-rules §7, rule 3). A primary that does nothing
without its partner is a card held all fight waiting for a draw that never comes, and the validator
refuses that clause outright rather than trusting anyone to remember. **A secondary may be
situational**, since a card is dead only when both halves are: *Pull Them Down* (§3.2) is a plain
Strike with a conditional second half, which is the shape to use when a payoff really does want a
prerequisite.

**And a combo clause reads an **opening**, never an ordinary condition.** A half that is better
against a Prone or an Overloaded target is welcome — but those conditions already do plenty by
themselves, so such a half is ordinary card text, not a combo. The keyword exists for the one case
that needs it: a setup worth nothing alone, where the sharpening *is* the payment. Both the schema
and the validator now say so.

**One gate on a primary is allowed, and it is not a condition: what you are holding.**
**[BUILT 2026-11-01]** *Take the Shot* requires a ranged item, *Two-Hand It* both hands. The test is
not how harsh a gate is but **who decides** — your kit you chose and can Ready, a draw you cannot
arrange at all (core-rules [§7](core-rules.md) rule 3a). The two fields sit next to each other in
the schema so the difference is visible from the code as well.

**Every Way sets its own opening and reads its own best — but may set another Way's.** That is where
party play comes from, and it is written into the content on purpose: the Poison school sets
**Off-Balance**, which is Strength's; Divination sets **Marked**, which is Shade's; Sessyfyn's
*Undertow* sets **Wet**, which is Mind's. A caster who cannot use an opening can still hand it to
the fighter who can.

> **The arithmetic that makes this worth doing at all.** Drawing two particular cards in one turn out
> of a sixteen-card deck is rare, so a combo in one player's hands is a trap. But an opening's
> duration ticks on its **creator's** turn, so one laid down on your turn survives every other
> player's and expires when you come round again — **one setup, one round, the whole party.**
>
> **[MEASURED 2026-12-14] Split across two players it is worse, not better**
> ([../sim/analysis-2026-12-14c.md](../sim/analysis-2026-12-14c.md)). It was argued here that
> *two cards are two hands, which is a different and far better probability*. It is the same
> probability with two more conditions on it. The reader has to be in the other hand when the
> opening lands, and that hero has to stand beside the same foe. Strength's pair split across two
> Warriors is read **0.02 times a fight**, against 0.12 in one hand, and an opening lasting two
> turns barely moves that. A pair performs like the two Strikes it could have been, in one hand or
> two (−0.8 to +1.0). It gains only when **every hero carries it**: +1.3 / +1.9 / +2.0 over the
> same Strikes in parties of two, three and four. **[RULED 2026-12-14]** The cards and the bands
> stand: a reader is worth about a card, and it measures as one. Combos pay as a party's build, not
> as a pair handed between two players. The lever, as for dispels, is the **surface**: a setter on
> a card is there when it is drawn, and *Rain* and *Name the Guilty* are spells, there always.
> **[MEASURED 2026-12-14]** *Name the Guilty* does not make it work
> ([../sim/analysis-2026-12-14e.md](../sim/analysis-2026-12-14e.md)). Casting it costs the
> caster's damage for the turn, and the reader lands 0.02 to 0.2 times a fight. A caster who
> judges whenever it can loses the party 1 to 5 points, and 7 to 9 even when every Warrior reads
> any opening without a card. A setter on a primary competes with the damage, as this section
> says, and a spell setter is no exception. A bigger payoff does not help either (the band row
> above): the lever is how often a combo is read, not how much it pays.

#### Why these four, and why there is no fifth

**A condition needs to be an opening only where the setup would otherwise be worth nothing.**
That is the whole test. Prone, Grappled, Dazed and Burning are already worth playing for, so a card
that happens to be better against one of them is ordinary card text — it needs no keyword, because
nobody had to be talked into setting it up. The four exist for the opposite case: *Rain* and
*Shoulder Check* and *Call the Shot* and *Name the Guilty* buy you **nothing at all** on their own,
and would never be played without a keyword promising they are worth something to somebody.

Which gives three tiers of thing a card can read, and only the first needs inventing:

| Tier | What a card reads | Needs a keyword? |
|---|---|---|
| **Openings** | Wet, Off-Balance, Marked, Judged | **yes** — worth nothing alone, so the sharpening is the payment |
| **Real conditions** | Prone, Grappled, Dazed, Burning, Invisible… | no — already worth having; write it as card text on a **secondary** |
| **Derived states** | Overloaded, Burdened, cover, adjacency, an empty hand | no — and nobody sets them at all, so a card reading one is **counter-build** material rather than a combo |

That third tier is free content worth remembering: a Shade card that is vicious against an
**Overloaded** target needs no setter, because the target's own kit put it there and it cannot be
taken off mid-fight.

**And the four are a 2×2, not a 4×1.** One per Way was how they were chosen; it is not why they are
right. The real axis is *who creates it*:

| | Mind / Strength — **a state** | Shade / Faith — **a call** |
|---|---|---|
| | the world can hand it to you free | one character asserts it to their allies |
| | **Wet**, **Off-Balance** | **Marked**, **Judged** |
| Also set by | rain, a river, a burst barrel; loose ground, a failed jump | nothing but a character — which is the point |
| Reads as | *anyone can see it* | *he's the one* |

A **state** is physical and the GM can give it away for nothing, which is why terrain and weather
matter. A **call** has no source but a player, and is addressed to the rest of the table — which is
why the two calls belong to the two Ways built on information and authority, and why they are the
better half of the party mechanic.

The grid is full, every Way has one, and no axis of the uniqueness audit is left starved: between
them the readers written so far touch damage, saving throws, armour, initiative and Health. **So there
is no fifth.** A candidate would have to fill a hole in that grid rather than merely sound good, and
an *armour pried open* opening — the obvious suggestion — is already what *Between the Plates* and
*The Weight of It* do by reading Marked and Judged.

> **Off-Balance is the one to argue about, and the argument got sharper.** Its case was never
> fictional but financial: **Prone** would be a better opening in every way except that it is far too
> strong to set for free, so Off-Balance existed to be the cheap thing a secondary may hand out and
> *Sweep the Leg* existed to convert it. That is a pricing job dressed as a condition, and if one of
> the four is ever cut it is this one.
>
> **[2026-11-08]** It is no longer cheap. Off-Balance now takes Block to **0** for the turn, which
> is the Block half of what Exposed is for armour. The cards that hand it out for a secondary, or
> for 10 g, were priced against *one point* off Block. **[RULED 2026-12-13]** They stay as they
> are ([core-rules.md](core-rules.md) §7): what they zero is a Defend's Block, a bet made that turn,
> and a shield's Block reaction is untouched.

> **The one real candidate for a fifth is an opening set on an **ally** —** a prepared or anointed
> friend whose next card reads it. It is the purest party mechanic imaginable and it is **rejected on
> rule 3**: a half that reads a buff you cannot give yourself is gated by another route, since no
> amount of good play puts it in reach. Ally-facing value stays where it already is — Block, Heal and
> advantage — which are simpler and do not pretend to be combos.

#### The worked example, and what it costs

| | Strength | Printed |
|---|---|---|
| **Rain** | 2 | ✸ Blast 3 at ◎4. Everything in it is **Wet (1)**. No damage, no save. |
| **Steam Veil** | 1 | ◎3. **Wet (1)**. If it cancels Burning, the target's square provides cover until your next turn. |
| **Lightning** | 2 | ✦ Cast at ◎4. **Stunned (1)**, save Lore 5 or Presence 6 — against a **Wet** target, Lore 7 or Presence 8 and **+4** damage. |
| **Frost** | 1 | ◎3. **Frozen 1 (1)**, or **Frozen 2 (1)** against a Frozen target. Resist 🌀 Agility 5, or **9** against a Wet target. Partial leaves **Wet (1)**. |
| **Gust** | 1 | ✦ Cast at ◎3. On a hit, push **1** square, or **2** against a Frozen target. |
| **Scorch** | 1 | ✦ Cast at ◎4. **Burning 1 (1)**, or **Burning 2 (1)** against Burning. |
| **Smoke in the Lungs** | 1 | ◎3. **Dazed (1)**, save Might 3 or Agility 4, or Might 5 or Agility 6 against Burning. |

**Rain plus Lightning takes four spell slots.** A first Way of Mind node grants **2** (§1.4).
Scorch and Smoke in the Lungs fit in those two slots, and a partner can supply the Burning with
a Firepot or Striker Pot. Wet and Frozen cancel Burning, so choose the order of your setups.

### 1.7 Conditions from spells

Half this game's major nodes are casters — twelve schools and twelve gods out of forty-eight — and
the condition list was written for fighters. Of the nineteen, magic **casts** six: Invisible, Burning,
Dazed, Slowed, Stunned and Wet ([conditions.md](conditions.md) §9). Everything else on the list is a
thing you do with your hands — except **Silenced**, which is the one aimed *at* casters and which
nothing in the game can currently inflict.

That is not a shortage of conditions. It is one missing *shape*, one condition nobody casts, and one
procedural rule already in force that is worth saying out loud.

#### The shape: a caster takes away what you may choose

Core-rules §7 forbids taking a turn away — *"a turn where you do nothing is the dullest thing a
fight can hand you"* — which rules out sleep, paralysis, petrifaction and *hold person* in one
stroke. All four are what spells classically do, so magic needs a different move:

> **A fighter's conditions take away what you may *do*. A caster's take away what you may *choose*.**

Dazed subtracts a half, Grappled subtracts your feet. **Compelled** subtracts nothing: you draw, you
play a primary and a secondary, you keep your reactions, and you simply do not pick the target. The
turn is full and the decision is gone.

**Compelled is not new content.** It is a name for a shape four cards already used in prose:

| Already written | Was |
|---|---|
| *Taunt* (starter deck) | *"Target enemy must attack you next turn"* — no save at all |
| *Roar* (§3.2) | every adjacent enemy must attack you next turn |
| *Play to the Crowd* (§2.1) | the attacker must attack you again |
| *The Outcast's Due* (§2.4) | cited **Frightened**, a condition that does not exist |

And core-rules §7's resist table has said *"👑 Presence — being cowed or compelled"* since it was
written, naming a condition nothing implemented. This is the same hole Block was in before it got a
subsection: the rules promised it, four cards used it, and it had no entry.

It needs **no target field** — the one you must attack is the creator, which the condition record
already stores. Fagar's miracle, which points an enemy at its own ally instead, stays prose for
exactly that reason, and that is the right division: the keyword covers the common case and prose
covers the clever one.

#### Why a spell's conditions may be stronger than a fighter's

Already in the rules, and it is the balancing mechanism:

> **If the condition rides on an attack that connected, it lands with it. If the condition *is* the
> action, the target makes a saving throw.** (core-rules §7)

A fighter's condition usually rides a Strike — the goblin's *Dirty Trick* dazes, and the Strike
already drew fate. A spell's condition usually **is** the spell, so it is saved against. **Casters
pay for their conditions in a save that fighters do not make**, which is why a strength-2 formula may
reach for Stunned while no card does. Nothing new is needed here; it just explains the bands in §1.4.

#### Blessed and Cursed exist, and nothing casts them

Both are fully specified (core-rules §6 and §7), both have icons, both work in the system — and
across all 48 Signatures and 28 pool spells **not one casts either.** They are the two most magical
conditions in the game and they were sitting unused.

| Condition | Does |
|---|---|
| **Blessed** | shuffles a temporary **Critical** into a fate deck, removed when drawn |
| **Cursed** | shuffles a temporary **Miss** into a fate deck, removed when drawn |

Fixed below — *The Evil Eye* (§3.4) and *A Word for You* (§3.5) — and the interesting part is a
consequence of a rule written for a different reason. **NPC fate decks are per *type*, not per
creature** (core-rules §6), so:

> **Cursed is worth inversely what there are of the thing.** One of five goblins shares a deck with
> four friends, so the Miss is four-fifths wasted. A lone ogre draws from its own twenty, and the Miss
> is coming for *it*.

That makes Cursed the game's only **anti-boss** spell, and it got there without anyone designing one.
It also means Cursed is close to dead against a swarm, which is the honest cost and a good reason for
a caster to carry something else as well.

#### What is not needed

| Candidate | Why not |
|---|---|
| **Blinded** | *Invisible* is already *"enemies can't target you"*; everyone being invisible **to you** is the same rule read from the other end, and a feature can say so with no new condition |
| **Frightened** | the mirror of Compelled, and §7's *"cowed"* half anticipates it — but exactly **one** card wanted it, against Compelled's four. Recorded, not written |
| **Held, Slept, Petrified, Banished** | all turn removal for longer than a turn, which §7 limits to Halted, and the shape rule above is what replaces them |
| **Polymorph, Enlarge** | not conditions. They change the sheet, which is a GM-facing change and belongs in prose on the spell |

---

## 2. The 54 Signatures  **[DRAFT]**

One per major node. Each is written to the node's **cell** and, in Way of Strength, to the **lever**
it owns ([specializations.md](specializations.md)). Nothing here is simulated.

### 2.1 Way of Strength

Each of these is the node's lever made playable, which is the point: a fighter's verbs are everyone's
verbs, so the identity has to be a rule nobody else may touch.

| Node | Signature | What it is |
|---|---|---|
| **Infantry** | **Shoulder to Shoulder** | Primary: Strike. Every **ally adjacent to you** gains Block 1 until your next turn. |
| **Guardian** | **The Wall** | Feature: **every Block your own actions raise on you holds until the start of your next turn**, so a Defend secondary lasts as long as a primary; a reaction still answers only the hit it meets (**[RULED 2026-12-27]**). Blocks add for everyone (core-rules §4, **[RULED 2026-12-27]**); this is how long they last. |
| **Ironclad** | **Nothing Gets Through** | Feature: while you are **Overloaded**, your armour counts **2 more**. The one build that wants to be over the limit. **[RULED 2026-12-29]** It doubled, and plate with a helm doubled past every Strike a creature has. |
| **Artillerist** | **Ranging Shot** | Primary: a ranged Strike with an **Aimed** area — or **Blast** instead, if you did not Move this turn. |
| **Tactician** | **On My Call** | Reaction, on an ally's turn: they may play the card in their hand **halves swapped** — its secondary as a primary. |
| **Executioner** | **Cleave to the Bone** | Feature: when a blow of yours **Wounds a creature**, one **Confusion** goes into its kind's deck, and leaves once drawn (core-rules §8). |
| **Knight** | **The Lance** | Primary: **Move 3, then Strike**, with advantage if you moved at least 2. Needs the mount. |
| **Berserker** | **Red Mist** | Primary: Strike — **Spent**. Then draw back up to your hand size at once. |
| **Musketeer** | **Loaded Before the Bell** | Feature: your first Strike of each fight with a reload weapon is **+2**. |
| **Gladiator** | **Play to the Crowd** | Reaction, when you are hit: **Block 2**, and the attacker is **Compelled (1)** — no save, because you have already been hit once. |
| **Street Fighter** | **Get a Grip** | Primary: **Grappled (2)**, save Might 3 or Agility 4 — and **no save at all** if both your hands are empty. |
| **Bodyguard** | **Interpose** | Reaction: take a hit meant for an adjacent ally. Core-rules §3 already names this card in its redirection step. |

> **[BUILT 2026-11-01] All twelve exist as content now, and two of them work.** Same shape as Way
> of Shade's (§2.2): each Signature is a card, a feature or an item slate a node hands over, and
> each one the engine cannot work out **names what is missing**.
>
> | | Signature | What the engine lacks |
> |---|---|---|
> | ✓ | **Nothing Gets Through** | nothing — one field, like the Thief's (below) |
> | ✓ | **Interpose** | nothing at all: the reaction was already there |
> | | Shoulder to Shoulder | granting Block to an ally |
> | ✓ | The Wall | nothing — `addBlock` reads it, for a Block an action raised (2026-12-27) |
> | | Ranging Shot | the Blast alternative, which has to know you did not Move |
> | | On My Call | a trigger for an ally's turn, and swapping a card's halves |
> | ✓ | Cleave to the Bone | nothing now: it confuses a wounded creature's kind (2026-12-13) |
> | | The Lance | advantage conditional on how far you moved |
> | | Red Mist | drawing back up to hand size mid-turn |
> | ✓ | Loaded Before the Bell | nothing — the Strike reads it, once per fight (2026-12-25) |
> | ✓ | Play to the Crowd | nothing — a Block that prints its own number and Compels the attacker when it fires (2026-12-27) |
> | | Get a Grip | waiving a save when both hands are empty |
>
> **The paragraph below claimed two of these cost the rules nothing. One does.**
>
> *Interpose* really is free, and it is the only Signature in either Way that was implemented before
> it was written down: core-rules §3's redirection step and `redirectHit` **are** this card. Printing
> it also closes a gap the validator had been reporting since reactions were built — `bodyguard` was
> the one reaction nothing in the content carried.
>
> **[RULED 2026-12-13]** *Cleave to the Bone* no longer moves the threshold. A Wound it deals to a creature puts
> one Confusion, gone once drawn, into the creature's kind's deck; the argument below is about the
> old text. *Cleave to the Bone* was not free, and the reason is worth keeping. The Wound threshold is a
> **constant read in two places**, and one of them is the reaction policy. Making it *4 for this
> attacker* means threading the attacker's number into `chooseReaction` — the function whose whole
> stated virtue is that it holds **no tuned constants**. One number, two readers and a signature
> change is cheap, but it is not nothing, and "costs the rules nothing" is a claim worth being
> strict about.
>
> **On My Call is the fourth reaction written to a trigger that is not an event**, after Quick
> Hands, Heckle and the Bard's old wording. *"On an ally's turn"* is a span, not a moment. The game
> has `allyHit`, which is a moment, but it is not this one — so this needs a trigger invented rather
> than a trigger chosen, which is why it is the most expensive of the twelve.
>
> **And Infantry's Signature and Tactic had the same name.** Both were *Shoulder to Shoulder*: the
> card grants an adjacent ally Block, the tactic stops either of you being moved. A player would
> hold one and carry the other under one name. The tactic is **The Line** now, which is what it is
> about and sits beside Guardian's *The Door*. A check refuses any two pieces of content sharing a
> name, which is how it was found.

**Cleave to the Bone** takes a round from a wounded creature's whole kind: one Confusion into its
deck, gone once drawn, so an Executioner's work reaches the rest of the pack. **Interpose** was already written into the reaction order before any node claimed
it.

### 2.2 Way of Shade

| Node | Signature | What it is |
|---|---|---|
| **Thief** | **The Opening** | Feature: **advantage against anyone carrying an opening** (§1.6) — whoever set it. |
| **Scout** | **Point Man** | Primary: **Foresee**. While you are the furthest forward of your party, Foresee **one extra type**. |
| **Duellist** | **Named** | Secondary: name one enemy. Against it, your **Parry also Strikes for 1**. Carries **no shield, ever**, and one card of its deck carries ⚔ Strike on the **secondary** ([specializations.md](specializations.md), *the exchange-rate table*). |
| **Assassin** | **One Opening** | Primary — **Spent**: Strike. Against a target that is unaware or carrying an **opening**, the damage is **doubled**. |
| **Cutpurse** | **Up the Sleeve** | Primary: Strike. On a hit, take **one item the target carries and is not wearing**. It is yours now. |
| **Burglar** | **The Kit** | Item slate, weight 3, which you may never put down: **+2 Shadow** on physical obstacles, whose difficulties stay the same. |
| **Archer** | **Loose and Step** | Primary: ranged **Strike, then Move 1**. |
| **Trapmaker** | **Set** | Secondary: place a trap on an adjacent square. The first enemy to enter is **Slowed (2)** and takes your Strike value. |
| **Acrobat** | **Over and Past** | Primary: Move your full value, **through enemy squares**. The one §11 rule worth breaking. |
| **Bard** | **Needle** | Primary: the target is **Heckled (1)**, save Presence 3 or Wits 4 — it draws fate with **disadvantage**. Its reaction is **Heckle**, which does the same to an enemy that arrives next to you. |
| **Gambler** | **Double or Nothing** | Primary: Strike, and draw **two** fate cards — **both apply**, added together. Variance, not advantage. |
| **Half-mage** | **One Trick** | Feature: **2 spell slots**, and formulas from more than one school: *The Long Step* (Shadow), *Slippery* (Elemental) and *The Shut Mouth* (Ward), learned along the way. |

> **[BUILT 2026-11-01] `needs` is a LIST, and the Health cost is why.** It was the largest gap in
> the game at six pieces of content; building it finished exactly **one**, *Boil*, because every
> other one wanted a second thing as well — a step that goes through armour, a Strike that uses the
> weapon in hand, a floor under an ally's Health, a cost that scales with the allies it covers. One
> string per card made a card blocked by two things look exactly like a card blocked by one, so the
> queue was ordered by **what somebody wrote down first**.
>
> A list separates two questions that were being answered as one:
>
> | | |
> |---|---|
> | **mentioned** | how many pieces of content name this gap |
> | **finished** | how many it is the **last thing standing** for |
>
> The second is the one to build from, and it could not be computed at all before. Today: *granting
> Block to an ally* is mentioned most, at four; *a reaction trigger beyond hit and arrival* and
> *granting Block to an ally* would each finish three.
>
> **And casting was the real gap under the named one.** `prepared`, `slotCost` and `effect` have
> existed since the data model was written and nothing ever read `effect` but the validator — so
> *a spell that costs Health to cast* was a price on an action that did not happen. A spell is now
> its own weapon: the slate answers `verbs.cast` the way an item does, so a formula goes through the
> same six resolution steps a Strike does, takes the same fate draw, and comes off armour and Block
> the same way. No second resolver.

> **[BUILT 2026-11-01] And a merged gap can be three different jobs.** The phrasing check unified
> *a reaction that answers a check* and *a reaction that answers a Cast* on the grounds that they
> agreed on four words and were probably one piece of work. They were not. A **Cast** is an event
> the engine raises; an ally's failed **check** is not an event at all, because nothing in the engine
> resolves a skill check. Of the three cards that named the merged gap, one needed a new trigger,
> one needed none (*Breath of the Spirit* answers `allyHit`, which has existed since the Bodyguard
> redirect), and one needs a resolver that does not exist.
>
> So the heuristic flags for review; it does not license a merge. **The proof that a merge was right
> is that building it finishes all of them** — and that is now something the column can be asked,
> because it is a list.

> **What `needs` means**, since the column is counted: *the engine would have to compute something
> and cannot.* It does **not** mean "the engine does not do this". Move is never resolved by the
> engine at all — figures are pushed around by hand ([core-rules.md](core-rules.md) §11) — so
> *ignoring difficult ground*, *through enemy squares* and *push 2* are **complete** cards with a
> sentence the table applies. Drawing that line is what makes the column worth counting, and it
> moved *Over and Past* from gap to built.

> **[BUILT 2026-11-01] All twelve exist as content now, and four of them work.** Each Signature is
> an action card, a feature slate or an item slate that a node hands over, and each one that the
> engine cannot work out **names what is missing** rather than hiding behind its prose. That list is
> the Way of Shade engine backlog, read off the content rather than remembered, and the validator
> asserts it so closing a gap shows up:
>
> | | Signature | What the engine lacks |
> |---|---|---|
> | ✓ | **The Opening** | nothing — it needed one new field, not a new mechanism (below) |
> | ✓ | **The Kit** | nothing — an item slate with a sentence is how every item works |
> | ✓ | **Needle** (*Heckle* until 2026-12-27, the name of the reaction it carries) | nothing, since **[FIXED]** below |
> | ✓ | **One Trick** | nothing — the slots and the formulas sit on the nodes, the sentence on the slate |
> | | Point Man | the **extra** type, which needs to know who is furthest forward |
> | | Named | a reaction that also Strikes |
> | | One Opening | doubling, and a clause that reads *any* opening |
> | | Lift | taking a card from another deck |
> | ✓ | **Loose and Step** | nothing, since **[BUILT 2026-11-01]** — a step may require a ranged item (core-rules §7, rule 3a) |
> | | Set | placing a trap on a square |
> | | Over and Past | moving through an occupied square |
> | | Double or Nothing | two fate draws that both apply |
>
> **The Opening needed a field, and the field is the interesting part.** The card-level `when`
> clause names **one** opening on purpose — one card, one combo, no interaction table — and a build
> whose whole claim is *I hit whatever you set up* needs **any** of them. Openings have been a
> computed list in config since the conditions were written and nothing read that list at the
> feature level, which is why the Thief's Signature had nowhere to live. One `advantage.vsOpening`
> flag on a feature slate, read by `advantageFor`, and the Way's keystone computes.
>
> **Three of them were defects rather than missing features, and all three are [FIXED].**
>
> - **Foresee was a named effect nobody implemented**, and the first diagnosis of it was wrong.
>   §6 of [core-rules.md](core-rules.md) says Foresee *"needs no icon of its own: it's a named
>   effect, like Taunt or Stabilize"* — so it was never supposed to be a verb, and the bug is
>   narrower than *"Point Man has no verb"*. What was missing was **the effect**: nothing in the
>   engine could look at an intent card. Foresee now sits in the effect vocabulary beside Heal,
>   Range and Blast, and reads one NPC type's intent — **whispered**, because §6 is explicit that
>   *who knows* is a decision at the table and not a rule. Point Man's remaining gap is the *extra*
>   type, which needs to know who is furthest forward.
> - **Heckle was a reaction *"when an enemy acts"*, which is not a trigger.** There are two events
>   in the game: a hit landing and an enemy arriving. The **identical defect was already fixed on
>   *Quick Hands***, whose trigger used to be *"any time on another's turn"*, and the cure is the
>   same: point it at a real event. It fires on **arrival** now — the enemy walks into reach and
>   attacks on the same turn, so the draw it spoils is the one that was coming anyway.
> - **Lift collided with `resolveLift`, which does something else.** The engine's removed a
>   *condition*; the Cutpurse's *Lift* steals a *card*. Same word, two mechanics — the
>   `range`-means-reach shape again, and the sort of collision that gets one of them implemented by
>   mistake. The function is **`liftCondition`**, and since the rules review (B12) the card is
>   **Up the Sleeve**, so *Lift* is only the keyword.
>
> **Heckle brought a condition and cost a hardcoded key.** *Heckled* — you draw fate with
> disadvantage — is the first condition that touches the **fate deck** rather than the body or the
> board, and it is Signature shape 5, *a condition in your hands only*: nothing else applies it. It
> is deliberately **not an opening**, because an opening is a setup worth nothing on its own and
> this one already pays.
>
> Declaring it turned up the last hardcoded condition in the resolver: advantage from **Invisible**
> was a literal `includes("invisible")`, which is the by-key pattern the condition flags exist to
> replace. Both are flags now — `grantsAdvantage` and `drawsWithDisadvantage` — and the next
> condition that changes a draw needs a config entry and nothing else.
>
> **Where a heckle sits in the arrival order is the policy, not a preference.** One reaction answers
> an arrival, so the order decides: **Sidestep, then Heckle, then Counter.** core-rules §3 states
> the threshold as *stops a Wound* or *stops you being dropped*, which makes mitigation outrank
> retaliation — stepping out of reach denies the attack, spoiling the draw blunts it, and the
> counter does neither and hits back instead.

**The Thief's and the Assassin's were rewritten when §1.6 was written, because §1.6 broke them.**
*The Opening* used to read *advantage against anyone you put a condition on, this fight*. Add *Call
the Shot* — a free secondary that Marks anything in sight (§3.3) — and a Thief spends round one
marking the room and has advantage against everything for the rest of the fight. The fix is the
better card anyway: an opening lasts a round, so the advantage lasts a round, and **whoever set it**
counts. The Thief stops being a character who sets up for themselves and becomes the one the party
sets up *for* — the reason somebody else's rain was worth casting. The Assassin then deepens their
parent's reading rather than carrying an unrelated list, which is what §5a of
[leveling.md](leveling.md) says a child node is allowed to do.

**Gambler is the one worth arguing about.** Advantage draws two and keeps the better; *Double or
Nothing* draws two and keeps **both**, which widens the tails instead of shifting the mean — a Miss
and a Critical in the same swing. It is the only card in the game that makes the fate deck more
dangerous to its owner, which is exactly what a gambler should be, and it needs simulation more
than anything else in this document.

### 2.3 Way of Mind  **[BUILT 2026-11-01]**

> **All twelve are content, and two of them work.** Eleven are written here; *Step Through* was
> already content, because Shadow Magic's price needed somewhere to live before this Way had a
> graph, so the node points at it rather than at a second copy.
>
> **The audit is thinner in this Way than in the other two, and the reason is structural.** A
> school's content is a **spell**, and a spell does fewer things the engine already has verbs for: a
> card modifies a Strike that is already resolved, while a formula puts a figure on the map, places
> terrain, reads a deck or spends its slots for good. Those are mechanisms, not modifiers. *Wither*
> and *The Bargain* are the two that work, and that is not an accident either — one is a condition
> with a saving throw, which is the oldest finished part of the engine, and the other hands the whole
> question to the GM on purpose.
>
> **A school's price is only a gap when the engine would have to charge it.** A secret the GM writes
> down, an elven debt, a pact, a finger: nobody computes those. Health, a bound Taint, skill cards
> set aside and a Wild until you sleep **are** tracked, so those prices are named in the column — and *a
> spell that costs Health to cast* is now the largest single gap in the game at three formulas.

Formulas, with their strength in brackets. Strength is the slot cost.

| School | Signature | What it is |
|---|---|---|
| **Blood Magic** | **Blood Price** (2) | Strike 4 at range 3, ignoring armour. Costs **2 of your own Health**. |
| **Necromancy** | **Call the Unquiet** (3) | A corpse within 2 rises and fights for you until the fight ends. |
| **Elemental Magic** | **Wall of the Sphere** (2) | A 3-square line of your element: cover, and difficult ground, until your next turn. Whoever enters it or starts a turn in it takes the element's condition. |
| **Poison** | **Wither** (2) | **Poisoned 1 (2)** on one target, save Might 3 or Agility 4 — Dazed, and 1 a turn past armour. |
| **Glamour** | **Not Here** (2) | You are **Invisible** until you attack or are attacked. |
| **Tattoo Magic** | **Graven Strength** (1) | A permanent tattoo: **+2 Strike with Heavy items**, never a firearm, in the **Body** group with Strong — and the GM writes down a secret. |
| **Asceticism** | **Nothing Left to Take** (1) | While your **hand is empty**, you cannot be reduced below 1 Health. |
| **Shadow Magic** | **Step Through** (2) | Teleport to any shadowed square you can see. A **Wild** card joins your fate deck, for good. |
| **Spiritualism** | **The Bargain** (3) | A minor god acts once this fight, from wherever it is. **The GM decides how**, and that is the point. |
| **Household Magic** | **Hearth and Home** (ritual) | Out of combat: a camp nobody unfriendly can find, for one night. |
| **Ward Magic** | **Unmake** (2) | Reaction — **Spent**: a ✦ Cast **you have survived before** does not resolve. |
| **Divination** | **The Reading** (2) | **Read 3** (core-rules §6) on any one fate deck **except your own**. |
| **Demonology** | **The True Name** (3) | **Compelled (3)** on one creature at range 4, ignoring cover. The debt **doubles**. |
| **Engineer** | **Shim and Wedge** (card) | Primary: 🧪 **Use** an item on an **adjacent ally** rather than on yourself. Secondary: ⇄ Ready. Reaction: 🛡 Block. |

**Unmake carries the school's whole price in its own text.** *A Cast you have survived before* is the
learning condition printed on the card: a warder's book is a record of what the party has lived
through, and the GM fills it by casting at them.

### 2.4 Way of Faith  **[BUILT 2026-11-01]**

> **All twelve are content, and one of them works.** *The Outcast's Due* is the exception for the
> same reason *Wither* was Mind's: it is a condition in an area with a saving throw, and that is the
> part of the engine that has been finished longest.
>
> **A god's Obedience is on the node, not on the card**, because it applies to everything that god
> ever grants &mdash; and it is derived rather than granted, which makes it a Tactic's opposite
> number: you hold **every** title's Tactic and **every** god's Obedience. A devotee of two of The
> Five pays both.
>
> **The four lone gods' gifts sit beside their obediences**, as the two halves of one bargain. Three
> of the four are prose the table applies; **Vax's is not** &mdash; *his miracles need no free hand*
> contradicts `SpellSlateData.needsFreeHand`, which returns `true` by construction, and that is the
> cleric-fighter's whole existence waiting on a field.
>
> **And this Way turned the biggest gap in the game up to six.** *A spell that costs Health to cast*
> is now three of Blood Magic's formulas and three of Vax's miracles: two Ways arrived at the same
> mechanism from opposite ends, a mage spending their own substance for power and a war god counting
> his priest's blood first, and neither can be built without it.

Miracles. A god's list is short, and these are each god's first and defining one. The four lone gods'
rule-bending gifts are in [specializations.md](specializations.md) and are **not** repeated here —
they belong to the node, not to a miracle.

| God | Signature miracle | What it is |
|---|---|---|
| **The Eternal God** | **The Clean Hand** (2) | An ally's next check or attack **cannot fail**: a check's worst result is a **Partial**, and an attack's Miss counts as **+0**. One cheaper on a brother or sister in faith. |
| **The Eternal Spirit** | **Breath of the Spirit** (2) | Reaction: heal an ally **3**, at any range, ignoring cover. |
| **Sessyfyn** | **The Tide Knows** (2) | An ally draws fate **twice** on their next action: both cards' values **add together**, and a Miss or a Critical on either counts. The sea is not fair. |
| **Valtor** | **The Drum** (1) | **Burn 1**: your next Strike this turn is **+3**. |
| **Fagar** | **The Borrowed Face** (3) | **Spent**: one enemy spends this round attacking **its own ally**. |
| **Vulpet** | **The Outcast's Due** (3) | Every enemy adjacent to you is **Compelled (2)**, save Presence 3 or Wits 4. The outcast is who the crowd turns on. |
| **Brendan** | **Out of Barren Ground** (3) | Plant it. At the start of your **second** turn after, every ally within 2 heals **4**. |
| **The Grey** | **The Silent Hour** (2) | Reaction, adjacent only: an enemy's action **does not happen**. |
| **The Purple** | **The First Taste** (2) | **Tainting 2** on one adjacent enemy. You gain **1 Taint** yourself. |
| **The Yellow** | **The Rumour** (2) | Name a lie before the fight. One enemy type acts as if it were true, for as long as you spend a **secondary** each round keeping it up. |
| **Vax** | **The Club and the Line** (2) | Strike **every adjacent enemy** — no free hand needed, because the club is the symbol. Costs **2 Health**. |
| **The First** | **The Long Night** (3) | Drain **3 Health** from an adjacent living target and **gain it**. |

Four of these pay in something other than slots — Valtor in Burn, Fagar in Spent, Vax and The
Purple in their own Health and Taint — which is the Way's design read at the card level: **the gods
differ in what they take.**

§3.5 makes that general: each god now states an **Obedience** that applies to everything it grants,
because a miracle is free to learn and paid for every time you ask. These twelve are repeated there
under their gods.

#### The four orders  **[BUILT 2026-11-02]**

> **A god is a choice between twelve. An order is what you do about it.** Until this was built, Way
> of Faith had the first and not the second: twelve doors at the top and nothing behind any of them,
> where Strength, Shade and Mind each put three titles at tier 1 and nine or ten behind them. A
> priest reached level 5 and had nothing left in their own Way to walk toward.

**The world wrote these before the rules did.** Every religion's *Groupings* section in
[Firma.md](../worldinfo/Firma.md) lists the same kinds of institution under different names, and
[specializations.md](specializations.md) listed all of it as content that reached the rules through
nothing at all:

| Order | Signature | What it is |
|---|---|---|
| **Inquisitor** | **The Writ** | Judged (2) at range 6, no save. The Black Circle of the Eternal God, God's Spirit of the Eternal Spirit: the faith's own police. |
| **Shieldsworn** | **The Order's Shield** | Reaction: 🛡 Block **2** to an adjacent ally, never to yourself. The Holy Shield, the Holy Sword, and whatever the Five call a war-band. |
| **Anchorite** | **The Long Silence** | Ready **2** and Shake Off **1**, but only in a round in which you did not move. The White Brothers, the Black Sisters, the Devoted. |
| **Flagellant** | **The Scourge** | **Burn 1**, then Strike **+2** and move 2. The Flagellants, the Berserkers, the Mummers: pay first, strike harder. |

**The order is the tier and the religion only names it**, which is what keeps this from being twelve
times four. An order is open to a priest of any god, so **four** titles serve twelve where
**forty-eight** would be needed to give each god its own, and a Vax priest and a priest of The Purple
can both be Inquisitors without sharing a single miracle.

**None of the four Signatures is a miracle, and that is not a compromise.** A miracle belongs to a
god; an order does not, so a Signature miracle would have to belong to twelve lists at once or to
none. These are cards, which belong to the holder &mdash; and *what you do in the god's service* is
an action rather than a prayer. Three of the four need nothing the engine does not already do, which
is new for this Way: **Judged** is an opening and openings are published rather than resisted
([conditions.md](conditions.md) §1.2), `block` is already Block given to somebody else, and Burn
is a cost a card half has always been able to pay. The fourth, *The Long Silence*, needs **a step
that reads a turn in which you did not move** &mdash; the engine has `charging`, which reads the
opposite.

**A priest pays both vows.** An order carries an **Obedience** like a god's, and obediences
accumulate as Tactics do (§2.5): the order's Tactic joins your god's title's, and your god's
Obedience still stands beside the order's rule.

| Order | Takes | Its rule |
|---|---|---|
| **Inquisitor** | a secret | You hold one thing about every ally that the others do not know, and the order may ask you for it. |
| **Shieldsworn** | ground | You may not give ground: while an ally is nearer the nearest enemy than you are, you may not end a move farther from that enemy. |
| **Anchorite** | approach cards | At each long rest, three approach cards chosen at random are set aside until the next one. The cloister keeps them. |
| **Flagellant** | a permanent Wild | One Wild stays in your fate deck for good. An ecstasy is not a thing you put down. |

> **The Shieldsworn's vow was a kept-free spell slot until it was written down beside §1.4.** The
> invariant there is that no list runs past the caster it is handed to, and the trunk's slot ladder
> exists to make a priest's five arrive with their god's list &mdash; so a vow that empties one slot
> would put every god's strength-5 back out of reach for a quarter of the tier, in prose no code path
> reads. **An order may take anything except the thing another rule just paid for.** It takes ground.

> **[FOUND IN CODE 2026-11-02] An order costs a priest their miracles, and the measurement is
> stark: at level 8 the order route leaves them with five slots and one miracle.**
>
> An order's lead-in grants no miracles, and cannot: a node open to all twelve gods does not know
> which list to grant from. So the three levels that buy an order are three levels that buy no
> miracle, and the comparison at level 8 is
>
> | At level 8, a priest has | miracles | and |
> |---|---|---|
> | taken an order | **1** (weight 1—3) | the order's Signature, its Tactic and its rule |
> | stayed on their god's branch | **2 or 3** (weight 3—8) | **1 or 2** free choices from the god's list |
>
> Way of Mind has no such trade: a school's lead-in nodes grant formulas, so a mage reaches a tier-2
> title holding **3.3** of them, and depth and content arrive together. **The slot ladder of §1.4
> pays for a list this route never acquires.**
>
> **[RULED 2026-12-13] Built: Ordination grants one miracle from the god you are sworn to**, so an
> order-route priest reaches level 8 with two. `choose: { from: "sworn" }` resolves against the
> character's own vows ([leveling.md](leveling.md) §4a). The note as it stood: the fix is one small
> mechanism rather than more content, a node that grants **a
> choice from whatever god you are sworn to**. `choose: { from }` cannot express it today, because
> `from` is a literal source name ([leveling.md](leveling.md) §4a) — it would need to resolve
> against the character's own creed. One such node on the Ordination step would close the gap
> without giving any order a miracle of its own.

> **One order, for good**, the same way one religion is for good. `exclusive: "order"` is the second
> family the group rule of [leveling.md](leveling.md) §3 has ever had, and that is the proof the rule
> was written general rather than for the gods.

### 2.5 Tactics — how each specialization fights  **[DRAFT]**

> **[BUILT 2026-11-01, RULED 2026-12-27, RULED AGAIN 2026-12-31] Every title's Tactic is a
> feature slate, kept by that title.** A specialization node is a node like any other: what it
> gives, you keep. So a character holds **every** title it has earned and **every** one of their
> Tactics, each a slate kept by its own title's node. A Cutpurse who crossed to Acrobat holds
> *Never Where You Looked* and *Never Cornered* both. The old rule (only the deepest title's) is gone: it
> fought the group rule, which already says what may and may not stack.

A Signature says what a node lets you *do*. A **tactic** says how it makes you *stand*.

> **A tactic is a feature, always on, that makes a different position correct.**

#### Why a feature and not a card

Measured, not assumed: **a one-of-sixteen card is in your hand 31% of turns**
([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §4). A thing that is true a third of
the time cannot shape how you play — it can only be a trick you sometimes have. A tactic has to be
true on the turn you are deciding where to stand, which means it has to be true every turn.

#### Why players should have them at all

**Monsters already do.** Pack Tactics and Shield Wall have been in core-rules §9 since the rules were
written, and they are the only two positional rules in the game — so the monster side has had a
positional grammar and the player side has had cards. **A tactic is that machinery pointed the other
way.**

And positioning is where it matters most: mobility is worth **29.5 points of win rate** in the fights
where it counts (§11), which makes *where you stand* the strongest decision a player makes and the one
with almost nothing written about it.

> **One of these was written against a model the game does not use.** *The Crowd Wants Blood* read
> *"you draw fate with advantage on reactions"* until reactions were implemented — and **no reaction
> draws fate** (core-rules §3): a Parry is the item's Defend value, flat. That
> invariant is what makes an automatic reaction's threshold statable, so the tactic was rewritten
> rather than the rule. It now hooks that threshold instead, which is a better fit for the node
> anyway: a Gladiator answers everything, and pays for it in cards.

#### The rules that stop these being power creep

**1. Tactics accumulate, like every other feature.** **[RULED 2026-12-31]** An Assassin fights like
the Thief it was as well ([leveling.md](leveling.md) §5). What keeps two from adding up is rules 2
and 3: a tactic grants a position, not a number, and advantage does not stack. Two tactics that
reward the same place to stand give one advantage; two that reward different places give a choice
of where to stand. A downside a title carries (*Forward Only*, *The Drum Does Not Stop*, the
Musketeer's) stays as well: it was the price of the title, and keeping the title keeps the price.

**2. A tactic names a position or a behaviour, never a number.** It may grant **advantage**, **remove
a penalty**, **add a reaction**, or **restrict movement** — it may never add +N to anything. Advantage
does not stack, which caps it for free; a flat bonus would not be capped at all.

**3. A tactic must fail the swap test.** Offer it to a sibling node: if it would work there, it is not
a tactic, it is a house rule with a name on it ([leveling.md](leveling.md) §5a.2).

**4. No tactic sits wholly inside another.** **[RULED 2026-12-31]** Titles accumulate, so a second
title must always add something. Two tactics may share an effect only when it fires in different
situations; a tactic whose every effect another already gives, as often or more, is a dead
purchase. The validator holds a table of every tactic's effects and when each fires, and fails on
any tactic another contains. It found two: the Half-mage's *One Hand Free* inside Tattoo Magic's
*Nothing to Prepare* (Tattoo Magic keeps Silenced only), and the Artillerist's *Ranging* inside *No
Shelter for the Guilty* (the Eternal God's priest sees through cover with Casts only).

> **This is also the answer to a question §11 raises.** That section recommends **no flanking bonus**,
> because positioning already swings more than three damage rungs. A tactic looks like the opposite —
> the Assassin's is flanking in all but name. The difference is that it belongs to **one node**:
> positional rewards exist in this game, but each is somebody's, so **nobody has them all**. A
> universal flanking rule would reward every character for the same thing; tactics that each reward
> their own position reward different things, which adds decisions rather than power.

#### What the engine enforces  **[2026-11-16]**

A Tactic is **derived and printed**, and for most of this list that is the whole of it. `tacticsOf`
reads every title you hold and puts each name and text on the character sheet and in the level-up
pane, and the engine reads them only by name (`system.heldTactics`) where a rule needs it. For a rule about where people stand that is the right default: the ones below name advantage,
cover and adjacency, which the engine already scores, so a table applying them is applying
arithmetic the engine knows.

> **[2026-12-12] Four now, and each goes with its tactic.** *Immovable* and *Through the Window*
> joined the two below once forced movement and difficult ground existed. All four are
> `tacticGrants` on the title's node, read off **every** title held, so each title's rules come
> and go with its own Tactic. **[2026-12-27]** *The Firing Step* and *The Empty Cell* joined them
> (below).
>
> **[BUILT 2026-12-30, WIDENED 2026-12-31] Most Tactics are the engine's now, by name.** A title's
> `tacticGrants.rules` names the Tactics the engine plays (`CARDRPG.tacticRules`), and
> `tactic-rules.mjs` reads each in one place: the advantage, disadvantage and cover a position
> gives, who forced movement cannot move, which conditions are kept off while a position holds,
> whose reactions are silenced, a Strike nobody may answer, a target nobody may single out, a walk
> cut short or refused (*The Door*, *The Alley*), and ground for one side only. *No Second Thought*
> is said in chat when a Strike drops an enemy, and the player takes the step. What stays the
> table's is a choice a person makes: *Never Cornered*, *The Call*, *Never Leave
> Them*, *The House Helps*, *Already Seen* and *The Tide Comes In*, and the half of *Through the
> Window* that is about obstacles.
>
> **[RULED 2026-12-31] A title may have no Tactic.** A Tactic is a feature, and a title has one
> only where the specialization would naturally fight that way. The Cutpurse (whose Signature
> already steals), Necromancy (corpses are not to be the battlefield's furniture), Poison (a
> poisoner is not in the fight) and the Trapmaker (a trail behind you was a fugitive's) hold none.
> The Trapmaker has the skill tag **Trapcraft** instead: finding, making safe and lifting a trap.
>
> **[RULED 2027-01-01] And each of the four holds a feature in its place**, none of them about
> where you stand. The Cutpurse has *Empty Hands*: Shadow against people while a hand is empty,
> added to a check by hand like a situational item. The Trapmaker has *Two Rooms Ago*: one trap,
> the one *Set* lays, beside them before round one unless they are caught. Necromancy has *The
> Cold Is Kept*: the Taint its formulas bind never counts towards Signs of Corruption. Poison has
> *The Slow Measure*: a Poisoned the poisoner inflicts lasts a round longer.
> Three were cut back to the half that fits: *Immovable* lost the difficult ground (armour does
> not wade mud), *The Firing Step* lost the ban on Striking an adjacent enemy, and *Furthest
> Forward* is now the Scout acting before every enemy in a fight's first round (the drawn order
> comes back in the second; `firstRoundOrder`). *The Cup Passes* takes the Taint meant for an
> ally beside the priest, always, so nobody stops to choose. *The Empty Cell* is a strong mind
> rather than a still body: Heckled and Compelled never take the Anchorite, and every dose of
> Fear, Doubt, Rage, Compulsion or Confusion another figure deals them is one card smaller.
>
> **[RULED 2026-12-31] No Tactic forbids a reaction outright.** *The Charge* and *The Drum Does
> Not Stop* made a Strike unanswerable; now every reaction that answers it reduces half as much,
> rounded down, so a shield still helps and a Bodyguard may still step in. Valtor's price is the
> same modifier turned round: the priest's own reactions reduce half as much, and the old ban on
> Defend halves and Block and Parry reactions is gone, so a Gladiator who swears to Valtor keeps a
> working Signature. *Forward Only* is the Berserker's whole trade in one line: Strikes with
> advantage, and every attack against them with advantage too.
>
> **[RULED 2026-12-31] And the last two walls came down.** *Nobody Lies Twice* halves the reduction
> of a reaction an opened enemy answers the Inquisitor with, and *Close Enough to Touch* halves the
> damage of a Strike The Grey's arrival sets off. Counter and Overwatch draw no fate, so a
> disadvantage would have had nothing to act on. Halving is on the sum, rounded down, and a card
> that would take off nothing is never spent. *The Line of Vax* keeps only its cover: *The Line*
> already holds the Infantry and every ally beside them still. The six Tactics that are a choice --
> *Never Cornered*, *Never Leave Them*, *The Call*, *The House Helps*, *Already Seen* and *The Tide
> Comes In* -- are played now, and ask their holder where the choice is theirs.
>
> **[RULED 2026-12-31] Sides are the token's.** A character is always the party's; an npc is the
> party's when its token is Friendly, nobody's when Neutral, and the opposition's when Hostile or
> Secret (`sides.mjs`). A creature somebody controls turns Friendly while it is held, so it no
> longer sets off its own controller's Sidestep or counts as a foe for anybody's Tactic, and a
> bystander is nobody's enemy.
>
> **[RULED 2026-12-31] A condition Cast is an attack every Tactic sees.** It draws nothing for its
> caster, so the Tactics move the target's save instead: the attacker's advantage is the save's
> disadvantage, the target's own Tactic disadvantage is the save's advantage, and *The Running
> Commentary* still takes the attacker's away last. *At Home in the Dark* refuses one aimed at a
> single figure, and it counts as Fagar's first attack. *The Long Odds* and *The Running
> Commentary* read every save in a fight as well, because both say *draws fate*.
>
> **What two Tactics do to each other** is settled by one order, because each figure has one
> Tactic and a fight puts several on the board at once. Advantage and disadvantage from both
> sides are gathered first and cancel as any two do; *The Running Commentary* then takes away
> whatever advantage is left. A Tactic that ignores cover goes through cover a Tactic gave. A
> Strike nobody may answer is answered by nobody, a Gladiator's Parry included. A condition kept
> off is kept off whoever brings it, so a Berserker with two enemies beside them walks up to a
> priest of the Purple undazed. Two Tactics that make the same ground difficult make it difficult
> once, because ground is a set of properties and not a sum.

Two of the fifty-two are engine rules, and they are the two with a different shape: **they set a rule
aside rather than describing a position.** *Nothing to Prepare* and *One Hand Free* grant
`freehandCast`, which `resolve.mjs` has refused a cast without since Vax was built, and Tattoo
Magic also grants `castsSilenced` ([leveling.md](leveling.md) §4, *A rule set aside*). That is the
test for whether a Tactic can be enforced at all: **a rule stops applying, and the engine already
has that rule.** A Tactic that needs a rule the engine does not have is prose however it is worded,
which is what the next paragraph is about.

> **[RULED 2026-12-27] What exists now, and what the rest are waiting on.** Forced movement,
> difficult ground, high ground and **condition immunity** all exist: the first three in the
> ground layer and `forceMove`, immunity as the **Immune** condition an item, a potion or a Tactic
> can hold. So the test above now passes for two more: *The Firing Step* (`pointBlank`, no
> ranged-in-melee penalty) and the load half of *The Empty Cell* (`immune`, never Burdened or
> Overloaded). What stays prose is what is **conditional** -- *Forward Only*, *Past Caring*,
> *Alone and Unafraid*, *The Line*, *The Still Point*, *The Crowd Wants Blood* -- because a rule
> (**[BUILT 2026-12-30]** all six are built now: the condition is asked of the board when it
> matters, not derived and stored)
> that holds only while two enemies are adjacent needs a condition that comes and goes with the
> board, and nothing derives one yet. **A reaction budget does not exist**:
> `noReactions` is a blanket per-actor flag, so *an extra reaction* and *cannot be answered by a
> reaction* have nothing to add to or take from. These are the primitives, not the Tactics, and each
> would serve cards that are already written.

**Overwatch is the near miss, and it is worth reading as one.** Its entire mechanism was built on
2026-11-09 — facing, a sixty-degree arc, a `watch` trigger, `answerWatch` picking one shooter by
initiative — and the Tactic was reworded to that geometry rather than the other way round. But
`reactionsFor` gathers a held shot from **upright cards** only, so an Archer gets Overwatch by
playing *At Full Draw*, not by being an Archer, and *without spending a card* is the one clause of it
nothing implements. **[RULED 2026-12-13] Overwatch is a reaction like any other.** The Tactic gives
the Archer the reaction, and it is paid the way every reaction is: one upright card from the hand,
discarded, and a point of stamina, the way a ward spell is paid. Card-free was never built and is not
wanted: a reaction that costs nothing is a reaction no other one is. A held *At Full Draw* is still
its own shot, and the Tactic's shot never spends a card that is answering with its own row.

#### Way of Strength

<!-- generated: tactics-strength -->

| Node | Tactic | |
|---|---|---|
| **Infantry** | **The Line** | While an ally is adjacent to you, forced movement never moves either of you. |
| **Executioner** | **No Second Thought** | When an enemy drops to 0 Health from your Strike, Move 1 at once. |
| **Gladiator** | **The Crowd Wants Blood** | Your Parry and Block fire on every hit an adjacent enemy lands on you, serious or not. |
| **Guardian** | **The Door** | An enemy that begins its move adjacent to you ends that move as soon as it enters another square adjacent to you. You do not pin them; you stop them getting past. |
| **Ironclad** | **Immovable** | Forced movement never moves you. |
| **Artillerist** | **Ranging** | If you did not Move this turn, your ranged attacks ignore cover. |
| **Tactician** | **The Call** | At the start of a round, name a square. The first ally to end a move there draws Fate with advantage on their next attack. |
| **Knight** | **The Charge** | If you moved 3 or more squares in a straight line this turn, the reductions of reactions that answer your Strike are halved, rounded down. |
| **Berserker** | **Forward Only** | Your Strikes draw Fate with advantage, and so does every attack against you. |
| **Musketeer** | **The Firing Step** | Your ranged attacks never take the ranged-in-melee penalty. |
| **Street Fighter** | **The Alley** | While both your hands are empty, an enemy adjacent to you may not leave the squares adjacent to you except by forced movement. |
| **Bodyguard** | **Never Leave Them** | When an ally adjacent to you moves away, you may Move 1 as a reaction to follow, paid like any reaction: one upright card from your hand and one Stamina. |

<!-- /generated: tactics-strength -->

#### Way of Shade

<!-- generated: tactics-shade -->

| Node | Tactic | |
|---|---|---|
| **Thief** | **Never Where You Looked** | When an enemy's attack on you draws a Miss or deals you no damage, that enemy is Off-Balance until the end of your next turn. |
| **Scout** | **Furthest Forward** | In a fight's first round you act before every enemy. If the fight opens with a surprise round, you act first in that round instead, whichever side was caught. |
| **Duellist** | **One at a Time** | While exactly one enemy is adjacent to you, you have advantage against it. |
| **Assassin** | **From Behind** | You have advantage against an enemy while one of your allies stands adjacent to it, on its far side from you. |
| **Burglar** | **Through the Window** | You ignore difficult ground, and no enemy blocks your movement in a square that holds an obstacle. |
| **Archer** | **Overwatch** | Any upright card in your hand can fire as Overwatch: an enemy that walks into the ground you are watching takes a Strike as a reaction, paid like any reaction: that card and one Stamina. |
| **Acrobat** | **Never Cornered** | Once a round, when you are attacked, you may Move 1 as a reaction before damage is worked out, paid like any reaction: one upright card from your hand and one Stamina. If that takes you out of the attacker's reach, the attack misses you. |
| **Bard** | **The Running Commentary** | An enemy within 3 of you that would draw Fate with advantage draws normally instead. |
| **Gambler** | **The Long Odds** | While two or more enemies are adjacent to you, you draw Fate with advantage. |
| **Half-mage** | **One Hand Free** | Casting never needs a hand free. |

<!-- /generated: tactics-shade -->

**The Assassin and the Archer are the two this section was asked for**, and they are worth comparing
because they answer the same question from opposite ends. *From Behind* rewards standing where the
enemy is **already busy**; *Overwatch* punishes the enemy for **arriving** anywhere you can see. One
is about your position, the other about theirs — and *Overwatch* is the only tactic in the game that
extends core-rules §11's *arriving is answered* past the square you are standing in.

#### Way of Mind

A caster's hard problem is not what to cast, it is **where to stand** — ranged-in-melee, line of
sight, and their own Blast. Every tactic here is about that.

<!-- generated: tactics-mind -->

| Node | Tactic | |
|---|---|---|
| **Engineer** | **Nothing Is Scrap** | Corrode on your armour and Blunt on your weapons, and on those of an ally adjacent to you, are repaired at the end of a fight with no check and no kit. |
| **Blood Magic** | **Your Own Blood Is Nearest** | You never take disadvantage for casting with an enemy adjacent. |
| **Elemental Magic** | **The Sphere Holds** | Your own Blast spares you alone, whatever the card says. |
| **Spiritualism** | **Something Is Always Listening** | An enemy within 6 of you is never Invisible to you. |
| **Asceticism** | **The Still Point** | If you have not Moved since your last turn began, forced movement never moves you and melee attacks against you have disadvantage. |
| **Demonology** | **The Terms Are Binding** | A condition you have put on an enemy cannot be removed by that enemy's own action. |
| **Shadow Magic** | **At Home in the Dark** | While you stand in a shadowed square, enemies more than 2 squares away cannot target you at all. |
| **Ward Magic** | **The Standing Guard** | Once a round, a ward that answers a Cast costs no card and no Stamina. It still spends its preparation. |
| **Household Magic** | **The House Helps** | Indoors you ignore difficult ground, and you know where every door is before you see it. |
| **Glamour** | **Never Quite There** | Ranged attacks against you from more than 3 squares have disadvantage. |
| **Tattoo Magic** | **Nothing to Prepare** | Silenced does not stop you -- your spells are on your skin, not in your mouth. |
| **Divination** | **Already Seen** | You are never surprised, and at the start of any round you may swap your place in the initiative order with a willing ally's. |

<!-- /generated: tactics-mind -->

**Tattoo Magic's is the only player answer to Silenced in the game.** [conditions.md](conditions.md)
§8 records that Silenced is the one condition that can empty a turn and that it does so only to
casters; the tattoo mage is the caster it cannot touch, which is what paying for your magic in skin
rather than words should buy.

#### Way of Faith

Each is shaped by the god's **Obedience** (§3.5), because a priest's tactics are not theirs.

<!-- generated: tactics-faith -->

| Node | Tactic | |
|---|---|---|
| **The Eternal God** | **No Shelter for the Guilty** | Enemies get no cover against your Casts. |
| **The Eternal Spirit** | **Where the Air Goes** | An item or a card you use to heal or help reaches any ally you can see, ignoring cover and range. |
| **Vax** | **The Line of Vax** | While two or more allies are adjacent to you, each of you is in cover against ranged attacks. |
| **The First** | **What Is Left** | At 0 Health you take your Wound as you fall, then keep acting as though at 1 until the end of that round: you are not unconscious, you make no dying draw and damage cannot kill you. Then you start dying, unless you have been healed. |
| **Sessyfyn** | **The Tide Comes In** | At the start of each round, move any one willing ally 1 square. |
| **Valtor** | **The Drum Does Not Stop** | The reductions of reactions that answer a hit on you are halved, rounded down -- and so are those of reactions that answer your Strike against an enemy you moved toward this turn. |
| **Fagar** | **Nobody Remembers Your Face** | The first enemy attack on you each fight draws Fate with disadvantage. |
| **Vulpet** | **Alone and Unafraid** | While no ally is within 2, you cannot be Compelled and enemies have disadvantage against you. |
| **Brendan** | **Roots** | A square you have stood in for a whole round is difficult ground for your enemies, and forced movement never moves you off it. |
| **The Grey** | **Close Enough to Touch** | Moving into a square adjacent to an enemy ignores difficult ground, and a Strike your arrival sets off deals half damage, rounded down. |
| **The Purple** | **The Cup Passes** | Taint another figure would put on an ally adjacent to you comes to you instead. |
| **The Yellow** | **Nobody Knows Where You Are** | Ranged attacks and Casts against you have disadvantage if you have moved since the round began. |

<!-- /generated: tactics-faith -->

And the four orders, shaped by the order's **rule** rather than by a god's Obedience, which is the
same bargain one layer down.

<!-- generated: tactics-orders -->

| Node | Tactic | |
|---|---|---|
| **Inquisitor** | **Nobody Lies Twice** | When an enemy carrying an opening you put there answers your attack with a reaction, its reduction is halved, rounded down. |
| **Shieldsworn** | **Nobody Falls Beside You** | Forced movement never moves an ally adjacent to you, and an enemy adjacent to you has disadvantage against that ally. |
| **Anchorite** | **The Empty Cell** | You cannot be Heckled or Compelled, and every dose of Fear, Doubt, Rage, Compulsion or Confusion another figure deals you is one card smaller. |
| **Flagellant** | **Past Caring** | While your Health is half or less you cannot be Compelled or Heckled, and your Strikes have advantage. |

<!-- /generated: tactics-orders -->

**The Yellow's is the strangest and the most Yellow.** *Nobody Knows Where You Are* means the enemy
aims at a lie: you moved, and they did not notice. It costs nothing and changes every enemy's targeting
decision, which is the god of the rumour doing on the battlefield exactly what she does in a city.

#### Open

- **None of them is simulated.** The simulator has one hero, so the ones that most obviously need a
  party — *The Line*, *From Behind*, *Never Leave Them*, *The Line of Vax* — cannot be measured at
  all yet.
- **Three lean on terrain the simulator does not model**: *The Ground You Chose*, *At Home in the Dark*
  and *Roots*. The rules for difficult ground, shadow and high ground are new (§11) and the map in
  [../sim/](../sim/) is still open ground.
- **[RULED 2026-12-12, OVERTURNED 2026-12-31]** A character used to lose an earlier tactic when a
  deeper title arrived. **It keeps it now**, as rule 1 says; what follows is the history.
  ~~The deeper title replaces.~~ Each tactic names the right place to stand, several
  pull opposite ways (*The Still Point* against *The Charge*), and each is written strong on the
  understanding that nobody holds two. **The engine now agrees.** The four tactics it enforces
  (*Immovable*, *Through the Window*, *One Hand Free*, *Nothing to Prepare*) used to set their rule
  aside from the title's node, which is owned for good, so an Ironclad who went on to Berserker
  stayed immovable under a sheet that said *Forward Only*. Their rules are read off the deepest
  title now and go when the tactic does. Vax's free hand is his god's gift, not a tactic, and stays.

---

## 3. Minor-node content  **[BUILT 2026-11-01]**

> **Both Way pools are content now**, so a minor node grants a card from its **own** Way rather than
> from the six common ones — which is what the backbone was missing: a Way about position and a Way
> about weight had the same ordinary cards behind their titles. The trunk still draws on the common
> pool, because a trunk is where a character is not yet anything in particular.
>
> Twenty-five cards, fifteen of which the engine does everything for. The other ten name what is
> missing, and the audit now runs over **all** content rather than the Signatures alone — because a
> gap shared by three cards is one piece of work, not three.
>
> **[2026-11-01] And a gap shared by three cards can be written up three times.** The queue read
> *a card that requires a ranged item* (3), *a card that requires an item with a tag* (1) and *a
> card that requires both hands* (1): three entries, one field, **six cards** once it existed and
> five gaps closed. Counting distinct **strings** overstates the work whenever the same mechanism is
> described from each card's point of view, so the validator now also refuses two gaps that agree on
> their first four words. The totals then: **32 pieces complete, 23 with a gap, 22 distinct gaps**,
> the largest being *granting Block to an ally* at two.
>
> **[2026-11-01] And then the eighty-five formulas and the sixty-one miracles arrived**, which is
> ninety-five pieces of content in one pass and four times the audit's previous size. The totals
> today: **61 pieces complete, 136 with a gap, 98 distinct gaps**.
>
> The flat tail is gone and the queue has a plain first item, which it did not have at twenty-two:
> it was a six-way tie at two, and it is now *a spell that taints its caster* at **eight** — every
> one of Necromancy's five formulas and The Purple's thesis pay in Taint. The gap that would
> **finish** the most is a different one, which is the whole reason both numbers are kept: *a
> permanent formula that is never prepared and carries a bonus* finishes **five** of Tattoo Magic's
> seven outright, where the Taint price finishes none of them alone.
>
> **That gap is built, and it was built by deciding the seven are not formulas.** All seven of the
> school are features &mdash; *a thing usable without being equipped or prepared*
> ([card-slate-schema](../foundry/card-slate-schema.md) §2.4) &mdash; which is why the top of the
> queue is now *a spell slot spent for good*, named by the same seven cards. A gap closed by
> reclassifying the content rather than by adding a field is still closed; what it leaves behind is
> the price, and the price is a Way ladder decision.

The 48 above are the titles. **Most of a character is the nodes in between**, and §1.5 says what
those hand out: a card, a skill card, a training, a know-how, a feature, a prune, a spell slot,
Health, a rest token.

**This is written as pools, not as assignments**, because the graph does not exist yet
([leveling.md](leveling.md) §10). A pool is a set of cards the minor nodes along a branch draw
from; when the graph is authored, a node's `grants[]` names one. That is also the only form that
survives [leveling.md](leveling.md) §8 — an add-on hangs new nodes off an existing one and must be
able to grant content without core re-releasing anything.

Everything here obeys §1.1 (one card, one gift) and §1.3 (one rung of the cost ladder). A blank cost
column means the card is a re-arrangement of verbs you already have, which is free.

> **Two minor nodes in three draw from a pool; the third is bespoke**
> ([leveling.md](leveling.md) §1). That ratio is what makes these sections the right size — six
> common cards plus a Way's thirteen or fourteen is about twenty, against about twenty pool nodes per
> Way. A pool card may sit on nodes in several branches, which is what a pool is **for**, but never
> **twice on one path**: that is a validator check rather than a writing habit. The bespoke third
> goes **last on the edge**, immediately before the title it leads to.

### 3.1 The common pool — nine cards

Any Way's minor nodes may grant these. **They are deliberately dull**, and that is their job: they
are the backbone §1.5 asks for, and a Signature only feels like a Signature against a background of
ordinary improvement.

| Card | ▲ Primary | ▼ Secondary | ⚡ Reaction | Cost |
|---|---|---|---|---|
| **Off-Hand Blow** | ⚔ Strike | ⚔ Strike −1, needs a **Light** weapon and **no Heavy one in hand** | Parry | – |
| **Measure** | ⚔ Strike +1 | 👣 Move 1 | Parry | – |
| **Hold the Line** | 🛡 Defend | ⚔ Strike −1 | Parry | – |
| **Press** | ⚔ Strike, then 👣 Move 1 | 👣 Move 2 | Sidestep | – |
| **Both Hands** | ⇄ Ready, then ⚔ Strike | ⇄ Ready | Use | – |
| **Dig In** | ✚ Heal 2 | 👣 Move 1 | Block | 🔥 **Spent** |
| **Say the Words** | ✦ Cast | 👣 Move 1 | – | – |
| **Blade and Word** | ⚔ Strike | ✦ Cast −1 | – | – |
| **Follow the Verdict** | ⚔ Strike, with advantage against a **Judged** target | 👣 Move 1 | – | – |

**[PLACED 2026-12-13] Every card here is on a node now.** *Press*, *Dig In* and *Blade and Word*
were in this pool and on no node, so nobody could have them. They went where a node granted only a
point of something: **Press** on *Old Scars* (Strength, level 4), **Dig In** on *The Unseen*
(Elemental Spirits, level 9) and **Blade and Word** on *The First Formula* (the Duellist's line,
level 7). Dig In was first put on *The Ranks* at level 8, and moved, because one card there made
level 8 out-pay level 9 and broke leveling §5b. The two Way reactions went the same way: **Set
Spear** on *Siegework* (Infantry) and **Roll With It** on *Nerve* (the Duellist), and the **Arcane
Focus** feature on *Circles* (Elemental Magic).

**A Just Cause**, a minor node directly after **Warrior**, grants **Follow the Verdict**. A partner
can set Judged with **Name the Guilty** or **The Writ**. For a sixteen-card trial deck, replace one
starter Strike. The card pays the usual cost to play a half.

**The two ✦ Cast cards, and why the dull pool is where they go.**  **[BUILT 2026-11-26]**

A prepared spell is cast off a ✦ Cast half now (core-rules §4, *Casting costs a half*), and on
the day that became the rule **no card in the game printed one**: 25 cast steps across the content,
and zero of them on any of 234 cards.

They are *here*, and not only in the two magical Ways, because of what this pool is for. It is the
backbone **any** Way's minor nodes may grant, and a character who casts is not always a Way of Mind
character: the **Half-mage** is one trick cast with a blade in the other hand, **Tattoo Magic**
needs neither hand nor voice, **Vax**'s holy symbol is the club already in your fist, and two rings
set the free hand aside. Every one of those was a caster with nothing in their deck to cast from.

*Say the Words* is the ✦ Cast answer to **Measure** — the floor, with no modifier, because what
makes it good is the formula a player chose to put behind it. *Blade and Word* is the answer to
**Off-Hand Blow**: the same card one verb over, at the same −1, and for the same reason. The
−1 keeps it from making a plain Cast obsolete, which is what this section already says about
the Strike version.

**Off-Hand Blow is the one that answers an open question.** Core-rules §3 asks where
Strike-on-a-secondary cards come from and [leveling.md](leveling.md) §4 promises the answer is here:
they come from the common pool, at **−1**, as the first ordinary card a fighter of any Way is
handed. The −1 is what keeps it from making plain *Strike* obsolete.

> **[HISTORY]** Brace was removed on 2026-12-11 (core-rules §2), and every card now prints one of
> the reactions in core-rules §3. The note is kept for what it says about documents and the engine.
>
> **[FOUND IN CODE 2026-11-01] Dig In should not print ⚡ Brace, and neither should the two
> Strength cards that do.** Brace is the **floor under a card that prints nothing**: core-rules §3
> gives it to a card *without* a printed reaction, and `reactionsFor` in the engine implements
> exactly that. So printing Brace is not merely redundant — it is the one spelling that could
> switch it off, because a card that prints Brace has a printed reaction. Dig In gets Brace by
> having none, and `Armoured Advance` and `Walk It Off` (§3.2) need the same correction.
>
> This is the sixth time a document has printed something the engine has no key for: `ignores N
> armour`, the ammunition *For* column, Heavy Armour's Sidestep ban, `range` doing duty as reach, and
> the element a Signature was already assuming. The column is the tell every time — prose in a slot that looks mechanical.

**Dig In is the deck's second and last Spent card.** §1.3 caps a 16-card deck at two and the Warrior
already carries *Second Wind*, so taking this one spends the ceiling. That is the decision, and no
branch should offer a third.

### 3.2 Way of Strength — seventeen cards

Weight, armour, Block, adjacency and the Wound threshold are the levers the **major** nodes own
([specializations.md](specializations.md)); these touch them without taking them.

| Card | ▲ Primary | ▼ Secondary | ⚡ Reaction | Cost |
|---|---|---|---|---|
| **Shoulder Check** | ⚔ Strike | **Off-Balance (1)**, adjacent | – | – |
| **Shield Bash** | ⚔ Strike without damage. On contact, **push 2** | 👣 Move 1 | Block | – |
| **Take the Blow** | 👣 Move 2 | ⇄ Ready | Bodyguard | – |
| **Steady Your Partner** | 👣 Move 2 | Shake Off 1 round of **Dazed** from an adjacent ally | – | – |
| **Get Them Clear** | 🛡 Defend | One adjacent ally may immediately **Move 1** under their normal movement rules | – | – |
| **Hammerblow** | ⚔ Strike — **+2** vs **Off-Balance** | 👣 Move 1 | – | – |
| **Put Them Down** | ⚔ Strike — **+4** vs **Prone** | 👣 Move 1 | – | – |
| **Shatter** | ⚔ Heavy Strike, **+4** vs **Frozen** and ends Frozen on a hit | Ready | – | Heavy weapon |
| **Sweep the Leg** | ⚔ Strike · **Prone (1)**, save Agility 3 or Shadow 4 — Agility 7 or Shadow 8 vs **Off-Balance** | 👣 Move 1 | – | – |
| **Overbear** | **Grappled (2)**, save Might 3 or Agility 4 — Might 5 or Agility 6 vs **Off-Balance** | 👣 Move 1 | – | – |
| **Lock Shields** | 🛡 Defend | 🛡 Defend, and each adjacent ally gains Block 1 | Block | – |
| **Set Spear** | 🛡 Defend | 👣 Move 1 | an enemy that arrives next to you takes your Strike | – |
| **Two-Hand It** | ⚔ Strike +2 — both hands | ⇄ Ready | – | – |
| **Shoulder the Load** | 👣 Move 2 — your load does not halve this Move | ⇄ Ready | – | – |
| **Armoured Advance** | 👣 Move 3; your armour counts **+1** until your next turn | 👣 Move 1 | Block | – |
| **Pull Them Down** | ⚔ Strike | ⚔ Strike −1 vs a **Prone** or **Grappled** target | – | – |
| **Beat the Blade** | ⚔ Strike · on a hit, **Disarmed (1)**, save Might 3 or Agility 4 | 👣 Move 1 | – | – |
| **Roar** | every adjacent enemy is **Compelled (1)**, save Presence 3 or Wits 4 | 👣 Move 1 | – | ⤵ **Burn 1** |
| **Walk It Off** | ✚ Heal 2 · ⛓ **Shake Off 2** on yourself | 👣 Move 1 | Use | 🔥 **Spent** |
| **Nothing Held Back** | ⤵ **Burn your hand but one** — that card must be played this turn · ⚔ Strike, **+1 per card burned** | – | – | 🔥 **Spent** |
| **Call It** | ⚔ Strike | **Forestall** one NPC type (core-rules §3) | – | – |

**Take the Blow** uses the normal Bodyguard trigger. If the attacker is **Judged**, reduce the
damage transferred to the guard by **1** after the guard's armour and Block. The card still spends
one Stamina and goes to the discard when it fires.

> **Overbear may be the strongest card in this document, and the saving throw is what carries it.**
> Grappled (2) costs its victim **18.3 points of win rate** against a mixed group — two and a half
> damage rungs
> ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §7) — because blocking 👣 Move is
> blocking the most valuable thing a figure does. At a Normal 5 it lands often enough to be worth a
> card and not often enough to be the only card, which is the band a save is for. Against
> **Off-Balance** it goes to Hard 7 and that is a two-card play earning a two-rung effect.

Three of those read **Off-Balance** and each reads it a different way — more damage, a harder save on
a condition the card was already attempting, and the same again on a longer condition. That is the
whole of §1.6's reader table, deliberately, so the band has three worked instances rather than an
assertion.

**Nothing Held Back is the first card to pay the top of §1.3's ladder, and the scaling is what makes
it a card instead of a trap.** *Burn your hand but one* burns **nothing** when your hand is
already down to this card and one other — so a flat bonus would be free exactly when a desperation
card should cost most, and dear exactly when you could afford it. **+1 per card burned** inverts
that: a full hand buys a bomb, a bare hand buys a plain Strike, and the card decays as the fight
does. The clause forcing the kept card to be played is what buys the rest of the cost — your hand is
**empty** when the round ends, so you cannot react at all, and nothing had to print that.

> **It is the active voice of a strategy core-rules §3 already named.** Turning your whole hand
> sideways is *"a character playing for their turns rather than their skin"*; this is the same hand
> spent the other way, on one blow instead of held against one. The **reaction economy** was the
> last unclaimed mechanic on Way of Strength's list
> ([design-direction.md](archive/design-direction.md)) and this is the card that spends it.
>
> **It is also not the Berserker's.** *Red Mist* is Spent and then refills the hand, so one role
> would own emptying it and filling it both — the kind of pair §5a's swap test exists to catch. This
> card belongs to a minor node, which is the other reason §1.3's top rung had to stop saying
> *Signature*.
>
> **The number is a guess and is marked as one.** A damage rung is 7.4 points of win rate, giving up
> a turn to breathe costs 22 in the hardest fight, and *Valtor's Own* pays whole-hand Burn for a
> **fight-long** extra secondary — so a one-shot paying that, plus Spent, plus a round with no
> defence, is probably worth more than the +4 a full hand buys here. Raising it needs the simulator,
> which is the rule for every number in this document.

**Call It carries Forestall, and it belongs on the Tactician's branch** — the node whose Signature
is *On My Call*, and the one Way of Strength node core-rules §8 already lets reach into a discard.
The card is deliberately worth nothing some rounds: a Forestall spent on a type that has already
acted is spent on nothing, and one spent blind may hand them something worse. It is at its best
where **Foresee has been spent first** and where the type is **many** — the swarm fight the party
has fewest answers to, and the one fight where every other enemy-facing trick in the game gets
weaker rather than stronger.

### 3.3 Way of Shade — fifteen cards

| Card | ▲ Primary | ▼ Secondary | ⚡ Reaction | Cost |
|---|---|---|---|---|
| **Call the Shot** | ⚔ Strike | **Marked (1)** on any enemy you can see | – | – |
| **Between the Plates** | ⚔ Strike — vs **Marked**, ignores armour | 👣 Move 1 | – | – |
| **Take the Shot** | ◎ ⚔ Strike +1 — ⊕ vs **Marked** | 👣 Move 2 | – | – |
| **Held for the Knife** | ⚔ Strike — ⊕ vs **Grappled** | 👣 Move 1 | – | – |
| **Covering Shot** | ◎ ⚔ Strike. On a hit against **Marked**, one ally adjacent to the enemy may immediately Move 1 | 👣 Move 1 | – | – |
| **Pass the Kit** | 👣 Move 2 | Give one belt consumable to an adjacent ally. It goes to an empty belt slot or their pack | – | – |
| **Pin the Shadow** | ◎ ⚔ Strike · **Slowed (1)**, save Agility 3 or Shadow 4 — Agility 5 or Shadow 6 vs **Marked** | 👣 Move 1 | – | – |
| **Cut and Run** | ⚔ Strike, then 👣 Move 2 | 👣 Move 1 | – | – |
| **Light Feet** | 👣 Move 3, ignoring difficult ground | 👣 Move 2 | Sidestep | – |
| **Slip the Knot** | 👣 Move 2 | ⛓ **Shake Off 1** on yourself | Sidestep | – |
| **Slip Past** | 👣 Move 2, may cross one **Grappled** enemy's square. End in a free square | Ready | – | – |
| **Roll With It** | 👣 Move 3 | 👣 Move 2 | Sidestep 2, and you may end next to a different enemy | – |
| **Second Knife** | ◎3 ⚔ Strike with a *Light* item | ⚔ Strike −1 | – | – |
| **Mock** | **Dazed (1)**, save Presence 3 or Wits 4 | 👣 Move 1 | – | – |
| **Sleight** | 🧪 Use a belt item, then ⚔ Strike | ⇄ Ready | Use | – |
| **Vanish** | **Invisible (1)** on yourself | 👣 Move 2 | – | ⤵ **Burn 1** |
| **Count the Odds** | ⚔ Strike | **Sift 2** — seeing only | Parry | – |
| **Scout Ahead** | 👣 Move 3 | **Sift 3** — seeing only | Sidestep | – |
| **Smoke and Go** | **Invisible (1)**, then 👣 Move 2 | 🧪 Use | – | 🔥 **Spent** |

**Roll With It's second clause is already the rule, which makes it the card's one open question.**
Base Sidestep steps to any free square out of the *arriving* enemy's reach — ending next to a
different one is legal — so *"and you may end next to a different enemy"* grants nothing. Either base
Sidestep should be stricter (out of reach of **every** enemy, which would make it fail in exactly the
crowded fights it is for, and which is not what §10's **+3.6** measured), or the clause comes off the
card and *Sidestep 2* is the whole of it. Left open rather than silently resolved.

**Call the Shot is the best setter in the game, and it should be**, because it is the only one that
works **at any range**. Strength shoves what it can reach and Faith names what it can see, but a
Shade marks across the battlefield — the Way's whole claim on Position, made into one secondary
half.

**Between the Plates is one of the four unbanded readers** (§1.6). *Ignores armour* is worth a great
deal against an ironclad and nothing at all against a goblin, so its value is set by the **target**
rather than by the card, and no band can price it. **[MEASURED 2026-12-13]** Simulated, it is exactly
that: 0 against goblins and +11 to +24 against guards in armour 3, where the banded +2 reader is +11
to +19 (§4).

**The two that look into your own deck grant depth and never choice, and that is the whole of why
they need no limit.** Core-rules §8 gives the plain top-card peek to **everybody**, free — so a half
printing *that* would print a line every character already has, which is the trap the first draft of
*Graven Sight* fell into. These grant **more** of it instead, and seeing cannot dig: the no-repeat
fence on Sift is there to stop a card fishing through a deck, and nothing that changes nothing
fishes. So they may be played every time they are drawn.

> **Neither of them bins anything, and that is not an oversight.** The binning half of Sift wants a
> **once-a-fight** limit, which `CARDRPG.limits` does not offer — it has `day` and `pactPerFight` and
> nothing between them. Without it a one-of-sixteen Sift returns on every Catch Breath and the deck
> stops having a bottom, which is exactly what §8's fence was written against. **Asceticism keeps the
> bin** (*One Less Thing*), where the once-a-fight is prose and declared as a gap; Shade gets the
> sight. If the limit is ever built, this is the first card that wants it.
>
> **And it is a shared capability rather than a stolen one.** [specializations.md](specializations.md)
> rules that peeking at your own deck is the **Deck shape** axis and that Tattoo Magic and Asceticism
> hold it — a ruling about what a *school* may be built on, made to keep Divination off it. A card
> half that only ever *looks* is the same shape as the discard reach §8 shares across seven nodes:
> what makes each one its own trick is the **depth** of the reach, not the fact of it. Tattoo Magic
> still owns it permanently and Asceticism still owns the choice.

### 3.4 Way of Mind — six cards and thirteen schools

#### The Scholar's six cards  **[BUILT 2026-11-26]**

**Mind had no card pool, and neither did Faith.** Both Ways delivered their content as *spells* —
the thirteen schools below and the twelve gods in §3.5 — so a magician's action deck was the starter
Warrior's sixteen and the common pool's six, every one of them a fighter's card. The trunk said so
out loud: a scholar's one guaranteed card was **Measure**, a Strike +1.

That was survivable while a cast cost nothing. It stopped being survivable the day a prepared spell
began costing a ✦ Cast half (core-rules §4), because a deck with no Cast in it is a caster who
cannot cast. So this pool is not a flourish on that ruling — it is the half of it that makes the
ruling playable.

| Card | ▲ Primary | ▼ Secondary | ⚡ Reaction | Cost |
|---|---|---|---|---|
| **The Prepared Word** | ✦ Cast +1 | ⇄ Ready | – | – |
| **Step and Speak** | 👣 Move 2, then ✦ Cast −1 | 👣 Move 1 | Sidestep | – |
| **The Long Formula** | ✦ Cast +2 | 👣 Move 1 | – | ⤵ **Burn 1** |
| **Across the Room** | ✦ Cast, out to **6** | 👣 Move 1 | – | – |
| **Past the Shield** | ✦ Cast −1, **answers no Block** | 👣 Move 1 | – | – |
| **The Last Word** | ✦ Cast +3 | 👣 Move 2 | – | 🔥 **Spent** |

**The axis is Preparation, so these are about reach, delivery and price** — never about what the
magic does. The school decides that, and the school is a spell. Which is also the constraint the
engine imposes: a ✦ Cast half can make a spell **better and never different**, so nothing here
prints an area that would turn a bolt into a blast, or a condition that would stand in for the
spell's own effect.

- **The Long Formula is the first Burn card in the game's card content**, which
  [starter-cards.md](starter-cards.md) called for by name: *no starter card carries Burn yet — it
  is the cost for cards that lean on a whole hand, and the first ones belong in a caster deck.* A
  caster's hand is where a caster's exhaustion lives.
- **Burn rather than Spent**, for the reason §1.3 gives: the Spent ladder is counted at *at most
  2 in a 16-card deck*, and a pool that spent that ceiling on a modifier has spent it badly.
- **The Last Word takes the one Spent slot** and is the rung above. Not Spent **and** Burn, which
  §1.3 reserves at *once in a deck* — and a top-rung card is held back from every menu, so a pool
  card printing both could never be offered from the Scholar list it belongs to.
- **Step and Speak answers the oldest complaint about casters on a grid**: you have to stand still
  to be any good, and standing still is what kills you. It is *Lunge* for a formula.

#### The thirteen schools  **[BUILT 2026-11-01]**

**Strength is the slot cost** (§1.4), so the bracketed number is what a formula takes out of the
budget. The Signature from §2.3 is listed first in each school and marked ✦.

#### The principle: a school is its price

> **What makes a formula belong to its school is not what it does. It is what it costs.**

A Blood spell and an Elemental spell can deal the same damage at the same range; what makes one
unmistakably Blood is that it was paid for in **Health**. Every school in the world document states a
price ([specializations.md](specializations.md) §2), and the price is the most distinguishing thing
each one has — far more than its element, which is why two schools can both throw fire.

**Half the prices had never been charged.** Writing these lists began with that audit:

| Price | Charged in a written formula? |
|---|---|
| **Health** — Blood | ✔ *Blood Price*, *Boil*, and now *The Second Heartbeat* |
| **A bound Taint (mind)** per formula — Necromancy | ✔ *Grave Chill* |
| **A Wild card** per cast, until you sleep — Shadow | ✔ *Step Through*, *Longer Shadow* |
| **A secret the GM holds** per formula — Tattoo | ✔ *Graven Strength*, *Graven Eye* |
| **Spent** — Ward | ✔ *Unmake* |
| **Money and materials** — Elemental | ✗ → now *The Reagent Cost* rule below |
| **Focus held back, equal to the strength** — Poison | ✗ → now charged on every Poison formula |
| **An elven debt** — Glamour | ✗ → now charged, and two spells were charging **Tattoo's** price by mistake |
| **Parts of your body** — Asceticism | ✗ → now *The Price Paid* |
| **A pact with a minor god** per formula — Spiritualism | ✗ → now the pact *is* the spell |
| **Negotiation with elf-kin** — Household | ✗ → an obligation per formula |
| **Someone else's turn, and a prophecy** — Divination | ✗ → now *The Long Look* |

**Six formulas a school at least, with every strength from 1 to 5 present in each** — a hundred
in all. Two tests, and twelve of the thirteen schools pass both:

- **A first Way of Mind node grants 2 slots** (§1.4), so a two-slot caster must be able to prepare
  something from *this* school on their first day. That is what the **1** and the **2** are for.
- **A branch has to be worth walking to the end**, which is what the **5** is for: the school's
  thesis, and the argument for choosing it at all.

> **The thirteenth is Household Magic, and the ladder does not apply to it.**
> **[RULED 2026-11-27]**
>
> A strength is a **slot cost**, and both tests above are about a budget: can a two-slot caster
> spend something here on day one, and is there one thing here worth a whole budget. Household
> Magic teaches nothing but **rituals**, and a ritual costs no slot at any point &mdash; so its
> seven print **ritual** in the Str column where every other row prints a digit, and the column
> they would have filled is a column about a price they do not pay.
>
> What a ritual costs is **nights**, and the first word of each of those Effect cells is the
> number of them. That is the ladder this school has: one night for the six small workings, three
> for *The Door Home*, which is the thesis and is not a night's work by any reading.
>
> Nine other schools and gods now carry one ritual each, which is why this is a rule about a
> **column** rather than about a school: a school's ladder is built from the formulas that spend
> slots, and the rituals beside them are priced in the other currency.

Elemental, Poison, Glamour and Ward run longer because earlier passes needed them; the thin ones were
filled rather than making the fat ones fatter.

> **The 3s were the last rung written, and only because a check asked for them.** Seven schools had a
> 1, a 2, a 4 and a 5 and no **3** at all — the band §1.4 describes as *a condition that lasts, a heal
> that saves someone, or an area that decides a corner of the map*. Nobody would have noticed by
> reading: a gap in the middle of a ladder is invisible in a way a gap at the end is not.

#### What a 4 and a 5 are

Every school now has both, and they are not simply bigger. The distinction falls out of the **slot
budget** rather than being invented:

> **A strength-4 is the biggest thing you can cast and still have a second spell. A strength-5 is the
> spell you brought instead of a kit.**

A mature caster with six slots prepares a 4 and a 2, or a 5 and nothing worth the name. So:

| | §1.4 says | And therefore |
|---|---|---|
| **4** | *changes the fight for a round* | one round, one big effect, and you still have an answer to something else |
| **5** | *once in a fight, and the reason the branch exists* | **the school's thesis** — the argument for walking this branch at all |

**"Once in a fight" needed no new rule.** A spell is a slate, and slates already carry the
drain-and-recharge machinery (core-rules §4): a strength-4 or -5 formula is **active**, is Drained
when cast, and recharges on `combat`. That was built for item abilities and fits this exactly — the
system has had the mechanism since before there were spells to put it on.

**And the slot cost is the real limiter**, not the recharge. A 5 fills a whole budget, so a caster
who prepares one has prepared one thing. That is the point of a thesis.

---

> **[BUILT 2026-11-01] All twelve schools and all twelve gods are in the game**, and the
> validator no longer keeps a copy of these tables: it **reads this section** and fails if a row
> here is not built, is built at another strength, or is built under another source. The art brief
> is generated from the content and this is checked against it, and both exist so that one of the
> two files cannot quietly stop describing the other.
>
> Three things the writing found, none of which is visible from reading:
>
> **1. *Flesh of the Earth* belonged to no sphere**, while the spheres were the engine's four (fire,
> frost, storm, water). **[RULED 2026-12-13]** They are the world's five now, Earth among them, and
> the acid out of the ground is Earth's.
>
> **2. Two kinds of emptiness, and Asceticism needs both.** *Nothing Left to Take* reads an empty
> **card hand**; *Empty Hand* reads empty **hands**, meaning no item held. The engine has known
> about a free hand since casting needed one and has never been asked whether both hands hold
> nothing. One word covering both would have been a merge that finished neither.
>
> **3. Two prices were already mechanisms under other names.** Sessyfyn's *The Turning Tide* pays
> with "a temporary Miss in your own fate deck", which **is** Cursed as conditions.md defines it;
> and Shadow Magic's price was already a field, `wilds`, built as a number rather than a flag so a
> bigger reach could cost more of the same thing — which is what *Become the Shadow* turned out to
> need, at five.
>
> **[CORRECTED 2026-12-06] One and a half, not two.** *Cursed* was the right **name** for the
> Tide's price and there was no field to put it in: `cost` holds Health, taint, Burn and skill
> cards, and a condition charged on the **caster** is a fifth currency nothing charges. So the
> Cursed was written into `effect.condition`, which is the field that says *what this puts on its
> target* — and the spell targets an ally. For a month the engine answered a dying ally by cursing
> them. The price is out of the effect and named as a gap; recognising a price as a mechanism is
> only half the work, and the other half is checking that the mechanism charges the right person.
>
> **And then a way to be handed it.** Fifty-two of the hundred and forty-seven were named by a node
> and **ninety-five were on none**, which §3 half-predicts: this is written as pools, and *a node's
> `grants[]` names one*, while a school branch of three nodes names three of its school's six.
>
> **[BUILT 2026-11-01]** A node may now grant a **choice** from a school's or a god's list
> ([leveling.md](leveling.md) §4a), and there are twenty-four of them, one behind every school and
> every god. Nothing already on a branch changed. Every one of the 147 is reachable, and the
> argument for where those nodes sit is the one this section makes: a two-slot caster must be able
> to cast something from this school **on their first day**, which is a claim about the LIST holding
> both a 1 and a 2 — and that only means anything if the caster picks off it.

#### Blood Magic — Tempo, paid in Health

| Formula | Str | Effect |
|---|---|---|
| ✦ **Blood Price** | 2 | ⚔ 4 at ◎3, ignoring armour. Costs **2 of your own Health**. |
| **Open the Vein** | 1 | ◎2 · ⚔ 3, ignoring **Block**. Costs **1 Health**. |
| **Boil** | 3 | **Burning 3 (2)**, save Might 5 or Agility 6. Costs **2 Health**. |
| **The Second Heartbeat** | 3 | 🔥 **Spent**: play a **second primary** this turn. Costs **4 Health**. |
| **The Red Hour** | 4 | Until your next turn, every ally within 2 may play a **second secondary** each turn. Costs **1 Health per ally**. |
| **The Last Drop** | 5 | Take your **whole turn again**, now — a fresh primary and secondary. Costs **2 Health**. |

**The Second Heartbeat is what Tempo means**, and it is the only card in the game that grants an extra
primary. It is priced like it: three slots, Spent, and a third of a starting character's Health. Blood
Magic buys time with blood, and nothing else can buy time at all.

#### Necromancy — Preparation, paid in a bound Taint per formula

| Formula | Str | Effect |
|---|---|---|
| ✦ **Call the Unquiet** | 3 | A corpse within 2 rises and fights for you until the fight ends. |
| **Grave Chill** | 2 | ✵ Aimed 2 · **Dazed (1)**, save Might 3 or Agility 4. |
| **The Long Preparation** | 1 | Before a fight, name one enemy type. Your ✦ Casts against it are **+2** for the whole fight. |
| **Ask the Dead** | 1 | Out of combat: a corpse answers **three questions** truthfully, as far as it knew. |
| **The Risen Rank** | 4 | **Every** corpse within 3 rises and fights for you for one round, then falls. |
| **The Grave's Bargain** | 5 | A **dead ally** stands up at 1 Health until the fight ends, then is dead again. You gain **one bound Taint for every round they stood**. |
| **The Quiet Ground** | ritual | **One night.** One burial ground: nothing in it rises, walks or answers anybody. It holds until the ground is opened. |

**Every formula here costs a bound Taint (mind) card, permanently** — a hole in the deck you play from
that no cure lifts (core-rules §8). So a necromancer's list is short because they *cannot afford* a
long one: four formulas is four Taint, and **three is Signs of Corruption**. The school prices itself.

> **[BUILT 2026-12-13]** The five formulas that carried the gap *a spell that taints its caster*
> (*Grave Chill*, *The Long Preparation*, *Ask the Dead*, *The Risen Rank*, *The Grave's Bargain*)
> carry `bindsTaint: 1`, and learning one deals a bound Taint (mind), named for the formula, into
> the skill pile (`bindTaintFor`). It is charged once: Character Repair re-granting a lost slate
> finds the card already there. The Signature (*Call the Unquiet*) and the ritual (*The Quiet
> Ground*) never carried the price and still do not. A formula a GM drags onto a sheet by hand is
> not charged; the price is paid where a formula is learned, at a level-up.

#### Elemental Magic — Position, paid in money and materials

| Formula | Str | Effect |
|---|---|---|
| ✦ **Wall of the Sphere** | 2 | A 3-square line of your element: cover, and difficult ground, until your next turn. Whoever enters it or starts a turn in it takes the element's condition (Fire Burning 1, Water Wet, Air Stunned, Earth Slowed, Ether Dazed). |
| **Rain** | 2 | ✸ Blast 3, ◎4. Everything in it is **Wet (1)**. No damage, no save. |
| **Steam Veil** | 1 | ◎3 · **Wet (1)** on one figure. If it cancels Burning, the figure's square gives cover until your next turn. |
| **Lightning** | 2 | ✦ ◎4 · **Stunned (1)**, save Lore 5 or Presence 6 — Lore 7 or Presence 8 and **+4** vs **Wet** |
| **Frost** | 1 | ◎3 · **Frozen 1 (1)** or **Frozen 2 (1)** against Frozen. Resist 🌀 Agility **5**, or **9** against Wet. Partial leaves **Wet (1)**. |
| **Gust** | 1 | ✦ ◎3 · On a hit, push **1** square, or **2** against Frozen. The Cast deals no damage. |
| **Scorch** | 1 | ✦ ◎4 · **Burning 1 (1)**, or **Burning 2 (1)** against Burning. **Wet** and **Frozen** cancel it. |
| **Smoke in the Lungs** | 1 | ◎3 · **Dazed (1)**, save Might 3 or Agility 4, or Might 5 or Agility 6 against Burning. |
| **Flesh of the Earth** | 2 | ✦ ◎3 · **Burning 1 (2)** and ⚗ **Corrode 1**. Acid: it eats the armour as well as the man. |
| **Slippery** | 1 | ⛓ End **Grappled** on an ally at ◎2. Until your next turn they cannot be Grappled again. |
| **The Sphere Entire** | 4 | A 5-square area of your element: difficult ground, cover, and **2 damage** to anything in it at the start of your turn, and the element's condition to whoever enters it or starts a turn in it. |
| **The Standing Flood** | 3 | A 3-square area becomes deep water: everything in it is **Wet (2)**, and its Move is halved while it stays. |
| **Unmake the Ground** | 5 | Name a line across the battlefield. It is **impassable** for the rest of the fight — to everyone, you included. |

**Frozen sets up cold and storm follow-ups.** Frost and Frost-dipped Bolt apply Frozen 1 to a fresh
target and Frozen 2 to an already Frozen target. The doubling uses each card's printed intensity.
Gust reads the same condition to double its push distance. With Frozen 1, Move 3 becomes Move 2.
With Frozen 2, Move 3 becomes Move 1. Shatter trades that control for +4 damage and ends Frozen
on a hit.

> **The reagent cost.** Elemental Magic is the one school that pays in **coin**, which no other
> mechanic in the game touches — and [leveling.md](leveling.md) §4 is explicit that *gold is not a
> reward*, so it cannot be a levelling price either. It is a **per-preparation** cost instead: an
> elementalist spends materials when they prepare, which is a downtime expense the GM prices, and a
> broke elementalist prepares nothing. That is the one price in the twelve that bites between fights
> rather than during them, and it is why this school is the one a rich patron is worth having.

#### Poison — Control, paid in Focus held back

| Formula | Str | Effect |
|---|---|---|
| ✦ **Wither** | 2 | **Poisoned 1 (2)** on one target, save Might 3 or Agility 4 — Dazed, and 1 a turn past armour. |
| **Slick** | 1 | ◎3 · **Off-Balance (1)**. No save. |
| **The Quick Dose** | 3 | **Poisoned 2 (2)** on one adjacent target, save Might 5 or Agility 6. |
| **The Long Dose** | 1 | **Poisoned 0 (3)** on one target at ◎2, save Might 3 or Agility 4. No damage — three rounds of a man who cannot use his off hand. |
| **The Grey Sickness** | 2 | ☣ **Tainting 1, slow** on one adjacent target, save Might 5 or Agility 6. Not a poison: a **disease**, still there next week. |
| **The Shared Cup** | 4 | ✵ Aimed 3 · **Poisoned 1 (3)** on everything in it, save Might 5 or Agility 6. |
| **The Kingmaker's Draught** | 5 | One target is **Poisoned 3 (3)**, no save. **If it dies while poisoned by this casting, you get its 5 Focus back.** |

> **Every one of these costs Focus equal to its strength, paid when you prepare it.**
> **[RULED 2026-12-25]** The Focus stays held while the prepared copy waits: a rest restores Focus
> only up to your maximum less what unused Poison copies hold, and casting or removing the copy
> lets it come back at your next rest ([approach-cards-v0.1.md](archive/approach-cards-v0.1.md), *Preparing
> Poison spells*). That is the school's price and it is the sharpest in the twelve: a poisoner buys
> control of a fight by giving up competence *outside* it. Prepare *The Quick Dose* and three Focus
> are gone — the lockpicking, the lying, the reading of a room. **Poison is the school that makes
> you worse at everything else**, which is exactly right for it.

#### Glamour — Control, paid in an elven debt

| Formula | Str | Effect |
|---|---|---|
| ✦ **Not Here** | 2 | You are **Invisible** until you attack or are attacked. |
| **Wrong Face** | 2 | **Dazed (2)**, save Wits 5 or Lore 6. |
| **The Evil Eye** | 2 | **Cursed** on one target you can see — a temporary Miss in its fate deck, until drawn. |
| **Ink Spray** | 1 | ✸ Blast 2: end **Invisible** on everything in the area, and nothing in it may become Invisible until your next turn. |
| **A Clear Head** | 1 | ⛓ End **Dazed** on an ally at ◎3, and they may play a secondary this turn even if they already have. |
| **The Crowded Room** | 4 | Until your next turn, every enemy attacks a **random** figure within its reach — friend or foe, chosen by a fate draw. |
| **The Face of a Friend** | 3 | One enemy treats you as an ally — it will not attack you, and will take a hit for you — until you attack it. |
| **The Long Masquerade** | 5 | Out of combat: you and your whole party appear to be **other people** for a day. Only magic sees through it. |
| **A Face Kept** | ritual | **Two nights.** Something of theirs, and one borrowed face, held until you take it off &mdash; no slot, nothing to keep up. The elf-kin count it dear. |

> **[FIXED] Two of these were charging the wrong school's price.** *Wrong Face* and *The Evil Eye*
> both read *"the GM writes down a secret"*, which is **Tattoo Magic's** price. Glamour pays an
> **elven debt, as an obligation** — one debt per formula learned, written by the GM and not
> removable (leveling.md §4). The elves do not want secrets; they want to be owed.

#### Tattoo Magic — Deck shape, paid in a secret per tattoo

**None of these is a formula.** A tattoo is never prepared, and *a thing usable without being
equipped or prepared is a feature* ([card-slate-schema](../foundry/card-slate-schema.md) §2.4) — so
all seven arrive as **features**, and this is the one school in the game that teaches no spells. The
**Str** column is still the school's ladder and still what the GM prices the secret at; what it is
no longer is a slot cost, which is the gap below.

| Teaching | Str | Effect |
|---|---|---|
| ✦ **Graven Strength** | 1 | Permanent: **+2 Strike with Heavy items**, never a firearm. Body group, so it does not add to Strong. |
| **Graven Eye** | 1 | Permanent: you are never surprised. |
| **Graven Sight** | 1 | Permanent: you may always see the top **two** cards of your draw pile. Seeing only — you may not reorder them (core-rules §8). |
| **Graven Shield** | 2 | Permanent: **+1 armour**, as ink: ink and worn body armour do not add, the higher counts. |
| **Graven Road** | 1 | Permanent: your Move is **never halved** — Slowed, Burdened and Overloaded do not slow you. |
| **Graven Armour** | 4 | Permanent: **+3 armour**, as ink — and you count as **Burdened** always, whatever you carry. Ink and worn body armour do not add: the higher counts. |
| **Graven Heart** | 3 | Permanent: **+6 max Health**. The GM writes down a secret worth that much. |
| **The Whole Skin** | 5 | Permanent, and it is the last thing you ever learn: **+2 Strike, +2 armour** (ink, which does not add to worn body armour), **+4 Health**, and Burning never lands on you. You may never prepare another spell. |

> **[GAP] A tattoo spends its slots permanently, and is never prepared.** The second half is built
> and the first half is not: the engine charges **nothing** for a tattoo. All seven cards name the
> gap. The obvious shape for it is a negative `grants.spellSlots` — a feature giving capacity back —
> and it was tried: it drops this Way's ceiling from six slots to five, leaves one school's list
> unaffordable to the caster §3.4's own thesis was written for, and takes the most slots any
> character can reach from 15 to 14. That is the **Way ladder's** arithmetic rather than this
> school's, so it is a decision waiting to be made and not a line waiting to be typed.
>
> **The rest of the school's shape is built.** This is what its axis means: **Deck shape** is capacity
> and it is what its axis means: **Deck shape** is capacity, and a tattoo takes capacity away for
> good. Carve *Graven Shield* and two slots are gone from your budget forever — but it is always on,
> every fight, with no preparation and no casting. The others are spells you *choose* each morning;
> a tattoo is a spell you *became*.
>
> **And it is the right home for an always-on counter.** Simulation found that a dispel on a drawn
> card is nearly worthless because it is in hand 31% of turns
> ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md)) — so *Graven Road*, which answers
> Slowed by simply never being slowed, is worth more than any card that sheds it.

#### Asceticism — Deck shape, paid in parts of your body

The **last two rungs are not formulas.** *The Hand Given* and *Nothing At All* are permanent and so
arrive as **features** (§2.4 of [card-slate-schema](../foundry/card-slate-schema.md)): there is
nothing to prepare once you have given the hand. The other six are formulas.

| Teaching | Str | Effect |
|---|---|---|
| ✦ **Nothing Left to Take** | 1 | While your **hand is empty**, you cannot be reduced below 1 Health. |
| **One Less Thing** | 1 | **Sift 1** (core-rules §8) — once a fight. Your draw pile is one card shorter. |
| **Empty Hand** | 1 | While your hand is empty you may ⚔ Strike with no item, at your own ✊ Might. |
| **Nothing to Carry** | 1 | While both your hands are empty: **+2** to all ✦ Casts, and you cannot be **Disarmed**. |
| **The Last Card** | 2 | While your hand is exactly **one** card, you may play that card for **both halves**. |
| **The Empty Deck** | 4 | While your hand **and** your draw pile are both empty, you cannot be harmed at all. |
| **The Hand Given** | 3 | Permanent, and it costs **a hand**: your bare Strike counts as a **Heavy** weapon at **Strike 4**, for ever. |
| **Nothing At All** | 5 | Permanent. **Costs a hand** (the same hand, if *The Hand Given* already took one). Forget action cards until **four** are left, below the deck floor; a card you gain later is followed by forgetting one. A hand of five deals all four every turn, so every turn begins with the same four. You play one primary and one secondary, as anyone does. **[RULED 2026-12-29]** Rewritten from *what you play comes back to your hand as your turn ends*, which the turn's own deal already does with a deck of four. |

> **The Price Paid.** Asceticism costs *parts of your body*, which the world document means
> literally — and it is the only price that is **not renewable**. One formula is a finger, and the GM
> writes which; a hand has five. The mechanical bite is the same one everything else in this school
> turns on: fewer hands is fewer items, which is fewer cards worth playing, which is the empty hand
> these formulas reward. **The school is paid for in the condition it exploits**, and nothing else in
> the twelve closes that loop.

#### Shadow Magic — Position, paid in a Wild card per cast

| Formula | Str | Effect |
|---|---|---|
| ✦ **Step Through** | 2 | Teleport to any shadowed square you can see. |
| **Longer Shadow** | 1 | Until your next turn every square adjacent to you is shadowed. |
| **The Long Step** | 1 | 👣 Move 4, through anything, if you begin and end in shadow. |
| **Cast No Shadow** | 2 | Until your next turn, nothing further than **1 square** away can target you at all. |
| **The Shadow Road** | 4 | You and every ally within 1 teleport to any shadowed square on the map. |
| **The Borrowed Dark** | 3 | Until your next turn, **every square on the map is shadowed** — for your allies as much as for you. |
| **Become the Shadow** | 5 | For three rounds you are in every shadow at once: Strike from any shadowed square, and nothing can target you. **Five** Wild cards join your fate deck, for good. |

> **Each cast puts a Wild card in your fate deck** — one you did not choose, in the deck you draw
> luck from, until you have slept (core-rules §6). Four casts is four Wild cards in twenty-four, so a
> shadow mage's luck gets stranger the more they reach in a day, and a long rest takes them back.
> *Become the Shadow* is the exception: its five are for good. **[RULED 2026-12-13]** Per cast and
> nightly, which is what core-rules §6 and the formulas' own text said; the Shadow Magic node used to
> say *permanent, per formula*, and was rewritten to match. *Cast No Shadow* is the Position answer rather
> than another Invisible: it does not hide you, it puts the world out of reach.

#### Spiritualism — Preparation, paid in a pact per formula

| Formula | Str | Effect |
|---|---|---|
| ✦ **The Bargain** | 3 | A minor god acts once this fight, **from wherever it is**. **The GM decides how**, and that is the point. |
| **The Small Pact** | 1 | Name one god you are pacted with. It grants **the favour written on the pact** — the same favour every time. |
| **Hold to the Bargain** | 2 | ⚡ Reaction: your own or an ally's failed check, anywhere, becomes a **Partial**. |
| **The Nine Names** | 1 | Out of combat: a minor god names **who in this place it is angry with**, and will not say why. |
| **The Gathered Pact** | 4 | **Every** god you are pacted with grants its written favour, this turn. |
| **The Great Bargain** | 5 | **It does not come. It fills you.** **Imbued (3)** on yourself: **name the god**, which lends its own bonus for three rounds and takes its own price when it leaves (the table below). |
| **The Standing Offer** | ritual | **One night.** One of the Nine attends the party while they stay in the place. The GM says what it notices, and what it wants for noticing. |

> **The pact *is* the spell, and that is how this school avoids being one card twelve times.** *The
> Bargain* leaves everything to the GM, which is wonderful once and arbitrary twice — so every other
> formula here leans on a **pact written down once**: the god, the favour, and what it wants back. The
> favour is fixed from then on, so *The Small Pact* is a different spell for every character who takes
> it and the same spell every time *they* cast it.
>
> **[CHANGED 2026-11-21] A god does not walk into a fight, and neither bargain puts one on the
> board.** Both were conjurations, and that was wrong on the world's own terms: *all summoning of
> demons and the like is done through rituals*
> ([Firma.md](../worldinfo/Firma.md)) &mdash; days, a recipe and the ritual twist deck &mdash; and
> calling one of the hundred is that kind of work rather than a card. It was also wrong on numbers:
> the gods are Health 55 to 90 against a Dragon's 50, so *The Great Bargain* was not a strength-5
> spell, it was the end of the encounter.
>
> **So the god imbues its spiritualist instead**, which is what *paid in a pact* should buy: not a
> bodyguard, but power you are briefly allowed to hold. **Imbued** is a new condition
> ([conditions.md](conditions.md)) and it is built the way Graven is &mdash; the bonus rides on the
> instance, so what a particular god lends is the pact's business &mdash; except that it has a
> duration, because leaving is part of the arrangement. *The Bargain* keeps the GM's free hand and
> loses the verb that was offering to build a body nobody asked for.
>
> **The same rule the demonologists follow** (§3.4, Demonology): the calling is ritual work, and the
> school is what you do with what the calling bought.

> **[RULED 2026-12-13] The minor gods set their own terms.** The world document names eight, and
> *The Great Bargain* now names one of them: each lends its own bonus for the three rounds of
> Imbued and takes its own price when the loan ends, and **the engine collects it** (`pacts.mjs`),
> on the clock or when the fight ends. A price that is a condition needs a fight to last through,
> so one owed after the fight is over is not taken; Taint, a Wound and Health always are.
>
> | God | Lends for three rounds | Takes when it leaves |
> |---|---|---|
> | **The Winter Lady** | ✦ Cast +3 | your voice: **Silenced** for 2 rounds |
> | **The Queen of the Dark** | Strike +3 | a little of the dark: **1 mind Taint** |
> | **The Troll King** | Strike +4 | flesh: **1 Wound** |
> | **Baal Fagor** | ✦ Cast +4 | his due: **1 body Taint** |
> | **The Land Jelly** | ✦ Cast +3 | your wits for a while: **Dazed** for 2 rounds |
> | **The Cat God** | Strike +3 | its own time: **Slowed** for 2 rounds |
> | **Fahlas** | ✦ Cast +3 | some of your life: **4 Health**, ignoring armour |
> | **Mother Longhand** | Strike +3 | her hands do not let go at once: **Grappled** for 1 round |
>
> **The two +4s pay with a card that stays in your deck, and the +3s with a few bad rounds.**
> Fahlas takes 4 Health and not 5 because five at once is a Wound (core-rules §8), and a Wound is
> the Troll King's price. *The Small Pact* and *The Gathered Pact* still grant *the favour written
> on your pact*, which stays the GM's to write: those are standing arrangements, and this table is
> what a god will lend in a hurry.
>
> **[BUILT 2026-12-30] Written on the sheet.** A character's pacts are listed under **Pacts** (*God:
> favour*, one each), and casting *The Small Pact* asks which god and says its favour at the table;
> *The Gathered Pact* says every one. What the favour does is still the GM's ruling.
>
> **And there is no Faith node for them**, ruled the same day: they *grant no miracles*, so a cult
> of the Winter Lady is reached through Spiritualism or not at all.

#### Household Magic — out of combat, paid in negotiation with elf-kin

| Formula | Str | Effect |
|---|---|---|
| ✦ **Hearth and Home** | ritual | **One night.** A camp nobody unfriendly can find, through the night after the working. |
| **The Clean Pot** | ritual | **One night.** Food never spoils and water is always safe. A day's rations for the party, every day. |
| **The Mended Seam** | ritual | **One night.** Repair one item overnight — including **corroded armour** (core-rules §8). |
| **The Unlatched Door** | ritual | **One night.** Any door or lock that was ever opened by someone who lived there opens for you. |
| **The House That Was** | ritual | **One night.** A ruin becomes a house: warm and defensible. It stands until the party leaves it, and they can take their long rests there. |
| **The Long Table** | ritual | **One night.** One meal, served through the night: the invited guests shed **every Wound** and all their rest tokens return. The hosts who serve it do not. Recover after one long rest, and the elf-kin keep the tally. |
| **The Door Home** | ritual | **Three nights.** A door you have opened before becomes a door to **any other** door you have opened before. Recover after three long rests, and the elves count it. |

> **The one school with no combat value at all**, and it is worth having anyway: it answers starvation,
> pursuit, and damage to what you carry. **The Mended Seam is the repair side of
> acid** — core-rules §8 repairs corrosion with a check at Lore 4 or Wits 4, or with a smith and
> coin, and this is the third way, with no check to fail once the working succeeds. **[CHANGED 2026-12-25]** A party that travels with a household mage is a party that does
> not lose its armour to the first acid monster.

#### Ward Magic — Reactions, paid in Spent

| Formula | Str | Effect |
|---|---|---|
| ✦ **Unmake** | 2 | ⚡ Reaction — 🔥 **Spent**: a ✦ Cast **you have survived before** does not resolve. |
| **Turn Aside** | 2 | ⚡ Reaction: one ally's Block counts **double** against this attack. |
| **The Shut Mouth** | 2 | **Silenced (1)** on one enemy at ◎3, save Lore 5 or Presence 6. |
| **Shake It Off** | 2 | ⚡ Reaction: ⛓ **Shake Off 3** on one ally at ◎3 — which ends anything the game can print. |
| **The Unbound Tongue** | 1 | ⛓ End **Silenced** on an ally at ◎3. |
| **The Standing Ward** | 4 | 🔥 **Spent**: until your next turn **no ✦ Cast resolves at all**, anywhere on the field — including yours. |
| **The Mirror** | 3 | ⚡ Reaction — 🔥 **Spent**: a ✦ Cast aimed at you resolves against **its own caster** instead. |
| **The Broken Word** | 5 | 🔥 **Spent**: one spell or miracle is **unlearned by its caster** for the rest of the day. They still have the slot; they no longer have the words. |
| **The Threshold** | ritual | **One night.** One door, gate or camp edge, through the night after the working: nothing hostile crosses it unfelt, and the warder wakes. It stops nobody. |

> **Ward decides whether magic happens**, in both directions: it silences and it unsilences, it
> prevents a Cast and it removes what landed. And it is the school simulation vindicated — a dispel on
> a **reaction spell** is prepared rather than drawn and costs no half, which is the only surface a
> dispel is worth putting on ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md)).

#### Divination — Support, paid in someone else's turn and a prophecy

| Formula | Str | Effect |
|---|---|---|
| ✦ **The Reading** | 2 | **Read 3** (core-rules §6) on any one fate deck **except your own**. |
| **Where It Will Land** | 1 | **Read 1** on any one fate deck **except your own**. |
| **The Mark of Things to Come** | 2 | **Marked (1)** on an enemy at any range, and **Read 1** on its fate deck. |
| **The Long Look** | 3 | Out of combat: ask the GM **one question** about the next scene. The answer is true — **and the GM writes a prophecy** you do not get to read. |
| **The Open Book** | 4 | Until your next turn every ally draws fate with **advantage**, and you may **Read 2** on each of their decks. |

> **[FIXED 2026-11-07] *Where It Will Land* was doing the one thing this node gives up.** It read
> *"Read 1 on your own fate deck"*, and the Divinator's price is stated three times over — *"no
> divination of yours may look at or reorder your own fate deck, **ever**"*
> ([specializations.md](specializations.md), [leveling.md](leveling.md) §7) and *"a Divinator may
> never read their own"* (core-rules §6). The cheapest formula in the school was the counterexample
> to the school's own thesis, which is the kind of contradiction a list grows when the price lives in
> one document and the content in another. It now reads **any deck except your own**, which is also
> what the node's axis wants: a Divinator *pays in someone else's turn*, so a look that only an ally
> can cash is the school working as written.
>
> **What is not broken: *Gambler's Coin*** ([equipment.md](equipment.md)) does *Read 3* on your own
> fate deck, and that stands. The ban is on **a divination of yours**, not on a thing you carry — and
> the Gambler is a different node with a different price.
| **The Whole Thread** | 5 | Before the fight: when it starts, you are shown the enemy's **intent cards for the whole fight, in the order they will come**, and they come in that order. In Foundry the order is whispered to you and the GM, and again whenever a deck is reshuffled. The GM writes **three** prophecies. |
| **The Night Chart** | ritual | **Two nights.** Name one question about the days ahead. The GM answers it truthfully, as far as it is settled. |

> **The prophecy is the price, and it is the only one that is paid later.** *The Long Look* buys a
> true answer now and hands the GM something to spend on you whenever they like. Every other school's
> price is a thing you give up at the moment of learning or casting; a diviner's is a thing that
> happens to them.

#### Demonology — Control, paid in a compounding debt  **[BUILT 2026-11-21]**

**Not one of these summons anything, and that is the school rather than a restriction on it.**
[Firma.md](../worldinfo/Firma.md) is flat about the mechanism — *all summoning of demons and the like
is done through rituals* — so the calling takes days, draws from the ritual twist deck, and is open
to anyone literate. What the ritual buys is **a debt**. These seven are the ways of spending one.

| Formula | Str | Effect |
|---|---|---|
| **The Lesser Name** | 1 | **Compelled (1)** on one enemy at range 3. The debt grows. |
| **Terms** | 1 | Out of combat: **one question** to whatever you are indebted to, about what it wants. The answer is honest, because honesty costs it nothing. |
| **The Borrowed Hand** | 2 | ⚔ 4 at ◎4, **ignoring Block**. Costs **1 Taint**. |
| **The Binding Circle** | 2 | **Halted (2)** on one enemy at range 3. |
| ✦ **The True Name** | 3 | **Compelled (3)** on one creature at range 4, **ignoring cover**. The debt **doubles**. |
| **The Open Door** | 4 | A 2-square area within 2 becomes **difficult ground** dealing **2 a turn**, for 3 rounds. Nothing comes through, because nothing has been asked to. |
| **The Reckoning** | 5 | ⚔ 6 at ◎6, past **armour and Block**. Then the GM settles the ledger — out of you, or out of whoever is standing nearest, and the GM chooses which. |
| **The Long Calling** | ritual | **Three nights.** One of the greater names attends, does not touch you, and will bargain. What it asks is the GM's, and it is never small. |

> **Why Control and not Preparation.** Preparation paid in *a pact* is Spiritualism, and the two
> would have collided on both halves of the cell at once. The demonologist's hold on a fight is a
> set of terms somebody else is now inside, which is what Control means in this Way.
>
> **And why it is a root rather than one of Blood Magic's.** Blood Magic is where the world
> document put the arrangement, and it is the node that teaches **Demonic**. But Poison already
> holds Control among its children and siblings differ on **both** halves of the cell
> ([specializations.md](specializations.md)), so the choice was between moving the school and
> bending its axis. The axis is the school, so the school moved: it sits beside Blood Magic as a
> fourth root, and the Demonic goes with it.
>
> **The debt is the GM's ledger and not a number.** Every other tracked price in the Way — Health, a
> bound Taint, skill cards, a permanent Wild — is a quantity with a cap. A thing on the Third Side
> does not want a quantity; it wants an obligation, and the obligation compounds. That is the same
> shape Spiritualism's *a pact* and Glamour's *an elven debt* have carried since both were written.

#### And the Engineer, which has no list at all  **[BUILT 2026-11-21]**

**The Engineer is a craft, so it teaches no formulas and is not one of the thirteen.**
[specializations.md](specializations.md) has listed four crafts — Brewer, Smith, Jeweller, Orator —
since this Way was written, priced at nothing because a craft has no spell to charge for. This is
the first of them built, and what it hands over is **Shim and Wedge** (§2.3) and a Tactic (§3.3):
nothing on the route to it grants a spell slot, which is what makes *casts nothing at all* true
rather than decorative. What it spends is **weight** — the shop travels with you.

### 3.5 Way of Faith — six cards and twelve gods

#### The Sworn's six cards  **[BUILT 2026-11-26]**

§3.4 makes the argument for both pools. Faith's own version of it: `faith.pilgrimage` granted
**Hold the Line** — Defend, then Strike −1 — to a priest.

| Card | ▲ Primary | ▼ Secondary | ⚡ Reaction | Cost |
|---|---|---|---|---|
| **The Office** | ✦ Cast +1 | 🛡 Defend | Parry | – |
| **The Arm Across** | ✦ Cast, and **Block 1** to an adjacent ally | 👣 Move 1 | – | – |
| **The Vow Spoken** | ✦ Cast +2 | ✚ Heal 2 — **Spent** | – | ⤵ **Burn 1** on the Cast |
| **The Long Prayer** | ✦ Cast, and one ally within 2 is **Blessed (1)** | 👣 Move 1 | – | – |
| **Nothing Between** | ✦ Cast −1, **answers no cover** | 👣 Move 1 | – | – |
| **Answer the Call** | ✦ Cast | ⇄ Ready | Bodyguard | – |

**The axis is Support, so these cast at somebody's side.** Faith's claim is *what you do for the
people beside you rather than to the people in front of you*, and the shape that makes on a card is
the **second step on the same half**: the miracle goes out and a Block, a mend or a blessing goes to
the man next to you in the same breath. That is exactly the half of the vocabulary a ✦ Cast
half will not fold into a spell, which is why this Way is written out of it.

- **The Arm Across is the Way's thesis as one card**, and *The Order's Shield* already says the
  sentence it is built on: the Block goes to the ally and never to the holder.
- **The Vow Spoken puts the heal on the secondary**, so the card is a choice between a hard miracle
  and a quiet mending rather than both — core-rules §3 does not let you play both halves of one
  card, and that is what makes it a decision. **[RULED 2026-12-29]** The mending is **Spent**, as
  every other Heal 2 card is: free, it was a heal on every draw.
- **Nothing Between answers cover where Mind's *Past the Shield* answers Block**, and the split is
  deliberate: a shield is a thing a man raises and cover is a thing the field gives him, so the two
  Ways answer different obstacles.
- **The Long Prayer's blessing takes no save**, like *The Writ*'s naming: nobody resists being
  prayed for.

#### The twelve gods  **[BUILT 2026-11-01]**

Clerics cast too, and a god's list is built on a different principle from a school's:

> **A school is what it cost you to *learn*. A god is what it costs you to *ask*.**

A formula is paid for once, when you learn it, in Health or Taint or a secret (§3.4). A miracle costs
**nothing** to learn — a god grants it — and is paid for **every time**, in that god's own coin. That
is §1.4's *"Faith pays continuously in obedience"* made into a mechanic, and
[specializations.md](specializations.md) already wrote each god's coin: deck size, weight, the fate
deck, Burn, Spent, an ally, a turn spent early, range, Taint, halves, Health, spell slots.

**So each god below opens with its Obedience, which applies to every miracle it grants.** That is
better than printing a cost on each card, because obedience is not a price you pay at a moment — it is
a way you have to live. It is also what makes twelve gods twelve *different kinds of caster* rather
than twelve lists of effects: a priest of Vax bleeds to cast, a priest of Brendan is always a turn
behind, and a priest of The Yellow is holding something up with every secondary they have.

**A god's list is shorter than a school's on purpose** (§1.4), and every god has its **4** and its
**5** — except **The First**, whose Obedience caps its slots at 3 and therefore caps its ladder;
see below, because that is the point of it rather than a gap.

The two bands mean the same here as in §3.4 — a 4 changes the fight for a round, a 5 is the god's
thesis — but a god's 5 reads differently, because the obedience is paid *again* for it. A priest of
Vax does not spend slots on *The Amber District* so much as agree to take the whole party's wounds.

---

#### The Eternal God — Control, and the clean body

> **Obedience: your action deck holds no more than 12 cards.** Swearing forgets action cards until
> 12 remain, and each new action card afterwards replaces one. The one god whose coin is **deck size**, which simulation says is survivable precisely
> because a 12-card deck pruned *well* matches a full 16 ([leveling.md](leveling.md) §4) — so this
> obedience is a demand to prune well, and punishes a priest who cannot.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Clean Hand** | 2 | An ally's next check or attack **cannot fail**: a check's worst result is a **Partial**, and an attack's Miss counts as **+0**. One cheaper on a brother or sister in faith. |
| **Name the Guilty** | 1 | **Judged (1)** on one enemy you can see. No save. |
| **The Weight of It** | 2 | A **Judged** enemy's armour counts **0** against everyone until your next turn. |
| **The Narrow Path** | 1 | While your action deck is **10 cards or fewer**, your miracles cost **1 slot less** (minimum 1). |
| **The Clean Field** | 4 | Until your next turn, **no enemy may play a secondary**. |
| **The Body Made Clean** | 5 | Every ally is healed to full and every condition on them is **Lifted and Shaken off entirely**. Your action deck is **6 cards** for the rest of the day. |
| **The Washing of the Dead** | ritual | **One night.** One body laid properly: what was taken from them goes back into the ground, and nothing of them walks or answers. |

**The Narrow Path is the obedience turned into a reward**, which is the shape an ascetic faith should
have: go further than you were told and the god pays you back.

#### The Eternal Spirit — Reactions, and the unseen

> **Obedience: you must stay Unburdened** — never over your carry limit — and you may wear only
> light body armour. The spirit drifts through all the air and carries nothing that anchors it.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **Breath of the Spirit** | 2 | ⚡ Reaction: heal an ally **3**, at any range, ignoring cover. |
| **Lay On** | 1 | ✚ Heal an ally 2 at ◎3. |
| **A Word for You** | 1 | **Blessed** on one ally — a temporary Critical in their fate deck, until drawn. |
| **Bear It for Them** | 2 | ⚡ Reaction at ◎3: move one condition off an ally and **onto yourself**, at its full duration. |
| **A Word Withdrawn** | 1 | ✋ **Lift** **Blessed** or **Cursed** from anyone at ◎3 — the marker and the card both. |
| **The Air Between** | 4 | Until your next turn, **each ally's first reaction costs no Stamina**. |
| **Breath for the Dying** | 5 | Every ally at 0 Health stands at **half** Health. You may carry **nothing at all** for the rest of the day. |

**The longest list of the twelve, and it should be**: this is the god of the two tolerant churches and
the only one whose whole register is helping other people. Its obedience is the lightest to describe
and the heaviest to keep, because a healer who may not wear armour stands where the healing is needed.

#### Sessyfyn — Support, and the sea is not fair

> **Obedience: a permanent Miss *and* a permanent Critical in your fate deck.** Not one or the other.
> Your luck is wider than anyone's in both directions, for as long as you serve her.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Tide Knows** | 2 | An ally within 3 draws fate **twice** on their next action: both cards' values **add together**, and a Miss or a Critical on either counts. The sea is not fair. |
| **The Sea Takes Back** | 1 | ◎3: Cast **1**, or **5** against a **Wet** target. |
| **Undertow** | 2 | ✸ Blast 2, ◎3: **Wet (1)**, and every target is moved 1 square you choose. |
| **The Turning Tide** | 2 | ⚡ Reaction: an ally redraws a fate card and must keep the second. **A temporary Miss joins your own fate deck.** |
| **The Spring Tide** | 4 | Until your next turn, **every ally** draws fate twice on each action: both cards' values add together, and a Miss or a Critical on either counts. |
| **The Sea Decides** | 5 | Shuffle every fate deck on the field into **one**. For the rest of the fight, everyone draws from it. |

**Sessyfyn is the only god who pays in luck**, and *The Turning Tide* charges it where it is felt: you
fix somebody else's draw by spoiling your own. Note that her obedience makes her priest the one
character in the game for whom **a reshuffle is likelier than anyone else's** — two of the three
reshuffle cards are hers by standing order.

#### Valtor — Tempo, and the body made a weapon

> **Obedience: every miracle you cast costs Burn 1 more than it prints**, and the engine charges
> it (ruled 2026-12-27). His strength comes out of your
> hand, every time you ask.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Drum** | 1 | Your next Strike this turn is **+3**. |
| **No Step Back** | 2 | Every ally within 2 gains **Block 2** until your next turn. |
| **All at Once** | 2 | ⤵ **Burn 2**: every ally within 2 may **Move their full value**, at once, now. |
| **The War Drum** | 4 | ⤵ **Burn 3**: every ally within 2 plays **one extra primary**, now. |
| **Valtor's Own** | 5 | ⤵ **Burn your entire hand**: for the rest of the fight you play a primary **and two secondaries** each turn. |

**Valtor is the Tempo god and Burn is the Tempo coin** — it takes cards out of your hand *now*,
which is a tax on the turn rather than the fight (§1.3). *All at Once* pays double because moving the
whole party out of turn is the largest tempo swing in the Way.

#### Fagar — Control, and the trick that works once

> **Obedience: each miracle may be cast once per fight.** A trick works once. There is no second
> borrowed face. A priest who prepared one twice may still cast the second copy, and the chat says
> it breaks the Obedience (ruled 2026-12-27).

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Borrowed Face** | 3 | 🔥 **Spent**: one enemy spends this round attacking **its own ally**. |
| **The Second Thought** | 1 | One enemy spends its secondary this round doing nothing, save Presence 5 or Wits 6. |
| **The Second Face** | 1 | 🔥 **Spent**: read one enemy **type's intent card** for this round before anyone acts. |
| **The Mask of the Captain** | 4 | One enemy within 3 that fails a save with Presence 5 or Wits 6 obeys you for a round — **you play its turn**. |
| **Everyone Wears His Face** | 5 | Until your next turn no enemy within 3 can tell friend from foe: **each attack they make targets another enemy**. |

**Fagar's obedience is the only one that is also a flavour of its own effects** — the god of the trick
that works once grants miracles that work once, so the price and the fiction are the same sentence.

#### Vulpet — Preparation, and the outcast

> **Obedience: you may not accept help.** No ally may Heal you, Interpose for you, or Shake a
> condition off you. She was driven out by everyone; nobody will stand beside you either.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Outcast's Due** | 3 | Every enemy adjacent to you is **Compelled (2)**, save Presence 3 or Wits 4. The outcast is who the crowd turns on. |
| **Nobody's Friend** | 2 | Until your next turn none of one enemy's allies may Heal it, Interpose for it, or redirect a hit from it. |
| **Alone on the Road** | 1 | While **no ally is within 2 squares**, heal **1** now and again at the start of each of your turns until the fight ends. |
| **The Driven Out** | 4 | Every enemy within 3 is **Compelled (1)** to attack you — and you gain **Block 3** for each one that is. |
| **The Land Beneath** | 5 | The ground opens. Every enemy within 2 is **gone from the fight** until the start of your third turn. You are **Prone**, and alone, when they come back. |
| **The Outcast's Road** | ritual | **Two nights.** You and those with you cannot be tracked, named or asked after until you stop walking. |

**Vulpet's obedience is the harshest in the Way and her miracles are built to repay it**: *Nobody's
Friend* does to an enemy exactly what the god does to you, and *Alone on the Road* is the only healing
a priest of hers can ever receive — her own, and only when standing apart.

#### Brendan — Support, and growth out of barren ground

> **Obedience: nothing he gives arrives on the turn you ask for it.** Every miracle resolves at the
> **start of your next turn** at the earliest, and the card says if it is later still.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **Out of Barren Ground** | 3 | Plant it. At the start of your **second** turn after, every ally within 2 heals **4**. |
| **Full Belly** | 1 | Out of combat: the party's next rest returns one extra rest token. |
| **The Slow Mercy** | 3 | Name an ally. At the start of your **third** turn after this, they are healed to full. |
| **The Orchard** | 4 | At the start of your **second** turn after, every ally heals **4** and sheds one condition. |
| **What Grows Out of Us** | 5 | At the start of your **fourth** turn after, every ally — **including those who died in this fight** — stands at full Health. |
| **The Blessed Furrow** | ritual | **One night.** One barren field carries one crop, and everyone within a day's walk knows who stood in it. |

**The Slow Mercy is the largest heal in the game and it is three turns away**, which is the whole of
Brendan: nothing he gives is fast, and what he gives is worth waiting for. A fight that ends in two
rounds wastes it entirely, and that is the risk the priest takes when they cast it.

#### The Grey — Reactions, and the silent approach

> **Obedience: adjacent only.** Every miracle of The Grey reaches one square and no further. Close
> enough to touch, which is where the knife is.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Silent Hour** | 2 | ⚡ Reaction, adjacent: an enemy's action **does not happen**. |
| **Grey Judgement** | 2 | A **Judged** adjacent enemy acts **last** in the round, whatever its initiative. |
| **A Hand on the Shoulder** | 1 | Adjacent: **Marked (2)**. No save. Faith's one way to Shade's opening, and it lasts two rounds because The Grey has to touch. |
| **The Close Work** | 2 | ⚡ Reaction, adjacent: an adjacent enemy's Strike hits **the nearest other enemy** instead. |
| **The Grey Hour** | 4 | ⚡ Reaction, adjacent: an adjacent enemy's **whole turn** does not happen. |
| **The Silent Knife** | 5 | Adjacent only, against an enemy that has not yet acted. It is **dead** on a failed save; no fate draw. An Elite or a boss is not killed: it takes a Wound and loses half its Health. |
| **The Unnamed Grave** | ritual | **One night.** One burial nobody can find, name or ask after. No trace, no name, nothing to be asked. |

**Range is the coin and it is paid in risk, not resources** — a priest of The Grey has to be standing
next to the thing they are stopping. It is the one obedience that costs nothing on the sheet and
everything on the board.

#### The Purple — Control, and the dose

> **Obedience: the first miracle you cast each fight gives you 1 Body Taint.** You are the first to taste
> it, always. Three Taint is **Signs of Corruption** (core-rules §8), so a long day of casting
> shows on the body.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The First Taste** | 2 | **Tainting 2** on one adjacent enemy. You gain **1 Taint** yourself. |
| **The Second Dose** | 1 | One adjacent enemy: **Poisoned 1 (2)**, or **Poisoned 2** if already Poisoned. Might 5 resists. |
| **Taste of the Rot** | 1 | One adjacent enemy: 1 damage and **Off-Balance (1)**, no save. You gain **1 Taint** on a Miss. |
| **The Brewer's Tithe** | 2 | ☣ **Tainting 2, slow** on one adjacent enemy — a disease, not a poison, and it is still there next week. |
| **The Poisoned Well** | 4 | ✸ Blast 3 · ☣ **Tainting 1, fast** on everything in it. |
| **The Slow Failure** | 5 | One target gains ☣ **Tainting 3**. You gain **2 Taint** — which with the first taste is **Signs of Corruption**. |

**The Purple is the god of disease rather than poison**, which the condition split makes meaningful:
poison runs out, Taint does not (core-rules §8). Her priests do not win fights, they decide who is ill
next month.

#### The Yellow — Preparation, and the lie

> **Obedience: a lie must be kept up.** Every miracle you cast that lasts past your turn, whichever of
> the three gods gave it, takes your **secondary** half on each of your turns after the one you cast
> it, at no card and no Stamina. Play that secondary instead and the miracle ends.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Rumour** | 2 | Name a lie before the fight. One enemy type acts as if it were true, for as long as you spend a **secondary** each round keeping it up. |
| **Half a Truth** | 2 | Until your next turn, enemies act as though one ally you name were not there. |
| **The Planted Word** | 1 | Name one enemy type before the fight. While you spend a **secondary** each round, that type cannot play **reactions**. |
| **The Whole Cloth** | 4 | While you spend a **secondary** each round, one **enemy type** believes the party are its own. |
| **The Lie That Held** | 5 | Name a lie before the fight. While you spend a **secondary** each round, it is **true**, and the GM runs the fight as though it always had been. |

> **[BUILT 2026-12-31] The upkeep is the Upkeep condition.** Casting *The Rumour*, *The Planted
> Word*, *The Whole Cloth* or *The Lie That Held* puts **Upkeep** on you. The turn you cast it keeps its
> secondary; from your next turn you cannot play one. Removing Upkeep is playing that secondary, and
> the miracle ends. One secondary holds one miracle, so a second replaces the first. *The Planted
> Word* names the type of the enemy you target, and that type's reactions are refused while it stands.
> The vow's reach to the Grey's and the Purple's lasting miracles is still collected by the table.

> **[FIXED] *Half a Truth* was charging Valtor's coin.** It read *"⤵ Burn 1"*, which is Valtor's
> obedience, not The Yellow's. The Yellow is paid in **halves** — the secondary spent keeping the lie
> alive — and the standing obedience above now charges it, so the card needed no cost of its own. The
> same mistake as Glamour charging Tattoo's secret (§3.4), and found the same way.

#### Vax — Position, and war plainly

> **Obedience: every miracle costs at least 1 Health**, and the card may ask more. War is paid in
> blood and he counts yours first. The engine charges the floor (ruled 2026-12-27).

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Club and the Line** | 2 | Strike **every adjacent enemy** — no free hand needed, because the club is the symbol. Costs **2 Health**. |
| **Stand Where I Stand** | 1 | Until your next turn, allies adjacent to you cannot be reduced below 1 Health. Costs **2 Health**. |
| **The Shield Line** | 2 | Every ally **adjacent to you** gains your armour value as **Block** until your next turn. Costs **1 Health per ally**. |
| **The Line Holds** | 4 | Allies adjacent to you cannot be moved, knocked **Prone** or **Compelled** until your next turn. Costs **2 Health per ally**. |
| **The Amber District** | 5 | Until the fight ends, every ally adjacent to you shares your armour and your Block — and **damage dealt to them is dealt to you instead**. It will cost enough. |

**Every Vax miracle is about a line of men standing next to each other**, which is what his Position
axis means, and every one of them is paid for out of the priest's own body. He is the cleric-fighter
the Way was reshaped to allow, and the one god whose miracles all reward *not moving*.

#### The First — Deck shape, and what does not die

> **Obedience: your spell slots are capped at 3, for ever.** The thinnest miracle list and the
> dearest — few slots, and a deck narrow enough to hold them.

| Miracle | Str | Effect |
|---|---|---|
| ✦ **The Long Night** | 3 | Drain **3 Health** from an adjacent living target and **gain it**. |
| **Measure of the Debt** | 2 | A **Judged** enemy that dies this round: you gain **3 Health**. |
| **What Does Not Die** | 3 | When you would drop to 0 Health, drop to **1** instead — and **lose a spell slot permanently**. |

**A cap of 3 slots means The Long Night and What Does Not Die cannot both be prepared**, and that is
the entire character of this god: you get one great thing at a time. *What Does Not Die* then pays in
the only coin The First accepts, and pays it for good — each time it saves you, there is less of you
left to save with. A priest of The First who has survived four times cannot cast at all.

> **The First is the one god with no strength-4 and no strength-5, and its own Obedience is why.**
> Three slots is the cap, so a 4 would be uncastable and a 5 doubly so — the god that does not die
> cannot be asked for anything great. That is not a hole in the list; it is the obedience biting at
> the top of the ladder as well as the bottom, and it is the sharpest statement of the trade in the
> whole Way: **everything, for ever, and never anything grand.**

### 3.6 Targeted counters — five spells

A generic dispel is not enough, and the reason is the slot budget. **Ward's *Shake It Off* ends
anything for 2 slots**, so if that were the only answer, every caster would prepare it and the
decision would be gone. A **targeted counter** is the other half of the trade:

> **A targeted counter is strength 1 and ends its one condition outright. The generic dispel is
> strength 2 and ends anything.** You pay a slot for breadth — and *the caster who prepared the wrong
> spells has prepared the wrong spells* is the whole point of a slot budget (§1.4).

Each of these also does something the generic one **cannot**, which is what keeps it from being a
worse *Shake It Off*. They are repeated in their schools' lists in §3.4, where their prices are:

| School | Formula | Str | Effect | What the generic cannot do |
|---|---|---|---|---|
| **Elemental** | **Slippery** | 1 | ⛓ End **Grappled** on an ally at ◎2. Until your next turn they cannot be Grappled again. | **prevent** it coming back |
| **Glamour** | **Ink Spray** | 1 | ✸ Blast 2: end **Invisible** on everything in the area, and nothing in it may become Invisible until your next turn. | reach a thing it **cannot target** |
| **Ward** | **The Unbound Tongue** | 1 | ⛓ End **Silenced** on an ally at ◎3. | be cast **by the victim** — see below |
| **Glamour** | **A Clear Head** | 1 | ⛓ End **Dazed** on an ally at ◎3, and they may play a secondary this turn even if they already have. | give the turn **back** |
| **The Eternal God** | **Steady the Hand** | 1 | ⛓ End **Compelled** on an ally at ◎3, and whoever compelled them is **Judged (1)**. | answer **and** accuse |

**Ink Spray is the one the rules wrote rather than me.** Invisible says *enemies can't target you*, so
a dispel that needs a target cannot reach it — the condition forbids the only way in. An **area** is
the sole shape that works, which is why this is a Blast with no target line and why it is worth a
slot despite answering one condition. Core-rules §7 sets out the other three the same way.

**The Unbound Tongue must come from somebody else**, because Silenced blocks ✦ Cast and a silenced
caster cannot cast their own cure. That is not a flaw in the spell; it is the rule that *you cannot
reliably dispel yourself*, printed on a card.

**Every one of these pays its school's price as well**, which §3.4 lists — a Glamour counter costs an
elven debt and a Ward counter is Spent or a slot, and that is as true of a counter as of an attack.

**No spell answers Burning or Frozen**, and none should: water and fire already cancel
([conditions.md](conditions.md) §6), so *Rain* on a burning ally is the counter and it is a spell
somebody already prepared for another reason. A targeted counter for a condition that already has one
is a wasted slot.

> **The item version is cheaper and should exist.** A thrown flask of ink does *Ink Spray*'s job
> without a slot, and oil does *Slippery*'s. Items are not written yet — but the division is the one
> the game already draws: a slate is a thing you carry and can run out of, a formula is a thing you
> know. **[BUILT, noted 2026-12-13]** Both exist: the **Flask of Ink** and the **Flask of Oil**
> (equipment.md), thrown consumables on the belt. This marker outlived them.

### 3.7 Can every Way reach a combo? — the audit

An opening nobody can set is a dead keyword, and a Way that can only set and never read has been
handed homework. One row per Way:

| Way | Sets | Reads | Verdict |
|---|---|---|---|
| **Strength** | Off-Balance — *Shoulder Check* | 3, one per band | balanced |
| **Shade** | Marked — *Call the Shot*, at any range | 3 | balanced |
| **Mind** | Wet — *Rain*; plus Off-Balance and Marked for others | 3 of Wet | balanced, and the only Way that sets for every other |
| **Faith** | Judged — *Name the Guilty* or *The Writ*; plus Wet — *Undertow*, and Marked — *A Hand on the Shoulder* | *Follow the Verdict* for a Strike and *Take the Blow* for Bodyguard, plus three miracle follow-ups described in prose | choose whether to name the target to finish or the attacker to defend against |

The Strength and Shade card menus offer combo pieces behind their Way titles. Elemental Magic
teaches Wet payoffs, and a Faith character who sets Judged can pair with a Strength character who
learns **Follow the Verdict** through **A Just Cause** or takes **Take the Blow** from the Warrior menu.

**Nothing in §3 is simulated either.** The four worth it first, each for a different reason:

| Card | Why |
|---|---|
| **Between the Plates** | a reader whose value the target sets rather than the card — the only one of its shape |
| **Sweep the Leg** | two cards for **Prone**, the strongest condition that is not Unconscious |
| **The Weight of It** | armour at 0 for the whole party is the biggest swing any strength-2 spell makes, and armour already behaves like a cliff edge |
| **Off-Hand Blow** | the commonest card this game will ever print, so a −1 that is wrong is wrong everywhere |

---

## 4. Open

- **Nothing here is simulated.** The four Signatures that most need it: **Double or Nothing** (two
  fate cards, both applying, is a new distribution and nothing else in the game does it),
  **Cleave to the Bone** (a Confusion into a wounded creature's kind, worth most against a swarm),
  **The Wall** (a Defend secondary lasting as long as a primary, against the measured value of one) and
  **Nothing Gets Through** (more armour against the cliff-edge behaviour armour already has). §3.7
  names the four minor-node cards with the same claim on a simulator.
- **[MEASURED 2026-12-14] How a combo actually performs.** Strength's pair (*Shoulder Check* and
  *Hammerblow*), measured in a party against the two plain Strikes it could have been
  ([../sim/analysis-2026-12-14c.md](../sim/analysis-2026-12-14c.md)). The answer is *no* for one
  character (+1.0 / −0.0 / −0.7) and *no* for a pair split between two (−0.8 / −0.5 / +0.1). It is a
  small *yes* when every hero carries it (+1.3 / +1.9 / +2.0). Ruled in §1.6: the cards and bands
  stand. **[MEASURED 2026-12-14]** The spell setter *Name the Guilty* does not make a split combo
  work: it costs the caster's damage and loses 1 to 5 points when played on purpose. Paying the
  reader +4 or double moves nothing either
  ([../sim/analysis-2026-12-14e.md](../sim/analysis-2026-12-14e.md)). **[RULED 2026-12-14]** The
  damage band goes to +4 all the same, for feel (§1.6). *Rain* is still unmeasured, since the party
  sim's caster plays the Wand.
- **Settled: strength 4 and 5 exist everywhere.** Every school has one of each (§3.4) and every god
  but **The First**, whose Obedience caps its slots at 3 and so caps its ladder (§3.5). *"Once in a
  fight"* needed no new rule either — a spell is a slate and slates already Drain and recharge on
  `combat` (core-rules §4).
- **[MEASURED 2026-12-13] Three of the first four 5s are simulated; *The Amber District* is still
  [OPEN].** §1.4 calls a 5 *the reason the branch exists*, so these are the spells whose being wrong
  is most expensive ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §3–§5). Against a
  caster with only a wand, across five fights, *The Reckoning* is **+1 to +20** and *The Silent
  Knife* **+3 to +24**, and that is the band.
  - *The Silent Knife* sits in it unchanged.
  - *Nothing At All* as written was **+21 to +76**, the strongest thing measured, because you choose
    the four. **Ruled: *any two halves* comes off.** You hold all four and play one primary and one
    secondary, which measures +10 to +33 before the hand it costs, a price the simulation cannot
    weigh.
  - *The Last Drop* nets **one half**: casting it spends the turn's own Cast. Even free it does not
    reach the band, and half your Health was never once worth casting. **Ruled: a flat 2 Health,
    effect kept.** Its figure is a floor, because the simulation is crude about when a second turn
    wins a fight.
  - *The Amber District* waits on a simulation with allies.
- **Settled: every god has three miracles and a stated Obedience** (§3.5). A god's list stays shorter
  than a school's four, which §1.4 asks for, and the Obedience is what carries the difference: a
  school is what it cost you to learn, a god is what it costs you to ask.
- **[RULED 2026-12-13]** **No Frightened, for good** ([conditions.md](conditions.md)): Fear cards are
  how this game frightens, and a *may not attack* condition would be a second word for the same
  thing. The note as it stood: **Frightened**, the mirror of Compelled — *you may not attack the one who frightened
  you*. §1.7 declines it on a count of one interested card against Compelled's four, and core-rules
  §7's resist table anticipates it (*"cowed or compelled"*). If a second card ever wants it, it is
  cheap: one entry, one icon, no new fields.
- **[RULED 2026-12-12]** **How much of a caster's action deck may show ✦ Cast.** Silenced is the only
  condition in the game that can empty a turn, so core-rules §7 sets the floor at **seven of sixteen**
  cards whose primary Silenced does not block, which makes a Silenced turn playable 97.1% of the
  time. The caster deck meets it: Turn the Blow ×2, Back Away ×2, Wand Work, The Second Breath and
  The Crooked Word. The validator pins it for every starter deck.
- **[MEASURED 2026-12-13]** **The four unbanded readers keep their count.** Each was measured at
  its ceiling, with its condition always set, so none can be worth more than this
  ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §7):
  - ***Between the Plates*** is **0** against goblins and **+11 to +24** against guards in armour 3.
    The banded damage reader, then +2, is +3 to +19 on the same fights, so the target sets its value,
    as §1.6 says, and at armour 3 it lands where the band does.
  - ***The Weight of It*** is **0** against no armour and **+8 to +15** against a guard, level with
    *The Borrowed Hand*. *Against everyone* is party value on top, which the simulation cannot see.
  - ***Measure of the Debt*** is **−0.2 to −3.7** alone: the cast costs a Cast half and pays only on a
    kill the same turn. It is a party card, and its ceiling is 3 Health.
  - ***Grey Judgement*** cannot be measured alone: an enemy acting after the other enemies changes
    nothing for a single hero. It is bounded all the same, since it reorders one enemy within one
    round and never takes a turn away.

  None of the four can run away with a fight, which was the risk in leaving them unpriced.
- **Settled: there is no fifth opening.** The argument is in §1.6 — the four are a 2×2 of *state*
  against *call*, the grid is full, and *armour pried open* is already what two existing readers do.
  What stays open is the opposite question: whether **Off-Balance** earns its slot, since its case is
  a pricing one rather than a fictional one.
- **[RULED 2026-12-13]** **A spell is one step.** Two things in order, *Move, then Strike*, is what
  a card's halves are for. One step already carries a verb, a condition, ground, an area and a bonus,
  and *Wall of the Sphere* stopped straining against it once its ground took the element's
  condition. None of the 175 spells' gaps asks for a second step, and the validator pins that, so
  the question comes back only if content wants it.
- **[BUILT 2026-11-07]** **The Rumour**'s GM-facing half is **Forestall** (core-rules §3), made
  conditional. At the start of each round, if that type's intent card **contradicts the lie**,
  discard it and draw **one** replacement — and the replacement **stands**, whether it fits the lie
  or not. One redraw, never a filter: a strength-2 miracle that kept drawing until the enemy's plan
  suited it would be choosing the enemy's turn every round for the rest of the fight. The GM judges
  *contradicts*, which is the right call to leave with them — a lie is prose and an intent card is
  prose, and nothing else in the game compares two pieces of fiction. So the miracle is a **standing
  conditional Forestall** that costs a secondary a round to keep up, and it needs no number of its
  own: Forestall is already priced as a reroll, and The Rumour buys one that fires only when it
  would help.
- **[RULED 2026-12-13]** **The Clean Hand is in band at strength 2**, because *cannot fail* means
  **no Fail**, not *certain success*. A check that would fail is a Partial instead, and an attack's
  Miss counts as +0. That is what *Hold to the Bargain* (also strength 2) does as a reaction, cast
  ahead of time instead. On an ordinary check one or two short it moves 30/60/10
  (success/partial/fail) to 30/70/0, and on one three or four short from 10/60/30 to 10/90/0
  (skill-rules §2). Read as an automatic success it would have made a Heroic difficulty certain,
  which no strength 2 does. In a fight it barely matters either way: an attack fails only on the
  Miss, one card in twenty.
