# Starter Cards (Draft 0.3)

Playtest set for a paper test fight. The Warrior deck, the goblins and their gear have been
run through the simulator in [../sim/](../sim/); the skill deck and tools have not, so treat
those values as first guesses.

---

## Action deck – "Warrior" (16 cards)

| # | Card | Primary | Secondary | Reaction | Copies |
|---|---|---|---|---|---|
| 1 | Strike | Strike | Move 1 | Parry | 3 |
| 2 | Heavy Swing | Strike +1 | Move 1 | – | 2 |
| 3 | Lunge | Move 2, then Strike | Move 1 | – | 1 |
| 4 | Shield Up | Defend (Block applies to every attack until your next turn) | Move 1 | Block | 2 |
| 5 | Advance | Move 3 | Move 2 | Sidestep | 2 |
| 6 | Draw Steel | Strike | Ready | – | 2 |
| 7 | Quick Hands | Use | Ready | Use | 1 |
| 8 | Second Wind | Heal yourself 2 — **Spent** | Use | – | 1 |
| 9 | Taunt | Target enemy is **Compelled (1)**, resist 👑 Presence 5 | Move 1 | – | 1 |
| 10 | Weapon Swap | Ready | Strike | – | 1 |

That makes **16** cards: 4 have Ready (2× Draw Steel, Quick Hands, Weapon Swap). Weapon Swap shows Ready on its *primary* half, so you can swap and still Strike in the same turn.

**Taunt used to be unresistable prose.** *Target enemy must attack you next turn* had no saving
throw, no duration and no keyword — it was the game's oldest compulsion and the only effect of its
kind with no mechanism behind it. It is **Compelled** now (core-rules §7), which gives it the save
every other condition makes and gives three later cards something to point at
([way-cards.md](way-cards.md) §1.7).

**Second Wind** is the deck's one **Spent** card: play its primary and the card goes out for the
rest of the fight, back only on a rest (core-rules §8). A heal worth having once is a decision; the
same heal coming round again every time the discard recycles is just more Health. Its *secondary*
costs nothing, so using it to drink a potion keeps the heal in the deck — which is the decision.

No **Warrior** card carries **Strain**. It is the cost for cards that lean on a whole hand, and the
Warrior has nothing that expensive; the first one belongs in a caster deck &mdash; and **[KEPT
2026-11-27]** that is where it now is: *The Long Word*, below.

### Reactions

