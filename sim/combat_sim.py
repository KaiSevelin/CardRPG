#!/usr/bin/env python3
"""Monte Carlo combat simulator for Card RPG draft 0.2.

Plays the starter Warrior against goblins on a grid using the rules in
rules/core-rules.md and rules/starter-cards.md. Both sides are driven by
simple AIs: the warrior picks the best-scoring card pair each turn, and the
goblins follow their NPC deck.

Each Config in SCENARIOS is one rules variant; the defaults are the rules as written,
so changing a default means the rules changed too. Scenarios named "draft 0.1 ..." keep
an old rule alive so the cost of a change stays measurable.

Usage:
    python sim/combat_sim.py                 # run all scenarios
    python sim/combat_sim.py --only A,C,BI   # selected scenarios by ID
    python sim/combat_sim.py --log 1         # print one narrated fight
    python sim/combat_sim.py --fights 5000   # more fights per scenario
    python sim/combat_sim.py --legacy-starter-costs  # omit printed costs as earlier runs did
"""
import argparse
import collections
import math
import random
import statistics
from dataclasses import dataclass, field, replace
from typing import Optional

if __package__:
    from .content_baseline import BASELINE, action_card, card_costs
else:
    from content_baseline import BASELINE, action_card, card_costs

GRID_W, GRID_H = 10, 8

# **The two horses** (equipment.md 10, ruled 2026-12-13). Size 2 is not modelled: this grid has no
# figure larger than a square, so a horse is as easy to reach as its rider.
#
# `carries` is what a Move half gains from the saddle, **ruled 2026-12-13** after the first
# measurement: the horse's whole Move in place of the card's number made every Move 1 secondary a
# ride across the map, and a horse worth twice a point of armour. `replace=True` on the Config is
# that first reading, kept so the figure can be reproduced.
MOUNTS = {
    'riding': dict(hp=16, armor=0, move=8, carries=3),
    'war':    dict(hp=24, armor=1, move=6, carries=2),
}
ESCAPE_DIST = 5      # a fleeing NPC leaves the fight at the map edge, once this far from the hero
DEFAULTS = BASELINE['defaults']

# ---------------------------------------------------------------- fate deck
FATE = [card['special'].upper() if card.get('special') else card['value']
        for card in BASELINE['fate']['cards']]
FATE_SPECIALS = {key.upper(): rule for key, rule in BASELINE['fate']['specials'].items()}
FATE_RANKS = {key: rule['rank'] for key, rule in FATE_SPECIALS.items()}
FATE_RESHUFFLES = {key for key, rule in FATE_SPECIALS.items() if rule['reshuffles']}
MISS_RESHUFFLES = 'MISS' in FATE_RESHUFFLES


def rank(c):
    return FATE_RANKS.get(c, c)


def fate_apply(value, card):
    if card == 'MISS':
        return 0
    if card == 'CRIT':
        return value * 2
    if card == 'WILD':
        return max(0, value)  # the solo model uses the plain result and leaves the surge to Foundry
    return max(0, value + card)


def _fate_dist(mode):
    """Chance of each fate result, for a fresh deck (used by the AI to estimate)."""
    n = len(FATE)
    out = collections.Counter()
    if mode == 0:
        out.update(FATE)
    else:
        for i in range(n):
            for j in range(n):
                if i != j:
                    a, b = FATE[i], FATE[j]
                    out[max(a, b, key=rank) if mode > 0 else min(a, b, key=rank)] += 1
    total = sum(out.values())
    return {k: v / total for k, v in out.items()}


FATE_DIST = {m: _fate_dist(m) for m in (-1, 0, 1)}
# The even distribution as a tuple. The spell engine sums over it several thousand times a turn --
# once per candidate formula per aim point per lookahead option -- and `dict.items()` rebuilds a
# view every time. Order is preserved, so every float sum taken over it is bit-for-bit the same.
FATE_EVEN = tuple(FATE_DIST[0].items())


def read_order(cards):
    """**Read N, arranged against whoever draws next** (core-rules 6): the order a hero puts an enemy's
    top cards back in, first-drawn first.

    The low cards first, worst first, then the Miss, then the rest. The Miss is not first although it
    is the best single draw, because a drawn Miss reshuffles the deck (core-rules 6) and takes the
    rest of the arrangement with it: *-1 then Miss* is two good draws, *Miss then -1* is one.
    """
    low = sorted((c for c in cards if c not in ('MISS', 'CRIT', 'WILD') and c < 0))
    miss = [c for c in cards if c == 'MISS']
    rest = sorted((c for c in cards if not (c == 'MISS' or (c not in ('CRIT', 'WILD') and c < 0))), key=rank)
    return low + miss + rest


_READ_GAIN = {}


def read_gain(n, k, base, armour):
    """Damage a Read N on the goblins' deck keeps off the hero over the next `k` attacks, expected.

    Monte Carlo over the printed deck, cached and seeded, so the planner asks it the way it asks
    FATE_EVEN: a number about the deck, not a peek at this deck. Past a drawn Miss the rest of the
    arrangement is gone and the draws are random again, which is the same in both columns.
    """
    key = (n, k, base, armour)
    if key not in _READ_GAIN:
        hit = lambda c: max(0, fate_apply(base, c) - armour)
        mean = sum(hit(c) for c in FATE) / len(FATE)
        rng = random.Random(0)
        gain = 0.0
        trials = 4000
        for _ in range(trials):
            top = rng.sample(FATE, n)
            plain = sum(hit(c) for c in top[:k]) + max(0, k - n) * mean
            arranged, gone = 0.0, False
            for i, c in enumerate(read_order(top)[:k]):
                arranged += mean if gone else hit(c)
                gone = gone or c == 'MISS'
            arranged += max(0, k - n) * mean
            # A Miss in the random column also reshuffles, but what follows it is random either way.
            gain += plain - arranged
        _READ_GAIN[key] = gain / trials
    return _READ_GAIN[key]


def ally_read_order(cards):
    """The same arrangement for somebody you WANT to hit: best first, and the Miss last."""
    return sorted((c for c in cards if c != 'MISS'), key=rank, reverse=True) + [c for c in cards if c == 'MISS']


def ally_read_gain(n, base):
    """Damage a Read N adds to an ally's next draw at `base`, expected, the deck as printed."""
    key = ('ally', n, base)
    if key not in _READ_GAIN:
        rng = random.Random(0)
        trials, gain = 4000, 0.0
        for _ in range(trials):
            top = rng.sample(FATE, n)
            gain += fate_apply(base, ally_read_order(top)[0]) - fate_apply(base, top[0])
        _READ_GAIN[key] = gain / trials
    return _READ_GAIN[key]


class FateDeck:
    def __init__(self, rng, hexes=0, swap_miss=0, swap_worst=0, reshuffle_on_miss=MISS_RESHUFFLES,
                 wilds=0):
        self.rng = rng
        # Wilds: Shadow Magic's price, one per cast, kept until the caster sleeps (core-rules 6).
        # Like a Hex they survive the reshuffle; unlike one they play at plain value and never
        # reshuffle anything themselves. The Wild Magic deck they send you to is not modelled.
        self.wilds = wilds
        # A Hex is a permanent MISS shuffled in, and permanent means it survives the reshuffle --
        # a Miss reshuffles the deck when it is drawn (core-rules 6), so it comes straight back.
        self.hexes = hexes
        # **The other direction**: core-rules 6's "later idea: some features or level-ups replace
        # weak fate cards with better ones." A swapped Miss leaves the deck at twenty with one more
        # plain 0 in it, because a replacement is not a deletion -- deleting it would change the
        # 2/k readout by changing k as well.
        self.swap_miss = swap_miss
        # And the deck's other weak card. The -2 is the one to compare the Miss against, because
        # it is weak WITHOUT being a stopper: swapping it changes what a draw is worth and leaves
        # the reshuffle cadence exactly where it was.
        self.swap_worst = swap_worst
        # core-rules 6 as written. False keeps the Miss and takes away its reshuffle, which is the
        # only way to ask how much of the Miss's cost is the CARD and how much is the rule that
        # puts it straight back in the deck.
        self.reshuffle_on_miss = reshuffle_on_miss
        self.reshuffle()

    def reshuffle(self):
        cards = FATE[:]
        for _ in range(self.swap_miss):
            cards.remove('MISS')
            cards.append(0)
        for _ in range(self.swap_worst):
            cards.remove(-2)
            cards.append(0)
        self.cards = cards + ['MISS'] * self.hexes + ['WILD'] * self.wilds
        self.rng.shuffle(self.cards)

    def _one(self):
        if not self.cards:
            self.reshuffle()
        return self.cards.pop()

    def draw(self, mode=0):
        """mode: +1 advantage, -1 disadvantage, 0 normal."""
        picks = [self._one()] if mode == 0 else [self._one(), self._one()]
        card = picks[0] if mode == 0 else (max(picks, key=rank) if mode > 0 else min(picks, key=rank))
        if any(self.reshuffle_on_miss if p == 'MISS' else p in FATE_RESHUFFLES for p in picks):
            self.reshuffle()
        return card


# ---------------------------------------------------------------- cards
# name: (primary ops, secondary ops, reaction, copies)
#
# A strike op is ('strike', mod) or ('strike', mod, ignores) -- the third element is armour the
# STEP goes through, which is a different thing from armour the weapon goes through.
#
WARRIOR_DEFS = BASELINE['chassis']['Warrior']
WARRIOR_CARDS = {card['name']: action_card(card) for card in WARRIOR_DEFS}
WARRIOR_COSTS = {card['name']: card_costs(card) for card in WARRIOR_DEFS}
WARRIOR_SPENT = {name: spent for name, (spent, _) in WARRIOR_COSTS.items() if spent}
WARRIOR_STRAIN = {name: strain for name, (_, strain) in WARRIOR_COSTS.items() if strain}


def _crit_rider(face):
    if face.get('draws'):
        return 'both'  # keep the model's fixed replacement for a draw of two further faces
    effect = face.get('effect') or {}
    rider = effect.get('condition') or effect.get('verb')
    if rider in ('exposed', 'offBalance', 'corrode', 'blunt'):
        return rider  # the Lost Turn from Halted is outside this model
    return None


# Both combatants sample the authored Critical deck weights independently. The combat model
# approximates the riders and leaves the persistence of the actual deck to Foundry.
CRIT_DECK = tuple((face['copies'], bool(face.get('doubles')), _crit_rider(face))
                  for face in BASELINE['criticals'])
CRIT_CARDS = sum(n for n, _, _ in CRIT_DECK)


def crit_face(rng):
    """One draw: (doubles, rider)."""
    roll = rng.randrange(CRIT_CARDS)
    for n, doubles, rider in CRIT_DECK:
        if roll < n:
            return doubles, rider
        roll -= n
    return True, None


GOBLIN_CARDS = {
    # One round where the type goes for the buckles rather than the breastplate. The third element
    # of a strike op is armour the STEP ignores, the same as on the hero's side.
    'Find the Joint': [('strike', 0, None)],
    # Strike, and the target is Exposed 2 for a turn: the setup half of the two-round play.
    'Prise It Open': [('strike', 0, 'expose')],
    'Stab & Scurry': [('strike', 0, None), ('move', 2)],
    'Rush':          [('move', 3), ('strike', 0, None)],
    'Swarm':         [('move', 2), ('strike', 'swarm', None)],
    'Cower':         [('away', 3)],
    'Dirty Trick':   [('strike', 0, 'daze')],
    'Throw Rock':    [('rock',)],
}


# ---------------------------------------------------------------- weapons
# Two profiles off rules/starter-cards.md. `heavy` is what the Strong feature keys on.
#
# This exists because Ready was inert in every run before it: four of the sixteen cards carry the
# verb and there was only ever one weapon to hold, so a quarter of the deck did nothing and the
# whole item economy -- slots, the back, swapping mid-fight -- had never been measured at all.
WEAPONS = {
    #                strike  range  heavy   kg  reload  ignores N armor
    'sword':    dict(strike=3, rng=1,  heavy=True,  kg=2),
    'bow':      dict(strike=2, rng=6,  heavy=False, kg=1),   # Shortbow
    # The Lance: one hand, Heavy, Strike 5, and **from the saddle or not at all** (equipment.md 10,
    # ruled 2026-12-13). On foot it is a stick nobody can swing, which is `mounted` here.
    'lance':    dict(strike=5, rng=1,  heavy=True,  kg=3, mounted=True),
    # The rest of rules/equipment.md 3 and 4. `reload` is the claim worth measuring: a crossbow
    # cannot fire again until a Ready has gone into it, so it spends half of every other turn
    # loading, and `ignores` is what it buys with that half.
    'longbow':  dict(strike=3, rng=10, heavy=True,  kg=2),
    'crossbow': dict(strike=4, rng=8,  heavy=False, kg=3, reload=True, ignores=1),
    'heavy_crossbow': dict(strike=5, rng=10, heavy=True, kg=5, reload=True, ignores=1),
    'arquebus': dict(strike=5, rng=8,  heavy=True,  kg=4, reload=True, ignores=2),
    'musket':   dict(strike=6, rng=12, heavy=True,  kg=5, reload=True, ignores=2),
    'pistol':   dict(strike=3, rng=4,  heavy=False, kg=1, reload=True, ignores=2),
    # **An empty hand is BARE HANDS, which is a weapon.**  **[FIXED 2026-11-28]**
    #
    # This entry was `strike=None` -- *no line for the verb* -- on the reading that core-rules 4
    # says *if an equipped item has no line for a verb, you can't use that verb with that item*.
    # That sentence is about an item you are holding, and an empty hand is not one. The engine has
    # said so since 2026-11-22: `resolveAttack` walks the equipped list, finds nothing and hands
    # over `BARE_HANDS` -- **Strike 1, Light, Melee** -- and the tray's own item picker falls back
    # to it for any Strike that does not require a tag the fist has not got (`tray.mjs`).
    #
    # So the first measurement of a character with empty hands was of somebody who could not act,
    # where the game gives them a punch. **Light on purpose**, and that is the whole balance of it:
    # Strong is +1 on a *heavy* Strike, so the fist gets nothing from it.
    'none':     dict(strike=0, rng=1, heavy=False, kg=0),
}


# ---------------------------------------------------------------- implements and spells
#
# **Cast is the one verb with two sources** (core-rules 4, *Two kinds of casting*): an implement's
# Cast line, or a prepared spell. Same half, and not the same object -- a wand fires as often as
# you draw a Cast half, and a prepared formula fires **once** and is then gone until a long rest
# (core-rules 4, *Casting spends the preparation*).
#
# Both are held in ONE record shape, so nothing downstream has to ask which it is holding:
#
#   power            damage the formula deals; 0 for one that deals none
#   rng              squares it reaches
#   area             radius in squares; 0 is a single target
#   heal/shake/block what it does instead of damage, in currencies this file already had
#   condition        what it hangs on the target, with its `duration` and `intensity`
#   aimed            an area that spares your side; without it an area is a **Blast**
#   ignores_armour   armour counts 0 against it
#   ignores_block    round a shield rather than through it -- inert against a goblin, which
#                    carries armour and has no Block, so it is recorded and never read
#   health           its printed Health cost, paid every cast
#   strength         slot cost, and **0 for an implement**, because an implement prepares nothing
#
# **A Blast catches the caster, and goes through their armour.** core-rules 11 is explicit about
# the first half -- *Blast: everyone in the area, enemies, allies and you, if you're in it* -- and
# a Fire Wand is a Blast 1, so a cast at an adjacent goblin burns the hero too. **The first
# measurement of the Caster deck was taken without it and read +7.1**; it is the one rule in the
# spell engine whose absence flattered a chassis.
#
# **The armour half is new (ruled 2026-11-27) and it came out of this file.** Charged through
# armour, the deterrent was switched off exactly where it was needed: a caster in Plate took
# `max(0, 2 - 4)` from their own wand, which is nothing. So a Blast's damage to the hero who set
# it off is not reduced by armour -- you are inside it rather than facing it -- and nothing an
# area does to a goblin changes, which is what keeps it off the `ignores N armor` economy.
#
# Neither half is reduced by Block either, and that one is not a ruling: a Block is a reaction to
# somebody else's attack, and this is the hero's own.
#
# **A condition cast on a goblin does something now.**  **[BUILT 2026-11-28]**
#
# This paragraph used to say the opposite, and it was the largest thing the spell engine was
# missing: `apply_cond` wrote the hero's record, nothing anywhere read a condition on a goblin, so
# a formula whose whole effect was a condition estimated at zero and sat in its slot for ever. A
# creature carries a list of its own now, and three kinds of condition reach it -- a burn or a
# poison **bites** at the start of its turn and can finish it, **Dazed** costs it the second step
# of its intent (core-rules 9), and **Exposed** makes its armour count 0 where armour is read.
# Movement conditions reach it too, though the AI does not price them: the world is right and the
# estimate is conservative, which is the direction every gap in this file leans.
#
# **What it bought, counted rather than claimed: of the 36 formulas the graph grants, the engine
# could cast 3 and casts 7; of the 157 a menu can offer, 14 became 26; and the schools with
# something castable went from 11 to 14 of 29.** The four that joined the granted list are
# *Scorch*, *Wither*, *Boil* and *Frost*.
#
# **What is left is a different job.** `FOE_READABLE` names the flags this file can act on, and the
# conditions outside it -- the four openings, Prone's melee advantage, Compelled, Invisible,
# Silenced, Stunned, and the Blessed/Cursed pair that shuffle a card into a fate deck -- do not
# want anything more on the creature. They want a reader on the **hero's** side of an attack, or a
# fate deck that is per creature rather than per type (core-rules 6). 18 formulas wait on that, and
# `casts_condition_lost` counts them when one is cast.
IMPLEMENTS = {
    # **The whole of it: content/gear.mjs holds exactly two items with a Cast line**, and the
    # validator pins that count. A third here would be a weapon the game does not sell.
    'fire_wand': dict(name='Fire Wand', power=2, rng=4, area=1, kg=0, hands=1),
    # The Staff's whole Cast line is *Heal 3* -- so `power` is 0 and the 3 is the heal -- and it
    # is two-handed, which means holding it IS the other hand. That is the trade way-cards 3.4 and
    # the caster deck's note both turn on, and it is why the Wand is what the deck is measured on.
    'staff':     dict(name='Staff of Healing', power=0, heal=3, rng=2, kg=2, hands=2),
}

# Formulas off content/way-mind.mjs and content/way-faith.mjs, quoted rather than invented: every
# number below is the `effect` block of the spell of that name. `careers_sim.py` builds the same
# records from `careers.json` instead, so this table is for writing a scenario by hand.
SPELLS = {
    'Open the Vein':      dict(name='Open the Vein', strength=1, power=3, rng=2,
                               ignores_block=True, health=1),
    'The Borrowed Hand':  dict(name='The Borrowed Hand', strength=2, power=4, rng=4,
                               ignores_block=True),        # its price is Taint, which is not here
    'Lay On':             dict(name='Lay On', strength=1, heal=2, rng=3),
    'No Step Back':       dict(name='No Step Back', strength=2, block=2, area=2),
    'Shake It Off':       dict(name='Shake It Off', strength=2, shake=3, rng=3),
    'The Unbound Tongue': dict(name='The Unbound Tongue', strength=1, shake=1, rng=3),
    # Condition-only, and here to BE the inert case: Grave Chill is a real spell of a real school
    # and this file cannot play it. A scenario that prepares it measures a caster holding nothing.
    'Grave Chill':        dict(name='Grave Chill', strength=2, condition='dazed', duration=1,
                               area=2, aimed=True),
}

# ---------------------------------------------------------------- reaction formulas
# **The nine reaction spells, and the one of them a solo fight against goblins can resolve.**
#
# A reaction spell is prepared, answers somebody else's action, and is paid for with **one upright
# card out of your hand plus a point of stamina** (core-rules 3, 2026-12-05). That price is the
# thing this table exists to measure: nothing in the rules derives it, and it is the first price in
# the game charged in cards for something that is not a card.
#
# What cannot be measured here, and why -- this is the whole list, so a scenario cannot quietly
# imply otherwise:
#
#   | formula | trigger | why not here |
#   |---|---|---|
#   | Breath of the Spirit | mend | heals an ALLY; this file is one hero |
#   | Bear It for Them | mend | an ally's condition onto you; no ally |
#   | Turn Aside | mend | doubles an ally's Block; no ally |
#   | The Turning Tide | mend | an ally redraws fate; no ally |
#   | Shake It Off | mend | sheds an ally's condition; no ally |
#   | Unmake | cast | answers an enemy CAST; goblins do not cast |
#   | The Mirror | cast | the same, one gate wider |
#   | Hold to the Bargain | check | answers a failed CHECK; a fight makes none |
#   | **The Close Work** | **deflect** | **an enemy's Strike hits the nearest other enemy** |
#
# So eight of the nine need a party or an enemy caster, and the ninth is measurable exactly as
# written. It is also the **strongest kind** -- a deflect moves the whole blow onto the other side,
# where a mend answers one afterwards -- so what it says about the price is an **upper bound**: if
# a card and a point of stamina is too cheap for this one, it is too cheap for all nine; if it is
# about right for this one, the other eight are being charged for less.
WARDS = {
    'The Close Work': dict(name='The Close Work', strength=2, deflect=True, melee_only=True),
}


# ---------------------------------------------------------------- armour
# rules/equipment.md 1.2: the ladder runs 1 to 4 and buys the difference with KILOGRAMS rather
# than coin, and the top two rungs are Heavy Armor, which blocks the Sidestep reaction
# (core-rules 10). Both halves of that price have to be in the same measurement or the ladder
# reads as four rungs of free upgrade.
# [RULED 2026-12-29] Body armour is split: `armor` is always on and `block` meets the first attack
# of each round, renewed at the hero's turn and never tied to a Defend (equipment.md 5). The rung
# is still the key a config names, and no longer the armour itself.
ARMOUR = {
    0: dict(kg=0,  heavy=False, armor=0, block=0),  # nothing
    1: dict(kg=5,  heavy=False, armor=1, block=0),  # Leather
    2: dict(kg=9,  heavy=False, armor=1, block=1),  # Mail Shirt
    3: dict(kg=12, heavy=True, armor=2, block=1),   # Brigandine
    4: dict(kg=20, heavy=True, armor=2, block=2),   # Plate
}


def armour_rung(cfg):
    """The rung a config names; one off the ladder is a bare number of armour and no Block."""
    return ARMOUR.get(cfg.armor, dict(armor=cfg.armor, block=0))

