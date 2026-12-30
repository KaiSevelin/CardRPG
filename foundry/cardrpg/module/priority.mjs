/**
 * **Who a creature goes for.**  **[RULED 2026-12-30]**
 *
 * Every creature carries a target priority (core-rules 9): *Nearest*, *Weakest* (lowest Health),
 * *Caster* (anyone who Cast last round), *Last attacker* and *Leader* (the GM's choice). The sheet
 * showed it and the GM aimed every attack by hand. Four of the five read something public -- the
 * board, the Health track, the fight's own record -- so at the start of a creature's turn the
 * engine aims it for the GM and says who and why. The GM may aim elsewhere; *Leader* stays theirs.
 *
 * Two records feed it, kept on the figure for the fight that wrote them: when a figure last Cast,
 * and who last attacked a creature. Neither is written outside a fight.
 */
import { opposed } from "./sides.mjs";
import { squaresBetween } from "./board.mjs";
import { CARDRPG } from "./config.mjs";
import { say, esc } from "./chat-result.mjs";

export const CAST_FLAG = "castAt";
export const STRUCK_FLAG = "struckBy";

const fight = () => {
  const combat = globalThis.game?.combat;
  return combat?.started ? combat : null;
};
const up = actor => (actor?.system?.health?.value ?? 0) > 0;
const tokenIdOf = actor => actor?.token?.id ?? actor?.getActiveTokens?.(false, true)?.[0]?.id ?? null;

/** A figure has just Cast: what *Caster* reads. */
export async function noteCast(actor) {
  const combat = fight();
  if (!combat || !actor?.setFlag) return;
  const mark = actor.getFlag?.("cardrpg", CAST_FLAG);
  if (mark?.combat === combat.id && mark.round === combat.round) return;
  await actor.setFlag("cardrpg", CAST_FLAG, { combat: combat.id, round: combat.round });
}

/** A figure has just attacked these: what *Last attacker* reads, kept only where it is read. */
export async function noteStruck(actor, targets = []) {
  const combat = fight();
  const by = tokenIdOf(actor);
  if (!combat || !by) return;
  for (const target of targets) {
    if (!target?.setFlag || target.system?.targetPriority !== "lastAttacker" || !opposed(target, actor)) continue;
    const mark = target.getFlag?.("cardrpg", STRUCK_FLAG);
    if (mark?.combat === combat.id && mark.token === by) continue;
    await target.setFlag("cardrpg", STRUCK_FLAG, { combat: combat.id, token: by });
  }
}

/** Whether this figure Cast in the round before this one or in this one so far. */
function castLately(actor, combat) {
  const mark = actor?.getFlag?.("cardrpg", CAST_FLAG);
  return !!mark && mark.combat === combat.id && mark.round >= combat.round - 1;
}

/**
 * **The figure this creature's priority names, and why**, or `{ target: null, why }` when the
 * priority is the GM's or nobody fits. Ties go to the nearest, and a priority with nobody to read
 * (no Cast last round, nobody has struck it) falls back to the nearest and says so.
 */
export function priorityPick(actor, token) {
  const combat = fight();
  const key = actor?.system?.targetPriority ?? "nearest";
  const label = globalThis.game?.i18n?.localize?.(CARDRPG.targetPriorities?.[key] ?? key) ?? key;
  if (!combat || !token || !globalThis.canvas?.ready) return { target: null, key, label, why: "" };
  if (key === "leader") return { target: null, key, label, why: "the GM chooses" };
  const foes = canvas.tokens.placeables.filter(t => t.actor && t !== token && !t.document.hidden
    && up(t.actor) && opposed(t, actor)
    && !(t.actor.system?.activeConditions ?? []).some(c => c.key === "invisible"));
  if (!foes.length) return { target: null, key, label, why: "" };
  const away = t => squaresBetween(token.document, t.document) ?? Infinity;
  const nearestOf = list => list.reduce((a, b) => (away(b) < away(a) ? b : a));
  const nearest = nearestOf(foes);
  if (key === "weakest") {
    const low = Math.min(...foes.map(t => t.actor.system.health.value));
    return { target: nearestOf(foes.filter(t => t.actor.system.health.value === low)), key, label, why: "" };
  }
  if (key === "caster") {
    const casters = foes.filter(t => castLately(t.actor, combat));
    return casters.length ? { target: nearestOf(casters), key, label, why: "" }
      : { target: nearest, key, label, why: "nobody Cast last round, so the nearest" };
  }
  if (key === "lastAttacker") {
    const mark = actor.getFlag?.("cardrpg", STRUCK_FLAG);
    const last = mark?.combat === combat.id ? foes.find(t => t.id === mark.token) : null;
    return last ? { target: last, key, label, why: "" }
      : { target: nearest, key, label, why: "nobody has struck it, so the nearest" };
  }
  return { target: nearest, key, label, why: "" };
}

/**
 * **At the start of its turn, the creature is aimed.** The GM's own target is set to the pick,
 * so the tray plays the intent at it, and chat names it. Only on the GM client that runs turns.
 */
export async function aimByPriority(actor, token) {
  if (!globalThis.game?.user?.isGM) return null;
  const pick = priorityPick(actor, token);
  if (!pick.label || (!pick.target && !pick.why)) return null;
  if (pick.target) {
    for (const t of [...game.user.targets]) t.setTarget(false, { user: game.user, releaseOthers: false, groupSelection: true });
    pick.target.setTarget(true, { user: game.user, releaseOthers: true, groupSelection: false });
  }
  const aim = pick.target ? `goes for <strong>${esc(pick.target.name)}</strong>` : "goes for the leader";
  await say(actor, `<strong>${esc(actor.name)}</strong> ${aim} (<em>${esc(pick.label)}</em>`
    + `${pick.why ? `: ${esc(pick.why)}` : ""}).`);
  return pick;
}
