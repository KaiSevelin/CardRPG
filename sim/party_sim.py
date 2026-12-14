#!/usr/bin/env python3
"""Monte Carlo PARTY simulator for Card RPG: several heroes, one board.

`combat_sim.py` models one hero, and some cards cost nothing there because their whole price is a
friend: Rage strikes *the nearest ally within reach* (core-rules 8), a Blast catches everyone
in its area, a Misfire finds the nearest creature. This file exists to price those. It reuses the
solo file's parts -- the fate deck, the foe profiles and intent deck, the grid helpers, the card
data -- and NOT its game: the solo `Game` reads its one hero as `self.w` throughout, and every
published number comes out of it, so it stays untouched.

**What a hero is here.** The starter Warrior, played by a one-turn lookahead that is a port of the
solo planner's scoring (`combat_sim.Game.score`) restricted to the verbs the starter deck holds:
move, strike, defend, heal, use, ready. Reactions are the solo rules: every Block and Parry answers
a hit that would Wound or drop you, a Sidestep answers an arrival, a Use drinks the potion at the
brink. Stamina is the hard wall with Catch Breath, the hand refills at the round's top and again as
your own turn begins (core-rules 3).

**What it leaves out**, all of it the same for a party with Rage and one without, so it shifts the
level and not, as far as is known, the price: spells, ground, horses, wards, the critical deck's
riders, Taunt (inert, as in the solo file), the dying rules (a hero at 0 is out of the fight), and
movement through allies is allowed but ending on one is not (core-rules 11).

Usage:
    python sim/party_sim.py                  # every scenario
    python sim/party_sim.py --only R3,R3C    # selected scenarios by ID
    python sim/party_sim.py --calibrate      # the goblin count per party size, near 60%
    python sim/party_sim.py --log 1          # one narrated fight of the first scenario chosen
"""
import argparse
import collections
import json
import math
import os
import random
from dataclasses import dataclass, replace

if __package__:
    from . import combat_sim as cs
    from .content_baseline import action_step
else:
    import combat_sim as cs
    from content_baseline import action_step

# A bigger board than the solo one, because nineteen goblins and four heroes do not fit a 10 x 8
# grid with room to manoeuvre. **Its own helpers, not the solo file's**: those read the solo grid
# as module globals, and setting them from here would quietly move every solo figure computed in
# the same process -- the regression tests import both.
GRID_W, GRID_H = 20, 10
# **Foes stand the way the solo file stands them**: spread down the board with gaps, never shoulder
# to shoulder. At most this many to a column, at the solo spacing, and the columns two apart. The
# first version packed a column solid, and a Fire Wand caught every brute from the first turn: a
# lone caster beat two brutes 93% of the time where the solo file says 13% (analysis-2026-12-14.md).
PER_COLUMN = 4
HERO_X, FOE_X = 2, 9    # seven squares apart, the solo file's opening gap
ESCAPE_DIST = cs.ESCAPE_DIST

cheb, has_cover = cs.cheb, cs.has_cover


def neighbours(p):
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if dx or dy:
                q = (p[0] + dx, p[1] + dy)
                if 0 <= q[0] < GRID_W and 0 <= q[1] < GRID_H:
                    yield q


def step_toward(pos, target, blocked):
    now = cheb(pos, target)
    cands = [q for q in neighbours(pos) if q not in blocked and cheb(q, target) < now]
    return min(cands, key=lambda q: (cheb(q, target), math.dist(q, target)), default=None)


def step_away(pos, threat, blocked):
    best, best_d = None, cheb(pos, threat)
    for q in neighbours(pos):
        if q not in blocked and cheb(q, threat) > best_d:
            best, best_d = q, cheb(q, threat)
    return best

fate_apply, foe, foe_damage = cs.fate_apply, cs.foe, cs.foe_damage


def foe_armour(g):
    """The solo file's, reading only the conditions it models: an opening such as Judged is not
    among them, and an opening never touches armour (core-rules 7)."""
    conds = g.get('conds', ())
    if any(c['key'] not in cs.CONDITIONS for c in conds):
        g = dict(g, conds=[c for c in conds if c['key'] in cs.CONDITIONS])
    return cs.foe_armour(g)
FATE_DIST, WOUND_AT, BREATH = cs.FATE_DIST, cs.WOUND_AT, cs.BREATH_RECOVERY
GOBLIN_CARDS, DEFAULTS = cs.GOBLIN_CARDS, cs.DEFAULTS

CARDS = dict(cs.WARRIOR_CARDS)
CARDS['Wound'] = ([], [], None, 0)
CARDS['Rage'] = ([], [], None, 0)
SPENT = dict(cs.WARRIOR_SPENT)

# **The starter Caster**, the solo careers table's own (careers_sim.py `CHASSIS_ROWS`): the Caster
# deck, a Fire Wand, no weapon and no shield, Leather. The Wand is the whole of its Cast: power 2,
# range 4, and an area of 1 -- the eight squares round the centre and the centre.
_CASTER_DEFS = cs.BASELINE['chassis']['Caster']
CASTER_CARDS = {card['name']: cs.action_card(card) for card in _CASTER_DEFS}
CASTER_CARDS['Wound'] = ([], [], None, 0)
CASTER_CARDS['Rage'] = ([], [], None, 0)
CASTER_SPENT = {name: spent for name, (spent, _) in
                ((c['name'], cs.card_costs(c)) for c in _CASTER_DEFS) if spent}
WAND = cs.IMPLEMENTS['fire_wand']
BLOOD_HURT, BLOOD_WHOLE = cs.BLOOD_HURT, cs.BLOOD_WHOLE
FATE_EVEN = cs.FATE_EVEN
DEAD = {'Wound', 'Rage'}
# What laying an opening down is worth to the player who does it, when a reader is in a hand at the
# table: about the +2 it once added, discounted for the turn it may not come round in. The +4
# readers (the band since 2026-12-14) are worth twice it, in READER_WORTH below.
OPEN_WORTH = 1.5

# **Combos** (way-cards 1.6): a half that sets an OPENING, worth nothing by itself, and a Strike
# that reads one. Read from the careers export, so the cards are the authored ones: Strength's pair
# is *Shoulder Check* (Strike / Off-Balance on an adjacent foe) and *Hammerblow* (Strike, +4 against
# Off-Balance / Move 1; +2 until the ruling of 2026-12-14, which is what analysis-2026-12-14c
# measured). A setter step is ('open', key); a reader ('strikeob', key, bonus, adv).
OPENINGS = ('wet', 'offBalance', 'marked', 'judged')


def combo_step(step):
    if not step.get('verb') and step.get('condition') in OPENINGS:
        return ('open', step['condition'])
    when = step.get('when') or {}
    if step.get('verb') == 'strike' and when.get('needs') in OPENINGS:
        return ('strikeob', when['needs'], when.get('mod') or 0, bool(when.get('advantage')))
    return action_step(step)


with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'careers.json'),
          encoding='utf-8') as _fh:
    _CAREERS = json.load(_fh)
_AUTHORED = {c['name']: c for c in _CAREERS['cards']}
_AUTHORED.update({c['name']: c for c in cs.BASELINE['commonPool']})
for _name in ('Shoulder Check', 'Hammerblow', 'Follow the Verdict'):
    _c = _AUTHORED[_name]
    CARDS[_name] = ([combo_step(x) for x in _c['primary']], [combo_step(x) for x in _c['secondary']],
                    _c['reaction'], 0)
# The reader table's OTHER band: advantage against the opening instead of +2 (way-cards 1.6).
CARDS['Hammerblow (advantage)'] = ([('strikeob', 'offBalance', 0, True)], [('move', 1)], 'parry', 0)
# **Bigger payoffs**, the design question of 2026-12-14 (*combos should give a bonus and be
# rewarded*): the same two readers paying +4, or double damage ('x2'), against their opening.
# Ruled the band the same day (way-cards 1.6), so the authored *Hammerblow* is now its own (+4)
# variant and the K rows read the same as the KF rows; *Follow the Verdict* still reads advantage.
for _name, _key, _react in (('Hammerblow', 'offBalance', 'parry'),
                            ('Follow the Verdict', 'judged', 'bodyguard')):
    CARDS[f'{_name} (+4)'] = ([('strikeob', _key, 4, False)], [('move', 1)], _react, 0)
    CARDS[f'{_name} (double)'] = ([('strikeob', _key, 'x2', False)], [('move', 1)], _react, 0)
# Every reader, and the opening it reads.
READERS = {n: o[1] for n, c in CARDS.items() for o in c[0] if o[0] == 'strikeob'}
# What an opening laid down is worth to a setter, by the reader a friend holds for it: the +2 and
# advantage readers at OPEN_WORTH, the bigger payoffs at twice that.
READER_WORTH = {n: (2 * OPEN_WORTH if o[2] in (4, 'x2') else OPEN_WORTH)
                for n, c in CARDS.items() for o in c[0] if o[0] == 'strikeob'}
# **A spell setter**: Faith's *Name the Guilty*, Judged at range 6 with no save. Cast off a Cast
# half like any prepared spell (core-rules 4, ruled 2026-11-26), so it takes the turn's cast in place
# of the Wand's, and spent once a copy is cast (ruled 2026-11-24).
NAME_THE_GUILTY = next(sp for sp in _CAREERS['spells'] if sp['name'] == 'Name the Guilty')['effect']

