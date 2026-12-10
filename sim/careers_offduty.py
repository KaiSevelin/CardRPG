"""What a career is paid outside a fight, priced in the unit the skill rules already use.

`careers_sim.py` measures a career in win rate, which prices a card and a point of Health and is
**blind to eight of the sixteen rewards on leveling.md 4's list**. A know-how, a training, an
expertise, a mastery, a language, a rest token and a kilogram of carry never enter a win rate, so a
career measured only in the arena is measured on part of its pay.

The unit here is **points of success chance on a skill check**, which is the project's own:
skill-rules 2 prices one point of card, tool, push or help at about 15 of them. Nothing is invented
-- the fate deck is the twenty cards combat uses, read double the way a check reads it, and every
price below is computed from it rather than asserted.

Exact arithmetic, no sampling, so there is no seed and no noise floor.

    node ../foundry/cardrpg/test/careers-export.mjs && python careers_offduty.py
"""
import collections
import json
import os

from combat_sim import FATE_DIST
from content_baseline import BASELINE

HAND = BASELINE['defaults']['skillHandSize']
SKILL_DECK = len(BASELINE['skills']) + 2  # Occupation cards added to the starter deck.


def succeeds(base, card, dc):
    """A check: the fate card counts DOUBLE (skill-rules 2). A Miss fails, a Critical succeeds."""
    if card == 'MISS':
        return False
    if card == 'CRIT':
        return True
    swing = 0 if isinstance(card, str) else BASELINE['checkSwing'] * card
    return base + swing >= dc


def p(base, dc, mode=0):
    return sum(pr for c, pr in FATE_DIST[mode].items() if succeeds(base, c, dc))


def per_point(dc):
    """What one point of modifier buys, over the band where a check is in doubt."""
    return sum(p(t + 1, dc) - p(t, dc) for t in range(dc - 4, dc + 2)) / 6 * 100


def advantage_worth(dc):
    """What a know-how buys, over the same band."""
    return sum(p(t, dc, 1) - p(t, dc) for t in range(dc - 4, dc + 2)) / 6 * 100


POINT = (per_point(5) + per_point(7)) / 2
KNOW_HOW = (advantage_worth(5) + advantage_worth(7)) / 2
# An expertise raises ONE card of an approach by 1, so it pays only on the checks where that card
# is the one in hand: four cards drawn from seventeen.
EXPERTISE = POINT * HAND / SKILL_DECK

# The export identifies the trainings that unlock tool bonuses above the untrained +1 cap.
# Every applicable training can also raise a played value-1 card to 2. Pricing that floor would
# require knowing how often the training applies and which card the player would choose.
def live_trainings(data):
    return {t['training'].strip().lower(): t['value'] for t in data.get('liveTrainings', [])}

HERE = os.path.dirname(os.path.abspath(__file__))


def ledger(c, LIVE_TRAININGS):
    """Everything a fight cannot see, priced where it can be and counted where it cannot."""
    live = [t for t in c['trainings'] if t in LIVE_TRAININGS]
    floor_only = [t for t in c['trainings'] if t not in LIVE_TRAININGS]
    pts = (len(c['knowHow']) * KNOW_HOW
           + sum((LIVE_TRAININGS[t] - 1) * POINT for t in live)
           + len(c['expertise']) * EXPERTISE)
    return dict(pts=pts, kh=len(c['knowHow']), live=len(live), floor_only=len(floor_only),
                ex=len(c['expertise']), ma=len(c['masteries']), lg=len(c['languages']),
                rt=c['restTokens'], carry=c['carry'], choices=len(c['choices']))


