/**
 * **How far you have Moved this turn.**  **[BUILT 2026-12-27]**
 *
 * Three cards read it: *Ranging Shot* is Aimed only if you stood still, *The Lance* has advantage
 * after Moving 2, and *The Long Silence* is played only by a figure that has not Moved. A Move is
 * counted as it is played, at the number it plays for (halved by Slowed or a load), because the
 * cards say *Move* and that is the verb the tray resolves; a token dragged by hand is the table's.
 *
 * The record is keyed by the fight and the turn, so it lapses on its own when the turn passes and
 * nothing has to clear it. Outside a fight nothing is counted and every figure has stood still.
 */
const FLAG = "moved";

function turnNow() {
  const combat = globalThis.game?.combat;
  if (!combat?.started) return null;
  return `${combat.id}:${combat.round}:${combat.turn}`;
}

/** Squares Moved this turn by this figure, 0 outside a fight. */
export function movedThisTurn(actor) {
  const key = turnNow();
  const record = actor?.getFlag?.("cardrpg", FLAG);
  return key && record?.turn === key ? Number(record.squares) || 0 : 0;
}

/** Add a played Move to this turn's record. */
export async function noteMoved(actor, squares) {
  const key = turnNow();
  if (!key || !actor?.setFlag || !(squares > 0)) return;
  await actor.setFlag("cardrpg", FLAG, { turn: key, squares: movedThisTurn(actor) + squares });
}
