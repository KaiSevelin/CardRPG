# A Wound in hand: the inversion has gone, and the held Wound is declined — 2026-12-13

core-rules §8 carried an [OPEN] note. On 2026-11-07 Wounds measured as **helping** a hero who is hit
hard (+1.2 at a raw 8), because a Wound is discarded at the end of the turn and the next refill
replaces it. The proposed fix was to hold a drawn Wound in hand until a Catch Breath. Both were
re-measured in today's game.

**Method.** `combat_sim.py` gained two dials: `wound_sticky` (a drawn Wound stays in hand and goes to
the discard at the next Catch Breath) and `carried_wounds` (Wounds shuffled into the deck at the start,
as if brought from an earlier fight — they stay until a long rest). Scenarios **BN–BO** are two carried
Wounds against four spears, each way. The tables are a scratch harness over `run_scenario`:
**3 seeds × 2000 fights**, win rate, mean of seeds.

## 1. Wounds dealt during the fight

| | 3 spears | 4 spears | 5 spears | 4 mixed | raw 5 | raw 6 | raw 8 |
|---|---|---|---|---|---|---|---|
| no Wounds | 98.1 | 85.2 | 60.1 | 21.2 | 82.9 | 71.2 | 52.2 |
| **as written** | 97.8 | 85.7 | 59.1 | 20.8 | 83.2 | 71.2 | 51.3 |
| held to a breath | 97.8 | 85.8 | 59.0 | 20.8 | 83.1 | 70.6 | 51.7 |
| Wounds a fight | 0.03 | 0.08 | 0.16 | 0.20 | 0.37 | 0.69 | 1.15 |

**The inversion has gone.** At a raw 8 Wounds now cost **−0.9**, and nowhere do they help. Holding them
changes nothing either, and the reason is the same: a Wound arrives in the discard, and a fight is
mostly over before the discard comes round. A Wound's real price is paid in the **next** fight.

## 2. Wounds carried into a fight

| carried | rule | 3 spears | 4 spears | 5 spears | 4 mixed | raw 8 | mean of the four published |
|---|---|---|---|---|---|---|---|
| 0 | — | 97.8 | 85.7 | 59.1 | 20.8 | 51.3 | — |
| 1 | **as written** | 97.2 | 84.0 | 57.2 | 19.9 | 49.2 | **−1.3** |
| 2 | **as written** | 97.0 | 82.9 | 55.4 | 18.8 | 48.4 | **−2.3** |
| 3 | **as written** | 96.8 | 81.2 | 53.7 | 17.1 | 44.8 | **−3.7** |
| 1 | held | 96.4 | 81.3 | 52.1 | 16.3 | 47.9 | −4.3 |
| 2 | held | 93.8 | 75.3 | 44.5 | 13.1 | 40.8 | −9.2 |
| 3 | held | 88.7 | 64.2 | 34.0 | 8.6 | 32.4 | **−17.0** |

As written, a carried Wound costs about **1.2 points**, and the cost grows linearly. Held, it costs
about four times as much, and the cost compounds: three dead cards in a hand of five stay there until a
breath, and a hero with a hand of three live cards rarely gets time to take one.

## Ruling

**Keep the end-of-turn discard** (decided 2026-12-13). The argument for the change was that Wounds
helped; they no longer do. The change itself would turn one bad fight into a downward spiral. The
`wound_sticky` dial stays in the sim, off, so the figure can be reproduced.
