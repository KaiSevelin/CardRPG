/**
 * **The Whole Thread: the enemy's fight, laid out before it starts.**  **[BUILT 2026-12-27]**
 *
 * Divination's 5 printed *the GM shows the enemy's intent cards for the whole fight, in order*,
 * and an intent card is drawn at random (`moveRandom`), so there was no order to show: whatever
 * the GM read out, the next draw was free to disagree with it. So the thread is real here. Cast
 * before a fight, it marks the caster; when the next fight starts, every enemy action deck on the
 * field is given a fixed order, the caster's owners and the GM are whispered that order, and the
 * intent draw takes the cards in it. A deck that runs dry and is reshuffled is laid out again and
 * whispered again, because the thread is the whole fight and not its first pass through the deck.
 *
 * The order lives on the deck as a flag naming the fight it belongs to, so a later fight ignores
 * it without anything having to clean up.
 */
import { available, move } from "./decks.mjs";

export const THREAD_FLAG = "wholeThread";
const ORDER_FLAG = "threadOrder";

/** Take up the thread: the next fight this caster is in is shown to them. */
export async function takeUpThread(actor, source = null) {
  await actor.setFlag("cardrpg", THREAD_FLAG, true);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> takes up the thread`
      + `${source?.name ? ` with <em>${source.name}</em>` : ""}: when the next fight starts, `
      + "the enemy's intent cards are shown to them, in the order they will come.</p></div>"
  });
}

const shuffled = ids => {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const faceName = card => card?.faces?.[0]?.name ?? card?.name ?? "?";

/** Fix an order on this deck for this fight, and whisper it. */
async function layOrder(deck, { combat, whisper, kind }) {
  const order = shuffled(available(deck).map(c => c.id));
  try {
    await deck.setFlag("cardrpg", ORDER_FLAG, { combat: combat?.id ?? "", order, whisper, kind });
  } catch (e) {
    /* A player's client may not write a creature's deck; the draw then stays random. */
    return null;
  }
  const names = order.map(id => faceName(deck.cards.get(id)));
  await ChatMessage.create({
    whisper,
    content: `<div class="cardrpg"><p><strong>The Whole Thread</strong>: <strong>${kind}</strong> `
      + `will play, in order: ${names.map(n => `<em>${n}</em>`).join(" &rarr; ") || "nothing"}.</p></div>`
  });
  return order;
}

/**
 * At the start of a fight, before the first intent is drawn: every caster holding the thread
 * gives each enemy action deck its order. One order per deck, however many casters hold it, and
 * every one of them is told.
 */
export async function layThread(combat, deckOf) {
  const holders = combat.combatants.contents.map(c => c.actor)
    .filter(a => a?.type === "character" && a.getFlag?.("cardrpg", THREAD_FLAG));
  if (!holders.length) return 0;
  const owners = holders.flatMap(a => game.users.filter(u => !u.isGM && a.testUserPermission(u, "OWNER")))
    .map(u => u.id);
  const whisper = [...new Set(ChatMessage.getWhisperRecipients("GM").map(u => u.id).concat(owners))];
  const decks = new Map();
  for (const combatant of combat.combatants) {
    const npc = combatant.actor;
    if (npc?.type !== "npc") continue;
    const deck = deckOf(npc, "action");
    if (deck && !decks.has(deck.id)) decks.set(deck.id, { deck, kind: npc.system.kind || npc.name });
  }
  for (const { deck, kind } of decks.values()) await layOrder(deck, { combat, whisper, kind });
  for (const actor of holders) await actor.unsetFlag("cardrpg", THREAD_FLAG);
  return decks.size;
}

/**
 * **The next intent card, when the deck has a thread.** Null when it has none, and the draw is
 * random as it always was. An order with nothing left in it -- the deck was reshuffled, or a card
 * dealt in mid-fight is all that remains -- is laid out again and whispered again.
 */
export async function drawThreaded(deck, intent) {
  const laid = deck?.getFlag?.("cardrpg", ORDER_FLAG);
  if (!laid || laid.combat !== (game.combat?.id ?? "")) return null;
  const here = new Set(available(deck).map(c => c.id));
  if (!here.size) return null;
  let next = laid.order.find(id => here.has(id));
  if (!next) {
    const order = await layOrder(deck, { combat: game.combat, whisper: laid.whisper, kind: laid.kind });
    next = order?.find(id => here.has(id));
    if (!next) return null;
  }
  const [card] = await move(deck, intent, [next]);
  return card ?? null;
}
