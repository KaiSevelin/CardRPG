# Wild Magic in a party — 2026-12-14

Shadow Magic's price is a **Wild** in the caster's fate deck for each cast, kept until they sleep
(core-rules 6). A Wild plays at plain value and deals a surge from the world's **Wild Magic deck**:
twelve cards, five good, four bad and three both. [analysis-2026-12-13b.md](analysis-2026-12-13b.md)
measured the plain value and found it free (+0.5 to +1.0, inside noise). It could not measure the
surges. The solo hero casts nothing, and the two surges that matter most, *Misfire* and *Glare*, do
their harm to allies. This note measures them with the party simulator
([analysis-2026-12-14.md](analysis-2026-12-14.md)).

> **[CORRECTED 2026-12-14] Re-measured with a caster that plays one card when it should**
> ([analysis-2026-12-14d.md](analysis-2026-12-14d.md)), which is what the Backlash section below
> asked for. The conclusions stand. One Wild is +0.9 / +1.6 / +1.1. Misfire is about **four
> points** a draw (−2.9 / −4.6 / −4.1), not five. Glare is +0.9 / +0.9 / +0.2, and Echo about
> +6.5. **Backlash has a price now: about nothing** (+0.8 / −0.4 / −0.4 a draw). The tables below
> are the first planner's.

## Two rulings it needed first

Echo, Misfire and Glare were printed *the Cast*. But a Wild comes out on **any** fate draw: a
Strike, a heal, a potion, initiative.

- **[RULED 2026-12-14] *The Cast* means any action with a target.** A Strike can misfire into a
  friend. A potion can misfire onto a foe and close its wound. A draw with nothing targeted
  (initiative, a save) leaves those three nothing to change. The three cards now say *the action*.
- **[RULED 2026-12-14] Echo repeats the result** rather than drawing again. One draw, and no Wild
  chained off the first. Measured, the two readings price the same (two Wilds: +1.8 against +2.7,
  +1.0 against +1.6, −0.2 against +0.2, all inside the noise).

## The instrument

- **The Blast party:** one Fire Wand caster plus Warriors against brutes, at 5 / 7 / 9 brutes for
  two / three / four heroes, where the Blast as written wins 60.7 / 64.4 / 61.9%. The **caster**
  carries the Wilds, as if they had cast that many Shadow formulas earlier today.
- **The deck is the authored one.** It is exported from `content/cards.mjs` into `sim/baseline.json`,
  and the simulator plays each surge by name and refuses to start on a surge it does not know. It
  cycles per fight: a surge drawn is out of it until the twelve are through.
- **Every surge as written:**
  - Echo, Misfire and Glare change the action itself. Misfire picks the nearest creature but the
    caster, a tie at random. Glare catches the caster at no armour, as its own Blast. A friend
    caught may answer the hit as any other.
  - Blink and The Long Step move 3 through figures, to the square the hero's own planner would walk
    to.
  - Veil and Open Door make the hero Invisible: foes cannot target it until the end of its next
    turn, or until it attacks. Open Door's Marked does nothing by itself.
  - Second Sight and Residue put a temporary Critical or Miss in the fate deck, which stays until
    it is drawn.
  - Backlash Dazes. Prone gives melee foes advantage, and standing costs Move 1.
- **The planner cannot see the surges coming,** which is the school's whole point.
- With no Wilds the simulator draws exactly what it drew before: the Blast baseline reproduces to
  the last decimal.
- **3 seeds × 2000 fights** a row; the seed spread is about ±1.

## The deck as authored

Win-rate change against the same party with no Wilds:

| | 2 heroes | 3 heroes | 4 heroes |
|---|---|---|---|
| two Wilds, plain value, no surge (the solo model) | −0.6 | +0.7 | −0.2 |
| **one Wild** | +1.0 | +0.8 | −0.6 |
| **two Wilds** | +1.8 | +1.0 | −0.2 |
| **four Wilds** | +1.0 | +3.7 | +1.4 |
| two Wilds, Echo drawing again | +2.7 | +1.6 | +0.2 |
| two Wilds on a Warrior instead | −0.0 | +1.1 | +0.4 |

A caster with two Wilds draws about one surge a fight, and four Wilds about two.

