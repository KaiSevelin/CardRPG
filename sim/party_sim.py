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
import math
import random
from dataclasses import dataclass, replace

if __package__:
    from . import combat_sim as cs
else:
    import combat_sim as cs

# A bigger board than the solo one, because nineteen goblins and four heroes do not fit a 10 x 8
# grid with room to manoeuvre. **Its own helpers, not the solo file's**: those read the solo grid
# as module globals, and setting them from here would quietly move every solo figure computed in
# the same process -- the regression tests import both.
GRID_W, GRID_H = 12, 10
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

fate_apply, foe, foe_damage, foe_armour = cs.fate_apply, cs.foe, cs.foe_damage, cs.foe_armour
FATE_DIST, WOUND_AT, BREATH = cs.FATE_DIST, cs.WOUND_AT, cs.BREATH_RECOVERY
GOBLIN_CARDS, DEFAULTS = cs.GOBLIN_CARDS, cs.DEFAULTS

CARDS = dict(cs.WARRIOR_CARDS)
CARDS['Wound'] = ([], [], None, 0)
CARDS['Rage'] = ([], [], None, 0)
SPENT = dict(cs.WARRIOR_SPENT)
DEAD = {'Wound', 'Rage'}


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

    def __init__(self, party, idx, pos, rage):
        cfg, rng = party.cfg, party.rng
        self.party, self.cfg, self.rng = party, cfg, rng
        self.id = f'h{idx}'
        self.pos, self.hp, self.block, self.potions = pos, cfg.hp, 0, cfg.potions
        deck = [n for n, c in CARDS.items() for _ in range(c[3])] + ['Rage'] * rage
        rng.shuffle(deck)
        self.hand, self.draw, self.discard, self.spent = [], deck, [], []
        self.budget = cfg.stamina
        self.exhausted = self.acted = False
        self.conds = []           # dicts: key, by (a goblin id), rnd
        self.fate = cs.FateDeck(rng)
        self.board = {}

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
        if kind == 'strike':
            dmg = cfg.strike_base + op[1] + (1 if cfg.strong else 0)
            return dmg if b['adj'] else dmg * 0.25
        if kind == 'move':
            squares = op[1]
            closes = min(squares, max(0, b['gap'] - 1))
            return 1.2 * closes + (0.8 * squares if b['ranged'] else 0)
        if kind == 'defend':
            return 0.8 * cfg.shield_def * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'blockn':
            return 0.8 * op[1] * max(1, min(b['adj'] + b['ranged'], 3))
        if kind == 'heal':
            return (2.0 if b['hurt'] else 0.3) * op[1]
        if kind == 'use':
            return 3.0 if (b['hurt'] and self.potions) else 0.4
        return 0.2

    def keep(self, name):
        primary, secondary, reaction, _ = CARDS[name]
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

    def destination(self, start, steps, target):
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
                    if q in seen or q in foes:
                        continue
                    seen[q] = d
                    nxt.append(q)
            frontier = nxt
        ends = [q for q in seen if q not in friends]
        return min(ends, key=lambda q: (max(0, cheb(q, target) - 1), self.hazard(q), seen[q],
                                        math.dist(q, target)))

    # ---------------------------------------------------------------- planning
    def options(self):
        live = [i for i, c in enumerate(self.hand) if c not in DEAD]
        single = self.cond('dazed') or len(live) < 2 or self.budget <= 1
        opts = []
        if single:
            for i in live:
                opts.append(([(i, 'P')], CARDS[self.hand[i]][0]))
        else:
            for i in live:
                for j in live:
                    if i != j:
                        pa, sb = CARDS[self.hand[i]][0], CARDS[self.hand[j]][1]
                        opts.append(([(i, 'P'), (j, 'S')], pa + sb))
                        opts.append(([(i, 'P'), (j, 'S')], sb + pa))
        return opts

    def play(self, ops, real):
        """Play a pair's ops forward. Expected values when `real` is False, the dice when True."""
        cfg, party = self.cfg, self.party
        pos, block, potions, healed, dmg, killp = self.pos, 0, self.potions, 0, 0.0, 0.0
        hp = self.hp
        foes = [[g['pos'], g['hp'], g] for g in party.foes()]
        live = lambda: [f for f in foes if f[1] > 0]
        for op in ops:
            kind = op[0]
            if kind == 'move':
                alive = live()
                if not alive:
                    continue
                engaged = any(cheb(pos, f[0]) == 1 for f in alive)
                if engaged and not self.hazard(pos):
                    continue
                target = min(alive, key=lambda f: (cheb(pos, f[0]), f[1]))
                pos = self.destination(pos, op[1], target[0])
            elif kind == 'strike':
                reach = [f for f in live() if cheb(pos, f[0]) <= 1]
                if not reach:
                    continue
                value = cfg.strike_base + op[1] + (1 if cfg.strong else 0)
                ignores = op[2] if len(op) > 2 else 0
                soak = lambda f: max(0, foe_armour(f[2]) - ignores)

                def est(f):
                    e = pk = 0.0
                    for c, p in FATE_DIST[0].items():
                        d = max(0, fate_apply(value, c) - soak(f))
                        e += p * min(d, f[1])
                        pk += p * (d >= f[1])
                    return e, pk
                target = max(reach, key=lambda f: (est(f)[1], -f[1]))
                if real:
                    card = self.fate.draw(0)
                    d = max(0, fate_apply(value, card) - soak(target))
                    target[1] -= d
                    dmg += d
                    party.log(f"  {self.id} strikes goblin {target[2]['id']} (fate {card}) -> {d}")
                else:
                    e, pk = est(target)
                    dmg += e
                    killp += pk
                    target[1] = 0 if pk >= .5 else target[1] - e
            elif kind == 'defend':
                block = cfg.shield_def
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
                    amount = fate_apply(amount, self.fate.draw(0))
                gain = min(amount, cfg.hp - hp)
                hp += gain
                healed += gain
        if real:
            self.pos, self.block, self.potions, self.hp = pos, block, potions, hp
            for f in foes:
                f[2]['hp'] = max(0, f[1])
        return dict(pos=pos, block=block, potions=potions, healed=healed, dmg=dmg, killp=killp,
                    foes=foes)

    def score(self, r, played_idx):
        cfg = self.cfg
        hurt = self.hp <= cfg.hp / 2
        val = r['dmg'] + 4 * r['killp'] + r['healed'] * (1.2 if hurt else 0.3)
        val -= 2.5 * (self.potions - r['potions'])
        alive = [f for f in r['foes'] if f[1] > 0]
        if alive:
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
                     'use': 0.4 if self.potions else 0.2}.get(CARDS[c][2], 0.2)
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
        self.refill()
        if not self.up or not self.party.foes():
            return
        self.board = self.make_board()
        self.block = 0
        self.acted = True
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
            (self.spent if h in SPENT.get(name, '') else self.discard).append(name)
        self.spend(len(played))
        self.end_turn()

    def end_turn(self):
        for _ in range(self.hand.count('Wound')):
            self.hand.remove('Wound')
            self.discard.append('Wound')
        # A condition whose creator has left the fight ticks on the victim's turn (core-rules 7).
        self.conds = [c for c in self.conds if self.party.gob(c['by'])['hp'] > 0]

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
            self.hp += min(fate_apply(4, self.fate.draw(0)), self.cfg.hp - self.hp)
            party.s['react_use'] += 1
        if d > 0 and self.can_react():
            lethal = self.hp - d <= 0
            if lethal or d >= WOUND_AT:
                def reduction(c):
                    r = CARDS[c][2]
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

    def sidestep(self, g):
        """An enemy that ENDS its movement next to you hands you a Sidestep (core-rules 11)."""
        if not self.can_react() or foe(g['weapon'])['ranged']:
            return False
        cards = [c for c in self.hand if c not in DEAD and CARDS[c][2] == 'sidestep']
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
        self.heroes = [Hero(self, i + 1, (HERO_X, y), cfg.rage if i == 0 else 0)
                       for i, y in enumerate(ys)]
        m = len(cfg.goblins)
        cols = [(FOE_X + k // GRID_H, k % GRID_H) for k in range(m)]
        # Centre each column's goblins on the board rather than piling them at the top.
        per = collections.Counter(x for x, _ in cols)
        placed, used = [], collections.Counter()
        for x, _ in cols:
            k, size = used[x], per[x]
            used[x] += 1
            top = (GRID_H - size) // 2
            placed.append((x, top + k))
        self.gobs = [dict(id=i + 1, pos=placed[i], hp=foe(w).get('hp') or cfg.goblin_hp,
                          weapon=w, conds=[]) for i, w in enumerate(cfg.goblins)]
        self.fate_g = cs.FateDeck(rng)
        self.gdeck = []
        self.s = collections.Counter()
        self.round = 0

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
        """The nearest hero, the most hurt of any tied: the same rule Rage uses, from this side."""
        return min(self.up(), key=lambda h: (cheb(g['pos'], h.pos), h.hp))

    def goblin_act(self, g, card):
        cfg = self.cfg
        routing = cfg.cowardly and g['hp'] < cfg.goblin_hp / 2
        ops = [('away', 3)] if routing else GOBLIN_CARDS[card]
        for op in ops:
            if not self.up():
                return
            target = self.target_of(g)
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
                inreach = [h for h in self.up() if cheb(g['pos'], h.pos) <= rng_]
                if not inreach:
                    continue
                target = min(inreach, key=lambda h: (cheb(g['pos'], h.pos), h.hp))
                wp = target.pos
                others = ({o['pos'] for o in self.foes() if o is not g}
                          | {h.pos for h in self.up() if h is not target})
                gobs_near = any(cheb(o['pos'], wp) == 1 for o in self.foes() if o is not g)
                if kind == 'strike' and op[1] == 'swarm' and gobs_near:
                    value += 1
                dis = ranged and (cheb(g['pos'], wp) == 1 or has_cover(g['pos'], wp, others))
                adv = cfg.pack_tactics and not ranged and gobs_near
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
         'goblins_fled', 'cards_played')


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
ENCOUNTER = {2: ('spear',) * 10, 3: ('spear',) * 14, 4: ('spear',) * 19}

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


def report(res):
    a, f = res['agg'], res['fights']
    print(f"{res['cfg'].name:42s} win {100 * res['wins'] / f:5.1f}%  "
          f"anyone down {100 * mean(a['any_down']):5.1f}%  rounds {mean(a['rounds']):4.1f}  "
          f"rage drawn {mean(a['rage_drawn']):4.2f}: foe {mean(a['rage_foe']):4.2f} "
          f"ally {mean(a['rage_ally']):4.2f} (dmg {mean(a['rage_ally_dmg']):4.2f}, "
          f"drops {mean(a['rage_ally_drop']):5.3f}) nothing {mean(a['rage_nothing']):4.2f} "
          f"unreached {mean(a['rage_out_of_reach']):4.2f}")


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