# **The Wild Magic deck** (core-rules 6), as authored: content/cards.mjs, exported into the
# baseline. Every surge is played below BY NAME, so a surge added to the content and not taught
# here stops this file at import rather than being dealt as nothing.
WILD_DECK = tuple(w['name'] for w in cs.BASELINE['wildMagic'] for _ in range(w['copies']))
SURGES = {'Echo', 'Blink', 'Veil', 'Second Sight', 'Backlash', 'Misfire', 'Residue', 'Glare',
          'Open Door', 'The Long Step'}
if set(WILD_DECK) != SURGES:
    raise ValueError(f'party_sim does not know the surges {sorted(set(WILD_DECK) ^ SURGES)}')
# The three that change the action itself. They print *the Cast*, and **read as the action
# whenever it has a target** (ruled 2026-12-14): a Strike or a heal misfires, glares and echoes as
# a Cast does, and a draw with no target (initiative) leaves them nothing to change.
ACTION_SURGES = ('Misfire', 'Glare', 'Echo')


class PartyFate(cs.FateDeck):
    """The solo fate deck, and what a surge can do to it.

    *Second Sight* Blesses and *Residue* Curses, which shuffle a TEMPORARY Critical or Miss in,
    removed when drawn (core-rules 6) and so kept through any reshuffle until then. And `last` is
    every card the draw took, because a Wild among them surges even when the other card is the one
    kept. With nothing temporary in it, it draws exactly what the solo deck draws.
    """

    def __init__(self, rng, wilds=0):
        self.temp, self.last = [], []
        super().__init__(rng, wilds=wilds)

    def reshuffle(self):
        super().reshuffle()
        if self.temp:
            self.cards += self.temp
            self.rng.shuffle(self.cards)

    def add_temp(self, card):
        token = 'T' + card
        self.temp.append(token)
        self.cards.insert(self.rng.randrange(len(self.cards) + 1), token)

    def _one(self):
        card = super()._one()
        if isinstance(card, str) and card.startswith('T'):
            self.temp.remove(card)
            card = card[1:]
        return card

    def draw(self, mode=0):
        picks = [self._one()] if mode == 0 else [self._one(), self._one()]
        card = picks[0] if mode == 0 else (max(picks, key=cs.rank) if mode > 0
                                           else min(picks, key=cs.rank))
        if any(self.reshuffle_on_miss if p == 'MISS' else p in cs.FATE_RESHUFFLES for p in picks):
            self.reshuffle()
        self.last = picks
        return card


@dataclass
class PartyConfig:
    name: str = 'baseline'
    heroes: int = 3
    goblins: tuple = ('spear',) * 6
    # **Rage cards in the FIRST hero's deck** at the bell -- what a Goad leaves behind, one per hit
    # (core-rules 8). One hero carries it because that is how it arrives: an enemy deals it.
    rage: int = 0
    # The table plays around a known Rage: a hero will not END a move next to a friend who holds
    # one -- and the holder not next to a friend -- when another square still lets them fight.
    careful: bool = False
    # Out of reach, the swing goes nowhere. **True is the rule** (ruled 2026-12-13); False is the
    # engine as it was, which struck the nearest figure at any distance.
    rage_reach: bool = True
    # **What the swing is: the card's own Strike** (core-rules 8, ruled 2026-12-13), the rules
    # number `rageStrike` -- no weapon of the holder's and no feature. 4 is the starter warrior's
    # Longsword 3 and Strong, so the clean party's swing and the Rage's are the same number.
    rage_strike: int = DEFAULTS.get('rageStrike', 4)
    # **Casters in the party**: the LAST `casters` heroes carry the Caster deck and a Fire Wand
    # instead of the Warrior's kit (core-rules 11's question is what a Blast costs your friends).
    casters: int = 0
    # The Wand's area as Aimed -- *only your enemies* -- rather than the Blast it prints.
    aimed: bool = False
    # What a friend's Health is worth to the caster aiming, as a multiple of what their own is.
    # 1.0 is a player who minds hitting the party as much as hitting themselves; 0 is one who
    # never looks, which is the upper bound on what a Blast can cost a party.
    ally_blood: float = 1.0
    # The Wand's Cast value, which is 2 (gear.mjs). A dial so Aimed can be priced in the currency
    # an item tier already spends: is Aimed worth a point of power?
    wand_power: int = WAND['power']
    # And its area: 1 is the Wand's own. 2 is the size of the areas spells print (No Step Back,
    # Grave Chill), which is where *don't make Aimed common* is aimed.
    wand_area: int = WAND['area']
    # **A GM who goes for the caster**: every foe moves on, and strikes, a standing caster first,
    # and only the nearest hero when none is in reach of that. False is the nearest hero.
    focus_caster: bool = False
    # **What a card played costs a caster's planner**, in the score's own units. The solo planner
    # charges nothing for stamina, and a Warrior's fight is short enough not to mind; a caster's is
    # not, and a free card is a Move 1 secondary played every turn until the budget runs dry
    # (analysis-2026-12-14b.md, *Backlash*). With it, a caster may also play a primary and nothing
    # else. **0.5 is the planner** (2026-12-14): the sweep's best at every size, 73.5 / 74.1 / 71.6%
    # against 60.5 / 64.2 / 61.4% at 0, and above a caster Dazed all fight. 0 is the planner as first
    # measured, which never chose a single card (analysis-2026-12-14d.md).
    caster_card_price: float = 0.5
    # **Cards a character learnt**, added to the deck as a Way's card is: (hero index, name) pairs.
    # How a combo is priced: the pair against the same number of plain Strikes.
    adds: tuple = ()
    # How many of the SETTER's turns an opening outlasts: 1 is the cards as printed, *(1)*.
    open_duration: int = 1
    # Copies of *Name the Guilty* the caster has prepared, each cast once. And what the caster's
    # planner thinks a Judged is worth: the opening's worth as for any setter, or more, for a table
    # that has agreed to play the combo whenever a reader can use it.
    judges: int = 0
    # Heroes (by index) with Shade's **The Opening**: *advantage against anyone carrying an
    # opening, whoever set it* -- a reader on a feature, there on every Strike.
    opening_feature: tuple = ()
    judge_worth: float = 1.5
    # **Shadow Magic's price** (core-rules 6): Wild cards in ONE hero's fate deck, as if they had
    # cast that many Shadow formulas earlier today. Each Wild drawn plays at plain value and deals
    # a surge from the world's Wild Magic deck.
    wilds: int = 0
    # Who carries them: 'caster' is the last hero, the one with the Wand; 'first' a Warrior.
    wild_holder: str = 'caster'
    # The deck the surges come from: empty is the twelve as authored. Named surges make a deck of
    # nothing else, which is how one surge is priced; ('none',) is the solo model, a Wild at plain
    # value and no surge at all.
    surges: tuple = ()
    # *Echo: the action resolves a second time.* **False is the rule** (ruled 2026-12-14): it repeats
    # the result it had. True draws fate again for the repeat, which priced the same; that draw's
    # own Wilds play at plain value and surge nothing.
    echo_fresh: bool = False
    # **Who it may hit.** 'allies' is the rule (ruled 2026-12-13): the nearest standing ALLY, and
    # nothing with none. The rest are the readings it was chosen over (analysis-2026-12-13f.md):
    # 'written' is the card as it was, *the nearest creature, ally or enemy*; 'short' is that and no
    # replacement drawn, as a Taint does; 'tiring' is that and 1 stamina for the swing.
    rage_mode: str = 'allies'
    hp: int = DEFAULTS['startingHealth']
    armor: int = 1
    strike_base: int = 3          # Longsword
    strong: bool = True
    shield_def: int = 2
    potions: int = 1
    hand_size: int = DEFAULTS['handSize']
    stamina: int = DEFAULTS['stamina']
    cb_threshold: int = 3
    goblin_hp: int = 5
    goblin_dmg: int = 3
    pack_tactics: bool = True
    cowardly: bool = True
    max_rounds: int = 40


