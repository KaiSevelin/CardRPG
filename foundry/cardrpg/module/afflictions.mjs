/**
 * **What being Afflicted looks like, read off where the Taint came from.**  **[BUILT 2026-12-13]**
 *
 * core-rules 8 has said since it was written that Afflicted is *max Health -3, and the source adds
 * its own effect*, and held the list of effects open until the world existed. It does now, and
 * the list is six families -- the world's own sources of corruption -- each a **tell** you cannot
 * hide and a **standing**: who shuns you for it and who takes you for one of their own.
 *
 * **No new number, on purpose.** specializations.md said it before the list was written: a
 * necromancer is Afflicted at the third formula, and -3 is already a quarter of a 12-Health
 * character. An affliction that also cost a die would be the same price paid twice. What it costs
 * instead is a door, which is what a mark on you is for.
 *
 * **Which family is yours** is a count: every Taint card remembers what dealt it, and the family
 * holding the most of your cards names the affliction. A tie goes to the family listed first,
 * because a rule for ties has to give the same answer twice. A card nothing here recognises
 * counts for nobody; if none is recognised the GM names it, which is what the rule said before.
 *
 * Imports nothing, so the validator and the node tests read it as it is.
 */
export const AFFLICTIONS = [
  {
    key: "wasting", name: "The Wasting",
    comesFrom: "disease, poison brews and rot",
    tell: "grey skin and a cough that does not clear",
    standing: "an enclave that keeps a quarantine bars you at the gate, and a healer sees you first",
    sources: ["Poison", "The Purple", "The Rotted Edge"]
  },
  {
    key: "grave", name: "The Grave Cold",
    comesFrom: "necromancy",
    tell: "cold to the touch, and your breath does not fog",
    standing: "animals will not let you near them, and Aecht's priests call you kin",
    sources: ["Necromancy", "Aecht"]
  },
  {
    key: "dark", name: "Dark-Eyed",
    comesFrom: "the Underworld: its demons, the Queen of the Dark, the mole men's lanterns",
    tell: "your pupils stay wide and daylight hurts",
    standing: "what lives in the tunnels lets you pass, and a surface church watches you leave",
    sources: ["Demonology", "Queen of the Dark", "The Troll King", "Mole Man Priest", "Dark Lantern"]
  },
  {
    key: "blood", name: "Blood-Marked",
    comesFrom: "blood magic and the blood tax",
    tell: "a cut on you will not close cleanly",
    standing: "Parfebe's faithful know you on sight, and so does anyone in Hyrlock who collects",
    sources: ["Blood Magic", "Parfebe", "Blood-Tax Seal", "The Hungry Blade"]
  },
  {
    key: "soot", name: "Sooted",
    comesFrom: "Baal Fagor",
    tell: "ash in your sweat, and a smell of hot slag",
    standing: "the Soot Club takes you for one of theirs, whether or not you are",
    sources: ["Baal Fagor", "Token of the Soot Club"]
  },
  {
    key: "glamour", name: "Glamour-Struck",
    comesFrom: "goblin and elf glamour, and the dream drugs",
    tell: "the edges of things shimmer, and you answer people who did not speak",
    standing: "an elf sees it at once, and a Dancer of the Land Jelly treats you as already halfway in",
    sources: ["Glamour", "The Yellow", "The Land Jelly", "Goblin Shaman", "Goblin Fetish",
      "Dreamwort Tin"]
  }
];

/** What an affliction nobody recognises is called: the GM's, as the rule always said. */
export const UNNAMED_AFFLICTION = {
  key: "", name: "Afflicted", comesFrom: "",
  tell: "whatever the source leaves on you", standing: "the GM names it"
};

const BY_SOURCE = new Map(AFFLICTIONS.flatMap(a => a.sources.map(s => [s.toLowerCase(), a.key])));

/**
 * The family a name belongs to, or `""`. Several names may be offered -- a school before a
 * spell's own name, a dealer's name last -- and the first one recognised wins.
 */
export function afflictionKeyFor(...names) {
  for (const name of names) {
    const key = BY_SOURCE.get(String(name ?? "").trim().toLowerCase());
    if (key) return key;
  }
  return "";
}

/** The family by key, or the unnamed one. */
export function afflictionByKey(key) {
  return AFFLICTIONS.find(a => a.key === key) ?? UNNAMED_AFFLICTION;
}

/**
 * The affliction a pile of Taint cards adds up to. Each card is read for the family it was
 * stamped with, and a card from before the stamp is read by its source.
 */
export function afflictionOf(cards) {
  const counts = new Map();
  for (const card of cards ?? []) {
    const key = card?.system?.affliction || afflictionKeyFor(card?.system?.source);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best = null;
  for (const a of AFFLICTIONS) {
    const n = counts.get(a.key) ?? 0;
    if (n && (!best || n > best.n)) best = { a, n };
  }
  return best ? best.a : UNNAMED_AFFLICTION;
}

/** One sentence for the sheet and the chat. */
export function afflictionText(a) {
  return a.key
    ? `${a.name}: ${a.tell}. ${a.standing[0].toUpperCase()}${a.standing.slice(1)}.`
    : "The GM names what it does to you.";
}
