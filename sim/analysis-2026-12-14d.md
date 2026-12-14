# The caster planner learns to play one card — 2026-12-14

[analysis-2026-12-14b.md](analysis-2026-12-14b.md) found that *Backlash* read as a **gain**, and
traced it to the planner rather than the surge. A caster Dazed all fight won 65.9% where an undazed
one won 58.6%. This note fixes the planner, and re-measures the Blast and Wild Magic notes with it.

## What was wrong

**The planner never chose to play one card.** Its options are every primary-and-secondary pair in
hand, plus single cards only when it is Dazed, down to one card, or out of budget. The solo file
plans the same way. A Warrior's fight is short enough not to mind: a Warrior Dazed all fight loses
nothing (59.2 against 58.6).

A kiting caster's fight is not short. Its secondaries are mostly *Move 1*. Played every turn, they
spend its fourteen stamina by about round seven, and every Catch Breath after that is a turn without
a cast. A caster that may play only its primary breathes half as often and casts once more a fight.

A price per card alone changed nothing, because every option played two cards. The fix needs both
halves:

- **A primary on its own is offered** to a caster, as the legal turn it is.
- **Each card played costs the caster's score `caster_card_price`**, so the single card can win.

The Warriors and the solo file are untouched.

## The sweep

The Blast party (one caster, brutes at the old 5 / 7 / 9), 2 seeds × 2000 fights:

| caster | 2 heroes | 3 heroes | 4 heroes | Catch Breaths (2 heroes) |
|---|---|---|---|---|
| the planner as it was (price 0) | 60.5 | 64.2 | 61.4 | 3.25 |
| Dazed all fight | 67.5 | 65.9 | 61.5 | 1.54 |
| **price 0.5** | **73.5** | **74.1** | **71.6** | 1.81 |
| price 1.0 | 74.0 | 71.9 | 69.6 | 1.69 |
| price 2.0 | 71.4 | 71.0 | 68.3 | 1.53 |
| price 3.0 | 68.8 | 67.2 | 66.5 | 1.52 |

**0.5 is the planner now**, the best at every size and well above a caster that is simply never
allowed a secondary. It is worth about **ten points** to the caster's party. The brutes were
recalibrated to keep the party near 60%: **6 / 8 / 10**, which win 60.5 / 59.9 / 57.1%.

## The Blast, re-measured

Win-rate change against the Blast as written, the caster minding the party, 3 seeds × 2000 fights:

| | 2 heroes | 3 heroes | 4 heroes | was |
|---|---|---|---|---|
| **Area 1**: Blast, the baseline | 60.5% | 60.2% | 57.8% | 60.7 / 64.4 / 61.9 |
| Aimed | **+0.9** | **+1.5** | **+2.0** | +0.8 / +3.1 / +3.3 |
| a caster who never looks | −0.4 | −2.1 | −3.0 | −1.6 / −1.3 / −4.3 |
| power 3 | +23.8 | +25.5 | +24.9 | +23.3 / +23.0 / +22.0 |
| **Area 2**: Blast, the baseline | 87.3% | 86.8% | 86.3% | 87.5 / 89.3 / 89.5 |
| Aimed | −0.9 | +0.6 | +0.2 | +0.9 / +1.8 / +1.2 |
| a caster who never looks | −1.2 | −1.0 | −2.7 | +0.2 / −0.6 / −1.6 |

At area 2, a careful Blast puts **1.6 / 3.2 / 5.5** Health a fight into the party (2.8 / 5.7 / 9.8
careless). Aimed takes *someone went down* from 77.0 / 86.4 / 93.3% of fights to 69.3 / 78.5 /
87.6%, which is **six to eight points**.

**Every conclusion stands.** At area 1, Aimed is a convenience worth a point or two. At area 2 it
buys downs, not wins. A point of power is worth about 24. The ruling (*price Aimed by area*) needs
nothing.

## Wild Magic, re-measured

| | 2 heroes | 3 heroes | 4 heroes | was |
|---|---|---|---|---|
| one Wild | +0.9 | +1.6 | +1.1 | +1.0 / +0.8 / −0.6 |
| two Wilds | +1.0 | +1.0 | +3.0 | +1.8 / +1.0 / −0.2 |
| four Wilds | +3.9 | +4.0 | +2.5 | +1.0 / +3.7 / +1.4 |
| two Wilds, plain value, no surge | +1.5 | +0.8 | +0.6 | −0.6 / +0.7 / −0.2 |

What one draw of each surge is worth:

| surge | 2 / 3 / 4 heroes | was |
|---|---|---|
| Echo | +7.0 / +6.8 / +6.3 | +6.6 / +6.7 / +5.1 |
| Veil, Open Door | +3.8 / +3.5 / +2.9 | +3.9 / +3.8 / +2.0 |
| Second Sight | +2.9 / +3.0 / +1.6 | +1.7 / +2.7 / +1.6 |
| Blink | +2.2 / +3.0 / +2.4 | +1.0 / +3.2 / +1.5 |
| The Long Step | +1.7 / +2.7 / +2.8 | +1.2 / +2.6 / +0.9 |
| Glare | +0.9 / +0.9 / +0.2 | −0.0 / +0.2 / +0.2 |
| **Backlash** | **+0.8 / −0.4 / −0.4** | *unmeasured* |
| Residue | −2.0 / −2.0 / −2.4 | −2.4 / −1.5 / −3.2 |
| **Misfire** | **−2.9 / −4.6 / −4.1** | −4.6 / −5.2 / −5.0 |

**Every conclusion stands, and Backlash has a price: about nothing.** A caster's secondaries are
mostly moves, and a caster who keeps its stamina plays its primary alone often anyway, so a Dazed
costs it little. The deck is free to slightly good, as designed. Misfire is the tail at about
**four points** a draw, which is still more than a Hex costs for a whole fight. Glare is a wash
leaning a little to the good, and Echo is the jackpot.

## One caster carries a party, more than before

The same brutes, all Warriors against one caster in place of one Warrior:

| | all Warriors | one caster |
|---|---|---|
| two heroes vs 6 brutes | 0.8% | 60.5% |
| three heroes vs 8 brutes | 2.1% | 60.2% |
| four heroes vs 10 brutes | 3.4% | 57.8% |

**[OPEN]** The caveat from [analysis-2026-12-14.md](analysis-2026-12-14.md) still applies. Brutes
only walk, the board is open, and a caster behind a Warrior line kites freely. The planner fix took
away the excuse that the caster was misplayed, and the gap grew. Before the Caster starter deck is
repriced, it wants a foe that closes fast or shoots, and a board with walls.

## What is not here

- the same fix for Warriors and the solo file, whose published figures rest on the old planner. A
  Dazed Warrior loses nothing either (59.2 against 58.6), so the same defect may be costing the
  Warrior something smaller.
- Rage and combos, which have no caster and do not move