# core-rules 4: the limit is 40 kg, over it you are Burdened (Slowed), over half again
# Overloaded (Burdened, and 2 random cards are Spent).
CARRY_LIMIT = DEFAULTS['carryLimit']
# The cards in your hand that cannot be played at all (core-rules 8). 'Wound' was compared by
# name in six places in this file, which is the same defect the engine had on the JavaScript side
# and was fixed there on 2026-11-08: a second dead card added to one of the six and not the others
# would have been playable in a simulator and not in the game, and the numbers would still have
# looked fine. A set, so a third one is a word here.
DEAD = {'Wound', 'Compulsion'}

# core-rules 8: a single hit of this much past armor leaves a Wound.
WOUND_AT = DEFAULTS['woundAt']


# ---------------------------------------------------------------- foes
# Enemy profiles. `spear` and `bow` are the goblins every published number was measured against;
# the rest exist for one question equipment.md 1.2 asks and nothing had ever answered -- armour is
# subtracted from EVERY hit, so is a point of it worth the same against four enemies striking for
# 3 as against one striking for 12? These hold the group's damage per round at 12 and vary only
# how it is divided, which is the cliff-edge claim itself rather than a monster I invented.
FOES = {
    'spear':  dict(rng=1, ranged=False),
    'bow':    dict(rng=6, ranged=True),
    'brute':  dict(rng=1, ranged=False, dmg=6,  hp=10),   # two of these: 12 a round, 20 HP
    'ogre':   dict(rng=1, ranged=False, dmg=12, hp=20),   # one of these: 12 a round, 20 HP
    # Armoured infantry, for the other claim worth testing (equipment.md 3): "against five goblins
    # the bow wins; against one armoured knight the crossbow does." These are a goblin spear and
    # nothing else -- same damage, same Health, same tactics -- with Brigandine or Plate on, so a
    # weapon comparison across them changes one number and not the encounter.
    'guard':  dict(rng=1, ranged=False, armor=3),
    'plated': dict(rng=1, ranged=False, armor=4),
    # **Real creatures, for the two armour rungs nothing here could test** (equipment.md 3: *rungs 3
    # and 4 have no opponent*). Copied from the bestiary (module/content/bestiary.mjs) and their
    # weapons (gear.mjs): Strike, armour-piercing, Health, armour and reach. They play the goblin's
    # intent deck, so their move and tactics are a goblin's -- what changes is how hard they hit
    # and how long they last. See analysis-2026-12-13e.md.
    'troll':     dict(rng=1, ranged=False, dmg=6, hp=20, armor=2),             # Forest Troll, Troll Fists
    'beetle':    dict(rng=2, ranged=False, dmg=7, hp=20, armor=3, ignores=2),  # Smash Beetle, Tail Club
    'revenant':  dict(rng=1, ranged=False, dmg=5, hp=24, armor=2),             # Revenant, Grave-Cold Hands
    'mercenary': dict(rng=2, ranged=False, dmg=4, hp=12, armor=3),             # Mercenary, Halberd
}

def foe(name):
    return FOES[name]


def foe_damage(gd, fallback):
    """**What a creature hits for right now**, which is not always what its profile prints.

    The profile's own `dmg` if it has one and the scenario's goblin damage if it does not -- a
    spear and a bow are *the* goblin and carry no number of their own -- less whatever The Weapon
    Gives has taken off it. `fallback` is `cfg.goblin_dmg` and is passed rather than reached for,
    because this is read from the planner as well as from the creature's turn.

    It exists because `daze_worth` read `cfg.goblin_dmg` for every creature on the board, so an
    ogre swinging for 12 was priced at a spear's 3 and **no Daze was ever worth casting on
    anything**. A number that is right for the commonest case and silently wrong for the rest is
    the shape this file has caught under several names.
    """
    return max(0, (foe(gd['weapon']).get('dmg') or fallback) - gd.get('blunted', 0))


def foe_armour(gd):
    """**What a creature's armour counts right now**, which is not always what it is wearing.

    `Exposed` zeroes it (core-rules 7), and until 2026-11-28 nothing in this file could say so,
    because nothing in this file read a condition on a goblin at all. Two places asked a creature
    for its armour -- the hero's Strike and the hero's Cast -- and both asked the profile, so the
    one condition in the game whose whole point is to beat armour beat nothing.

    It takes the creature's **dict** rather than a Sim triple, because both shapes have one: the
    planner's `[pos, hp, g]` hands over `g[2]` and the Game's own loop hands over `g`.
    """
    if any(CONDITIONS[c['key']].get('zeroes_armour') for c in gd.get('conds', ())):
        return 0
    return max(0, foe(gd['weapon']).get('armor', 0) - gd.get('corroded', 0))


# ---------------------------------------------------------------- conditions
# Only these conditions have simulator behavior. The keys below translate the rules the model
# reads, leaving other Foundry flags available in the export for callers that support them.
_MODELED_CONDITIONS = ('dazed', 'slowed', 'burning', 'poisoned', 'frozen', 'exposed', 'prone',
                       'grappled', 'offBalance', 'wet', 'marked', 'blessed', 'cursed')
_CONDITION_FIELDS = {
    'blocksSecondary': 'blocks_secondary', 'halvesMove': 'halves_move', 'valued': 'valued',
    'damagePerTurn': 'damage', 'reducesMove': 'reduces_move', 'zeroesArmour': 'zeroes_armour',
    'zeroesBlock': 'zeroes_block', 'opening': 'opening', 'noDuration': 'no_duration',
    'liftable': 'liftable',
}


def _condition_flags(key):
    authored = BASELINE['conditions'][key]
    flags = {local: authored[remote] for remote, local in _CONDITION_FIELDS.items()
             if remote in authored}
    if 'cancels' in authored:
        flags['cancels'] = tuple(authored['cancels'])
    if BASELINE['moveIcon'] in authored.get('blocks', ()):
        flags['blocks_move'] = True
    if authored.get('temporaryFate'):
        flags['fate'] = authored['temporaryFate'].upper()
    if key == 'prone':
        # Approximate standing up as a movement reduction. Melee advantage is handled in the
        # Foundry resolver instead of its condition table.
        flags.update(enemy_melee_advantage=True, reduces_move=True)
    return flags


CONDITIONS = {key: _condition_flags(key) for key in _MODELED_CONDITIONS}

def shakeable(key):
    c = CONDITIONS[key]
    return not c.get('opening') and not c.get('no_duration')


# Catch Breath recovers exactly this many, all or nothing: the Exhausted threshold, so a
# breath buys one turn that is not Exhausted and no more (core-rules 8).
BREATH_RECOVERY = DEFAULTS['breathRecovery']
# What Overloaded takes off your stamina (core-rules 4, 8). Two, which is what it used to take off
# the deck -- the number is unchanged, the currency is not.
OVERLOADED_STAMINA = DEFAULTS['overloadedStamina']
# There is no Brace (2026-12-11): a card whose reaction cannot answer is kept.

# **What a point of the hero's own Health costs them**, hurt and whole. Two things spend it: a
# formula with a printed Health price, and a Blast that catches the caster (core-rules 11).
#
# It is deliberately **dearer than healing is worth** -- `Game.score` values a point healed at 1.2
# hurt and 0.3 whole -- and that is a judgement rather than a derivation. Under exact symmetry a
# hero above half their Health prices their own blood at 0.3, which makes a Blast at their own feet
# nearly free: the AI would aim one there whenever it caught one more goblin. That is the model's
# logic rather than the rule's, so blood is priced above it.
#
# **This is the second of the two invented numbers in the spell engine**, after `cast_prep_cost`,
# and it is one pair read by both sides rather than a figure typed twice. The first draft had
# 1.2/2.0 in the candidate choice and a flat 1.5 in the aim-point choice, which is two prices for
# one thing -- the defect this file has caught three times under other names.
BLOOD_HURT, BLOOD_WHOLE = 2.0, 1.2


def spell_health(spell, whp):
    """A formula's Health price right now: printed, or half of what you have (rounded up), which
    is *The Last Drop*'s `halfCurrent` and how resolve.mjs reads it."""
    if spell.get('half_current'):
        return -(-max(0, whp) // 2)
    return spell.get('health', 0)

# **What a condition on a creature can actually do in this file.** A condition whose every flag is
# outside this tuple is applied, counted and inert -- `casts_condition_lost` is that count, and it
# used to be the count of EVERY condition cast, because none of them did anything to a goblin.
#
# What is missing and why: the four **openings** need a card that reads one on a target, and the
# hero's side of the critical deck is the only thing in the game that would; **prone**'s melee
# advantage needs the hero's Strike to ask the target what it is carrying; **blessed** and
# **cursed** shuffle a card into a fate deck that is per TYPE on this side (core-rules 6), so one
# curse would fall on every goblin at once and that is a modelling decision rather than a line.
FOE_READABLE = ('damage', 'zeroes_armour', 'blocks_secondary',
                'blocks_move', 'halves_move', 'reduces_move')


def cond_pain(key, value, turns):
    """**What carrying a condition for `turns` costs the character**, in HP.

    One formula read from both ends: `cond_relief` subtracts it when a Shake takes one off, and the
    cast estimate adds it when the hero's own Blast puts one on. Two numbers for one condition is
    the defect this file has caught under four names.

    A condition that costs the secondary is worth about a Move 1 plus the half itself, which is the
    1.5 -- the one invented figure here, and it has been in `cond_relief` since Shake Off was
    modelled rather than being new.
    """
    return value * turns + (1.5 * turns if CONDITIONS[key].get('blocks_secondary') else 0)


@dataclass
class Config:
    name: str = 'baseline'
    hp: int = DEFAULTS['startingHealth']
    armor: int = 1
    strike_base: int = 3          # Longsword
    strong: bool = True           # Strong feature: +1 Strike with Heavy items
    shield_def: int = 2           # Wooden Shield
    potions: int = 1
    hand_size: int = DEFAULTS['handSize']
    goblins: tuple = ('spear', 'spear', 'spear')
    goblin_hp: int = 5
    goblin_dmg: int = 3           # Goblin Spear / Goblin Shortbow Strike value (draft 0.2)
    pack_tactics: bool = True     # advantage on melee Strike if another goblin is adjacent to target
    cowardly: bool = True         # flee, escape at map edge
    cowardly_mode: str = 'self'   # 'self': flees below half its own Health
                                  # 'group': the survivors break once half the group is down
    first: str = 'initiative'     # initiative | players | goblins
    # 'initiative' draws the real thing (core-rules 3): every goblin gets its own slot, so
    # they act scattered around the hero's turn. 'players'/'goblins' force one side to act
    # first as a block, which is what draft 0.1's group turns did -- kept for comparison.
    heavy_hits: bool = False
    cb_threshold: int = 3         # catch breath when draw pile empty and hand <= this
    double_strike: bool = True    # Weapon Swap secondary is Strike (False: Move 1)
    persistent_block: bool = True  # Defend primary blocks every attack until your next turn
    # Fear cards shuffled into the deck at the start, which is how a fight against something
    # with `terrify` begins (core-rules 8). Each one, when drawn, moves the hero one square
    # directly away from the nearest goblin and then LEAVES the game -- a replacement is drawn, so
    # the hand never comes up short. What it costs is the square, which is the only intruder priced
    # that way and the reason it needs its own model rather than a deck_cut.
    fear: int = 0
    # Compulsion: dead cards that ALSO forbid Catch Breath while one is in hand (core-rules 8).
    # The interesting one, because it is the card that makes every other action-deck intruder cost
    # what it is supposed to: dilution cannot bite until the draw pile empties, and this is what
    # stops the hero emptying it on their own terms.
    compulsion: int = 0
    # Confusion in the GOBLINS' deck: drawn as that type's intent, it means the type has no plan
    # and each may only Move this round (core-rules 3 draws intent one card per type).
    confusion: int = 0
    # Hex: extra permanent MISS cards in the hero's fate deck. Not a new card -- a Miss already is
    # one, and Shadow Magic buys the same mechanism willingly, one permanent Wild per formula.
    hex: int = 0
    # **What replacing a weak fate card is worth** (core-rules 6's recorded "later idea", and the
    # first per-character luck this project has measured). `fate_swap_miss` takes the Miss out of
    # the HERO's deck and puts a plain 0 in its place; the goblins' deck is untouched, because a
    # swap is a thing a character owns.
    fate_swap_miss: int = 0
    # The -2 replaced the same way. It is the control for the Miss: equally a weak card, and not a
    # stopper, so whatever it is worth is worth it WITHOUT any help from the reshuffle.
    fate_swap_worst: int = 0
    # **Shadow Magic's price**: Wild cards in the hero's fate deck, as if they had cast that many
    # Shadow formulas earlier today. See analysis-2026-12-13b.md.
    wilds: int = 0
    # core-rules 6 as written is True. False is not a proposal -- it is the isolate: keeping the
    # Miss and removing its reshuffle separates what the card costs from what the rule that deals
    # it again costs.
    fate_reshuffle_on_miss: bool = MISS_RESHUFFLES
    # --- permanent injuries (core-rules 8). Four of the fourteen are measurable here. ---
    # Bad Leg: every Move value you play is -1. A slate, not a card, so it never dilutes anything
    # -- which makes it the clean test of what tempo alone is worth.
    bad_leg: int = 0
    # --- the proposed Critical, for testing "nothing reaches you at armour 4" ---
    # A Critical that finds the gap: it still doubles, and the doubled figure ignores armour.
    # Doubling alone already scales badly against a high rung -- at armour 4 a strike-3 crit does
    # 6-4=2 -- so the question is whether ignoring armour puts the threat back without making a
    # crit against an unarmoured hero worse than it is now (5 today, 6 under this).
    crit_pierces: bool = False
    # And whether Block answers it. A crit nobody can Block makes the 5% card un-answerable, which
    # is a bigger change than the armour half: Block is the player's own reaction, not a coat.
    crit_unblockable: bool = False
    # Keeping the Critical as the damage-doubler and giving the armour-ignoring job to the ONE +2
    # instead. Same frequency -- one card in twenty -- and it needs no new card, which matters
    # because the fate deck is a universal resolver: it is drawn for checks, saving throws, heals,
    # initiative and the injury draw, and every face it has means something on every one of those.
    # "Ignores armour" does not, so a face that said only that would be a blank on most draws.
    plus2_pierces: bool = False
    # **A Critical always gets at least one point through** (core-rules 5). On by default, because
    # it is the rule now rather than a proposal: 15 of the roster's 112 creatures could not hurt a
    # character in Plate at all without it. False re-runs the old arithmetic.
    crit_floor: bool = True
    # **An intent card in the goblins' deck that ignores N armour** (core-rules 3, 5).
    #
    # The point of the dial is the deck, not the card: an intent deck is 7 to 14 cards and intent
    # is drawn once per TYPE, so when a piercing card comes up EVERY goblin acts on it. One card
    # in nine fires about once a fight, and five spears all going through two points of armour in
    # the same round is a different number from one of them doing it.
    pierce_intent: int = 0
    # The condition route: an intent that Exposes rather than piercing. A boolean now that Exposed
    # zeroes armour -- there is no depth left to sweep, only whether the card is in the deck.
    expose_intent: bool = False
    # **The critical deck**: a Critical draws what it did instead of simply doubling (core-rules 5).
    #
    # Ten cards -- 4 double, 2 Exposed, 2 Off Balance, 1 Halted, 1 draw-two-others -- so doubling
    # falls from certain to 40% and the other six buy something a doubled number could not. Both
    # sides draw from it, so this dial moves the goblins as well as the hero.
    crit_deck: bool = False
    # Whether a condition face doubles the damage **as well as** applying its effect, rather than
    # instead of it. The deck as written is either/or; this is the one dial on it.
    crit_deck_rides: bool = False
    # Shattered Nerves: no reactions in round 1. The engine knows rounds rather than
    # per-character firsts, and so does this.
    shattered_nerves: bool = False
    deck_cut: int = 0             # remove N cards from the action deck
    deck_cut_random: bool = False  # False: the weakest N (a deck-building choice)
                                   # True: N at random (Overloaded, core-rules 4)
    max_rounds: int = 40
    # What Dirty Trick inflicts. 'dazed' is the printed card; the others are here to price the
    # ladder against it (conditions.md 2.1), since "Poisoned N is Burning N plus Dazed" was an
    # assertion until it could be measured.
    # A second weapon slung on the back (core-rules 4): drawing from it is free, slinging costs a
    # Ready. '' is the old behaviour -- one weapon, and Ready does nothing.
    sling: str = ''
    # What the warrior starts with in hand. 'sword' is every published number, and 'none' is an
    # empty hand -- which is what a caster has, one of them holding a wand.
    weapon: str = 'sword'
    # --- casting (core-rules 4) ---
    # What is in the casting hand, out of IMPLEMENTS. '' is a character with no implement at all,
    # whose Cast halves have only the prepared route and go dry when the slots do.
    implement: str = ''
    # The formulas PREPARED, in order, as records of the shape SPELLS holds. Preparation happens
    # between fights (core-rules 4) so this is a loadout and never a decision inside the fight.
    spells: tuple = ()
    # --- reaction formulas (core-rules 3) ---
    # Names out of WARDS, prepared the same way `spells` are and spent the same way: a cast drains
    # the slate until a long rest, so each of these fires **once a fight** at most.
    wards: tuple = ()
    # **What a reaction cast costs, which is the number being measured.** 1 and 1 is the rule as
    # written: an upright card out of the hand and a point of stamina. 0 and 0 is the isolate --
    # the same formula, free -- and the gap between them is what the price is worth. Nothing in the
    # rules derives either figure, which is why both are dials rather than constants.
    ward_card: int = 1
    ward_stamina: int = 1
    # **What a preparation is worth NOT spending**, per point of strength. The first of the spell
    # engine's two invented numbers -- `BLOOD_HURT`/`BLOOD_WHOLE` is the other -- and it has to
    # exist: a cast that burns a strength-3 formula to do what the wand would have done is a waste,
    # nothing in the rules prices it, and an AI that cannot see it would empty every slot in round
    # one. 0.8 is about a quarter of a Strike, so the AI spends a formula where it buys a kill or a
    # heal it needs and keeps it otherwise.
    cast_prep_cost: float = 0.8
    # What the second half of an extra turn (*The Last Drop*) adds to the bolt the turn would cast
    # again: an invented number, and printed beside every figure measured with it.
    extra_turn_worth: float = 2.0
    # Whether the cards played in *The Last Drop*'s second turn spend stamina. True is the card as
    # printed; False is the variant measured 2026-12-13, where the turn is outside the budget.
    extra_turn_stamina: bool = True
    # *Wall of the Sphere* laid crosswise instead of as the engine lays it (2026-12-13 variant).
    wall_across: bool = False
    # **A mount** ('' none, 'riding', 'war'): the rider's Move half moves at the horse's Move, an
    # untrained rider's attacks draw with disadvantage, and a rider whose horse drops is thrown --
    # Prone, and on foot for the rest of the fight. `horse_hit_share` is how many blows the enemy
    # aims at the horse rather than the rider: the rules leave it to the GM, so it is invented.
    mount: str = ''
    riding_trained: bool = True
    horse_hit_share: float = 0.33
    mount_replaces_move: bool = False
    # **The second refill** (core-rules 3, ruled 2026-11-22): your hand is topped back up as your
    # own turn begins, not only at the top of the round. Every figure published before 2026-12-13
    # was measured without it; `turn_refill=False` reproduces them.
    turn_refill: bool = True
    # *Nothing At All* (Asceticism 5): the deck is four cards, all of them in hand, and any two
    # halves may be played -- two primaries included. Read as ruled 2026-12-13: a played card comes
    # back to the hand at the end of your turn, stamina is spent as normal, and Catch Breath works
    # as usual (which, with nothing ever in the discard, is never).
    ascetic: bool = False
    # The *any two halves* half of it, separable so the two halves of the feature can be priced
    # apart: False plays the ordinary primary and secondary.
    ascetic_any_halves: bool = True
    # A variant measured 2026-12-13: the four come back, but a turn is one half of one card.
    ascetic_one_half: bool = False
    # Another: the four are dealt at random from the whole deck as the fight begins, not chosen.
    ascetic_random: bool = False
    # **Strain N** (core-rules 8): *printed on a half, and paid as part of playing it -- discard N
    # other cards from your hand. If you can't pay it in full, you can't play the half.* Shaped
    # like `spent_cards` and not the same thing: Spent takes the card you played out of the fight,
    # Strain takes OTHERS out of this round. `{name: {'P': 1}}`. None uses the printed starter
    # costs if the deck is omitted. A supplied map is the experiment's whole Strain table.
    #
    # It exists because the caster deck's *The Long Word* is the game's first Strain card, and
    # without this its +2 was free -- the second place the first measurement of that chassis
    # flattered it, after the Blast that did not catch the caster.
    strain_cards: Optional[dict] = None
    # **Armour against a Blast of your own** -- the reading before 2026-11-27, kept so the cost of
    # the ruling stays measurable, which is what every `draft 0.1 ...` scenario in this file is for.
    # False is the rule: *you set it off and you are inside it rather than facing it.* True puts the
    # coat back, and at armour 4 that made a Blast 1 on yourself cost nothing whatever.
    blast_armour: bool = False
    # Everything carried that is not armour, weapons or the shield: pack, rope, loot. The kit a
    # starter Warrior carries is already in the armour and weapon kilograms, so 0 is the baseline
    # and this is the dial that makes Plate's weight bite (core-rules 4).
    extra_kg: int = 0
    shield_kg: int = 3            # Wooden Shield
    # Sidestep had a name on Advance and no behaviour anywhere, so every number published before
    # 2026-10-30 was measured with one of the starter deck's reactions inert. False restores that,
    # which is how the old figures are reproduced and how the reaction is priced.
    # core-rules 8's two Wound events. Nothing in the engine issued a Wound until 2026-11-07, so
    # every figure this file published before then was measured in a game where one never arrived --
    # the same shape as `sidestep`, and False reproduces those numbers the same way.
    #
    # It is the rule, so it is the default. What it costs, measured over 6000 fights a cell against
    # the published encounters: -0.0 against three spears, -1.3 against four, -1.2 against five,
    # -0.2 against two spears and two bows. A mean of -0.7, which is inside the noise on a single
    # encounter and not worth re-measuring the published figures over.
    #
    # The reason it is that small is the threshold: a Goblin Spear is 3 against armour 1, so only a
    # CRITICAL -- which doubles -- reaches five past armour. 0.2 Wounds a fight.
    wounds: bool = True
    # **The dial core-rules 8 left open, and declined 2026-12-13**: a drawn Wound stays in hand until
    # a Catch Breath instead of going at the end of the turn. It compounds -- three carried Wounds
    # cost -17 held, against -3.7 discarded. See analysis-2026-12-13c.md.
    wound_sticky: bool = False
    # Wounds brought in from an earlier fight: they stay until a long rest (core-rules 8), so they
    # start in the deck rather than arriving in the discard.
    carried_wounds: int = 0
    # **A named reach into the discard** (core-rules 8, *But a named thing may*): once a fight, the
    # first turn it gains anything, the `recall` best cards of the discard swap places with the
    # worst of the hand. Free here, so the figure is what the reach is worth before its price.
    # `recall_random` is the control: the same count, but whichever cards come out of the pile.
    # See analysis-2026-12-13d.md.
    recall: int = 0
    # **The breath as it was before 2026-12-13**: two stamina AND two random cards from the discard
    # back to the draw pile, refused with fewer than two in the discard. The engine and core-rules 8
    # move no cards -- a breath is two stamina, up to the maximum -- so False is the game. True
    # reproduces every figure published before the change, which was not re-measured.
    breath_moves_cards: bool = False
    recall_random: bool = False
    sidestep: bool = True
    # Which reading of core-rules 11 to play. The sentence is "an enemy that ENDS ITS MOVEMENT next
    # to you hands you a Sidestep", introduced by "leaving is free, arriving is answered" -- and the
    # letter and the intent are not the same rule:
    #
    #   'arrival': it must have taken a step AND have been non-adjacent before it. What "arriving"
    #              plainly means, and the stricter reading.
    #   'any':     it ended a move adjacent, even if it was adjacent already and only shuffled.
    #              What the sentence literally says -- and it hands the defender a free reposition
    #              almost every turn, because a goblin in your face "ends its movement" there.
    #
    # The two are worth measuring against each other, because a rule whose wording is load-bearing
    # should know what the wording is worth.
    sidestep_mode: str = 'arrival'
    # None derives Heavy Armor from the rung, which is the rule. Setting it False keeps armor 4 and
    # hands the reaction back, which is the only way to charge Plate's two prices separately.
    heavy_armor: object = None
    # **What a Daze on a creature is worth to a hero with no allies, as a multiplier on the
    # derived figure.**  **[MEASURED 2026-11-28]**
    #
    # A DIAL and not a constant, for the reason `blast_armour` is one: the derivation in
    # `daze_worth` is defensible and what it derives is *damage prevented*, which `score` prices at
    # exactly what *damage dealt* is worth -- and those are not the same good. A point dealt
    # advances a kill and a kill stops everything that creature would have done; a point prevented
    # leaves it standing.
    #
    # **0.0 because 1.0 was measured and lost.** At the symmetric price the AI casts a pure Daze
    # and the result is **never better and sometimes worse**: across the three formulas whose whole
    # effect is a Daze and four encounters, the AI reached for it in **eight of the twelve cells**:
    # seven came out negative, the eighth flat, and **not one came out positive** (-0.45 against
    # two guards, -0.40 against an ogre, 2000 fights a cell). Any one of those is inside the noise
    # floor; seven of seven the same way is not. At 0.0 the formula is held and every cell returns
    # to the baseline exactly.
    #
    # **What that does NOT establish**, and the reason this is a dial rather than a deleted term:
    # the runs cannot tell 0.0 from 0.5 -- at both the formula is barely cast -- so the true price
    # is *low*, not demonstrably nothing. Nor do they say where the error is. It may be that
    # `daze_worth` is too high, or that the halves it is weighed against are undervalued.
    #
    # **And it is a statement about this model, not about the condition.** A Daze buys a turn
    # somebody else spends, and this simulator has one hero (core-rules 7 is explicit that the
    # game's answer to conditions is your allies). A party model turns this back to 1.0 and should.
    # **Whether a figure in the way gives the HERO's shots cover too** (core-rules 11).
    # **[BUILT 2026-11-28]**
    #
    # `has_cover` has been in this file since its first commit and has only ever been asked on one
    # side: a goblin archer whose line crosses another goblin shoots at disadvantage, and the hero
    # shooting past a goblin at the one behind it never did. core-rules 11 does not take sides --
    # *anyone standing in the way, an ally as readily as an enemy* -- so the asymmetry was a gap
    # rather than a rule, and it flattered the hero in every archer scenario.
    #
    # **False keeps every published figure exactly where it is**, which is the whole reason this is
    # a dial: cover from figures is worth about five points of win rate in scenario D, so turning
    # it on symmetrically is a decision about a corpus of measurements and not a bug fix. True is
    # the rule as written, and `analysis-2026-11-28.md` carries what it costs.
    cover_both_ways: bool = False
    daze_worth_scale: float = 0.0
    goblin_condition: str = 'dazed'
    goblin_cond_value: int = 0     # intensity, for a `valued` condition
    goblin_cond_dur: int = 1
    # Swap one copy of Strike for a card whose secondary is Shake Off 1, to price a dispel.
    shake_card: bool = False
    card_overrides: dict = field(default_factory=dict)
    # Stamina: how many cards you may PLAY in a fight, as a stat on the actor rather than as
    # your deck size. **Ruled 2026-11-12**, replacing the variant measured on 2026-11-01.
    #
    # Today the deck IS the stamina, which has a defect: acquiring any card makes you last longer
    # and pruning a bad one makes you last less, so a card's contents and a character's endurance
    # are the same number. Stamina separates them -- the collection decides what you can do, the
    # stat decides how long you can keep doing it.
    #
    # **[CHANGED 2026-11-28] 14 is the default now, which is the rule.** It was 0 -- the old
    # reading, where the deck IS the stamina -- for the sixteen days after the rule changed, so
    # every figure this file published in that time was measured under a rule the game had already
    # replaced. Fourteen is `CARDRPG.stamina` in config.mjs and the number core-rules 8 measured:
    # *stamina 14 reproduces the four published encounters within 3.7 points, because a hero under
    # the old rule plays about 17 cards in a hard fight.*
    #
    # 0 still reproduces the old reading, which is what every `draft 0.1 ...` scenario is for.
    # With it on:
    #   - **a card you play costs 1**, as a primary, a secondary or a reaction, and whether it is
    #     discarded or Spent. Nothing you did not play costs any: a Wound discarded at the end of
    #     your turn, a Fear resolving as it is dealt, a card knocked out of your hand by a heavy
    #     hit and Overloaded's two are all free, because none of them was played.
    #   - **the whole deck comes to the fight and cycles for nothing.** An empty draw pile with
    #     stamina left is shuffled back from the discard, so a thin collection means the same
    #     cards come round sooner rather than a shorter fight.
    #   - **at 0 the rest of the draw pile is discarded**, which is what makes you Exhausted
    #     through the rule that already exists rather than through a new state.
    #   - **Catch Breath moves 2 cards back AND regains 2 stamina.** Under this rule a breath that
    #     moved only cards would buy nothing, because the deck already feeds itself.
    #
    # 2026-11-01's variant capped cards DRAWN and brought only min(stamina, collection), so that
    # document's section 2 table is not reproducible from this code. Deliberate: one dial for one
    # concept beats two stamina rules living in one simulator.
    stamina: int = DEFAULTS['stamina']
    # Which reading of the wall. True: at 0 you play nothing and react with nothing until a
    # breath. False: only the draw pile is gone, so the hand in front of you still plays out and
    # a big hand is worth a second helping of stamina. See scratchpad note of 2026-11-12.
    stamina_hard: bool = True
    # The whole action deck, as {name: (primary, secondary, reaction, copies)}. None is the starter
    # Warrior's sixteen, which is every published figure. careers_sim.py sets it to what a Way
    # graph career actually holds, so the deck under test is content rather than a scenario knob.
    deck: object = None
    # Cards printed **Spent** (way-cards 1.3), as {name: halves} where halves is 'P', 'S' or 'PS'.
    # Playing that half puts the card out of the fight instead of into the discard, so a breath
    # never brings it back. Two Signatures are printed this way -- Assassin's *One Opening* and
    # Berserker's *Red Mist* -- and without this they were the only cards in the game whose price
    # was free. The AI still plays them as soon as they are worth a half, which if anything spends
    # them sooner than a player would.
    spent_cards: Optional[dict] = None
    # Earlier default Warrior runs omitted printed costs. A custom deck still uses its own maps.
    legacy_starter_costs: bool = False
    # ---- Signatures that are FEATURES rather than cards, for careers_sim.py.
    #
    # Three of the six are expressible here; the other three are not, and saying which is which is
    # the point of listing them:
    #   *The Wall*            (Guardian)  -> wall
    #   *Nothing Gets Through* (Ironclad)  -> armor_doubles_overloaded
    #   *Loaded Before the Bell* (Musketeer) -> first_shot_bonus
    #   *The Opening*         -- advantage against anyone carrying an opening. Nothing sets an
    #                            opening in a SOLO fight, so its true value here is zero and
    #                            modelling it would be inventing an ally.
    #   *Cleave to the Bone*  -- moves the Wound threshold, and Wounds are not in this simulator.
    #   *One Trick*           -- prepare from any school; there is no spell engine.
    wall: bool = False                      # your Blocks last until your turn (Block here always does)
    armor_doubles_overloaded: bool = False  # armour counts double while Overloaded
    first_shot_bonus: int = 0               # the first shot of a fight is +N
    carry_limit: int = CARRY_LIMIT          # raised by a career's carry grants


def cheb(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]))


