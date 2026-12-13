/**
 * **A minor god's pact: the terms, the question, and the price.**  **[RULED 2026-12-13]**
 *
 * *The Great Bargain* names one of the eight `MINOR_GODS`; the god lends its own bonus for the
 * three rounds of Imbued and takes its own price when the loan ends. Its own module because the
 * price is not damage: a Wound a god takes is a debt paid, and the resolvers' rule that damage
 * paths hand Wounds to harm resolution is about blows.
 */

import { applyHarm, resolveWound } from "./harm.mjs";
import { godsByName, resolveCondition, resolveTaint } from "./resolve.mjs";
import { MINOR_GODS } from "./content.mjs";

/**
 * **A pact's step: the god's bonus in place of the card's, and the god's name on the loan.**
 * **[RULED 2026-12-13]** Pure, so the terms can be checked without a world.
 */
export function pactStep(step, god) {
  if (!step?.pact || !god) return step;
  return { ...step, bonus: { ...god.lends }, pactGod: god.name };
}

/** **Which god?** Asked before the cast is paid for; null if the caster names nobody. */
export async function pickGod() {
  const chosen = await foundry.applications.api.DialogV2.wait({
    window: { title: "The Great Bargain: name the god" },
    content: `<div class="cardrpg"><p>Each lends its own strength for three rounds, and takes `
      + `its own price when it leaves.</p></div>`,
    buttons: MINOR_GODS.map(g => ({
      action: g.name,
      label: `${g.name} \u2014 ${g.lends.verb === "cast" ? "Casts" : "Strikes"} +${g.lends.value}; `
        + `takes ${g.price}`
    })),
    rejectClose: false
  });
  return godsByName().get(chosen) ?? null;
}

/**
 * **The god takes its price when the loan ends.**  **[RULED 2026-12-13]**
 *
 * Called when a pact's Imbued runs out on the clock and when the fight it was cast in ends. A
 * condition price needs a fight to last through, so one owed after the fight is over is not taken
 * -- the Taint, the Wound and the Health always are.
 */
export async function collectPact(actor, name, { fightOver = false } = {}) {
  const god = godsByName().get(name);
  if (!actor || !god?.takes) return null;
  const takes = god.takes;
  let text = god.price;
  if (takes.condition) {
    if (fightOver) text += " &mdash; but the fight is over, so there is nothing for it to last through";
    else await resolveCondition(actor, {
      step: { condition: takes.condition, duration: takes.duration ?? 1 },
      target: actor, creatorId: actor.id, announce: false
    });
  } else if (takes.taint) {
    await resolveTaint(actor, { amount: 1, target: actor, flavour: takes.taint, source: god.name,
      quiet: true });
  } else if (takes.wound) {
    await resolveWound(actor, { reason: `${god.name}'s price` });
  } else if (takes.health) {
    await applyHarm(actor, takes.health);
  }
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${foundry.utils.escapeHTML(god.name)}</strong> `
      + `leaves ${foundry.utils.escapeHTML(actor.name)}, and takes ${text}.</p></div>`
  });
  return god;
}
