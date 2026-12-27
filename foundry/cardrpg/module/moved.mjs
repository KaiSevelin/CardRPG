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
 *
 * **[2026-12-30] And two longer clocks beside it**, for the Tactics that ask a longer question:
 * *since the round began* (The Yellow's *Nobody Knows Where You Are*) and *since your last turn
 * began* (Asceticism's *The Still Point*). Both are kept on the same record, each with the key of
 * the span it counts, so a span that has passed reads as nought without anybody clearing it.
 */
const FLAG = "moved";
/** Where a figure has actually walked this turn, square by square (`notePath`). */
const PATH = "path";

function turnNow() {
  const combat = globalThis.game?.combat;
  if (!combat?.started) return null;
  return `${combat.id}:${combat.round}:${combat.turn}`;
}

function roundNow() {
  const combat = globalThis.game?.combat;
  if (!combat?.started) return null;
  return `${combat.id}:${combat.round}`;
}

/** Squares Moved this turn by this figure, 0 outside a fight. */
export function movedThisTurn(actor) {
  const key = turnNow();
  const record = actor?.getFlag?.("cardrpg", FLAG);
  return key && record?.turn === key ? Number(record.squares) || 0 : 0;
}

/** Squares Moved since the round began, 0 outside a fight. */
export function movedThisRound(actor) {
  const key = roundNow();
  const record = actor?.getFlag?.("cardrpg", FLAG);
  return key && record?.round === key ? Number(record.roundSquares) || 0 : 0;
}

/**
 * Squares Moved since this figure's own last turn began. Before its first turn of the fight that
 * is everything it has Moved in the fight, which is nothing unless a card moved it on purpose.
 */
export function movedSinceOwnTurn(actor) {
  const combat = globalThis.game?.combat;
  if (!combat?.started) return 0;
  const record = actor?.getFlag?.("cardrpg", FLAG);
  return record?.combat === combat.id ? Number(record.ownSquares) || 0 : 0;
}

/** Add a played Move to this turn's record, and to the round's and the own turn's. */
export async function noteMoved(actor, squares) {
  const key = turnNow();
  if (!key || !actor?.setFlag || !(squares > 0)) return;
  const combat = globalThis.game.combat;
  await actor.setFlag("cardrpg", FLAG, {
    turn: key, squares: movedThisTurn(actor) + squares,
    round: roundNow(), roundSquares: movedThisRound(actor) + squares,
    combat: combat.id, ownSquares: movedSinceOwnTurn(actor) + squares
  });
}

/** The figure's own turn has begun: the *since your last turn began* clock starts again. */
export async function noteOwnTurn(actor) {
  const combat = globalThis.game?.combat;
  if (!combat?.started || !actor?.setFlag) return;
  const record = actor.getFlag("cardrpg", FLAG) ?? {};
  await actor.setFlag("cardrpg", FLAG, { ...record, combat: combat.id, ownSquares: 0 });
}

/**
 * **The squares a figure has actually crossed this turn**, from the token moves themselves.
 * **[BUILT 2026-12-30]**
 *
 * A played Move is a number; *The Charge* asks for a **straight line** and *The Drum Does Not Stop*
 * for a move **toward** somebody, and a number knows neither. So every move a figure makes of its
 * own accord is noted here as where the turn's walking began, where it is now, how many squares
 * it has crossed, and whether every step so far ran the same way. A shove is not the figure
 * moving, and is not noted. `round` is noted for every move, a shove included, because *Roots*
 * asks whether the figure has been anywhere else at all.
 */
export async function notePath(actor, from, to, { forced = false } = {}) {
  const key = turnNow();
  if (!key || !actor?.setFlag || !from || !to) return;
  const size = globalThis.canvas?.grid?.size ?? 100;
  const was = actor.getFlag("cardrpg", PATH) ?? {};
  const record = { ...was, moved: roundNow() };
  if (!forced) {
    const fresh = was.turn !== key;
    const start = fresh ? { x: from.x, y: from.y } : was.start;
    const dx = Math.round((to.x - from.x) / size);
    const dy = Math.round((to.y - from.y) / size);
    const length = (fresh ? 0 : Number(was.length) || 0) + Math.max(Math.abs(dx), Math.abs(dy));
    const sx = Math.round((to.x - start.x) / size);
    const sy = Math.round((to.y - start.y) / size);
    /* Straight is the whole walk on one of the eight lines, and no longer than the line itself. */
    const pure = sx === 0 || sy === 0 || Math.abs(sx) === Math.abs(sy);
    const straight = pure && length === Math.max(Math.abs(sx), Math.abs(sy));
    Object.assign(record, { turn: key, start, last: { x: to.x, y: to.y }, length, straight });
  }
  await actor.setFlag("cardrpg", PATH, record);
}

/** This turn's walking: `{ start, last, length, straight }`, or null for a figure that stood still. */
export function pathThisTurn(actor) {
  const key = turnNow();
  const record = actor?.getFlag?.("cardrpg", PATH);
  return key && record?.turn === key ? record : null;
}

/** Whether the figure has been moved at all, on its own or by a shove, in the given round. */
export function movedInRound(actor, round) {
  const combat = globalThis.game?.combat;
  if (!combat) return false;
  return actor?.getFlag?.("cardrpg", PATH)?.moved === `${combat.id}:${round}`;
}
