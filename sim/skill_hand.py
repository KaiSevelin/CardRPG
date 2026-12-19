"""Enumerate legal single halves and matching pairs in a shared approach hand."""
import itertools
from fractions import Fraction
from math import comb

if __package__:
    from .content_baseline import BASELINE
else:
    from content_baseline import BASELINE

HAND = BASELINE['defaults']['skillHandSize']
APPROACHES = tuple(BASELINE['approaches'])


def load_deck():
    return [dict(card) for card in BASELINE['skills']]


def best_for(hand, approach):
    """Highest printed total from distinct copies, before modifiers and Fate."""
    def value(half):
        if half and (half.get("wild") or half["approach"] in (approach, "any")):
            return half["value"]
        return 0
    primary = [value(c) for c in hand]
    secondary = [value(c.get("support")) for c in hand]
    pairs = [p + s for i, p in enumerate(primary) for j, s in enumerate(secondary) if i != j]
    return max(primary + secondary + pairs, default=0) or None


def measure(deck, dead, hand_size=HAND):
    """Measure a hand conditioned on exactly `dead` slots already holding Doubt."""
    live = hand_size - dead
    total = comb(len(deck), live)
    reach = dict.fromkeys(APPROACHES, 0)
    shutouts = dict.fromkeys(APPROACHES, 0)
    for hand in itertools.combinations(deck, live):
        for approach in APPROACHES:
            b = best_for(hand, approach)
            if b is None:
                shutouts[approach] += 1
            else:
                reach[approach] += b
    return {approach: (Fraction(reach[approach], total), Fraction(shutouts[approach], total))
            for approach in APPROACHES}


def measure_fresh(deck, dead):
    """Measure a fresh hand after shuffling `dead` Doubt cards into the deck."""
    hand_size = min(HAND, len(deck) + dead)
    total = comb(len(deck) + dead, hand_size)
    outcomes = []
    for drawn in range(max(0, hand_size - len(deck)), min(dead, hand_size) + 1):
        weight = Fraction(comb(dead, drawn) * comb(len(deck), hand_size - drawn), total)
        outcomes.append((weight, measure(deck, drawn, hand_size)))
    return {approach: tuple(sum(weight * result[approach][i] for weight, result in outcomes)
                            for i in range(2)) for approach in APPROACHES}


def report(title, full, one, two):
    print(f"\n{title}\n")
    print("| approach | reach, 0 | reach, 1 | reach, 2 | shutout, 0 | shutout, 1 | shutout, 2 |")
    print("|---|---|---|---|---|---|---|")
    for approach in APPROACHES:
        r0, s0 = full[approach]
        r1, s1 = one[approach]
        r2, s2 = two[approach]
        print(f"| {approach} | {float(r0):.2f} | {float(r1):.2f} | {float(r2):.2f} "
              f"| {float(s0):.1%} | {float(s1):.1%} | {float(s2):.1%} |")

    def mean(result, index):
        return float(sum(result[a][index] for a in APPROACHES) / len(APPROACHES))

    r0, r1, r2 = (mean(result, 0) for result in (full, one, two))
    s0, s1, s2 = (mean(result, 1) for result in (full, one, two))
    print(f"\nmean reach    {r0:.3f} -> {r1:.3f} -> {r2:.3f}")
    print(f"mean shutout  {s0:.1%} -> {s1:.1%} -> {s2:.1%}")


def main():
    deck = load_deck()
    print(f"base skill deck: {len(deck)} cards, hand {HAND}")
    full = measure_fresh(deck, 0)
    report("Doubt cards shuffled into the deck", full, measure_fresh(deck, 1), measure_fresh(deck, 2))
    report("Doubt cards already in hand", full, measure(deck, 1), measure(deck, 2))
    print("\nReach counts an unavailable approach as zero for the average. "
          "A shutout alone does not permit improvising.")


if __name__ == "__main__":
    main()
