/**
 * **Tuning a kind: harder or easier, and still itself.**  **[RULED 2027-01-02]**
 *
 * Pure, and no Foundry global, for the reason `monsters.mjs` has none: the suite asks these
 * questions rather than reading the answers, and the worth of a creature is arithmetic it can run.
 * `tune.mjs` is the table's half -- the dialog, the world's own tunings, making and re-making the
 * tuned kind -- and asks everything here.
 *
 * Four questions:
 * - **Which tunings a kind has**: every general one, its variants, its written tunings and the
 *   world's own (`tuningsFor`).
 * - **What is in its nature** (`latentFor`) and which additions are not (`outsideNature`). Nothing
 *   is refused for being outside it; the mark is the whole consequence.
 * - **Whether a name is free** (`nameProblem`): a tuning's name is new for its kind, a tuned kind's
 *   name is new among creatures.
 * - **What it is worth, in goblins** (`worthInGoblins`, `impact`): a quick reading, not a simulation.
 */
import { VARIANTS, TUNINGS, GENERAL_TUNINGS, LATENT, HUMAN_KINDS, ROSTER, INTENTS } from "./content.mjs";
import { deckFor, capsOf, intentKind } from "./monsters.mjs";
import { CATALOGUE } from "./catalogue.mjs";

/* -------------------------------------------- */
/*  Which tunings                               */
/* -------------------------------------------- */

/** The base a kind hangs off: itself, or the base whose variants include it. */
export function baseKindOf(kind = "") {
  for (const [base, list] of Object.entries(VARIANTS)) {
    if (list.some(v => v.kind === kind)) return { base, variant: list.find(v => v.kind === kind) };
  }
  return { base: kind, variant: null };
}

/** The roster's creature of this kind, if the roster has one. */
export function rosterBase(kind = "") {
  return ROSTER.find(r => r.system?.kind === kind) ?? null;
}

/**
 * Every tuning a kind may take, in the order the dialog lists them: the general three, then its
 * variants, then its written tunings, then the world's. Each is marked with where it came from.
 */
export function tuningsFor(kind, world = {}) {
  const mark = source => t => ({ ...t, source });
  return [
    ...GENERAL_TUNINGS.map(mark("general")),
    ...(VARIANTS[kind] ?? []).map(v => ({ direction: "boost", ...v, source: "variant" })),
    ...(TUNINGS[kind] ?? []).map(mark("written")),
    ...(world[kind] ?? []).map(mark("world"))
  ];
}

/* -------------------------------------------- */
/*  What is in its nature                       */
/* -------------------------------------------- */

/** The ordinary weapons, shields and armour anybody can pick up. */
export function ordinaryGear() {
  return CATALOGUE.filter(e => e.kind === "item" && e.source === "gear"
    && ["Weapon", "Shield", "Armour"].includes(e.definition?.kind)).map(e => e.definition.name);
}

const added = changes => (changes ?? []).filter(c => !c.startsWith("-")).map(c => c.replace(/^\+/, ""));

/**
 * **A kind's latent traits**: what its written list names, what its own variants and tunings add,
 * and what its base already has. People may also pick up any ordinary weapon, shield or armour.
 * The world's own tunings are NOT counted: a GM's wings on a guard do not make wings a guard's.
 * `{ tunings: false }` leaves out the written tunings too, which is how the suite holds them to
 * the list rather than letting each one vouch for itself.
 */
export function latentFor(kind, base = rosterBase(kind), { tunings = true } = {}) {
  const written = LATENT[kind] ?? {};
  const shipped = [...(VARIANTS[kind] ?? []), ...(tunings ? TUNINGS[kind] ?? [] : [])];
  const system = base?.system ?? {};
  const caps = new Set([...(written.caps ?? []), ...(system.capabilities ?? []),
    ...shipped.flatMap(t => added(t.caps))]);
  const tactics = new Set([...(written.tactics ?? []), ...(system.tactics ?? []),
    ...shipped.flatMap(t => added(t.tactics))]);
  const gear = new Set([...(written.gear ?? []), ...(base?.equipped ?? []),
    ...shipped.flatMap(t => [...(t.gear ?? []), ...added(t.gearEdit)]),
    ...(HUMAN_KINDS.includes(kind) ? ordinaryGear() : [])]);
  const signatures = new Set([...(written.signatures ?? []),
    ...(system.signature?.condition ? [system.signature.condition] : []),
    ...shipped.map(t => t.signature?.condition).filter(Boolean)]);
  return { caps, tactics, gear, signatures };
}