def neighbours(p):
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if dx or dy:
                q = (p[0] + dx, p[1] + dy)
                if 0 <= q[0] < GRID_W and 0 <= q[1] < GRID_H:
                    yield q


def step_toward(pos, target, blocked):
    """Best free neighbour that gets strictly closer (Chebyshev), or None."""
    now = cheb(pos, target)
    cands = [q for q in neighbours(pos) if q not in blocked and cheb(q, target) < now]
    return min(cands, key=lambda q: (cheb(q, target), math.dist(q, target)), default=None)


def step_toward_ground(pos, target, blocked, ground):
    """`step_toward`, preferring a square with no ground in it when one gets as close.

    A creature walks round a wall of fire if going round costs it nothing; it does not take the
    long way. Ties only -- the same distance, measured the same way -- so with no ground on the
    map this is `step_toward` exactly and nothing published moves.
    """
    now = cheb(pos, target)
    cands = [q for q in neighbours(pos) if q not in blocked and cheb(q, target) < now]
    return min(cands, key=lambda q: (cheb(q, target), q in ground, math.dist(q, target)), default=None)


def sphere_squares(kind, origin, toward, across=False):
    """The squares a Sphere spell lays, as the engine lays them (ground.mjs `squaresFor`).

    `line`: three squares straight out from the caster toward `toward`, starting one ahead -- the
    engine aims a line by the caster's facing, so it runs *at* the enemy. `across=True` is the
    variant laid crosswise, centred two squares out, which is what a reader of *wall* expects.
    `area`: five squares, a plus, centred on `toward`. The engine does not place an area at all
    (the GM draws it), so the shape is this file's choice and printed beside every figure.
    """
    ox, oy = origin
    dx = (toward[0] > ox) - (toward[0] < ox)
    dy = (toward[1] > oy) - (toward[1] < oy)
    if kind == 'line':
        if across:
            cx, cy = ox + 2 * dx, oy + 2 * dy
            px, py = -dy, dx
            sq = [(cx + k * px, cy + k * py) for k in (-1, 0, 1)]
        else:
            sq = [(ox + n * dx, oy + n * dy) for n in (1, 2, 3)]
    else:
        cx, cy = toward
        sq = [(cx, cy), (cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)]
    return [q for q in sq if 0 <= q[0] < GRID_W and 0 <= q[1] < GRID_H and q != origin]


def step_away(pos, threat, blocked):
    best, best_d = None, cheb(pos, threat)
    for q in neighbours(pos):
        if q not in blocked and cheb(q, threat) > best_d:
            best, best_d = q, cheb(q, threat)
    return best


def has_cover(a, b, figures):
    ax, ay, bx, by = a[0] + .5, a[1] + .5, b[0] + .5, b[1] + .5
    for i in range(1, 60):
        t = i / 60
        c = (math.floor(ax + (bx - ax) * t), math.floor(ay + (by - ay) * t))
        if c != a and c != b and c in figures:
            return True
    return False


