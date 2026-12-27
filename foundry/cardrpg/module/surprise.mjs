/**
 * **The surprise round.**  **[BUILT 2026-12-31]**
 *
 * core-rules 3, *Surprise*: when one side has clearly caught the other, the surprising side takes a
 * full round of turns before the caught side acts at all. It is the GM's call, so it is a choice on
 * the combat tracker (`flags.cardrpg.surprise`: "party" or "foe", the side that does the
 * surprising), and the engine does the rest:
 *
 *  - **A Scout acts first**, whichever side was caught (*Furthest Forward*), and that is the
 *    Scout's first-round lead spent.
 *  - **The surprising side** acts next, in the order it drew.
 *  - **A figure that cannot be surprised** -- *Already Seen*, the Helm of the Watchful, a Graven
 *    Eye -- acts after them even if its side was caught.
 *  - **Everyone else is caught**: no turn and no reaction in that round. From the second round
 *    the drawn order holds.
 *
 * Pure but for `caughtNow`, which reads the combat, so the order itself can be tested off the board.
 */

/** The surprise round's order, and who in it is caught. */
export function surpriseOrder(sorted, { leads = () => false, surprising = () => false, watchful = () => false } = {}) {
  const scouts = sorted.filter(c => leads(c));
  const rest = sorted.filter(c => !leads(c));
  const ambush = rest.filter(c => surprising(c));
  const awake = rest.filter(c => !surprising(c) && watchful(c));
  const caught = rest.filter(c => !surprising(c) && !watchful(c));
  return { order: [...scouts, ...ambush, ...awake, ...caught], caught: new Set(caught) };
}

/** Whether this figure was caught by the surprise and the surprise round is still going on. */
export function caughtNow(actor) {
  const combat = globalThis.game?.combat;
  if (!actor || !combat?.started || combat.round !== 1) return false;
  return (combat.combatants?.contents ?? [...(combat.combatants ?? [])])
    .some(c => c.getFlag?.("cardrpg", "caught") && c.actor && (c.actor === actor || c.actor.uuid === actor.uuid));
}
