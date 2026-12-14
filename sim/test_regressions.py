"""Deterministic checks for the simulator and its Foundry baseline."""

import collections
import json
import random
import shutil
import subprocess
import sys
import unittest
from fractions import Fraction
from pathlib import Path

import careers_sim
import combat_sim
import content_baseline
import party_sim
import skill_hand


REPO = Path(__file__).resolve().parents[1]
EXPORTER = REPO / 'foundry/cardrpg/test/careers-export.mjs'


@unittest.skipUnless(shutil.which('node'), 'Node.js is required for Foundry parity checks')
class FoundryBaselineTests(unittest.TestCase):
    def test_committed_snapshot_matches_current_foundry_content(self):
        exported = subprocess.run(
            ['node', str(EXPORTER), '--baseline', '--stdout'],
            cwd=REPO, check=True, capture_output=True, encoding='utf-8',
        )
        self.assertEqual(content_baseline.BASELINE, json.loads(exported.stdout))

    def test_fate_values_and_ranked_pairs_match_foundry(self):
        script = """
          import { fateCards } from "./foundry/cardrpg/module/content/cards.mjs";
          import { CARDRPG } from "./foundry/cardrpg/module/config.mjs";
          import { applyFate } from "./foundry/cardrpg/module/decks/fate.mjs";
          const cases = [
            [4, 0, [{ special: "crit", value: 0 }]],
            [1, 0, [{ value: -2 }]],
            [-1, 0, [{ special: "wild", value: 0 }]],
            [1, 1, [{ special: "miss", value: 0 }, { value: 2 }]],
            [4, -1, [{ special: "crit", value: 0 }, { value: -1 }]],
            [4, -1, [{ value: 1 }, { value: -1 }]]
          ];
          const outcomes = cases.map(([value, mode, cards]) => {
            const drawn = cards.map(system => ({ system }));
            const [used] = [...drawn].sort((a, b) => mode
              * (CARDRPG.fateValueOf(b) - CARDRPG.fateValueOf(a)));
            return { value, mode, cards, result: applyFate(value, used),
              reshuffles: drawn.some(card => CARDRPG.fateSpecials[card.system.special]?.reshuffles) };
          });
          console.log(JSON.stringify({ deck: fateCards().map(card => card.system), outcomes }));
        """
        fixtures = self.node_fixtures(script)

        def sim_face(card):
            return card['special'].upper() if card.get('special') else card['value']

        expected_deck = [sim_face(card) for card in fixtures['deck']]
        self.assertEqual(combat_sim.FATE, expected_deck)
        for case in fixtures['outcomes']:
            with self.subTest(case=case):
                deck = combat_sim.FateDeck(random.Random(3))
                # The simulator draws from the right, with a sentinel left to show if it reshuffled.
                deck.cards = [0] + [sim_face(card) for card in reversed(case['cards'])]
                used = deck.draw(case['mode'])
                self.assertEqual(combat_sim.fate_apply(case['value'], used), case['result'])
                if case['reshuffles']:
                    self.assertCountEqual(deck.cards, expected_deck)
                else:
                    self.assertEqual(deck.cards, [0])

    def test_condition_cancellation_and_refresh_match_foundry(self):
        script = """
          import { applyCondition } from "./foundry/cardrpg/module/conditions.mjs";
          const steps = [
            { key: "wet", duration: 2, value: 0 },
            { key: "burning", duration: 1, value: 2 },
            { key: "poisoned", duration: 3, value: 1 },
            { key: "poisoned", duration: 1, value: 4 }
          ];
          let conditions = [];
          console.log(JSON.stringify(steps.map((incoming, i) => {
            const round = i + 1;
            const creatorId = String(round);
            const result = applyCondition(conditions, incoming, { creatorId, round });
            conditions = result.conditions;
            return { incoming, round, creatorId, conditions, cancelled: result.cancelled };
          })));
        """
        game = combat_sim.Game(combat_sim.Config(name='Condition parity'), random.Random(3))
        for case in self.node_fixtures(script):
            with self.subTest(case=case):
                incoming = case['incoming']
                game.round = case['round']
                applied = game.apply_cond(
                    incoming['key'], incoming['duration'], incoming['value'], by=case['creatorId'],
                )
                self.assertEqual(applied, not case['cancelled'])
                actual = [
                    {('creatorId' if key == 'by' else key): value
                     for key, value in condition.items()}
                    for condition in game.w['conds']
                ]
                self.assertEqual(actual, case['conditions'])
        self.assertTrue(game.dazed())

    @staticmethod
    def node_fixtures(script):
        result = subprocess.run(
            ['node', '--input-type=module'], cwd=REPO, input=script,
            check=True, capture_output=True, encoding='utf-8',
        )
        return json.loads(result.stdout)