# ---------------------------------------------------------------- game
class Sim:
    """Snapshot of the board the warrior AI can play forward (real or expected)."""

    def __init__(self, game):
        w = game.w
        self.game = game
        self.wpos, self.whp, self.block, self.potions = w['pos'], w['hp'], w['block'], w['potions']
        self.gobs = [[g['pos'], g['hp'], g] for g in game.gobs if g['hp'] > 0]
        self.dmg = self.killp = self.healed = 0.0
        # Which preparations are spent, as the Sim's own copy. This is what makes two Cast halves
        # in one turn cost **two** preparations instead of casting the same formula twice, and it
        # is the only way the lookahead can ever see the second one as worth less than the first.
        self.prepared = [p['spent'] for p in w['prepared']]
        # Health a spell charged for itself. Healing is scored and harm taken is not, so without
        # this a formula that costs blood would read as free.
        self.paid = 0.0

    def alive(self):
        return [g for g in self.gobs if g[1] > 0]

    def run(self, ops, real):
        cfg = self.game.cfg
        # The weapon is Sim-local so the lookahead sees the swap: a Ready in the same turn makes the
        # Strike after it better, which is the only way the AI can ever value one.
        if not hasattr(self, 'weapon'):
            self.weapon = self.game.w['weapon']
            self.loaded = self.game.w['loaded']
        for op in ops:
            kind = op[0]
            if kind == 'move':
                alive = self.alive()
                if not alive or any(cheb(self.wpos, g[0]) == 1 for g in alive):
                    continue
                target = min(alive, key=lambda g: (cheb(self.wpos, g[0]), g[1]))
                # The hero does not walk into its own Sphere: an empty set unless one is laid.
                blocked = {g[0] for g in alive} | set(self.game.ground)
                for _ in range(self.game.move_mod(op[1])):
                    if cheb(self.wpos, target[0]) <= 1:
                        break
                    nxt = step_toward(self.wpos, target[0], blocked)
                    if nxt is None:
                        break
                    self.wpos = nxt
            elif kind == 'strike':
                prof = WEAPONS[self.weapon]
                # An unloaded crossbow is a stick: the Strike is spent and nothing happens.
                if prof.get('reload') and not self.loaded:
                    continue
                # And a Lance off the horse is one too.
                if prof.get('mounted') and not self.game.horse:
                    continue
                reach = [g for g in self.alive() if cheb(self.wpos, g[0]) <= prof['rng']]
                if not reach:
                    continue
                adj = reach
                # Strong is +1 with Heavy items only (starter-cards.md Features).
                value = (max(0, prof['strike'] - self.game.blunt_lost)
                         + op[1] + (1 if cfg.strong and prof['heavy'] else 0))
                # *Loaded Before the Bell*: you begin loaded and the fight's first shot is +2.
                if cfg.first_shot_bonus and self.game.s['shots_fired'] == 0 and prof.get('reload'):
                    value += cfg.first_shot_bonus
                # Ranged in melee: disadvantage while an enemy is adjacent (core-rules 11).
                ranged_pen = prof['rng'] > 1 and any(
                    cheb(self.wpos, g[0]) == 1 for g in self.alive())

                # **And a figure in the way, which only the goblins ever suffered.** Same rule and
                # the same helper, asked from the hero's end: core-rules 11 says *anyone standing
                # in the way*, so a shot that crosses another goblin is a shot at disadvantage.
                # Off by default because it moves published numbers -- see the Config note.
                def blocked(g):
                    if not cfg.cover_both_ways or prof['rng'] <= 1:
                        return False
                    return has_cover(self.wpos, g[0],
                                     {o[0] for o in self.alive() if o is not g})

                # Armour comes off every hit, and `ignores N` is what a crossbow or a firearm
                # buys with its reload (equipment.md 1.3) -- and what a card can buy on its own,
                # which is the half this file was missing. The two add: a Heavy Swing with a Mace
                # goes through three points, and core-rules 5 says armour only.
                step_ignores = op[2] if len(op) > 2 else 0
                def soak(g):
                    return max(0, foe_armour(g[2]) - prof.get('ignores', 0) - step_ignores)

                def est(g):
                    e = pk = 0.0
                    # **`blocked` and deliberately not `ranged_pen`.** A target behind a body is
                    # worth less than one in the clear, so the AI shoots the one it can see. The
                    # melee penalty is left out because it is the same for every candidate -- and
                    # because putting it in would move the published figures with the dial OFF,
                    # which is the float-ordering lesson of 2026-11-26 in another costume.
                    for c, p in FATE_DIST[-1 if blocked(g) else 0].items():
                        d = max(0, fate_apply(value, c) - soak(g))
                        e += p * min(d, g[1])
                        pk += p * (d >= g[1])
                    return e, pk
                target = max(adj, key=lambda g: (est(g)[1], -g[1]))
                if real:
                    shaded = blocked(target)
                    if shaded:
                        self.game.s['hero_cover_disadv'] += 1
                    # Disadvantage does not stack: one body in the way and an enemy at your elbow
                    # are the same -1 (core-rules 6).
                    card = self.game.fate_w.draw(-1 if (ranged_pen or shaded or self.game.saddle_pen()) else 0)
                    landed = fate_apply(value, card)
                    # **The hero draws from the same deck** (core-rules 5), which this file did not
                    # model at all until 2026-11-09: a hero's Critical always doubled here while a
                    # goblin's drew a face, so every figure for this deck was its effect on the
                    # hero as a DEFENDER and none of its cost to the hero as an attacker.
                    #
                    # The doubling half is modelled and the rider half is not: a goblin has no
                    # armour to The Armour Gives, no Block to take, and nothing here reads a condition on a
                    # goblin. So these figures understate what the hero GETS from the deck and are
                    # honest about what it COSTS them, which is the safe direction for a number
                    # used to decide a weighting.
                    if card == 'CRIT' and cfg.crit_deck:
                        doubles, rider = crit_face(self.game.rng)
                        if not doubles and not cfg.crit_deck_rides:
                            landed = value
                        if rider == 'blunt':
                            target[2]['blunted'] = target[2].get('blunted', 0) + 1
                        # **The other two faces that beat armour, which landed on nothing until
                        # 2026-11-28.** *The Weak Spot* is 2 cards in 12 and *The Armour Gives* is 1, and
                        # the comment above has said since 2026-11-09 that a goblin has *no armour
                        # to The Armour Gives, no Block to take, and nothing here reads a condition on a
                        # goblin*. Two of those three have stopped being true: a goblin carries
                        # armour in three of the six profiles, and carries conditions now. Exposed
                        # goes on after the blow it arrived with, on the hero's clock, like every
                        # other rider.
                        elif rider in ('exposed', 'both'):
                            self.game.apply_cond('exposed', 1, by='w', on=target[2])
                        if rider in ('corrode', 'both'):
                            target[2]['corroded'] = min(
                                foe(target[2]['weapon']).get('armor', 0),
                                target[2].get('corroded', 0) + 1)
                            self.game.s['foe_corrode'] += 1
                    d = max(0, landed - soak(target))
                    self.game.stat_fate(card)
                    if prof.get('reload'):
                        self.loaded = False
                        self.game.s['shots_fired'] += 1
                    self.game.log(f"  Warrior strikes goblin {target[2]['id']} (base {value}, fate {card}) -> {d} dmg")
                    target[1] -= d
                    self.dmg += min(d, max(0, target[1] + d))
                else:
                    e, pk = est(target)
                    self.dmg += e
                    self.killp += pk
                    target[1] = 0 if pk >= .5 else target[1] - e
                    if prof.get('reload'):
                        self.loaded = False
            elif kind == 'cast':
                self.do_cast(op, real)
            elif kind == 'defend':
                # [RULED 2026-12-27] Blocks add for everyone (core-rules 4): only a bonus group caps
                # stacking. *The Wall* is a duration now, and Block here already lasts the round.
                self.block += cfg.shield_def
            elif kind == 'blockn':
                # A printed Block N, which is not a shield: it ADDS to whatever is already up.
                # Way of Strength spends a half on it (Shoulder to Shoulder, Shield Wall), so it
                # has to be worth something on a turn that is also striking.
                self.block += op[1]
            elif kind in ('heal', 'use'):
                if kind == 'use':
                    if self.potions <= 0:
                        continue
                    self.potions -= 1
                    amount = 4
                else:
                    amount = op[1]
                if real:
                    card = self.game.fate_w.draw(0)
                    amount = fate_apply(amount, card)
                    self.game.stat_fate(card)
                gain = min(amount, cfg.hp - self.whp)
                self.whp += gain
                self.healed += gain
                if real:
                    self.game.log(f"  Warrior {'drinks potion' if kind == 'use' else 'heals'} +{gain} HP -> {self.whp}")
            elif kind in ('shake', 'lift'):
                # The lookahead has to SEE the saving or the AI will never spend a half on it.
                # Prevented harm is scored like healing, which is what it is: HP that stays on.
                saved = self.game.cond_relief(op[1] if kind == 'shake' else 99, lift=(kind == 'lift'))
                if real:
                    (self.game.lift() if kind == 'lift' else self.game.shake(op[1]))
                else:
                    self.healed += saved
            elif kind == 'ready':
                # One Ready either reloads what is in your hands or swaps it for what is on your
                # back (core-rules 4). With nothing slung and nothing to load it is the old no-op.
                if WEAPONS[self.weapon].get('reload') and not self.loaded:
                    self.loaded = True
                    if real:
                        self.game.s['reloads'] += 1
                elif cfg.sling:
                    self.weapon = cfg.sling if self.weapon != cfg.sling else cfg.weapon
                    self.loaded = not WEAPONS[self.weapon].get('reload') or self.loaded
            # taunt: no effect in this test (solo hero)

    # ------------------------------------------------------------ casting
    def cast_options(self):
        """(slot index or None, record) for everything a Cast half can resolve this instant.

        The index is the preparation it would spend and None is the implement, which spends
        nothing. A formula is dropped from the list when its own Health cost would kill the
        caster, because a price you cannot pay is not an option.
        """
        out = [(i, p['spell']) for i, p in enumerate(self.game.w['prepared'])
               if not self.prepared[i] and spell_health(p['spell'], self.whp) < self.whp]
        if self.game.cfg.implement:
            out.append((None, IMPLEMENTS[self.game.cfg.implement]))
        return out

    def own_blood(self):
        """What a point of this hero's own Health costs them, as the lookahead projects it.

        Off the Sim's own `whp` rather than the Game's, because a turn that heals first and casts
        second is a turn that paid the cheaper price, and the lookahead has to see that.
        """
        return BLOOD_HURT if self.whp <= self.game.cfg.hp / 2 else BLOOD_WHOLE

    def cast_soak(self, spell, g):
        """Armour against this formula. `ignores_block` is not here: a goblin has no Block."""
        if spell.get('ignores_armour'):
            return 0
        return foe_armour(g[2])

    def turns_left(self):
        """**How many turns the hero can expect to still be standing.**

        Health over what the living are dealing, at least one. Nothing invented: `foe_damage` and
        `armour_now` are the same two readers the creature's own turn uses, and the sum is the
        thing the hero is actually racing.

        It exists for one job -- **a condition pays over time and the hero may not be there to
        collect.** `foe_cond_worth` credits only the ticks inside this horizon, which is why a
        *Boil* is worth six points against four goblins in rags and two against two brutes: the
        same formula, a different number of turns to spend it in.

        **A measured correction, not a guessed one.** Credited in full, a long burn outbid the wand
        and cost the Caster **6.4 points of win rate** against two brutes -- the AI set a fire that
        would finish in three turns during a fight it was going to lose in one. The alternative was
        a discount rate, which would have been a third invented number in this file; the hero's own
        Health divided by the damage coming at them is a quantity the fight already has.
        """
        incoming = sum(max(0, foe_damage(o[2], self.game.cfg.goblin_dmg)
                           - self.game.armour_now()) for o in self.alive())
        return max(1, math.ceil(self.whp / max(1, incoming)))

    def foe_cond_worth(self, spell, g):
        """**What hanging this formula's condition on that goblin is worth**, in `score`'s currency.

        The three things this file can read, each priced in what it actually changes:

        - **damage** is damage, capped by what is left of the creature and carrying the same kill
          bonus the damage path uses, because a burn that finishes something finishes it;
        - **Exposed** is worth the armour it takes off, once for each turn it lasts -- the hero
          lands about one blow a turn -- so it is worth 4 against Plate and **nothing** against a
          goblin in rags, which is the proportionality conditions.md 8 argues for;
        - **Dazed** is worth a share of a hit, off `daze_worth`.

        Everything else returns 0 and is applied anyway. That is deliberate: the world is right and
        the AI is conservative, so a formula is never chosen for something this file cannot see --
        the error can only ever be a spell held that was worth casting, and `casts_held` counts it.
        """
        key = spell.get('condition')
        if not key:
            return 0.0
        f = CONDITIONS[key]
        # The duration it prints, cut to the turns the hero has left to collect it in. The first
        # tick is never cut: `turns_left` has a floor of one, and a burn bites at the START of the
        # victim's turn (core-rules 7), so one tick always lands before the creature swings again.
        turns = min(max(1, spell.get('duration', 1)), self.turns_left())
        value = max(0, spell.get('intensity', 1)) if f.get('valued') else 0
        worth = 0.0
        if f.get('damage') and value:
            total = value * turns
            # **The kill bonus is divided by how long the kill takes**, which is the one piece of
            # this the first draft got wrong and a run caught.
            #
            # `+4` is what removing a body is worth beyond its last point of Health -- every turn
            # it does not act. A burn that finishes something on its second tick buys none of
            # those: the creature takes its turn and *then* dies of it. Priced flat, a Burning 2
            # (2) outbid the wand and **cost the Caster 4.5 points of win rate** against four
            # spears -- the AI spent Cast halves setting fires instead of firing, and the goblins
            # went on hitting while they burned.
            #
            # Immediate damage is one turn and divides by one, so nothing already published moves:
            # this term exists only for a condition.
            if total >= g[1]:
                worth += min(total, g[1]) + 4.0 / math.ceil(g[1] / value)
            else:
                worth += total
        if f.get('zeroes_armour'):
            worth += foe_armour(g[2]) * turns
        if f.get('blocks_secondary'):
            worth += self.game.daze_worth(g[2]) * turns
        return worth

    def cast_targets(self, spell, rng, power=0):
        """(who it lands on, whether it also lands on the caster).

        A single target is the one most likely to die. An area is aimed at a square and hits
        everything within `area` of it (core-rules 11) -- **including the caster, unless the item
        prints Aimed rather than Blast.** So the aim point is a trade and not a maximum: three
        goblins and yourself is often worse than two goblins and not.

        The candidate aim points are the **goblins' own squares**, not every square in range. That
        is a restriction on the hero -- a player may aim a Blast at empty ground to catch two and
        spare themselves -- so this understates the wand, which is the safe direction.
        """
        alive = self.alive()
        reach = [g for g in alive if cheb(self.wpos, g[0]) <= rng]
        if not reach:
            return [], False
        area = spell.get('area', 0)
        if not area:
            # **A formula that deals no damage picks by what its condition is worth**, because
            # *most likely to die* is the same answer for everybody when nothing dies: the old key
            # ranked a condition-only formula by the lowest Health in reach, which is why an
            # Exposed would have gone on the goblin it mattered least against.
            #
            # A formula that DOES deal damage keeps the old key exactly, so no figure already
            # published moves. That is the same care the float-ordering regression of 2026-11-26
            # earned: the AI picks on a strict `>`, so a sum folded differently is a different
            # choice. The condition still reaches the estimate -- it is the aim that is unchanged.
            if not power and spell.get('condition'):
                return [max(reach, key=lambda g: (self.foe_cond_worth(spell, g), -g[1]))], False

            def killp(g):
                soak = self.cast_soak(spell, g)
                return sum(p for c, p in FATE_EVEN
                           if max(0, fate_apply(power, c) - soak) >= g[1])
            return [max(reach, key=lambda g: (killp(g), -g[1]))], False
        blast = not spell.get('aimed')
        # No armour: your own Blast goes through it (core-rules 11).
        own = self.game.armour_now() if self.game.cfg.blast_armour else 0
        mine = sum(max(0, fate_apply(power, c) - own) * p for c, p in FATE_EVEN)

        def worth(g):
            caught = [o for o in alive if cheb(g[0], o[0]) <= area]
            self_hit = blast and cheb(self.wpos, g[0]) <= area
            # Expected HP off them against expected HP off us, at the same fate distribution.
            them = sum(min(max(0, fate_apply(power, c) - self.cast_soak(spell, o)), o[1]) * p
                       for o in caught for c, p in FATE_EVEN)
            # And what it hangs on every one of them, which is the whole of an area whose effect is
            # a condition: an aim point that catches three is worth three Dazes.
            them += sum(self.foe_cond_worth(spell, o) for o in caught)
            return them - self.own_blood() * (mine if self_hit else 0.0)

        pick = max(reach, key=worth)
        return ([o for o in alive if cheb(pick[0], o[0]) <= area],
                blast and cheb(self.wpos, pick[0]) <= area)

    def read_value(self, n):
        """What a Read N on the goblins' deck is worth from here, in `score`'s currency.

        The attacks it reaches are the ones coming before the hero's next turn: a goblin within two
        squares or with a bow. Each point of damage kept off is priced at what the hero's own Health
        is worth to them now, the same price a formula's Health cost is charged at.
        """
        coming = [g for g in self.alive()
                  if cheb(self.wpos, g[0]) <= 2 or foe(g[2]['weapon'])['ranged']]
        if not coming:
            return 0.0
        cfg = self.game.cfg
        base = round(sum(foe_damage(g[2], cfg.goblin_dmg) for g in coming) / len(coming))
        k = min(n, len(coming))
        return self.own_blood() * read_gain(n, k, base, self.game.armour_now())

    def ground_place(self, spell, rng):
        """Where the hero lays a Sphere spell: its squares, or None when there is nowhere useful.

        The line runs at the nearest goblin from the hero (or across, the variant). The area goes
        on whichever goblin in range has the most others inside the plus around it.
        """
        alive = self.alive()
        if not alive:
            return None
        cfg = self.game.cfg
        if spell['ground']['shape'] == 'line':
            near = min(alive, key=lambda g: cheb(self.wpos, g[0]))
            if cheb(self.wpos, near[0]) <= 1:
                return None
            return sphere_squares('line', self.wpos, near[0], across=cfg.wall_across) or None
        best, best_n = None, 0
        for g in alive:
            if cheb(self.wpos, g[0]) > rng:
                continue
            sq = sphere_squares('area', self.wpos, g[0])
            n = sum(1 for o in alive if o[0] in sq)
            if n > best_n:
                best, best_n = sq, n
        return best

    def ground_value(self, spell, rng):
        """What laying it is worth from here, in `score`'s currency. Invented, and printed beside
        every figure measured with it.

        The line is worth its condition once for every melee goblin still closing (it is in their
        road, and the ones that go round pay a step); the area is worth its damage and condition
        for every goblin inside it now, twice, since it stays.
        """
        sq = self.ground_place(spell, rng)
        if not sq:
            return 0.0
        gd = spell['ground']
        cond = dict(condition=gd['cond'], duration=1, intensity=1) if gd.get('cond') else None
        alive = self.alive()
        v = 0.0
        if gd['shape'] == 'line':
            closing = [g for g in alive if not foe(g[2]['weapon'])['ranged'] and cheb(self.wpos, g[0]) >= 2]
            for g in closing[:3]:
                v += 1.0 + (self.foe_cond_worth(cond, g) if cond else 0.0)
        else:
            for g in alive:
                if g[0] in sq:
                    v += 2 * (min(gd.get('dmg', 0), g[1]) + (self.foe_cond_worth(cond, g) if cond else 0.0))
        return v

    def debt_target(self):
        """*Measure of the Debt*'s mark: the living goblin nearest to dying."""
        alive = self.alive()
        return min(alive, key=lambda g: (g[1], cheb(self.wpos, g[0]))) if alive else None

    def debt_value(self, health):
        """What the Health is worth from here, if the marked one dies this round.

        It has to die to the rest of THIS turn -- a solo hero has nobody acting after them who could
        do it -- so the chance is read off how much it has left against a bolt: certain at a bolt's
        damage or under, a third above it. Invented and printed beside every figure measured with it.
        """
        g = self.debt_target()
        if g is None:
            return 0.0
        likely = 1.0 if g[1] <= 4 else 0.3
        return likely * min(health, self.game.cfg.hp - self.whp + health) * self.own_blood()

    def ally_read_value(self, n):
        """*The Reading* on a companion's deck, with the hero's own deck standing in for it.

        A proxy and named as one: the rules forbid a diviner their own deck, and the simulation has
        no companion, so this asks what Read 3 is worth to **a companion who fights like the hero**.
        The next draw is the hero's next bolt, which every goblin in its blast shares.
        """
        if not self.alive():
            return 0.0
        hits = max(1, min(self.game._board['clump'], len(self.alive()))) if getattr(self.game, '_board', None) else 1
        return hits * ally_read_gain(n, 4)

    def extra_turn_value(self, mod, floor):
        """What *The Last Drop*'s second turn is worth from here: see its branch of cast_estimate."""
        cfg, w = self.game.cfg, self.game.w
        if not self.alive():
            return 0.0
        if w['budget'] is not None and w['budget'] < 3:
            return 0.0
        if not w['draw'] and len(w['hand']) < 4:
            return 0.0
        impl = IMPLEMENTS.get(cfg.implement) if cfg.implement else None
        # The bare implement: the card that cast *this* spell is not in the next turn's hand.
        again = self.cast_estimate(impl, 0, 0) if impl else 0.0
        return again + cfg.extra_turn_worth

    def cast_estimate(self, spell, mod, floor):
        """What casting this formula right now is worth, in the currency `Game.score` uses."""
        cfg = self.game.cfg
        rng = max(spell.get('rng', 1), floor)
        v = 0.0
        power = spell.get('power', 0)
        cond = spell.get('condition')
        # **A formula with nothing but a condition has targets too**, which is the whole of what
        # was missing: this branch was `if power`, so a Grave Chill never reached `cast_targets`,
        # estimated at 0 and was held every time it came up. 23 of the 138 formulas in the two
        # pools are that shape.
        if power or cond:
            if power:
                # A printed modifier adds to the formula's own, and **nothing at all to a formula
                # that deals no damage** (core-rules 4) -- which is why it is inside this branch.
                power += mod
            targets, self_hit = self.cast_targets(spell, rng, power)
            for g in targets:
                if power:
                    soak = self.cast_soak(spell, g)
                    for c, p in FATE_EVEN:
                        d = max(0, fate_apply(power, c) - soak)
                        v += p * (min(d, g[1]) + 4 * (d >= g[1]))
                # Added after the inner loop and 0.0 for a formula with no condition, so the
                # arithmetic of every figure already published is untouched -- the lesson the
                # float-ordering regression of 2026-11-26 cost two days of measurements.
                v += self.foe_cond_worth(spell, g)
            if self_hit:
                if power:
                    # Priced where healing is priced, and at a premium when we are already hurt:
                    # the hero's own HP is the only resource in this file they cannot buy back.
                    # And no armour comes off it (core-rules 11).
                    own = self.game.armour_now() if self.game.cfg.blast_armour else 0
                    mine = sum(max(0, fate_apply(power, c) - own) * p for c, p in FATE_EVEN)
                    v -= mine * self.own_blood()
                # **A Blast's condition catches the caster as well as its damage does.**
                # core-rules 11 says *enemies, allies and you*, and it does not say *the damage
                # only*. Priced through `cond_pain`, which is what a Shake taking the same
                # condition off is worth -- one price for one thing, read from both ends.
                if cond:
                    v -= cond_pain(cond, max(0, spell.get('intensity', 1))
                                   if CONDITIONS[cond].get('valued') else 0,
                                   max(1, spell.get('duration', 1)))
        if spell.get('heal'):
            gain = min(spell['heal'], cfg.hp - self.whp)
            v += gain * (1.2 if self.whp <= cfg.hp / 2 else 0.3)
        if spell.get('block'):
            v += 0.5 * spell['block'] * max(1, min(len(self.alive()), 3))
        if spell.get('shake'):
            v += self.game.cond_relief(spell['shake'])
        if spell.get('kill'):
            # A kill is worth what the creature had left and the kill bonus the damage path pays.
            reach = [g for g in self.alive() if cheb(self.wpos, g[0]) <= rng]
            if reach:
                v += max(g[1] for g in reach) + 4
        if spell.get('read'):
            v += self.read_value(spell['read'])
        if spell.get('debt'):
            v += self.debt_value(spell['debt'])
        if spell.get('ground'):
            v += self.ground_value(spell, rng)
        if spell.get('read_ally_proxy'):
            v += self.ally_read_value(spell['read_ally_proxy'])
        if spell.get('extra_turn') and self.alive():
            # **A second turn is worth what this turn could do again**: it begins on a topped-up
            # hand (core-rules 3), so its Cast half is the implement's bolt from where things
            # stand now, and `extra_turn_worth` is the other half. Nothing when the turn could
            # not be played: no stamina for two cards, or no deck to top the hand up from.
            #
            # A flat figure was tried first, 2026-12-13, and it was wrong in an instructive way:
            # the same 12 in round 1, with every goblin out of reach, as with two in reach. It
            # was cast into empty turns and burned their cards, and a free extra turn measured
            # 15 to 19 points WORSE than none, which is the lookahead's fault and not the card's.
            v += spell.get('turns', 1) * self.extra_turn_value(mod, floor)
        # A formula's printed Health cost is the same blood as a Blast's, and priced the same.
        v -= self.own_blood() * spell_health(spell, self.whp)
        v -= cfg.cast_prep_cost * spell.get('strength', 0)
        return v

    def do_cast(self, op, real):
        """One Cast half: two possible sources, and the preparation is spent either way."""
        mod = op[1] if len(op) > 1 else 0
        # A printed range is a **floor and not a replacement** (core-rules 4): whichever reaches
        # further wins, so a card that reaches 6 lengthens a touch spell and never shortens a bolt.
        floor = op[2] if len(op) > 2 else 0
        # An item the half **requires** to be played at all. Only the one tag reaches this file:
        # a card that wants something **Arcane** in hand -- *The Sharp Word* does -- cannot be
        # played without an implement, because both entries in IMPLEMENTS are tagged arcane in
        # gear.mjs and nothing else here is. The half is spent finding that out, the same way an
        # unloaded crossbow spends a Strike.
        if len(op) > 3 and op[3] and not self.game.cfg.implement:
            if real:
                self.game.s['casts_unarmed'] += 1
            return
        opts = self.cast_options()
        if not opts:
            # A Cast half with nothing behind it. **This is the number the caster deck exists to
            # make small**, and the number an implement-less caster's hand is mostly made of.
            if real:
                self.game.s['casts_dry'] += 1
            return
        scored = sorted(((self.cast_estimate(sp, mod, floor), slot, sp) for slot, sp in opts),
                        key=lambda t: -t[0])
        value, slot, spell = scored[0]
        if value <= 0:
            # Nothing any of them does can be seen from here. A preparation is worth more in the
            # slot than spent on nothing, and firing an implement at nothing is not casting -- so
            # the half is held either way and the counter is where a condition-only school shows.
            if real:
                self.game.s['casts_held'] += 1
            return
        rng = max(spell.get('rng', 1), floor)
        if slot is not None:
            self.prepared[slot] = True
        health = spell_health(spell, self.whp)
        if health:
            # Its own blood, and it can never be the thing that kills you.
            self.whp = max(1, self.whp - health)
            self.paid += health
        if real:
            self.game.s['casts'] += 1
            self.game.s['casts_prepared' if slot is not None else 'casts_implement'] += 1
        if spell.get('heal'):
            amount = spell['heal']
            if real:
                card = self.game.fate_w.draw(0)
                amount = fate_apply(amount, card)
                self.game.stat_fate(card)
            gain = min(amount, self.game.cfg.hp - self.whp)
            self.whp += gain
            self.healed += gain
            if real:
                self.game.log(f"  Warrior casts {spell.get('name', 'a formula')} "
                              f"+{gain} HP -> {self.whp}")
        if spell.get('block'):
            self.block += spell['block']
        if spell.get('shake'):
            if real:
                self.game.shake(spell['shake'])
            else:
                self.healed += self.game.cond_relief(spell['shake'])
        if spell.get('kill'):
            # *The Silent Knife*: one adjacent enemy is dead, with no draw of any kind. The most
            # dangerous one in reach, which is the same choice an estimate of it makes.
            reach = [g for g in self.alive() if cheb(self.wpos, g[0]) <= rng]
            if reach:
                g = max(reach, key=lambda g: g[1])
                self.dmg += g[1]
                self.killp += 1
                if real:
                    self.game.s['silent_kills'] += 1
                    self.game.log(f"  Warrior casts {spell.get('name', 'a kill')}: goblin {g[2]['id']} is dead")
                g[1] = 0
            return
        if spell.get('read'):
            # *The Reading*: Read N on the goblins' fate deck, never the hero's own. The lookahead
            # is credited with what it is expected to keep off, as the extra turn is below.
            n = spell['read']
            self.dmg += self.read_value(n)
            if real:
                deck = self.game.fate_g
                if not deck.cards:
                    deck.reshuffle()
                top = deck.cards[-n:]
                # The draw pile pops from the end, so the first card drawn goes last.
                deck.cards[-len(top):] = list(reversed(read_order(top)))
                self.game.s['reads'] += 1
                self.game.log(f"  Warrior casts {spell.get('name', 'a Read')}: the goblins draw "
                              f"{read_order(top)} next")
            return
        if spell.get('ground'):
            # *Wall of the Sphere* and *The Sphere Entire*: ground of the hero's element.
            sq = self.ground_place(spell, max(spell.get('rng', 1), floor))
            self.dmg += self.ground_value(spell, max(spell.get('rng', 1), floor))
            if real and sq:
                self.game.lay_ground(spell, sq)
            return
        if spell.get('debt'):
            # *Measure of the Debt*: a Judged enemy that dies this round pays the hero Health. Judged
            # is assumed -- this is the reader's ceiling -- and the payment is made in `commit`.
            g = self.debt_target()
            self.dmg += self.debt_value(spell['debt'])
            if real and g is not None:
                self.game.debt[g[2]['id']] = (self.game.round, spell['debt'])
                self.game.log(f"  Warrior casts {spell.get('name', 'a debt')} on goblin {g[2]['id']}")
            return
        if spell.get('read_ally_proxy'):
            # The proxy above: the hero's own deck, arranged as a companion's would be.
            n = spell['read_ally_proxy']
            self.dmg += self.ally_read_value(n)
            if real:
                deck = self.game.fate_w
                if not deck.cards:
                    deck.reshuffle()
                top = deck.cards[-n:]
                deck.cards[-len(top):] = list(reversed(ally_read_order(top)))
                self.game.s['reads'] += 1
            return
        if spell.get('extra_turn'):
            # *The Last Drop*: the whole turn again, now. The Game runs it once this one ends.
            #
            # **And the lookahead is credited with it**, in the currency `score` reads, the way
            # *The Silent Knife* is credited with its kill above. Without this line a dry run saw
            # a Cast half pick this spell and do nothing, every Cast card in hand looked worthless,
            # and a hero with the spell prepared stopped bolting from round 1: a FREE extra turn
            # measured 32 points worse than none (2026-12-13).
            # `turns` is a variant measured the same day: more than one, to price a stronger card.
            turns = spell.get('turns', 1)
            self.dmg += turns * self.extra_turn_value(mod, floor)
            if real:
                self.game.extra_turns += turns
                self.game.s['extra_turns'] += turns
                self.game.log(f"  Warrior casts {spell.get('name', 'a second turn')}: another whole turn")
            return
        power = spell.get('power', 0)
        cond = spell.get('condition')
        if not power and not cond:
            return
        if power:
            power += mod
        targets, self_hit = self.cast_targets(spell, rng, power)
        # **The condition lands on everything the formula reached**, before the damage is dealt --
        # which matters for exactly one of them: an Exposed applied first is armour the same cast
        # then goes through, and that is the order resolve.mjs resolves a step in.
        if cond:
            flags = CONDITIONS[cond]
            # **The printed duration, and not the one the estimate used.** `foe_cond_worth` cuts
            # it to the turns the hero expects to live, which is a judgement about what a cast is
            # WORTH; what actually lands is what the card says. Confusing the two would make a
            # formula weaker for being cast in a losing fight.
            turns = max(1, spell.get('duration', 1))
            value = max(0, spell.get('intensity', 1)) if flags.get('valued') else 0
            if real:
                for g in targets:
                    self.game.apply_cond(cond, turns, value, by='w', on=g[2])
                # **A condition-only cast said nothing in a narrated fight**, which is how a
                # feature becomes unreadable: the damage and heal paths both log and this one did
                # not, so a verbose run of a burn showed the preparation vanishing and no reason.
                self.game.log(
                    f"  Warrior casts {spell.get('name', 'a formula')} -> {cond}"
                    + (f' {value}' if value else '')
                    + f" ({turns}) on {', '.join('goblin ' + str(g[2]['id']) for g in targets)}")
                # And on the caster, if the caster is standing in their own Blast.
                if self_hit:
                    self.game.apply_cond(cond, turns, value, by='w')
                    self.game.s['blast_self_cond'] += 1
                # **The counter is the remaining gap now, not the whole of it.** It used to tick
                # for every condition cast, because none of them did anything; it ticks for the
                # ones whose every flag this file still has no reader for.
                if not any(flags.get(f) for f in FOE_READABLE):
                    self.game.s['casts_condition_lost'] += 1
            # **And nothing at all when this is the lookahead**, which is not an omission: the
            # planner's `[pos, hp, g]` triple holds the Game's own goblin dict, so an `apply_cond`
            # from here would write the real board from inside a projection -- a turn merely
            # CONSIDERED would leave a creature burning. Health is Sim-local and commits at the
            # end; a condition list is not, and the estimate has already priced it.
            #
            # What that costs is one refinement: a turn that casts an Exposed and then strikes does
            # not see the armour it just took off, so it undervalues the pair. That is the safe
            # direction, and the direction every other gap in this file leans.
        if not power:
            return
        if not real:
            for g in targets:
                soak = self.cast_soak(spell, g)
                e = pk = 0.0
                for c, p in FATE_EVEN:
                    d = max(0, fate_apply(power, c) - soak)
                    e += p * min(d, g[1])
                    pk += p * (d >= g[1])
                self.dmg += e
                self.killp += pk
                g[1] = 0 if pk >= .5 else g[1] - e
            if self_hit:
                own = self.game.armour_now() if self.game.cfg.blast_armour else 0
                mine = sum(max(0, fate_apply(power, c) - own) * p for c, p in FATE_EVEN)
                self.whp -= mine
                self.paid += mine
            return
        # **One draw for the whole action**, which is what `resolveAttack` does with an area, and
        # disadvantage if anything is adjacent -- for that rule an area IS a ranged attack, since
        # `advantageFor` reads `ranged || area` (core-rules 11).
        pen = (rng > 1 or spell.get('area')) and any(
            cheb(self.wpos, g[0]) == 1 for g in self.alive())
        card = self.game.fate_w.draw(-1 if (pen or self.game.saddle_pen()) else 0)
        landed = fate_apply(power, card)
        self.game.stat_fate(card)
        for g in targets:
            d = max(0, landed - self.cast_soak(spell, g))
            self.game.log(f"  Warrior casts {spell.get('name', 'a formula')} at goblin "
                          f"{g[2]['id']} (base {power}, fate {card}) -> {d} dmg")
            g[1] -= d
            self.dmg += min(d, max(0, g[1] + d))
        if self_hit:
            # *Blast: everyone in the area -- enemies, allies and you, if you're in it*, and
            # **your own Blast ignores your armour** (core-rules 11, ruled 2026-11-27). Block does
            # not come off it either, because a Block answers somebody else's attack.
            own = self.game.armour_now() if self.game.cfg.blast_armour else 0
            mine = max(0, landed - own)
            self.whp = max(0, self.whp - mine)
            self.paid += mine
            self.game.s['blast_self'] += mine
            self.game.log(f"  the blast catches the Warrior for {mine} -> {self.whp} HP")

    def commit(self):
        w = self.game.w
        w['pos'], w['hp'], w['block'], w['potions'] = self.wpos, self.whp, self.block, self.potions
        w['weapon'], w['loaded'] = self.weapon, self.loaded
        for rec, spent in zip(w['prepared'], self.prepared):
            rec['spent'] = spent
        for pos, hp, g in self.gobs:
            g['pos'] = pos
            if hp <= 0 < g['hp']:
                self.game.log(f"  Goblin {g['id']} is killed")
                owed = self.game.debt.pop(g['id'], None)
                if owed and owed[0] == self.game.round:
                    gain = min(owed[1], self.game.cfg.hp - w['hp'])
                    w['hp'] += gain
                    self.game.s['debt_paid'] += gain
                    self.game.log(f"  the debt is paid: +{gain} HP -> {w['hp']}")
            g['hp'] = max(0, hp)


