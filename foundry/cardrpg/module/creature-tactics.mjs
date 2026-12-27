import { CARDRPG } from "./config.mjs";
import { allied, opposed } from "./sides.mjs";
import { freeStep, squaresBetween } from "./board.mjs";

/**
 * **The creature tactics that are a step or a decision.**  **[BUILT 2026-12-27]**
 *
 * core-rules 9 left *Skirmisher*, *Commander* and *Cowardly* to the GM because they are about where
 * a creature goes. Each is a rule about distance, and distance is a thing the board can measure:
 *
 *  - **Skirmisher**: after it Strikes, it steps 1 square to the free square furthest from enemies,
 *    if one is further than where it stands.
 *  - **Commander**: at the start of its turn, the ally nearest the enemy it is going for (the
 *    enemy nearest it) that is not already beside an enemy steps 1 square toward that enemy.
 *  - **Cowardly**: when half or more of its group is down, the survivors break, and each of their
 *    turns is a walk away from the nearest enemy at full speed instead of the intent.
 *
 * Every step is a real walk, so arrivals, traps, ground and held shots answer it. *Bodyguard* and
 * *Sniper* are reactions and live with the creature's reaction budget in resolve.mjs.
 */
export const FLEEING_FLAG = "fleeing";

const hasTactic = (actor, key) => (actor?.system?.tactics ?? []).includes(key);
const up = actor => (actor?.system?.health?.value ?? 0) > 0;
const tokenOf = actor => actor?.getActiveTokens?.()[0] ?? null;
const moveBlocked = actor => !!actor?.system?.blockedIcons?.has?.(CARDRPG.verbs.move?.icon);
const tacticName = key => globalThis.game?.i18n?.localize?.(CARDRPG.tactics?.[key] ?? key) ?? key;

function enemiesOf(actor) {
  return (canvas?.tokens?.placeables ?? []).filter(t => t.actor && up(t.actor) && opposed(t, actor));
}
/** How far a square, or a figure, stands from the nearest of these enemies. */
function gap(at, enemies) {
  return Math.min(...enemies.map(e => squaresBetween(at, e.document) ?? Infinity));
}
/** The one-square steps open from `at`, each with the score `rate` gives it. */
function steps(token, at, rate) {
  const size = canvas.grid.size;
  const doc = token.document;
  const from = { id: doc.id, x: at.x, y: at.y, width: doc.width, height: doc.height, parent: doc.parent };
  const out = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const sq = { x: at.x + dx * size, y: at.y + dy * size, width: doc.width, height: doc.height };
      if (freeStep(from, sq)) out.push({ ...sq, score: rate(sq) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
async function say(actor, html) {
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p>${html}</p></div>` });
}
const named = who => `<strong>${foundry.utils.escapeHTML(who.name)}</strong>`;

/** Skirmisher: after a Strike, a step back to the free square furthest from enemies. */
export async function skirmishStep(actor) {
  if (!hasTactic(actor, "skirmisher") || !up(actor) || moveBlocked(actor) || !canvas?.ready) return null;
  const token = tokenOf(actor);
  const enemies = enemiesOf(actor);
  if (!token || !enemies.length) return null;
  const here = gap(token.document, enemies);
  const [best] = steps(token, token.document, sq => gap(sq, enemies));
  if (!best || best.score <= here) return null;
  await token.document.update({ x: best.x, y: best.y });
  await say(actor, `${named(actor)} strikes and slips back a square (<em>${tacticName("skirmisher")}</em>).`);
  return best;
}

/** Commander: one ally, not yet engaged, steps toward the enemy the commander is going for. */
export async function commanderOrders(actor) {
  if (!hasTactic(actor, "commander") || !up(actor) || !canvas?.ready) return null;
  const me = tokenOf(actor);
  const enemies = enemiesOf(actor);
  if (!me || !enemies.length) return null;
  const foe = enemies.reduce((a, b) =>
    (squaresBetween(me.document, b.document) < squaresBetween(me.document, a.document) ? b : a));
  const ready = canvas.tokens.placeables.filter(t => t.actor && t.actor.id !== actor.id && t !== me
    && up(t.actor) && allied(t, actor) && !moveBlocked(t.actor)
    && !enemies.some(e => (squaresBetween(t.document, e.document) ?? 9) <= 1))
    .sort((a, b) => squaresBetween(a.document, foe.document) - squaresBetween(b.document, foe.document));
  for (const ally of ready) {
    const now = squaresBetween(ally.document, foe.document);
    const [best] = steps(ally, ally.document, sq => -(squaresBetween(sq, foe.document) ?? Infinity));
    if (!best || -best.score >= now) continue;
    await ally.document.update({ x: best.x, y: best.y });
    await say(actor, `${named(actor)} sends ${named(ally.actor)} a square toward ${named(foe.actor)} `
      + `(<em>${tacticName("commander")}</em>).`);
    return { ally: ally.actor, to: best };
  }
  return null;
}

/** Is this creature fleeing in the fight now running? */
export function fleeing(actor) {
  const mark = actor?.getFlag?.("cardrpg", FLEEING_FLAG);
  return !!mark && mark === (globalThis.game?.combat?.id ?? null);
}

/**
 * Cowardly is group morale: read whenever one of a kind goes down. The group is every creature of
 * that kind on the scene; when half or more of it is down, the Cowardly ones still up break.
 */
export async function checkMorale(actor) {
  const kind = actor?.type === "npc" ? actor.system.kind : null;
  const combat = globalThis.game?.combat;
  if (!kind || !combat?.started || !canvas?.ready) return [];
  const group = [...(canvas.scene?.tokens ?? [])].filter(t => t.actor?.type === "npc" && t.actor.system.kind === kind);
  if (group.length < 2 || !group.some(t => hasTactic(t.actor, "cowardly"))) return [];
  const down = group.filter(t => !up(t.actor)).length;
  if (down * 2 < group.length) return [];
  const runners = group.filter(t => up(t.actor) && hasTactic(t.actor, "cowardly") && !fleeing(t.actor));
  for (const t of runners) await t.actor.setFlag("cardrpg", FLEEING_FLAG, combat.id);
  if (runners.length) {
    await say(runners[0].actor, `${runners.map(t => named(t.actor)).join(", ")} `
      + `${runners.length > 1 ? "break and flee" : "breaks and flees"}: half their group is down `
      + `(<em>${tacticName("cowardly")}</em>). Their turns are spent running.`);
  }
  return runners.map(t => t.actor);
}

/** A fleeing creature's turn: away from the nearest enemy, as far as its speed carries it. */
export async function flee(actor) {
  if (!fleeing(actor) || !up(actor) || moveBlocked(actor) || !canvas?.ready) return null;
  const token = tokenOf(actor);
  const enemies = enemiesOf(actor);
  if (!token) return null;
  let at = { x: token.document.x, y: token.document.y, width: token.document.width, height: token.document.height };
  if (enemies.length) {
    for (let i = 0; i < Math.max(1, actor.system.speed ?? 3); i++) {
      const [best] = steps(token, at, sq => gap(sq, enemies));
      if (!best || best.score <= gap(at, enemies)) break;
      at = { ...at, x: best.x, y: best.y };
    }
  }
  if (at.x !== token.document.x || at.y !== token.document.y) await token.document.update({ x: at.x, y: at.y });
  await say(actor, `${named(actor)} runs instead of fighting (<em>${tacticName("cowardly")}</em>).`);
  return at;
}
