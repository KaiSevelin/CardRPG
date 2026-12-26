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
 * - **A standing breach** is a state: body armour that is not light, being Burdened, an action deck
 *   past twelve. It is announced **once, when it begins**, not on every update that leaves it true.
 * - **A breach at a moment** is an act by somebody else: an ally Healing, Interposing for or
 *   Shaking a condition off a priest of Vulpet. It is announced when it happens.
 *
 * **Each is read off the vow's slate, not the node.**  **[RULED 2026-12-27]** The Obedience is a
 * feature slate carrying a `rule` (`projectedSlatesOf`), so the warning names the slate the player
 * can read on their sheet.
 */
import { ruleSlate } from "./rule-slates.mjs";

/**
 * **Light body armour, the only class the Eternal Spirit allows.**  **[RULED 2026-12-28]**
 *
 * The vow said *no armour heavier than Leather* and the engine read body armour above Armour 1, so
 * a helm was allowed and *heavier* meant two things. Body armour has a class now. A piece made
 * before it had one -- a world's own copy of Leather Armor, say -- is read by its Armour, the way
 * the vow was read before, so no old priest wakes up in breach of a word that was not there.
 */
const LEATHER = 1;
export const lightBodyArmour = item => {
  const tags = item?.system?.tags;
  const has = tag => !!(tags?.has?.(tag) ?? (Array.isArray(tags) && tags.includes(tag)));
  if (has("light")) return true;
  if (has("medium") || has("heavy")) return false;
  return (item?.system?.armor ?? 0) <= LEATHER;
};

/** The most action cards the Eternal God allows in the deck. */
const GOD_DECK = 12;


/**
 * Every standing Obedience this character is breaking right now, as `{ key, god, text }`.
 * Pure, so the validator and the probes can ask it without a hook.
 */
export function standingBreaches(actor) {
  if (actor?.type !== "character") return [];
  const out = [];
  const spirit = ruleSlate(actor, "unburdenedVow");
  if (spirit) {
    const god = spirit.name;
    const heavy = actor.items.find(i => i.type === "item" && i.system.equipped
      && i.system.equippedSlot === "body" && (i.system.armor ?? 0) > 0 && !lightBodyArmour(i));
    if (heavy) out.push({ key: "spirit.armour", god, text: `wears ${heavy.name}, which is not light armour` });
    const tier = actor.system.encumbrance;
    if (tier && tier !== "unburdened") out.push({ key: "spirit.burden", god, text: `is ${tier}` });
  }
  const vow = ruleSlate(actor, "deckVow");
  if (vow) {
    const size = actor.system.actionDeck?.size ?? 0;
    if (size > GOD_DECK) {
      out.push({ key: "god.deck", god: vow.name,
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
      + `that breaks <em>${foundry.utils.escapeHTML(breach.god)}</em>.</p></div>`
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
  const vow = ruleSlate(target, "refusesHelp");
  if (!vow) return;
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  await say(target, { god: vow.name, text: `accepts ${what} from ${helper.name}` });
}

/**
 * **Fagar's trick works once.**  **[RULED 2026-12-27]** A priest who prepared a miracle twice may
 * cast the second copy, and the table hears it breaks the Obedience. The slate remembers the fight
 * it was last cast in, so a second copy in a later fight is no breach.
 */
export async function noteRecast(actor, slate) {
  const vow = ruleSlate(actor, "oneCastPerFight");
  const fight = globalThis.game?.combat;
  if (!vow || !fight?.started || slate?.system?.kind !== "miracle") return false;
  if (slate.getFlag?.("cardrpg", "castInFight") !== fight.id) {
    await slate.setFlag?.("cardrpg", "castInFight", fight.id);
    return false;
  }
  await say(actor, { god: vow.name, text: `casts ${slate.name} a second time this fight` });
  return true;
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
