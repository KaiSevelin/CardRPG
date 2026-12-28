/**
 * **The scene's obstacle and the twist decks.**  **[CHANGED 2026-12-27]**
 *
 * This module was the first skill-check system: a GM's call on the scene, a challenge with Progress
 * and Pressure tracks moved by a result stamped on a chat message, twist debts owed for a Partial or
 * a Fail, help asked of an ally and a Catch Breath inside a challenge. The staged challenge
 * (challenges/runtime.mjs) replaced every one of them, and when the first check engine went
 * (`resolveCheck`, 2026-12-27) nothing fed any of them: no call was set, no debt was owed, no
 * track moved. They went with it.
 *
 * What is left is what the staged challenge stands on:
 *  - the **obstacle flag** on the active scene, which holds the staged run (`readObstacle`,
 *    `writeObstacle`), read back from the flags of an older world the same way;
 *  - **`inTurn`**, the queue the active GM settles requests in, one at a time;
 *  - the **twist decks**: a staged Partial's Twist (`stageTwist`), a ritual's (`ritualMishap`), and
 *    a Burn Twist paid by the figure it was drawn for (`payTwistBurns`, `burnApproach`).
 */

import { burnRelief, takeBurnRelief } from "./once.mjs";
import { cardName, deckOf, move, moveTop, available, discardSkillCards } from "./decks.mjs";
import { twistCosts, costButtons } from "./twist-costs.mjs";

const OBSTACLE = "obstacle";

function idsOf(ids) {
  return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
}

export function readObstacle(scene) {
  const flag = name => scene?.getFlag?.("cardrpg", name);
  const obstacle = flag(OBSTACLE);
  if (obstacle?.version === 1) return obstacle;

  // Legacy IDs agree across clients before the active GM first writes an obstacle.
  const call = flag("call") ?? null;
  const challenge = flag("challenge") ?? null;
  const id = challenge?.id || call?.id || (call || challenge ? `legacy:${scene.id}` : null);
  const cast = idsOf(challenge ? challenge.who : call?.who);
  return { version: 1, id, cast, call, challenge };
}

export async function writeObstacle(scene, obstacle) {
  await scene.setFlag("cardrpg", OBSTACLE, obstacle);
  return obstacle;
}

/**
 * **The active GM settles requests one at a time**, so each one sees the scene flags the last one
 * wrote. A failed operation does not stop the work queued behind it.
 */
let bookkeeping = Promise.resolve();
export function inTurn(work) {
  const next = bookkeeping.then(work, work);
  bookkeeping = next.catch(() => {});
  return next;
}

/** The staged challenge on the scene, if one is running: the only kind there is. */
export function readChallenge(scene = game.scenes?.active) {
  const { challenge } = readObstacle(scene);
  return challenge?.mode === "staged" ? challenge : null;
}

/**
 * The two stacks of a twist deck, by which deck it is.
 *
 * `"scene"` is the GM's general deck and `"ritual"` the one whose failures are about the thing
 * being lifted (skill-rules 6). A **tag prefix** rather than two functions, because the only
 * difference between them is which pile is read -- and a second copy of this would be a second
 * place to remember when a third deck arrives.
 */
function twistStacks(which = "scene") {
  const prefix = which === "ritual" ? "ritual-twist" : "twist";
  const find = tag => game.cards?.find(d => d.getFlag("cardrpg", "cardrpgContent") === tag) ?? null;
  return { deck: find(`${prefix}-deck`), discard: find(`${prefix}-discard`) };
}

/*
 * **A staged challenge's Twist, drawn by the GM after a Partial.**  [BUILT 2026-12-25]
 *
 * The same scene deck the owed-twist row draws from, one card, whispered to the GM. It changes no
 * track: a staged challenge counts failures, not Pressure, so Time is the GM's to read. A Burn
 * card is paid by the lead (`payTwistBurns`), which the caller starts once the queue is free.
 */
// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function stageTwist(label, ctx = null) {
  const {deck,discard} = twistStacks("scene");
  if (!deck || !discard) return null;
  if (!available(deck).length) {
    await move(discard,deck,available(discard).map(c=>c.id));
    await deck.shuffle({chatNotification:false});
  }
  const [card] = await moveTop(deck,discard,1);
  if (!card) return null;
  const drawn = { name: cardName(card), cost: card.system?.cost ?? "", ward: "",
    pressure: card.system?.pressure ?? 0, gives: !!card.system?.gives, burn: card.system?.burn ?? 0 };
  /* [RULED 2026-12-28] What it costs is offered to the GM as a button (twist-costs.mjs). */
  await sayTwist([drawn], label, ctx ? twistCosts(drawn.name, ctx) : []);
  return drawn;
}
/** Pay a drawn Twist's Burn for these actors: each picks their own card. */
export function payTwistBurns(cards, actorIds) {
  return payBurns(cards, actorIds);
}

// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function ritualMishap(work, label, ctx = null) {
  const {deck,discard} = twistStacks("ritual");
  if (!deck || !discard) return null;
  if (!available(deck).length) {
    await move(discard,deck,available(discard).map(c=>c.id));
    await deck.shuffle({chatNotification:false});
  }
  const [card] = await moveTop(deck,discard,1);
  if (!card) return null;
  const { RITUAL_TWISTS } = await import("./content/harm.mjs");
  const name=cardName(card);
  const ward = card.system.ward || RITUAL_TWISTS.find(t=>t.name===name)?.ward;
  const {spendWard}=await import("./challenges/recipe-rules.mjs");
  const {blocked,whole,remaining}=spendWard(work.wards,{ward});
  work.wards=remaining;
  await sayTwist([{name,ward,cost:blocked ? (whole ? "Ward holds. Consequence prevented."
    : "Ward spent. Consequence prevented.") : card.system.cost}],label,!blocked && ctx ? twistCosts(name,ctx) : []);
  return {name,blocked};
}

/*
 * **[RULED 2026-12-25] A Burn Twist is paid, not narrated.**
 *
 * Whoever the Twist was drawn for discards one approach card of their own choice, and that slot
 * stays empty until the GM ends the scene or they rest (the hand refills to one fewer). The owner
 * picks on their own client; for a player who is not connected, or who closes the prompt, the GM
 * picks. A Doubt is never offered: shedding one would be a gift.
 */
async function pickBurn(actor, cards) {
  return foundry.applications.api.DialogV2.wait({
    window: { title: "Burn 1 · " + actor.name },
    content: `<div class="cardrpg"><p>A Burn Twist: discard one approach card. Its slot stays `
      + `empty until the scene ends.</p></div>`,
    buttons: cards.map(c => ({ action: c.id, label: cardName(c) })),
    modal: true, rejectClose: false
  });
}
const burnable = actor => (deckOf(actor, "skillHand")?.cards.contents ?? []).filter(c => c.type !== "doubt");
export async function burnApproach(actorId, count = 1) {
  const actor = game.actors?.get(actorId);
  if (!actor || !deckOf(actor, "skillHand")) return 0;
  /* [RULED 2026-12-27] Tinker's Thimble takes one card off the first Burn of a fight or scene. */
  const relief = burnRelief(actor, count);
  if (relief) { count -= relief; await takeBurnRelief(actor); }
  let paid = 0;
  for (let i = 0; i < count; i++) {
    const cards = burnable(actor);
    if (!cards.length) break;
    const owner = game.users?.find(u => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"));
    let id = null;
    if (owner) {
      try { id = await owner.query("cardrpg.burnApproach", { actor: actor.id }, { timeout: 120000 }); }
      catch { id = null; }
    }
    if (!cards.some(c => c.id === id)) id = await pickBurn(actor, cards);
    if (!cards.some(c => c.id === id)) id = cards[Math.floor(Math.random() * cards.length)].id;
    const name = cardName(cards.find(c => c.id === id));
    await discardSkillCards(actor, [id]);
    await actor.setFlag("cardrpg", "burnedSlots", (Number(actor.getFlag("cardrpg", "burnedSlots")) || 0) + 1);
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${foundry.utils.escapeHTML(actor.name)}</strong> burns `
        + `<em>${foundry.utils.escapeHTML(name)}</em>. The slot stays empty until the scene ends.</p></div>` });
    paid++;
  }
  return paid;
}
async function payBurns(cards, actorIds) {
  const owed = cards.reduce((n, c) => n + (Number(c?.burn) || 0), 0);
  if (!owed) return;
  for (const id of new Set(actorIds)) await burnApproach(id, owed);
}

function sayTwist(cards, label, costs = []) {
  const esc = foundry.utils.escapeHTML;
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

/* -------------------------------------------- */
/*  The one query a Burn needs                  */
/* -------------------------------------------- */

export function registerCheckHooks() {
  /* The owner's half of a Burn Twist: pick the card on the client that holds the hand. */
  if (globalThis.CONFIG?.queries) CONFIG.queries["cardrpg.burnApproach"] = async ({ actor: id }) => {
    const actor = game.actors?.get(id);
    if (!actor?.isOwner) return null;
    const cards = burnable(actor);
    return cards.length ? pickBurn(actor, cards) : null;
  };
}