class SimulationRegressionTests(unittest.TestCase):
    def test_deflection_counts_health_lost(self):
        config = combat_sim.Config(
            name='Ward regression', goblins=('brute', 'brute'),
            wards=('The Close Work',), ward_card=0, ward_stamina=0,
        )
        game = combat_sim.Game(config, random.Random(3))
        attacker, victim = game.alive()
        attacker['pos'], victim['pos'], victim['hp'] = (1, 1), (1, 2), 1
        game.take_hit(8, True, attacker['id'])
        self.assertEqual(victim['hp'], 0)
        self.assertEqual(game.s['ward_dealt'], 1)

    def test_single_doubt_is_only_sometimes_in_a_fresh_hand(self):
        deck = [{'approach': approach, 'value': 1}
                for approach in ('might', 'lore', 'lore', 'lore')]
        self.assertEqual(skill_hand.measure(deck, 1)['might'][1], Fraction(1, 4))
        self.assertEqual(skill_hand.measure_fresh(deck, 1)['might'][1], Fraction(1, 5))

    def test_default_warrior_uses_the_exported_chassis(self):
        chassis = content_baseline.BASELINE['chassis']['Warrior']
        game = combat_sim.Game(combat_sim.Config(name='Starter deck'), random.Random(3))
        for definition in chassis:
            self.assertEqual(game.cards[definition['name']], content_baseline.action_card(definition))
        self.assertEqual(game.cards['Heavy Swing'][0], [('strike', 1, 2)])
        self.assertEqual(game.cards['Taunt'][0], [('taunt',)])

    def test_combat_config_and_skill_hand_use_foundry_defaults(self):
        baseline = content_baseline.BASELINE
        defaults = baseline['defaults']
        config = combat_sim.Config(name='Foundry defaults')
        self.assertEqual(config.carry_limit, defaults['carryLimit'])
        self.assertEqual(config.stamina, defaults['stamina'])
        self.assertEqual(config.hp, defaults['startingHealth'])
        self.assertEqual(config.hand_size, defaults['handSize'])
        self.assertEqual(skill_hand.HAND, defaults['skillHandSize'])
        self.assertEqual(skill_hand.APPROACHES, tuple(baseline['approaches']))
        self.assertEqual(skill_hand.load_deck(), baseline['skills'])

    def test_career_deck_keeps_the_historical_card_projection_available(self):
        chassis = content_baseline.BASELINE['chassis']['Warrior']
        career = {'cards': []}
        current, current_spent, _ = careers_sim.deck_for(career, {}, chassis)
        legacy, legacy_spent, _ = careers_sim.deck_for(career, {}, chassis, legacy_card_rules=True)
        self.assertEqual(current['Heavy Swing'][0], [('strike', 1, 2)])
        self.assertEqual(current_spent['Second Wind'], 'P')
        self.assertEqual(legacy['Heavy Swing'][0], [('strike', 1)])
        self.assertNotIn('Second Wind', legacy_spent)

    def test_second_wind_spends_only_under_the_current_starter_costs(self):
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                # The hand is set up by hand, so the own-turn refill (2026-12-13) is off: this
                # tests the one card, not what a refill would draw beside it.
                config = combat_sim.Config(name='Second Wind', legacy_starter_costs=legacy,
                                           turn_refill=False)
                game = combat_sim.Game(config, random.Random(3))
                game.w.update(hp=2, hand=['Second Wind'])
                game.fate_w.cards = [0]
                game.warrior_turn()
                self.assertEqual(game.w['hp'], 4)
                self.assertEqual(game.w['spent'], [] if legacy else ['Second Wind'])
                self.assertEqual(game.w['discard'], ['Second Wind'] if legacy else [])

    def test_hand_is_topped_up_as_the_heros_turn_begins(self):
        # core-rules 3, ruled 2026-11-22: a hand spent on reactions before your turn is refilled
        # when the turn begins. Off, an emptied hand has nothing to play.
        played = {}
        for refill in (True, False):
            game = combat_sim.Game(combat_sim.Config(name='refill', turn_refill=refill),
                                   random.Random(3))
            game.refill()
            game.w['discard'].extend(game.w['hand'])
            game.w['hand'] = []
            game.warrior_turn()
            played[refill] = sum(game.plays.values())
        self.assertGreater(played[True], 0)
        self.assertEqual(played[False], 0)

    def test_an_extra_turn_is_credited_to_the_lookahead(self):
        # *The Last Drop*, 2026-12-13: a dry run that saw a Cast half pick the extra turn and deal
        # nothing made every Cast card look worthless, and a hero with the spell prepared stopped
        # bolting. The lookahead is credited with what the turn is worth, and nothing is cast.
        drop = dict(name='The Last Drop', strength=5, health=0, extra_turn=True)
        game = combat_sim.Game(combat_sim.Config(name='drop', implement='fire_wand', spells=(drop,),
                                                 extra_turn_worth=40.0), random.Random(3))
        game.refill()
        sim = combat_sim.Sim(game)
        sim.do_cast(('cast', 0, 0), real=False)
        self.assertEqual(sim.prepared, [True])
        self.assertGreater(sim.dmg, 0)
        self.assertEqual(game.extra_turns, 0)

    def test_a_read_puts_the_miss_after_the_low_cards(self):
        # *The Reading*, 2026-12-13: a drawn Miss reshuffles the deck and takes the rest of the
        # arrangement with it, so against an enemy the low cards go first and the Miss after them.
        self.assertEqual(combat_sim.read_order([0, 'MISS', -1]), [-1, 'MISS', 0])
        self.assertEqual(combat_sim.read_order(['CRIT', 2, -2]), [-2, 2, 'CRIT'])
        # And for a friend, the best card first and the Miss last.
        self.assertEqual(combat_sim.ally_read_order([0, 'MISS', 'CRIT']), ['CRIT', 0, 'MISS'])

    def test_ground_costs_two_steps_and_catches_whoever_enters(self):
        # *Wall of the Sphere*, 2026-12-13: difficult ground costs a creature two of its Move, and
        # entering it puts the element's condition on it.
        reached = {}
        for walled in (False, True):
            game = combat_sim.Game(combat_sim.Config(name='ground', goblins=('spear',)), random.Random(3))
            g = game.gobs[0]
            game.w['pos'] = (1, 4)
            g['pos'] = (5, 4)
            if walled:
                for y in range(combat_sim.GRID_H):
                    game.ground[(4, y)] = dict(cond='burning', dmg=0, until=None)
            game.goblin_act(g, 'Rush')
            reached[walled] = g['pos'][0]
            if walled:
                self.assertTrue(any(c['key'] == 'burning' for c in g['conds']))
        # Rush is Move 3: three squares in the open, two through the wall and one beyond it.
        self.assertEqual(reached, {False: 2, True: 3})

    def test_a_rider_is_thrown_when_the_horse_drops(self):
        game = combat_sim.Game(combat_sim.Config(name='horse', mount='war'), random.Random(3))
        self.assertEqual(game.move_mod(1), 1 + combat_sim.MOUNTS['war']['carries'])
        game.horse_takes(100, 1)
        self.assertIsNone(game.horse)
        self.assertTrue(any(c['key'] == 'prone' for c in game.w['conds']))
        self.assertEqual(game.move_mod(3), 3)

    def test_a_wild_survives_the_reshuffle_and_plays_at_plain_value(self):
        deck = combat_sim.FateDeck(random.Random(3), wilds=2)
        self.assertEqual(deck.cards.count('WILD'), 2)
        deck.reshuffle()
        self.assertEqual(len(deck.cards), len(combat_sim.FATE) + 2)
        self.assertEqual(combat_sim.fate_apply(4, 'WILD'), 4)
        deck.cards = [0, 'WILD', 2]
        self.assertEqual(deck.draw(), 2)
        self.assertEqual(deck.draw(), 'WILD')
        self.assertEqual(deck.cards, [0])

    def test_a_held_wound_goes_only_at_a_breath(self):
        cfg = combat_sim.Config(name='held', carried_wounds=1, wound_sticky=True)
        game = combat_sim.Game(cfg, random.Random(3))
        self.assertEqual(game.w['draw'].count('Wound') + game.w['hand'].count('Wound'), 1)
        game.w['hand'].append('Wound')
        game.w['discard'].extend(['a', 'b'])
        game.catch_breath()
        self.assertNotIn('Wound', game.w['hand'])

    def test_a_reach_swaps_the_best_of_the_discard_once(self):
        game = combat_sim.Game(combat_sim.Config(name='reach', recall=1), random.Random(3))
        best = max(set(game.w['hand'] + game.w['draw']), key=game.keep)
        game.w['hand'] = ['Wound'] + [c for c in game.w['hand'] if c != best][:4]
        game.w['discard'] = [best]
        game.try_recall()
        self.assertIn(best, game.w['hand'])
        self.assertNotIn('Wound', game.w['hand'])
        self.assertTrue(game.recalled)
        self.assertEqual(game.s['recalls'], 1)

    def test_a_creature_weapon_ignores_armour(self):
        self.assertEqual(combat_sim.foe('beetle')['ignores'], 2)
        game = combat_sim.Game(combat_sim.Config(name='plate', armor=4, goblins=('beetle',),
                                                 cowardly=False, pack_tactics=False),
                               random.Random(3))
        hp = game.w['hp']
        game.take_hit(7, True, 1, pierce=2)
        self.assertLess(game.w['hp'], hp - 2)

    def test_legacy_miss_can_leave_the_rest_of_the_deck_in_place(self):
        deck = combat_sim.FateDeck(random.Random(3), reshuffle_on_miss=False)
        deck.cards = [0, 'MISS', 2]
        self.assertEqual(deck.draw(1), 2)
        self.assertEqual(deck.cards, [0])

    def test_cli_selects_exact_id_and_reports_unknown_ids(self):
        script = Path(combat_sim.__file__).resolve()

        def run(selection, *options):
            return subprocess.run(
                [sys.executable, '-B', str(script), '--fights', '1', '--only', selection, *options],
                capture_output=True, text=True, check=False,
            )

        exact = run('BI')
        self.assertEqual(exact.returncode, 0, exact.stderr)
        self.assertEqual([line.split()[1] for line in exact.stdout.splitlines()
                          if line.startswith('## ')], ['BI'])

        legacy = run('MNO')
        self.assertEqual([line.split()[1] for line in legacy.stdout.splitlines()
                          if line.startswith('## ')], ['M', 'N', 'O'])

        historical = run('H', '--legacy-starter-costs')
        self.assertEqual(historical.returncode, 0, historical.stderr)
        self.assertIn('draft 0.1 block', historical.stdout)

        unknown = run('unknown')
        self.assertEqual(unknown.returncode, 2)
        self.assertIn('unknown scenario', unknown.stderr)


