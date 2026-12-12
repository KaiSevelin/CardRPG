/**
 * **A prohibition is warned of, never blocked.**  **[RULED 2026-12-12]**
 *
 * leveling.md 3 left open how *you may not wear armour* is actually stopped: by the HUD, by the
 * rules, or not at all, in which case it is a text obligation after all. The ruling is the middle
 * of those. Where the engine can see the act, it lets it happen and says so at the table, naming
 * the Obedience broken; the GM decides what it costs. A prohibition the engine cannot see (*you
 * may not give ground*, *you hold one thing about every ally*) stays the sentence on the sheet.
 *
 * Two shapes, because the acts are two shapes:
 *
 * - **A standing breach** is a state: armour heavier than Leather, being Burdened, an action deck
 *   past twelve. It is announced **once, when it begins**, not on every update that leaves it true.
 * - **A breach at a moment** is an act by somebody else: an ally Healing, Interposing for or
 *   Shaking a condition off a priest of Vulpet. It is announced when it happens.
 */

/** Leather's armour, the heaviest the Eternal Spirit allows. */
const LEATHER = 1;

/** The most action cards the Eternal God allows in the deck. */
const GOD_DECK = 12;

const owns = (actor, id) => (actor?.system?.nodes ?? []).includes(id);

/**
 * Every standing Obedience this character is breaking right now, as `{ key, god, text }`.
 * Pure, so the validator and the probes can ask it without a hook.
 */
export function standingBreaches(actor) {
  if (actor?.type !== "character") return [];
  const out = [];
  if (owns(actor, "faith.eternalspirit")) {
    const god = "The Eternal Spirit";
    const heavy = actor.items.find(i => i.type === "item" && i.system.equipped
      && i.system.equippedSlot === "body" && (i.system.armor ?? 0) > LEATHER);
    if (heavy) out.push({ key: "spirit.armour", god, text: `wears ${heavy.name}, heavier than Leather` });
    const tier = actor.system.encumbrance;
    if (tier && tier !== "unburdened") out.push({ key: "spirit.burden", god, text: `is ${tier}` });
  }
  if (owns(actor, "faith.eternalgod")) {
    const size = actor.system.actionDeck?.size ?? 0;
    if (size > GOD_DECK) {
      out.push({ key: "god.deck", god: "The Eternal God",
        text: `carries ${size} action cards, more than ${GOD_DECK}` });
    }
  }
  return out;
}

/** What each character was already breaking, so a breach is announced when it starts. */
const known = new Map();

async function say(actor, breach) {
  const name = foundry.utils.escapeHTML(actor.name);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${name}</strong> ${foundry.utils.escapeHTML(breach.text)}: `
      + `that breaks the Obedience of <em>${foundry.utils.escapeHTML(breach.god)}</em>.</p></div>`
  });
}

/** Compare against what was known and announce what is new. The GM's client only. */
export async function watchObediences(actor) {
  if (!actor || actor.type !== "character") return;
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  const now = standingBreaches(actor);
  const before = known.get(actor.uuid) ?? new Set();
  known.set(actor.uuid, new Set(now.map(b => b.key)));
  for (const breach of now) if (!before.has(breach.key)) await say(actor, breach);
}

/**
 * **Help a priest of Vulpet may not accept.** Called where the help is resolved: a Heal, a Shake
 * and an Interpose, each by somebody other than the priest. It does not refuse the help: the ally
 * has already spent the card, and whether the god minds is the table's ruling.
 */
export async function noteHelp(helper, target, what) {
  if (!helper || !target || helper.id === target.id) return;
  if (!owns(target, "faith.vulpet")) return;
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  await say(target, { god: "Vulpet", text: `accepts ${what} from ${helper.name}` });
}

export function registerObedienceHooks() {
  const fromItem = item => item?.parent instanceof Actor ? item.parent : null;
  for (const hook of ["createItem", "updateItem", "deleteItem"]) {
    Hooks.on(hook, item => { watchObediences(fromItem(item)); });
  }
  Hooks.on("updateActor", actor => { watchObediences(actor); });
  /* The deck is read at the start of a fight, which is when a deck's size is a fact about play. */
  Hooks.on("combatStart", combat => {
    for (const combatant of combat.combatants) watchObediences(combatant.actor);
  });
}
