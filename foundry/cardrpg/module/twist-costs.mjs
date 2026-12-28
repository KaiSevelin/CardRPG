/**
 * **What a drawn Twist can do by itself, offered and never forced.**  **[RULED 2026-12-28]**
 *
 * A Twist's cost was whispered to the GM and applied by hand, so the ones that print a number --
 * two Health, a Mind Taint, a Doubt, a broken tool, disadvantage on the next check -- were the
 * table's to remember. Ruled: the engine offers each as an **Apply** button on the whisper, and
 * the GM still decides whether it happens. A cost that names a story (Noise, Arrival, It Answers)
 * has no button: there is nothing for the engine to do.
 *
 * `twistCosts` reads who a cost lands on when the card is drawn, so the button names them; the
 * random participant a Not Alone picks is picked once, then. `applyTwistCost` runs one button, on
 * the GM's client, once: the message records what was applied.
 */
import { deckOf } from "./decks.mjs";

/* Foundry's own escape where it is loaded; the same five characters where it is not (the suite). */
const esc = s => globalThis.foundry?.utils?.escapeHTML?.(String(s ?? ""))
  ?? String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const actorFor = id => globalThis.game?.actors?.get(id) ?? null;
const nameOf = id => actorFor(id)?.name ?? "Somebody";
/** What a Twist's two Health is, in both decks: a Hurt is lost, a Backlash ignores armour. */
export const TWIST_HARM = 2;
export const DEEPER = "Deeper (Ritual Twist)";

/**
 * The buttons a drawn Twist offers. `lead` is whoever made the attempt, `subject` a ritual's
 * subject, `who` everyone in the challenge, `items` the lead's items that helped the attempt and
 * `final` whether the working is over.
 */
export function twistCosts(name, { lead = "", subject = "", who = [], items = [], final = false, random = Math.random } = {}) {
  const hurt = (id, why) => ({ kind: "hurt", actor: id, label: nameOf(id) + " " + why });
  const doubt = id => ({ kind: "doubt", actor: id, label: nameOf(id) + " takes a Doubt" });
  const hits = id => actorFor(id)?.system?.health?.value !== undefined;
  switch (name) {
    case "Hurt": return lead ? [hurt(lead, "loses " + TWIST_HARM + " Health")] : [];
    case "Gear": {
      const owner = actorFor(lead);
      return items.map(id => owner?.items?.get(id)).filter(item => item && !item.system.broken)
        .map(item => ({ kind: "break", actor: lead, item: item.id, label: item.name + " breaks" }));
    }
    case "Backlash": {
      const id = subject && hits(subject) ? subject : lead;
      return id ? [hurt(id, "takes " + TWIST_HARM + " damage, ignoring armour")] : [];
    }
    case "Residue": {
      const id = subject && deckOf(actorFor(subject), "skillDiscard") ? subject : lead;
      return id ? [{ kind: "taint", actor: id, label: nameOf(id) + " gains 1 Mind Taint" }] : [];
    }
    case "Deeper": return lead ? [{ kind: "deeper", actor: lead, label: nameOf(lead) + " has disadvantage on their next check" }] : [];
    case "Not Alone": {
      const others = who.filter(id => id !== lead);
      const id = others.length ? others[Math.floor(random() * others.length)] : lead;
      return id ? [doubt(id)] : [];
    }
    case "Spoiled": return final && lead ? [doubt(lead)] : [];
    default: return [];
  }
}

/** The buttons, or what was applied, under a Twist's whisper. */
export function costButtons(costs = []) {
  if (!costs.length) return "";
  return '<p class="cr-twist-costs">' + costs.map((cost, i) => cost.applied
    ? '<span class="cr-note">Applied · ' + esc(cost.label) + "</span>"
    : '<button type="button" class="cr-twist-apply" data-cost="' + i + '">Apply · '
      + esc(cost.label) + "</button>").join(" ") + "</p>";
}

/** Do one cost. Returns a line for chat, or null when it could not land. */
async function perform(cost, source) {
  const actor = actorFor(cost.actor);
  if (!actor) return null;
  /* Loaded when a button is pressed, so the Twist draw (checks.mjs) stays light. */
  const { applyHarm } = await import("./harm.mjs");
  const { resolveTaint, resolveDoubt, setEdge } = await import("./resolve.mjs");
  switch (cost.kind) {
    case "hurt": await applyHarm(actor, TWIST_HARM); return cost.label;
    case "taint": return await resolveTaint(actor, { amount: 1, target: actor, flavour: "mind", source }) ? cost.label : null;
    case "doubt": return await resolveDoubt(actor, { amount: 1, target: actor, source }) ? cost.label : null;
    case "deeper": await setEdge(actor, -1, DEEPER); return cost.label;
    case "break": {
      const item = actor.items.get(cost.item);
      if (!item) return null;
      await item.update({ "system.broken": true });
      return cost.label + ": no bonus from it until it is repaired or replaced";
    }
  }
  return null;
}

/** Apply the cost a button names, once, from the GM's client. */
export async function applyTwistCost(message, index) {
  if (!game.user.isGM) return null;
  const twist = message?.getFlag("cardrpg", "twist");
  const costs = foundry.utils.deepClone(twist?.costs ?? []);
  const cost = costs[index];
  if (!cost || cost.applied) return null;
  const line = await perform(cost, twist.name);
  if (!line) {
    ui.notifications.warn("That cost cannot be applied now.");
    return null;
  }
  cost.applied = true;
  await message.update({ content: twist.html + costButtons(costs) + "</div>", "flags.cardrpg.twist.costs": costs });
  await ChatMessage.create({ content: '<div class="cardrpg"><p><strong>' + esc(twist.name)
    + "</strong> · " + esc(line) + ".</p></div>" });
  return cost;
}

/** One delegated listener for every Apply button, as the journal links have. */
export function registerTwistClicks() {
  document.addEventListener("click", event => {
    const button = event.target?.closest?.("button.cr-twist-apply");
    if (!button) return;
    event.preventDefault();
    const id = button.closest("[data-message-id]")?.dataset.messageId;
    applyTwistCost(game.messages.get(id), Number(button.dataset.cost))
      .catch(error => ui.notifications.warn(error.message));
  });
}