def main():
    data = json.load(open(os.path.join(HERE, 'careers.json'), encoding='utf-8'))
    LIVE = live_trainings(data)
    careers = [c for c in data['careers'] if c['tier'] > 0]

    print(__doc__.split('\n')[0])
    print(f"\none point of modifier on a check  {POINT:+.1f} points of success chance"
          f"   (skill-rules 2 says about 15)")
    print(f"a know-how (advantage where it fits) {KNOW_HOW:+.1f}"
          f"   -- so a know-how is worth about one point, on one named situation")
    print(f"an expertise (one card in {SKILL_DECK}, hand {HAND})      {EXPERTISE:+.1f}")

    rows = [(c, ledger(c, LIVE)) for c in careers]
    rows.sort(key=lambda r: -r[1]['pts'])
    print("\nWHAT A FIGHT CANNOT SEE")
    print(f"{'career':<16}{'way':<9}{'lv':>3}{'off-duty':>10}"
          f"{'know':>6}{'tool':>7}{'floor':>6}{'exp':>5}{'mast':>6}{'lang':>6}{'rest':>6}{'kg':>5}")
    for c, g in rows:
        print(f"{c['title']:<16}{c['way']:<9}{c['level']:>3}{g['pts']:>9.1f}"
              f"{g['kh']:>6}{g['live']:>7}{g['floor_only']:>6}{g['ex']:>5}{g['ma']:>6}"
              f"{g['lg']:>6}{g['rt']:>6}{g['carry']:>5}")

    for way in ('shade', 'strength'):
        ws = [g['pts'] for c, g in rows if c['way'] == way]
        kg = [g['carry'] for c, g in rows if c['way'] == way]
        print(f"  {way:<9} n={len(ws):<3} off-duty mean {sum(ws)/len(ws):5.1f}"
              f"  range {min(ws):.1f}..{max(ws):.1f}   carry mean {sum(kg)/len(kg):.1f} kg")

    floor_only = collections.Counter(t for c in careers for t in c['trainings'] if t not in LIVE)
    print(f"\ntrainings without an above-cap tool bonus ({sum(floor_only.values())} grants, "
          f"{len(floor_only)} distinct): {', '.join(sorted(floor_only))}")
    print("The score leaves the situational value-2 training floor unpriced for all trainings.")
    # NOT "careers offered a menu", which is what this used to say and measured the wrong thing:
    # a career's grants come off its CHEAPEST route, and no menu node in the game is on one -- all
    # twenty-six are leaves nothing depends on, so a menu is a level you may spend and never one you
    # must. Counted that way it is zero for every Way including the casters. What is worth counting
    # is whether the Way has a menu to spend a level on at all.
    print(f"careers whose cheapest route includes a menu: "
          f"{sum(1 for c in careers if c['choices'])} of {len(careers)}"
          "   -- zero for every Way: a menu is never a prerequisite")
    print(f"careers with a mastery: {sum(1 for c in careers if c['masteries'])} of {len(careers)}"
          "   -- the only reward that moves a passive score")
    print(f"careers with a language: {sum(1 for c in careers if c['languages'])} of {len(careers)}")
    print(f"careers with a rest token: {sum(1 for c in careers if c['restTokens'])} of {len(careers)}")
    approaches = collections.Counter(a for c in careers for a in c['expertise'])
    print(f"expertise by approach: {dict(approaches)}")

    combined(careers, rows)


def combined(careers, rows):
    """The two ledgers side by side, if `careers_sim.py` has left its win rates behind.

    They are NOT added together. A point of win rate over a five-fight ladder and a point of
    success chance on a skill check are different units measuring different halves of a character's
    day, and a single score would be a judgement about how much of play is a fight -- which is the
    table's to make, not this script's. What the ranks CAN say is who is paid in one currency, who
    in both, and who in neither.
    """
    nl = chr(10)
    path = os.path.join(HERE, 'careers-combat.json')
    if not os.path.exists(path):
        print(chr(10) + "(no careers-combat.json: run careers_sim.py for the combat column)")
        return
    combat = json.load(open(path, encoding='utf-8'))
    wins = {t: v['mean_win'] for t, v in combat['careers'].items()}
    have = [(c, g) for c, g in rows if c['title'] in wins]
    byfight = {c['title']: i + 1 for i, (c, _) in
               enumerate(sorted(have, key=lambda r: -wins[r[0]['title']]))}
    byduty = {c['title']: i + 1 for i, (c, _) in
              enumerate(sorted(have, key=lambda r: -r[1]['pts']))}

    print(f"{nl}{nl}BOTH LEDGERS   (win rate: {combat['fights']} fights per cell over "
          f"{len(combat['encounters'])} encounters, seed {combat['seed']})")
    print("the two columns are different units and are NOT added -- the ranks are what compare")
    print(f"{'career':<16}{'way':<9}{'lv':>3}{'win %':>8}{'rank':>6}"
          f"{'off-duty':>10}{'rank':>6}   verdict")
    n = len(have)
    for c, g in sorted(have, key=lambda r: byfight[r[0]['title']] + byduty[r[0]['title']]):
        rf, rd = byfight[c['title']], byduty[c['title']]
        top, bot = n / 3, 2 * n / 3
        if rf <= top and rd <= top:
            v = 'paid twice'
        elif rf > bot and rd > bot:
            v = 'paid in neither'
        elif rf <= top and rd > bot:
            v = 'a fighter'
        elif rd <= top and rf > bot:
            v = 'an operator'
        else:
            v = ''
        print(f"{c['title']:<16}{c['way']:<9}{c['level']:>3}{wins[c['title']]:>8.1f}{rf:>6}"
              f"{g['pts']:>10.1f}{rd:>6}   {v}")

    # **The Ways that are actually in the file**, not a pair typed in here. Two crossed when this
    # was written and four cross since 2026-11-27, so a hardcoded pair would have left Mind and
    # Faith out of a summary that claims to be one -- and a filtered run that contained neither of
    # the two named divided by zero.
    def mean(xs):
        return sum(xs) / len(xs) if xs else None
    byway = {}
    for way in sorted({c['way'] for c, _ in have}):
        w = mean([wins[c['title']] for c, _ in have if c['way'] == way])
        d = mean([g['pts'] for c, g in have if c['way'] == way])
        byway[way] = (w, d)
        print(f"  {way:<9} win {w:5.1f}   off-duty {d:5.1f}")
    # And the one comparison this file was written to make, when both halves of it are present.
    if 'shade' in byway and 'strength' in byway:
        print(f"{nl}  Strength leads the fight by "
              f"{byway['strength'][0] - byway['shade'][0]:+.1f} points of win rate")
        print(f"  Shade leads the rest of the day by "
              f"{byway['shade'][1] - byway['strength'][1]:+.1f} points of success chance")


if __name__ == '__main__':
    main()