class Game:
    def __init__(self, cfg, rng, verbose=False):
        self.cfg, self.rng, self.verbose = cfg, rng, verbose
        self.cards = dict(cfg.deck) if cfg.deck else dict(WARRIOR_CARDS)
        printed_costs = not cfg.deck and not cfg.legacy_starter_costs
        self.strain_cards = dict(cfg.strain_cards if cfg.strain_cards is not None else (
            WARRIOR_STRAIN if printed_costs else {}))
        self.spent_cards = dict(cfg.spent_cards if cfg.spent_cards is not None else (
            WARRIOR_SPENT if printed_costs else {}))
        if not cfg.double_strike:
            p, s, r, n = self.cards['Weapon Swap']
            self.cards['Weapon Swap'] = (p, [('move', 1)], r, n)
        if cfg.shake_card:
            # One copy of Strike becomes a card whose secondary sheds a condition. Costing a
            # secondary is the rung core-rules 7 says a Shake Off 1 belongs on, and taking it out
            # of Strike rather than adding a card keeps the deck at sixteen.
            p, sec, r, n = self.cards['Strike']
            self.cards['Strike'] = (p, sec, r, n - 1)
            self.cards['Shrug It Off'] = ([('strike', 0)], [('shake', 1)], 'parry', 1)
        # A Wound is a card in the deck with no halves and no reaction: it cannot be played, "not
        # even for Brace" (core-rules 8). Zero copies, so none is dealt at the start -- they arrive
        # only from a hit. It lives in the table so every lookup keyed on a hand card still works.
        self.cards['Wound'] = ([], [], None, 0)
        # Fear, same shape and for the same reason: it is never played, only drawn. Its copies are
        # a config dial rather than a count here, because they arrive from an enemy and not from
        # the collection -- a deck with a Fear card in it is a deck somebody frightened.
        self.cards['Fear'] = ([], [], None, 0)
        self.cards['Compulsion'] = ([], [], None, 0)
        self.cards.update(cfg.card_overrides)
        deck = [name for name, c in self.cards.items() for _ in range(c[3])]
        if cfg.ascetic and cfg.ascetic_random:
            deck = rng.sample(deck, 4)
        self.w = dict(pos=(1, 4), hp=cfg.hp, block=0, potions=cfg.potions, hand=[], draw=deck,
                      discard=[], spent=[], conds=[], exhausted=False, acted=False,
                      weapon=cfg.weapon, loaded=True,
                      # The slots as they stand at the bell. A long rest is what refills them
                      # (core-rules 4), and a fight is shorter than a night, so nothing here ever
                      # puts one back: what you prepared is what you have.
                      prepared=[dict(spell=sp, spent=False) for sp in cfg.spells],
                      # Beside `prepared` and not inside it: a ward is never cast on your own turn,
                      # so the turn planner must not see one among the things it could play.
                      warded=[dict(ward=WARDS[n], spent=False) for n in cfg.wards])
        n = len(cfg.goblins)
        ys = [round(1 + i * (GRID_H - 3) / max(1, n - 1)) for i in range(n)] if n > 1 else [4]
        # **`conds` on a goblin, which it did not have.** One list per figure and one set of
        # helpers that read either, because the alternative is a second `apply_cond` for the other
        # side -- two prices for one thing, the defect this file has caught under four names.
        self.gobs = [dict(id=i + 1, pos=(8, ys[i]), hp=foe(wpn).get('hp') or cfg.goblin_hp,
                          weapon=wpn, conds=[]) for i, wpn in enumerate(cfg.goblins)]
        # What is on the hero's back, in kilograms, and what that costs (core-rules 4). Armour is
        # the only rung on the ladder that is paid for in weight, so this is where its price lands.
        # **What the critical deck has taken off the hero's gear, for good** (core-rules 8). Both
        # are permanent and cumulative within the fight, neither can take its number below 0, and
        # neither destroys anything: at armour 0 the breastplate is still worn and still repairable,
        # which is why these are counters and not a `del`.
        self.armor_lost = 0
        self.blunt_lost = 0
        self.armour_base = armour_rung(cfg)['armor']
        self.armour_block = armour_rung(cfg)['block']
        self.w['guard'] = self.armour_block     # the armour's Block is up as the fight starts
        self.load = (ARMOUR[cfg.armor]['kg'] + WEAPONS[cfg.weapon]['kg'] + cfg.shield_kg
                     + (WEAPONS[cfg.sling]['kg'] if cfg.sling else 0) + cfg.extra_kg
                     + (IMPLEMENTS[cfg.implement]['kg'] if cfg.implement else 0))
        self.burdened = self.load > cfg.carry_limit
        self.overloaded = self.load > cfg.carry_limit * 1.5
        # Heavy Armor blocks the Sidestep reaction (core-rules 10), which is the top two rungs'
        # real price and the half of it that has nothing to do with weight.
        self.heavy_armor = (ARMOUR[cfg.armor]['heavy'] if cfg.heavy_armor is None
                            else cfg.heavy_armor)
        # Deck cut comes after the board exists, because what is worth pruning depends on
        # the fight you expect (see prune_value).
        self._board = self.board()
        for _ in range(cfg.deck_cut):
            if cfg.deck_cut_random:
                deck.pop(rng.randrange(len(deck)))
            else:
                # prune_value rates cards independently, so left alone it will happily strip
                # the last card that can drink a potion and leave the potion dead weight
                pool = deck
                if cfg.potions and sum(1 for n in deck if self.gives_use(n)) <= 1:
                    pool = [n for n in deck if not self.gives_use(n)] or deck
                deck.remove(min(pool, key=self.prune_value))
        deck += ['Fear'] * cfg.fear
        deck += ['Compulsion'] * cfg.compulsion
        deck += ['Wound'] * cfg.carried_wounds
        rng.shuffle(deck)
        # Stamina counts cards PLAYED, so it does not decide what comes to the fight. The whole
        # deck comes, and it cycles while the budget lasts.
        self.w['budget'] = cfg.stamina if cfg.stamina else None
        # **Overloaded costs 2 stamina** (ruled 2026-11-12), not two cards off the deck.
        # core-rules 8 always said it "costs you stamina", and read that as deck because the deck
        # WAS the stamina. Measured under the new rule, the two set-aside cards were worth
        # -0.1/-0.2/+0.8/-0.5 -- nothing, because a card nobody played costs nothing. Taking it
        # off the budget restores roughly the price the old reading charged.
        if self.overloaded:
            if cfg.stamina:
                self.w['budget'] -= OVERLOADED_STAMINA
            else:
                for _ in range(min(2, len(deck))):
                    self.w['spent'].append(deck.pop(rng.randrange(len(deck))))
        self.fate_w = FateDeck(rng, cfg.hex, swap_miss=cfg.fate_swap_miss,
                               swap_worst=cfg.fate_swap_worst,
                               reshuffle_on_miss=cfg.fate_reshuffle_on_miss, wilds=cfg.wilds)
        self.fate_g = FateDeck(rng)
        self.gdeck = []
        self.s = collections.Counter()
        self.extra_turns = 0   # *The Last Drop* owes this many whole turns
        self.recalled = False  # the once-a-fight reach into the discard
        self.debt = {}  # *Measure of the Debt*: goblin id -> (round marked, Health owed)
        # **Ground** (core-rules 11): square -> what lies on it. Only the hero's Sphere spells lay
        # any, so a fight without them has an empty map and every published figure stands.
        self.ground = {}
        self.hero_turns = 0
        self.horse = dict(MOUNTS[cfg.mount]) if cfg.mount else None
        self.free_turn = False  # inside a second turn whose plays cost no stamina
        self.plays = collections.Counter()
        self.gplays = collections.Counter()
        self.round = 0

    # --- helpers
    # ------------------------------------------------------------ conditions
    def figures(self):
        """Everything on the board that can carry a condition, the hero first.

        The clock is the **creator's** (core-rules 7), and the hero creates conditions on goblins,
        so a tick has to sweep both sides. One list is what makes that one loop.
        """
        return [self.w] + self.gobs

    def cond(self, key, on=None):
        """A figure's record for a condition, or None. The hero unless told otherwise."""
        return next((c for c in (on or self.w)['conds'] if c['key'] == key), None)

    def dazed(self):
        """Any condition that costs the secondary (core-rules 7). Dazed and Poisoned both do."""
        return any(CONDITIONS[c['key']].get('blocks_secondary') for c in self.w['conds'])

    def move_mod(self, n):
        """A printed Move as it plays: injury, then halved, then reduced (core-rules 7, 8)."""
        # Mounted, a Move half moves the card's number and what the horse carries on top of it.
        if self.horse and n > 0:
            n = self.horse['move'] if self.cfg.mount_replaces_move else n + self.horse['carries']
        # Grappled blocks the Move icon entirely -- the half cannot be played at all (core-rules 10).
        if any(CONDITIONS[c['key']].get('blocks_move') for c in self.w['conds']):
            return 0
        # The injury first, and it can never take you below one square.
        if n > 0 and self.cfg.bad_leg:
            n = max(1, n - self.cfg.bad_leg)
        if self.burdened or any(CONDITIONS[c['key']].get('halves_move') for c in self.w['conds']):
            n //= 2
        # An injury and a condition are different subtractions with different floors, and folding
        # them together was a real bug: ideas.md writes *Bad leg: all Move values -1 (MINIMUM 1)*,
        # and without that floor a bad leg measured -25.4 win rate and -38.5 against archers
        # (2026-11-08), because the starter deck's commonest Move value IS 1. A bad leg slows you;
        # a frozen leg stops you. The engine does this in movePlayed.
        worst = max([c['value'] for c in self.w['conds']
                     if CONDITIONS[c['key']].get('reduces_move')] or [0])
        return max(0, n - worst)

    def apply_cond(self, key, duration=1, value=0, by=None, on=None):
        """Apply a condition, honouring cancels and the refresh rule (core-rules 7).

        **`on` is the victim and the hero is the default**, which is what let this grow a second
        side without touching twenty call sites: every rule below -- cancels, the max-of-each
        refresh, the clock restarting -- is the same rule whoever is carrying it, because
        core-rules 7 does not have a creature's version of it.
        """
        who = on or self.w
        cancels = CONDITIONS[key].get('cancels', ())
        hit = [c for c in who['conds'] if c['key'] in cancels]
        if hit:
            # Water and fire annihilate: the newer ends the older and does not itself land.
            for c in hit:
                who['conds'].remove(c)
            self.s['cancelled'] += 1
            self.log(f"  {key} and {hit[0]['key']} cancel -- neither lands")
            return False
        have = self.cond(key, who)
        if have:
            have['duration'] = max(have['duration'], duration)
            have['value'] = max(have['value'], value)
            # A refresh restarts the clock as well as the count (resolve.mjs says the same).
            have['by'], have['round'] = by, self.round
        else:
            who['conds'].append(
                dict(key=key, duration=duration, value=value, by=by, round=self.round))
        self.s[f'applied_{key}'] += 1
        if who is not self.w:
            self.s['foe_conds'] += 1
        return True

    def tick_conds(self, creator_id):
        """Tick everything this creator made, at the END of their turn (core-rules 7).

        Never on the round it was applied, which is the whole of why the record carries one: the
        turn a condition lands on is a turn that ends, so without the guard a duration-1 condition
        would tick the instant it landed and nobody -- creator or ally -- would see it in play.
        """
        for who in self.figures():
            for c in list(who['conds']):
                if CONDITIONS[c['key']].get('no_duration') or c['by'] != creator_id:
                    continue
                if c.get('round') == self.round:
                    continue
                c['duration'] -= 1
                if c['duration'] <= 0:
                    who['conds'].remove(c)

    def cond_relief(self, n, lift=False):
        """What taking n off the worst condition is worth, in HP.

        Damage prevented is the condition's value times the turns it would still have bitten for;
        a condition that costs the secondary is worth about a Move 1 plus the half itself. Zero when
        nothing is on us, which is what makes a dispel a real decision rather than a free card.
        """
        pool = [c for c in self.w['conds']
                if (CONDITIONS[c['key']].get('liftable') if lift else shakeable(c['key']))]
        if not pool:
            return 0.0
        def relief(c):
            turns = 99 if CONDITIONS[c['key']].get('no_duration') else min(c['duration'], n)
            return cond_pain(c['key'], c['value'], turns)
        return max(relief(c) for c in pool)

    def can_react(self):
        """Whether reactions are available at all this round (core-rules 3, 8).

        One gate for both paths, because there are two: the sidestep on arrival and the
        damage-reduction brace. Shattered Nerves blocking one and not the other would be the same
        defect as a dead card that is dead in five places out of six.

        A reaction is a card played, so under the hard wall an empty budget takes it -- which is
        the same sentence core-rules 8 already writes for Exhausted, *and you can't react*.
        """
        if self.cfg.shattered_nerves and self.round <= 1:
            return False
        return not self.out_of_stamina()

    def out_of_stamina(self):
        """Whether the stat has stopped you. False whenever the rule is off, so nothing changes."""
        w = self.w
        return bool(self.cfg.stamina_hard and w['budget'] is not None and w['budget'] <= 0)

    def spend_stamina(self, n=1):
        """A card you play costs 1 stamina, and nothing you did not play costs any.

        One gate for all four play sites -- the turn's two halves, the Sidestep, the Use and the
        brace -- because a budget four places decrement separately is four rules, and this project
        has caught that defect once already in `DEAD` (take_hit's seventh site).

        At 0 the rest of the draw pile is discarded. That is the whole of the wall: no new state,
        because an empty draw pile is already how you become Exhausted, and the discard is still
        there for a breath to reach.
        """
        w = self.w
        if w['budget'] is None or self.free_turn:
            return
        w['budget'] -= n
        self.s['cards_played'] += n
        if w['budget'] <= 0 and w['draw']:
            self.s['deck_dumped'] += len(w['draw'])
            w['discard'].extend(w['draw'])
            w['draw'].clear()

    def sidestep(self, g):
        """An enemy that ENDS its movement next to you hands you a Sidestep (core-rules 11).

        It neither redirects nor reduces (core-rules 3): you step out of reach and the Strike that
        was coming finds nobody, so it denies the hit outright rather than shaving it. That is what
        makes it worth a card, and what makes losing it to Heavy Armor a real price.
        """
        w = self.w
        if not self.cfg.sidestep or self.heavy_armor or w['exhausted'] or not w['hand']:
            return False
        if not self.can_react():
            return False
        if foe(g['weapon'])['ranged']:
            return False        # stepping one square does not get you out of a bow's range
        cards = [c for c in w['hand']
                 if c not in DEAD and self.cards[c][2] == 'sidestep']
        if not cards:
            return False
        blocked = {o['pos'] for o in self.alive()}
        best = None
        for p in neighbours(w['pos']):
            if p in blocked or cheb(p, g['pos']) <= 1:
                continue
            # out of this one's reach, and out of as many others' as the step allows
            adj = sum(1 for o in self.alive() if cheb(p, o['pos']) <= 1)
            if best is None or adj < best[0]:
                best = (adj, p)
        if best is None:
            return False        # nowhere to go: cornered, and the card stays in hand
        card = min(cards, key=self.keep)
        w['hand'].remove(card)
        w['discard'].append(card)
        self.spend_stamina()
        w['pos'] = best[1]
        self.s['react_sidestep'] += 1
        self.log(f"  Warrior sidesteps goblin {g['id']} with {card} -> {w['pos']}")
        return True

    def shake(self, n):
        """Shake Off N: spend duration on the worst thing we can (core-rules 7)."""
        options = [c for c in self.w['conds'] if shakeable(c['key'])]
        if not options:
            return False
        # Worst first: a damaging condition by its value, then anything that costs a half.
        def harm(c):
            f = CONDITIONS[c['key']]
            return (c['value'] if f.get('damage') else 0) + (1 if f.get('blocks_secondary') else 0)
        c = max(options, key=harm)
        c['duration'] -= n
        self.s['shaken'] += 1
        if c['duration'] <= 0:
            self.w['conds'].remove(c)
            self.s['shaken_off'] += 1
        return True

    def lift(self):
        """Lift: remove what has no duration to spend (core-rules 7)."""
        c = next((c for c in self.w['conds'] if CONDITIONS[c['key']].get('liftable')), None)
        if not c:
            return False
        self.w['conds'].remove(c)
        self.s['lifted'] += 1
        return True

    def log(self, msg):
        if self.verbose:
            print(msg)

    def stat_fate(self, card):
        if card in ('MISS', 'CRIT'):
            self.s['fate_' + card.lower()] += 1

    def armour_now(self):
        """What the coat is worth this instant, after the feature and after The Armour Gives.

        One place, because there are two readers: a hit arriving, and a Blast of the hero's own
        that catches them. A number computed twice is a number that disagrees with itself.
        """
        cfg = self.cfg
        # *Nothing Gets Through*: while Overloaded, armour counts 2 more (ruled 2026-12-28; the
        # field keeps its old name). Overloaded is not free -- the hero is Slowed and two cards are
        # Spent for the fight -- so this reads both prices.
        armor = self.armour_base + (2 if (cfg.armor_doubles_overloaded and self.overloaded) else 0)
        return max(0, armor - self.armor_lost)   # The Armour Gives, and it does not come back

    # --- card valuation
    def board(self):
        """The board facts a card's worth depends on. Cached per turn by callers."""
        w, alive = self.w, self.alive()
        if not alive:
            return dict(adj=0, gap=0, ranged=0, hurt=False, n=0, clump=0)
        return dict(
            adj=sum(1 for g in alive if cheb(w['pos'], g['pos']) == 1),
            gap=min(cheb(w['pos'], g['pos']) for g in alive),
            ranged=sum(1 for g in alive if foe(g['weapon'])['ranged']),
            hurt=w['hp'] <= self.cfg.hp / 2,
            n=len(alive),
            # How many stand within a square of one of them: what an area is worth, and the first
            # board fact in this file that is about the enemy's formation rather than ours.
            clump=max(sum(1 for o in alive if cheb(g['pos'], o['pos']) <= 1) for g in alive),
        )

    def gives_use(self, name):
        """Can this card drink a potion, on any half or as a reaction?"""
        primary, secondary, reaction, _ = self.cards[name]
        return reaction == 'use' or any(o[0] == 'use' for o in primary + secondary)

    def prune_value(self, name):
        """What a card is worth across a whole fight, for deck-building decisions.

        One snapshot undervalues situational cards -- a heal looks worthless while you are
        healthy -- so average over three moments: closing, engaged, and pressed.
        """
        ranged = sum(1 for wpn in self.cfg.goblins if wpn == 'bow')
        n = len(self.cfg.goblins)
        boards = (dict(adj=0, gap=5, ranged=ranged, hurt=False, n=n, clump=min(n, 2)),
                  dict(adj=1, gap=3, ranged=ranged, hurt=False, n=n, clump=min(n, 3)),
                  dict(adj=2, gap=1, ranged=ranged, hurt=True, n=n, clump=min(n, 3)))
        return sum(self.card_value(name, b) for b in boards) / len(boards)

    def op_value(self, op, b):
        cfg, kind = self.cfg, op[0]
        if kind == 'strike':
            dmg = cfg.strike_base + op[1] + (1 if cfg.strong else 0)
            return dmg if b['adj'] else dmg * 0.25      # can't swing at nothing
        if kind == 'cast':
            return self.cast_worth(op[1] if len(op) > 1 else 0, b)
        if kind == 'move':
            # Taken off here as well as where the step happens, or the hero would keep choosing
            # cards for squares it cannot walk -- with the same floor of 1, or the two disagree.
            squares = max(1, op[1] - cfg.bad_leg) if op[1] > 0 else 0
            closes = min(squares, max(0, b['gap'] - 1))   # squares that actually close the gap
            kiting = 0.8 * squares if b['ranged'] else 0  # archers run; you need the legs
            return 1.2 * closes + kiting
        if kind == 'defend':
            return 0.8 * cfg.shield_def * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'blockn':
            # Priced like Defend per point, so a Block 1 beside a Strike is not free and not
            # overvalued either -- it is the same soak the shield gives, one point of it.
            return 0.8 * op[1] * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'heal':
            return (2.0 if b['hurt'] else 0.3) * op[1]
        if kind == 'use':
            return 3.0 if (b['hurt'] and self.w['potions']) else 0.4
        if op[0] == 'ready':
            # Worth the swap only when the weapon in hand cannot reach and the other one could.
            if not self.cfg.sling:
                return 0.2
            held, other = WEAPONS[self.w['weapon']], WEAPONS[self.cfg.sling]
            if self.w['weapon'] == self.cfg.sling:
                other = WEAPONS['sword']
            alive = [g for g in self.gobs if g['hp'] > 0]
            if not alive:
                return 0.2
            near = min(cheb(self.w['pos'], g['pos']) for g in alive)
            reach_now = near <= held['rng']
            reach_then = near <= other['rng']
            if reach_then and not reach_now:
                return 3.0            # you cannot hit at all, and with the other weapon you can
            if reach_now and not reach_then:
                return -2.0           # do not put the useful one away
            return 0.2
        if op[0] == 'shake':
            # Worth whatever it takes off: the damage a tick would have done, plus the half a
            # Dazed costs. Zero when nothing is on us, which is what makes it a real decision.
            bite = sum(c['value'] for c in self.w['conds'] if CONDITIONS[c['key']].get('damage'))
            half = 1.5 if self.dazed() else 0
            return min(op[1], 1) * (bite + half) * 1.0
        return 0.2                                       # ready, taunt: inert in a solo test

    def own_blood(self):
        """The same price, off the real Health rather than a projection of it."""
        return BLOOD_HURT if self.w['hp'] <= self.cfg.hp / 2 else BLOOD_WHOLE

    def castable(self):
        """Every formula a Cast half could resolve, prepared ones first (core-rules 4)."""
        out = [p['spell'] for p in self.w['prepared'] if not p['spent']]
        if self.cfg.implement:
            out.append(IMPLEMENTS[self.cfg.implement])
        return out

    def cast_worth(self, mod, b):
        """How much we want a Cast half in hand: the best thing it could resolve.

        **A half with nothing behind it is worth nothing**, which is the whole of the caster
        deck's question -- nine of them and two slots is a different deck from nine and a wand.
        The board summary is all there is here, so an area is priced off `clump` rather than off
        the squares; `Sim.cast_estimate` is the one that does it properly, and it is the one that
        decides what actually gets cast.
        """
        best = 0.0
        for spell in self.castable():
            v = 0.0
            power = spell.get('power', 0)
            if power:
                power += mod
                hits = max(1, min(b['clump'], b['n'])) if spell.get('area') else 1
                v += power * hits * (1.0 if b['gap'] <= spell.get('rng', 1) else 0.3)
            if spell.get('heal'):
                v += (2.0 if b['hurt'] else 0.3) * spell['heal']
            if spell.get('block'):
                v += 0.8 * spell['block'] * max(1, min(b['adj'] + b['ranged'], 3))
            if spell.get('shake'):
                v += self.cond_relief(spell['shake'])
            if spell.get('kill'):
                v += 6.0 * (1.0 if b['gap'] <= spell.get('rng', 1) else 0.3)
            if spell.get('extra_turn'):
                # A fixed figure here and not the dial: the dial says when to CAST, and holding a
                # Cast half for it is a different judgement that should not move with it.
                v += 6.0
            v -= self.own_blood() * spell_health(spell, self.w['hp'])
            v -= self.cfg.cast_prep_cost * spell.get('strength', 0)
            best = max(best, v)
        return best

    REACTION_WORTH = {'block': 1.2, 'parry': 0.9, 'use': 0.5}

    def card_value(self, name, b):
        """How much we want this card in hand, on this board."""
        primary, secondary, reaction, _ = self.cards[name]
        v = max(sum(self.op_value(o, b) for o in primary) if primary else 0,
                sum(self.op_value(o, b) for o in secondary) if secondary else 0)
        if reaction == 'parry':
            v += 0.9 if b['adj'] else 0.2
        elif reaction == 'use':
            v += 0.5 if self.w['potions'] else 0.1
        else:
            v += self.REACTION_WORTH.get(reaction, 0.15)
        return v

    def keep(self, name):
        """Card value against the cached board; refreshed each turn and on each hit."""
        return self.card_value(name, self._board)

    def alive(self):
        return [g for g in self.gobs if g['hp'] > 0]

    # --- round structure
    def refill(self):
        w = self.w
        while len(w['hand']) < self.cfg.hand_size:
            # The deck tops itself back up from the discard while the budget lasts: a thin
            # collection means the same cards come round sooner, which is the price of a thin
            # collection rather than a shorter fight. Drawing is free -- playing is what costs.
            if not w['draw'] and w['discard'] and w['budget'] is not None and w['budget'] > 0:
                self.rng.shuffle(w['discard'])
                w['draw'].extend(w['discard'])
                w['discard'].clear()
            if not w['draw']:
                break
            card = w['draw'].pop()
            if card == 'Fear':
                # Resolves as it is dealt and is then out of the game: no discard, so it never
                # comes round again, and the loop carries on filling the hand.
                self.take_fear()
                continue
            w['hand'].append(card)
        if not w['draw'] and 'deck_empty_round' not in self.s:
            self.s['deck_empty_round'] = self.round
        out = (w['budget'] is not None and w['budget'] <= 0) or not w['draw']
        # Exhaustion is about cards you can PLAY. A Wound takes up a slot and cannot be played,
        # "not even for Brace" (core-rules 8), so counting it here would let a hand of dead cards
        # read as a hand -- and the first run with Wounds on reported the hero winning MORE in hard
        # fights because of exactly that: dead cards padding the hand and the post-Catch-Breath
        # deck, delaying an exhaustion that should have arrived sooner.
        w['exhausted'] = len([c for c in w['hand'] if c not in DEAD]) < 2 and out

    def take_fear(self):
        """One square directly away from the nearest goblin, and the card is spent.

        Cornered counts: with every further square blocked or off the grid, `step_away` returns
        None and the hero stands there, which is the rule and not a shortcut. Nothing to flee from
        counts too -- a Fear drawn after the last goblin dropped does nothing at all.
        """
        self.s['fears_taken'] += 1
        alive = self.alive()
        if not alive:
            return
        w = self.w
        threat = min(alive, key=lambda g: cheb(w['pos'], g['pos']))['pos']
        blocked = {g['pos'] for g in alive}
        nxt = step_away(w['pos'], threat, blocked)
        if nxt is None:
            self.s['fears_cornered'] += 1
            return
        w['pos'] = nxt
        self.s['fear_squares'] += 1

    def goblin_move_only(self, g):
        """A confused type repositions and does nothing else.

        It still closes, because Confusion is not a lost turn -- so against a swarm already in
        contact it costs almost nothing, and against archers it costs them the shot. The same
        asymmetry Fear has from the other side of the board.
        """
        alive_pos = {o['pos'] for o in self.alive() if o is not g}
        blocked = alive_pos | {self.w['pos']}
        prof = foe(g['weapon'])
        if cheb(g['pos'], self.w['pos']) <= prof['rng']:
            return                      # already where it wants to be: it shuffles and waits
        nxt = step_toward(g['pos'], self.w['pos'], blocked)
        if nxt:
            g['pos'] = nxt

    def gob(self, gid):
        for g in self.gobs:
            if g['id'] == gid:
                return g
        return None

    def setup_initiative(self):
        """Individual initiative, drawn once at the start of combat (core-rules 3).

        Every combatant draws one fate card, highest first; everyone still tied draws
        again, and only they draw. Nested draws become a sort key, so a redraw orders
        the tied pair without moving them past anyone else.
        """
        everyone = ['w'] + [g['id'] for g in self.gobs]
        if self.cfg.first == 'players':
            self.order = everyone[:]
            return
        if self.cfg.first == 'goblins':
            self.order = everyone[1:] + ['w']
            return
        keys = {c: [] for c in everyone}
        tied = [everyone[:]]
        while tied:
            nxt = []
            for group in tied:
                for c in group:
                    deck = self.fate_w if c == 'w' else self.fate_g
                    keys[c].append(rank(deck.draw(0)))
                buckets = collections.defaultdict(list)
                for c in group:
                    buckets[keys[c][-1]].append(c)
                nxt += [cs for cs in buckets.values() if len(cs) > 1]
            tied = nxt
        self.order = sorted(everyone, key=lambda c: keys[c], reverse=True)

    def draw_intent(self):
        """One card per NPC type per round, face down (core-rules 3, Intent)."""
        if not self.gdeck:
            self.gdeck = list(GOBLIN_CARDS) + ['Confusion'] * self.cfg.confusion
            if self.cfg.pierce_intent:
                self.gdeck.append('Find the Joint')
            if self.cfg.expose_intent:
                self.gdeck.append('Prise It Open')
            self.rng.shuffle(self.gdeck)
        card = self.gdeck.pop()
        self.gplays[card] += 1
        return card

    def run(self):
        cfg = self.cfg
        self.setup_initiative()
        self.log(f"Initiative: {self.order}")
        for rnd in range(1, cfg.max_rounds + 1):
            self.round = rnd
            self.refill()
            self.w['acted'] = False
            intent = self.draw_intent()
            self.log(f"--- Round {rnd}: HP {self.w['hp']}, hand {self.w['hand']}, draw {len(self.w['draw'])}, "
                     f"goblins {[(g['id'], g['hp']) for g in self.alive()]}")
            self.log(f"  Goblin intent: {intent}")
            for c in self.order:
                if c == 'w':
                    self.warrior_turn()
                    # *The Last Drop*: the whole turn again, now, and only once per casting.
                    while self.extra_turns and self.w['hp'] > 0 and self.alive():
                        self.extra_turns -= 1
                        # A whole turn begins with the hand topped up (core-rules 3, ruled
                        # 2026-11-22). The ordinary turn does not get this here yet -- see the
                        # 2026-12-13 analysis -- but a second turn from the leftovers would be
                        # measuring half a turn.
                        if not cfg.turn_refill:
                            self.refill()
                        self.free_turn = not cfg.extra_turn_stamina
                        self.warrior_turn()
                        self.free_turn = False
                else:
                    g = self.gob(c)
                    if g['hp'] > 0:
                        # No plan: every creature of the type may only Move this round, which is
                        # a reposition and not a lost turn (core-rules 8).
                        if intent == 'Confusion':
                            self.s['confused_rounds'] += 1
                            self.goblin_move_only(g)
                        else:
                            self.goblin_act(g, intent)
                if self.w['hp'] <= 0:
                    return self.result(False)
                if not self.alive():
                    return self.result(True)
        return self.result(None)

    def result(self, win):
        self.s['rounds'] = self.round
        self.s['hp_left'] = max(0, self.w['hp'])
        self.s['goblins_left'] = len(self.alive())
        return win

    # --- warrior
    def strain_for(self, played):
        """What this pair of halves strains, in cards (core-rules 8)."""
        return sum(self.strain_cards.get(self.w['hand'][i], {}).get(half, 0) for i, half in played)

    def can_pay_strain(self, played):
        """*If you can't pay it in full, you can't play the half* (core-rules 8).

        Paid out of the cards that could have been played, never out of a Wound: a dead card is
        discarded at the end of the turn anyway, so paying with one would be paying with something
        already leaving. The rules do not settle which reading is right; this is the harsher one,
        and it keeps Strain from being a way to shed an injury.
        """
        owed = self.strain_for(played)
        if not owed:
            return True
        spare = sum(1 for i, c in enumerate(self.w['hand'])
                    if c not in DEAD and i not in {j for j, _ in played})
        return spare >= owed

    def options(self):
        w = self.w
        # A Wound takes up a slot and is not an option (core-rules 8).
        hand = self.w['hand']
        live = [i for i, c in enumerate(hand) if c not in DEAD]
        # One card left in the budget buys one half, the same way Dazed and a hand of one do.
        thin = (self.cfg.stamina_hard and self.w['budget'] is not None and self.w['budget'] <= 1)
        single = (self.dazed() or len(live) < 2 or thin
                  or (self.cfg.ascetic and self.cfg.ascetic_one_half))
        opts = []
        if single:
            for i in live:
                opts.append(([(i, 'P')], self.cards[hand[i]][0]))
        else:
            for i in live:
                for j in live:
                    if i == j:
                        continue
                    a, b = hand[i], hand[j]
                    pa, sb = self.cards[a][0], self.cards[b][1]
                    opts.append(([(i, 'P'), (j, 'S')], pa + sb))
                    opts.append(([(i, 'P'), (j, 'S')], sb + pa))
                    if self.cfg.ascetic and self.cfg.ascetic_any_halves and i < j:
                        # *Any two halves*: two primaries, or two secondaries, from two cards.
                        pb, sa = self.cards[b][0], self.cards[a][1]
                        opts.append(([(i, 'P'), (j, 'P')], pa + pb))
                        opts.append(([(i, 'P'), (j, 'P')], pb + pa))
                        opts.append(([(i, 'S'), (j, 'S')], sa + sb))
        return [o for o in opts if self.can_pay_strain(o[0])]

    def score(self, sim, played_idx, played=()):
        cfg, w = self.cfg, self.w
        val = sim.dmg + 4 * sim.killp
        val += sim.healed * (1.2 if w['hp'] <= cfg.hp / 2 else 0.3)
        # Blood a formula charged for itself, priced at exactly what healing is worth -- the same
        # number in both directions, or a Blood Magic caster would heal for profit.
        val -= sim.paid * (1.2 if w['hp'] <= cfg.hp / 2 else 0.3)
        val -= 2.5 * (w['potions'] - sim.potions)   # a potion is worth keeping
        alive = sim.alive()
        if alive:
            near = min(cheb(sim.wpos, g[0]) for g in alive)
            val -= 0.7 * near
            if near <= 4:
                reach = sum(1 for g in alive
                            if cheb(sim.wpos, g[0]) <= 3 or foe(g[2]['weapon'])['ranged'])
                hits = max(1, min(reach, 3)) if cfg.persistent_block else 1
                val += 0.5 * sim.block * hits
        melee_foes = any(not foe(g['weapon'])['ranged'] for g in self.alive())
        kept = []
        for i, c in enumerate(w['hand']):
            if i in played_idx:
                continue
            r = self.cards[c][2]
            # **Two statements and not one sum**, which matters: `val += a; val += b` and
            # `val += a + b` differ in the last bits, the AI picks on `v > best_val`, and the
            # published figures were measured under this order. Folding them flipped ties and
            # moved the starter Warrior by 0.3 to 1.9 points before it was caught.
            react = {'block': 1.0, 'parry': 0.8 if melee_foes else 0.2,
                     'use': 0.4 if w['potions'] else 0.2}.get(r, 0.2)
            val += react
            val += 0.15 * self.keep(c)
            if c not in DEAD:
                kept.append(react + 0.15 * self.keep(c))
        # Strain takes the cheapest cards in the hand, so it costs what those were worth -- and
        # the AI has to be charged it here or a Strain card is simply a better card.
        owed = self.strain_for(played)
        if owed:
            for worth in sorted(kept)[:owed]:
                val -= worth
        return val

    def catch_breath(self):
        """Regain BREATH_RECOVERY stamina, up to the maximum (core-rules 8).

        **[2026-12-13] And nothing else.** It used to move BREATH_RECOVERY random cards from the
        discard to the draw pile as well, and refuse with fewer than that in the discard -- the
        breath of the retired deck-is-stamina rule, kept after the engine dropped it. Two places
        still move cards: `breath_moves_cards`, which reproduces the old figures, and the legacy
        `stamina = 0` game, where the deck is the stamina and moving cards IS the breath.
        """
        w = self.w
        take = BREATH_RECOVERY
        moves = self.cfg.breath_moves_cards or w['budget'] is None
        if self.cfg.wound_sticky:
            # The breath is what lets a held Wound go, so it goes before the discard is counted.
            for _ in range(w['hand'].count('Wound')):
                w['hand'].remove('Wound')
                w['discard'].append('Wound')
        if not moves and w['budget'] >= self.cfg.stamina:
            # The engine refuses a breath at full stamina: it would buy nothing.
            return False
        if moves:
            if len(w['discard']) < take:
                return False
            self.rng.shuffle(w['discard'])
            for _ in range(take):
                w['draw'].append(w['discard'].pop())
        # Under stamina a breath has to buy BUDGET as well as cards, or it buys nothing at all:
        # the deck already feeds itself from the discard, so moving cards would change which card
        # comes next and not how many more there are.
        #
        # **Up to the max** (ruled 2026-11-12), which is a no-op in every figure measured here --
        # the policy only breathes at a stalled budget, so there is never headroom to overshoot.
        # It is written anyway, because a rule the code does not hold is a rule that drifts the
        # first time something else chooses to breathe early.
        if w['budget'] is not None:
            w['budget'] = min(self.cfg.stamina, w['budget'] + BREATH_RECOVERY)
        if moves:
            self.rng.shuffle(w['draw'])
        self.s['catch_breath'] += 1
        self.log(f"  Warrior catches breath (recovers {take}, "
                 f"{len(w['discard'])} still in discard), draw pile now {len(w['draw'])}")
        return True

    def try_recall(self):
        w, n = self.w, self.cfg.recall
        pile = [c for c in w['discard'] if c not in DEAD]
        if not pile or not w['hand']:
            return
        worth = lambda c: float('-inf') if c in DEAD else self.keep(c)
        if self.cfg.recall_random:
            back = self.rng.sample(pile, min(n, len(pile)))
        else:
            back = sorted(pile, key=self.keep, reverse=True)[:n]
        out = sorted(w['hand'], key=worth)[:len(back)]
        if sum(self.keep(c) for c in back) <= sum(max(worth(c), 0) for c in out):
            return
        self.recalled = True
        self.s['recalls'] += 1
        for c in out:
            w['hand'].remove(c)
            w['discard'].append(c)
        for c in back:
            w['discard'].remove(c)
            w['hand'].append(c)
        self.log(f"  Warrior reaches into the discard: {back} for {out}")

    def warrior_turn(self):
        w, cfg = self.w, self.cfg
        if cfg.turn_refill:
            # Topped back up as your own turn begins, so a reaction spent before your turn costs
            # the card and the stamina and not the hand you act with (core-rules 3).
            self.refill()
        if self.ground:
            self.ground_tick()
        else:
            self.hero_turns += 1
        self._board = self.board()
        w['block'] = 0
        w['guard'] = self.armour_block          # and the armour's Block is up again
        w['acted'] = True
        if cfg.recall and not self.recalled:
            self.try_recall()
        # A condition whose creator has left combat ticks on the victim's turn instead, so it
        # still costs exactly one of their turns (core-rules 7).
        for c in list(w['conds']):
            if CONDITIONS[c['key']].get('no_duration'):
                continue
            creator = self.gob(c['by'])
            if creator is None or creator['hp'] <= 0:
                c['duration'] -= 1
                if c['duration'] <= 0:
                    w['conds'].remove(c)
        if self.dazed():
            self.s['dazed_turns'] += 1
        # Burning and Poisoned bite at the start of your turn, past armor and Block, and they add.
        bite = sum(c['value'] for c in w['conds'] if CONDITIONS[c['key']].get('damage'))
        if bite:
            w['hp'] = max(0, w['hp'] - bite)
            self.s['tick_damage'] += bite
            self.log(f"  conditions bite for {bite} -> {w['hp']} HP")
            if w['hp'] <= 0:
                return
        if w['exhausted']:
            self.s['exhausted_turns'] += 1
        # A Compulsion in hand forbids the breath outright (core-rules 8). It is the only intruder
        # that takes an OPTION rather than a resource, and this is the line that is the whole card.
        # A breath plays no card, so it is legal at 0 stamina and is the only thing that is:
        # it is how the wall becomes an interval rather than an end. Hence `stalled` in both
        # halves of the gate -- a hero with a full hand and an empty budget is not Exhausted by
        # the hand-size test, and without this would simply stand there.
        stalled = self.out_of_stamina()
        moves = cfg.breath_moves_cards or w['budget'] is None
        if ((not moves or len(w['discard']) >= BREATH_RECOVERY) and (not w['draw'] or stalled)
                and 'Compulsion' not in w['hand']
                and (w['exhausted'] or stalled or len(w['hand']) <= cfg.cb_threshold)):
            if self.catch_breath():
                return
        if stalled:
            return
        if not any(c not in DEAD for c in w['hand']):
            return
        best, best_val = None, -1e9
        for played, ops in self.options():
            sim = Sim(self)
            sim.run(ops, real=False)
            v = self.score(sim, {i for i, _ in played}, played)
            if v > best_val:
                best, best_val = (played, ops), v
        if best is None:
            # **Nothing in hand can be played.** `options` is empty, which only Strain can make
            # happen: *if you can't pay it in full, you can't play the half* (core-rules 8), and a
            # hand down to one card that strains cannot pay it out of itself. The turn passes.
            #
            # Found by a crash, in the cowardly-off block of the chassis table where fights run
            # long and hands run thin -- `played, ops = best` on a None. A deck with no Strain card
            # can never reach it, which is why every figure published before today is unaffected.
            self.s['no_legal_play'] += 1
            self.log("  Warrior has no playable half (a Strain it cannot pay)")
            return
        played, ops = best
        names = [(w['hand'][i], h) for i, h in played]
        self.log(f"  Warrior plays " + ', '.join(f"{n} ({'primary' if h == 'P' else 'secondary'})" for n, h in names))
        for n, h in names:
            self.plays[f'{n}|{h}'] += 1
        sim = Sim(self)
        sim.run(ops, real=True)
        sim.commit()
        # What the halves strain, read BEFORE the hand is disturbed: `strain_for` indexes it.
        owed = self.strain_for(played)
        for i, h in sorted(played, key=lambda t: -t[0]):
            name = w['hand'].pop(i)
            if h in self.spent_cards.get(name, ''):
                w['spent'].append(name)
                self.s['cards_spent'] += 1
                self.log(f"  {name} is Spent")
            else:
                w['discard'].append(name)
        # Strain: *discard N OTHER cards from your hand*, cheapest first, and nothing it takes
        # was played -- so it costs no stamina, by the same rule that makes Overloaded's two free.
        for _ in range(owed):
            spare = [c for c in w['hand'] if c not in DEAD]
            if not spare:
                break
            worst = min(spare, key=self.keep)
            w['hand'].remove(worst)
            w['discard'].append(worst)
            self.s['strained'] += 1
            self.log(f"  {worst} is strained away")
        self.spend_stamina(len(played))
        if cfg.ascetic:
            # *You hold all four*: what was played comes back as the turn ends.
            back = [c for c in w['discard'] if c not in DEAD]
            for c in back:
                w['discard'].remove(c)
                w['hand'].append(c)
        # "At the end of your turn, discard this card" -- so a Wound costs a hand slot for exactly
        # one turn and then goes back round, which is what makes it a tax on the deck's cycle
        # rather than a permanent cut.
        for name in list(DEAD):
            if name == 'Wound' and cfg.wound_sticky:
                continue
            for _ in range(w['hand'].count(name)):
                w['hand'].remove(name)
                w['discard'].append(name)
        # **The hero's turn ends, so the hero's conditions tick** (core-rules 7), and this line did
        # not exist. It had nothing to do: every condition in the file was one a goblin had put on
        # the hero, ticking on that goblin's clock, and the hero created none. Now the hero does --
        # a Scorch burns a goblin for two turns and the two turns are counted here.
        self.tick_conds('w')

    def try_ward(self, raw, d, absorbed, melee, src, crit):
        """**The Close Work: the attacker's arm is moved and one of their own takes it.**

        Returns True when the blow has been dealt elsewhere, in which case `take_hit` is done.

        **Gated on the engine's own doctrine and not on a threshold of its own.**
        `worthAnswering` asks one question of every reaction -- *does this stop a Wound or stop you
        being dropped* -- and `deflectHit` asks for either half by name, because moving somebody
        else's arm is worth it on both counts. A deflect takes the WHOLE blow, so `reduce` is the
        blow: the question is whether the hit, as it would land, Wounds or drops.

        **What is not modelled, and the direction each one errs in:**

          - The victim gets no reaction of its own. A goblin has no hand (core-rules 9), so there
            is nothing to spend -- this is the rule rather than a simplification.
          - The victim's own armour IS read, which is what substituting the taker means.
          - Nothing here is worth anything on a ranged Strike: the card prints *adjacent*, and the
            arm you are moving has to be in reach of its own side.
          - The slate drains for the fight on the first use, so this **understates** a long fight
            and is exact for the three-round ones these scenarios run.
        """
        w, cfg = self.w, self.cfg
        warded = [k for k in w['warded'] if not k['spent'] and k['ward'].get('deflect')]
        if not warded:
            return False
        if not melee:
            return False
        if w['exhausted'] or not self.can_react():
            return False
        # The blow as it would land, which is what the doctrine is asked about.
        would = d - absorbed
        if crit and cfg.crit_floor:
            would = max(1, would)
        if would <= 0:
            return False
        if not (would >= WOUND_AT or would >= w['hp']):
            return False
        # **The victim is the ATTACKER's neighbour, not the hero's.** You are moving the attacker's
        # arm, so the blow goes where that arm can reach, and what it finds there is one of theirs.
        attacker = self.gob(src)
        if not attacker:
            return False
        victim = next((g for g in self.alive()
                       if g['id'] != attacker['id'] and cheb(g['pos'], attacker['pos']) == 1), None)
        if not victim:
            return False
        # The price, and it is refused when it cannot be paid in full rather than part-paid: a
        # reaction you cannot afford is not a reaction (core-rules 3).
        payable = [c for c in w['hand'] if c not in DEAD]
        if len(payable) < cfg.ward_card:
            return False
        if cfg.ward_stamina and self.out_of_stamina():
            return False
        for _ in range(cfg.ward_card):
            card = min(payable, key=self.keep)
            payable.remove(card)
            w['hand'].remove(card)
            w['discard'].append(card)
        for _ in range(cfg.ward_stamina):
            self.spend_stamina()
        warded[0]['spent'] = True
        hurt = min(victim['hp'], max(0, raw - foe_armour(victim)))
        victim['hp'] -= hurt
        self.s['react_ward'] += 1
        self.s['prevented_ward'] += would
        self.s['ward_dealt'] += hurt
        if victim['hp'] <= 0:
            self.s['ward_killed'] += 1
        self.log(f"  Warrior wards with {warded[0]['ward']['name']}: goblin {src}'s arm moves, "
                 f"goblin {victim['id']} takes {hurt} (prevented {would})")
        return True

    def take_hit(self, raw, melee, src, crit=False, plus2=False, pierce=0):
        w, cfg = self.w, self.cfg
        self._board = self.board()
        # *Nothing Gets Through*: while Overloaded, armour counts double. Overloaded is not free --
        # the hero is Slowed and two cards are Spent for the fight -- so this reads both prices.
        armor = self.armour_now()
        # **The critical deck decides what the Critical did** (core-rules 5), so the doubling is no
        # longer certain. Modelled as its distribution: ten cards reshuffled on empty is close
        # enough to independent draws at one crit in twenty attacks.
        #
        # **The DOUBLING is settled here and the RIDER is applied at the bottom**, which is where
        # the engine puts each of them: `drawCritEffect` returns its riders and `resolveAttack`
        # applies them after the damage, beside the ammunition's condition (resolve.mjs). So the
        # hit that found the gap meets the armour the target is actually wearing, and the gap is
        # what the NEXT attack walks through.
        #
        # [CHANGED 2026-11-09] It used to apply before the armour read, and that is the ordering
        # the published table in core-rules 5 was measured under: the condition face both gave up
        # its doubling and collected the whole benefit immediately, on the same blow. The deck is a
        # trade now rather than a discount, and it is only worth drawing because `duration: 1`
        # reaches the attacker's own next turn.
        #
        # *Stopped Cold* -- Halted, the next turn does not happen -- is drawn and its damage half
        # resolved, but the lost turn is NOT modelled: nothing in this file skips a turn from a
        # condition. So these figures still understate the deck by one card in ten, and
        # understating is the right direction for a number used to decide whether to ship it.
        riders = []
        if crit and cfg.crit_deck:
            doubles, rider = crit_face(self.rng)
            if not doubles and not cfg.crit_deck_rides:
                raw = raw // 2                          # not doubled: the plain figure
            riders = ['exposed', 'offBalance'] if rider == 'both' else [rider] if rider else []
        # `ignores N` comes off armour and never off Block (core-rules 5).
        # **Exposed zeroes armour**, read off the derived number exactly as the engine reads it.
        if any(CONDITIONS[c['key']].get('zeroes_armour') for c in w['conds']):
            armor = 0
        else:
            armor = max(0, armor - pierce)
        # A face that finds the gap in the plate takes no armour off at all.
        if (crit and cfg.crit_pierces) or (plus2 and cfg.plus2_pierces):
            armor = 0
        d = max(0, raw - armor)
        # **Off Balance zeroes Block.** Block stays a stored, spent field, so this is a view of it
        # and not a write -- the same split the engine makes between `block` and `blockNow`.
        off_balance = any(CONDITIONS[c['key']].get('zeroes_block') for c in w['conds'])
        block_now = 0 if off_balance else max(0, w['block']) + w.get('guard', 0)
        absorbed = 0 if (crit and cfg.crit_unblockable) else min(block_now, d)
        # **A ward answers before anything else, because the blow never arrives.**
        #
        # The engine calls `deflectHit` from `resolveAttack` ahead of the bodyguard and ahead of the
        # reduction policy, and it substitutes the TAKER rather than patching the damage -- so
        # armour, Block and the Wound threshold are all recomputed against whoever ends up with it.
        # That is why this sits above every state write below: a deflected blow costs the hero the
        # card and the stamina and nothing else.
        if self.try_ward(raw, d, absorbed, melee, src, crit):
            return
        if not off_balance:
            w['guard'] = 0                  # the armour's Block met this attack, the first
        if not cfg.persistent_block:
            w['block'] = max(0, w['block'] - absorbed)  # old rule: one hit used the whole block up
        d -= absorbed
        # A Critical always gets at least one point through, after armour and Block alike.
        if crit and cfg.crit_floor:
            d = max(1, d)
        self.s['prevented_armor'] += min(raw, self.armour_base)
        self.s['prevented_shieldup'] += absorbed
        can_react = (not w['exhausted'] and any(c != 'Wound' for c in w['hand'])
                     and not self.out_of_stamina())
        reserve = 0 if w['acted'] else 2
        # emergency potion via a Use reaction
        if can_react and w['hp'] - d <= 2 and w['potions'] and 'Quick Hands' in w['hand']:
            w['hand'].remove('Quick Hands')
            w['discard'].append('Quick Hands')
            self.spend_stamina()
            w['potions'] -= 1
            card = self.fate_w.draw(0)
            gain = min(fate_apply(4, card), cfg.hp - w['hp'])
            w['hp'] += gain
            self.s['react_use'] += 1
            self.log(f"  Warrior reacts: drinks potion +{gain}")
        if d > 0 and w['hand'] and not w['exhausted'] and self.can_react():
            # **Every reaction that answers a serious hit fires, and they stack.**  [RULED 2026-12-11]
            #
            # The engine's `chooseReactions`: a hit that would Wound or drop is answered by every
            # upright Block and Parry, and the reductions add. A Block is the shield's Defend (2,
            # no "+1 for being a shield" any more) and a Parry the Longsword's Defend (1), which is
            # what the engine reads off the items. There is no Brace: a card whose reaction cannot
            # answer is kept. `reserve` is the hand the hero keeps for their own turn -- the cards
            # a player turns sideways -- and a lethal blow overrides it.
            lethal = w['hp'] - d <= 0
            serious = lethal or d >= WOUND_AT
            def reduction(c):
                r = self.cards[c][2]
                if r == 'block':
                    return 2, 'block'
                if r == 'parry' and melee:
                    return 1, 'parry'
                return 0, None
            if serious:
                answering = [c for c in w['hand'] if c not in DEAD and reduction(c)[0] > 0]
                answering.sort(key=lambda c: (-reduction(c)[0], -self.keep(c)))
                spare = len(w['hand']) - (0 if lethal else reserve)
                for card in answering[:max(0, spare)]:
                    if d <= 0 or self.out_of_stamina():
                        break
                    amount, kind = reduction(card)
                    cut = min(amount, d)
                    w['hand'].remove(card)
                    w['discard'].append(card)
                    self.spend_stamina()
                    d -= cut
                    self.s['react_' + kind] += 1
                    self.s['prevented_react'] += cut
                    self.log(f"  Warrior reacts with {card} ({kind}) -> prevents {cut}")
        w['hp'] -= d
        self.s['dmg_taken'] += d
        self.log(f"  Goblin {src} hits for {raw} -> warrior takes {d}, HP {w['hp']}")
        # core-rules 8: five or more from a single hit, after armor. Dropping to 0 is the other
        # event and needs no code here -- the fight is over and the deck is reshuffled anyway.
        if cfg.wounds and d >= WOUND_AT:
            w['discard'].append('Wound')
            self.s['wounds_taken'] += 1
        if cfg.heavy_hits and d >= 5 and w['hand']:
            lost = min(w['hand'], key=self.keep)
            w['hand'].remove(lost)
            w['discard'].append(lost)
            self.s['heavy_hit_discards'] += 1
        # The critical deck's rider, after the blow it arrived with. `by=src` so it ticks on the
        # clock of the creature that drew the card, which is what lets that creature use it.
        for key in riders:
            if key in ('corrode', 'blunt'):
                self.s['gear_' + key] += 1
            if key == 'corrode':
                # The Armour Gives: a point off the armour, for the rest of the fight.
                self.armor_lost = min(self.armour_base, self.armor_lost + 1)
            elif key == 'blunt':
                # The Weapon Gives: a point off what the hero strikes for, for the rest of the fight.
                self.blunt_lost = min(WEAPONS[self.w['weapon']]['strike'],
                                      self.blunt_lost + 1)
            else:
                self.apply_cond(key, 1, by=src)

    def daze_worth(self, gd):
        """**What a Daze on a creature is worth for one of its turns**, in HP the hero does not take.

        Read off the deck rather than chosen. A Daze takes the second step of an intent and nothing
        else (core-rules 9), so what it is worth is the chance that the second step was the Strike,
        times what that Strike would have got through the hero's armour. Of this deck's eight cards
        three have a second step and two of those are the Strike, so it is a quarter of a hit.

        **It is not `cond_pain` with the sign flipped**, and that is the point: what a condition
        costs the hero and what it is worth against a goblin are two questions. A Daze on the hero
        costs them a card they wanted to play; a Daze on a goblin costs the hero nothing and buys
        them a blow that never lands.

        This understates it against the built roster, where **49% of intent cards are two-step**
        against this deck's 37.5%, and overstates nothing: an armoured hero prices it lower, which
        is right -- a blow that was going to be soaked anyway is not worth preventing.
        """
        share = sum(1 for ops in GOBLIN_CARDS.values()
                    if len(ops) > 1 and ops[1][0] in ('strike', 'rock')) / len(GOBLIN_CARDS)
        return (self.cfg.daze_worth_scale
                * share * max(0, foe_damage(gd, self.cfg.goblin_dmg) - self.armour_now()))

    # --- goblins
    def routs(self, g):
        """Has this goblin's nerve broken?"""
        if self.cfg.cowardly_mode == 'group':
            return 2 * len(self.alive()) <= len(self.gobs)
        return g['hp'] < self.cfg.goblin_hp / 2

    def saddle_pen(self):
        """An untrained rider's attacks from the saddle draw fate with disadvantage."""
        return bool(self.horse) and not self.cfg.riding_trained

    def horse_takes(self, raw, src):
        """A blow at the horse. At 0 the rider is thrown: Prone, and on foot from here on."""
        h = self.horse
        d = max(0, raw - h['armor'])
        h['hp'] -= d
        self.s['horse_dmg'] += d
        self.log(f"  Goblin {src} hits the horse for {d} -> {h['hp']} HP")
        if h['hp'] <= 0:
            self.horse = None
            self.s['thrown'] += 1
            self.apply_cond('prone', 1, 0, by=src)
            self.log("  the horse goes down and the Warrior is thrown, Prone")

    def ground_catches(self, g):
        """A creature entering or starting its turn on the hero's ground takes its condition."""
        zone = self.ground.get(g['pos'])
        if zone and zone['cond']:
            if self.apply_cond(zone['cond'], 1, 1, by='w', on=g) is not False:
                self.s['ground_conds'] += 1

    def ground_tick(self):
        """The start of the hero's turn: the wall goes, and the Sphere Entire bites what is in it."""
        self.hero_turns += 1
        for q in [q for q, z in self.ground.items() if z['until'] is not None and z['until'] < self.hero_turns]:
            del self.ground[q]
        for g in self.alive():
            zone = self.ground.get(g['pos'])
            if zone and zone['dmg']:
                g['hp'] = max(0, g['hp'] - zone['dmg'])
                self.s['ground_dmg'] += zone['dmg']
                self.log(f"  the ground bites goblin {g['id']} for {zone['dmg']} -> {g['hp']} HP")
                if g['hp'] <= 0:
                    self.s['foe_burned_down'] += 1

    def lay_ground(self, spell, squares):
        """Lay a Sphere spell's squares. `until` counts the hero's turns: the wall lasts to the next."""
        gd = spell['ground']
        until = self.hero_turns + gd['turns'] if gd.get('turns') else None
        for q in squares:
            self.ground[q] = dict(cond=gd.get('cond'), dmg=gd.get('dmg', 0), until=until)
        self.s['ground_laid'] += 1
        self.log(f"  Warrior lays {spell.get('name', 'ground')} on {sorted(squares)}")

    def foe_move(self, g, n):
        """A creature's printed Move as it plays, under whatever is on it (core-rules 7).

        The hero's `move_mod` is these same three rules and cannot be shared: it also carries a
        bad leg and a burdened back, which are a character's and not a creature's. What IS shared
        is the table -- `blocks_move`, `halves_move`, `reduces_move` -- so a new condition is a row
        on this side too rather than a second code path.
        """
        conds = g.get('conds', ())
        if any(CONDITIONS[c['key']].get('blocks_move') for c in conds):
            return 0
        if any(CONDITIONS[c['key']].get('halves_move') for c in conds):
            n //= 2
        worst = max([c['value'] for c in conds
                     if CONDITIONS[c['key']].get('reduces_move')] or [0])
        return max(0, n - worst)

    def goblin_act(self, g, card):
        """One goblin takes its turn, on its type's intent card for this round."""
        wp = lambda: self.w['pos']
        # **Burning and Poisoned bite at the start of the victim's turn** (core-rules 7), and a
        # creature is a victim. This is the first damage in this file a goblin has ever taken from
        # anything but a blow, and it can finish one: a goblin that burns to death on its own turn
        # is a kill the hero spent no card on, which is most of what a damaging condition buys.
        bite = sum(c['value'] for c in g['conds'] if CONDITIONS[c['key']].get('damage'))
        if bite:
            g['hp'] = max(0, g['hp'] - bite)
            self.s['foe_tick_damage'] += bite
            self.log(f"  conditions bite goblin {g['id']} for {bite} -> {g['hp']} HP")
            if g['hp'] <= 0:
                self.s['foe_burned_down'] += 1
                self.log(f"  Goblin {g['id']} dies of it")
                return
        # *Whoever starts a turn in it* takes the ground's condition (way-cards, Elemental Magic).
        if g['pos'] in self.ground:
            self.ground_catches(g)
        # routing is not the same as playing Cower: a Cower goblin retreats and comes back,
        # a routed one leaves the fight for good
        routing = self.cfg.cowardly and self.routs(g)
        ops = [('away', 3)] if routing else GOBLIN_CARDS[card]
        # **Dazed costs a creature the second step of its intent** (core-rules 9, ruled
        # 2026-11-28). A creature holds no hand of halves -- it has one card, and a card is a
        # sequence -- and no intent in the pool is longer than two steps, so the first step is the
        # primary and anything after it is the secondary. The character's rule in the creature's
        # vocabulary rather than a second rule.
        #
        # **What it takes depends on the card**, which is the whole texture of it: of this deck's
        # eight, *Rush* and *Swarm* lose their Strike, *Stab & Scurry* loses the step away, and the
        # other five lose nothing. The intent is face down when you daze it, so it is a gamble --
        # 3 of 8 here against 49% of the built roster's intent cards, so this deck understates it.
        if ops and any(CONDITIONS[c['key']].get('blocks_secondary') for c in g['conds']):
            self.s['foe_dazed_turns'] += 1
            if len(ops) > 1:
                self.s['foe_dazed_steps'] += 1
            ops = ops[:1]
        for op in ops:
            if self.w['hp'] <= 0:
                return
            blocked = {o['pos'] for o in self.alive() if o is not g} | {wp()}
            kind = op[0]
            if kind in ('move', 'away'):
                dist = cheb(g['pos'], wp())
                dist_from = g['pos']
                prof = foe(g['weapon'])
                flee = kind == 'away' or (prof['ranged'] and dist == 1)
                if prof['ranged'] and not flee and dist <= prof['rng']:
                    continue
                # **A budget rather than a count of steps**, because difficult ground costs two
                # (core-rules 11) and a creature with one left does not enter it. With no ground on
                # the map every step costs one and this is the old loop exactly.
                budget = self.foe_move(g, op[1])
                while budget > 0:
                    if not flee and cheb(g['pos'], wp()) <= 1:
                        break
                    if flee:
                        nxt = step_away(g['pos'], wp(), blocked)
                    elif self.ground:
                        nxt = step_toward_ground(g['pos'], wp(), blocked, self.ground)
                    else:
                        nxt = step_toward(g['pos'], wp(), blocked)
                    if nxt is None:
                        break
                    cost = 2 if nxt in self.ground else 1
                    if cost > budget:
                        break
                    budget -= cost
                    g['pos'] = nxt
                    if nxt in self.ground:
                        self.ground_catches(g)
                        if g['hp'] <= 0:
                            return
                # "An enemy that ENDS ITS MOVEMENT next to you" (core-rules 11), which is a rule
                # about ARRIVING. A goblin already in your face that plays Stab & Scurry breaks out
                # of the loop above without taking a step, and answering that costs a card for
                # nothing -- so the trigger needs the step to have happened and the square to be new.
                if not routing and cheb(g['pos'], wp()) <= 1 and (
                        self.cfg.sidestep_mode == 'any'
                        or (g['pos'] != dist_from and dist > 1)):
                    self.sidestep(g)
                if routing:
                    x, y = g['pos']
                    at_edge = x in (0, GRID_W - 1) or y in (0, GRID_H - 1)
                    # it has to actually outrun the hero, not just stand on a map edge
                    if at_edge and cheb(g['pos'], wp()) >= ESCAPE_DIST:
                        g['hp'] = 0
                        self.s['goblins_fled'] += 1
                        self.log(f"  Goblin {g['id']} flees the battle")
            elif kind in ('strike', 'rock'):
                dist = cheb(g['pos'], wp())
                # Ground marked *cover* stands in the way like a body does (core-rules 11).
                others = {o['pos'] for o in self.alive() if o is not g} | set(self.ground)
                # The Weapon Gives is subtracted in both branches, by `foe_damage` for a Strike and
                # by hand for a rock -- a blunted goblin throws the same rock, and the rock's 1 is
                # the card's number rather than the creature's, so it does not come through the
                # profile. This used to be one shared line below; it moved up here when
                # `foe_damage` took the subtraction over, so that there is one place a creature's
                # damage is worked out and not one and a half.
                if kind == 'rock':
                    rng_, value, ranged = 4, max(0, 1 - g.get('blunted', 0)), True
                else:
                    prof = foe(g['weapon'])
                    rng_ = prof['rng']
                    value = foe_damage(g, self.cfg.goblin_dmg)
                    ranged = prof['ranged']
                if dist > rng_:
                    continue
                if kind == 'strike' and op[1] == 'swarm' and any(cheb(o, wp()) == 1 for o in others):
                    value += 1
                dis = ranged and (dist == 1 or has_cover(g['pos'], wp(), others))
                adv = self.cfg.pack_tactics and not ranged and any(cheb(o, wp()) == 1 for o in others)
                # Prone: melee Strikes against you have advantage (core-rules 7). Two sources of
                # advantage still give one, which the draw mode already handles.
                if not ranged and any(CONDITIONS[c['key']].get('enemy_melee_advantage')
                                      for c in self.w['conds']):
                    adv = True
                if dis:
                    self.s['goblin_disadv'] += 1
                if adv:
                    self.s['goblin_adv'] += 1
                fc = self.fate_g.draw(int(adv) - int(dis))
                raw = fate_apply(value, fc)
                # The intent's own piercing, which is a property of the round rather than of the
                # creature: armour is reduced for every goblin acting on this card.
                pierce = self.cfg.pierce_intent if card == 'Find the Joint' else 0
                # And the weapon's own, which is the creature's and not the round's: a Tail Club
                # ignores 2 of your armour on every swing (gear.mjs).
                if kind == 'strike':
                    pierce += foe(g['weapon']).get('ignores', 0)
                if self.horse and self.rng.random() < self.cfg.horse_hit_share:
                    self.horse_takes(raw, g['id'])
                    continue
                self.take_hit(raw, not ranged, g['id'], crit=(fc == 'CRIT'), plus2=(fc == 2),
                              pierce=pierce)
                if kind == 'strike' and op[2] == 'expose' and fc != 'MISS':
                    # `by=g['id']`, which it was missing: an Exposed with no creator fell through
                    # to the victim's clock instead of the goblin's, so every expose_intent figure
                    # before 2026-11-09 was measured on the wrong turn.
                    self.apply_cond('exposed', 1, by=g['id'])
                if kind == 'strike' and op[2] == 'daze' and fc != 'MISS':
                    self.apply_cond(self.cfg.goblin_condition,
                                    self.cfg.goblin_cond_dur,
                                    self.cfg.goblin_cond_value, g['id'])
                    self.s['daze_applied'] += 1
        # **The clock runs out at the END of this creature's turn** (core-rules 7), and never on
        # the turn a condition landed -- `tick_conds` carries that guard. An early return above
        # means the warrior is down and the fight is over, so there is nothing to tick.
        self.tick_conds(g['id'])