/**
 * **What these tunings add that is not in the kind's nature**, as `{ field, key }` pairs: a
 * capability, a tactic, a piece of gear or a signature condition. Taking away is never outside it.
 */
export function outsideNature(kind, tunings = [], base = rosterBase(kind), options = {}) {
  const latent = latentFor(kind, base, options);
  const out = [];
  const note = (field, key) => {
    if (!out.some(o => o.field === field && o.key === key)) out.push({ field, key });
  };
  for (const t of tunings) {
    for (const cap of added(t.caps)) if (!latent.caps.has(cap)) note("caps", cap);
    for (const tactic of added(t.tactics)) if (!latent.tactics.has(tactic)) note("tactics", tactic);
    for (const gear of [...(t.gear ?? []), ...added(t.gearEdit)]) if (!latent.gear.has(gear)) note("gear", gear);
    const sig = t.signature?.condition;
    if (sig && !latent.signatures.has(sig)) note("signature", sig);
  }
  return out;
}

/* -------------------------------------------- */
/*  Names                                       */
/* -------------------------------------------- */

const same = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

/**
 * **Why a name cannot be used, or null.** A tuning's name is new among the kind's tunings, general
 * ones included; a tuned kind's name is new among every creature, the roster's and the world's.
 * `keep` is the name the thing already has, which it may keep.
 */
export function nameProblem(name, { taken = [], keep = "", what = "name" } = {}) {
  const wanted = String(name ?? "").trim();
  if (!wanted) return `Give the ${what} a name.`;
  if (keep && same(wanted, keep)) return null;
  const clash = taken.find(t => same(t, wanted));
  return clash ? `${clash} is already used. Choose a ${what} nobody has.` : null;
}

