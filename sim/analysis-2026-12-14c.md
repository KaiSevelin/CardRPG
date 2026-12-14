# Combos in a party — 2026-12-14

way-cards §4 carried an [OPEN] item: *how a combo actually performs*. Every number in §1.6's reader
table was reasoned from the value bands. The question was *whether a +2 that costs a secondary and a
draw of the right pair beats simply playing two Strikes*, and §1.6 expected *no for one character
and yes for a party*. This note measures it with the party simulator
([analysis-2026-12-14.md](analysis-2026-12-14.md)).

## The instrument

- **The Warrior party of the Rage note:** two, three or four starter Warriors against 10 / 15 / 21
  spear goblins, where the clean party wins 59.4 / 58.4 / 52.5%.
- **Strength's pair, as authored:** the cards are read from the careers export, not copied.
  - *Shoulder Check* is a Strike primary with a secondary that puts Off-Balance on an adjacent foe.
  - *Hammerblow* is a Strike with +2 against Off-Balance, and a Move 1 secondary.
  - Off-Balance does nothing to a goblin by itself (it zeroes a Block, and goblins have none). So
    the opening's whole worth is the reader, which is what an opening is for.
- **The comparison is the same number of cards.** A card a character learns is added to the deck,
  so the pair is measured against two plain Strikes added to the same decks.
- **The opening's clock is its creator's** (core-rules 7). It lasts through everyone else's turn
  and to the end of the setter's next.
- **How the players play it:**
  - The setter lays the opening when a reader is in someone's hand at the table, and on the foe
    most friends stand beside.
  - A reader goes for an opened foe when one is in reach.
- **3 seeds × 4000 fights** a row; the seed spread is about ±1.

## Results

Win-rate change. "Against its Strikes" compares the pair with the two plain Strikes placed the same
way:

| who holds what | against its Strikes (2 / 3 / 4 heroes) | openings set | read, a fight |
|---|---|---|---|
| one hero holds both | +1.0 / −0.0 / −0.7 | 0.22–0.25 | **0.11–0.13** |
| the same, an advantage reader instead of +2 | +0.8 / +0.4 / −0.3 | 0.20 | 0.05–0.07 |
| setter on one hero, reader on another | −0.8 / −0.5 / +0.1 | 0.13–0.16 | **0.02** |
| one setter, a reader on every other hero | −0.8 / +0.4 / −0.4 | 0.13–0.33 | 0.02–0.05 |
| the same, advantage readers | +0.5 / +0.3 / +0.3 | 0.13–0.33 | 0.02–0.05 |
| **every hero holds the pair** | **+1.3 / +1.9 / +2.0** | 0.57–1.71 | 0.30–0.61 |
| any of the above, openings lasting 2 | −0.6 to +0.9 against lasting 1 | about the same | +0.00 to +0.07 |

**And any two cards cost about three points.** Two plain Strikes added to one Warrior's deck:
−3.5 / −3.2 / −2.2 against the clean party. Two on every hero: −5.5 / −7.4 / −7.5. A sixteen-card
starter deck is already the right size, and a card has to beat the Quick Hands and Second Wind it
dilutes before it is worth learning. That is leveling's own finding (*a 12-card deck pruned well
matches a full 16*), seen from the other end.

## Reading it

**A combo pair is worth what its two cards are worth as Strikes.** In one hand, the setter fires
when the reader is already there, so 60% of openings are read. But that is about 0.12 times a fight,
and a +2 that lands once in eight fights is not a number a win rate can see. The reader band is not
wrong. A reader is *worth about a card*, as §1.6 says, and it measures as one.

**Splitting the pair across two players is worse, not better.** §1.6 argued that *two cards are two
hands, which is a different and far better probability*. It is the same probability with two more
conditions on it. The setter has to be played as a secondary (0.13 times a fight). At that moment
the reader has to be in the *other* hand (about three times in ten). And that hero has to be
standing beside the same foe before the opening expires. That is about 0.13 × 0.3 × 0.5 ≈ **0.02**,
which is what was measured. One setup does serve the whole party for a round, as §1.6 says, but
there is almost never a reader there to take it.

**Duration is not the lever.** An opening lasting two of its setter's turns is read 0.00 to 0.07
times more a fight, and moves nothing. The bottleneck is how often a setter card comes up, not how
long the opening stays.

**A party built into it does gain:** +1.3 to +2.0 over the same Strikes, when every hero carries the
pair. Openings are then set 0.6 to 1.7 times a fight and read about half the time. That is the
*yes for a party* §1.6 expected, but it takes the whole table building for it, not one pair split
between two players.

**The surface is the lever, as it was for dispels.** A dispel on an action card is there 31% of
turns; a prepared spell is there always (§1.6, *a dispel wants a surface that is there when the
condition is*). A setter is the same. Strength's and Shade's setters are cards. Mind's *Rain* and
Faith's *Name the Guilty* are spells, prepared and always available. **[OPEN]** Those are the setters
to measure next. They may be what makes a split combo work.

## Ruled

**[RULED 2026-12-14]** The cards and the reader bands stay as they are: a reader is worth about a
card, and measures as one. way-cards §1.6's passage on splitting a combo is corrected to these
figures. Spell setters are recorded as the next measurement.

## What is not here

- spell and miracle setters (Rain, Name the Guilty), which are always available
- Shade's Marked pair, whose readers ignore armour and give ranged advantage; spears have no armour
  to ignore
- the harder-save band, which needs a save-based setup
- foes with Block, which Off-Balance would also strip