| Reaction | Trigger | Effect |
|---|---|---|
| **Parry** | You are hit by a melee Strike | Block = your equipped item's *Defend* value |
| **Block** | You are hit by any attack | Block = your shield's *Defend* value +1 |
| **Sidestep** | An enemy ends movement next to you | Move 1 |
| **Use** | You take damage | Use a belt item **instead of** reducing the damage |
| **Brace** (any card whose own reaction can't fire) | You take damage | Reduce damage by 1 |

> **Use had no trigger until it was given this one.** "Any time on another's turn" is not an event,
> which made it the one reaction nothing could ever fire on — and *instead of reducing* needed no new
> rule, because one reaction per trigger already said you cannot do both. What it answers is the hit
> **after** this one: a stopper is drunk once the blow has landed, so it is never the answer to a blow
> that drops you.

---

## Action deck – "Shade" (16 cards)  **[BUILT 2026-11-07]**

The second chassis. Until this deck existed there was one, and every figure this project had
published about a Way was measured on the Warrior's sixteen — so a Way of Shade career was measured
playing a sword and a shield, and the question *are Shade's cards worse, or only worse matched to a
lone melee?* had no way of being asked. [way-cards.md](way-cards.md) §1.2 and §1.3 each end on the
same sentence: *the difference between those two readings is a simulator that models a Way.*

| # | Card | Primary | Secondary | Reaction | Copies |
|---|---|---|---|---|---|
| 1 | Knife Work | Strike | Move 1 | Parry | 3 |
| 2 | Open Vein | Strike +1 — needs a *Light* item | Move 1 | – | 2 |
| 3 | Slip In | Move 2, then Strike | Move 1 | – | 1 |
| 4 | Shed the Blow | **Block 2** | Move 2 | Sidestep | 2 |
| 5 | Quick Step | Move 3 | Move 2 | Sidestep | 2 |
| 6 | Draw the Knife | Strike | Ready | – | 2 |
| 7 | Light Fingers | Use | Ready | Use | 1 |
| 8 | Bind the Wound | Heal yourself 2 — **Spent** | Use | – | 1 |
| 9 | Jeer | Target enemy is **Dazed (1)**, resist 👑 Presence 5 | Move 1 | – | 1 |
| 10 | Off Hand | Ready | Strike | – | 1 |

**It is built to the Warrior deck's budget, and that is the whole method.** Sixteen cards in ten
designs, nine Strike halves, eight reaction copies across four designs, four cards carrying Ready,
one Spent, no Strain, one heal, one condition, two Use halves, two defensive primaries and eight
printed Move on primaries — every one of those is the Warrior's own number, computed off both decks
and compared field by field in the validator. **Exactly one field is allowed to differ**: the
printed Move total, 21 against 23, because §1.6 calls a secondary the cheapest space in the game
and two more points of it there is the difference this deck is *for*.

Two decks of different budget would have measured the budget. These measure the **shape**, which is
the thing a Way is.

### What differs, and what it costs

> **[MEASURED 2026-11-07] The Shade deck is worth −3.4 points of win rate against the Warrior's,
> and the whole of it is one reaction.**
>
> Same gear, 3000 fights, seed 1, against the published encounters: **−1.0** against three spears,
> **−2.8** against four, **−3.5** against five, **−6.4** against two spears and two bows. The gap
> widens with the pressure, which is the shape of a deck short of defence rather than of damage.
>
> | Variant | Mean win % |
> |---|---|
> | Warrior deck | 74.5 |
> | **Shade deck as written** | **71.0** |
> | its defensive primary made a persistent shield Defend, as *Shield Up* is | 71.0 |
> | its defensive primary raised to Block 4 | 69.2 |
> | one design's reaction changed from ⚡ Sidestep to ⚡ Block | **73.5** |
>
> **The defensive primary is not worth anything measurable, and the reaction is worth the whole
> gap.** Handing *Shed the Blow* the persistent shield Defend off *Shield Up* — on the published
> figures the most valuable primary in the starter deck — moves nothing at all, and raising its
> printed Block makes the deck *worse*, because the hero then spends turns not striking. Printing
> **Block** on one design instead of Sidestep recovers 2.5 of the 3.4.
>
> So a Shade starts behind by one reaction, and **the reaction is the shield**: Block is *your
> shield's Defend value +1*, and a Shade carries no shield. That sharpens a published figure rather
> than repeating it — [specializations.md](specializations.md) measured *the shield* at **0.4 to
> 1.8** by taking its Defend value away and leaving the deck alone, and what that could not see is
> that a shield's worth is in the **reaction it unlocks**, not in the number printed on it.
>
> The deck is left at −3.4 rather than levelled with a Block it cannot carry. A Way that starts
> three points behind in a lone melee and is paid elsewhere is a Way; a Way that is three points
> behind by accident is a bug. Which this is, is answered below.

> **[MEASURED 2026-11-07] And it settles what a Way is worth: the deck is 4 points, the shopping
> list is 36.** Both decks against both kits — Longsword, Wooden Shield and Leather against Dagger
> and no shield — gives a **deck** main effect of **+4.0** to the Warrior, a **gear** main effect of
> **+35.8**, and an interaction of **−1.1**, so the two factors barely talk to each other and one of
> them is nine times the other.
>
> | | sword + shield | dagger, no shield |
> |---|---|---|
> | **Warrior deck** | 74.5 | 39.2 |
> | **Shade deck** | 71.0 | 34.7 |
>
> The 4.0 is the same number [../sim/careers_sim.py](../sim/careers_sim.py) reports between the two
> Ways at tier 2 (Strength 66.8, Shade 62.8) — which means that gap was never about the careers at
> all. It is this deck, counted twice.

### Two things this deck does not have yet

- **No art.** Ten designs, no commissions, and the deck is deliberately kept **off the art shelves**
  ([../foundry/art-list.md](../foundry/art-list.md)): a shelved piece gets a path derived from its
  name, and a path with no file behind it is a silent fallback to Foundry's placeholder — ten
  pictures that never show and never complain. Pinned, so it cannot be forgotten.
- **Nothing deals it.** The starter routine still builds the Warrior. Choosing between two chassis
  **is** character creation, which [core-rules.md](core-rules.md) §12 defers until after the first
  playtest on purpose. A deck the rules describe and no routine deals is the honest state of that
  decision, and it is pinned too.

---

## Action deck – "Caster" (16 cards)  **[BUILT 2026-11-27]**

The third chassis, and it closes an `[OPEN]` two days old. On 2026-11-26 a cast began costing a
**card half** ([core-rules.md](core-rules.md) §4, *Casting costs a half*), which was right: there
were 25 ✦ Cast steps in the game and not one of them was on a card, so a caster took two halves
*and* a cast where everybody else took two halves. But a caster's deck was the Warrior's sixteen
plus whatever their Way granted — **one** guaranteed Cast card off the trunk, the rest bought a
node at a time. A fighter holds a Strike in nine of sixteen cards and misses about once in two
hundred; a caster could draw a hand of five with no way to cast at all.

| # | Card | Primary | Secondary | Reaction | Copies |
|---|---|---|---|---|---|
| 1 | Open the Book | Cast | Move 1 | Sidestep | 3 |
| 2 | The Sharp Word | Cast +1 — needs an *Arcane* item | Move 1 | – | 2 |
| 3 | Step and Word | Move 2, then Cast | Move 1 | – | 1 |
| 4 | Turn the Blow | **Block 2** | Move 1 | Use | 2 |
| 5 | Back Away | Move 3 | Move 2 | Sidestep | 2 |
| 6 | Hand and Word | Cast | Ready | – | 2 |
| 7 | Wand Work | Use | Ready | Use | 1 |
| 8 | The Second Breath | Heal yourself 2 — **Spent** | Use | – | 1 |
| 9 | The Crooked Word | Target enemy at ◎3 is **Off-Balance (1)**, resist 🌀 Agility 5 | Ready | – | 1 |
| 10 | The Long Word | Cast +2 — ⤵ **Strain 1** | Move 1 | – | 1 |

**Built to the Warrior's budget, field by field, which is the method the Shade deck set.** Sixteen
cards in ten designs, **nine attack halves**, eight reaction copies across four designs, four cards
carrying Ready, one Spent, one heal, one condition, two Use halves, two defensive primaries, eight
printed Move on primaries and **21** printed Move in all — the Warrior's own number rather than the
Shade's 23, because a caster would rather stand still. Every row is computed off all three decks
and compared in the validator.

**Three fields differ and all three are the chassis.**

| Field | Warrior | Caster | Why |
|---|---|---|---|
| Strike halves | 9 | **0** | the swap |
| Cast halves | 0 | **9** | the swap, which is what a ✦ Cast half answers: the implement in hand, or a prepared spell |
| Strain | 0 | **1** | asked for by name since the Warrior deck was written — *the first ones belong in a caster deck* |

### What is shape rather than budget

- **The hex reaches three squares** where *Taunt* and *Jeer* are adjacent, and it applies an
  **opening** rather than taking a turn away. A caster's business is the thing across the room, and
  what they buy with it is everybody else's next attack.
- **Two designs need an *Arcane* item**, the way *Open Vein* needs a Light one. A caster who sold
  the wand for armour loses the +1; a caster with nothing in hand still has the three-copy floor
  card, because a prepared spell is cast with both hands empty.
- **Its reactions are two keys, not three, and that is forced.** Parry needs a melee weapon and
  Block needs a shield; this chassis holds a wand in one hand and keeps the other free to gesture,
  so a two-handed staff buys its own Cast line at the price of every spell in the book. The eight
  copies are **Sidestep** and **Use**. The copies and the designs are the Warrior's numbers; which
  keys they are is not a number the rules name.

> **It keeps no attack on a secondary, and that is the one place it departs from *hold the
> exception in common*.** §1.2 calls an attack on a secondary a levelling reward and allows each
> starter deck exactly one copy — *Weapon Swap* and *Off Hand* — and the Shade deck's note argues
> that giving Shade none would have put an asymmetry inside the thing being measured.
>
> A Cast on a secondary is not the same object. Swinging twice in a turn is a tempo card; casting
> twice in a turn spends **two prepared spells**, and the whole reason a cast now costs a half is
> that a caster was acting more often than everybody else. Handing the chassis the common exception
> would reopen the hole the ruling closed. The budget fields are unaffected — nine attack halves is
> nine either way — so this is shape, and it is stated rather than smuggled.

> **[MEASURED 2026-11-28] +2.0 points of win rate against the Warrior's deck, and the mean hides
> everything that matters.** The simulator can cast
> ([../sim/analysis-2026-11-28.md](../sim/analysis-2026-11-28.md)): an implement's Cast line, a
> prepared formula, the slot it is spent out of, areas, and the Blast that catches the caster. 3000
> fights a cell, seed 1, the careers ladder, under the **stamina** rule of core-rules §8.
>
> | | 5 spears | 6 spears | 2 spear 2 bow | 2 brutes | 2 guard 2 spear | MEAN |
> |---|---|---|---|---|---|---|
> | Warrior deck, sword and shield | 65.9 | 36.8 | 27.1 | 61.4 | 35.6 | **45.3** |
> | Shade deck, same gear | 63.5 | 38.1 | 23.4 | 59.6 | 32.1 | **43.3** |
> | **Caster deck, a wand and a free hand** | **79.2** | **80.0** | **52.1** | 22.6 | 3.0 | **47.4** |
> | against the Warrior's | +13.3 | +43.2 | +25.0 | **−38.8** | **−32.6** | +2.0 |
>
> **Measured three times, and the figure above is the only one taken under the current rules.** The
> first run read **+7.1**, before *a Blast you set off ignores your armour* was a rule
> (core-rules §11) — the deck's own wand is a ✸ Blast 1 and the caster is inside it whenever they
> cast at anything adjacent, and charging that through no armour costs this chassis **2.8 points**.
> The second read **+1.4** but with the simulator still playing *the deck is your stamina*, which
> core-rules §8 replaced on 2026-11-12.
>
> **It is the most uneven starter deck in the game by a long way.** Against numbers it is the best
> of the three and not close — a Blast 1 reaches a clump of six where a sword reaches one, so six
> spears go from a fight the Warrior loses almost two times in three to one the caster wins more
> than three times in four. Against **two brutes** and against **armour** it is the worst of the three by thirty points,
> because a Fire Wand casts for 2 and armour comes off every hit: against Brigandine that is nothing
> at all, and the deck has **no** ⚔ Strike half to fall back on.
>
> **The deck is the wand.** Nine ✦ Cast halves with no implement and nothing prepared wins **0 of
> 3000** fights against five spears. That is not a flaw in the deck — a Warrior deck with no weapon
> wins 0 too — but it is the thing to know about it: a chassis is sixteen cards *and* what they
> need in your hands, and a GM handing this deck out hands out a Fire Wand with it or hands out
> nothing. The other Implement the game sells, the *Staff of Healing*, casts **Heal 3** and no
> damage, and this deck holding that one also wins 0.
>
> **What is still not measured** is a prepared formula that matters. At level 1 a caster has two
> slots and **no formulas**: *Scholar* and *Sworn* grant the slots and the first school is tier 1.
> So every figure above is still a floor.
>
> **[CLOSED 2026-11-28] A condition on a goblin was the next piece of work, and it is done.**
> Of the 36 formulas the graph grants at any level the engine could cast **three**, all of them
> damage, and it can cast **seven**: *Scorch*, *Wither*, *Boil* and *Frost* joined them, which
> is every granted formula whose whole effect is a burn, a poison or a slow. Across the wider
> pool a menu can offer, **14 of 157 became 26**, and the schools with something castable went
> from **11 to 14 of 29**.
>
> **Resolvable is not the same as worth preparing**, and the simulator says so rather than
> rounding it up: of the 12 that joined, 7 are a burn or a poison and the AI spends a slot on
> them, while 4 pure Dazes and *Frost* land correctly and are never chosen — a Daze buys a
> turn somebody else spends and a solo measurement has nobody else. **21 of the 26 are worth a
> slot to one hero**; the other five wait on a party, not on the engine.
>
> **Five granted formulas are still inert, and all five want the same thing.** *Lightning*
> (Stunned), *Not Here* (Invisible), *Rain* (Wet), *The Outcast's Due* and *The True Name*
> (both Compelled) hang a condition that does nothing by itself: each needs a reader on the
> **hero's** side of an attack — a card that asks what the target is carrying — rather than
> anything further on the creature. That is the next piece of work and it is a different one.

> **And no routine deals it**, exactly as with the Shade deck: choosing a chassis is character
> creation, which core-rules §12 defers until after the first playtest. The deck is content, this
> table, and an art shelf.

---

## Skill deck – generic starter (15 cards)

A stand-in until the Ways have card lists. Every approach appears twice, so any character can try anything, and the deck lasts about a day of play.

| # | Card | Approach | Value | Edge | Copies |
|---|---|---|---|---|---|
| 1 | Shoulder It | ✊ Might | 2 | – | 1 |
| 2 | Brace and Hold | ✊ Might | 1 | Edge: you don't fall or get pushed this scene. | 1 |
| 3 | Quick Feet | 🌀 Agility | 2 | – | 1 |
| 4 | Soft Landing | 🌀 Agility | 1 | Edge: ignore the first 2 damage from a fall this scene. | 1 |
| 5 | Out of Sight | 🌑 Shadow | 2 | – | 1 |
| 6 | Light Fingers | 🌑 Shadow | 1 | Edge: you know where the valuables are kept. | 1 |
| 7 | Sharp Eyes | 👁 Wits | 2 | Edge: ask the GM one yes/no question about the scene. | 1 |
| 8 | Read the Room | 👁 Wits | 1 | Edge: the GM names who in the scene is lying. | 1 |
| 9 | I've Read of This | 📜 Lore | 2 | – | 1 |
| 10 | Field Dressing | 📜 Lore | 1 | Edge: an ally heals 1 Health. | 1 |
| 11 | Honeyed Words | 👑 Presence | 2 | – | 1 |
| 12 | Hold Their Eye | 👑 Presence | 1 | Edge: one NPC's attention is on you until the end of the scene. | 1 |
| 13 | Inspiration | any | 1 | Edge: draw 1 skill card. | 2 |

That's **14**. Add **one card at value 3** in your Way's main approach to finish the deck:

| Way | Add |
|---|---|
| **Way of Strength** | ✊ Might 3 or 🌀 Agility 3 |
| **Way of Shade** | 🌑 Shadow 3 or 🌀 Agility 3 |
| **Way of Mind** | 📜 Lore 3 or 👑 Presence 3 |

Your **background** then adds its 2 skill cards on top, giving a 17-card deck at first level.

> **Passive senses:** this deck's best Wits card is Sharp Eyes at 2, so a starter character's passive score is **4** — they reliably notice Easy things and miss Normal ones. Taking a Wits 3 card from a Way or background raises it to 5. See *Passive senses* in the skill rules.

---

## Items

> **The full catalogue is [equipment.md](equipment.md)** — sixty-five items: weapons by the world
> document's fifteen specialities, four rungs of armour, matchlock firearms, the ten tools, the
> consumables and the magic items. What follows is the **playtest set**: the nine a paper test fight
> needs.


| Item | Fits | Tags | kg | Value | Strike | Cast | Defend | Use |
|---|---|---|---|---|---|---|---|---|
| Longsword | 1 hand, Back | Heavy, Melee | 2 | 15 g | 3 dmg | – | 1 | – |
| Dagger | 1 hand, Belt | Light, Melee, Thrown | 0 | 2 g | 2 dmg (range 3 thrown) | – | – | – |
| Shortbow | 2 hands, Back | Ranged | 1 | 25 g | 2 dmg, range 6 | – | – | – |
| Staff of Healing | 2 hands, Back | Arcane, Melee | 2 | – | 1 dmg | ✚ Heal 3, range 2 | 1 | – |
| Fire Wand | 1 hand, Belt | Arcane | 0 | – | – | 2 dmg, ✸ Blast 1, range 4 | – | – |
| Wooden Shield | 1 hand, Back | Shield | 3 | 10 g | 1 dmg | – | 2 | – |
| Leather Armor | Body | Armor | 5 | 20 g | – | – | – | Armor 1 (always on) |
| Healing Potion | Belt, 1 hand | Consumable | 0 | 50 g | – | – | – | Heal 4, then discard item |
| Smoke Bomb | Belt, 1 hand | Consumable | 0 | 40 g | – | – | – | You become Invisible (1) |

**Fits** lists every slot an item will go in; where there is more than one, you choose when you put
it on (core-rules §4). A potion on your **belt** is free to hang and free to swap, so the potion
you brought is the potion you can actually drink; held in a **hand** it is a Use with no Ready at
all, at the price of a hand you are not fighting with. Leather Armor fits one slot and so is never
asked about, which is the rule doing its job.

A blade or a shield slings on your **back** for a Ready, and comes off it for nothing — so what you
sling before the fight is a free swap waiting for you in the middle of one. While it hangs there it
is carried, not held: no Strike, no Defend, no bonus. The back takes one thing.

A full warrior kit — longsword, shield, leather armor, a potion — comes to **10 kg** against a 40 kg
limit. The limit is not a constraint on how you equip a character; it is a constraint on what you
carry *out*. See *Carrying* in the core rules.

### Tools (skill lines)

Tools work like weapons: the card says what you try, the tool says how well. An **untrained** user gets at most **+1** from any of these; training comes from backgrounds and the Way trees.

| Item | Slot | kg | Value | Group | Skill line |
|---|---|---|---|---|---|
| Lockpicks | Belt | 0 | 25 g | Tool | 🌑 Shadow +2 (locks and mechanisms) |
| Climbing Rope | Pack | 3 | 5 g | Tool | ✊ Might / 🌀 Agility +1 (climbing, and nobody falls alone) |
| Holy Symbol | 1 hand | 0 | 10 g | Power | 📜 Lore +1 (religion, undead) |
| Fine Clothes | Body | 2 | 30 g | Station | 👑 Presence +1 (nobles and merchants) |
| Healer's Kit | Pack | 2 | 20 g | Tool | 📜 Lore +2 (treating wounds; removes 1 Wound on a Normal 5) |
| Gaming Set | Pack | 1 | 5 g | Station | 👑 Presence +1 (soldiers, taverns, gamblers) |
| Hunting Traps | Pack | 4 | 15 g | Tool | 👁 Wits +1 (tracking and trapping animals) |
| Lantern | 1 hand | 2 | 5 g | Tool | 👁 Wits +1 (anything you need to see in the dark) |

Every tool here carries a **bonus group** (core-rules §5), so a character can benefit from one Tool
bonus, one Station bonus and one Power bonus on the same check, but never two of the same kind.

Pack items aren't equipped, so pulling one out is free in a quiet scene but may cost time inside a challenge.

### Items the rules already ask for

Nine items were not enough to cover what the rest of the rules had been written against. Each of
these was **named somewhere before it existed**, which is the whole reason it is here.

| Item | Fits | Tags | kg | Value | Line | Asked for by |
|---|---|---|---|---|---|---|
| **Heavy Armor** | Body | Armor | 12 | 60 g | Armor 3 (always on) · blocks ⚡ Sidestep | core-rules §10's **own example** of a blocked icon |
| **Arquebus** | 2 hands, Back | Ranged, Heavy | 4 | 90 g | 5 dmg, range 8 — needs a ⇄ Ready to reload **after every shot** | the Musketeer, who *"begins every combat already loaded"* |
| **Antidote** | Belt, 1 hand | Consumable | 0 | 35 g | Use: ⛓ **Shake Off 2**, Poisoned only | conditions.md §9.1, which calls it *"the item form"* |
| **Flask of Ink** | Belt, 1 hand | Consumable, Thrown | 0 | 20 g | Use: ✸ Blast 1 at range 3 — ends **Invisible** in it | way-cards §3.6: *"the item version is cheaper and should exist"* |
| **Flask of Oil** | Belt, 1 hand | Consumable, Thrown | 0 | 10 g | Use: one target is **Off-Balance (1)**, no save | the same note |
| **Repair Kit** | Pack | Tool | 3 | 30 g | 📜 Lore +2 on **repairs** — the tool a Repair action wants | core-rules §8: *"Repair is an action, taken in play: a Lore check with the right tools"* |
| **Cleansing Draught** | Belt, 1 hand | Consumable | 0 | 150 g | Use: remove **1 Taint** that is not bound | core-rules §8: *"a cure: priest magic, a rare potion or a special item"* |
| **The Kit** | Pack | Tool | 3 | — | 🌑 Shadow +2, and every **Hard** physical obstacle counts as Normal | the Burglar's Signature, which **is** this item (way-cards §2.2) |

**The Arquebus is the one that needed a rule rather than a number.** *Reload* is not a new verb: it is
a ⇄ **Ready**, which the game already has and which four of the sixteen starter cards carry. So a
musketeer's turn is shoot-then-Ready, shoot-then-Ready, and the Musketeer node's *Loaded Before the
Bell* buys them the **first** shot free — one turn of tempo, bought before the fight, which is exactly
the **Preparation** axis that node is filed under.

**The Kit was already a Signature and not an item.** way-cards §2.2 prints it as *"Item slate, weight
3, which you may never put down"* — a node whose whole reward is a piece of gear, which nothing in the
item list contained.

**Heavy Armor is the oldest of these.** core-rules §10 has used it as its example of an item drawback
blocking an icon since the icon rules were written, and there was no heavy armor in the game. At 12 kg
it is also the first item that makes **Burdened** a live concern for a 40 kg limit once a shield and a
pack are on.

---

### NPC gear

Tuned separately from player gear (see *NPC gear and the armor rule* in the core rules).

| Item | Slot | Tags | kg | Strike | Defend |
|---|---|---|---|---|---|
| Goblin Spear | 1 hand, Back | Melee | 2 | 3 dmg | – |
| Goblin Shortbow | 2 hands, Back | Ranged | 1 | 3 dmg, range 6 | – |

---

## Features

Passive features are simply true; an **active** one is Drained when used and comes back on its
recharge (see *Active abilities and recharge* in the core rules).

| Feature | Effect |
|---|---|
| **Strong** | +1 damage on Strike with *Heavy* items. |
| **Good Aim** | +2 range on *Ranged* and *Thrown* items. |
| **Quick** | Hand size +1. |
| **Tough** | +4 max Health. |
| **Arcane Focus** | +1 to all *Cast* values. |
| **Steady** | **Drain:** you don't become Dazed. *Recharge: combat.* |
| **Alert** | You draw with advantage on initiative. |

---

## NPC deck – Goblin (6 cards)

| Card | Effect |
|---|---|
| Stab & Scurry | Strike, then Move 2 |
| Rush | Move 3, then Strike |
| Swarm | Move 2. Strike +1 if another goblin is next to the target |
| Cower | Move 3 away from the nearest enemy |
| Dirty Trick | Strike. Target is Dazed (1) |
| Throw Rock | Strike at range 4 (1 dmg, ignores item) |

**Goblin stats:** Health 5, Armor 0, equipped: Goblin Spear *or* Goblin Shortbow.
**Tactics:** Pack Tactics, Cowardly (spear goblins only — see *Cowardly needs rewriting* in the core rules). **Target priority:** Weakest.

### Goblin encounters (tested against one starter Warrior)

| Encounter | Difficulty | Simulated win rate |
|---|---|---|
| 3 goblins with spears | Easy | 98.9% |
| 4 goblins with spears | Moderate | 90.6% |
| 5 goblins with spears | Hard | 67.5% |
| 4 goblins, 2 spears + 2 bows | **Deadly** | **40.6%** |

> **[CORRECTED 2026-10-30, twice]** These read **99.4 / 93.2 / 75.9 / 64.6** until this morning,
> when the flat-2 Catch Breath change turned out never to have been re-run and the Deadly row was
> **23 points** stale (bisected to `c419043`). They then read **99.0 / 88.8 / 64.6 / 41.5**, and
> those were right for a simulator that was missing a rule: **Sidestep** is printed on *Advance* and
> had no behaviour anywhere, so every figure this project ever published was measured with one of
> the starter deck's four reactions inert. Implementing it is worth **+1.5** against four spears and
> **+3.6** against five ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §10), and
> these rows are the **arrival** reading of core-rules §11 — the looser one is worth a point or two
> more and is not what "arriving is answered" means.
>
> Each row is now a **five-seed mean** at 4000 fights — 20,000 fights a row — with a spread of
> ±0.2 / 0.3 / 0.6 / 0.7, because a single seed at 4000 carries ±1.6 at two sigma and this project
> has twice published differences that were not there.

**A mixed group is a tier harder than a uniform one of the same size**, and the margin widened again
when Sidestep started firing: four goblins with two bows (40.6%) are harder than **five** with spears
(67.5%), a gap of twenty-seven points. Sidestep widened it — it answers an enemy that closes, and the
mixed group's whole threat is the one that does not.

The reason a mixed group is harder is narrower than first written: it **punishes immobility** — the
spears are not there to deal damage, they are there to stop the hero reaching the bows, which is why
four bows alone are *less* dangerous than two bows and two spears
([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §6). Build hard encounters by mixing
ranges, not by adding bodies.

> These rates are for a **single** starter Warrior. They are a yardstick for tuning, not a party difficulty table; party play is untested (see [../sim/analysis-2026-10-27.md](../sim/analysis-2026-10-27.md)).

> **[RESOLVED]** This note used to end *"a real warrior will carry more weapons and items, which gives
> the Ready cards a purpose"* — and until 30 October nothing had ever tested that, so the four Ready
> cards were inert in every number this project published. They are not any more: a **Shortbow slung
> on the back** is worth **+15.2 points** against the Deadly encounter and **−6.9** against five
> spears, because against melee you waste halves swapping. The kit you bring is a real decision, and
> the **back** slot is what makes it one ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §8).
