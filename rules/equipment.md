# Equipment (Draft 0.1)

The full catalogue. [starter-cards.md](starter-cards.md) holds the **playtest set** — the nine items a
paper test fight needs — and this holds everything else, the way
[conditions.md](conditions.md) holds the conditions core-rules §7 only summarises.

The rules for slots, weight, Ready and bonus groups are core-rules §4 and §5. This document is the
content written against them.

---

## 1. The standard

### 1.1 What an item is priced in

| | Paid in |
|---|---|
| **A weapon** | hands, weight, and the Ready it may cost to bring to bear |
| **Armour** | **weight**, and nothing else — which is why the ladder is short |
| **A worn item** | the slot, and there is exactly one of most slots |
| **A consumable** | coin, and the fact that it is gone |
| **A magic item** | a **bonus group** (core-rules §5), so two of a kind never stack |

### 1.2 Armour is a cliff edge, so the ladder is four rungs and no more

Armour is subtracted from *every* hit, which makes it the strongest thing in the game and the
hardest to price. That is why this list runs **1 to 4** and buys the difference with **kilograms**
rather than coin:

| | Armour | kg | A 40 kg limit means |
|---|---|---|---|
| **Leather** | 1 | 5 | nothing; wear it and forget it |
| **Mail Shirt** | 2 | 9 | a shield and a pack and you are thinking about it |
| **Brigandine** | 3 | 12 | almost a third of it. **Heavy Armour** (core-rules §10), so no ⚡ Sidestep, which is a rule rather than the price |
| **Plate** | 4 | 20 | half your allowance, and **Burdened** is one bad decision away. No ⚡ Sidestep either |

