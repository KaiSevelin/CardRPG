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
import { say as sayLine, esc } from "./chat-result.mjs";

/**
 * **A pact's step: the god's bonus in place of the card's, and the god's name on the loan.**
 * **[RULED 2026-12-13]** Pure, so the terms can be checked without a world.
 */
export function pactStep(step, god) {
  if (!step?.pact || !god) return step;
  return { ...step, bonus: { ...god.lends }, pactGod: god.name };
}

/**
 * **The favour written on the pact.**  **[BUILT 2026-12-30]**
 *
 * *The Small Pact* and *The Gathered Pact* grant what the pact says, and the pact is the player's
 * own writing (way-cards 3.4): `system.pacts` on the sheet, one *God: favour* per line. `one` asks
 * which pact is called on; `all` reads every one. What the favour does stays the GM's to rule --
 * this is the part that was nowhere: the words, said at the table when the spell is cast.
 */
export async function callPacts(actor, which = "one") {
  const pacts = (actor?.system?.pacts ?? []).filter(Boolean);
  if (!pacts.length) {
    await sayLine(actor, "calls on a pact, but none is written down. Write the god and its favour "
      + "under <strong>Pacts</strong> on the sheet.");
    return null;
  }
  let called = pacts;
  if (which === "one" && pacts.length > 1) {
    const chosen = await foundry.applications.api.DialogV2.wait({
      window: { title: "Which pact?" },
      content: `<div class="cardrpg"><p>Name the god, and it does what the pact says.</p></div>`,
      buttons: pacts.map((p, i) => ({ action: String(i), label: p })),
      rejectClose: false
    });
    if (chosen === null || chosen === undefined) return null;
    called = [pacts[Number(chosen)]];
  } else if (which === "one") called = [pacts[0]];
  await sayLine(actor, called.length === 1
    ? `calls on a pact: <strong>${esc(called[0])}</strong>.`
    : `calls on every pact at once: ${called.map(p => `<strong>${esc(p)}</strong>`).join("; ")}.`);
  return called;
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
  await sayLine(actor, `<strong>${foundry.utils.escapeHTML(god.name)}</strong> `
      + `leaves ${foundry.utils.escapeHTML(actor.name)}, and takes ${text}.`);
  return god;
}
