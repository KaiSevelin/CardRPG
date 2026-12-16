/** Data-only rules. No chat hooks, actor writes, or ordinary-check result bands. */
export const APPROACHES = ["might", "agility", "shadow", "wits", "lore", "presence"];

// Use the same list on both sides of the GM query. Trade training still qualifies
// the tool, but in staged tests its player-invoked benefit is advantage.
const tagSkills = new Map(Object.entries({
  "smith-work":"Craftsmanship","armour and its repair":"Craftsmanship",weaving:"Craftsmanship",
  jewellery:"Artistry",tattooing:"Artistry",engraving:"Artistry",calligraphy:"Artistry",
  dance:"Performance",singing:"Performance",acting:"Performance",drumming:"Performance",
  "reading and writing":"Copy Recipe","copy recipe":"Copy Recipe","demonic lore":"Demonic Lore",
  craftsmanship:"Craftsmanship",artistry:"Artistry",performance:"Performance",scholarship:"Scholarship"
}));
export function stageSkills(learned = {},nodes=[]) {
  const trainings = [], tags = new Set();
  for (const name of learned.knowHow ?? []) tags.add(tagSkills.get(name.trim().toLowerCase()) ?? name);
  for (const name of learned.trainings ?? []) {
    const key = name.trim().toLowerCase();
    if (tagSkills.has(key)) tags.add(tagSkills.get(key));
    else if (key !== "ritual magic") trainings.push(name);
  }
  if (nodes.includes("background.guild")) tags.add("Craftsmanship");
  if (nodes.some(id=>["background.acolyte","mind.letters"].includes(id))) tags.add("Scholarship");
  return { trainings, tags: [...tags] };
}

export function requireRule(condition, message) {
  if (!condition) throw new Error(message);
}

export function validateChallenge(def) {
  requireRule(def.objective?.trim() && def.stages?.length, "Give the challenge an objective and at least one stage.");
  requireRule(def.unlimited || (Number.isSafeInteger(def.allowed) && def.allowed >= 0),
    "Choose a non-negative failure allowance or unlimited.");
  for (const [i, stage] of def.stages.entries()) {
    requireRule(stage.goal?.trim() && stage.deck && Number.isSafeInteger(stage.modifier),
      "Check the objective, deck and modifier for stage " + (i + 1) + ".");
  }
}

export function resistance(card, approach, modifier = 0) {
  requireRule(APPROACHES.includes(approach), "Choose a printed approach.");
  const dc = card.overrides?.[approach] ?? card.base;
  requireRule(Number.isSafeInteger(dc) && Number.isSafeInteger(modifier), "Invalid resistance.");
  return dc + modifier;
}

/** Only listed approaches are eligible for a save. Missing ratings on a played
 * card contribute zero. Use one Fate draw for all candidates, so the greatest
 * margin wins regardless of the face. Stable ties follow the printed order. */
export function bestApproach(difficulties, rating) {
  let best;
  for (const [approach, dc] of Object.entries(difficulties)) {
    if (!APPROACHES.includes(approach) || !Number.isSafeInteger(dc)) continue;
    const score = rating(approach);
    if (!Number.isFinite(score)) continue;
    if (!best || score - dc > best.score - best.dc) best = { approach, score, dc };
  }
  requireRule(best, "Choose at least one approach with a difficulty.");
  return best;
}

export function resultFor({ special, total, dc, tokens }) {
  if (special === "miss") return "miss";
  if (special === "crit") return "critical";
  if (total >= dc) return "victory";
  return tokens > 0 ? "choice" : "miss";
}

export function beginRun(def, id, who) {
  validateChallenge(def);
  requireRule(who.length > 0, "Select at least one participant.");
  return {
    mode: "staged", ritual: !!def.ritual, id, who: [...new Set(who)], revision: 0,
    note: def.objective, consequence: def.consequence, allowed: def.unlimited ? null : def.allowed,
    stages: def.stages.map(({ goal, modifier, label }) => ({ goal, modifier, label })),
    stage: 0, round: 1, acted: [], failures: 0, won: false, lost: false,
    pending: null, last: null
  };
}

export function canAct(run, id) {
  return !run.won && !run.lost && !run.pending && run.who.includes(id) && !run.acted.includes(id);
}

export function spendActions(run, ids) {
  requireRule(new Set(ids).size === ids.length && ids.every(id => canAct(run, id)),
    "That character cannot act now.");
  const acted = [...run.acted, ...ids];
  return acted.length === run.who.length
    ? { ...run, acted: [], round: run.round + 1 }
    : { ...run, acted };
}

export function settle(run, test, outcome) {
  requireRule(!run.won && !run.lost, "The challenge has ended.");
  requireRule(["critical", "victory", "partial", "miss", "bypass"].includes(outcome), "Unresolved test.");
  requireRule(test.special !== "miss" || outcome === "miss", "A Fate Miss always fails.");
  const missed = outcome === "miss";
  const failures = run.allowed === null ? 0 : run.failures + Number(missed);
  const stage = run.stage + Number(!missed && !test.prepare);
  return {
    ...run, pending: null, failures, stage, last: { ...test, outcome },
    won: stage === run.stages.length, lost: run.allowed !== null && failures > run.allowed
  };
}

/** A run uses one bag per distinct UUID. Only the GM sees the undealt cards. */
export function drawOpposition(pile, random = Math.random) {
  requireRule(pile.cards.length, "Empty Challenge deck.");
  if (!pile.remaining.length) pile.remaining = pile.cards.map((_, i) => i);
  const [index] = pile.remaining.splice(Math.floor(random() * pile.remaining.length), 1);
  return pile.cards[index];
}

export function sameTurn(run, request) {
  return !!run && run.id === request.run && run.revision === request.revision;
}
