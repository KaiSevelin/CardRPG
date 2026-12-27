/**
 * **Whether a figure can act, and if not, why.**  **[BUILT 2026-12-27]**
 *
 * `refusesAction` (resolve.mjs) has always been the rule: Halted or Unconscious take the whole
 * turn, Dazed the secondary half, and a creature that drew a dead card as its intent has no turn
 * either. But it warns, and a check that only greys a button or drops a request must not shout, so
 * the ally helper, the opening item, a region's use, a creature's own Move through a square, the
 * control spells, the light toggle and the tray's Stabilize each read `system.noTurn` for
 * themselves -- seven copies of half the rule, none of which knew about a dead intent.
 *
 * So the question is asked here, quietly, and answered with the reason; `refusesAction` warns on
 * top of it. Nothing else reads `noTurn` (the validator holds that).
 *
 * Returns `null` when the figure can act, or `{ why, condition, card }`:
 *  - `why: "turn"`, the whole turn is gone, `condition` naming the condition that took it.
 *  - `why: "secondary"`, only the secondary half is gone (asked with `half: "secondary"`).
 *  - `why: "deadIntent"`, a creature whose intent is a dead card, `card` being the card.
 */
import { CARDRPG } from "./config.mjs";
import { deadIntent } from "./decks/stacks.mjs";

export function cannotAct(actor, { half = null } = {}) {
  const system = actor?.system;
  if (!system) return null;
  /* Which condition to blame, read off the flag rather than a name: Unconscious stops a turn too,
   * and a message hard-coded to Halted would lie about it. */
  const blame = flag => (system.activeConditions ?? [])
    .map(c => c.key).find(key => CARDRPG.conditions[key]?.[flag]) ?? null;
  if (system.noTurn) return { why: "turn", condition: blame("blocksTurn"), card: null };
  if (half === "secondary" && system.noSecondary) {
    return { why: "secondary", condition: blame("blocksSecondary"), card: null };
  }
  const card = deadIntent(actor);
  if (card) return { why: "deadIntent", condition: null, card };
  return null;
}
