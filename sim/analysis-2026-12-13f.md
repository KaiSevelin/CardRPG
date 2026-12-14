# Rage in a party — 2026-12-13

core-rules §8 carried an [OPEN] note on Rage: *it cannot be priced yet, and the reason is the
instrument*. A card whose cost is hitting your friends costs nothing in a one-hero simulator. This
is the first run of the party simulator built to fill that gap, and it changed the card.

> **[CORRECTED 2026-12-14] The foes stood wrong, and the figures below are the second
> measurement.** The first version packed every enemy into one solid column, shoulder to shoulder.
> The solo simulator spreads them down the board with gaps, and a packed column is a gift to any
> area. It was caught the next day, when a Fire Wand caster in this file beat two brutes 93% of the
> time where the solo file says 13% ([analysis-2026-12-14.md](analysis-2026-12-14.md)). The foes
> now stand the solo way (at most four to a column, the solo spacing, columns two apart, on a
> 20 × 10 board), and every party was recalibrated.
>
> **The ruling stands, and it costs more than first measured**: about **−2.5 to −4.5 a card**
> rather than −2.5. The card as written no longer helps beyond two heroes, but it is still the
> cheapest reading and still helps a pair. The first measurement's table is kept at the end of
> this note.

## The instrument

`sim/party_sim.py` is a new file. It reuses the solo simulator's parts (fate deck, foe profiles,
goblin intent deck, the starter Warrior's cards) but not its game, so every solo figure stands.

- **Heroes:** two, three or four starter Warriors (Longsword, Wooden Shield, Strong, Leather), on a
  20 × 10 board, seven squares from the goblins. Each plays a one-turn lookahead that ports the solo
  planner's scoring to the verbs the starter deck holds. Reactions, stamina, Catch Breath and the
  two refills are the solo rules. A hero at 0 Health is out of the fight.
- **Goblins:** they target the nearest hero, the most hurt of a tie, and play the solo intent deck.
- **Left out**, identically with and without Rage: spells, ground, horses, wards, the critical
  deck's riders, Taunt, and the dying rules.
- **Encounters, calibrated** so the clean party wins near 60%, where a price moves the win rate
  most (400 fights a point). Parties scale faster than linearly:
  - two heroes against **10** spears: 63.0%
  - three heroes against **15** spears: 61.5%
  - four heroes against **21** spears: 55.2%
- **Rage** sits in the first hero's deck (a Goad deals it to one target). Its swing is Strike 4,
  the card's own number (ruled the same day).
- **Careful tables:** a careful table won't end a move beside a friend holding Rage, and the holder
  won't end one beside a friend, when another square still lets them fight.

**3 seeds × 2000 fights**, mean of seeds; seed spread about ±1–2 points.

## Results

Win-rate change against the clean party of the same size (59.7 / 58.4 / 52.6%), spread formation:

| Rage reads | Rage 1 (2 / 3 / 4 heroes) | Rage 2 (2 / 3 / 4 heroes) |
|---|---|---|
| *nearest creature, ally or enemy*, any distance (as it was) | +1.3 / −2.0 / −2.6 | +2.5 / −2.0 / −3.2 |
| as it was, the swing costing 1 stamina | −1.9 / −5.1 / −5.4 | |
| **nearest ally within reach (ruled)** | **−2.5 / −4.3 / −4.5** | **−5.3 / −6.9 / −7.6** |
| allies in reach, careful table | −1.9 / −3.0 / −5.0 | |
| nearest ally, any distance | −7.4 / −8.6 / −8.2 | |

A Rage card is drawn about 1.35 times a fight. Under the ruled card, a friend is struck 0.38 /
0.58 / 0.79 times a fight; a careful table halves that (0.13 / 0.26 / 0.39).

## Findings

**The card as written was not a curse.** Every draw was a free Strike 4: no card played, no stamina
spent, and a replacement drawn. About half of those swings landed on a goblin with 5 Health, often
killing it. The other half cost a 12-Health friend Health they could spare. With two heroes it
*helped* (+3 to +4). With three or four it was within noise of nothing. *The Eager Hand*, a curse
of two Rages, was a blessing in a party fight.

**Ruled: allies only, and only in reach.** It is a cost at every party size that rises with the
dose, about **2.5 to 4.5 points a card**. That sits beside the other intruders (a Hex −3.7, carried
Wounds −1.3 to −3.7 solo).

- **Allies at any distance** is about −8 a card. That would make The Eager Hand the dearest
  affliction in the game, for a card a Goad deals on every hit.
- **A stamina charge** on the card as written costs about as much, and half its swings are still a
  gift at a foe.
- **Drawing no replacement** costs nothing measurable (first measurement).

**Playing around it is a choice with a price, not a way out.** A careful table takes under half the
friendly hits and loses about as much by fighting out of formation. The card costs either Health or
position, which is the decision it should create.

**What is not measured:**
- creatures that enrage, in their own encounters (a Berserker's drums against a party)
- a Rage on more than one hero
- fallen allies, who are passed over by rule and so never tested

## The first measurement, packed formation (superseded)

Against 10 / 14 / 19 spears in one solid column, clean party 54.2 / 62.7 / 57.4%:

| Rage reads | Rage 1 | Rage 2 |
|---|---|---|
| as it was | +3.2 / +1.2 / −1.2 | +4.1 / +0.7 / −1.7 |
| as it was, careful table | +1.3 / +0.9 / −1.0 | +3.9 / +0.8 / +1.0 |
| as it was, needing reach | +1.5 / +1.7 / −1.3 | |
| as it was, no replacement drawn | +1.8 / +1.2 / −1.5 | |
| as it was, costing 1 stamina | −0.7 / −2.0 / −3.0 | |
| nearest ally within reach | −2.0 / −2.6 / −2.7 | −4.5 / −4.7 / −7.1 |
| allies in reach, careful table | −3.2 / −2.1 / −3.7 | |
| nearest ally, any distance | −7.7 / −5.9 / −8.4 | −16.8 / −13.7 / −14.3 |
