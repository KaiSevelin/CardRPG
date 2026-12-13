# How many cards a reach into the discard takes — 2026-12-13

core-rules §8 lets a **named** spell, node or combo reach into your discard, and lists seven nodes
that will. The count was [OPEN]. The old answer was *one, not two, because a breath's whole yield is
two*, but a breath no longer moves cards, so the anchor had gone. None of the seven is built yet, so
this measurement sets the number they will be built to.

**Method.** `combat_sim.py` gained a `recall` dial. Once a fight, on the first hero turn where it gains
anything, the `recall` best cards of the discard swap places with the worst cards in hand (a dead card
counts as worst). It is free here, so the figure is what the reach is worth before its price.
`recall_random` is the control: the same count, but the cards that come out of the pile are random (the
swap still only happens if it gains). A scratch harness over `run_scenario`, **3 seeds × 2000 fights**,
win rate, mean of seeds. The reach fired in 98–99% of fights.

| | 3 spears | 4 spears | 5 spears | 4 mixed | mean change |
|---|---|---|---|---|---|
| **no reach** | 97.8 | 85.7 | 59.1 | 20.8 | — |
| 1 random | 98.0 | 86.1 | 62.4 | 24.1 | **+1.8** |
| **1 chosen** | 98.3 | 87.1 | 62.2 | 26.7 | **+2.7** |
| 2 random | 98.4 | 87.9 | 62.7 | 26.2 | +3.0 |
| 2 chosen | 98.1 | 88.1 | 62.6 | 27.7 | +3.3 |
| 3 chosen | 98.2 | 87.7 | 63.0 | 28.3 | +3.5 |

## Findings

**The first card is most of it.** One chosen card is worth +2.7; the second adds +0.6 and the third
+0.2. Three cards are worth barely more than one.

**The choice is worth something only at one card.** Chosen beats random by +0.9 at one card and by
+0.3 at two. At two, a random reach usually finds something good anyway, so the difference between
the two depths core-rules §8 describes (the early reach on a combo, where you do not pick the card, and
the deep reach by direct choice) would mostly disappear.

**One chosen card is the same size as the luck already handed out.** Softening the −2 fate card
(*No Worse Than That*) measured +2.7 on the same four encounters (analysis-2026-12-05.md).

## Ruling

**One card, at either depth** (decided 2026-12-13). The early, combo-driven reach takes a random card;
the deep, direct-choice reach takes a chosen one. Each still owes its price: a card or a slot, and not
repeatable within a fight.
