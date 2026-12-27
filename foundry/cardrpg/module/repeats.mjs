/**
 * **A step that comes round again until the fight ends.**  **[RULED 2026-12-29]**
 *
 * *Alone on the Road* heals at the cast and again at the start of each of the caster's turns for
 * the rest of the fight, and each of those waits on the same state the cast did: no ally within 2.
 * The cast books it on the caster under the fight's id, the turn start collects it, and the
 * fight's end clears it, so a booking left by a fight that was deleted rather than ended is
 * simply never read again.
 *
 * Every collection says so in chat, the heal through its own line and a turn it does nothing
 * through one of these, so the table sees the spell still working rather than a number moving.
 */
import { stateHolds, stateWords } from "./resolve.mjs";
import { handFree, resolveHandFreeStep } from "./steps.mjs";

export const REPEATS_FLAG = "repeats";

const esc = text => foundry.utils.escapeHTML(String(text ?? ""));

/** The repeats booked on this figure for this fight. */
export function repeatsOn(actor, combat = game.combat) {
  const list = actor?.getFlag?.("cardrpg", REPEATS_FLAG);
  return Array.isArray(list) && combat ? list.filter(r => r.combat === combat.id) : [];
}

/** Book a cast step that repeats. Only in a fight, and only a heal, which is all that repeats. */
export async function bookRepeat(actor, slate, step) {
  const combat = game.combat;
  /* [BUILT 2026-12-27] Any step that needs no hand repeats, through the door the tray uses
   * (steps.mjs); it was a heal and nothing else. */
  if (!actor?.setFlag || step?.repeats !== "turnStart" || !handFree(step) || !combat?.started) return false;
  const kept = repeatsOn(actor, combat).filter(r => r.name !== slate.name);
  await actor.setFlag("cardrpg", REPEATS_FLAG, [...kept,
    { name: slate.name, combat: combat.id, step: { ...step, repeats: "", whileState: "" },
      whileState: step.whileState ?? "" }]);
  const again = step.verb === "heal"
    ? `${esc(actor.name)} heals ${step.param ?? 0} again`
    : "it happens again";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${esc(slate.name)}</strong> keeps working: `
      + `${again} at the start of each of their turns until the fight ends.</p></div>`
  });
  return true;
}

/** Collect every repeat booked on this figure at the start of its turn. */
export async function runRepeats(actor, combat = game.combat) {
  let ran = 0;
  for (const r of repeatsOn(actor, combat)) {
    if (r.whileState && stateHolds(actor, r.whileState) === false) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="cardrpg"><p><strong>${esc(r.name)}</strong> heals nobody this turn: `
          + `it works only ${esc(stateWords(r.whileState).toLowerCase())}.</p></div>`
      });
      continue;
    }
    const step = r.step ?? { verb: "heal", param: r.heal ?? 0 };
    await resolveHandFreeStep(actor, step, { targets: [actor], source: { name: r.name }, chosen: true });
    ran++;
  }
  return ran;
}

/** The fight is over, and so is everything it booked. */
export async function endRepeats(actor) {
  if (actor?.getFlag?.("cardrpg", REPEATS_FLAG) !== undefined) await actor.unsetFlag("cardrpg", REPEATS_FLAG);
}