class PartyTests(unittest.TestCase):
    """The rules the party simulator holds that the solo one could not: a friend on the board."""

    def party(self, **kw):
        p = party_sim.Party(party_sim.PartyConfig(heroes=3, goblins=('spear',) * 2, **kw),
                            random.Random(4))
        h1, h2, h3 = p.heroes
        h1.fate.cards = [0] * 20          # a plain 0: the swing lands for its printed value
        return p, h1, h2, h3

    def test_rage_strikes_the_nearest_ally_in_reach_and_never_a_foe(self):
        p, h1, h2, h3 = self.party(rage=1)
        h1.pos, h2.pos, h3.pos = (5, 5), (5, 3), (4, 4)
        g1, g2 = p.gobs
        g1['pos'], g2['pos'] = (6, 5), (9, 9)
        p.rage_strike(h1)                 # the goblin beside it is ignored; h3 is the ally in reach
        self.assertEqual((p.s['rage_foe'], p.s['rage_ally'], g1['hp']), (0, 1, 5))
        self.assertLess(h3.hp, 12)
        h3.pos = (2, 2)
        p.rage_strike(h1)                 # nobody in reach but the goblin: the fury passes
        self.assertEqual((p.s['rage_ally'], p.s['rage_out_of_reach']), (1, 1))

    def test_as_it_was_rage_struck_the_nearest_creature_and_the_most_hurt_of_a_tie(self):
        p, h1, h2, h3 = self.party(rage_mode='written', rage_reach=False)
        h1.pos, h2.pos, h3.pos = (5, 5), (5, 4), (0, 0)
        g1, g2 = p.gobs
        g1['pos'], g2['pos'] = (6, 5), (9, 9)
        p.rage_strike(h1)                 # h2 (12) and the goblin (5) both adjacent: the goblin
        self.assertEqual(p.s['rage_foe'], 1)
        self.assertEqual(g1['hp'], 1)
        g1['hp'], h2.hp = 5, 1
        p.rage_strike(h1)                 # now the friend is the most hurt of the two
        self.assertEqual(p.s['rage_ally'], 1)

    def test_rage_reaches_any_distance_unless_the_reading_asks_for_reach(self):
        for reach, hit in ((False, 1), (True, 0)):
            p, h1, h2, h3 = self.party(rage_mode='written', rage_reach=reach)
            h1.pos, h2.pos, h3.pos = (2, 3), (2, 5), (2, 7)
            p.rage_strike(h1)             # the opening: goblins seven away, a friend two
            self.assertEqual(p.s['rage_ally'], hit)
            self.assertEqual(h2.hp < 12, bool(hit))

    def test_the_careful_table_ends_a_move_off_a_raging_friend_when_it_can_still_fight(self):
        for careful, beside in ((False, True), (True, False)):
            p, h1, h2, h3 = self.party(rage=1, careful=careful)
            h1.pos, h3.pos = (5, 5), (0, 9)
            p.gobs[0]['pos'], p.gobs[1]['pos'] = (6, 4), (11, 0)
            end = h2.destination((3, 3), 3, p.gobs[0]['pos'])
            self.assertLessEqual(party_sim.cheb(end, p.gobs[0]['pos']), 1)
            self.assertEqual(party_sim.cheb(end, h1.pos) == 1, beside)

    def caster_party(self, **kw):
        p = party_sim.Party(party_sim.PartyConfig(heroes=2, casters=1, goblins=('spear',) * 2,
                                                  **kw), random.Random(4))
        warrior, caster = p.heroes
        caster.fate.cards = [0] * 20
        caster.pos, warrior.pos = (2, 5), (6, 5)
        p.gobs[0]['pos'], p.gobs[1]['pos'] = (5, 5), (11, 0)
        return p, warrior, caster

    def test_a_blast_catches_the_friend_in_it_and_an_aimed_area_does_not(self):
        for aimed, hit in ((False, True), (True, False)):
            p, warrior, caster = self.caster_party(aimed=aimed, ally_blood=0.0)
            foes = [[g['pos'], g['hp'], g] for g in p.foes()]
            worth, centre, caught, mates, me = caster.cast_plan(caster.pos, 2, foes)
            self.assertEqual(len(caught), 1)
            self.assertEqual(warrior in mates, hit and party_sim.cheb(centre, warrior.pos) <= 1)

    def test_a_caster_who_minds_the_party_aims_off_a_friend_when_the_foe_is_still_caught(self):
        p, warrior, caster = self.caster_party(ally_blood=1.0)
        foes = [[g['pos'], g['hp'], g] for g in p.foes()]
        worth, centre, caught, mates, me = caster.cast_plan(caster.pos, 2, foes)
        self.assertEqual((len(caught), mates, me), (1, [], False))

    # ---- Wild Magic (core-rules 6; Misfire, Glare and Echo read as any targeted action, ruled
    # 2026-12-14)
    def test_the_wild_magic_deck_is_the_authored_twelve_five_good_four_bad_three_both(self):
        self.assertEqual(len(party_sim.WILD_DECK), 12)
        turns = collections.Counter()
        for w in combat_sim.BASELINE['wildMagic']:
            turns[w['turn']] += w['copies']
        self.assertEqual((turns['good'], turns['bad'], turns['both']), (5, 4, 3))

    def test_with_nothing_temporary_the_party_fate_deck_draws_what_the_solo_one_does(self):
        for wilds in (0, 2):
            solo = combat_sim.FateDeck(random.Random(9), wilds=wilds)
            party = party_sim.PartyFate(random.Random(9), wilds=wilds)
            modes = [0, 1, -1, 0, 0] * 60
            self.assertEqual([solo.draw(m) for m in modes], [party.draw(m) for m in modes])

    def test_a_blessing_is_a_critical_that_leaves_when_drawn_and_not_before(self):
        f = party_sim.PartyFate(random.Random(2))
        f.add_temp('CRIT')
        f.reshuffle()
        self.assertEqual(f.cards.count('TCRIT'), 1)        # kept through a reshuffle
        f.cards = [0, 'TCRIT']
        self.assertEqual(f.draw(0), 'CRIT')
        self.assertEqual((f.temp, f.cards.count('TCRIT')), ([], 0))

    def test_a_misfire_lands_on_the_nearest_creature_and_that_may_be_a_friend(self):
        p, warrior, caster = self.caster_party()
        warrior.pos, warrior.hand = (3, 5), []            # beside the caster, and nothing to answer
        caster.surged(['Misfire'], 4, p.gobs[0]['pos'], 0, True, True, False, 0, None)
        self.assertEqual(p.gobs[0]['hp'], 5)
        self.assertEqual(warrior.hp, p.cfg.hp - (4 - p.cfg.armor))

    def test_a_misfired_heal_can_close_a_foes_wound(self):
        p, warrior, caster = self.caster_party()
        g = p.gobs[0]
        g['pos'], g['hp'] = (3, 5), 1
        caster.hp = 6
        caster.surged(['Misfire'], 4, caster.pos, 0, True, False, False, 0, None, heal=True)
        self.assertEqual((g['hp'], caster.hp), (5, 6))

    def test_glare_is_a_blast_2_that_catches_the_caster_at_no_armour(self):
        p, warrior, caster = self.caster_party(aimed=True)
        warrior.hand = []
        g = p.gobs[0]
        armour = party_sim.foe_armour(g)
        caster.surged(['Glare'], 2, (4, 5), 1, False, False, False, 0, None)
        self.assertEqual(g['hp'], 5 - max(0, 2 - armour))
        self.assertEqual(caster.hp, p.cfg.hp - 2)          # even an Aimed wand: whoever is in it
        self.assertEqual(warrior.hp, p.cfg.hp - (2 - p.cfg.armor))

    def test_echo_resolves_the_action_a_second_time(self):
        p, warrior, caster = self.caster_party()
        g = p.gobs[0]
        armour = party_sim.foe_armour(g)
        caster.surged(['Echo'], 2, g['pos'], 0, True, False, False, 0, None)
        self.assertEqual(g['hp'], 5 - 2 * max(0, 2 - armour))

    def test_a_veil_hides_you_to_the_end_of_your_next_turn(self):
        p, warrior, caster = self.caster_party()
        g = p.gobs[0]
        g['pos'] = (3, 5)                                  # nearer the caster than the warrior
        self.assertIs(p.target_of(g), caster)
        caster.in_turn = True
        caster.befall(['Veil'])
        self.assertIs(p.target_of(g), warrior)
        caster.end_turn()                                  # the turn it was drawn on
        self.assertIs(p.target_of(g), warrior)
        caster.end_turn()                                  # the next one
        self.assertIs(p.target_of(g), caster)

    # ---- combos (way-cards 1.6)
    def test_the_combo_pair_is_read_from_the_authored_cards(self):
        check, hammer = party_sim.CARDS['Shoulder Check'], party_sim.CARDS['Hammerblow']
        self.assertEqual((check[0], check[1], check[2]),
                         ([('strike', 0)], [('open', 'offBalance')], 'block'))
        self.assertEqual((hammer[0], hammer[1]),
                         ([('strikeob', 'offBalance', 2, False)], [('move', 1)]))

    def test_a_reader_strikes_harder_only_at_an_opened_foe(self):
        for opened, hp in ((False, 1), (True, 0)):
            p, h1, h2, h3 = self.party()
            g = p.gobs[0]
            h1.pos, g['pos'], p.gobs[1]['pos'] = (5, 5), (6, 5), (15, 9)
            if opened:
                g['conds'].append(dict(key='offBalance', by=h2.id, rnd=0))
            h1.play([('strikeob', 'offBalance', 2, False)], real=True)
            self.assertEqual(g['hp'], hp)          # 4, or 6 through a spear's 5 Health

    def test_an_opening_lasts_to_the_end_of_its_setters_next_turn(self):
        p, h1, h2, h3 = self.party()
        g = p.gobs[0]
        h1.pos, g['pos'], p.gobs[1]['pos'] = (5, 5), (6, 5), (15, 9)
        p.round = 1
        h1.play([('open', 'offBalance')], real=True)
        h1.end_turn()
        h2.end_turn()                               # someone else's turn does not touch it
        self.assertEqual([c['key'] for c in g['conds']], ['offBalance'])
        p.round = 2
        h1.end_turn()
        self.assertEqual(g['conds'], [])

    def test_a_caster_may_play_a_primary_alone_when_cards_have_a_price(self):
        for price, singles in ((0.0, False), (0.5, True)):
            p, warrior, caster = self.caster_party(caster_card_price=price)
            caster.hand = ['Open the Book', 'Back Away', 'Turn the Blow']
            caster.budget = 10
            self.assertEqual(any(len(played) == 1 for played, _ in caster.options()), singles)
            warrior.hand = ['Strike', 'Shield Up', 'Advance']
            self.assertFalse(any(len(played) == 1 for played, _ in warrior.options()))

    def test_importing_the_party_simulator_leaves_the_solo_grid_alone(self):
        self.assertEqual((combat_sim.GRID_W, combat_sim.GRID_H), (10, 8))


if __name__ == '__main__':
    unittest.main()