# ---------------------------------------------------------------- runner
def run_scenario(cfg, fights, seed):
    rng = random.Random(seed)
    wins, losses, timeouts = 0, 0, 0
    agg = collections.defaultdict(list)
    plays, gplays = collections.Counter(), collections.Counter()
    for _ in range(fights):
        g = Game(cfg, rng)
        r = g.run()
        wins += r is True
        losses += r is False
        timeouts += r is None
        for k in ('rounds', 'hp_left', 'catch_breath', 'exhausted_turns', 'dazed_turns', 'daze_applied',
              'tick_damage', 'shaken', 'shaken_off', 'lifted', 'cancelled',
                  'react_block', 'react_parry', 'react_use', 'react_sidestep',
                  # The ward's four: how often it answered, what it kept off the hero, what it put
                  # on the other side, and how often that finished somebody.
                  'react_ward', 'prevented_ward', 'ward_dealt', 'ward_killed',
                  'prevented_react', 'reloads', 'shots_fired', 'cards_spent',
                  # Casting, in the four ways it can go: off a formula, off an implement, with
                  # nothing left to cast at all, and held because nothing it does is visible here.
                  'casts', 'casts_prepared', 'casts_implement', 'casts_dry', 'casts_held',
                  'casts_condition_lost', 'blast_self', 'strained', 'casts_unarmed',
                  # The other side of the condition rules, which had no numbers at all before
                  # 2026-11-28 because nothing read a condition on a goblin.
                  'foe_conds', 'foe_tick_damage', 'foe_burned_down', 'foe_dazed_turns',
                  'foe_dazed_steps', 'foe_corrode', 'blast_self_cond',
                  'no_legal_play',
                  # The stamina rule's own two: what the budget actually bought, and the dump
                  # that is the wall. Both are 0 when the rule is off, which is how a run says so.
                  'cards_played', 'deck_dumped',
                  'prevented_armor', 'prevented_shieldup', 'dmg_taken', 'heavy_hit_discards', 'wounds_taken',
                  'recalls',
                  'fears_taken', 'fears_cornered', 'fear_squares', 'confused_rounds',
                  'goblin_disadv', 'goblin_adv', 'goblins_fled', 'fate_miss', 'fate_crit',
                  # The hero's own side of the cover rule, 0 unless cover_both_ways is on.
                  'hero_cover_disadv',
                  # The two faces of the critical deck whose loss outlives the fight.
                  'gear_corrode', 'gear_blunt',
                  # *The Silent Knife* and *The Last Drop*, so a figure says whether it was cast.
                  'silent_kills', 'extra_turns', 'reads', 'debt_paid', 'ground_laid', 'ground_conds',
                  'ground_dmg', 'horse_dmg', 'thrown'):
            agg[k].append(g.s[k])
        if 'deck_empty_round' in g.s:
            agg['deck_empty_round'].append(g.s['deck_empty_round'])
        if r:
            agg['hp_left_win'].append(g.s['hp_left'])
        plays.update(g.plays)
        gplays.update(g.gplays)
    return dict(cfg=cfg, wins=wins, losses=losses, timeouts=timeouts, fights=fights,
                agg=agg, plays=plays, gplays=gplays)


