import { APPROACHES, requireRule } from "./rules.mjs";

// A selection identifies a physical copy, one side, and the choice made for a Versatile side.
export function optionsFor(cards) {
  return cards.flatMap(card => {
    const data = card.system ?? card;
    return [data, data.support].flatMap((side, index) => {
      if (!side?.value || (!side.wild && !APPROACHES.includes(side.approach))) return [];
      return (side.wild ? APPROACHES : [side.approach]).map(approach => ({
        card: card.id, side: index, approach, value: side.value, benefit: side.benefit || "",
        title: card.name, versatile: !!side.wild
      }));
    });
  });
}

export function selectHalf(options, pick) {
  const match = options.find(h => h.card === pick?.card && h.side === pick.side && h.approach === pick.approach);
  requireRule(match, "That half is no longer available.");
  return match;
}

/*
 * `mode` is the stage's or the save's own advantage; `edge` is the claim the player made on the
 * tray (readEdge). Both go through the same two booleans as everything else, so a second
 * advantage is still one and advantage against disadvantage cancels.
 */
export function combine(parts, { ritual = 0, mode = 0, edge = 0, edgeWhy = "" } = {}) {
  requireRule(parts.length === 1 || parts.length === 2, "Play one or two cards.");
  const [a,b] = parts;
  if (b) {
    requireRule(a.side !== b.side, "Pair a primary with a secondary.");
    requireRule(a.owner !== b.owner || a.card !== b.card, "Use two different cards.");
  }
  const scores = {}, seen = new Set();
  let advantage = mode > 0 || edge > 0, disadvantage = mode < 0 || edge < 0;
  const benefits = new Set(parts.map(p=>p.benefit));
  // The reasons travel with the suggestion so the chat line can say what moved the draw.
  const reasons = new Set(mode ? ["circumstances"] : []);
  if (edge) reasons.add(edgeWhy || (edge > 0 ? "advantage claimed" : "disadvantage claimed"));
  // Where the disadvantage came from, so Steadfast can say what it removed.
  const against = new Set([...(mode < 0 ? ["circumstances"] : []),
    ...(edge < 0 ? [edgeWhy || "disadvantage claimed"] : [])]);
  for (const p of parts) {
    const key = p.owner + "/" + p.approach;
    const bonus = seen.has(key) ? 0 : (p.bonus ?? 0);
    seen.add(key);
    scores[p.approach] = (scores[p.approach] ?? ritual) + p.value + bonus;
    advantage ||= !!p.advantage || benefits.has("advantage");
    disadvantage ||= !!p.disadvantage;
    if (p.advantage || p.disadvantage) for (const r of p.reasons ?? []) reasons.add(r);
    if (p.disadvantage) for (const r of p.reasons ?? []) against.add(r);
  }
  if (benefits.has("advantage")) reasons.add("Advantage half");
  /*
   * **[RULED 2026-12-24] Steadfast removes every disadvantage, and says so.** It is the default
   * rather than a suggestion, and `steadied` names what it removed so the result can tell the GM
   * that disadvantage is unexpected on this play.
   */
  let steadied = [];
  if (benefits.has("steadfast") && disadvantage) {
    disadvantage = false; reasons.add("Steadfast"); steadied = [...against];
  }
  return { scores, mode: Number(advantage) - Number(disadvantage), decisive: benefits.has("decisive"),
    reasons: [...reasons], steadied };
}

/** The GM's hint when Steadfast removed a disadvantage, or "". */
export function steadfastNote(play) {
  if (!play?.steadied?.length) return "";
  return "Steadfast removed disadvantage (" + play.steadied.join(", ") + "). Disadvantage is unexpected here.";
}

export function routes(play, targets, swing = 0) {
  return Object.entries(play.scores).filter(([a])=>Number.isSafeInteger(targets[a]))
    .map(([approach,score])=>({approach,score,dc:targets[approach],total:score+swing}))
    .sort((a,b)=>(b.total-b.dc)-(a.total-a.dc));
}

// Whether a token's +boost lifts any route to its difficulty after this draw.
export function tokenReaches(play, targets, swing, boost) {
  return routes(play,targets,swing+boost).some(r=>r.total>=r.dc);
}

