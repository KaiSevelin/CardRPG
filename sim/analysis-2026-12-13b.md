# What Shadow Magic's Wild costs — 2026-12-13

core-rules §6 carried an [OPEN] note: Shadow Magic is priced in **Wild** fate cards, and a Hex (a
permanent Miss) had just been measured at **−3.5** on the published mean, so −3.5 was an upper bound
on what each Shadow formula costs and nothing tighter was known. The price has since been re-ruled
from *a permanent Wild per formula* to **a Wild per cast, kept until you sleep**, so the question
became: what does carrying N Wilds through a fight cost?

**Method.** `combat_sim.py` gained a `wilds` dial: N Wild cards in the hero's fate deck that survive
every reshuffle, as Hexes do, and play at plain value (`fate_apply` already treated a Wild that way).
It stands for N Shadow casts earlier in the day. Scenarios **BJ–BM** are two Wilds on the four
published encounters. The table below is a scratch harness over the same `run_scenario`:
**3 seeds × 2000 fights**, win rate, mean of seeds. Seed standard deviation in this harness has been
0.0–1.6 points.

## 1. The deck alone

One million draws per variant; the expected value is on a Strike of 4.

| hero's fate deck | P(Miss) | P(Critical) | P(Wild) | E[damage] on a 4 | spread (sd) | reshuffles / 100 |
|---|---|---|---|---|---|---|
| **as written** | 7.12% | 7.15% | — | **4.00** | 1.75 | 14.3 |
| Wild 1 | 6.83% | 6.80% | 4.55% | **4.00** | 1.71 | 13.6 |
| Wild 2 | 6.52% | 6.50% | 8.72% | **4.00** | 1.67 | 13.0 |
| Wild 4 | 5.99% | 6.01% | 15.97% | **4.00** | 1.60 | 12.0 |
| Hex 1 | 12.14% | 6.07% | — | 3.76 | 1.89 | 18.2 |

A Wild thins the Miss and the Critical by the same amount, so the average does not move at all and
only the spread narrows. A Hex is the opposite card: it nearly doubles the Miss and pulls the mean
down by a quarter of a point.

## 2. In a fight

| | 3 spears | 4 spears | 5 spears | 4 mixed | mean change |
|---|---|---|---|---|---|
| **as written** | 97.8% | 85.7% | 59.1% | 20.8% | — |
| Wild 1 | 97.6 | 86.4 | 59.6 | 21.6 | **+0.5** |
| Wild 2 | 97.9 | 86.6 | 59.6 | 22.1 | **+0.7** |
| Wild 3 | 98.0 | 86.5 | 60.2 | 21.1 | **+0.6** |
| Wild 4 | 97.9 | 85.9 | 61.7 | 21.9 | **+1.0** |
| Hex 1 | 96.0 | 81.8 | 52.7 | 18.2 | **−3.7** |

The baseline sits a little below analysis-2026-12-05.md's (98.5 / 88.9 / 64.7 / 26.6) because of
rules changes since; Hex 1 against today's baseline is **−3.7**, against the published −3.5, which
says the harness measures the same thing it did then.

### Finding: the card half of Shadow Magic is free

Every Wild row is within noise of the baseline, and if anything leans slightly positive: flatter
luck helps the hero a little more than it hurts. So the school's whole price is **the Wild Magic
deck** — twelve surges, five good, four bad, three both — which is what core-rules §6 already said
(*the school's price was never going to be found in an average … a tail, not a penalty*). Now it is
a measurement rather than an argument.

### What this sim cannot say

The surge itself. The solo warrior casts nothing, and the bad surges that matter most — *Misfire*
(the Cast hits the nearest creature, ally or not) and *Glare* (a Blast 2 around the target, whoever
stands in it) — do their harm through allies. Pricing those needs a party simulator, the same gap
that holds Blast and Rage.