def mean(xs):
    return statistics.fmean(xs) if xs else float('nan')


SCENARIOS = [
    # the rules as written in draft 0.2: Goblin Spear 3, Pack Tactics + Cowardly
    Config(name='A  baseline: 3 goblin spears'),
    Config(name='B  3 spears, goblins go first', first='goblins'),
    Config(name='B2 3 spears, initiative drawn each fight', first='random'),
    Config(name='C  4 spears (moderate)', goblins=('spear',) * 4),
    Config(name='D  4 goblins, 2 spear + 2 bow (hard)', goblins=('spear', 'spear', 'bow', 'bow')),
    Config(name='E  5 spears', goblins=('spear',) * 5),
    # what each piece of the change is worth
    Config(name='F  draft 0.1 damage: spear 2', goblin_dmg=2),
    Config(name='G  draft 0.1 damage, 4 goblins', goblin_dmg=2, goblins=('spear',) * 4),
    Config(name='H  draft 0.1 block: one-shot Shield Up', persistent_block=False),
    Config(name='I  draft 0.1 block, 4 goblins', persistent_block=False, goblins=('spear',) * 4),
    Config(name='J  draft 0.1 block, 2 spear + 2 bow', persistent_block=False,
           goblins=('spear', 'spear', 'bow', 'bow')),
    # tactics isolated
    Config(name='K  no tactics, 4 goblins', pack_tactics=False, cowardly=False, goblins=('spear',) * 4),
    Config(name='L  pack only, 4 goblins', cowardly=False, goblins=('spear',) * 4),
    # hero-side knobs
    Config(name='M  no Strong feature', strong=False),
    Config(name='N  no double strike (Weapon Swap sec = Move 1)', double_strike=False),
    Config(name='O  warrior armor 0', armor=0),
    Config(name='P  warrior armor 2', armor=2),
    Config(name='Q  heavy-hits rule on, 4 goblins', heavy_hits=True, goblins=('spear',) * 4),
    # exhaustion
    Config(name='R  12-card deck, 4 goblins', deck_cut=4, goblins=('spear',) * 4),
    Config(name='S  12-card deck, 2 spear + 2 bow', deck_cut=4,
           goblins=('spear', 'spear', 'bow', 'bow')),
    Config(name='T  catch breath only when exhausted', cb_threshold=1, goblins=('spear',) * 4),
    Config(name='U  catch breath early (hand <= 4)', cb_threshold=4, goblins=('spear',) * 4),
    # alternative Cowardly: the group breaks instead of each goblin running when hurt
    Config(name='V  group morale, 4 spears', cowardly_mode='group', goblins=('spear',) * 4),
    Config(name='W  group morale, 2 spear + 2 bow', cowardly_mode='group',
           goblins=('spear', 'spear', 'bow', 'bow')),
    Config(name='X  group morale, 5 spears', cowardly_mode='group', goblins=('spear',) * 5),
    # cost of Overloaded: 2 random cards Spent for the whole fight (core-rules 4, Carrying)
    Config(name='Y  overloaded, 4 spears', deck_cut=2, deck_cut_random=True,
           goblins=('spear',) * 4),
    Config(name='Z  overloaded, 2 spear + 2 bow', deck_cut=2, deck_cut_random=True,
           goblins=('spear', 'spear', 'bow', 'bow')),
    # What a fright costs, and the cell it all lands in: Fear is nearly free in a scrum and
    # savage when the hero has to CLOSE, because every square back is another free shot
    # (core-rules 8).
    Config(name='AA Fear 2, 3 spears', fear=2),
    Config(name='AB Fear 2, 5 spears', fear=2, goblins=('spear',) * 5),
    Config(name='AC Fear 2, 2 spear + 2 bow', fear=2,
           goblins=('spear', 'spear', 'bow', 'bow')),
    Config(name='AD Fear 2 against a raw 8', fear=2, goblin_dmg=8),
    # The other three intruders that reach the action deck or the fate deck. Rage is absent on
    # purpose: it costs you a swing aimed at an ally, and there are no allies in here. It is
    # priced in sim/party_sim.py (analysis-2026-12-13f.md).
    Config(name='AE Compulsion 1, 4 spears', compulsion=1, goblins=('spear',) * 4),
    Config(name='AF Hex 1, 4 spears', hex=1, goblins=('spear',) * 4),
    Config(name='AG Confusion 2, 4 spears', confusion=2, goblins=('spear',) * 4),
    Config(name='AH Confusion 2, 2 spear + 2 bow', confusion=2,
           goblins=('spear', 'spear', 'bow', 'bow')),
    # **A swapped Miss**, on all four published encounters, and the isolate that says how much of
    # it is the card. See analysis-2026-12-05.md.
    Config(name='AI Miss swapped for a plain card, 3 spears', fate_swap_miss=1),
    Config(name='AJ Miss swapped, 4 spears', fate_swap_miss=1, goblins=('spear',) * 4),
    Config(name='AK Miss swapped, 5 spears', fate_swap_miss=1, goblins=('spear',) * 5),
    Config(name='AL Miss swapped, 2 spear + 2 bow', fate_swap_miss=1,
           goblins=('spear', 'spear', 'bow', 'bow')),
    # The Miss stays and its reshuffle goes: what the rule costs, with the card held still.
    Config(name='AM Miss kept, no reshuffle on it, 3 spears', fate_reshuffle_on_miss=False),
    Config(name='AN Miss kept, no reshuffle on it, 4 spears', fate_reshuffle_on_miss=False,
           goblins=('spear',) * 4),
    Config(name='AO Miss kept, no reshuffle on it, 5 spears', fate_reshuffle_on_miss=False,
           goblins=('spear',) * 5),
    Config(name='AP Miss kept, no reshuffle on it, 2 spear + 2 bow',
           fate_reshuffle_on_miss=False, goblins=('spear', 'spear', 'bow', 'bow')),
    # The -2 swapped instead: a weak card that is not a stopper, which is the control.
    Config(name='AQ -2 swapped for a plain card, 3 spears', fate_swap_worst=1),
    Config(name='AR -2 swapped, 4 spears', fate_swap_worst=1, goblins=('spear',) * 4),
    Config(name='AS -2 swapped, 5 spears', fate_swap_worst=1, goblins=('spear',) * 5),
    Config(name='AT -2 swapped, 2 spear + 2 bow', fate_swap_worst=1,
           goblins=('spear', 'spear', 'bow', 'bow')),
    # Both, because a ladder's second rung is only worth what it adds to its first.
    Config(name='AU Miss and -2 both swapped, 3 spears', fate_swap_miss=1, fate_swap_worst=1),
    Config(name='AV Miss and -2 both swapped, 4 spears', fate_swap_miss=1, fate_swap_worst=1,
           goblins=('spear',) * 4),
    Config(name='AW Miss and -2 both swapped, 5 spears', fate_swap_miss=1, fate_swap_worst=1,
           goblins=('spear',) * 5),
    Config(name='AX Miss and -2 both swapped, 2 spear + 2 bow', fate_swap_miss=1,
           fate_swap_worst=1, goblins=('spear', 'spear', 'bow', 'bow')),
    # --- what a reaction cast costs (core-rules 3, built 2026-12-05) ---
    #
    # A reaction spell is paid for with **one upright card out of the hand and a point of
    # stamina**, which is the first price in the game charged in cards for something that is not a
    # card, and nothing in the rules derives either half of it. These rows charge it, do not charge
    # it, and charge each half alone -- which is the only way to find out which half is the price.
    #
    # **Three spears is the wrong field for the question and is here to show why.** A ward answers
    # a blow that would Wound or drop (`worthAnswering`), and a goblin spear against Leather is two
    # points: the doctrine almost never fires, so the price is measured on an event that does not
    # happen. BA onwards put the hero somewhere a blow is actually serious.
    Config(name='AY ward prepared, free, 3 spears',
           wards=('The Close Work',), ward_card=0, ward_stamina=0),
    Config(name='AZ ward prepared at the printed price, 3 spears', wards=('The Close Work',)),

    Config(name='BA no ward, 5 spears', goblins=('spear',) * 5),
    Config(name='BB ward free, 5 spears', goblins=('spear',) * 5,
           wards=('The Close Work',), ward_card=0, ward_stamina=0),
    Config(name='BC ward for a card only, 5 spears', goblins=('spear',) * 5,
           wards=('The Close Work',), ward_card=1, ward_stamina=0),
    Config(name='BD ward for a stamina only, 5 spears', goblins=('spear',) * 5,
           wards=('The Close Work',), ward_card=0, ward_stamina=1),
    Config(name='BE ward at the printed price, 5 spears', goblins=('spear',) * 5,
           wards=('The Close Work',)),
    # And the control for the card half: two cards for the same formula. If one card is a price,
    # two is twice it, and a dial that answers the same number to both is a dial measuring nothing.
    Config(name='BF ward for two cards, 5 spears', goblins=('spear',) * 5,
           wards=('The Close Work',), ward_card=2, ward_stamina=1),

    # The other field a deflect can fire in: two creatures that each hit for 6, so every blow is
    # one point short of a Wound and a Critical is well past it. Two is the minimum -- a deflect
    # needs somebody beside the attacker to take it, which is why the ogre row is not here.
    Config(name='BG no ward, 2 brutes', goblins=('brute', 'brute')),
    Config(name='BH ward free, 2 brutes', goblins=('brute', 'brute'),
           wards=('The Close Work',), ward_card=0, ward_stamina=0),
    Config(name='BI ward at the printed price, 2 brutes', goblins=('brute', 'brute'),
           wards=('The Close Work',)),

    # **What a Shadow formula costs at the table**: two Wilds carried from earlier casts today, on
    # the four published encounters. The Hex row AF is the same card count with a Miss's face.
    Config(name='BJ two Wilds, 3 spears', wilds=2),
    Config(name='BK two Wilds, 4 spears', wilds=2, goblins=('spear',) * 4),
    Config(name='BL two Wilds, 5 spears', wilds=2, goblins=('spear',) * 5),
    Config(name='BM two Wilds, 2 spear + 2 bow', wilds=2, goblins=('spear', 'spear', 'bow', 'bow')),

    # **A Wound brought from the last fight**, and the declined rule that would have held it in hand
    # until a breath. See analysis-2026-12-13c.md.
    Config(name='BN two carried Wounds, 4 spears', carried_wounds=2, goblins=('spear',) * 4),
    Config(name='BO two carried Wounds held to a breath, 4 spears', carried_wounds=2,
           wound_sticky=True, goblins=('spear',) * 4),

    # **One card out of the discard, once a fight**, chosen and at random: the two depths core-rules
    # 8 rules for a named reach. See analysis-2026-12-13d.md.
    Config(name='BP reach one chosen card, 2 spear + 2 bow', recall=1,
           goblins=('spear', 'spear', 'bow', 'bow')),
    Config(name='BQ reach one random card, 2 spear + 2 bow', recall=1, recall_random=True,
           goblins=('spear', 'spear', 'bow', 'bow')),

    # **Rungs 3 and 4 against something that hits hard enough to need them**: one Forest Troll and
    # one Revenant from the bestiary, alone, so neither runs and neither has a pack to lean on.
    # See analysis-2026-12-13e.md.
    Config(name='BR Leather against a troll', goblins=('troll',), cowardly=False, pack_tactics=False),
    Config(name='BS Plate against a troll', armor=4, goblins=('troll',), cowardly=False,
           pack_tactics=False),
    Config(name='BT Leather against a revenant', goblins=('revenant',), cowardly=False,
           pack_tactics=False),
    Config(name='BU Plate against a revenant', armor=4, goblins=('revenant',), cowardly=False,
           pack_tactics=False),]



