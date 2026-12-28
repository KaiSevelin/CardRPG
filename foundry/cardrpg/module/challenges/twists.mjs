/**
 * **The twist decks: a staged Partial's Twist and a ritual's.**  **[CHANGED 2026-12-28]**
 *
 * `"scene"` is the GM's general deck and `"ritual"` the one whose failures are about the thing
 * being lifted. One card is drawn and whispered to the GM; what it costs is offered as an
 * **Apply** button (twist-costs.mjs) and never forced.
 */

import { cardName, move, moveTop, available } from "../decks.mjs";
import { twistCosts, costButtons } from "../twist-costs.mjs";
import { esc } from "../chat-result.mjs";

/** The two stacks of a twist deck, by which deck it is: a tag prefix, so a third deck is one word. */
function twistStacks(which = "scene") {
  const prefix = which === "ritual" ? "ritual-twist" : "twist";
  const find = tag => game.cards?.find(d => d.getFlag("cardrpg", "cardrpgContent") === tag) ?? null;
  return { deck: find(`${prefix}-deck`), discard: find(`${prefix}-discard`) };
}

/** The top card, reshuffling the discard back in first when the deck is empty. */
async function drawTwist(which) {
  const { deck, discard } = twistStacks(which);
  if (!deck || !discard) return null;
  if (!available(deck).length) {
    await move(discard, deck, available(discard).map(c => c.id));
    await deck.shuffle({ chatNotification: false });
  }
  const [card] = await moveTop(deck, discard, 1);
  return card ?? null;
}

/*
 * **A staged challenge's Twist, drawn by the GM after a Partial.** It changes no track: a staged
 * challenge counts failures, so Time is paid by the caller out of the allowance.
 */
// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function stageTwist(label, ctx = null) {
  const card = await drawTwist("scene");
  if (!card) return null;
  const drawn = { name: cardName(card), cost: card.system?.cost ?? "", ward: "",
    pressure: card.system?.pressure ?? 0, gives: !!card.system?.gives };
  await sayTwist([drawn], label, ctx ? twistCosts(drawn.name, ctx) : []);
  return drawn;
}

/** A ritual's Twist: a matching ward cancels it, and only an unblocked card offers its cost. */
// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function ritualMishap(work, label, ctx = null) {
  const card = await drawTwist("ritual");
  if (!card) return null;
  const { RITUAL_TWISTS } = await import("../content/harm.mjs");
  const name = cardName(card);
  const ward = card.system.ward || RITUAL_TWISTS.find(t => t.name === name)?.ward;
  const { spendWard } = await import("./recipe-rules.mjs");
  const { blocked, whole, remaining } = spendWard(work.wards, { ward });
  work.wards = remaining;
  await sayTwist([{ name, ward, cost: blocked ? (whole ? "Ward holds. Consequence prevented."
    : "Ward spent. Consequence prevented.") : card.system.cost }], label, !blocked && ctx ? twistCosts(name, ctx) : []);
  return { name, blocked };
}

function sayTwist(cards, label, costs = []) {
  const heading = label ? `<p class="cr-note">${esc(label)}</p>` : "";
  const body = cards.map(twist => `<p><strong>${esc(twist.name)}</strong>`
    + (twist.ward ? ` · Ward: ${esc(twist.ward)}` : "")
    + `${twist.pressure ? ` (−${twist.pressure} failure allowed)` : ""}`
    + `${twist.gives ? " &mdash; this one gives" : ""}<br>${esc(twist.cost)}</p>`).join("");
  const html = `<div class="cardrpg">${heading}${body}`;
  return ChatMessage.create({
    whisper: ChatMessage.getWhisperRecipients("GM"),
    content: html + costButtons(costs) + "</div>",
    ...(costs.length ? { flags: { cardrpg: { twist: { name: cards[0].name, html, costs } } } } : {})
  });
}