/** A kind key from a name: lower case, words joined by hyphens. */
export function kindKey(base, name) {
  const slug = String(name ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base}--${slug || "tuned"}`;
}

/* -------------------------------------------- */
/*  What it is worth                            */
/* -------------------------------------------- */

/**
 * **The reading's constants, set against the four goblin fights the simulator measured.**
 *
 * The hero in those fights strikes with a sword (Strike 3) and a card's +1, against leather: so a
 * typical hero blow is **4** and typical hero armour **1**. The bestiary's encounters put 3, 4 and 5
 * spearmen at 99.4%, 93.2% and 75.9% and two spears with two bows at 64.6%, which reads as about
 * 5.6 goblins: each bow is worth about 1.8 of them. An archer has a spearman's Health and blow, so
 * the whole of that is reach -- it hits from the first round and is hit last -- and a creature that
 * strikes at range counts its damage **three** times over.
 *
 * The rest are judgement, not measurement, and the dialog says what it did not price rather than
 * guessing: a reaction beyond the first is worth a sixth more, a blow that puts on a condition is
 * worth one more point, and worn armour's Block counts half, since it answers only the first blow
 * of a round.
 */
export const WEIGH = {
  heroBlow: 4,
  heroArmour: 1,
  rangedUptime: 3,
  extraReaction: 1 / 6,
  conditionValue: 1,
  blockShare: 0.5
};

/** Capabilities whose worth is not in a blow, so the reading names them rather than pricing them. */
export const UNPRICED_CAPS = ["flight", "swim", "burrow", "stealth", "dormant", "commander", "summon",
  "transport", "mount", "shelter", "terrify", "enrage", "legs"];

/** Gear, by name, from the catalogue: what the reading needs of it. */
export function gearFromCatalogue(name) {
  for (const source of ["npcGear", "naturalWeapon", "gear"]) {
    const entry = CATALOGUE.find(e => e.kind === "item" && e.source === source && e.definition?.name === name);
    if (entry) return entry.definition;
  }
  return null;
}

/**
 * **What the reading needs to know about one creature**, from its data: `system`, and `equipped`
 * as gear names. `lookup` turns a name into the gear's definition, the catalogue's by default, so a
 * GM's own item can be read off the actor that carries it.
 */
export function profileOf(creature, lookup = gearFromCatalogue) {
  const system = creature.system ?? {};
  const gear = (creature.equipped ?? []).map(name => lookup(name)).filter(Boolean);
  const worn = gear.filter(g => g.slot && g.slot !== "hands" && (g.armor ?? 0) + (g.armorBlock ?? 0) > 0);
  const elite = !!system.elite;
  const base = Math.max(1, system.health?.base ?? 1);
  const strike = Math.max(0, ...gear.map(g => g.verbs?.strike?.value ?? 0));
  const cast = Math.max(0, ...gear.map(g => g.verbs?.cast?.value ?? 0));
  const caps = system.capabilities ?? [];
  return {
    health: elite ? Math.ceil(base * 1.5) : base,
    armour: Math.max(0, (system.armorBase ?? 0) + worn.reduce((n, g) => n + (g.armor ?? 0), 0) + (elite ? 1 : 0)),
    block: worn.reduce((n, g) => n + (g.armorBlock ?? 0), 0),
    reactions: 1 + (elite || system.boss ? 1 : 0),
    strike, cast,
    ranged: caps.includes("ranged") || caps.includes("spray"),
    deck: deckFor(caps, INTENTS, intentKind(system, VARIANTS), { signature: system.signature?.condition ?? "" }),
    caps: [...capsOf(caps, { signature: system.signature?.condition ?? "" })],
    tactics: system.tactics ?? [],
    signature: system.signature?.condition
      ? { condition: system.signature.condition, intensity: system.signature.intensity ?? 0,
        duration: system.signature.duration ?? 0 } : null
  };
}

/** What one intent card deals a typical hero, as the reading counts it. */
function cardDamage(card, profile) {
  let total = 0;
  for (const step of card.sequence ?? []) {
    const value = step.verb === "strike" ? profile.strike : step.verb === "cast" ? profile.cast : null;
    if (value !== null) {
      const mod = typeof step.mod === "number" ? step.mod : 0;
      const armour = step.ignoresArmour ? 0 : Math.max(0, WEIGH.heroArmour - (typeof step.ignores === "number" ? step.ignores : 0));
      total += Math.max(0, value + mod - armour);
    }
    if (step.condition || step.signature || (step.verb === "strike" && step.rage)) total += WEIGH.conditionValue;
  }
  /* A rider the text names and the table carries out -- Rattle's discard -- is worth a condition. */
  if (card.rider) total += WEIGH.conditionValue;
  return total;
}

/**
 * **A card the reading leaves out of the average**: one that neither strikes, casts, nor puts
 * anything on anybody else -- *Fade*, *Order*, *Call More*, *Go Under*, *Hold the Line*, *Take
 * Stock*. Its worth is real and not in a blow. Counted as a turn that deals nothing, it made every
 * capability that brings one read as a loss: a goblin taught to hide came out worth less than one
 * that could not, and a drilled beetle less than a wild one. Left out, the capability reads as no
 * change, and the hint names it under *not priced*.  [FIXED 2027-01-02]
 */
export function unpricedCard(card) {
  return !(card.sequence ?? []).some(step => step.verb === "strike" || step.verb === "cast"
    || step.signature || (step.condition && step.targets !== "self"));
}

/**
 * **Staying power, damage and weight** for one profile. Weight is the two multiplied, because a
 * wall that never hurts anybody is no threat and neither is a blade that dies to one blow.
 */
export function weigh(profile) {
  const stopped = profile.armour + profile.block * WEIGH.blockShare;
  const hits = profile.health / Math.max(1, WEIGH.heroBlow - stopped);
  const cards = profile.deck.filter(card => !unpricedCard(card))
    .flatMap(card => Array(card.copies ?? 1).fill(card));
  const perTurn = cards.length ? cards.reduce((n, card) => n + cardDamage(card, profile), 0) / cards.length : 0;
  const damage = perTurn * (profile.ranged ? WEIGH.rangedUptime : 1);
  const weight = hits * damage * (1 + WEIGH.extraReaction * (profile.reactions - 1));
  return { hits, damage, weight, stopped };
}

const GOBLIN_WEIGHT = () => weigh(profileOf(rosterBase("goblin"))).weight;

/**
 * **Worth, in goblins.** A group of goblins gains on both counts at once -- four of them deal four
 * times the damage and take four times the killing -- so four goblins are sixteen times one
 * goblin's weight, and a creature of weight sixteen fights like four. Hence the square root, and
 * hence worths that add up across an encounter.
 */
export function worthInGoblins(profile) {
  const gob = GOBLIN_WEIGHT();
  return gob > 0 ? Math.sqrt(weigh(profile).weight / gob) : 0;
}

const round1 = n => Math.round(n * 10) / 10;
const plain = n => String(round1(n)).replace(/\.0$/, "");

/** Within this much either way, the reading says *about the same*: it is good to a few percent. */
export const ABOUT_THE_SAME = 5;

/**
 * **The hint the dialog prints**: worth before and after, the change as a percentage, the one or
 * two reasons it moved, and what changed that the reading does not price.
 *
 * **[RULED 2027-01-02]** Four things it says rather than misread:
 * - a change inside `ABOUT_THE_SAME` percent reads *about the same*, because the bow fight the
 *   constants were set against reads 5.4 goblins where it measured 5.6;
 * - a change to the creature's own condition -- its strength or how long it lasts -- is named
 *   under *not priced*, since every condition counts the same;
 * - armour past what a starting hero's blow gets through is said, because the reading's hero
 *   always does at least one and armour beyond that point adds nothing to it;
 * - a creature that deals nothing itself, a Skaah, is said to, not read as no goblins at all.
 *
 * `label` turns a capability or tactic key into its name; the suite passes none and reads keys.
 */
export function impact(before, after, { label = key => key } = {}) {
  const a = weigh(before), b = weigh(after);
  const from = worthInGoblins(before), to = worthInGoblins(after);
  const percent = from > 0 ? Math.round((to / from - 1) * 100) : 0;
  const reasons = [];
  const hits = round1(b.hits - a.hits);
  if (hits) reasons.push(hits > 0 ? `lasts ${plain(hits)} more ${Math.abs(hits) === 1 ? "hit" : "hits"}`
    : `drops ${plain(-hits)} ${Math.abs(hits) === 1 ? "hit" : "hits"} sooner`);
  const damage = round1(b.damage - a.damage);
  if (damage) reasons.push(damage > 0 ? `deals ${plain(damage)} more a turn` : `deals ${plain(-damage)} less a turn`);
  const reactions = after.reactions - before.reactions;
  if (reactions) reasons.push(reactions > 0 ? "one more reaction" : "one reaction fewer");
  const floor = WEIGH.heroBlow - 1;
  if (b.stopped > a.stopped && b.stopped > floor) reasons.push("armour past what a starting hero gets through");

  const changed = (x, y) => [...x.filter(k => !y.includes(k)), ...y.filter(k => !x.includes(k))];
  const unpriced = [
    ...changed(before.caps, after.caps).filter(k => UNPRICED_CAPS.includes(k)),
    ...changed(before.tactics, after.tactics)
  ].map(label);
  if (JSON.stringify(before.signature ?? null) !== JSON.stringify(after.signature ?? null)) unpriced.push("its condition");
  const named = unpriced.filter((name, i, all) => all.indexOf(name) === i);
  const sign = percent > 0 ? "+" : "";
  const head = !a.damage && !b.damage ? "deals nothing itself, so it is not read in goblins"
    : Math.abs(percent) < ABOUT_THE_SAME ? `≈ ${plain(to)} goblins, about the same`
      : `≈ ${plain(from)} → ${plain(to)} goblins (${sign}${percent}%)`;
  const text = head + reasons.map(r => ` · ${r}`).join("")
    + (named.length ? ` · not priced: ${named.join(", ")}` : "");
  return { from, to, percent, reasons, unpriced: named, text };
}

/**
 * **What the tuned creature can no longer play**: `strike` or `cast`, where its base had an item
 * for it, its deck still calls for it, and the tuning took the last such item away. The dialog
 * warns, because a card with nothing to play it stops at *has no strike line* and wastes the turn.
 */
export function lostVerbs(before, after) {
  return ["strike", "cast"].filter(verb => before[verb] > 0 && !(after[verb] > 0)
    && after.deck.some(card => (card.sequence ?? []).some(step => step.verb === verb)));
}