class Hero:
    REACTION_WORTH = {'block': 1.2, 'parry': 0.9, 'use': 0.5}

    def __init__(self, party, idx, pos, rage, caster=False, wilds=0):
        cfg, rng = party.cfg, party.rng
        self.party, self.cfg, self.rng = party, cfg, rng
        self.id = f'h{idx}' + ('c' if caster else '')
        self.caster = caster
        self.cards = CASTER_CARDS if caster else CARDS
        self.spent_rule = CASTER_SPENT if caster else SPENT
        self.shield_def = 0 if caster else cfg.shield_def
        self.pos, self.hp, self.block, self.potions = pos, cfg.hp, 0, cfg.potions
        self._cast_cache = {}
        deck = [n for n, c in self.cards.items() for _ in range(c[3])] + ['Rage'] * rage
        deck += [n for i, n in cfg.adds if i == idx - 1]
        rng.shuffle(deck)
        self.hand, self.draw, self.discard, self.spent = [], deck, [], []
        self.budget = cfg.stamina
        self.exhausted = self.acted = False
        self.conds = []           # dicts: key, by (a goblin id), rnd
        self.fate = PartyFate(rng, wilds=wilds)
        self.board = {}
        self.in_turn = False
        self.judges = cfg.judges if caster else 0
        self.feature_opening = (idx - 1) in cfg.opening_feature
        self.pending = []         # surges drawn on this turn's actions, landed when it is played

    # ---------------------------------------------------------------- state
    @property
    def up(self):
        return self.hp > 0

    def holds_rage(self):
        return 'Rage' in self.draw or 'Rage' in self.discard

    def cond(self, key):
        return any(c['key'] == key for c in self.conds)

    def out_of_stamina(self):
        return self.budget <= 0

    def spend(self, n=1):
        self.budget -= n
        self.party.s['cards_played'] += n
        if self.budget <= 0 and self.draw:
            self.discard.extend(self.draw)
            self.draw.clear()

    def refill(self):
        lost = 0      # slots a Rage took with it, under 'short'
        while len(self.hand) + lost < self.cfg.hand_size and self.up:
            if not self.draw and self.discard and self.budget > 0:
                self.rng.shuffle(self.discard)
                self.draw.extend(self.discard)
                self.discard.clear()
            if not self.draw:
                break
            card = self.draw.pop()
            if card == 'Rage':
                # *When drawn: Strike 4 the nearest ally within reach. If none is, the fury
                # passes. Then discard.* A replacement is drawn, so the hand is not short.
                self.party.rage_strike(self)
                self.discard.append('Rage')
                if self.cfg.rage_mode == 'short':
                    lost += 1
                continue
            self.hand.append(card)
        out = self.budget <= 0 or not self.draw
        self.exhausted = len([c for c in self.hand if c not in DEAD]) < 2 and out

    # ---------------------------------------------------------------- valuing cards
    def make_board(self):
        alive = self.party.foes()
        if not alive:
            return dict(adj=0, gap=0, ranged=0, hurt=False)
        return dict(adj=sum(1 for g in alive if cheb(self.pos, g['pos']) == 1),
                    gap=min(cheb(self.pos, g['pos']) for g in alive),
                    ranged=sum(1 for g in alive if foe(g['weapon'])['ranged']),
                    hurt=self.hp <= self.cfg.hp / 2)

    def op_value(self, op, b):
        cfg, kind = self.cfg, op[0]
        if kind in ('strike', 'strikeob'):
            dmg = cfg.strike_base + (op[1] if kind == 'strike' else 0) + (1 if cfg.strong else 0)
            return dmg if b['adj'] else dmg * 0.25
        if kind == 'open':
            return 0.5 if b['adj'] else 0.1
        if kind == 'move':
            squares = op[1]
            closes = min(squares, max(0, b['gap'] - 1))
            return 1.2 * closes + (0.8 * squares if b['ranged'] else 0)
        if kind == 'defend':
            return 0.8 * self.shield_def * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'cast':
            return (cfg.wand_power + op[1]) * (1.5 if b['gap'] <= WAND['rng'] else 0.4)
        if kind == 'blockn':
            return 0.8 * op[1] * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'heal':
            return (2.0 if b['hurt'] else 0.3) * op[1]
        if kind == 'use':
            return 3.0 if (b['hurt'] and self.potions) else 0.4
        return 0.2

    def keep(self, name):
        primary, secondary, reaction, _ = self.cards[name]
        b = self.board
        v = max(sum(self.op_value(o, b) for o in primary) if primary else 0,
                sum(self.op_value(o, b) for o in secondary) if secondary else 0)
        if reaction == 'parry':
            v += 0.9 if b['adj'] else 0.2
        elif reaction == 'use':
            v += 0.5 if self.potions else 0.1
        else:
            v += self.REACTION_WORTH.get(reaction, 0.15)
        return v

    # ---------------------------------------------------------------- moving
    def hazard(self, q):
        """Squares the careful table will not end a move on: next to a friend's Rage."""
        if not self.cfg.careful:
            return 0
        mine = self.holds_rage()
        return sum(1 for h in self.party.heroes
                   if h is not self and h.up and cheb(q, h.pos) == 1 and (mine or h.holds_rage()))

    def adjacent_foes(self, q):
        return sum(1 for g in self.party.foes() if cheb(q, g['pos']) == 1)

    def destination(self, start, steps, target, through=False):
        """Where `steps` squares of Move end, toward `target`.

        A breadth-first search rather than the solo file's greedy step, because the careful table
        has to see the squares beside the straight line. Allies can be walked through and not
        ended on; enemies stop you (core-rules 11). The key is the order of a player's priorities:
        get into reach first, then stay off a raging friend, then walk as little as possible.
        """
        foes = {g['pos'] for g in self.party.foes()}
        friends = {h.pos for h in self.party.heroes if h is not self and h.up}
        seen, frontier = {start: 0}, [start]
        for d in range(1, steps + 1):
            nxt = []
            for p in frontier:
                for q in neighbours(p):
                    if q in seen or (q in foes and not through):
                        continue
                    seen[q] = d
                    nxt.append(q)
            frontier = nxt
        ends = [q for q in seen if q not in friends and q not in foes]
        if self.caster:
            # In wand range, out of arm's reach: a caster with a foe at its elbow casts at
            # disadvantage (core-rules 11) and has no Parry to meet the blow with.
            return min(ends, key=lambda q: (max(0, cheb(q, target) - WAND['rng']),
                                            self.adjacent_foes(q), self.hazard(q), seen[q],
                                            -cheb(q, target)))
        return min(ends, key=lambda q: (max(0, cheb(q, target) - 1), self.hazard(q), seen[q],
                                        math.dist(q, target)))

    # ---------------------------------------------------------------- planning
    def blood(self, hp):
        return BLOOD_HURT if hp <= self.cfg.hp / 2 else BLOOD_WHOLE

    def cast_plan(self, pos, power, foes):
        """The best centre for one Wand cast from `pos`: (worth, centre, foes caught, allies caught,
        whether it catches the caster), or None.

        Any square in range may be the centre (core-rules 11, built 2026-12-12: *aiming at an empty
        square*), but only squares that catch a foe are worth looking at. Worth is what the solo
        file prices -- expected Health off them and 4 a likely kill -- against the caster's own
        blood and, here, the party's: each friend caught at their armour, weighted `ally_blood`.
        """
        cfg, area, rng = self.cfg, self.cfg.wand_area, WAND['rng']
        live = [f for f in foes if f[1] > 0]
        if not live:
            return None
        key = (pos, power, tuple((f[0], round(f[1], 2)) for f in live))
        if key in self._cast_cache:
            return self._cast_cache[key]
        friends = [h for h in self.party.heroes if h is not self and h.up]
        blast = not cfg.aimed
        centres = {(f[0][0] + dx, f[0][1] + dy) for f in live
                   for dx in range(-area, area + 1) for dy in range(-area, area + 1)}
        best = None
        for c in centres:
            if not (0 <= c[0] < GRID_W and 0 <= c[1] < GRID_H) or cheb(pos, c) > rng:
                continue
            caught = [f for f in live if cheb(c, f[0]) <= area]
            them = 0.0
            for f in caught:
                soak = foe_armour(f[2])
                for card, p in FATE_EVEN:
                    d = max(0, fate_apply(power, card) - soak)
                    them += p * (min(d, f[1]) + 4 * (d >= f[1]))
            mates, me = [], False
            cost = 0.0
            if blast:
                mates = [h for h in friends if cheb(c, h.pos) <= area]
                me = cheb(c, pos) <= area
                for h in mates:
                    armour = max(0, cfg.armor)
                    cost += cfg.ally_blood * self.blood(h.hp) * sum(
                        p * max(0, fate_apply(power, card) - armour) for card, p in FATE_EVEN)
                if me:
                    cost += self.blood(self.hp) * sum(
                        p * max(0, fate_apply(power, card)) for card, p in FATE_EVEN)
            worth = them - cost
            if best is None or worth > best[0]:
                best = (worth, c, caught, mates, me)
        self._cast_cache[key] = best
        return best

    def options(self):
        live = [i for i, c in enumerate(self.hand) if c not in DEAD]
        single = self.cond('dazed') or len(live) < 2 or self.budget <= 1
        opts = []
        if single:
            for i in live:
                opts.append(([(i, 'P')], self.cards[self.hand[i]][0]))
        else:
            if self.caster and self.cfg.caster_card_price > 0:
                # A primary and nothing else is a legal turn, and the one a caster short of
                # stamina wants; the price is what makes it ever win.
                for i in live:
                    opts.append(([(i, 'P')], self.cards[self.hand[i]][0]))
            for i in live:
                for j in live:
                    if i != j:
                        pa, sb = self.cards[self.hand[i]][0], self.cards[self.hand[j]][1]
                        opts.append(([(i, 'P'), (j, 'S')], pa + sb))
                        opts.append(([(i, 'P'), (j, 'S')], sb + pa))
        if self.judges:
            # The same turn with *Name the Guilty* cast off its Cast half instead of the Wand.
            for played, ops in list(opts):
                k = next((n for n, o in enumerate(ops) if o[0] == 'cast'), None)
                if k is not None:
                    opts.append((played, ops[:k] + [('judge',)] + ops[k + 1:]))
        return opts

    def play(self, ops, real):
        """Play a pair's ops forward. Expected values when `real` is False, the dice when True."""
        cfg, party = self.cfg, self.party
        pos, block, potions, healed, dmg, killp = self.pos, 0, self.potions, 0, 0.0, 0.0
        hp = self.hp
        foes = [[g['pos'], g['hp'], g] for g in party.foes()]
        live = lambda: [f for f in foes if f[1] > 0]
        prone, stood, later = self.cond('prone'), False, []
        opened, opened_n = set(), 0     # (goblin id, opening) laid down in this play

        def is_open(f, key):
            return (f[2]['id'], key) in opened or any(c['key'] == key for c in f[2]['conds'])

        def any_open(f):
            return any(is_open(f, k) for k in OPENINGS)

        # A surge that changes the action reaches past this play's copies, to the board itself:
        # friends, foes and the caster's own Health. So the copies go out before and come back.
        def out():
            self.pos, self.hp = pos, hp
            for f in foes:
                f[2]['hp'] = max(0, f[1])

        def back():
            nonlocal hp
            hp = self.hp
            for f in foes:
                f[1] = f[2]['hp']
        for op in ops:
            kind = op[0]
            if kind == 'move':
                alive = live()
                if not alive:
                    continue
                engaged = any(cheb(pos, f[0]) == 1 for f in alive)
                if engaged and not self.hazard(pos) and not self.caster:
                    continue
                target = min(alive, key=lambda f: (cheb(pos, f[0]), f[1]))
                steps = op[1]
                if prone:
                    # Standing up costs Move 1 (core-rules 7).
                    steps, prone, stood = steps - 1, False, True
                pos = self.destination(pos, steps, target[0])
            elif kind == 'open':
                # A setter half: the opening on an adjacent foe, the one most friends can reach.
                near = [f for f in live() if cheb(pos, f[0]) <= 1]
                if not near:
                    continue
                key = op[1]
                fresh = [f for f in near if not is_open(f, key)] or near
                target = max(fresh, key=lambda f: (
                    sum(1 for h in party.heroes if h.up and h is not self and cheb(h.pos, f[0]) <= 1),
                    f[1]))
                opened.add((target[2]['id'], key))
                opened_n += 1
                if real:
                    target[2]['conds'].append(dict(key=key, by=self.id, rnd=party.round))
                    party.s['openings_set'] += 1
            elif kind == 'judge':
                near = [f for f in live() if cheb(pos, f[0]) <= NAME_THE_GUILTY['range']]
                if not near:
                    continue
                key = NAME_THE_GUILTY['condition']

                def readers_at(f):
                    return sum(1 for h in party.heroes if h.up and h is not self
                               and cheb(h.pos, f[0]) <= 1
                               and (h.feature_opening or any(READERS.get(c) == key for c in h.hand)))
                fresh = [f for f in near if not is_open(f, key)] or near
                target = max(fresh, key=lambda f: (readers_at(f), sum(
                    1 for h in party.heroes if h.up and h is not self and cheb(h.pos, f[0]) <= 1),
                    f[1]))
                opened.add((target[2]['id'], key))
                opened_n += 1
                if real:
                    self.judges -= 1
                    target[2]['conds'].append(dict(key=key, by=self.id, rnd=party.round))
                    party.s['openings_set'] += 1
                    party.s['judges_cast'] += 1
            elif kind in ('strike', 'strikeob'):
                reach = [f for f in live() if cheb(pos, f[0]) <= 1]
                if not reach:
                    continue
                if kind == 'strikeob':
                    _, needs, bonus, adv = op
                    base, ignores = cfg.strike_base + (1 if cfg.strong else 0), 0
                else:
                    needs, bonus, adv = None, 0, False
                    base = cfg.strike_base + op[1] + (1 if cfg.strong else 0)
                    ignores = op[2] if len(op) > 2 else 0
                soak = lambda f: max(0, foe_armour(f[2]) - ignores)
                reads = lambda f: bool(needs) and is_open(f, needs)
                worth = lambda f: (base * 2 if bonus == 'x2' else base + bonus) if reads(f) else base
                feat = lambda f: self.feature_opening and any_open(f)
                mode = lambda f: 1 if ((adv and reads(f)) or feat(f)) else 0

                def est(f):
                    e = pk = 0.0
                    for c, p in FATE_DIST[mode(f)].items():
                        d = max(0, fate_apply(worth(f), c) - soak(f))
                        e += p * min(d, f[1])
                        pk += p * (d >= f[1])
                    return e, pk
                target = max(reach, key=lambda f: (est(f)[1], -f[1]))
                value = worth(target)
                if real:
                    if needs:
                        party.s['reader_plays'] += 1
                    party.s['openings_read'] += bool(reads(target) or feat(target))
                    card = self.fate.draw(mode(target))
                    names = self.surges()
                    later += names
                    self.unveil()
                    if any(n in ACTION_SURGES for n in names):
                        out()
                        d = self.surged(names, fate_apply(value, card), target[0], 0, True, True,
                                        card == 'CRIT', ignores,
                                        lambda: fate_apply(value, self.fate.draw(0)))
                        back()
                    else:
                        d = max(0, fate_apply(value, card) - soak(target))
                        target[1] -= d
                    dmg += d
                    party.log(f"  {self.id} strikes goblin {target[2]['id']} (fate {card}) -> {d}"
                              + (f" SURGE {names}" if names else ''))
                else:
                    e, pk = est(target)
                    dmg += e
                    killp += pk
                    target[1] = 0 if pk >= .5 else target[1] - e
            elif kind == 'cast':
                power = cfg.wand_power + op[1]
                plan = self.cast_plan(pos, power, foes)
                if plan is None or plan[0] <= 0:
                    continue
                worth, centre, _, mates, me = plan
                # Who is caught is read off THIS play's board: the plan is cached across the
                # lookahead's copies, and a list from one of those is not the board being hit.
                caught = [f for f in foes if f[1] > 0 and cheb(centre, f[0]) <= cfg.wand_area]
                if real:
                    pen = any(cheb(pos, f[0]) == 1 for f in foes if f[1] > 0)
                    card = self.fate.draw(-1 if pen else 0)
                    landed = fate_apply(power, card)
                    names = self.surges()
                    later += names
                    self.unveil()
                    if any(n in ACTION_SURGES for n in names):
                        party.s['casts'] += 1
                        party.s['cast_foes'] += len(caught)
                        out()
                        dmg += self.surged(names, landed, centre, cfg.wand_area, not cfg.aimed,
                                           False, card == 'CRIT', 0,
                                           lambda: fate_apply(power, self.fate.draw(0)))
                        back()
                        party.log(f"  {self.id} casts at {centre} (fate {card}) SURGE {names}")
                        continue
                    for f in caught:
                        d = max(0, landed - foe_armour(f[2]))
                        f[1] -= d
                        dmg += d
                    party.s['casts'] += 1
                    party.s['cast_foes'] += len(caught)
                    for h in mates:
                        # An ally keeps their armour and may answer it as any other hit.
                        d = h.take_hit(landed, melee=False, crit=(card == 'CRIT'))
                        party.s['blast_ally'] += 1
                        party.s['blast_ally_dmg'] += d
                        if not h.up:
                            party.s['blast_ally_drop'] += 1
                    if me:
                        # Your own Blast ignores your armour, and Block does not come off it.
                        hp = max(0, hp - landed)
                        party.s['blast_self_dmg'] += landed
                    party.log(f"  {self.id} casts at {centre} (fate {card}) for {landed}: "
                              f"{len(caught)} foes, {len(mates)} friends, self {me}")
                else:
                    # `worth` is already net: Health off them, 4 a likely kill, less the blood it
                    # costs the caster and the friends it catches.
                    dmg += worth
                    for f in caught:
                        soak = foe_armour(f[2])
                        f[1] -= sum(p * max(0, fate_apply(power, c) - soak) for c, p in FATE_EVEN)
            elif kind == 'defend':
                block = self.shield_def
            elif kind == 'blockn':
                block += op[1]
            elif kind in ('heal', 'use'):
                if kind == 'use':
                    if potions <= 0:
                        continue
                    potions -= 1
                    amount = 4
                else:
                    amount = op[1]
                if real:
                    base = amount
                    amount = fate_apply(amount, self.fate.draw(0))
                    names = self.surges()
                    later += names
                    if any(n in ACTION_SURGES for n in names):
                        out()
                        self.surged(names, amount, pos, 0, True, False, False, 0,
                                    lambda: fate_apply(base, self.fate.draw(0)), heal=True)
                        back()
                        continue
                gain = min(amount, cfg.hp - hp)
                hp += gain
                healed += gain
        if real:
            self.pos, self.block, self.potions, self.hp = pos, block, potions, hp
            for f in foes:
                f[2]['hp'] = max(0, f[1])
            if stood:
                self.conds = [c for c in self.conds if c['key'] != 'prone']
            self.pending = later
        return dict(pos=pos, block=block, potions=potions, healed=healed, dmg=dmg, killp=killp,
                    foes=foes, opened=opened_n)

    def score(self, r, played_idx):
        cfg = self.cfg
        hurt = self.hp <= cfg.hp / 2
        val = r['dmg'] + 4 * r['killp'] + r['healed'] * (1.2 if hurt else 0.3)
        val -= 2.5 * (self.potions - r['potions'])
        if r['opened']:
            # Worth the reader somebody holds: a friend's in hand, or one of your own kept back.
            key = 'judged' if self.caster else 'offBalance'
            cards = [c for h in self.party.heroes if h is not self and h.up
                     for c in h.hand if READERS.get(c) == key]
            cards += [c for i, c in enumerate(self.hand)
                      if READERS.get(c) == key and i not in played_idx]
            held = len(cards) + sum(1 for h in self.party.heroes
                                    if h is not self and h.up and h.feature_opening)
            worth = max([cfg.judge_worth if self.caster else OPEN_WORTH]
                        + [READER_WORTH[c] for c in cards])
            val += r['opened'] * (worth if held else 0.2)
        alive = [f for f in r['foes'] if f[1] > 0]
        if self.caster:
            val -= cfg.caster_card_price * len(played_idx)
        if alive and self.caster:
            # A caster wants to be in wand range and nobody's elbow, not in the press.
            near = min(cheb(r['pos'], f[0]) for f in alive)
            val -= 0.7 * max(0, near - WAND['rng'])
            val -= 1.0 * sum(1 for f in alive if cheb(r['pos'], f[0]) == 1)
            if near <= 4:
                val += 0.5 * r['block'] * max(1, min(len(alive), 3))
        elif alive:
            near = min(cheb(r['pos'], f[0]) for f in alive)
            val -= 0.7 * near
            if near <= 4:
                reach = sum(1 for f in alive
                            if cheb(r['pos'], f[0]) <= 3 or foe(f[2]['weapon'])['ranged'])
                val += 0.5 * r['block'] * max(1, min(reach, 3))
        melee_foes = any(not foe(g['weapon'])['ranged'] for g in self.party.foes())
        for i, c in enumerate(self.hand):
            if i in played_idx:
                continue
            react = {'block': 1.0, 'parry': 0.8 if melee_foes else 0.2,
                     'use': 0.4 if self.potions else 0.2}.get(self.cards[c][2], 0.2)
            val += react
            val += 0.15 * self.keep(c)
        return val

    # ---------------------------------------------------------------- the turn
    def catch_breath(self):
        if self.budget >= self.cfg.stamina:
            return False
        self.budget = min(self.cfg.stamina, self.budget + BREATH)
        self.party.s['catch_breath'] += 1
        return True

    def turn(self):
        cfg = self.cfg
        self._cast_cache = {}         # friends have moved since it was filled
        self.refill()
        if not self.up or not self.party.foes():
            return
        self.board = self.make_board()
        self.block = 0
        self.acted = True
        self.in_turn = True
        stalled = self.out_of_stamina()
        if ((not self.draw or stalled)
                and (self.exhausted or stalled or len(self.hand) <= cfg.cb_threshold)):
            if self.catch_breath():
                return self.end_turn()
        if stalled or not any(c not in DEAD for c in self.hand):
            return self.end_turn()
        best, best_val = None, -1e9
        for played, ops in self.options():
            v = self.score(self.play(ops, real=False), {i for i, _ in played})
            if v > best_val:
                best, best_val = (played, ops), v
        if best is None:
            return self.end_turn()
        played, ops = best
        self.party.log(f"  {self.id} plays " + ', '.join(f"{self.hand[i]} {h}" for i, h in played))
        self.play(ops, real=True)
        for i, h in sorted(played, key=lambda t: -t[0]):
            name = self.hand.pop(i)
            (self.spent if h in self.spent_rule.get(name, '') else self.discard).append(name)
        self.spend(len(played))
        # *The action resolves, and then the table draws Wild Magic*: what the surges do to the
        # caster lands once the turn's cards are down, rather than between its two halves.
        self.befall(self.pending)
        self.pending = []
        self.end_turn()

    def end_turn(self):
        for _ in range(self.hand.count('Wound')):
            self.hand.remove('Wound')
            self.discard.append('Wound')
        # A condition whose creator has left the fight ticks on the victim's turn (core-rules 7).
        # One a surge put on you is your own, and lasts to the end of your next turn.
        kept = []
        for c in self.conds:
            if c['by'] is None:
                if c['left'] > 0:
                    c['left'] -= 1
                    kept.append(c)
            elif self.party.gob(c['by'])['hp'] > 0:
                kept.append(c)
        self.conds = kept
        self.in_turn = False
        # An opening ticks on its CREATOR's turn (core-rules 7): laid down this round, it lasts
        # through everyone else's turn and to the end of the setter's next.
        for g in self.party.gobs:
            g['conds'] = [c for c in g['conds']
                          if not (c['by'] == self.id
                                  and c['rnd'] <= self.party.round - self.cfg.open_duration)]

    # ---------------------------------------------------------------- being hit
    def can_react(self):
        return (not self.exhausted and not self.out_of_stamina()
                and any(c not in DEAD for c in self.hand))

    def take_hit(self, raw, melee, crit=False, pierce=0):
        """The solo file's `take_hit`, less wards, horses and the critical deck's riders."""
        party = self.party
        self.board = self.make_board()
        armor = 0 if self.cond('exposed') else max(0, self.cfg.armor - pierce)
        d = max(0, raw - armor)
        d -= min(max(0, self.block), d)
        if crit:
            d = max(1, d)
        reserve = 0 if self.acted else 2
        if self.can_react() and self.hp - d <= 2 and self.potions and 'Quick Hands' in self.hand:
            self.hand.remove('Quick Hands')
            self.discard.append('Quick Hands')
            self.spend()
            self.potions -= 1
            amount = fate_apply(4, self.fate.draw(0))
            names = self.surges()
            if any(n in ACTION_SURGES for n in names):
                self.surged(names, amount, self.pos, 0, True, False, False, 0,
                            lambda: fate_apply(4, self.fate.draw(0)), heal=True)
            else:
                self.hp += min(amount, self.cfg.hp - self.hp)
            self.befall(names)
            party.s['react_use'] += 1
        if d > 0 and self.can_react():
            lethal = self.hp - d <= 0
            if lethal or d >= WOUND_AT:
                def reduction(c):
                    r = self.cards[c][2]
                    return 2 if r == 'block' else 1 if (r == 'parry' and melee) else 0
                answering = [c for c in self.hand if c not in DEAD and reduction(c) > 0]
                answering.sort(key=lambda c: (-reduction(c), -self.keep(c)))
                spare = len(self.hand) - (0 if lethal else reserve)
                for card in answering[:max(0, spare)]:
                    if d <= 0 or self.out_of_stamina():
                        break
                    cut = min(reduction(card), d)
                    self.hand.remove(card)
                    self.discard.append(card)
                    self.spend()
                    d -= cut
                    party.s['react_brace'] += 1
        self.hp -= d
        if d >= WOUND_AT:
            self.discard.append('Wound')
            party.s['wounds_taken'] += 1
        return d

    # ---------------------------------------------------------------- Wild Magic
    def surges(self):
        """One surge from the world's deck for every Wild the last draw took (core-rules 6)."""
        names = [self.party.draw_surge() for c in self.fate.last if c == 'WILD']
        self.fate.last = []
        for n in names:
            self.party.s['wild_drawn'] += 1
        return [n for n in names if n != 'none']

    def unveil(self):
        """Invisible ends early if you Strike or Cast at an enemy (core-rules 7)."""
        self.conds = [c for c in self.conds if c['key'] != 'invisible']

    def own_cond(self, key):
        """A condition a surge puts on you, for one round: to the end of your NEXT turn."""
        self.conds = [c for c in self.conds if not (c['key'] == key and c['by'] is None)]
        self.conds.append(dict(key=key, by=None, rnd=self.party.round,
                               left=1 if self.in_turn else 0))

    def leap(self, steps):
        """*Move 3, ignoring figures and difficult ground*: to the square this hero's own
        planner would walk to, through anyone in the way. Staying put is allowed."""
        alive = self.party.foes()
        if not alive:
            return
        target = min(alive, key=lambda g: (cheb(self.pos, g['pos']), g['hp']))
        self.pos = self.destination(self.pos, steps, target['pos'], through=True)

    def befall(self, names):
        """The surges that happen to the caster rather than to the action."""
        for n in names:
            self.party.s['surge_' + n] += 1
            if n in ('Blink', 'The Long Step'):
                self.leap(3)
            if n in ('Veil', 'Open Door'):
                self.own_cond('invisible')       # Open Door's Marked 2 does nothing by itself
            if n == 'The Long Step':
                self.own_cond('prone')
            if n == 'Backlash':
                self.own_cond('dazed')
            if n == 'Second Sight':
                self.fate.add_temp('CRIT')
            if n == 'Residue':
                self.fate.add_temp('MISS')

    def surged(self, names, landed, centre, area, blast, melee, crit, ignores, redraw, heal=False):
        """The action again, as the surges have changed it, against the board itself.

        *Misfire*: it resolves against the nearest creature but you instead, ally or not, a tie
        broken at random. *Glare*: a Blast 2 around its target, whoever is standing in it, you
        included. *Echo*: it resolves a second time against the same target. A heal is an action
        with a target too (ruled 2026-12-14), so a misfired potion can close a foe's wound.
        """
        party = self.party
        party.s['surge_acted'] += 1
        if 'Misfire' in names:
            others = ([g['pos'] for g in party.foes()]
                      + [h.pos for h in party.up() if h is not self])
            if others:
                near = min(cheb(self.pos, p) for p in others)
                centre = self.rng.choice([p for p in others if cheb(self.pos, p) == near])
        if 'Glare' in names:
            area, blast = 2, True
        total = 0
        for i in range(1 + names.count('Echo')):
            if i and self.cfg.echo_fresh:
                landed, crit = redraw(), False
            if heal:
                party.area_heal(self, landed, centre, area)
            else:
                total += party.area_hit(self, landed, centre, area, blast, melee, crit, ignores)
        return total

    def sidestep(self, g):
        """An enemy that ENDS its movement next to you hands you a Sidestep (core-rules 11)."""
        if not self.can_react() or foe(g['weapon'])['ranged']:
            return False
        if not self.board:
            # Reachable before your first turn only by a surge's leap at initiative.
            self.board = self.make_board()
        cards = [c for c in self.hand if c not in DEAD and self.cards[c][2] == 'sidestep']
        if not cards:
            return False
        taken = {o['pos'] for o in self.party.foes()} | {
            h.pos for h in self.party.heroes if h is not self and h.up}
        best = None
        for p in neighbours(self.pos):
            if p in taken or cheb(p, g['pos']) <= 1:
                continue
            key = (sum(1 for o in self.party.foes() if cheb(p, o['pos']) <= 1), self.hazard(p))
            if best is None or key < best[0]:
                best = (key, p)
        if best is None:
            return False
        card = min(cards, key=self.keep)
        self.hand.remove(card)
        self.discard.append(card)
        self.spend()
        self.pos = best[1]
        self.party.s['react_sidestep'] += 1
        return True