> **Armour's real cost is Burdened, not coin.** Over the limit you are Slowed, and mobility is the
> most valuable thing in the game — worth 29.5 points of win rate against a mixed group
> ([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §6). So **Plate is a bet that
> nothing will out-range you**, and it is the Ironclad's bet in particular, whose Signature *wants*
> to be Overloaded.

**[MEASURED]** All four rungs have now been run, and the ladder is right to stop at four but not for
the reason first written ([analysis §§11–13](../sim/analysis-2026-10-30.md)):

- **One point of armour is worth up to 48.5 points of win rate** — Leather to Mail against a mixed
  group. That is more than mobility (29.5) and six times a damage rung (7.4). **Armour is the
  strongest single axis this project has measured**, and nine kilograms is a cheap way to buy it.
- **The cliff is at the point where armour equals the enemy's Strike.** A goblin strikes for 3, and
  what reaches you is the fate deck's top end:

  | Armour | Faces that land | Of twenty | For |
  |---|---|---|---|
  | **1** (Leather) | &minus;1 and up | **18** | 1 to 5 |
  | **3** (Brigandine) | +1, +2, Critical | **6** | 1 to 3 |
  | **4** (Plate) | +2, Critical | **2** | 1 or 2 |

  > **[CORRECTED 2026-11-08] This said *at armour 3 the only thing that lands is a +2 or a Critical
  > — two cards in twenty*, and that is rung **4**'s figure written against rung 3.** At armour 3
  > the four +1s land as well, so **six** cards in twenty get through, for 1 to 3. One rung off is
  > the difference between *hard to hurt* and *almost impossible to hurt*, and it is the sentence
  > that made rung 4 read as invulnerable &mdash; which it is not, quite: 2 in 20 still land.

  Every published encounter is **99.5% or better by Brigandine**, which means **rungs 3 and 4 are
  priced for monsters the simulator has not been given yet.** A GM should read them as *a different
  enemy roster*, not as a better coat, and the old corollary stands: when heroes reach armour,
  retire the trash mob rather than fielding more of it.
  - **[CORRECTED 2026-11-08] Those monsters are written.** The roster holds **36 attacks of Strike 5
    or more** out of 82, the hardest is **8** (dragon jaws), and **22 of them ignore armour** — a
    Smash Beetle's Tail Club is 7 and ignores 2, so Plate's four stops two of it. The claim was true
    of the four published *encounters*, which are all goblin groups, and the simulator runs those
    because they are what it was built for. **The ladder is waiting on the simulator's roster, not
    the game's.** **[MEASURED 2026-12-13]** It has two of them now, and the top rungs are the
    dearest: see *Rungs 3 and 4 have an opponent now* below.

- **The Heavy Armour drawback is free, which is a fault.** Plate wins 100.0% with the ⚡ Sidestep block
  and 100.0% without it, because at armour 4 nothing can hurt you and so you never needed to dodge.
  **A drawback that bites only when the item is weak is not a price** — it costs Brigandine something
  and Plate nothing, which is backwards. (It is at least *charged* now: the engine reads it off a
  field rather than off the sentence on the card.)

  > **[MEASURED 2026-11-08] A Move penalty was the obvious second attempt, and it is the same
  > mistake.** 2500 fights a cell. What a &minus;1 on every Move value costs Plate, against enemies
  > sorted by how hard they hit:
  >
  > | Enemy | Strike | What the Move penalty costs Plate |
  > |---|---|---|
  > | 5 spears | 3 | **+0.1** |
  > | 2 spear 2 bow | 3 | &minus;0.3 |
  > | 2 brutes | 6 | &minus;0.5 |
  > | 1 ogre | 12 | **&minus;3.5** |
  >
  > It costs **nothing** against everything Plate is meant to shrug off, and most against the one
  > enemy Plate is already losing to (39.7%). That is not merely weak, it is **inverted**: a price
  > should bite hardest when the item is doing its job, and this bites hardest when the item has
  > already failed. Sidestep is free at rung 4 because you never needed to dodge; a Move penalty is
  > free at rung 4 because when nothing can hurt you, time is free. Two drawbacks, one shape.
  >
  > **Doubling it changes nothing, and the rounds column says where it went.** Against the published
  > encounters, 3000 fights a cell:
  >
  > | | win rate | rounds a fight |
  > |---|---|---|
  > | **Plate** | 100.0 | 10.3 |
  > | **Plate &minus;1 Move** | 99.9 | 12.2 |
  > | **Plate &minus;2 Move** | 99.9 | **13.2** |
  > | **Plate + 18 kg of loot** | **82.5** | 21.5 |
  >
  > A &minus;2 on every Move value &mdash; which would turn the starter deck's Move 1, 2 and 3 into
  > 1, 1 and 1 &mdash; costs **a tenth of a point** of win rate and three extra rounds. **The
  > penalty is paid in fight length, not in losses.** That is the whole finding in one line: a Move
  > penalty on an invulnerable figure buys the enemy time it has no way to spend.
  >
  > The last row is the control, and it is the price that works: eighteen kilograms of loot costs
  > **&minus;17.4**, which is a hundred and seventy times what a &minus;1 Move costs and thirty-five
  > times a &minus;2. **The drawback this coat already has is its weight**, and it is the only one of
  > the three that the fight cannot refuse to charge.
  >
  > **And the rung turns out not to need pricing at all.** What Plate buys over Brigandine, by the
  > same runs: **+0.7** and **+0.2** against goblins, **+7.1** against brutes, **+10.2** against the
  > ogre. Against the published encounters, eight more kilograms buys about half a point of win
  > rate — and eight kilograms is eight kilograms of loot you cannot carry, out of forty. **Plate is
  > a bad buy against goblins and a good one against things that out-strike Brigandine**, which is
  > exactly what the top rung of a ladder should be. The cliff is at **3**, not 4, and the
  > overpowered coat is Brigandine at 140 gold and twelve kilos.
  >
  > **[MEASURED 2026-11-08] A Critical that ignores armour is the one candidate that works, and it
  > is not a new card.** 2500 fights a cell. What changes if a Critical still doubles and the
  > doubled figure then ignores armour:
  >
  > | Armour | Win rate today | With a piercing Critical | HP left on a win, today &rarr; after |
  > |---|---|---|---|
  > | **1** Leather | 66.9 | 62.3 | 7.4 &rarr; 7.4 |
  > | **2** Mail | 90.5 | 82.7 | 8.4 &rarr; 8.2 |
  > | **3** Brigandine | 99.2 | 92.9 | 9.8 &rarr; 8.9 |
  > | **4** Plate | 99.9 | 96.5 | 11.2 &rarr; **9.7** |
  >
  > **Read the last column, not the first.** The complaint this answers is not *Plate wins too
  > often*, it is *a fight where one side cannot be hurt is not a fight* &mdash; and the health
  > column is the only thing measured here that gets steeper as the rung rises: **0.0, 0.2, 0.9,
  > 1.5**. Plate still wins 96.5%, which is correct, and it now pays nearly two Health to do it.
  >
  > The win-rate column does the opposite, and it is worth saying so plainly: the loss peaks at
  > **Mail** (&minus;7.8, and &minus;11.1 against archers) and is smallest at Plate. That is because
  > Plate has slack &mdash; eleven Health left over &mdash; and Mail has none. **A rung-2 character
  > feels this most in losses and a rung-4 character in health**, which is the honest summary.
  >
  > **And it is the Critical's own job.** Section 5's order already makes a Critical *"frightening to
  > a defended target"* because doubling happens before Block is subtracted &mdash; armour is simply
  > the one defence that beats it, since doubling a Strike of 3 against armour 4 leaves 2. So this
  > is not a new rule so much as the existing one reaching the rung that was flattening it. No new
  > card, no change to a twenty-card deck, and the fiction is the oldest one there is: a critical
  > hit finds the gap in the plate.
  >
  > **[MEASURED 2026-11-08] And if it were changed, the choice of face matters.** Against five
  > spears, 2500 fights a cell:
  >
  > | Armour | today | the +2 pierces | the Critical pierces | both |
  > |---|---|---|---|---|
  > | **1** Leather | 66.9 | 63.3 | 62.3 | 61.4 |
  > | **2** Mail | 90.5 | 86.2 | 82.7 | 78.0 |
  > | **3** Brigandine | 99.2 | 97.4 | 92.9 | 89.1 |
  > | **4** Plate | 99.9 | 99.6 | 96.5 | 93.2 |
  >
  > Keeping the Critical pure and giving the rider to the one **+2** is the gentler half of the
  > change — Plate 99.6% rather than 96.5% — and it leaves the Critical as the damage-doubler the
  > rules describe.
  >
  > **And the Wounds column is the sharpest number in this whole section.** Wounds taken a fight:
  >
  > | Armour | today | +2 pierces | Critical pierces |
  > |---|---|---|---|
  > | **1** Leather | 0.32 | 0.42 | 0.43 |
  > | **2** Mail | 0.07 | 0.18 | 0.36 |
  > | **4** Plate | **0.00** | 0.07 | 0.25 |
  >
  > **Plate takes no Wounds at all** — not one in 2500 fights — because a Wound needs 5 past armour
  > and nothing in the published roster can produce 5 past four points. That is the complaint
  > *a fight where one side cannot be hurt is not a fight* stated as a number, and it is a better
  > statement of it than any win rate: the hero is not merely winning, they are leaving with
  > nothing to carry out of the fight.
  >
  > **The second half of the proposal does not pay.** Making a Critical ignore **Block** as well
  > measures at 96.5 &rarr; 96.6 against Plate &mdash; nothing &mdash; while costing Leather and
  > Mail another 0.5 and 2.3 points. Block is a reaction a player spends, and the players who spend
  > it are the ones with no armour, so an unblockable Critical taxes exactly the wrong people. It is
  > the inverted shape a third time.
  >
  > **[ANSWERED 2026-11-08] None of it, because the answer belongs on an action card and is already
  > built.** `ignoresArmour`, `ignoresBlock` and `ignoresCover` are fields on a **card step**
  > (data/cards.mjs), all three read by the resolver, and `ignores: N` is a fourth. That is the
  > right home for three reasons the fate deck cannot meet:
  >
  > 1. **A fate card is a lottery and an action card is a decision.** Finding bare flesh and
  >    feinting past a shield are things a fighter does *on purpose*; a 1-in-20 face cannot be
  >    aimed at the one armoured enemy on the board.
  > 2. **The fate deck is a universal resolver** — drawn for attacks, checks, saving throws, heals,
  >    initiative and the injury draw — and every face it has means something on all of them: a
  >    Miss does nothing, a Critical doubles, a Wild asks the table. *Ignores armour* means nothing
  >    on a Lore check, so such a face would be a **blank on most draws**, which is worse than a 0.
  > 3. Twenty is load-bearing, and two more cards would dilute the Miss and the Critical from one
  >    in twenty to one in twenty-two — weakening the two faces the whole swing is built on.
  >
  > **So the gap is content, not mechanism**, and it is a thin seam: **one** card sets
  > `ignoresArmour` (*Blood Price*), **two** set `ignoresBlock` (*Measure*, *Open the Vein*), one
  > sets `ignoresCover`, and one sets `ignores: N` — *Heavy Swing*, in the starter Warrior deck, at
  > 2. Writing more of them is cheap, aimed, and costs the fate deck nothing.
  >
  > **[RULED 2026-12-13]** Which careers get an answer to armour: every Way has one, and they
  > differ. **Strength breaks it** (*Heavy Swing*, ignores 2). **Shade goes around it**: *Find the
  > Seam* ignores it, *Half-Hilt* ignores 2, *Between the Plates* goes through against a Marked
  > target. **Mind ignores it** on five spells. **Faith carries a mace**: the Mace ignores 1, the Warhammer
  > 2 and the crossbows 1&ndash;2. Faith gets no card for it; the gear is its answer. The
  > counts in the paragraph above are from before the Shade cards were written.

  > **[RULED 2026-12-13] The Critical does not change.** Armour answers stay aimed, on cards and
  > weapons, as the 2026-11-08 answer put them; Plate taking no Wounds from a Critical is what Plate
  > is for. The reasoning that was weighed: the Critical is the most-drawn card in the game and it
  > cuts both
  > ways &mdash; players crit monsters too, and 22 of the roster's attacks already ignore armour, so
  > the roster is the other half of this question.
  >
  > And the other option this document already offered: **stop calling the
  > Sidestep ban a cost.** The weight is the price, it is the largest number on this page, and it is
  > the one that prices rung 4 correctly without anybody adding a number. The two are not
  > alternatives: the ban stops claiming to be a price either way, and a piercing Critical is about
  > whether the fight is a fight rather than about what the coat costs.
- **The weight is the whole cost, and it is the largest number on this page.** Plate alone is free
  (100.0%); Plate and 18 kg of loot is **31.4%**, and the control proves it is the kilograms rather
  than the coat — Mail burdened to the same 43 kg collapses further still, to **7.2%**. Burdened
  halves a printed Move, and the starter deck's Moves are 1, 2 and 3, so **halving turns a Move 1
  into a Move 0.**

> **So the real price of Plate is eleven kilograms of carrying capacity.** Mail leaves 26 kg before
> Burdened; Plate leaves 15. Which ties this ladder straight to §10.2: **a party that means to carry
> treasure out cannot wear Plate in.** And Plate does cushion the fall it causes — burdened at Plate
> is 31.4% where burdened at Mail is 7.2% — so it is a real decision rather than a trap.

### 1.3 Firearms exist to answer armour

The one historical fact worth a rule: a crossbow bolt and a lead ball do not care about plate the way
a sword does.

| | Ignores |
|---|---|
| **Crossbows** | 1 armour |
| **Firearms** | **2 armour** |

Which prices the whole firearm line: they hit hardest, they ignore most, and **every shot costs a
⇄ Ready to reload.** That is not a new verb — it is the one four of the sixteen starter cards already
carry, and a simulated slung weapon showed what the Ready economy is worth
([analysis §8](../sim/analysis-2026-10-30.md)).

**[MEASURED] This is the best-confirmed claim on the page** ([analysis §15](../sim/analysis-2026-10-30.md)).
Against five enemies identical in everything but what they are wearing:

| Against armour 3 | Win rate |
|---|---|
| Longsword and shield | **0.8%** |
| Longbow | 2.1% |
| Crossbow | 2.4% |
| Heavy Crossbow | 34.6% |
| **Arquebus** | **46.5%** |

**An arquebus wins the fights a longsword loses 99 times in 100.** Armour at 3 switches off every
melee weapon and every bow in the catalogue; the arquebus barely notices, losing four points of win
rate from unarmoured spears to armoured ones, which is what `ignores 2` means in play.

> **[FIXED] None of it worked in the game until now.** `resolve.mjs` subtracted the whole of a
> target's armour and read nothing from the verb, so **`ignores N armor` was prose on eight items and
> did nothing.** That settles §12's open question: as text it is not a rule, it is a promise. It is
> a field now, taken off **armour and never off Block** — a bolt finds a gap in plate, it does not
> get past a raised shield — and the validator holds the field and the printed text to each other.

---

## 2. Melee weapons

One line per speciality the world document names — *sword, two-handed, polearm, dagger, unarmed,
formation, blunt, gladiator, berserker, cavalry* (`worldinfo/Firma.md`, *Specialization — Way of
Strength*). The list is **derived from that chapter rather than invented**, which is the same
discipline the magic schools' prices got.

| Weapon | Fits | Tags | Hands | kg | Value | Strike | For |
|---|---|---|---|---|---|---|---|
| **Dagger** | 1 hand, Belt | Light, Melee, Thrown, Brace | 1 | 0 | 2 g | 2 (adjacent, or range 3 thrown) | dagger specialists |
| **Arming Sword** | 1 hand, Back | Medium, Melee | 1 | 1 | 12 g | 3 | sword specialists |
| **Longsword** | 1 hand, Back | Heavy, Melee | 1 | 2 | 15 g | 3 | sword specialists |
| **Greatsword** | 2 hands, Back | Heavy, Melee | 2 | 3 | 40 g | **5** | two-handed specialists |
| **Great Axe** | 2 hands, Back | Heavy, Melee | 2 | 4 | 30 g | **5** | berserkers |
| **Mace** | 1 hand, Belt | Heavy, Melee | 1 | 2 | 10 g | 3, **ignores 1 armour** | blunt-weapon specialists |
| **Warhammer** | 1 hand, Back | Heavy, Melee | 1 | 3 | 25 g | 3, **ignores 2 armour** | blunt-weapon specialists |
| **Spear** | 1 hand, Back | Medium, Melee, Thrown | 1 | 2 | 8 g | 3 (adjacent, or range 3 thrown) | formation |
| **Halberd** | 2 hands, Back | Heavy, Melee | 2 | 3 | 35 g | 4, **reach 2** | polearm specialists |
| **Pike** | 2 hands | Heavy, Melee | 2 | 4 | 20 g | 3, **reach 3** from **2** — useless adjacent | formation specialists |
| **Lance** | 1 hand | Heavy, Melee | 1 | 3 | 30 g | **5** — **needs a mount** | cavalry |
| **Trident** | 1 hand, Back | Medium, Melee | 1 | 2 | 18 g | 3, **reach 2** | gladiators |
| **Net** | Belt, 1 hand | Light, Thrown | 1 | 1 | 5 g | — · range 3: **Grappled (1)**, save Might 3 or Agility 4 | gladiators |
| **Parrying Dagger** | 1 hand, Belt | Light, Melee | 1 | 0 | 8 g | 1 · **Defend 1** | duellists |
| **Bare hands** | — | Light, Melee | 0 | 0 | — | 0 (1 with *Bare-Knuckle*) | unarmed specialists |

**Every weapon carries a weight tag: Light, Medium or Heavy.**  **[RULED 2026-12-27]** An extended
group reads them (core-rules §5), so a weapon without one would slip past a rule that prohibits
Medium and Heavy; the validator holds every item with a Strike line to exactly one.
**A thrown weapon leaves your hand** (core-rules §4, *Ammunition*), hit or miss, and a Ready takes
it back up, unless it is a **Brace**: the Dagger and the Balanced Dagger are one of several, so
they throw and stay. The Spear and the Net go. The **Trident**
is Medium, as the Spear is. The **Parrying Dagger** is the Light weapon with a Defend line, so
*Two Blades* has a Parry to read: weaker than a Dagger in the Strike, and not thrown.

**Reach is what a polearm sells, and it has a field of its own now — it did not before.** This
paragraph used to say the rules already had the field, and they did not: `range` was carrying both
*reach* and *thrown range*, which is why a Halberd was quietly treated as a ranged weapon by the
engine (§12). A melee weapon with **reach 2 or 3** strikes from behind the front rank, which is what
*formation* means and what the Infantry and Vax tactics are built around (way-cards §2.5). **The Pike pays for it honestly** — it is
*useless* against an adjacent enemy, so a pikeman wants somebody in front of them, which is the whole
of a formation.

**Bare hands are on the list because three things already read them**: Asceticism's *Empty Hand* and
*Nothing to Carry*, and the Street Fighter's *The Alley*, which all reward holding nothing. **Strike
0**: a fist does what the fate card does and nothing more. The Street Fighter's *Bare-Knuckle* makes
it 1, and that is the floor those three are measured against.

---

## 3. Bows and crossbows

| Weapon | Fits | Tags | Hands | kg | Value | Strike |
|---|---|---|---|---|---|---|
| **Shortbow** | 2 hands, Back | Medium, Ranged | 2 | 1 | 25 g | 2, range 6 |
| **Longbow** | 2 hands, Back | Heavy, Ranged | 2 | 2 | 50 g | 3, range 10 |
| **Crossbow** | 2 hands, Back | Medium, Ranged | 2 | 3 | 60 g | 4, range 8, **ignores 1 armour** — ⇄ Ready to reload |
| **Heavy Crossbow** | 2 hands | Heavy, Ranged | 2 | 5 | 120 g | **5**, range 10, **ignores 1 armour** — ⇄ Ready to reload |

**The longbow is the one that does not reload**, and that is its whole argument against a crossbow
that hits harder: a bow fires every turn, a crossbow fires every other turn. Against five goblins the
bow wins; against one armoured knight the crossbow does.

**[MEASURED] True, and conditional on a feature this page never mentioned**
([analysis §14](../sim/analysis-2026-10-30.md)). Expected damage **a turn**, reload included:

| at target armour 2 / 4 | With ✊ Strong | Without it |
|---|---|---|
| **Longbow** | 2.10 / 0.50 | 1.15 / 0.15 |
| **Crossbow** | 1.53 / 0.60 | 1.53 / 0.60 |

> **The Crossbow is a weapon for a character who is not Strong.** For somebody who is, it does not
> overtake the longbow until the target wears **Plate**, and then by a tenth of a point; without
> Strong the crossover comes forward to **armour 2** and by armour 4 the crossbow does four times the
> work.

The cause is that **`Heavy` gates Strong's +1**, and a longbow is Heavy for its draw weight while a
crossbow — the weapon a weak person can actually use, which was historically the point of one — is
not. **[RULED 2026-12-12]** That is intended rather than an accident: a longbow takes strength to
draw. Heavy stays one tag, and the Sidestep ban it once also carried is now a field (§12).

**But an arithmetic crossover is not a playable difference.** Against five enemies in Brigandine the
longbow wins **2.1%** and the crossbow **2.4%** — and without Strong, **0.0%** against 2.5%. The
crossing is real and it happens between *hopeless* and *nearly hopeless*: the weapon that actually
answers armour is the **Heavy Crossbow** (34.6%), and the answer is a **firearm** (§1.3).

**And the longbow is a longsword with range 10.** Both are Heavy Strike 3, so they do identical
damage at every armour value, and the only thing the bow gives up is the shield. Against five spears
that trade is worth **+22.9 points** (90.1% against 67.2%), and taking Strong away *widens* it to
+24.9 — so the cause is **reach, not the tag.** It is the clearest overpowered line measured so
far.

---

## 4. Firearms

Matchlocks. Loud, slow, and the reason plate stopped being worth its weight. **Nobody sells one** —
§10.7 has the only source there is.

| Weapon | Fits | Tags | Hands | kg | Value | Strike |
|---|---|---|---|---|---|---|
| **Matchlock Pistol** | 1 hand, Belt | Medium, Ranged | 1 | 1 | 70 g | 3, range 4, **ignores 2 armour** — ⇄ Ready to reload |
| **Arquebus** | 2 hands, Back | Heavy, Ranged | 2 | 4 | 90 g | **5**, range 8, **ignores 2 armour** — ⇄ Ready to reload |
| **Matchlock Musket** | 2 hands | Heavy, Ranged | 2 | 5 | 150 g | **6**, range 12, **ignores 2 armour** — ⇄ Ready to reload |
| **Culverin** | *not carried* | Heavy, Ranged | 2 | 180 | 900 g | **6**, ✸ Blast 2, range 16, **ignores 2 armour** — two ⇄ Readies to reload |

**The pistol is the one that changes a turn rather than a fight.** One hand, so it goes beside a
sword — and a Musketeer who fires their arquebus, draws the pistol and fires that is two shots before
a single reload, which is what a brace of pistols was actually for.

**The Culverin is not an item you carry, it is a position you take.** 180 kg: it is emplaced before
the fight and the GM can take it from you. **[BUILT 2026-12-29]** Emplaced means its weight never
counts toward your carry, and **your Move is 0 while it is in your hands**: you crew it or you leave
it. Two Readies reload it, one at a time. Its Blast does not care whose side you are on.

---

## 5. Armour, shields and helms

| Item | Slot | Tags | kg | Value | Line |
|---|---|---|---|---|---|
| **Leather Armour** | Body | Armour, Light | 5 | 20 g | Armour 1 |
| **Mail Shirt** | Body | Armour, Medium | 9 | 70 g | Armour 1 · **Block 1, first attack** |
| **Brigandine** | Body | Armour, Heavy | 12 | 140 g | Armour 2 · **Block 1, first attack** · blocks ⚡ Sidestep |
| **Plate** | Body | Armour, Heavy | 20 | 400 g | Armour 2 · **Block 2, first attack** · blocks ⚡ Sidestep |
| **Buckler** | 1 hand, Belt | Shield, Light | 1 | 6 g | Defend 1 |
| **Wooden Shield** | 1 hand, Back | Shield, Medium | 3 | 10 g | Strike 1 · Defend 2 |
| **Kite Shield** | 1 hand, Back | Shield, Medium | 4 | 24 g | Defend 2 · **Defend 3 against Ranged** |
| **Tower Shield** | 1 hand | Shield, Heavy | 8 | 45 g | Defend 3 · your Move is **halved** while it is in hand |
| **Light Helm** | Head | Armour | 1 | 15 g | Armour 1 |
| **Great Helm** | Head | Armour, Heavy | 3 | 40 g | Armour 2 · **disadvantage** on 👁 Wits checks |

> **[RULED 2026-12-29] Body armour is split into Armour and a first-attack Block.** Armour is always
> on. The **Block** meets the **first attack** of each round: it is up when the fight starts and
> again at the start of each of your turns, and the first attack that reaches you spends it. It is
> tied to no Defend and costs no half. It is your own Block, so **Off-Balance keeps it out of a
> hit** (and it is still there for the next one), and a blow that goes round Block goes round it.
> The first blow meets all of the plate; the rest meet its Armour.
>
> **[RULED 2026-12-29] Ink and body armour do not add: the higher counts.** The armour Tattoo Magic
> grants (*Graven Shield*, *Graven Armour*, *The Whole Skin*) is worn in the skin, and plate over it
> was armour on armour, past every Strike in the bestiary. Wear plate over Graven Armour and the 3
> counts, not 5. Helms, potions and the Ironclad still add.

> **[RULED 2026-12-28] Body armour has a class: light, medium or heavy**, the three tags a weapon
> already carries. Leather is light, Mail Shirt and Proofed Mail are medium, Brigandine and Plate
> are heavy, and heavy is the class that blocks Sidestep. A helm carries no class, because the class
> is the body's. The Eternal Spirit's vow allows light body armour only; a piece with no class, made
> before there was one, is read by its Armour, as the vow was read before.

> **[ENGINE] Armour now sums from every worn slot, not just the body.** Until this document the
> actor summed `equippedSlot === "body"` only, so a helmet contributed nothing whatever it said. The
> filter is `worn` now, which is a property the slot list already carried — so **head, cloak, neck,
> fingers and feet can all carry armour**, and five slots that had no item at all have a reason to
> exist.

> **[RULED 2026-12-27] Every shield has a class too**: light, medium or heavy, the same three tags.
> The Buckler is light, the Wooden, Kite and Goblin Shields are medium, and the Tower Shield is
> heavy. Three shields carried no class at all, so a rule that asked a shield's weight skipped them.
> *Bulwark* still pairs any two shields that are not heavy.

**The Tower Shield is the honest one.** Defend 3 is the best in the game and it halves your Move,
which costs 29.5 points of win rate's worth of mobility in the fight where mobility matters
([analysis §6](../sim/analysis-2026-10-30.md)). It is a wall for a man who has decided not to go
anywhere — the Guardian's shield, and nobody else's.

---

## 6. Worn items — the five empty slots

**Five worn slots existed with nothing to put in them**: cloak, head, neck, fingers, feet. All five
have had icons since the icon set was chosen. These are the mundane entries; §9 has the enchanted
ones.

| Item | Slot | kg | Value | Line | Group |
|---|---|---|---|---|---|
| **Travelling Cloak** | Cloak | 2 | 8 g | 🌑 Shadow +1 outdoors, and you are dry | Tool |
| **Fine Clothes** | Body | 2 | 30 g | 👑 Presence +1 with nobles and merchants | Station |
| **Signet Ring** | Fingers | 0 | 60 g | 👑 Presence +1 where your house is known | Station |
| **Guest Token of Echterhof** | Neck | 0 | 25 g | 👑 Presence +1 inside Echterhof — and **Cursed** if you take it off | Station |
| **Pilgrim's Token** | Neck | 0 | 3 g | 📜 Lore +1 on matters of one named faith | Power |
| **Marching Boots** | Feet | 1 | 12 g | Difficult ground costs you 1 instead of 2 | Make |

**Three of the five are Station**, which is the bonus group nothing had used before: a cloak, good
clothes and a ring do not make you better at fighting, they make you somebody. That is what the
group is for and it is why they do not compete with a Tool.

---

## 7. Tools and kit

**[RULED 2026-12-25] Any item with an approach line can help a check, a stage or a save**, and it
helps through its **bonus group**: one item per group for the whole attempt, adding what it prints.
The card says what you try; the item says how well. An item helps while it is in use — worn, held or
on the belt — or, if it lives in the pack, while you carry it.

- **A line that names no situation** (*Might +1*) applies wherever its approach does, so the tray
  adds the best one of each group for you. Take it out if it does not belong.
- **A line that names a situation** (*Shadow +1, locks and mechanisms*) is yours to add from the
  Items deck, because only the table knows whether this is a lock. The GM decides whether it fits.
- **A helper's item** counts only in a group the lead has left empty.

| Item | Slot | kg | Value | Group | Skill line |
|---|---|---|---|---|---|
| **Lockpicks** | Belt | 0 | 25 g | Tool | 🌑 Shadow +1 (locks and mechanisms) |
| **Climbing Rope** | Pack | 3 | 5 g | Tool | ✊ Might +1 (climbing, and nobody falls alone) |
| **Healer's Kit** | Pack | 2 | 20 g | Tool | +1 to Lore or Agility while treating a Wound (Lore 4 or Agility 4; removes 1 Wound) |
| **Repair Kit** | Pack | 3 | 30 g | Tool | 📜 Lore +1 on **repairs**, and Wits while repairing |
<!-- [2026-11-09] This line, the Smith's Hammer below it, The Mended Seam and two backgrounds all
     promised a repair for months while Corrode had no inverse at all -- the ritual's own `needs`
     line said so out loud. `resolveRepair` exists now, and `resolveRepairCheck` is the Lore check
     core-rules 8 names: Critical 2 points back, Success 1, Partial a wasted night. Blunt, the
     weapon twin of Corrode, is cleared by the same routines. -->
| **Hunting Traps** | Pack | 4 | 15 g | Tool | 👁 Wits +1 (tracking and trapping animals) |
| **Smith's Tools** | Pack | 8 | 30 g | Tool | ✊ Might +1 (smith-work) &mdash; issued by *The Forge* (§10.6) |
| **Jeweller's Loupe** | Belt | 0 | 40 g | Tool | 👁 Wits +1 (jewellery and settings) &mdash; issued by *The Setting* (§10.6) |
| **Lantern** | 1 hand | 2 | 5 g | Tool | 👁 Wits +1 in the dark. Bright light to 2 squares and dim light to 4. |
| **The Kit** | Pack | 3 | — | Tool | 🌑 Shadow +2 (overcoming physical obstacles); the difficulties stay the same |
| **Holy Symbol** | 1 hand | 0 | 10 g | Power | 📜 Lore +1 (religion, undead) |
| **Gaming Set** | Pack | 1 | 5 g | Station | 👑 Presence +1 (soldiers, taverns, gamblers) |
| **Smith's Hammer** | Pack | 2 | 18 g | Tool | 📜 Lore +1 (**metalwork**) |

**A lit Lantern** clears ordinary **shadowed** ground within its light. Walls block the light,
and magical darkness such as *The Borrowed Dark* overrides it. In Foundry, equip the Lantern and
select **Light** or **Douse** in the Items tray. Its light follows your token while it is in hand.

**The Kit is the Burglar's Signature**, printed in way-cards §2.2 as an item and absent from every
item list until now.

---

### 7.1 Standards

A standard is not magic and not expensive, because **leadership is not a school**. What it costs is
a **hand** — the hands slot is two deep, so carrying one means no two-handed weapon and no shield
beside a sword.

| Item | Slot | kg | Value | What it does |
|---|---|---|---|---|
| **Company Standard** | 1 hand | 4 | 120 g | Every **ally within 2** is **Rallied**: 🛡 Defend +1 |
| **Marshal's Field Colours** | 1 hand | 4 | 120 g | While held you have **The Marshal's Line**: **you and every ally within 1** are **Rallied**: 🛡 Defend +1 |

**One of these two puts a feature on your sheet and the other does not, and the difference is
not bookkeeping.** Ask whether the thing takes **you** in:

- The **Company Standard** leaves you out — *a standard is worth nothing to the man holding
  it* — so what reaches the people around you is the **pole's** doing, and the rule lives on
  the item.
- **Regensburg's colours** rally you along with them, because a Marshal stands in the line. That
  makes it a fact about **you**, so raising them puts **The Marshal's Line** on your sheet where
  the whole table can read it — the same door the Ring of the Ox uses to make you **Strong**
  (§9.7). Put the pole down and the feature goes with it, and the aura with the feature.

The *Wolf Peak Censer* (§9.7) is the other kind: the coals do not care who is holding the
chain. Either way the thing stops when the object is put down, and either way nobody at the table
has to remember an aura that is not written somewhere they can see.

**The trade between them is the whole design.** The Company Standard reaches **2** and leaves the
bearer out — *a standard is worth nothing to the man holding it*. Regensburg's colours reach **1**
and take him in, because a Marshal stands in the line (worldinfo: the realm's only export is
companies of its cavalry, hired out).

**They do not stack, and nothing had to be written to stop them.** Both impose **Rallied**, and an
aura caps by the **condition's own key** rather than by a bonus group — so a figure carrying both has
wasted a hand. That is core-rules §5 doing its work through the condition instead of through the
item.

**An aura is not the same as a bonus printed on the item**, which is why the colours are an aura at
all: an aura gives the bearer the **condition** — it shows on the token, it reads as Rallied to the
whole table, it caps by that key, and it ends when the thing is dropped rather than when a sheet is
recomputed. A `Defend +1` field would have given the Marshal the number without the word.

## 8. Consumables

### 8.1 Thrown and field

| Item | Slot | kg | Value | Use |
|---|---|---|---|---|
| **Healing Potion** | Belt, 1 hand | 0 | 50 g | Heal 4, then discard |
| **Smoke Bomb** | Belt, 1 hand | 0 | 40 g | You become **Invisible (1)** |
| **Antidote** | Belt, 1 hand | 0 | 35 g | ⛓ **Shake Off 2**, Poisoned only |
| **Flask of Ink** | Belt, 1 hand | 0 | 20 g | ✸ Blast 1 at range 3: ends **Invisible** in it |
| **Flask of Oil** | Belt, 1 hand | 0 | 10 g | One target at range 3 is **Off-Balance (1)**, no save |
| **Cleansing Draught** | Belt, 1 hand | 0 | 150 g | Remove **1 Taint** that is not bound |
| **Firepot** | Belt, 1 hand | 1 | 45 g | ✸ Blast 1 at range 3: **Burning 1 (2)** |
| **Caltrops** | Pack | 2 | 12 g | A **3×3** block up to 2 squares ahead becomes **difficult ground** for the fight, and anyone moving in it takes **1**, save Agility 3 or Shadow 4 |
| **Striker Pot** | Belt, 1 hand | 1 | 55 g | Tread on it: **3** to everyone in the **3×3**, and those squares burn for two rounds |
| **Choke Jar** | Belt, 1 hand | 1 | 70 g | Tread on it: **1** to everyone in the **3×3**, and those squares are **Poisoned 1** for three rounds |
| **Spike Board** | Pack | 3 | 30 g | **1×1.** A trap for **4**, and the trap deck says what it did |
| **Snare Line** | Belt, 1 hand | 1 | 25 g | **Three squares in front of you**, aimed by your facing. No damage; the first one in is **Grappled** on a failed save |
| **Hush Stone** | Pack | 2 | 90 g | Tread on it and everyone in the **3×3** around it is **Silenced** on a failed save |
| **Bear Trap** | Pack | 4 | 40 g | **1×1.** The first ankle into the square takes **2** and is **Grappled** on a failed save |
| **Burst Skin** | Belt, 1 hand | 1 | 15 g | The ground around you is **Wet** and **difficult** for two rounds. Wet puts out **Burning** |

#### Traps you can buy  **[BUILT 2026-12-03]**

**Placing a trap was one card and one Way.** *Set* is the Trapmaker's, and the engine's reason for
that was narrower than the design's: a step could carry a `ground` block, and only a **card** was
ever read for one. An item can be now, so these two sit on the shelf between a thrown Firepot and a
Shade's whole career — and the **Caltrops** finally do the thing they have printed since they
were written, which nothing in the engine had ever performed.

- **They are set where you stand, not thrown.** *Set* says *an adjacent square* and has to ask a
  person which one, because a square is a judgement about the map. A pot you put on the floor goes
  where your feet are, so it needs nobody — and the price is that you are standing in it until
  you move. Spend the move.
- **The square's condition is the square's, and no save avoids it.** You can throw yourself clear of
  a pot going off; you cannot dodge the floor you are standing on. The **damage** is what the saving
  throw answers (Agility 3 or Shadow 4, §core-rules 11), and *Burning* or *Poisoned* is what the
  ground is.
- **Fire goes off and gas sits.** The Striker Pot springs **once** and the square is clear; the
  Choke Jar **stays** a trap for the three rounds the wax holds. That is the same field the two
  Trapmaker's cards disagree about, and these two items use both halves of it.
- **Most of them do not draw from the trap deck.** A sprung trap draws a face when nothing else
  says what it does; these say so on their own slates, and two things speaking for one trap is how a
  cloud of gas ends up taking somebody's sword. The **Spike Board** is the exception and the proof:
  a plank of nails says nothing but a number, so the deck answers for it.

**What sets a trap off is not what it covers.**  **[BUILT 2026-12-04]** Two footprints, not one:
the **trigger** is the zone drawn on the map, and the **effect** is how far the going-off reaches
around whoever set it off.

| Item | Trigger | Effect | Springs | Thrown |
|---|---|---|---|---|
| **Caltrops** | 3×3 | 1×1 | every time anyone moves in it | **2** |
| **Spike Board** | 1×1 | 1×1 | once | **1** (shoved) |
| **Bear Trap** | 1×1 | 1×1 | once | — |
| **Snare Line** | 3×1, aimed by your facing | 1×1 | once | — |
| **Hush Stone** | 1×1 | 3×3 | once | **2** (slid) |
| **Striker Pot** | 1×1 | 3×3 | once | **2** |
| **Choke Jar** | 1×1 | 3×3 | once | **3** |
| **Burst Skin** | — (not a trap) | 3×3 of Wet | never | **2** |

**A throw goes along your facing, and the number is how many squares.**
**[BUILT 2026-12-04]** Turn the token, use the item, and it lands that far ahead — so caltrops
are scattered in front of you rather than around your own boots, and a jar goes into the doorway the
enemy is coming through.

- **The facing aims it, not a target.** Every other thrown thing in this game picks a **figure**: a
  Firepot is a Blast at range 3 centred on whoever you selected. The square a trap wants is the one
  **nobody is standing in yet**, which a target cannot name and a facing can. It is also how the
  Snare Line is already aimed, and turning a token costs nothing.
- **The range is a maximum, not a distance.** Nothing stops you putting one at your own feet.
- **Two of them will not be thrown, and that is the item rather than an omission.** A **Snare Line**
  is a bent sapling, a toggle and a loop pegged flat — it is rigged where it lies. A **Bear
  Trap** is four kilos of sprung steel with the jaws open, and it goes off when it lands.
- **What it costs is unchanged:** one Use card, and the item.

> **Everyone in the effect saves for themselves**, and one card is drawn for the whole going-off
> — the critical deck's rule about a Blast, said again. **Turn the token to aim a line.** And
> what a burst leaves behind is ordinary ground, on its own clock: the Choke Jar's three rounds are
> counted from the moment somebody treads on it.

**There are three ways a square can reach a figure, and each of these items is one of them.**

| | What it is | Saved against? | Items |
|---|---|---|---|
| **The square IS something** | gas, fire, a puddle | **No.** You cannot dodge the floor you stand on, and it is renewed every turn you stay | Striker Pot, Choke Jar, Burst Skin |
| **The trap CATCHES you** | a loop on an ankle, iron jaws, a prayer under a stone | **Yes.** Once, on a failed save, and never on a Partial | Snare Line, Bear Trap, Hush Stone |
| **Neither, so the deck says** | a board of nails | The **damage** is saved against; the face lands on a failure | Spike Board |

> **The middle row is why a snare is possible at all.** Written as the square's own condition it
> would close on everybody who walked past, whatever they drew, because no save avoids what a square
> *is* — and written as damage it would hold nobody. What a trap does *when it gets you* is a
> third thing, and it lands exactly where a drawn face's rider lands: after the damage, on a full
> failure.
>
> **The Hush Stone silences.** When it was written nothing — no card, no monster, no item — had
> ever applied **Silenced**, which also meant Tattoo Magic's own
> Tactic had never once mattered: *Nothing to Prepare* reads *you may Cast with both hands full,
> and Silenced does not stop you*, and there was nothing in the world to be stopped by.
>
> **And the Burst Skin makes the ground Wet**, which is the counter to the
> Striker Pot sitting three rows above it in the same list: Wet cancels Burning, so a skin burst
> over a burning square puts it out, and so does standing in the puddle while you are alight.

**Brewers make potions** (`worldinfo/Firma.md`), which is why this list is the Brewer craft's output
and why a potion is magic a party can simply buy.

**A consumable is the cheap answer to a condition, and that is deliberate** — but it is *coin*, so it
cannot be the only answer. [conditions.md](conditions.md) §10 records the open question: a potion that
removes any condition would make gold the counter to half the game's content, which is why the
Antidote is narrow and the Cleansing Draught costs 150 gold.

### 8.2 Potions — the Brewer's craft

*"Brewers make potions"* is one line of the world document and it is a whole craft. A potion is
**drunk**, which makes it magic that works on somebody who has no idea how it
works — you can pour one into an unconscious friend.

| Potion | Value | Use |
|---|---|---|
| **Tincture of the Clear Eye** | 30 g | ⛓ **Shake Off 1** on anything |
| **Potion of Stone** | 40 g | For the fight you cannot be **moved** — and your Move is **0** |
| **Brewer's Reserve** | 45 g | Your next ✦ Cast is **+2** |
| **Healing Potion** | 50 g | **Heal 4** |
| **Potion of the Hare** | 55 g | For the fight your Move values are **+2** |
| **Potion of the Bear** | 60 g | For the scene, **carry +20 kg** and ✊ Might **+2** |
| **Philtre of Borrowed Courage** | 65 g | For the fight you cannot be **Compelled** |
| **Potion of the Owl** | 70 g | For the fight **no square is shadowed** for you |
| **Draught of Borrowed Dawn** | 120 g | Regain one token and test cumulative [Toxicity](rituals-v0.4.md#borrowed-dawn). |
| **Draught of Second Breath** | 90 g | **Catch Breath** without spending your turn |
| **Potion of the Quick Hand** | 110 g | **Every reaction** you take for the rest of this round costs **no stamina** (the card is still spent) |
| **Potion of Iron Skin** | 120 g | For the fight, **armour +1** |
| **Greater Healing Potion** | 150 g | **Heal 8** |
| **Elixir of the Long Night** | 200 g | **+6 temporary Health.** It fades at your next rest |

**What the engine applies.** **[RULED 2026-12-25]** A potion's effect lands when it is drunk: the
heals and the Shake Offs at once, Second Breath as a free Catch Breath, and Stone, the Hare, Iron
Skin and Borrowed Courage for the fight, the Bear for the scene. A Shake Off with nothing to shake,
or a breath with nothing to catch, keeps the bottle. Brewer's Reserve, the Owl and the Elixir of the
Long Night are the GM's to apply, and chat says so. The bad bottles (§11) work the same way: Lead,
Mislaid Courage and the Hollow for the fight, the Loose Tongue and Borrowed Pain by the GM.

**Vessels are not potions**, though a Brewer's shop may stock them. Each holds one bound visitor
([rituals](rituals-v0.4.md#from-calling-to-release)). **[MOVED 2026-12-25]**

| Vessel | Value | Holds |
|---|---|---|
| **Lesser Vessel** | 100 g | Holds one Lesser visitor. Match any required form. |
| **Greater Vessel** | 350 g | Holds one visitor up to Greater. |
| **Exalted Vessel** | 1,000 g | Holds one visitor up to Exalted. |

**Potion of Stone is the cheap one that is also a decision**, and it is here to prove a potion need
not be a strict gain: immovable and immobile at once, which is magnificent on a bridge and suicidal
against archers — mobility being worth 29.5 points in exactly those fights
([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §6).

**Tincture of the Clear Eye costs 30 gold and that is deliberate.**
[conditions.md](conditions.md) §10 records the worry: *a potion that removes any condition would make
gold the counter to half the game's content*. **Shake Off 1** is the weakest rung there is, and
simulation put a dispel on an action card at **−2.1 points of win rate** (analysis §4) — so the cheap
generic answer is cheap precisely because it is nearly worthless, and the narrow ones (Antidote,
Cleansing Draught) cost more for doing more.

### 8.3 Magical ammunition

The rule is core-rules §4: **ordinary ammunition is not tracked, magical ammunition is, nocking it is
free, and it is gone whether the shot lands or misses.**

> **This is how an archer gets what a caster has.** A caster prepares spells and decides before the
> fight what they can do. An archer carries shafts and decides the same way — so this list is
> deliberately built out of **conditions**, which is the one place in the rules where coin buys one.

| Ammunition | Value | For | Does |
|---|---|---|---|
| **Blunt Head** | 20 g | bow, crossbow | The target is **Off-Balance (1)**. No save |
| **Bodkin Points** | 25 g | bow, crossbow | **Ignores 2 armour** |
| **Hollow Bolt** | 30 g | crossbow | Carries one **potion**. Whatever you hit drinks it; an **enemy** spits it out with Might 3 or Agility 4 |
| **Screaming Shaft** | 35 g | bow | **Dazed (1)**, save Presence 3 or Wits 4 |
| **Chalked Shaft** | 40 g | bow, crossbow | The target is **Marked (1)**. No save |
| **Moth-wing Fletching** | 40 g | bow | This shot **ignores cover** entirely |
| **Oil-wrapped Shaft** | 45 g | bow, crossbow | **Burning 1 (2)** |
| **Net Bolt** | 50 g | crossbow | **Grappled (1)**, save Might 3 or Agility 4 |
| **Whistling Shaft** | 55 g | bow | The target is **Compelled (1)** — at you |
| **Frost-dipped Bolt** | 60 g | crossbow | **Frozen 1 (1)** on a hit, or **Frozen 2 (1)** if the target is already Frozen |
| **Grapnel Bolt** | 70 g | crossbow | **You** are pulled to a square adjacent to the target |
| **Thunder-shot** | 80 g | **firearm only** | The shot is ✸ **Blast 1** on the target's square |
| **Silvered Head** | 90 g | bow, crossbow | You may target an **Invisible** enemy you have seen this fight |

**The Hollow Bolt is the best thing on this page** and it costs 30 gold: it turns every potion in §8.2
into a ranged attack, which means a party with an archer can deliver a Tincture of the Clear Eye to
an ally across the battlefield — or an Elixir of the Long Night, or a Potion of Stone to somebody who
did not ask for one. One item multiplied by thirteen. **[RULED 2026-12-29]** An enemy saves with
Might 3 or Agility 4 and spits it out, the dose spent either way: unsaved, a 20 g Draught of Lead
was a boss with no Move for the whole fight.

**The Grapnel Bolt moves the shooter, not the target.**
An archer who wants to be somewhere is usually an archer who wants to be somewhere *else*, so this is
the odd one: a bolt for closing, and the Acrobat and the Scout are the two who would want it.

**Thunder-shot is firearm-only and that is the point.** It gives a non-caster an **area**, and
core-rules §11 is explicit that Blast is the cheap kind — so an arquebus with a thunder-shot is how a
Musketeer answers a crowd.

**The *For* column is a field now, on both sides.** It was prose, which is the same disease
`ignores N armor` had and in a worse place — nothing in the game stopped a Silvered Head going down
a musket. A weapon names the one class it takes and a piece names every class it suits, which is
two fields and therefore two things that can drift, so the validator holds both of them to this
table. The eight ranged weapons a player can buy split **bow** (Shortbow, Longbow), **crossbow**
(Crossbow, Heavy Crossbow, Masterwork Crossbow) and **firearm** (Pistol, Arquebus, Musket) — and
the Goblin Shortbow is a bow, because an enemy archer's quiver is a thing a party can loot.

> **A piece of ammunition is a card's half, written as an item.** Nine of the thirteen are nothing
> but a **condition with a duration** — the same shape a card prints, landed by the same code — and
> that is why this list could be built out of conditions in the first place. The other four do
> something no step can say: the Bodkin is a number, the Grapnel moves the *shooter*, the Moth-wing
> cancels cover, and the Hollow Bolt delivers somebody else's Use line.

**The Hollow Bolt needs a second thing on your belt** — a potion within
reach to carry — and *both* are spent on the shot, which is 30 gold on top of whatever the potion
cost for the privilege of throwing it ten squares.

**The Silvered Head works.**
**[BUILT 2026-11-28]** It buys permission to target an enemy that **Invisible** protects, and
as of the ruling in [conditions.md](conditions.md) §1.1 Invisible really does stop a single
target — so the permission permits something. `resolveAttack` reads `seesInvisible` at
the line that makes the refusal, which means **no shot effect in the game is inert any more**.

> This paragraph used to read *The Silvered Head does nothing yet, and that is not this list's
> fault*, because Invisible handed out advantage instead of stopping a target and 90 gold was
> waiting on an open question. The alternative to answering it was repricing a piece whose text
> was already right; the question is answered and the text stands.

---

## 9. Magic items — three crafts, three groups

The world document names three makers and they divide cleanly, onto three **bonus groups** (§5) of
which two had nothing in them at all:

| Craft | Group | What it does |
|---|---|---|
| **Smiths** — *"exceptional weapons and armour"* | **Make** | a better number on a mundane thing. Not magic: excellence |
| **Jewellers** — *"magical jewellery"* | **Power** | helps you channel — casting, faith, focus |
| *true enchantment* | **Wonder** | something no mundane item can do at all |

**One item per group per action or check** (§5, §7), so a smith's sword and a smith's armour do not
stack with each other on the same roll, and a Wonder never competes with a Tool.

### 9.1 Smith-work — Make

| Item | Slot | kg | Value | Line |
|---|---|---|---|---|
| **Fine Longsword** | 1 hand, Back | 2 | 90 g | **Strike 4**, Defend 1 — the smith's edge is on the blade, not on whoever holds it |
| **Smith-forged Plate** | Body | 18 | 1200 g | Armour 2 · Block 2, first attack — and **2 kg lighter** than plate, which is the whole craft |
| **Masterwork Crossbow** | 2 hands, Back | 3 | 300 g | Strike 4, range 8, ignores 1 armour · **reloads on a free hand**, not a Ready |
| **Balanced Dagger** | 1 hand, Belt | 0 | 70 g | Strike 3, **adjacent, or range 5 thrown** — a smith's dagger throws further than anyone's arm |
| **Proofed Mail** | Body | 9 | 320 g | **Armour 2 · Block 1, first attack, at 9 kg** — brigandine's protection at mail's weight, and no Sidestep penalty |

**The masterwork crossbow is the best thing on this page and it is not magic**, which is the point of
the Make group: it buys back the **Ready**, and a crossbow that fires every turn is a different weapon
from one that fires every other turn (§3).

### 9.2 Jewellery — Power

| Item | Slot | kg | Value | Line |
|---|---|---|---|---|
| **Focus Pendant** | Neck | 0 | 400 g | **+1 to all ✦ Cast** values (Power) |
| **Ring of the Open Hand** | Fingers | 0 | 600 g | You may ✦ Cast without a free hand |
| **Reliquary Band** | Fingers | 0 | 350 g | **+1 slot** of formula strength you may prepare, on top of your slot limit |

**The Ring of the Open Hand answers a rule rather than a number**, which is the better kind of magic
item: core-rules §4 says a prepared spell needs a free hand, and this says otherwise — as the
Half-mage's and Tattoo Magic's tactics do, bought with coin instead of a node.

### 9.3 Wonders

The group that had nothing in it. **An active wonder is Drained when used and comes back on its
recharge** (§4), and core-rules §4 is explicit that **passive is dearer than active** — so the two
passive entries here cost three times what the active ones do.

| Item | Slot | kg | Value | Line | |
|---|---|---|---|---|---|
| **Cloak of the Grey** | Cloak | 1 | 500 g | **Drain:** become **Invisible (1)**. *Recharge: combat.* | active |
| **Amulet of the Mended Thread** | Neck | 0 | 800 g | **Drain:** when you would drop to 0 Health, drop to **1**. *Recharge: long rest.* | active |
| **Boots of the Long Step** | Feet | 1 | 450 g | **Drain:** teleport to any square you can see within 6. *Recharge: combat.* | active |
| **Helm of the Watchful** | Head | 2 | 1500 g | Armour 1, you are **never surprised**, and you are **Immune** to **Dazed** while you wear it, including the Dazed that Poisoned brings. | **passive** |
| **The Quenched Blade** | 1 hand, Back | 2 | 2000 g | Strike 3 · on a hit, **Burning 1 (1)**. | **passive** |

**The Amulet is The First's miracle for sale**, and it should cost what it costs: *What Does Not Die*
(way-cards §3.5) asks a priest for a spell slot **for ever** every time it saves them, and the amulet
asks for a long rest. 800 gold is the difference between a god's price and a jeweller's.

**The Helm of the Watchful is the most expensive thing here because it is passive**, and that is the
§4 rule doing its job: never surprised and never Dazed, every fight, with nothing to spend and nothing
to remember. Dazed costs its victim 4.0 points of win rate
([analysis §9](../sim/analysis-2026-10-30.md)), so an item that simply deletes it is worth more than
any Drain.

### 9.4 What makes loot various: one item per mechanic

A longer list of **+1 swords** is not variation. The generative question is *what in the game does
this item let you touch*, and the answer makes loot interesting for the same reason the magic schools
are interesting — it is about **access**, not numbers.

> **A magic item can hand a non-specialist somebody else's
> mechanic.** A tactic belongs to a node and cannot be found; an item can be. That is what makes a
> find worth being excited about.

**Two rules, and the first is the one that protects the Ways.**

**1. Loot may hand you somebody else's *mechanic*, never somebody's *Signature*.** *Marked* is a
mechanic, so an arrowhead that sets it is fine — the Shade's advantage over the finder is that they do
it every turn for free, where the arrowhead does it once a fight. But *"for you the Wound threshold is
4"* **is** the Executioner's Signature, so no item may say it. An item that prints a Signature retires
a node.

**2. The greater it is, the more it takes.** Minor and lesser items are free; a **relic** carries an
**obligation**, which is the same price every magic school pays and uses the machinery
[leveling.md](leveling.md) §4 already built. Relics take the loosest rung — *in text* — because a
sentence everybody at the table can read is enough when the item is the reason they can read it.

#### The coverage audit

Of the mechanics the rules contain, **fourteen had no item touching them at all** before this pass.
One each, so the next question is always *what is still uncovered*:

| Mechanic | Item | Tier |
|---|---|---|
| **Burn** | Tinker's Thimble | minor |
| **Spent** | Whetstone of the Last Edge | minor |
| **Rest tokens** | Pilgrim's Shoes | minor |
| **Foresee** | Cracked Spyglass | minor |
| **Carry** | Quartermaster's Belt | lesser |
| **Deck size** | Deep Pockets | lesser |
| **Block** | Gorget of the Turned Blade | lesser |
| **Initiative** | Hourglass Charm | lesser |
| **Openings — Marked** | Marked Arrowhead | lesser |
| **Openings — Judged** | Accuser's Ring | lesser |
| **Lift** | Beggar's Bowl | lesser |
| **High ground** | Cairn Stone | lesser |
| **Forced movement** | Hollow Boots | lesser |
| **Read N / the fate deck** | Gambler's Coin | lesser |
| **Wounds** | Surgeon's Pin | greater |
| **Taint** | Pact Iron | greater |
| **Corrode** | Reaver's Edge | greater |
| **Encumbrance** | Mantle of the Unburdened | greater |
| **Hand size** | Crown of the Quiet Mind | greater |

> **Brace was deliberately absent, and since 2026-12-11 there is no Brace.** It was universal and
> never blocked on purpose, so [specializations.md](specializations.md) withdrew it as a candidate
> lever for a *node*, and an item that Braced harder was the same mistake with a price tag. The
> principle outlives it: **a mechanic everyone has must not become anybody's identity**, bought or
> earned. The validator still checks that no item names it.

#### 9.5 Minor wonders — 50 to 150 gold

Small, situational, and the kind of thing a party actually finds. None of them changes a fight; each
changes one turn in it.

| Item | Slot | kg | Value | Line |
|---|---|---|---|---|
| **Whetstone of the Last Edge** | Pack | 1 | 60 g | **Drain:** one **Spent** card returns to your discard. *Recharge: long rest.* |
| **Tinker's Thimble** | Fingers | 0 | 80 g | ⤵ **Burn** costs you one card fewer, to a minimum of 1. |
| **Pilgrim's Shoes** | Feet | 1 | 900 g | One extra **rest token** on every long rest. |
| **Cracked Spyglass** | Pack | 1 | 150 g | **Foresee** one extra type at the start of a fight. |

**The Dreamwort Tin sits with the minor wonders at 90 gold** and charges for what it gives: 🌀 **Wits +1** on what the dream showed you, and **1 Taint** on the
first check after each rest. Marke's whole export is this flower (worldinfo), and the Dream
Guild has branches in every district — which is the access argument working the other way
round: the drug is everywhere, and what it costs is a card in your deck.

#### 9.6 Lesser wonders — 300 to 700 gold

One real effect each, and most of them **Drain** with a recharge, because core-rules §4 prices active
below passive.

| Item | Slot | kg | Value | Line |
|---|---|---|---|---|
| **Quartermaster's Belt** | Belt | 1 | 300 g | **Carry +15 kg.** |
| **Hollow Boots** | Feet | 1 | 350 g | **Drain:** **shove** an adjacent enemy 2 squares. *Recharge: combat.* |
| **Marked Arrowhead** | Belt | 0 | 350 g | **Drain:** one enemy you can see is **Marked (1)**. *Recharge: combat.* |
| **Deep Pockets** | Cloak | 1 | 150 g | Your carrying limit is **+8 kg**. |
| **Cairn Stone** | Pack | 4 | 450 g | Set it down. Its square is **high ground** for the rest of the fight. |
| **Gorget of the Turned Blade** | Neck | 1 | 450 g | **Drain:** ⚡ **Block 3** as a reaction. *Recharge: combat.* |
| **Accuser's Ring** | Fingers | 0 | 500 g | **Drain:** one enemy within 3 is **Judged (1)**. *Recharge: combat.* |
| **The Purple's Alembic** | Belt | 2 | 400 g | Every **long rest** it brews one dose of **Blade Venom**, unless you are already carrying one. |
| **Blood-Tax Seal** | Fingers | 0 | 450 g | ✦ **Cast +1.** The **first Cast of each fight** puts **1 Taint** in your deck. |
| **Aecht's Obol** | Belt | 0 | 500 g | When you **go down** you are **Blessed**. *Once per long rest.* |
| **Beggar's Bowl** | Pack | 1 | 500 g | **Drain:** ✋ **Lift** Blessed or Cursed from anyone adjacent. *Recharge: long rest.* |
| **Warden's Seal** | Fingers | 0 | 500 g | **+1 to all 🛡 Defend values** (Power). |
| **Wand of the Open Guard** | Hands | 1 | 500 g | One target at range 3 is **Off-Balance (1)**, no save. **Three charges**, back on a long rest. |
| **Hourglass Charm** | Neck | 0 | 550 g | **Drain:** swap your place in the initiative order with a willing ally. *Recharge: combat.* |
| **Cloak of Nettles** | Cloak | 1 | 600 g | When somebody attacks you, they are **Off-Balance (1)**, no save. **Twice a fight.** |
| **Gambler's Coin** | Fingers | 0 | 600 g | **Drain:** **Read 3** on your own fate deck. *Recharge: combat.* |
| **Chitin Gorget** | Neck | 2 | 650 g | When somebody attacks you, their weapon loses **1 Strike**. **Twice a fight.** |
| **The Club of Vax** | 1 hand | 3 | 700 g | Strike 3 · each swing **Marks** what you swung at, **hit or miss**. *Twice a fight.* |
| **Courier's Boots** | Feet | 1 | 650 g | While worn, **Light Feet** is in your action deck. |

**The Marked Arrowhead and the Accuser's Ring are the two that matter most for a party**, because an
**opening** is read by *everybody's* cards (core-rules §7). A party with no Shade and no priest could
not set one at all; now they can find one, once a fight, which is exactly the access a magic item
should sell.

**The Wand of the Open Guard is a Flask of Oil that does not run out**, and that comparison is its
price. The flask is 10 gold and gone; the wand is 500 and never gone, three times between nights.
The **Serpent's Tooth Ring** two tiers up (§9.7, 850 g) is the other side of the same bargain —
once a *fight*, at arm's length, for a worse condition — so the wand sits where it should: cheaper,
further away, and limited by the **day** rather than the fight. A party on its third fight before a
night's sleep will feel exactly which limit it bought.

**The Cloak of Nettles answers being attacked.** It spends nothing of yours at all. Twice a fight and not
every blow, because every blow is a different thing: a figure the party surrounds would otherwise
hand out six of these in a round. It is a *fight* limit rather than a day's, for the same reason the
standard's rallying is — a defensive answer that runs out for the day is one you spend the day
declining to use.

#### 9.7 Greater wonders — 800 to 2000 gold

| Item | Slot | kg | Value | Line |
|---|---|---|---|---|
| **Wolf Peak Censer** | 1 hand | 2 | 800 g | Every enemy **within 1** is **Slowed** while you hold it. |
| **Surgeon's Pin** | Neck | 0 | 900 g | **Drain:** remove one **Wound** from an ally. *Recharge: long rest.* |
| **Mantle of the Unburdened** | Cloak | 1 | 900 g | You are never **Burdened** or **Overloaded**, whatever you carry. |
| **Ring of the Ox** | Fingers | 0 | 900 g | While worn, you are **Strong**. |
| **Reaver's Edge** | 1 hand, Back | 2 | 1300 g | Strike 4 · on a **Critical**, ⚗ **Corrode 1**. |
| **Crown of the Quiet Mind** | Head | 1 | 1400 g | **Hand size +1.** |
| **The Questioning Sword** | 1 hand | 3 | 1500 g | Strike 3 · while held, **The Long Study** is in your approach deck. |
| **Pact Iron** | Fingers | 0 | 1600 g | **Drain:** one **Taint** card is set aside for the rest of the fight. *Recharge: long rest.* |
| **Staff of the Spoken Word** | 2 hands | 4 | 1800 g | While held: **Scorch** is in your book, unprepared, and **The Long Formula** is in your action deck. |
| **Sword of the Crowned** | 1 hand | 3 | 2000 g | Strike 4 · equip it and the **Crown of the Quiet Mind** is on your head, displacing whatever was there. |

**The Wolf Peak Censer is the first aura in the game that faces the other way.** The *Company
Standard* (§7.1) rallies the people standing with you; this slows the people standing next to
you, and the engine had no far side to that branch until this asked for one.

**Its aura is a property of the object.** Both standards lend their bearer a
**feature** instead — a rallying point is a man rather than a pole (§7.1) — and
nothing is lent here, because the coals do not care who is holding the chain. Put it down and the
smoke stops for the plainest reason in the rules: an item has to be **equipped** to do anything.

Both of them cost **a hand**, which is the whole price and a real one — the hands slot is two
deep, so either means no two-handed weapon and no shield beside a sword. The censer's reach is
**1**, so holding it means standing where the people it works on are standing, which is the most
dangerous square on the board. Slowed halves Move and does no damage
([conditions.md](conditions.md)): this is control, and an aura that dealt damage every round to
everything beside you would be a different and much larger item. Wolf Peak holds a volcano against
the Horde partly on smoke, and this is a hand's worth of that.

**Four of these lend you something rather than doing something**, which is the newest shape in the
chapter and the one worth reading twice. A Drain is *an item acts*; a lend is *you are briefly
somebody else* — while the Ring of the Ox is on your finger you have the **Strong** feature, with
everything that reads it, and it is gone the moment the ring is. The Boots in §9.6 and the Staff and
the Questioning Sword here are the same thing pointed at a card, a spell and a skill.

**A lend never duplicates what you already are.** A character who levelled into Strong gets nothing
from the Ring and, more to the point, **loses nothing when it comes off** — it never wrote the
provenance, so it has nothing to take back. That is the rule the mechanism is built on and the only
one a player needs to know.

**The Sword of the Crowned is priced against the crown it hands you.** The Crown of the Quiet Mind
is 1400 gold on the shelf two rows up; the sword is 2000 and gives you the crown, a Strike 4, and a
free head slot worth of trouble — it *displaces* whatever helm you were wearing, which is the price
nobody notices until they are wearing Plate and a helm. Six hundred gold for a Strike 4 and a slot
argument is the right side of fair.

**The Mantle is the counterpart to Plate**, and the pair is the best decision in the catalogue: Plate
buys 4 armour at 20 kg and makes **Burdened** one bad decision away (§1.2), and the Mantle removes the
risk for 900 gold. Together they are the Ironclad's build, bought rather than earned — except that the
Ironclad's Signature *wants* to be Overloaded, so the Mantle would **ruin** them.
Loot that is wrong for a build is as good a find as loot that is right.

#### 9.8 Relics — and what they take

Seven, and each carries an **obligation** the GM writes down and holds
([leveling.md](leveling.md) §4). They are not better than the greater wonders by much; they are
*different*, because they have a price, and that is what makes them worth naming.

| Relic | Slot | Value | Line | **Obligation** |
|---|---|---|---|---|
| **Sessyfyn's Tear** | Neck | 3000 g | **Drain:** any one fate draw on the field is drawn again. *Recharge: combat.* | A permanent **Miss** *and* a permanent **Critical** in your fate deck — the goddess's own price |
| **The Bog-Iron Edge** | 1 hand | 3400 g | Strike 3 · every Strike that lands eats **1 armour** off what it hit. | It is rusting too and will not be mended — the GM lowers its Strike by 1 at the end of every third fight you draw it in |
| **The Black Lantern** | 1 hand | 3500 g | Every square within 3 is **shadowed**, your enemies' squares included. | You may never carry any other light, ever |
| **The Rotted Edge** | 1 hand | 3800 g | Strike 3 · every Strike that lands puts **1 Taint** into what it hit. | The rot does not tell friend from foe — **1 Taint into your own deck** at the end of every fight you drew it in |
| **The Hungry Blade** | 1 hand, Back | 4000 g | Strike **5** · when it kills, heal **2**. | A **bound Taint** the first round each fight it does not kill |
| **The Pale Crown** | Head | 5000 g | **+2 spell slots**, on top of your slot limit. | You may never wear armour, and **nobody but you** may heal you |
| **The Sword of Saag et Haar** | 1 hand | 4200 g | Strike 4. It arrives **unknown**, with **two powers asleep** in it. | The necromancer king knows where it is, and has always known |

**The Rotted Edge puts Taint in somebody else's deck**, and the
obligation is what keeps that from being simply good: the rot comes back for you between fights
whether it did any work or not. Compare *The Hungry Blade* directly below it — that one punishes you
for carrying it **badly**, so it is free in the fights it was built for; the Edge charges the same
rent in every fight. One of them rewards a build and the other taxes a choice, and 200 gold apart is
about right for the difference.

**The Sword of Saag et Haar is a relic that arrives not knowing what it is**, so the GM reveals it
in pieces rather than hands it over whole: it is unidentified *and* carries two
sleeping powers, so there are three separate moments in it (§11.1, §9.12). The obligation is not a
cost you pay but a clock the GM holds.

**Sessyfyn's Tear charges the god's own obedience**, which is the right way to price a relic of hers:
way-cards §3.5 asks a priest of Sessyfyn for exactly that Miss and Critical, and the Tear asks it of
anybody. **The Black Lantern makes the battlefield worse for
everyone**, which is what a Shadow mage wants and nobody else does. And **The Hungry Blade punishes
you for carrying it badly** rather than for carrying it, which is the most interesting shape an
obligation can have: it is free in the fights it is built for.

#### 9.9 The conditions no item could inflict

The last coverage pass (§9.4) filled the **systems** — Burn, Spent, initiative, Lift. It left the
**conditions**: nine of them could be suffered and no item could cause one. These are the nine, and
every one is a **Drain** with a recharge, because an item that applies a condition every turn is a
specialization and not a thing you buy.

| Item | Slot | Value | Line |
|---|---|---|---|
| **Loose Cobble** | Pack | 300 g | Set it down. The first enemy to enter its square is **Off-Balance (1)** |
| **Drowned Bell** | Belt | 400 g | **Drain:** everything within 2 is **Wet (1)**. *Recharge: combat.* |
| **Hooked Gauntlet** | 1 hand | 600 g | **Drain:** an adjacent enemy is **Disarmed (1)**, save Might 3 or Agility 4. *Recharge: combat.* |
| **Thunderstone** | Pack | 650 g | **Drain:** one enemy within 3 is **Stunned (1)**, save Might 5 or Agility 6. *Recharge: combat.* |
| **Gag of the Nine** | Neck | 700 g | **Drain:** one enemy within 3 is **Silenced (1)**, save Lore 3 or Presence 4. *Recharge: combat.* |
| **Winter Cloak** | Cloak | 250 g | **Drain:** everything adjacent to you is **Slowed (1)**. *Recharge: combat.* |
| **Serpent's Tooth Ring** | Fingers | 850 g | **Drain:** one adjacent enemy is **Poisoned 1 (2)**. *Recharge: combat.* |

**Gag of the Nine is one to be careful with.** Silenced can empty a caster's turn, and only a
caster's (core-rules §7), so an item that hands it out for 700 gold is a
*specific* answer to enemy magic — which is good, and is why it is a Drain at range 3 rather than
something you do every round. A party that keeps meeting mages should be able to buy a gag; a party
that buys two should not get to silence everybody.

**Loose Cobble is not a Drain and is the cheapest thing here**, because it is a trap: you set it
down, somebody walks into it, and that is the whole item. It is the Trapmaker's *Set* without the
Trapmaker, which is the access rule (§9.4) working exactly as written — a mechanic, not a Signature.

#### 9.10 The systems still untouched

| Item | Slot | Value | Line |
|---|---|---|---|
| **Locked Casket** | Pack | 500 g | Holds one **secret**. Nobody but you may learn it, by any means |
| **Surveyor's Chain** | Pack | 600 g | In a challenge, your first **Progress** each scene is free |
| **Far-sight Monocle** | Head | 700 g | Your **Ranged** items' range is **doubled** |
| **Mnemonic Stone** | Fingers | 800 g | One extra **approach card** in your approach deck, of any approach you already have |
| **Vagrant's Charm** | Neck | 950 g | Catching your breath gives you one more Stamina |
| **Discriminating Wand** | 1 hand | 1100 g | Your ✸ **Blasts** count as ✵ **Aimed** |
| **The Scrivener's Knife** | Pack | 1200 g | **Drain:** **prune** one card from your action deck for the rest of the day. *Recharge: long rest.* |

**The Discriminating Wand is the most expensive thing that does no damage**, and core-rules §11 says why: *"Aimed
belongs on precise or discriminating magic, and should cost more — a higher-tier item, a
specialization, or a formula with a price attached."* This is that item, and it is 1100 gold because
the alternative is standing somewhere else.

**Vagrant's Charm answers running out.** **[RULED 2026-12-28]** Running low on Stamina is not
inflicted and cannot be resisted, and nothing else in the game answers it but a Catch Breath -- so the
Charm makes each breath buy one more.

**The Scrivener's Knife touches deck-building mid-campaign.** Simulation is
blunt about pruning: a 12-card deck pruned *well* matches a full 16 and pruned *badly* collapses to
45% ([leveling.md](leveling.md) §4). So an item that prunes on demand is worth 1200 gold and is also
a rope to hang yourself with.

#### 9.11 One more relic

| Relic | Slot | Value | Line | **Obligation** |
|---|---|---|---|---|
| **The Unquiet Quiver** | Back | 4500 g | Every arrow and bolt of **magical ammunition** you carry is **within reach**, and every one you fire returns to it when the fight ends. | It will not hold ordinary arrows, and you may carry **no other quiver** |

**It is the most expensive relic and it does nothing at all on its own**, which is what makes it
interesting: it is worth exactly as much as the ammunition you own (§8.3). A bare quiver is 4500 gold
of nothing; a quiver and a dozen silvered heads is an archer who never runs out of the right answer.
And the obligation is the sharpest in the catalogue — **no ordinary arrows** means that when the
magic runs out you are holding a stick.

#### 9.12 And one that is owed a death

| Relic | Slot | Value | Line | **Obligation** |
|---|---|---|---|---|
| **The Mourning Blade** | Hands, 1 hand | 3600 g | ⚔ **Strike 3**, 🛡 **Defend 1**. It arrives **unknown**, and it has **two powers asleep** in it. | It is owed a death it has not had, and it is patient |

**Its hidden power is a rule rather than a sentence**, which is the whole
reason the two kinds of secret were put on one list. *Who It Was For* is prose: the GM knows whose
funeral it was made for, and that is the GM's to spend. *The Second Mourning* is not — woken, the
blade lays **Cursed** on whoever it cuts, once a fight.

**Both arrive asleep and the mechanical one should be the second to wake.** Cursed has no duration
and is **lifted** rather than waited out ([conditions.md](conditions.md)), so a blade that hands it
out is a serious thing to put in a party's hands — which is why this is a relic with an obligation
rather than a wonder with a price. A GM who wakes it has given the table something to be careful
with, and that is the point of waking it at all.

#### 9.13 The two the critical deck had to itself

**⚗ Corrode and ⛏ Blunt existed on two faces and nowhere else in the game.** *The Armour Gives* eats a point
of armour, *The Weapon Gives* takes a point off a weapon, and for as long as both have existed the only
way to meet either was to be critically hit. Three items share them now, and the ladder between them
is the whole of the pricing:

| Item | Value | How often |
|---|---|---|
| **Reaver's Edge** (§9.7) | 1300 g | **on a critical** — the deck's own frequency |
| **Chitin Gorget** (§9.6) | 650 g | **twice a fight**, and only at whoever swung at you |
| **The Bog-Iron Edge** (§9.8) | relic | **every Strike that lands** |

**Reaver's Edge has printed its line since it was written and nothing did it.** That is worth saying
plainly: the sword promised *on a Critical, Corrode 1*, the critical deck did its own corroding, and
the two were never connected. The price does not change, because the printed rule was always the
claim a buyer was paying for.

**The Bog-Iron Edge is a relic for the reason The Rotted Edge is.** One Taint per landed Strike was
judged too large to price in gold and was given an **obligation** instead (§9.8); eating armour every
time you connect is the same size of thing, and it is answered the same way. Its own obligation is
that the rot is not finished — the blade is rusting too, and nothing mends it.

**The Chitin Gorget is the cheapest of the three because it cannot be aimed.** It spends nothing of
your turn and it answers only the figure who chose to swing at you, which makes it the defensive
mirror of a rider rather than a rider. It is also the first piece of gear in the catalogue **made out
of the Horde** — Chguuth is reinforced with chitin from dead critters, and a Smash Beetle's shoulder
plate is the thickest of it.

#### 9.14 Six places that had no object

**The catalogue named two proper nouns out of some seventy.** *Saag et Haar* had a sword and
*Sessyfyn* had a tear; every other enclave, god and cult in the world document was furniture. These
six are the ones whose own fiction already described a mechanism, so none of them needed inventing —
only writing down.

| Item | Where it comes from |
|---|---|
| **Blood-Tax Seal** | Hyrlock, whose blood tax pays for everyone else's wards |
| **Guest Token of Echterhof** | the Guest Law, which protects a guest and kills one who breaks a clause |
| **Dreamwort Tin** | Marke and the Dream Guild, whose whole export is the flower |
| **Aecht's Obol** | Saag et Haar's death goddess, and the coin you pay a ferryman |
| **The Purple's Alembic** | the Grey's poison-brewing sibling, and *The Purple Book* |
| **The Club of Vax** | the Amber District's war god, who has more followers than any other local god |

**Three of them charge a price, and the counter is what makes the price payable.** A Taint on every
Cast is a seal nobody wears; a Taint on the **first** Cast of the fight is a tax a caster weighs
against a +1. The Dreamwort Tin does the same once per rest, and the Club of Vax uses the same field
the other way round — twice a fight, as a limit on a benefit. One mechanism, both directions.

**The Purple's Alembic makes an item**, and it needs no counter
at all: a kit that hands over a vial refuses while you are still carrying one, so one alembic and one
night produce one dose and no more. The limit is the dedupe rule, not a number.

**The Club of Vax gets something out of a miss.** Most of this chapter asks whether the blow
landed; here a swing is a swing, and Marking what you swung at is access to
an **opening** that everybody's cards read (core-rules §7) rather than a number of its own.

**Aecht's Obol answers going down.** Blessed carries no duration — it is
lifted rather than waited out ([conditions.md](conditions.md)) — so it is one good draw at the moment
you fall and not a state you live in. Once a day, because a goddess who attended every fall would be
a healer.

## 10. Finding and buying

Nine sections of catalogue and, until now, no rule for how any of it reaches a party. This is that
rule, and it is shorter than the catalogue because most of it was decided elsewhere already.

### 10.1 Gold is not a reward, so a loot table hands out verbs

[leveling.md](leveling.md) §4 is firm about it: *"Gold is not a reward. A level is a permanent change
to who you are; coin is something you find and then spend."* That settles what a loot table can be,
because a table paying out money pays out the one thing the rules have already refused to treat as a
prize.

> **A loot table hands out verbs, not wealth.** It is §9.4's access rule pointed at the GM instead of
> at the designer: the question is never *how much* the party found, it is *what they can now do*.

The **Value** column in §§9.5–9.8 is there so the GM can tell a minor from a greater at a glance. It
is a yardstick, not an invitation to sell.

### 10.2 A fight yields what leaves; a place yields what stays

This is the whole rate control, and the catalogue turned out to be built for it:

> **A consumable is the only thing a GM can hand out after every fight, because it is the only thing
> that leaves again.**

**Fifty-four of the 195 items are consumed** — 19 potions, 13 pieces of ammunition, 7 poisons, 8 field
items. Nearly a third of the catalogue, and that is precisely the third that may be found often,
because next week it is gone and the party is back where they started. The hundred-odd that remain
are permanent and must therefore be rare.

| Source | Yields | How often |
|---|---|---|
| **A fight** | consumables, and the ordinary kit the enemy was using | every fight may; no fight must |
| **A place** | **one** permanent item, at the tier the place deserves (§10.3) | once per site worth naming |
| **A person** | whatever they will sell (§10.6) | whenever the party has coin |
| **A story** | a **relic** — nothing else ever does | once, and the table remembers it |

**Kills do not yield magic items.** A goblin carries a potion and the arrows in its quiver; a goblin
does not carry a Crown of the Quiet Mind. A permanent item belongs to the **site**, which is also how
the catalogue is written — the *Loose Cobble* "was part of a street once", the *Drowned Bell* "rings
wet", and neither is loot off a body.

**The rate is not a dial in this document.** A permanent item comes from a **discovery**, a place
the party finds on the road, so *how often* is **how often the GM puts a discovery in their way** —
a decision they were making anyway, and one this page should not take off them.

### 10.3 The tier a place deserves

Four difficulty bands exist ([starter-cards.md](starter-cards.md)) and four item tiers exist
(§§9.5–9.8). Four and four is too neat to be true, and it is not true:

| Band of the fight guarding it | Best permanent item present | Drawn from |
|---|---|---|
| **Easy** | none — consumables only | 54 |
| **Moderate** | **minor**, 50–150 g | 24 |
| **Hard** | **lesser**, 300–700 g | 36 |
| **Deadly** | **greater**, 800–2000 g | 20 |
| *(no band)* | **relic** | 9 |

> **A relic is found by a story and identified by a story.** §11.2 already refuses to let a check
> identify one — *"somebody has to know its story, which is a scene rather than a roll"* — and the
> same sentence settles where it came from. **There are five relics in the game.** A band that paid
> them out would spend the whole category in five fights, and every one carries an obligation the GM
> then holds for the rest of the campaign.

**The band sets the best thing present, not the quantity.** A fixed count per band makes a GM pad a
site with items it has no reason to hold; a ceiling lets them put one good thing in a small room.

### 10.4 The slot ladder is the cap, not the catalogue

The question behind "how much loot" is really *when is a character full*, and the answer is the
**slots**, not the bonus groups. Core-rules §5 is explicit that *"only bonus contributions are
grouped"*, so two wonders block each other only when both add a number to the same roll — a *Crown of
the Quiet Mind* (hand size) and a *Mantle of the Unburdened* (carry) never compete at all.

> **The group caps what an item adds. The slot caps how many items you wear.** A party does not run
> out of bonus groups; it runs out of fingers.

**Eighty permanent magic items are findable** — every item that carries a bonus group, less the
relics, the cursed and the unpriced pieces — and they are not spread evenly across the places a
character can put them:

| Slot | Items competing for it | Slots available |
|---|---|---|
| **Pack** | 15 | as many as you can carry |
| **Fingers** | 12 | **2** |
| **Hands** | 17 | 2, and a weapon wants one |
| **Neck** | 10 | **1** |
| **Cloak** / **Feet** / **Belt** / **Head** / **Body** | 6 / 5 / 9 / 3 / 3 | **1** each, the belt **2** |

So a character wears a handful of permanent items at once and a party a few dozen at most — against
the whole findable list. Which gives the honest campaign arithmetic, and it answers the thing that
started this catalogue:

> **The catalogue is not a list of what a party will own. It is the list of what they might have
> owned.** A long campaign spends part of it, so two parties walking the same adventures should
> finish carrying different things. That is where loot gets its variation — not from a longer list of
> swords, but from a list nobody finishes.

**Many items want your fingers**, so finding another ring is a real decision rather than an
addition. Nothing needs doing about
that; it is the shape working.

### 10.5 What arrives unknown

§11 says an unidentified item may be used. This says how often one turns up, and the rates are not
invented — they are **facts about the catalogue**, so the GM can read them off the content and the
validator can hold this page to it:

| | In the catalogue | Rate |
|---|---|---|
| **Cursed** | 8 of the 80 findable permanent magic items | **1 in 10** |
| **A bad potion** | 6 of the 19 potions | **32%** |
| **Arrives unidentified** | 16 of 195 items — the cursed items, the bad potions and the relics that arrive unknown | every one of them |

**One unidentified bottle in three is a bad one, and that is deliberately steep.** §11.5 explains
why: *Grey Water* costs 5 gold and does nothing, so the party cannot tell by looking and the cheapest
possibility is also the most likely. A gamble with no blank outcome is not a gamble — and a gamble
the party wins two times in three is not much of one either.

**A curse is not a tier. It is a substitution.** The GM takes the tier the site deserves and swaps
the item for the cursed one pretending to be it — which is why several are named after real
items (§11.3), and why **no cursed item has a price**: nobody sells one, so it has nothing to be
worth.

### 10.6 Who sells what

The world document names three crafts and nothing else — *"Brewers make potions. Smiths make
exceptional weapons and armour. Jewellers make magical jewellery"* (`worldinfo/Firma.md`,
*Non-magical specialities*) — and those three lines are the entire market, crossed with how big the
place is.

| | **Village** | **Town** | **City** | **District seat** |
|---|---|---|---|---|
| **Standard kit** (§§2–7) | repairs, and what a farmer owns | all of it | all of it | all of it |
| **Potions** (§8.2) | the two cheapest | all | all | all |
| **Poisons** (§11.6) | — | — | quietly | quietly |
| **Make** — smith-work (§9.1) | — | minor | all | all |
| **Power** — jewellery (§9.2) | — | — | yes | yes |
| **Wonder** (§9.3) | — | — | — | **never** (§10.8) |
| **Relic** (§9.8) | — | — | — | **never** |

**A jeweller is a city trade and a brewer is not**, and that falls out of the crafts rather than
being decided here: everything a village needs brewing is brewed in the village, and nobody in a
village has the custom to keep a jeweller fed. It also means **the Power group is the one a party has
to travel for**, where Make is the one they can commission at home.

**Commissioning is a crafting challenge, not a purchase.** [Make something](players-handbook.md#make-something)
already prices it — a check or a staged challenge the GM calls, each stage a day or a week, and
materials at half the price — so a party wanting a smith-work item they cannot find **has** a rule
for getting one, and it costs them days rather than only coin.

**And a character can be the craftsman.**  **[RULED 2026-12-13]** Two short branches off *The Guild
Floor* in Way of Mind hand over the training: *The Forge* (**smith-work**, the Make group) and *The
Setting* (**jewellery**, the Power group). With it you run the commission challenge yourself,
checked with Might or Lore for smith-work and Lore or Wits for jewellery, and you pay **half the
item's value in materials** and no craftsman's fee. *Proofing* and *A Steady Hand*, the node behind
each, are the expertise those checks want. Jewellery is still a city trade: the stones are bought
where a jeweller would buy them. Wonders and Relics are never made this way (§10.8).

### 10.7 Firearms have one source, and it is a church

§4 prices four firearms and never says where one comes from. The world document always has:

> Wolf Peak's "advanced technology in gunpowder and firearms helps. The materials for powder are
> inside the mountain: never-failing guano fields from bats and large sulphur deposits from the
> volcanism, while charcoal is harvested from fast-growing trees." Its priesthood "are rarely met
> outside the enclave."

**So a firearm is not a thing you buy, it is a thing you were given** — and the powder is the real
constraint rather than the gun:

- **Nobody sells a firearm outside Wolf Peak.** The table above has no row for one, on purpose.
- **Powder comes from the faith of the Fire or not at all**, which makes a Musketeer's ammunition a
  standing relationship with a church that does not travel, and a GM lever no other weapon family
  has.
- **It explains the Musketeer** (`worldinfo/Firma.md`, *Musketeers*): the specialization is where you
  were **trained**, not what you could afford.

That is the sharpest market rule on this page and none of it is new — it is the oldest thing in the
world document, finally written down where the prices are.

### 10.8 Selling, and why a Wonder needs a person

**A shop pays half.** Standard kit, Make and Power items have a maker, and therefore a market.

**A Wonder has no living maker, so it has no market.** That is what §9.3 means by singular, and §11.2
has already said *nobody reliably identifies one* — an item nobody can price is an item no shop will
take. So the answer is not a shop but a **Fence**:

> *Fence* — "know-how in valuing and moving stolen goods; the contact who buys"
> ([specializations.md](specializations.md), the Cutpurse's node)

**The Fence is the game's answer to "where do you sell a Wonder", and it was written before the
question existed.** Selling one is a downtime challenge run against a person, and skill-rules §6
already lists the twist it wants: *"a buyer shows unusual interest."* A party with no Fence is a party
that keeps what it finds, which is the better outcome anyway.

**A relic is never for sale in either direction**, because the obligation does not come off with the
item. Handing one to a buyer hands them a price they never agreed to pay.

---

## 11. Identified, unidentified, and cursed

### 11.1 An unidentified item may be used

> **You can swing an unmarked blade. You simply do not know what you are swinging.**

That is the whole rule, and it is what makes everything in this section work. An unidentified item
equips, holds, fires and drinks exactly as it would if you knew what it was; what you lack is the
**text**, and the sheet shows you what it *looks* like instead — *a plain ring*, *a dark bottle*, *an
unmarked sword*.

- **Mundane items are identified by default.** A sword needs no examining. Only something with a
  **bonus group** — Make, Power, Wonder — is ever worth the trouble.
- **The GM reads the real fields off the same slate.** There is one item, not two, and the player's
  side is hidden rather than absent.
- **Using it reveals what it does, not what it costs.** You find out a ring makes you faster the
  first time you move. You find out it will not come off when you try to take it off.

### 11.2 Identifying: the craft that made it is the craft that knows it

The world document names three makers, and they are the three answers
(`worldinfo/Firma.md`, *Non-magical specialities*):

| Who | Identifies |
|---|---|
| A **smith** | weapons, armour, anything of the **Make** group |
| A **brewer** | potions, poisons, anything drunk or applied |
| A **jeweller** | rings, amulets, anything of the **Power** group |
| **Nobody reliably** | a **Wonder**, and a **relic** never |

Failing that, or for a Wonder: a check in downtime the GM calls, at **Lore 4 or Wits 5** for a Make or Power
item and **Lore 6 or Wits 7** for a Wonder. A **relic** is not identified
by a check at all — somebody has to know its story, which is a scene rather than a roll.

**Divination identifies by asking.** *The Long Look* (way-cards §3.4) buys one true answer about the
next scene, and *"what is this?"* is a question. It costs three slots and a prophecy, which is the
right price for skipping the queue at the jeweller's.

### 11.3 A cursed item is an obligation you picked up

> **The curse is not a surprise mechanic. It is [leveling.md](leveling.md) §4's obligation, found
> rather than owed.**

Which means the rules for it already exist and need no additions:

- **It cannot be removed.** Not by taking it off, not by a rest, not by a level.
> **[CHANGED 2026-11-08] Two of the six said "lifted by a Cleansing" and now say "an Unbinding".**
> Once the categories of permanent harm were written (core-rules §8), a **Cleansing** is the ritual
> for **Corruption** — Taint gone past where a cure reaches — and a curse somebody laid on purpose
> is an **Unbinding**, which takes three stages and demands the curser's **name**. That name is
> the better story anyway: it turns taking a curse off into finding out who put it on.

- **The text names the one thing that lifts it** — and the price should be what the curse bought,
  the same rule a necromancer's bound Taint follows.
- **It binds in text**, the loosest rung, because an item everyone at the table can read the curse
  off *is* the enforcement.

**The best disguise for a cursed item is a real one**, and several below are built that way:
the *Ring of Open Hands* beside the genuine *Ring of the Open Hand*, the *Cloak of the Grey Road*
beside the *Cloak of the Grey*, the *Amulet of the Fed Thread* beside the *Amulet of the Mended
Thread*. A party that has heard of the good one is exactly the party that will put the bad one on.

### 11.4 The cursed items

| Item | Slot | Looks like | Does | **Curse** |
|---|---|---|---|---|
| **Blade of the Eager Hand** | 1 hand | an old sword, very sharp | **Strike 5** | You must ⚔ Strike the **nearest** living creature every turn, ally or not. *Lifted by:* an Unbinding |
| **Ring of Open Hands** | Fingers | a plain silver ring | You may ✦ Cast without a free hand | You may **never hold anything** in your other hand again. *Lifted by:* the jeweller who made it, who is dead |
| **Cloak of the Grey Road** | Cloak | a grey travelling cloak | **Drain:** **Invisible (1)**. *Recharge: combat* | Allies may not target you with **anything beneficial** either. *Lifted by:* a cure |
| **Boots of the Longer Step** | Feet | good boots, barely worn | Your Move values are **+2** | You may **never end your turn** in the square you began it in. *Lifted by:* walking a pilgrimage barefoot |
| **Amulet of the Fed Thread** | Neck | a knotted thread in amber | **Drain:** drop to **1** instead of 0. *Recharge: long rest* | Each time it saves you, **one ally takes 3 damage**. *Lifted by:* dying anyway |
| **Gauntlet of the Open Palm** | 1 hand | a fine plated gauntlet | **+1** to all 🛡 Defend | You may **not hold a weapon** in that hand. *Lifted by:* an Unbinding |
| **Sword of the Closed Hand** | 1 hand | a well-kept sword with a wrapped grip | **Strike 4** | **Cursed** while it is held, and it is always held: it will not come off and it will not leave you. *Lifted by:* an Unbinding |
| **Token of the Soot Club** | Neck | a lump of slag on a leather thong | ✊ **Might +1** | Baal Fagor takes his due: **1 Taint** into your deck on your **first turn of every fight**. *Lifted by:* a Cleansing |

**The Token of the Soot Club is the first curse the engine collects.** The six above it are prose a
GM holds — *you must Strike the nearest living creature*, *you may never end your turn where you
began it* — and that is the right shape for most of them, because what they forbid is a choice.
This one is a card taken out of your deck, so the engine can take it, and it takes it **once a
fight** rather than once a turn: one Taint per turn is five in a long fight, and nothing in the
catalogue charges anything like it (*The Rotted Edge* takes one a fight; *The Hungry Blade* one in
the round it fails to kill).

**Several are strictly good until they are not**, which is the honest way to write a
curse: *Boots of the Longer Step* really do give +2 Move, and a Trapmaker or an Artillerist — whose
whole tactic is standing still (way-cards §2.5) — has just bought a disaster. **A curse should punish
a build, not a player.**

**The Blade of the Eager Hand is the exception and it is the loud one.** Strike 5 is a greatsword in
one hand, and the price is that you cannot choose your target — which in a party is a betrayal
waiting for a bad initiative order, and alone is nearly free. **It is a wonderful weapon for somebody
fighting on their own**, which is the most interesting thing a curse can be.

### 11.5 Bad potions

An unidentified bottle is the oldest gamble there is. These are what it might be.

| Potion | Value | Looks like | Does |
|---|---|---|---|
| **Grey Water** | 5 g | any potion at all | **Nothing.** It is water |
| **Draught of Lead** | 20 g | Potion of Iron Skin | For the fight, your **Move is 0** |
| **Oil of Mislaid Courage** | 20 g | Philtre of Borrowed Courage | For the fight you may **play no reactions** |
| **Draught of the Hollow** | 25 g | Draught of Second Breath | For the fight your **hand size is 1 lower** |
| **Bottle of Borrowed Pain** | 30 g | Healing Potion | **Heal 4** — and take **4** when the fight ends |
| **Philtre of the Loose Tongue** | 15 g | Brewer's Reserve | You must **say what you intend** before each of your turns |

**Grey Water is the most important entry on this page.** It costs 5 gold, it does nothing, and it is
what makes every other unidentified bottle frightening — because the party cannot tell by looking,
and the cheapest possibility is also the most likely. **A gamble with no blank outcome is not a
gamble.**

**Bottle of Borrowed Pain is the one that is sometimes correct.** Heal 4 now and 4 at the end is a
loan, and a loan is a good deal in the fight you were about to lose.

### 11.6 Poisons

**Applying a poison is a ⇄ Ready** — the same verb a crossbow reloads with — and the next ⚔ Strike
that connects delivers it. One application, whether it lands or not.

**The engine takes that literally.** A vial is readied onto a blade exactly as a shaft is nocked
onto a bow: the same dialog, the same suitability rule, the same spending. *A piece readied onto a
weapon, spent on the swing whether or not it lands, that delivers a condition where it connects* is
one mechanism with two names, and this is the second name.

**The Mace and the Warhammer take no coating** — there is no edge or point to hold one. Eleven weapons
do: Longsword, Arming Sword, Greatsword, Dagger, Great Axe, Spear, Halberd, Pike, Lance,
Trident and the Parrying Dagger. That puts the coating on the versatile side of a trade the blunt weapons win elsewhere:
they pierce armour, and **no poison does**, so a vial never hands a sword the one thing a mace is
for.

> **Ammunition is how an archer buys a condition. Poison is how everybody else does** (§8.3). The
> two lists rhyme on purpose, and both cost coin rather than a node, which is the point: *a mechanic
> can be bought, a Signature cannot* (§9.4).

| Poison | Value | Delivers |
|---|---|---|
| **Blade Venom** | 40 g | **Poisoned 1 (2)**, save Might 3 or Agility 4 |
| **Drowsing Oil** | 50 g | **Dazed (2)**, save Might 3 or Agility 4 |
| **Weeping Resin** | 60 g | The target **cannot be healed** for 2 rounds. No save |
| **Serpent's Milk** | 70 g | **Poisoned 0 (2)** — no damage, two rounds without a secondary. No save |
| **Grave-cap Extract** | 90 g | **Poisoned 2 (2)**, save Might 5 or Agility 6 |
| **Assassin's Tincture** | 120 g | **Poisoned 1 (2)**, and it does not bite until the **start of their next turn**. No save |
| **Black Lotus** | 250 g | **Poisoned 3 (2)**, save Might 7 or Agility 8. Illegal in every district of Firma |

**Why a 40-gold flask is not better than the Poison school.** *Wither* is a strength-2 formula that
does what Blade Venom does — but the formula is **repeatable** and the flask is **one Strike**, and
the flask costs a Ready that the caster does not pay. That is the same relationship a Healing Potion
has to a healing spell, and it is why coin never retires a caster.

**Weeping Resin stops healing**, and against a party with a priest that is worth more than damage — which makes it the poison an enemy
assassin should be carrying, rather than one the players will often want.

It is also **the one the engine cannot keep**: there is no *cannot be healed* in the conditions
list, so the flask is readied and spent like the other six and the two rounds are the GM's to hold.
That is the same footing a ward's protection is on (§6), and the alternative — a condition invented
to carry one 60-gold flask — is a rules change rather than a repair.

**Assassin's Tincture pays for its lack of a save with a delay**, and the delay is the interesting
part: the target gets one clean turn, so a poisoner who uses it is betting on the fight lasting.

---

## 12. Open

- **Settled: the page is simulated, and finding the ladder's price needed a rule first.**
  The armour ladder and reload are both measured ([analysis §§11–15](../sim/analysis-2026-10-30.md)),
  and **`ignores N armor` is a field** rather than prose, which answers the question this section
  used to carry: as text it was not a rule, and the engine had been subtracting the whole of a
  target's armour while eight items promised otherwise.

  **The ladder could not be priced until ⚡ Sidestep existed.** Heavy Armour's drawback is the loss of
  Sidestep reactions (core-rules §10), and Sidestep was a word printed on *Advance* with no
  behaviour anywhere in the simulator — so **every figure this project ever published was measured
  with one of the starter deck's four reactions inert.** Implementing it moved the published
  encounter table ([starter-cards.md](starter-cards.md)) and is worth **+3.6 points** against five
  spears and nothing at all against archers, which is the mirror of its own primary: *Advance's two
  halves are valuable in opposite fights.* It also turned up an ambiguity worth a point or two in
  core-rules §11's own wording — *"ends its movement next to you"* answers an enemy that merely
  shuffles, where *arriving* does not — now settled in favour of arrival.

- **Settled: how any of it reaches a party.** §10 answers both of the questions this section used
  to carry open — *what a party finds* and *who sells what* — and it needed **no new subsystem**,
  because three mechanisms already existed and none had been pointed at loot. The rate is
  the GM's **discovery** on the road; commissioning is a
  [crafting challenge](players-handbook.md#make-something); and the **Fence** ([specializations.md](specializations.md))
  was already the contact who buys what no shop can price. The one real design decision was that
  **consumables ride the fight and permanents ride the place**, which is what makes a rate possible
  at all: 46 of the 163 items are spent, and that is the third of the catalogue a GM may hand out
  freely.

  **The firearm rule was the find.** §4 had priced four firearms since the first draft and never said
  where one comes from, while `worldinfo/Firma.md` has always held the answer — **Wolf Peak owns the
  only powder in the world** and its priesthood does not travel. So nobody sells a firearm, and a
  Musketeer's ammunition is a relationship with a church rather than a purchase.

- **Settled: all of it is in the system** — **163 items** in `content.mjs`, up from nine. **Forty
  three wonders**, 5 relics, 6 smith-works, 7 jeweller's pieces, **19 potions** (6 of them bad), **13
  pieces of magical ammunition**, **7 poisons** and **6 cursed items**. The validator checks the count, that every key exists on the schema, that no bonus group
  is left unused but `body` and `training` (which belong to features), that the magic items still
  reach **every** mechanic §9.4 lists, that **nothing touches Brace**, that **no relic is free of
  its obligation**, that **a potion is simply drunk** rather than thrown, and that **every piece of
  ammunition is spent** and carries no verb line of its own. And on the cursed side: every curse must
  **arrive unidentified**, must **name the one thing that lifts it**, and every unidentified item must
  say **what it looks like** — because a gap where the disguise should be gives the secret away as
  surely as the text would.

  **The schema did need two changes, and the second explains an old absence.** An item's `bonus` was
  **combat-verb shaped only**, so *"🌑 Shadow +2 on locks and mechanisms"* could not be written
  down — which is why the eight tools documented since the first draft had never been entered.
  Neglect was not the reason; the field was. And items had no `grants`, so a ring meant to give a
  spell slot gave nothing at all, silently, which is the failure mode a data model has: it **drops**
  a key it does not know rather than refusing it.
- **Settled: the Wild fate card exists.** It was promised in five documents — ideas.md's *Overcast*,
  leveling.md §5a.1's cost table, specializations.md twice, and Way of Mind's *Step Through* — and
  the fate card schema allowed `miss` and `crit` and nothing else, so **Shadow Magic could not be
  priced at all**: its entire cost is *"a permanent Wild card per formula"* and no such card could be
  made. (Since ruled: a Wild **per cast, until you sleep**, core-rules §6.) It is the third special now (core-rules §6): plain value, **no reshuffle**, permanent.

  Finding it collapsed a triplication. `fateRank` was two bare numbers and *"is this card special"*
  was written out three times — in `decks.mjs`, `combat.mjs` and the card's own data model — and
  Wild is the card that would have broken all three differently, because it is the first special
  that does **not** reshuffle. One `CARDRPG.fateSpecials` now carries rank, reshuffle and swing, and
  the insertion path is one function rather than Blessed and Cursed inline.

  It also broke a number on the way in: the tray's fate bar divided by a **hardcoded 20**, so one
  Wild in the deck read as over 100%. The `2/k` swing readout is fine and that is not luck —
  a Wild is marked `swing: false`, so it joins the `k` and never the `2`.

- **Settled: casting a Shadow formula produces a Wild.** `payToCast` adds `wilds` Wild cards to the
  caster's own fate deck, which is Shadow Magic's whole price — seven formulas carry it and
  *Become the Shadow* costs **five**.

  **[BUILT 2026-12-13] It used to charge more than §2 asks**: the school is priced at *a Wild card
  per spell cast, **until you sleep***, and nothing in the engine took a card out of a fate deck at a
  long rest, because the `longRest` boundary recharged **slates**, not decks. A Wild from casting now
  carries `untilRest` and a long rest takes it back from every pile; *Become the Shadow* sets
  `wildsStay` and its five stay. What follows is how it read before. So the charge is exactly right for *Become the Shadow*, whose
  five are explicitly for good, and permanent-when-it-should-be-nightly for the other six — which
  those six now name in the audit column. Collecting a price and overstating its duration is a
  smaller wrong than collecting nothing at all, and this is the sentence that stops it being
  mistaken for finished.

  > **The reason this entry used to give had itself gone stale, which is worse than the gap.** It
  > said *"`prepared` is a schema field that nothing in the engine reads or toggles"*, and by the
  > time anybody read that sentence again `prepared` gated casting, decided a reaction's eligibility,
  > was counted by the tray and was a checkbox on the spell sheet. The conclusion survived its own
  > argument for weeks, and a wrong reason stops the next pass looking where a plain gap would have
  > sent it.
  >
  > **[RULED 2026-12-13] There is no *Overcast*.** It was the other producer, at *"e.g. +2
  > value"* in [ideas.md](archive/ideas.md). It is declined: a Wild is a mild price, so +2 for one is close
  > to free power, and a Wild any caster can buy is no longer the one price Shadow Magic is written
  > in. Shadow Magic is the only producer.

- **Settled: reach is a field, and it is not range.** ⚡ Counter needed to know which weapons are
  long, and `range` could not say: it meant *"thrown this far"* on a Dagger and *"reaches this far"*
  on a Halberd, told apart only by the words in the verb's own `text`. That is the fourth time this
  project has found a rule living in prose, after `ignores N armor`, the ammunition *For* column and
  Heavy Armour's Sidestep ban — and this one was doing damage: `resolveAttack` reads `range > 1` as
  *"this is a ranged attack"*, so **a Halberd was taking the ranged-in-melee disadvantage for being
  long**, could not be Parried, and got no advantage against a Prone target. The three reach weapons
  carry `reach` now and no `range`, which takes them out of all three rules.

  `reachMin` came with it, and it is the **Pike's** *"useless adjacent"* — also prose. A reach band
  of 2–3 means somebody has to be in front of you, and it is what stops a pikeman countering: the
  enemy arrives **adjacent**, which is the one square a pike cannot reach. So *Set Spear* works with
  a Halberd or a Trident and not with a Pike, and nobody had to remember that — the card said it all
  along and now the field does.

- **[RULED 2026-12-12]** **A shield is worth something now, and more the harder the fight.**
  Re-measured once every reaction fired and stacked: a Wooden Shield is worth **+1 to +6 points**,
  rising to **+4.7 / +5.9** against five spears, because Block now adds to Parry instead of competing
  with it ([analysis 2026-12-12](../sim/analysis-2026-12-12.md) §2). Shields stay as they are. The
  note as it stood:

  **[MEASURED] A shield is worth almost nothing, and costs 6 gold.** Pricing the
  Duellist's giving-up put a number on it for the first time: taking the shield away costs **1.8 /
  0.8 / 0.4** points of win rate across the Moderate, Hard and Deadly encounters
  ([specializations.md](specializations.md), *the exchange-rate table*) — which is inside the noise
  on two of the three. A Buckler is 6 g against a Longsword's 15 g, so the gold is not the problem;
  the **effect** is. Block arrives after armour has already eaten most of a goblin's hit, and the
  ⚡ Block reaction competes with Parry for the same one reaction. Either a shield needs to do
  something armour does not, or the catalogue should stop implying it is a defensive upgrade.

- **[FIXED 2026-12-12]** **A thrown weapon has two modes, and the engine knows both now.** A Dagger
  is `range 3 thrown` and tagged `melee`; stabbing with it and throwing it are different attacks, and
  `resolveAttack` used to decide from the item alone, so a dagger **stab** was treated as ranged —
  disadvantage while an enemy is adjacent, no Parry against it, no advantage against a Prone target
  — and the same went for the Spear and the Balanced Dagger. A weapon tagged both `melee` and
  `thrown` is now a **stab when its target is adjacent and a throw when it is not**, settled from
  the first target as the rest of the attack is (`isRangedAttack`). A step that names its own range
  is a throw wherever the target stands.

- **Settled: reactions resolve by themselves, and the only decision left is a card turned sideways.**
  Nothing in the engine had ever played a reaction — the vocabulary existed, the ⚡ row rendered, and
  `reactionTimer` was a registered setting with no reader — so all five reactions were words on a
  card. They fire now, on the triggers the rules turn out to have
  ([core-rules](core-rules.md) §3 lists them), and the judgment a prompt would have asked for is taken in
  advance instead: **a card turned sideways will not react**. That is what lets the policy be blunt
  enough to write down — it fires when the hit would **Wound** you or **drop** you, and nothing less
  is worth a card.

  **⚡ Use had no trigger at all** ("any time on another's turn" is not an event), so it was given
  Brace's: *you take damage*, and it uses a belt item **instead of** reducing. And **Heavy Armour's
  drawback is a field** at last — `blocksReactions` on Brigandine and Plate — which closes the half
  of that `[OPEN]` that was simply unimplemented. The simulator has charged Plate for it since 30
  October; the game handed it back for free.

  **And one reaction was added, because two cards in way-cards needed what no key could say.**
  ⚡ **Counter** — *an enemy that arrives next to you takes your Strike* (*Set Spear*) — is the only
  reaction that answers by dealing damage, and the only one with a weapon requirement. *Roll With It*
  needed the other thing: a **number** on the ⚡ row, `Sidestep 2`. Every other reaction cell in that
  document's card pools is one of the five keys, twelve of fourteen, so those five were the right
  five and these two were the gap. Both cards are carried as content, so neither rule ships against
  nothing.

- **Settled: how different ammunition works, which took two fields and a definition.** Ordinary
  ammunition is not tracked and magical ammunition is (core-rules §4) — the rule was written and
  **none of it was in the game**: `consumed` is read in one place, `resolveUse`, and a piece of
  ammunition correctly has no Use line, so the one magic arrow in the world could be fired forever.
  It is spent on the Strike now, before anything that depends on the hit, because it is gone whether
  the shot lands or misses.

  **Suitability was prose and is now the `ammo`/`ammoFor` pair**, which also forced the three
  classes to be named (§8.3). Nine pieces turned out to be a **step** — the same shape a card's half
  is — so they needed no machinery at all; the four that are not each got one named hook, and
  defining **cover** (core-rules §11) was the price of the Moth-wing Fletching promising to ignore
  something the rules cited and never described.

- **[RULED 2026-12-11]** **A condition printed on an attack lands only when the attack does.** It
  used to land on a Miss too, while ammunition did not (a Miss is a shot that went wide, so nothing
  arrives to resist). The December rules review made the card side agree: a condition riding a
  Strike or a Cast needs the hit, any draw but a Miss, and then the failed save if the step prints
  one. Creatures play through the same step, so it holds for them too (core-rules §7).
- **[RULED 2026-12-13]** **A belt holds two, and the Unquiet Quiver holds the rest.** Reach is the
  belt rule, which caps you at two pieces nocked-and-ready; §9.11's quiver is sold on being *"an
  archer who never runs out of the right answer"*. So while it is worn, **every arrow and bolt of
  magical ammunition you carry is within reach**, however many. A ball or a vial is not a shaft and
  stays a belt item. A shaft fired from it is still spent on the shot, and the quiver keeps a note
  of it and puts it back when the fight ends. Built: `quiver` on the item, `reachableAmmo` reads it,
  and `returnToQuiver` runs at the fight's end.
- **[RULED 2026-12-12]** **Reload is enforced.** *"Ready to reload"* was prose on all five reload
  weapons, the last gap on a firearm's card. Now `reload` is a field on the Crossbow, Heavy
  Crossbow, Matchlock Pistol, Arquebus and Matchlock Musket, and in a fight: the weapon **starts
  loaded**, a shot **unloads** it hit or miss (a reaction shot too), a **⇄ Ready** the turn does not
  spend on equipment **loads** one held weapon, and an empty one **cannot shoot**. A creature,
  which never plays a Ready, spends the Strike its intent drew on loading. The end of a fight loads
  everything. That is the fire-every-other-turn rhythm analysis §14 priced. The Masterwork Crossbow
  *buys back the Ready* and carries no `reload`.
- **[CLOSED 2026-12-11]** **The simulator plays the engine's reaction policy now.** Since the December
  rules review it answers a hit that would Wound or drop the hero with every upright Block and Parry,
  and the reductions add, which is the engine's `chooseReactions`. A reserve of two cards (waived
  against a lethal blow) stands in for the cards a player turns sideways. The shield re-measured on
  2026-12-12 ([analysis](../sim/analysis-2026-12-12.md) §2) is the first figure published under it.
  The note as it stood:

  **The engine's reaction policy and the simulator's are different policies.** The sim
  spends a card when it saves 2 or more, or the hit is lethal, or it is down to 3 — a reserve rule
  plus three tuned constants, which stood in for a player's judgment. The engine fires on the two
  events the rules name (a Wound, a drop) and leaves the judgment to the sideways card, which the sim
  does not model at all. Both are defensible; they are **not the same game**, and every reaction
  figure published so far describes the sim's. Closing it means teaching the sim to reserve cards and
  re-running §10 — until then the engine's reaction numbers are unmeasured.
- **Settled: ⚡ Bodyguard is printed.** It was in the config with the resolver firing it and no
  content printing it, so the rule was implemented against nothing; **Way of Strength's *Interpose*
  closed it**. **Take the Blow** is available from the Warrior menu and reduces the transferred
  damage by 1 when the attacker is Judged. It is still untested at a table.

  > **This paragraph was wrong for longer than it should have been, and a check was holding it
  > there.** The validator asserts both halves of a reaction's coverage — that nothing prints a
  > reaction the config lacks, and that no declared reaction goes unprinted — and the second one
  > reported `none` as soon as *Interpose* existed. Beside it sat a check that this document still
  > *recorded the open one*, which is how a document gets pinned to a fact it no longer states. A
  > check on a document has to be able to go stale in the same direction as the document.
- **[RULED 2026-12-13] A mount.** Two horses, bought rather than found, and creatures rather than
  items because a horse can be hurt and killed ([conditions.md](conditions.md) §4.2):

  | Horse | Size | Health | Armour | Move | Carries | Price |
  |---|---|---|---|---|---|---|
  | **Riding Horse** | 2 | 16 | 0 | 8 | +3 | 60 g |
  | **Warhorse** | 2 | 24 | 1 | 6 | +2 | 400 g |

  **[RULED 2026-12-13] The horse adds to the card.** The rider's Move half moves the card's number
  and what the horse carries on top of it: *Move 1* from a Warhorse's saddle is 3 squares. The
  horse's own Move is its pace loose. Getting on or off is the Move half; the horse never takes a
  turn or attacks.

  > **[MEASURED 2026-12-13] A horse is worth more than its speed**
  > ([sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §11). A mounted Warrior wins about
  > **+43** points over the same Warrior on foot, where a point of armour is +24. About +24 of that is
  > the Move; the rest is the blows the horse takes in the rider's place, one in three in the
  > simulation, on an open field. The horse seldom dies, so the Riding Horse measures the same as the
  > Warhorse in a fight. **Ruled: the numbers stay, and the GM is told.** A horse is a large target,
  > and enemies who want the rider down go for the horse, because a horse at 0 throws its rider.
  > Ground a horse cannot cross, a door it cannot get through and a price are what keep it out of
  > most fights; where none of those apply, it is meant to count. **The Lance carries the `mounted` tag**: from the saddle or not at
  all, and the tray will not offer it on foot. **Riding** is a feature, the Seat's (**[RULED 2026-12-29]**, once
  training was removed): without it, attacks from the saddle draw fate with disadvantage. The Culverin's draught animals stay the
  GM's: a team that pulls a gun is scenery until somebody rides one.
- **[PARTLY ANSWERED 2026-11-08] Nothing in the engine enforces a curse — unless the curse is a
  card.** `curse` is still a string and `identified` still a boolean, and nothing stops a player
  unequipping a cursed item. But there is now one shape of obligation that enforces itself: **an
  intruder card in your deck** (core-rules §8). The engine already moves cards, so a bargain
  written as one keeps itself without anybody remembering to.
  - The proof is **the Blade of the Eager Hand**. Its curse — *"you must Strike the nearest living
    creature every turn, ally or not"* — is the **Rage** card's rule word for word, written here in
    prose two months before that card existed. The injury *The Eager Hand* is two Rage cards, and
    it is the same sentence with an engine behind it.
  - What is left open is the **prohibition** half: *"you may not hold a weapon in that hand"* is
    still text, and so is *"you may not wear armour"* in [leveling.md](leveling.md) §4. A curse that
    **adds** something is now enforceable; a curse that **forbids** something still needs the HUD.
    Compulsion is the hint at how to close it — it forbids Catch Breath *by being a card in hand*.
- **[ANSWERED 2026-11-08] Heavy Armour's drawback is free, and it should stop claiming to be a cost.**
  It is a field rather than a sentence — `blocksReactions: ["sidestep"]` on Brigandine and Plate —
  so the engine takes the reaction away, and that half was never the problem. The two candidates
  were *move it onto something armour cannot substitute for (a Move penalty)* or *accept it as
  flavour*. **The first was measured and it fails the same way**: a &minus;1 on every Move costs
  Plate +0.1 against five spears and &minus;3.5 against an ogre, so it is free exactly where Plate
  is strong and expensive where Plate is already losing — inverted, not weak.
  - The reason both fail is the same, and it is not about which axis you pick: **at armour 4 against
    Strike 3 nothing can reach you, so every cost denominated in the fight is free.** A price that
    bites has to be denominated in something the fight does not pay for, and the game already has
    one — **kilograms**, forty of them, of which Plate is twenty.
  - So: the ban stays as a rule, because an armoured figure that cannot dodge is right, and it stops
    being described as the rung's price. **[CLOSED 2026-12-13]** The sentences that still read as
    though it were one are reworded: §3's ladder puts the weight first and calls the ban a rule, and
    core-rules' *Blocked icons* row and armour advice name the weight as the price. The card's own
    line, *"Blocks Sidestep reactions"*, never claimed to be a cost and stays.
- **[RULED 2026-12-12]** **`Heavy` stays one tag.** The Sidestep ban is a field (`blocksReactions` on
  Brigandine and Plate) and no longer reads the tag, which leaves Heavy two jobs that agree: it gates
  ✊ Strong's +1 and it rules out an off-hand Strike beside it. A longbow collecting Strong's +1 is the
  point of a longbow, which takes strength to draw, and a crossbow is the weapon a weaker person can
  use. Analysis 2026-10-30 §14 found reach, not the tag, is the Longbow's real lead. The note as it
  stood:

  **`Heavy` does three unrelated jobs now** — the weight class that blocks Sidestep, the
  gate on ✊ Strong's +1, and, since the Sidestep ban became a field, a word that does **not** mean
  Heavy Armour: a heavy **helm** is heavy armour and is not Heavy Armour, so the field had to be set by
  hand on exactly the two body pieces rather than derived from the tag. That is why a longbow collects a melee feature's bonus and a crossbow,
  which a weak person can actually use, collects nothing (§3). Two tags would fix it; whether that
  is worth a tag is the question.
- **[RULED 2026-12-12]** **Overloaded keeps its 2 stamina, and they cost something.** This note said
  the second rung charged nothing on top of Burdened (31.4% against 34.4%), but that was measured
  when the price was two unplayed cards. At 2 stamina it costs **−8.5** in Mail and **−3.1** in Plate
  against four spears, and nothing only where Burdened has already lost
  ([analysis 2026-12-12](../sim/analysis-2026-12-12.md) §1). A sensible second rung.
- **[MEASURED 2026-12-13]** **Rungs 3 and 4 have an opponent now, and they are the dearest rungs
  of the four.** Four creatures were copied out of the bestiary into the simulator and fought alone
  at every rung ([analysis 2026-12-13e](../sim/analysis-2026-12-13e.md)):

  | one of these, alone | Leather | Mail | Brigandine | Plate |
  |---|---|---|---|---|
  | **Forest Troll** (Strike 6, 20 Health) | 16.3 | 29.3 | 46.4 | **69.0** |
  | **Revenant** (Strike 5, 24 Health) | 12.8 | 27.2 | 51.9 | **80.5** |

  Each step is worth **13 to 29 points**, and the top two are worth the most: the cliff that sits
  at *armour equals the enemy's Strike* against goblins sits at rungs 3 and 4 against a Strike of 5
  or 6. The two that a hero loses at every rung, the **Smash Beetle** and **three Mercenaries**,
  lose it on the other side of the table: both wear armour 3, so a Longsword lands for 1. That is
  a question about the hero's weapon, and §3's *against one armoured knight the crossbow does* is
  the answer it already has. The note as it stood:

  **[OPEN]** **Rungs 3 and 4 have no opponent.** Every published encounter is 99.5% or better by
  Brigandine, so two of the four armour rungs are priced for monsters that do not exist. This is the
  same gap as the mount: the game has goblins, and the catalogue has outgrown them.