export function verdict(play, targets, fate) {
  if (fate.special === "miss") return "miss";
  if (fate.special === "crit") return "critical";
  return routes(play,targets,fate.swing).some(r=>r.total>=r.dc) ? "victory" : "fail";
}

export function chooseMonster(halves, targets, focus, canPay = false, mode = 0) {
  if (!halves.length || focus < 1) return [];
  function rank(parts) {
    const play = combine(parts,{mode});
    const best = routes(play,targets)[0];
    return { parts, margin: best ? best.score-best.dc : -Infinity, mode: play.mode,
      decisive: Number(canPay && play.decisive) };
  }
  const better = (x,y) => y.margin-x.margin || y.mode-x.mode || y.decisive-x.decisive;
  const single = halves.map(h=>rank([h])).sort(better)[0];
  if (single.margin >= 0 || focus < 2) return single.parts;
  const pairs = halves.filter(h=>!h.side).flatMap(a=>halves.filter(b=>b.side && a.card!==b.card)
    .map(b=>rank([a,b])));
  return [single,...pairs].sort(better)[0].parts;
}

/**
 * **The two halves a skill card can be played for**, as the tray prints them: the primary on the
 * card's face and the secondary on its support line. A Versatile half names no approach until it is
 * played, so it reads `any`.
 */
export function halvesOf(card) {
  const data = card.system ?? card;
  return [data, data.support].map((s, side) => {
    if (!s?.value || (!s.wild && !APPROACHES.includes(s.approach))) return null;
    return { side, approach: s.wild ? "any" : s.approach, wild: !!s.wild, value: s.value,
      benefit: s.benefit || "" };
  }).filter(Boolean);
}

/**
 * **Which approach a Versatile half takes when it is staged.** The other staged half's, so the two
 * add up; failing that the best known difficulty; failing that the first approach.
 */
export function versatileApproach(others = [], targets = null) {
  const named = others.find(o => APPROACHES.includes(o.approach));
  if (named) return named.approach;
  const known = Object.entries(targets ?? {}).filter(([a, n]) => APPROACHES.includes(a) && Number.isFinite(n))
    .sort((a, b) => a[1] - b[1]);
  return known[0]?.[0] ?? APPROACHES[0];
}

export const describe = h => (h.side ? "Secondary" : "Primary") + " · " + h.title + " · "
  + (h.versatile ? "Versatile → " : "") + h.approach + " " + h.value + (h.benefit ? " · " + h.benefit : "");
export const totals = (scores,swing=0) => Object.entries(scores).filter(([,n])=>Number.isFinite(n)).map(([a,n])=>a+" "+(n+swing)).join(" / ");

/**
 * **What was compared, said as the comparison**  [FIXED 2026-12-24]
 *
 * The result card printed every played score against every difficulty, `might 1 vs agility 3`, which
 * reads as Might measured against an Agility target. Only an approach the target takes is compared:
 * each one is its score, the draw and its difficulty, and a played approach the target does not
 * take is said not to count.
 */
export function scoreLine(play, targets = {}, swing = 0) {
  const sign = swing > 0 ? " + " + swing : swing < 0 ? " − " + -swing : "";
  const counted = routes(play, targets, swing)
    .map(r => r.approach + " " + r.score + (sign ? sign + " = " + r.total : "") + " vs " + r.dc);
  const idle = Object.entries(play.scores ?? {})
    .filter(([a, n]) => Number.isFinite(n) && !Number.isSafeInteger(targets?.[a])).map(([a, n]) => a + " " + n);
  if (!counted.length) return "Played " + (idle.join(" / ") || "nothing") + ", which does not count against "
    + totals(targets);
  return counted.join(" · ") + (idle.length ? " (" + idle.join(" / ") + " does not count)" : "");
}

export const modeName = n => n>0 ? "Advantage" : n<0 ? "Disadvantage" : "Normal";

/** The chat words for a draw: its mode, why, and whether the player overrode the suggestion. */
export function modeLine(mode, suggestion) {
  const why = suggestion.reasons?.length ? " ("+suggestion.reasons.join(", ")+")" : "";
  return modeName(mode) + (mode===suggestion.mode ? why
    : " · player override of suggested "+modeName(suggestion.mode)+why);
}
