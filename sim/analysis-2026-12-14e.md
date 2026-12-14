# Spell setters, and a bigger payoff for a reader — 2026-12-14

[analysis-2026-12-14c.md](analysis-2026-12-14c.md) found that a combo split between two players is
read **0.02 times a fight**, and that a pair performs like the two Strikes it could have been. It
named the lever as the **surface**. A setter on a card is there only when it is drawn, but a spell
setter is there every turn. This note measures one. It then measures the other way to reward a
combo, a bigger payoff for the reader.

Everything is in [party_sim.py](party_sim.py), using the caster planner of
[analysis-2026-12-14d.md](analysis-2026-12-14d.md). Each row is 3 seeds × 4000 fights, and seed
spread is about ±1 point. Δ is the change in win rate against the row named.

## What was added to the simulator

- ***Name the Guilty***, Faith's Judged at range 6 with no save, read from the careers export. It is
  cast off a Cast half like any prepared spell, so it takes the turn's cast in place of the Wand's.
  A copy is spent once cast. `judges` gives the caster that many copies.
- ***Follow the Verdict***, the common pool's reader of Judged: a Strike with advantage against a
  Judged foe.
- **The Opening**, a feature (`opening_feature`) giving a Warrior advantage against a foe under
  any opening. It needs no card, so it measures a reader that is always in hand.
- `judge_worth` is what the planner thinks a judgement is worth. It defaults to an opening's worth
  of 1.5. At **6**, called *committed*, the caster judges whenever a foe is open to it, which shows
  the ceiling of a caster who plays the setter on purpose.
- Readers paying **+4**, or **double damage**, in place of *Hammerblow*'s +2 and *Follow the
  Verdict*'s advantage. A setter values an opening at twice the usual worth when a friend holds one
  of these.

## The spell setter

One caster with the Wand, brutes at 6 / 8 / 10, the Warriors each carrying one added card:

| | 2 heroes | 3 heroes | 4 heroes | against |
|---|---|---|---|---|
| a Strike on every Warrior | 59.9% | 58.3% | 55.8% | |
| *Follow the Verdict* on every Warrior, no setter | +0.6 | +0.4 | +0.9 | the Strikes |
| … and one *Name the Guilty* | −0.5 | +0.3 | −1.3 | no setter |
| … and two | −0.8 | +0.4 | −1.3 | no setter |
| … one, committed | −0.7 | −1.4 | −3.1 | no setter |
| … two, committed | −1.2 | −2.0 | −5.4 | no setter |

Left to choose, the caster judges **0.06 to 0.20 times a fight**, and the reader lands 0.00 to 0.02
times. Committed, it judges 0.34 to 0.96 times and the reader lands 0.05 to 0.20 times, and the
party loses by it. A judgement costs the Wand's cast, which is the caster's damage for the turn. It
pays only if a Warrior holding *Follow the Verdict* stands beside the judged foe before the caster's
next turn, and against brutes that is rare.

**The Opening**, which needs no card in hand, gives the upper bound:

| | 2 heroes | 3 heroes | 4 heroes | against |
|---|---|---|---|---|
| The Opening on every Warrior, no setter | +0.0 | +0.0 | +0.0 | the Wand party |
| … and one *Name the Guilty* | −1.3 | −1.2 | +0.2 | no setter |
| … and two | −1.5 | −1.7 | −1.6 | no setter |
| … two, committed | **−7.2** | **−8.8** | **−7.6** | no setter |

Even with a reader always in every Warrior's hand, judging is a loss. Committed, the caster judges
1.7 to 1.9 times a fight, the Warriors land 0.4 to 1.3 reads, and the party gives up seven to nine
points of win rate. **A setter that takes a primary competes with the caster's damage, and loses**,
as way-cards §1.6 already says of a setter on a primary.

The same feature with a card setter does slightly better. On a party of spears, one Warrior holds
*Shoulder Check* (Off-Balance on a Strike's secondary) and the others have The Opening. Against a
plain Strike in its place, it scores **+0.5 / +0.2 / +0.4**, setting 0.45 to 0.61 openings and
landing 0.13 to 0.29 reads a fight. The setter on a free secondary costs nothing, and the result is
still within the noise.

## The bigger payoff

The same pairs as [analysis-2026-12-14c.md](analysis-2026-12-14c.md), against the same Strikes, with
the reader paying +2 (or advantage), +4, or double:

| | 2 heroes | 3 heroes | 4 heroes |
|---|---|---|---|
| **one hero, the pair** at +2 | +1.0 | −0.0 | −0.7 |
| at +4 | +1.0 | +0.4 | −0.0 |
| **setter and reader on two heroes** at +2 | −0.8 | −0.5 | +0.1 |
| at +4 | −0.1 | −0.4 | −0.6 |
| **the pair on every hero** at +2 | +1.3 | +1.9 | +2.0 |
| at +4 | +1.0 | +1.6 | +2.3 |
| ***Follow the Verdict***, two *Name the Guilty*, advantage | −0.3 | +0.4 | −0.3 |
| at +4 | +0.0 | −0.5 | −0.7 |
| … committed, advantage | −1.5 | −1.9 | −4.2 |
| … committed, +4 | −1.2 | −1.9 | −4.0 |

**Double is identical to +4** at every row, because the base Strike is 4 and doubled it is 8.

**+4 moves nothing.** Every difference between the +2 and +4 rows is within a point, in both
directions. The reason is the same at both ends:

- **Against spears, +2 already kills.** A spear goblin has 5 Health and a Strike deals 4, so a +2 read
  drops it, and a +4 read drops it no deader.
- **Against brutes, reads are too rare to matter.** A reader that lands 0.03 to 0.2 times a fight
  adds at most a point of damage a fight, whatever its size.

**The lever is how often a combo is read, not how much it pays.** Neither a setter that is always
available nor a bigger payoff raised the read rate enough to change who wins.

## What was ruled

**[RULED 2026-12-14]** Way-cards §1.6's reader band goes from +2 to **+4 damage**, and every player
reader with it: *Hammerblow*, *Put Them Down*, *Shatter*, *Lightning* and *The Sea Takes Back*.
The measurement says this is balance-neutral. It was adopted for feel, since a combo that lands
should feel like one. Foes' readers, such as the goblin shaman's Wet-reading intent, stay at +2,
since foes are tuned on their own.

## What this does not measure

- **Armour.** [analysis-2026-12-13.md](analysis-2026-12-13.md) §7 put the banded reader at +3 to +19
  against guards in armour 3, with its condition always set. That is a ceiling, and there a +4 is
  worth more than a +2, because every point past the armour lands. The party sim has no armoured
  foes.
- **The spell readers.** *Lightning* and *The Sea Takes Back* were moved with the band and not
  simulated. *Rain* is a Blast setter, and the party sim's caster plays the Wand, not formulas.
- ***Put Them Down*** and ***Shatter*** were moved with the band. Prone and Frozen setters are not
  in the party sim.
