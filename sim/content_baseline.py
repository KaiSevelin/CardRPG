"""Read Foundry's exported baseline and translate card data into simulator operations."""

import json
from pathlib import Path


def load_baseline():
    path = Path(__file__).with_name('baseline.json')
    with path.open(encoding='utf-8') as source:
        data = json.load(source)
    if data['version'] != 1:
        raise ValueError(f'Unsupported simulation baseline version {data["version"]}')
    return data


BASELINE = load_baseline()


def action_step(step):
    """Project a printed step onto the operations the solo simulator implements."""
    verb = step.get('verb')
    mod = step.get('mod') or 0
    param = step.get('param')
    if verb == 'strike':
        piercing = step.get('ignores')
        return ('strike', mod, piercing) if piercing else ('strike', mod)
    if verb == 'cast':
        return ('cast', mod, step.get('range') or 0,
                (step.get('requires') or {}).get('tag') == 'arcane')
    if verb in ('move', 'block', 'heal', 'shake'):
        return ('blockn' if verb == 'block' else verb, param if param is not None else 1)
    if verb in ('defend', 'ready', 'use'):
        return (verb,)
    if not verb and step.get('condition') == 'compelled':
        # A solo encounter has no alternate ally for the victim to attack.
        return ('taunt',)
    return ('inert', verb)


def action_card(card):
    return ([action_step(step) for step in card.get('primary', ())],
            [action_step(step) for step in card.get('secondary', ())],
            card.get('reaction'), card.get('copies', 1))


def card_costs(card):
    costs = card.get('costs') or {}
    spent, strain = '', {}
    for half, key in (('P', 'primary'), ('S', 'secondary')):
        cost = costs.get(key) or {}
        if cost.get('spent'):
            spent += half
        if cost.get('strain'):
            strain[half] = cost['strain']
    return spent, strain
