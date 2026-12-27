/**
 * **A check is settled in one place.**  **[BUILT 2026-12-27]**
 *
 * Four roads draw Fate for a check -- a staged attempt, a free check, an attempt with no card to
 * play, and a save the GM calls -- and each carried its own copy of what follows the draw. They had
 * drifted: the no-card attempt fired no `check` moment and offered no pact, the token's *does +2
 * reach?* was written three times, and only two of the four asked whether the figure could act at
 * all. A fifth copy, `resolveCheck`, scored a card model the approach cards replaced and had no
 * caller but the tests.
 *
 * So the sequence is here, once, in its order:
 *  1. **Refuse first.** A figure whose turn is gone -- Halted, Unconscious, a creature that drew a
 *     dead card -- makes no check (`cannotAct`, said through `refusesAction`). `requireCheck` is
 *     the same refusal for a road to ask before it spends anything.
 *  2. **Draw Fate** and read the verdict off the play and the difficulties.
 *  3. **Announce**, if the road has a line to post before the moment (the free check's totals).
 *  4. **The `check` moment** (triggers.mjs), for whatever an item does when its bearer checks.
 *  5. **A failure may be held to a bargain** (`answerCheck`): a pact turns it into a Partial.
 *  6. **Whether a token is offered**: a failure the bargain did not hold, a token in hand, and a +2
 *     that reaches a difficulty. *Offered* is decided here; how the road asks is its own -- the
 *     staged attempt waits on the tray, a save asks in its dialog -- because one is a published
 *     run and the other a question to a player who is already answering.
 *
 * A save is not an action and is not a check: it passes `action: false` and fires no moment and
 * takes no bargain, unless the GM called it as a check.
 */
import { CARDRPG } from "../config.mjs";
import { refusesAction, resolveFateCheck, answerCheck } from "../resolve.mjs";
import { runMoment } from "../triggers.mjs";
import { tokenReaches, verdict } from "./play.mjs";
import { requireRule } from "./rules.mjs";

/** The refusal, thrown, for a road to ask before it spends a card, a Focus or a stage's cost. */
export function requireCheck(actor) {
  requireRule(!refusesAction(actor, { what: "a check" }), "Cannot make a check.");
}

/**
 * Draw and settle one check. Returns `{ roll, result, held, token }`: the Fate draw, the verdict
 * (`critical`, `victory`, `fail` or `miss`; `null` when nothing is judged), the bargain that held a
 * failure, and the token's boost when one is offered (else 0).
 */
export async function settleCheck(actor, {
  play = { scores: {} }, targets = {}, score = 0, dc = 0, mode = 0, why = "",
  action = true, judged = true, moment = action, answerable = action, tokenable = true, announce = null
} = {}) {
  if (action) requireCheck(actor);
  const roll = await resolveFateCheck(actor, { score, dc, mode, why });
  const result = judged ? verdict(play, targets, roll) : null;
  if (announce) await announce(roll, result);
  if (moment) await runMoment(actor, "check", { targets: [actor] });
  const held = answerable && result === "fail" ? await answerCheck(actor) : null;
  const boost = CARDRPG.defaults.tokenBoost;
  const token = tokenable && result === "fail" && !held && (actor.system.rest?.tokens ?? 0) > 0
    && tokenReaches(play, targets, roll.swing, boost) ? boost : 0;
  return { roll, result, held, token };
}