**The deck costs nothing, and at four Wilds leans a little to the good.** That is what core-rules 6
designed (*a slight edge to the good*) and what it argued (*a tail, not a penalty*). It is now a
measurement in a party, with the friends in it.

## One surge at a time

Four Wilds and a deck of nothing but one surge, so each is drawn about twice a fight. The first
column is the win-rate change. The second is that divided by surges drawn, which is **what one draw
of it is worth**:

| surge | copies | every surge it (2 / 3 / 4) | one draw of it (2 / 3 / 4) |
|---|---|---|---|
| Echo | 1 | +11.2 / +12.1 / +9.8 | **+6.6 / +6.7 / +5.1** |
| Veil | 1 | +7.2 / +7.2 / +4.2 | +3.9 / +3.8 / +2.0 |
| Open Door | 1 | +7.2 / +7.2 / +4.2 | +3.9 / +3.8 / +2.0 |
| Second Sight | 1 | +2.9 / +4.8 / +3.1 | +1.7 / +2.7 / +1.6 |
| Blink | 2 | +1.8 / +5.9 / +3.0 | +1.0 / +3.2 / +1.5 |
| The Long Step | 1 | +2.2 / +4.8 / +1.8 | +1.2 / +2.6 / +0.9 |
| Glare | 1 | −0.0 / +0.4 / +0.4 | **−0.0 / +0.2 / +0.2** |
| Residue | 1 | −4.3 / −2.8 / −6.2 | −2.4 / −1.5 / −3.2 |
| **Misfire** | 1 | −8.2 / −9.9 / −10.1 | **−4.6 / −5.2 / −5.0** |
| Backlash | 2 | +2.8 / +1.7 / +1.2 | *not measured, see below* |

The copies-weighted mean of the first column (+2.3 / +3.2 / +1.3) predicts the four-Wild deck
(+1.0 / +3.7 / +1.4) about as well as the noise allows, so the pieces add up.

- **Misfire is the tail, and it is the size the rules wanted.** One draw costs about **five points**,
  more than a Hex card costs for a whole fight (−3.7). It puts 0.6 more Health a fight into the
  party, as much again into the caster, and now and then heals a foe.
- **Glare is truly *both*.** A Blast 2 catches more foes and more friends, and the two cancel
  exactly. It roughly doubles what the caster's fire does to the party (0.67 → 1.02 Health a fight
  for two heroes) and costs the caster 0.7 more, and wins exactly as often.
- **Echo is the jackpot,** worth more than Misfire costs, and Veil is the steady good.
- **Open Door is Veil**, to the decimal, because Marked does nothing until a card reads it. A
  table with a Marked-reader on the other side pays for it; here it is free.

### Backlash, and a planner that spends a card it should keep

Backlash reads as a **gain**, which no Dazed should be. The reason is the caster's planner, not the
surge: a caster Dazed for the whole fight **wins 65.9% where an undazed one wins 58.6%** (1500
fights), and casts more often (8.45 against 7.71 a fight). The caster's lookahead values a Sidestep
held in hand at almost nothing, so it plays a Move 1 secondary it does not need and runs out of
cards sooner. Dazed stops it doing that. A Warrior Dazed for the whole fight loses nothing either
(59.2 against 58.6).

**[OPEN]** That is a defect in the instrument, shared by every caster row in this file and the last.
The Blast figures compare a caster with itself, so they stand. But the caster's own level is too low,
and the planner should be fixed before the Caster starter deck is repriced. Backlash's own price is
unmeasured until then. In the solo file, a Dazed (1) is worth 4.0 points against the hero.

## What it means for the rules

- **Shadow Magic's price is the tail, and the tail is real**: one draw in twelve costs the party
  about five points. A shadow mage who needs to know what will happen should learn something
  else, as core-rules 6 says. On average the price is nothing.
- **No surge needs changing.** Misfire is the worst surge by a distance and is the one meant to be.
  Glare is both, and Echo is a good surge worth hoping for.
- **The next Shadow formula can be priced by its own effect.** Its Wilds cost about nothing on
  average and a Misfire's five points now and then.

## What is not here

- Marked-readers on the foes' side (Open Door's half)
- Shadow formulas themselves: their teleports need *shadowed squares*, which the map does not know
- more than one caster, foes with range, and walls
- Backlash, until the caster planner keeps its cards