class Party:
    def __init__(self, cfg, rng, verbose=False):
        self.cfg, self.rng, self.verbose = cfg, rng, verbose
        n = cfg.heroes
        mid = GRID_H // 2
        ys = [mid - (n - 1) + 2 * i for i in range(n)]
        holder = n - 1 if cfg.wild_holder == 'caster' else 0
        self.heroes = [Hero(self, i + 1, (HERO_X, y), cfg.rage if i == 0 else 0,
                            caster=i >= n - cfg.casters, wilds=cfg.wilds if i == holder else 0)
                       for i, y in enumerate(ys)]
        m = len(cfg.goblins)
        columns = -(-m // PER_COLUMN)
        sizes = [m // columns + (1 if j < m % columns else 0) for j in range(columns)]
        placed = []
        for j, size in enumerate(sizes):
            x = FOE_X + 2 * j
            # The solo file's own spread (`Game.__init__`): rows 1 to H-2, evenly.
            ys = ([GRID_H // 2] if size == 1 else
                  [round(1 + i * (GRID_H - 3) / (size - 1)) for i in range(size)])
            placed += [(x, y) for y in ys]
        self.gobs = [dict(id=i + 1, pos=placed[i], hp=foe(w).get('hp') or cfg.goblin_hp,
                          weapon=w, conds=[]) for i, w in enumerate(cfg.goblins)]
        self.fate_g = cs.FateDeck(rng)
        self.gdeck = []
        self.s = collections.Counter()
        self.round = 0
        self.wdeck = []

    def draw_surge(self):
        """The world's Wild Magic deck: it cycles, so a surge seen is out of it for a while."""
        if not self.wdeck:
            self.wdeck = list(self.cfg.surges) * 12 if self.cfg.surges else list(WILD_DECK)
            self.rng.shuffle(self.wdeck)
        return self.wdeck.pop()

    def area_hit(self, src, landed, centre, area, blast, melee, crit, ignores=0):
        """`landed` on everything in `area` of `centre`: foes at their armour, friends at theirs
        (and they may answer it), and `src` itself at none, as its own Blast. A Strike is area 0.
        Returns the Health taken off foes."""
        total = 0
        for g in self.foes():
            if cheb(centre, g['pos']) <= area:
                d = max(0, landed - max(0, foe_armour(g) - ignores))
                g['hp'] = max(0, g['hp'] - d)
                total += d
        if blast:
            for h in self.up():
                if cheb(centre, h.pos) > area:
                    continue
                if h is src:
                    h.hp = max(0, h.hp - landed)
                    self.s['blast_self_dmg'] += landed
                    continue
                d = h.take_hit(landed, melee=melee and area == 0, crit=crit)
                self.s['blast_ally'] += 1
                self.s['blast_ally_dmg'] += d
                if not h.up:
                    self.s['blast_ally_drop'] += 1
        return total

    def area_heal(self, src, amount, centre, area):
        """A heal on everyone in `area` of `centre`, foes as much as friends."""
        for g in self.foes():
            if cheb(centre, g['pos']) <= area:
                top = foe(g['weapon']).get('hp') or self.cfg.goblin_hp
                gain = max(0, min(amount, top - g['hp']))
                g['hp'] += gain
                self.s['foe_healed'] += gain
        for h in self.up():
            if cheb(centre, h.pos) <= area:
                h.hp += max(0, min(amount, self.cfg.hp - h.hp))

    def log(self, msg):
        if self.verbose:
            print(msg)

    def foes(self):
        return [g for g in self.gobs if g['hp'] > 0]

    def up(self):
        return [h for h in self.heroes if h.up]

    def gob(self, gid):
        return next(g for g in self.gobs if g['id'] == gid)

    # ---------------------------------------------------------------- Rage
    def rage_strike(self, holder):
        """*Strike the nearest ally within reach*, lowest Health breaking a tie (core-rules 8).

        The engine's `applyRage`, square for square: Chebyshev from the holder, every figure on the
        board but the holder, and a real Strike for the card's own number -- fate drawn, armour
        applied, and a friend may react to it as to any other hit.
        """
        cfg, s = self.cfg, self.s
        s['rage_drawn'] += 1
        figures = ([] if cfg.rage_mode == 'allies'
                   else [('foe', g, g['pos'], g['hp']) for g in self.foes()])
        figures += [('ally', h, h.pos, h.hp) for h in self.up() if h is not holder]
        if not figures or not self.foes():
            s['rage_nothing'] += 1
            return
        kind, victim, pos, _ = min(figures, key=lambda f: (cheb(holder.pos, f[2]), f[3]))
        if cfg.rage_reach and cheb(holder.pos, pos) > 1:
            s['rage_out_of_reach'] += 1
            return
        if cfg.rage_mode == 'tiring':
            holder.spend()
        value = cfg.rage_strike
        card = holder.fate.draw(0)
        # Its Wilds surge, and only what they do to the holder: no scenario carries both.
        holder.befall(holder.surges())
        raw = fate_apply(value, card)
        if kind == 'foe':
            d = max(0, raw - foe_armour(victim))
            victim['hp'] = max(0, victim['hp'] - d)
            s['rage_foe'] += 1
            s['rage_foe_dmg'] += d
            self.log(f"  RAGE {holder.id} hits goblin {victim['id']} for {d}")
        else:
            d = victim.take_hit(raw, melee=True, crit=(card == 'CRIT'))
            s['rage_ally'] += 1
            s['rage_ally_dmg'] += d
            if not victim.up:
                s['rage_ally_drop'] += 1
            self.log(f"  RAGE {holder.id} hits {victim.id} for {d} -> {victim.hp}")

    # ---------------------------------------------------------------- the goblins
    def draw_intent(self):
        if not self.gdeck:
            self.gdeck = list(GOBLIN_CARDS)
            self.rng.shuffle(self.gdeck)
        return self.gdeck.pop()

    def target_of(self, g):
        """The nearest hero, the most hurt of any tied: the same rule Rage uses, from this side.
        An Invisible hero cannot be targeted, and with every hero so, there is nobody to go for."""
        up = [h for h in self.up() if not h.cond('invisible')]
        if not up:
            return None
        if self.cfg.focus_caster and any(h.caster for h in up):
            return min(up, key=lambda h: (not h.caster, cheb(g['pos'], h.pos), h.hp))
        return min(up, key=lambda h: (cheb(g['pos'], h.pos), h.hp))

    def goblin_act(self, g, card):
        cfg = self.cfg
        routing = cfg.cowardly and g['hp'] < cfg.goblin_hp / 2
        ops = [('away', 3)] if routing else GOBLIN_CARDS[card]
        for op in ops:
            if not self.up():
                return
            target = self.target_of(g)
            if target is None:
                break               # and the clock below still runs
            wp = target.pos
            blocked = {o['pos'] for o in self.foes() if o is not g} | {h.pos for h in self.up()}
            kind = op[0]
            if kind in ('move', 'away'):
                prof = foe(g['weapon'])
                dist = cheb(g['pos'], wp)
                flee = kind == 'away' or (prof['ranged'] and dist == 1)
                if prof['ranged'] and not flee and dist <= prof['rng']:
                    continue
                before = {h.id for h in self.up() if cheb(g['pos'], h.pos) <= 1}
                moved = False
                for _ in range(op[1]):
                    if not flee and cheb(g['pos'], wp) <= 1:
                        break
                    nxt = (step_away(g['pos'], wp, blocked) if flee
                           else step_toward(g['pos'], wp, blocked))
                    if nxt is None:
                        break
                    g['pos'], moved = nxt, True
                if not routing and moved:
                    for h in self.up():
                        if h.id not in before and cheb(g['pos'], h.pos) <= 1:
                            h.sidestep(g)
                if routing:
                    x, y = g['pos']
                    edge = x in (0, GRID_W - 1) or y in (0, GRID_H - 1)
                    if edge and min(cheb(g['pos'], h.pos) for h in self.up()) >= ESCAPE_DIST:
                        g['hp'] = 0
                        self.s['goblins_fled'] += 1
            elif kind in ('strike', 'rock'):
                if kind == 'rock':
                    rng_, value, ranged = 4, 1, True
                else:
                    prof = foe(g['weapon'])
                    rng_, value, ranged = prof['rng'], foe_damage(g, cfg.goblin_dmg), prof['ranged']
                inreach = [h for h in self.up()
                           if cheb(g['pos'], h.pos) <= rng_ and not h.cond('invisible')]
                if not inreach:
                    continue
                focus = self.cfg.focus_caster
                target = min(inreach, key=lambda h: (focus and not h.caster,
                                                     cheb(g['pos'], h.pos), h.hp))
                wp = target.pos
                others = ({o['pos'] for o in self.foes() if o is not g}
                          | {h.pos for h in self.up() if h is not target})
                gobs_near = any(cheb(o['pos'], wp) == 1 for o in self.foes() if o is not g)
                if kind == 'strike' and op[1] == 'swarm' and gobs_near:
                    value += 1
                dis = ranged and (cheb(g['pos'], wp) == 1 or has_cover(g['pos'], wp, others))
                # Prone: melee Strikes against you have advantage (core-rules 7).
                adv = not ranged and ((cfg.pack_tactics and gobs_near) or target.cond('prone'))
                fc = self.fate_g.draw(int(adv) - int(dis))
                pierce = foe(g['weapon']).get('ignores', 0) if kind == 'strike' else 0
                target.take_hit(fate_apply(value, fc), not ranged, crit=(fc == 'CRIT'),
                                pierce=pierce)
                if kind == 'strike' and fc != 'MISS' and op[2] in ('expose', 'daze'):
                    key = 'exposed' if op[2] == 'expose' else 'dazed'
                    target.conds.append(dict(key=key, by=g['id'], rnd=self.round))
        # The creator's clock: what this goblin put on a hero lasts until the end of its NEXT turn.
        for h in self.heroes:
            h.conds = [c for c in h.conds if not (c['by'] == g['id'] and c['rnd'] < self.round)]

    # ---------------------------------------------------------------- the fight
    def initiative(self):
        everyone = [('h', h) for h in self.heroes] + [('g', g) for g in self.gobs]
        keys = {id(x): [] for _, x in everyone}
        tied = [everyone]
        while tied:
            nxt = []
            for group in tied:
                for side, x in group:
                    deck = x.fate if side == 'h' else self.fate_g
                    keys[id(x)].append(cs.rank(deck.draw(0)))
                    if side == 'h':
                        x.befall(x.surges())     # no target, so Misfire, Glare and Echo do nothing
                buckets = collections.defaultdict(list)
                for e in group:
                    buckets[keys[id(e[1])][-1]].append(e)
                nxt += [b for b in buckets.values() if len(b) > 1]
            tied = nxt
        self.order = sorted(everyone, key=lambda e: keys[id(e[1])], reverse=True)

    def run(self):
        self.initiative()
        for rnd in range(1, self.cfg.max_rounds + 1):
            self.round = rnd
            for side, x in self.order:
                if side == 'h' and x.up:
                    x.refill()
                    x.acted = False
            intent = self.draw_intent()
            self.log(f"--- Round {rnd}: heroes {[(h.id, h.hp, h.pos) for h in self.heroes]}, "
                     f"goblins {[(g['id'], g['hp'], g['pos']) for g in self.foes()]}, intent {intent}")
            for side, x in self.order:
                if not self.foes():
                    return self.result(True)
                if not self.up():
                    return self.result(False)
                if side == 'h':
                    if x.up:
                        x.turn()
                elif x['hp'] > 0:
                    self.goblin_act(x, intent)
            if not self.foes():
                return self.result(True)
            if not self.up():
                return self.result(False)
        return self.result(None)

    def result(self, win):
        self.s['rounds'] = self.round
        self.s['heroes_down'] = sum(1 for h in self.heroes if not h.up)
        self.s['any_down'] = int(self.s['heroes_down'] > 0)
        self.s['hp_left'] = sum(max(0, h.hp) for h in self.heroes)
        return win


STATS = ('rounds', 'heroes_down', 'any_down', 'hp_left', 'rage_drawn', 'rage_foe', 'rage_foe_dmg',
         'rage_ally', 'rage_ally_dmg', 'rage_ally_drop', 'rage_nothing', 'rage_out_of_reach',
         'react_brace', 'react_sidestep', 'react_use', 'wounds_taken', 'catch_breath',
         'goblins_fled', 'cards_played', 'casts', 'cast_foes', 'blast_ally', 'blast_ally_dmg',
         'blast_ally_drop', 'blast_self_dmg', 'wild_drawn', 'foe_healed', 'surge_acted',
         'openings_set', 'openings_read', 'reader_plays', 'judges_cast')


def run_scenario(cfg, fights, seed):
    rng = random.Random(seed)
    wins = losses = timeouts = 0
    agg = collections.defaultdict(list)
    for _ in range(fights):
        p = Party(cfg, rng)
        r = p.run()
        wins += r is True
        losses += r is False
        timeouts += r is None
        for k in STATS:
            agg[k].append(p.s[k])
    return dict(cfg=cfg, wins=wins, losses=losses, timeouts=timeouts, fights=fights, agg=agg)


def mean(xs):
    return sum(xs) / len(xs) if xs else 0.0


# ---------------------------------------------------------------- scenarios
# **Calibrated per party size** (ruled 2026-12-13): the goblin count at which the clean party wins
# near 60%, where a price moves the win rate the most. `--calibrate` prints the sweep these came
# from; see analysis-2026-12-13f.md.
ENCOUNTER = {2: ('spear',) * 10, 3: ('spear',) * 15, 4: ('spear',) * 21}

SCENARIOS = []
for _n in (2, 3, 4):
    _base = PartyConfig(heroes=_n, goblins=ENCOUNTER[_n])
    _was = dict(rage_mode='written', rage_reach=False)     # the card as it was, before 2026-12-13
    SCENARIOS += [
        replace(_base, name=f'P{_n} clean party of {_n}'),
        replace(_base, name=f'C{_n} clean party, careful', careful=True),
        # **The rule**: Strike 4 the nearest standing ally within reach, or nothing.
        replace(_base, name=f'RAR{_n} Rage 1, allies in reach', rage=1),
        replace(_base, name=f'RARC{_n} Rage 1, allies in reach, careful', rage=1, careful=True),
        replace(_base, name=f'SAR{_n} Rage 2, allies in reach', rage=2),
        # The card as it was, and the readings the rule was chosen over.
        replace(_base, name=f'R{_n} as it was: Rage 1, careless', rage=1, **_was),
        replace(_base, name=f'R{_n}C as it was: Rage 1, careful', rage=1, careful=True, **_was),
        replace(_base, name=f'S{_n} as it was: Rage 2, careless', rage=2, **_was),
        replace(_base, name=f'S{_n}C as it was: Rage 2, careful', rage=2, careful=True, **_was),
        replace(_base, name=f'RR{_n} as it was, needing reach', rage=1, rage_mode='written'),
        replace(_base, name=f'RA{_n} Rage 1, allies at any distance', rage=1, rage_reach=False),
        replace(_base, name=f'SA{_n} Rage 2, allies at any distance', rage=2, rage_reach=False),
        replace(_base, name=f'RS{_n} as it was, no replacement', rage=1, rage_mode='short',
                rage_reach=False),
        replace(_base, name=f'RT{_n} as it was, costs 1 stamina', rage=1, rage_mode='tiring',
                rage_reach=False),
    ]

# **A Blast in a party** (core-rules 11's open note). One Fire Wand caster and the rest Warriors,
# against brutes rather than goblins: a wand that catches four 5-Health goblins a cast wins every
# goblin fight there is room on the board for, so a swarm cannot price it. Brutes (Strike 6, 10
# Health) with goblin morale and pack tactics off, as the solo file plays any creature that is not
# a goblin. Calibrated near 60% for the Blast as written (analysis-2026-12-14.md): 6 / 8 / 10 since
# the caster planner learnt to play a primary alone (analysis-2026-12-14d.md); it was 5 / 7 / 9.
CASTER_ENCOUNTER = {2: ('brute',) * 6, 3: ('brute',) * 8, 4: ('brute',) * 10}
for _n in (2, 3, 4):
    _wand = PartyConfig(heroes=_n, casters=1, goblins=CASTER_ENCOUNTER[_n], cowardly=False,
                        pack_tactics=False)
    SCENARIOS += [
        replace(_wand, name=f'BL{_n} Blast, a caster who minds the party'),
        replace(_wand, name=f'BX{_n} Blast, a caster who never looks', ally_blood=0.0),
        replace(_wand, name=f'AM{_n} Aimed', aimed=True),
        replace(_wand, name=f'BP{_n} Blast at power 3, the exchange rate', wand_power=3),
        replace(_wand, name=f'BL{_n}W Blast, area 2', wand_area=2),
        replace(_wand, name=f'BX{_n}W Blast, area 2, a caster who never looks', wand_area=2,
                ally_blood=0.0),
        replace(_wand, name=f'AM{_n}W Aimed, area 2', wand_area=2, aimed=True),
    ]


# **Wild Magic in a party** (core-rules 6's open price). The Blast party above, its caster carrying
# Wilds from Shadow formulas cast earlier today. The baseline is BL: the same party, no Wilds.
SURGE_IDS = {'Echo': 'EC', 'Blink': 'BK', 'Veil': 'VE', 'Second Sight': 'SS', 'Backlash': 'BA',
             'Misfire': 'MF', 'Residue': 'RE', 'Glare': 'GL', 'Open Door': 'OD',
             'The Long Step': 'LS'}
for _n in (2, 3, 4):
    _wand = PartyConfig(heroes=_n, casters=1, goblins=CASTER_ENCOUNTER[_n], cowardly=False,
                        pack_tactics=False)
    SCENARIOS += [
        replace(_wand, name=f'WN{_n} two Wilds, no surge (the solo model)', wilds=2,
                surges=('none',)),
        replace(_wand, name=f'W1{_n} one Wild', wilds=1),
        replace(_wand, name=f'W2{_n} two Wilds', wilds=2),
        replace(_wand, name=f'W4{_n} four Wilds', wilds=4),
        replace(_wand, name=f'WE{_n} two Wilds, Echo draws again', wilds=2, echo_fresh=True),
        replace(_wand, name=f'WW{_n} two Wilds on a Warrior', wilds=2, wild_holder='first'),
    ]
    # One surge at a time: four Wilds and a deck of nothing but it.
    SCENARIOS += [replace(_wand, name=f'X{SURGE_IDS[_s]}{_n} four Wilds, every surge {_s}',
                          wilds=4, surges=(_s,)) for _s in SURGE_IDS]


# **Combos in a party** (way-cards 4's open item): does a +2 that costs a secondary and the right
# pair beat simply playing two Strikes? Strength's pair against two plain Strikes, held by one
# hero, split across two, or the setter on one and a reader on every other.
for _n in (2, 3, 4):
    _base = PartyConfig(heroes=_n, goblins=ENCOUNTER[_n])
    _others = range(1, _n)
    SCENARIOS += [
        replace(_base, name=f'K1S{_n} one hero, two Strikes', adds=((0, 'Strike'), (0, 'Strike'))),
        replace(_base, name=f'K1{_n} one hero, the pair',
                adds=((0, 'Shoulder Check'), (0, 'Hammerblow'))),
        replace(_base, name=f'K1A{_n} one hero, the pair, advantage reader',
                adds=((0, 'Shoulder Check'), (0, 'Hammerblow (advantage)'))),
        replace(_base, name=f'K2S{_n} two heroes, a Strike each', adds=((0, 'Strike'), (1, 'Strike'))),
        replace(_base, name=f'K2{_n} setter and reader on two heroes',
                adds=((0, 'Shoulder Check'), (1, 'Hammerblow'))),
        replace(_base, name=f'KPS{_n} a Strike on every hero',
                adds=((0, 'Strike'),) + tuple((i, 'Strike') for i in _others)),
        replace(_base, name=f'KP{_n} one setter, a reader on every other',
                adds=((0, 'Shoulder Check'),) + tuple((i, 'Hammerblow') for i in _others)),
        replace(_base, name=f'KPA{_n} one setter, an advantage reader on every other',
                adds=((0, 'Shoulder Check'),)
                + tuple((i, 'Hammerblow (advantage)') for i in _others)),
        replace(_base, name=f'KXS{_n} two Strikes on every hero',
                adds=tuple((i, 'Strike') for i in range(_n) for _ in range(2))),
        replace(_base, name=f'KX{_n} the pair on every hero',
                adds=tuple(x for i in range(_n) for x in ((i, 'Shoulder Check'), (i, 'Hammerblow')))),
    ]
    # The lever: an opening that lasts two of its setter's turns, *(2)*, as Judged already does.
    SCENARIOS += [replace(c, name=c.name.split()[0] + 'D ' + c.name.split(' ', 1)[1]
                          + ', openings last 2', open_duration=2)
                  for c in SCENARIOS[-10:] if c.name.split()[0][:-1] in ('K1', 'K2', 'KP', 'KX')]


# **A spell setter** (way-cards 1.6's next question): *Name the Guilty* on the caster, *Follow the
# Verdict* (Strike, advantage against Judged) on every Warrior, against the same Warriors holding a
# plain Strike. 'C' rows are a table committed to the combo: the planner values a Judged as highly
# as a Wand cast, so it is cast whenever a reader is in a friend's hand.
for _n in (2, 3, 4):
    _wand = PartyConfig(heroes=_n, casters=1, goblins=CASTER_ENCOUNTER[_n], cowardly=False,
                        pack_tactics=False)
    _w = range(0, _n - 1)
    _strikes = tuple((i, 'Strike') for i in _w)
    _readers = tuple((i, 'Follow the Verdict') for i in _w)
    SCENARIOS += [
        replace(_wand, name=f'JS{_n} a Strike on every Warrior', adds=_strikes),
        replace(_wand, name=f'JR{_n} a reader on every Warrior, no setter', adds=_readers),
        replace(_wand, name=f'J1{_n} readers, one Name the Guilty', adds=_readers, judges=1),
        replace(_wand, name=f'J2{_n} readers, two Name the Guilty', adds=_readers, judges=2),
        replace(_wand, name=f'J1C{_n} readers, one Name the Guilty, committed', adds=_readers,
                judges=1, judge_worth=6.0),
        replace(_wand, name=f'J2C{_n} readers, two Name the Guilty, committed', adds=_readers,
                judges=2, judge_worth=6.0),
    ]


# **And a reader on a feature**: Shade's *The Opening* on every hero but the setter, which reads
# any opening on every Strike. Against spears, Shoulder Check on the first hero against a Strike;
# against brutes, Name the Guilty from the caster against none.
for _n in (2, 3, 4):
    _base = PartyConfig(heroes=_n, goblins=ENCOUNTER[_n], opening_feature=tuple(range(1, _n)))
    _wand = PartyConfig(heroes=_n, casters=1, goblins=CASTER_ENCOUNTER[_n], cowardly=False,
                        pack_tactics=False, opening_feature=tuple(range(0, _n - 1)))
    SCENARIOS += [
        replace(_base, name=f'KFS{_n} The Opening on the others, a Strike on the first',
                adds=((0, 'Strike'),)),
        replace(_base, name=f'KF{_n} The Opening on the others, Shoulder Check on the first',
                adds=((0, 'Shoulder Check'),)),
        replace(_wand, name=f'JF{_n} The Opening on every Warrior, no setter'),
        replace(_wand, name=f'JF1{_n} The Opening, one Name the Guilty', judges=1),
        replace(_wand, name=f'JF2{_n} The Opening, two Name the Guilty', judges=2),
        replace(_wand, name=f'JF2C{_n} The Opening, two Name the Guilty, committed', judges=2,
                judge_worth=6.0),
    ]


# The bigger payoffs, priced the same ways as the +2 and advantage readers above.
for _n in (2, 3, 4):
    _base = PartyConfig(heroes=_n, goblins=ENCOUNTER[_n])
    _wand = PartyConfig(heroes=_n, casters=1, goblins=CASTER_ENCOUNTER[_n], cowardly=False,
                        pack_tactics=False)
    for _tag, _what in (('F', '+4'), ('D', 'double')):
        _hb, _fv = f'Hammerblow ({_what})', f'Follow the Verdict ({_what})'
        SCENARIOS += [
            replace(_base, name=f'K1{_tag}{_n} one hero, the pair, reader {_what}',
                    adds=((0, 'Shoulder Check'), (0, _hb))),
            replace(_base, name=f'K2{_tag}{_n} setter and reader on two heroes, reader {_what}',
                    adds=((0, 'Shoulder Check'), (1, _hb))),
            replace(_base, name=f'KX{_tag}{_n} the pair on every hero, reader {_what}',
                    adds=tuple(x for i in range(_n) for x in ((i, 'Shoulder Check'), (i, _hb)))),
            replace(_wand, name=f'J2{_tag}{_n} readers {_what}, two Name the Guilty',
                    adds=tuple((i, _fv) for i in range(0, _n - 1)), judges=2),
            replace(_wand, name=f'J2C{_tag}{_n} readers {_what}, two Name the Guilty, committed',
                    adds=tuple((i, _fv) for i in range(0, _n - 1)), judges=2, judge_worth=6.0),
        ]


def report(res):
    a, f = res['agg'], res['fights']
    print(f"{res['cfg'].name:42s} win {100 * res['wins'] / f:5.1f}%  "
          f"anyone down {100 * mean(a['any_down']):5.1f}%  rounds {mean(a['rounds']):4.1f}  "
          f"rage drawn {mean(a['rage_drawn']):4.2f}: foe {mean(a['rage_foe']):4.2f} "
          f"ally {mean(a['rage_ally']):4.2f} (dmg {mean(a['rage_ally_dmg']):4.2f}, "
          f"drops {mean(a['rage_ally_drop']):5.3f}) nothing {mean(a['rage_nothing']):4.2f} "
          f"unreached {mean(a['rage_out_of_reach']):4.2f}"
          + (f"  casts {mean(a['casts']):4.2f} foes/cast "
             f"{mean(a['cast_foes']) / max(1e-9, mean(a['casts'])):4.2f} "
             f"friends hit {mean(a['blast_ally']):4.2f} (dmg {mean(a['blast_ally_dmg']):4.2f}, "
             f"drops {mean(a['blast_ally_drop']):5.3f}) self dmg {mean(a['blast_self_dmg']):4.2f}"
             if res['cfg'].casters else '')
          + (f"  wilds drawn {mean(a['wild_drawn']):4.2f} foe healed {mean(a['foe_healed']):4.2f}"
             if res['cfg'].wilds else '')
          + (f"  judges {mean(a['judges_cast']):4.2f}" if res['cfg'].judges else '')
          + (f"  openings set {mean(a['openings_set']):4.2f} readers played "
             f"{mean(a['reader_plays']):4.2f} read {mean(a['openings_read']):4.2f}"
             if res['cfg'].adds or res['cfg'].judges or res['cfg'].opening_feature else ''))


def calibrate(fights, seed):
    for n in (2, 3, 4):
        for k in range(2 * n, 5 * n + 1):
            res = run_scenario(PartyConfig(heroes=n, goblins=('spear',) * k), fights, seed)
            print(f"party of {n} vs {k:2d} spears: win {100 * res['wins'] / fights:5.1f}%  "
                  f"anyone down {100 * mean(res['agg']['any_down']):5.1f}%")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fights', type=int, default=2000)
    ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--only', default='')
    ap.add_argument('--calibrate', action='store_true')
    ap.add_argument('--log', type=int, default=0)
    args = ap.parse_args()
    if args.calibrate:
        return calibrate(args.fights, args.seed)
    chosen = [c for c in SCENARIOS
              if not args.only or c.name.split()[0] in args.only.split(',')]
    if args.log:
        rng = random.Random(args.seed)
        for _ in range(args.log):
            Party(chosen[0], rng, verbose=True).run()
        return
    for cfg in chosen:
        report(run_scenario(cfg, args.fights, args.seed))


if __name__ == '__main__':
    main()