def report(res):
    a, f = res['agg'], res['fights']
    print(f"\n## {res['cfg'].name}")
    print(f"win {100 * res['wins'] / f:5.1f}%  loss {100 * res['losses'] / f:5.1f}%  timeout {100 * res['timeouts'] / f:4.1f}%"
          f"   rounds {mean(a['rounds']):.1f}   HP left on win {mean(a['hp_left_win']):.1f}")
    print(f"deck runs dry in round {mean(a['deck_empty_round']):.1f} (in {100 * len(a['deck_empty_round']) / f:.0f}% of fights)"
          f"   catch breath/fight {mean(a['catch_breath']):.2f}   exhausted turns {mean(a['exhausted_turns']):.2f}")
    print(f"damage taken {mean(a['dmg_taken']):.1f}   prevented: armor {mean(a['prevented_armor']):.1f},"
          f" shield-up {mean(a['prevented_shieldup']):.1f}, reactions {mean(a['prevented_react']):.1f}")
    print(f"reactions/fight: block {mean(a['react_block']):.2f} parry {mean(a['react_parry']):.2f}"
          f" potion {mean(a['react_use']):.2f}")
    # Only for a scenario that prepared one: every other row would print four zeroes, and a line of
    # zeroes on every report is a line nobody reads.
    if res['cfg'].wards:
        print(f"wards/fight {mean(a['react_ward']):.3f}"
              f" (cost {res['cfg'].ward_card} card + {res['cfg'].ward_stamina} stamina)"
              f"   kept off the hero {mean(a['prevented_ward']):.2f}"
              f"   dealt to their own side {mean(a['ward_dealt']):.2f}"
              f"   of which killed {mean(a['ward_killed']):.3f}")
    print(f"daze applied {mean(a['daze_applied']):.2f}, dazed turns {mean(a['dazed_turns']):.2f}"
          f"   goblin attacks at adv/disadv {mean(a['goblin_adv']):.2f}/{mean(a['goblin_disadv']):.2f}"
          + (f"   goblins fled {mean(a['goblins_fled']):.2f}" if res['cfg'].cowardly else '')
          + (f"   heavy-hit discards {mean(a['heavy_hit_discards']):.2f}" if res['cfg'].heavy_hits else ''))


def foe_cond_report(res):
    """**What the hero's conditions did to the other side**, which had no line until 2026-11-28.

    `casts_condition_lost` is the one to read against the others: it was the count of every
    condition cast, because a condition on a goblin did nothing. It is the count of the ones this
    file still cannot read now, so it is the size of the remaining gap rather than the whole of it.
    """
    a = res['agg']
    if not any(mean(a[k]) for k in ('foe_conds', 'foe_tick_damage', 'foe_dazed_turns')):
        return
    print(f"conditions on the goblins {mean(a['foe_conds']):.2f} applied, "
          f"{mean(a['foe_tick_damage']):.2f} HP ticked off them, "
          f"{mean(a['foe_burned_down']):.2f} died of it")
    print(f"  dazed turns {mean(a['foe_dazed_turns']):.2f}, "
          f"of which a step was actually lost {mean(a['foe_dazed_steps']):.2f}; "
          f"armour corroded {mean(a['foe_corrode']):.2f}; "
          f"still inert {mean(a['casts_condition_lost']):.2f}")


def card_report(res):
    plays, f = res['plays'], res['fights']
    print(f"\n### Card use per fight ({res['cfg'].name})")
    print(f"{'card':<13}{'as primary':>12}{'as secondary':>14}")
    for name in WARRIOR_CARDS:
        print(f"{name:<13}{plays[name + '|P'] / f:>12.2f}{plays[name + '|S'] / f:>14.2f}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fights', type=int, default=3000)
    ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--log', type=int, default=0, help='print N narrated fights and exit')
    ap.add_argument('--only', default='', help='scenario IDs, e.g. A,C,BI or MNO')
    ap.add_argument('--legacy-starter-costs', action='store_true',
                    help='omit printed starter card costs as in earlier combat runs')
    args = ap.parse_args()
    scenarios = [replace(cfg, legacy_starter_costs=True) for cfg in SCENARIOS] \
        if args.legacy_starter_costs else SCENARIOS
    if args.log:
        rng = random.Random(args.seed)
        for i in range(args.log):
            print(f"\n================ Fight {i + 1} ================")
            r = Game(scenarios[0], rng, verbose=True).run()
            print('RESULT:', {True: 'warrior wins', False: 'warrior down', None: 'timeout'}[r])
        return
    if args.fights < 1:
        ap.error('--fights must be positive')
    by_id = {cfg.name.split()[0]: cfg for cfg in scenarios}
    selected = set()
    if args.only:
        for token in args.only.replace(',', ' ').split():
            scenario_id = token.upper()
            if scenario_id in by_id:
                selected.add(scenario_id)
            elif all(letter in by_id for letter in token):
                selected.update(token)
            else:
                ap.error(f'unknown scenario {token!r}')
        if not selected:
            ap.error('--only needs at least one scenario ID')
    chosen = [cfg for scenario_id, cfg in by_id.items() if not selected or scenario_id in selected]
    results = [run_scenario(cfg, args.fights, args.seed) for cfg in chosen]
    for r in results:
        report(r)
    foe_cond_report(results[0])
    card_report(results[0])


if __name__ == '__main__':
    main()
