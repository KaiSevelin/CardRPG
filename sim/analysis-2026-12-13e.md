# Rungs 3 and 4 against creatures that need them — 2026-12-13

equipment.md carried an [OPEN] note: every published encounter is 99.5% or better by Brigandine, so
the top two armour rungs were priced for monsters the simulator did not have. The bestiary has had
them for weeks: 36 attacks of Strike 5 or more out of 82.

**Method.** Four creatures were copied into `combat_sim.py`'s `FOES` from
`module/content/bestiary.mjs` and their weapons in `gear.mjs`: Strike, armour piercing (a new
`ignores` field, which `take_hit` already understood as `pierce`), Health, armour and reach. They
play the goblin intent deck, so their movement and tactics are a goblin's; what changes is how hard
they hit and how long they last. `cowardly` and `pack_tactics` are off, because neither is a goblin.
The hero is the standard Warrior (Longsword, Wooden Shield, Strong). A scratch harness over
`run_scenario`, **3 seeds × 2000 fights**, win rate, mean of seeds. Scenarios **BR–BU** are the end
rungs against the troll and the revenant.

| | Strike | Health | armour | Leather | Mail | Brigandine | Plate |
|---|---|---|---|---|---|---|---|
| **1 Forest Troll** | 6 | 20 | 2 | 16.3 | 29.3 | 46.4 | **69.0** |
| **1 Revenant** | 5 | 24 | 2 | 12.8 | 27.2 | 51.9 | **80.5** |
| 1 Smash Beetle | 7, ignores 2 | 20 | 3 | 0.3 | 0.2 | 0.8 | 1.6 |
| 3 Mercenaries | 4, reach 2 | 12 each | 3 | 0.0 | 0.0 | 0.1 | 2.8 |
| 2 Forest Trolls | 6 | 20 each | 2 | 0.0 | 0.0 | 0.1 | 1.3 |

Damage taken against the troll falls 16.3, 15.4, 14.1, 11.6 down the rungs, and fights get longer
(7.9 to 9.3 rounds), which is the hero surviving long enough to finish it.

## Findings

**The top two rungs are the dearest.** Against the troll the steps are +13, +17, +23; against the
revenant +14, +25, +29. The cliff that sits at *armour equals the enemy's Strike* against goblins
(Strike 3, rung 3) sits at rungs 3 and 4 against a Strike of 5 or 6. That is the ladder working as
written: Brigandine and Plate are for things that hit like a troll.

**The losses at every rung are the hero's offence, not the armour.** The Smash Beetle and the
Mercenaries wear armour 3, and the Warrior's Longsword with Strong is a Strike of 4, so it lands for
1. Two trolls are 40 Health for a solo hero to chew through. These are party fights, and the weapon
half is the question equipment.md §3 already answers (*against one armoured knight the crossbow
does*).

**Not measured here:** the beetle's armour piercing against a party, and Plate's weight, which these
loads keep under the carry limit.
