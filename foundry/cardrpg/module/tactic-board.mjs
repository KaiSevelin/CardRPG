/**
 * **The Tactics that change the board or the gear, at the moment they do it.**  **[BUILT 2026-12-30]**
 *
 * `tactic-rules.mjs` answers questions. These four act, each on a beat the engine already keeps:
 *
 * - **The Ground You Chose** (Trapmaker): the squares walked since your last turn began are
 *   difficult ground for your enemies. Laid as the figure moves, and again on the square it stands
 *   in when its turn begins; each piece goes at the start of its next turn, which is the clock
 *   `nextTurn` already keeps for ground (ground.mjs).
 * - **Roots** (Brendan): a square held for a whole round becomes difficult ground for your
 *   enemies, and a square forced movement cannot move you off, for the rest of the fight. Asked
 *   at the top of each round.
 * - **The Cup Passes** (The Purple): an enemy that ends its own move beside you is Dazed until the
 *   end of its turn. The condition is the mover's own, so it ticks off when that turn ends.
 * - **Nothing Is Scrap** (Engineer): when the fight ends, Corrode and Blunt come off your gear and
 *   an adjacent ally's.
 *
 * Every one of them says so in chat, because a consequence nobody can see is one nobody believes.
 */
import { allied, sideOf } from "./sides.mjs";
import { hasRule, ruleName, cupsPassed, squaresWalked } from "./tactic-rules.mjs";
import { layGround, zonesOn } from "./ground.mjs";
import { squaresBetween } from "./board.mjs";

const say = async (actor, html) => ChatMessage.create({
  speaker: ChatMessage.getSpeaker({ actor }), content: `<div class="cardrpg"><p>${html}</p></div>`
});

function combatantOf(combat, actor) {
  return combat?.combatants?.find(c => c.actor?.id === actor?.id || c.actor === actor) ?? null;
}

/** Lay the Trapmaker's trail over these squares, until the start of the Trapmaker's next turn. */
async function layTrail(actor, squares) {
  const combat = game.combat;
  const scene = canvas?.scene;
  const mine = combatantOf(combat, actor);
  if (!combat?.started || !scene || !mine || !squares.length) return null;
  return layGround(scene, {
    squares, effects: ["difficult"], until: combat.round + 1,
    nextTurn: { combatId: combat.id, combatantId: mine.id, round: combat.round, index: combat.turn },
    only: "enemies", owner: actor.id, ownerType: actor.type, ownerSide: sideOf(actor), by: actor.name,
    name: `${ruleName("trail")} (${actor.name})`
  });
}

/** A Trapmaker walked from one square to another: the walk is difficult ground for its enemies. */
export async function trailWalked(actor, from, to) {
  if (!hasRule(actor, "trail") || !from || !to) return null;
  return layTrail(actor, squaresWalked(from, to, canvas.grid.size));
}

/** A Trapmaker's turn has begun: the old trail has gone, and the square underfoot starts the new one. */
export async function trailAtTurnStart(actor) {
  if (!hasRule(actor, "trail")) return null;
  const doc = actor.getActiveTokens?.()[0]?.document;
  if (!doc) return null;
  const region = await layTrail(actor, squaresWalked(doc, doc, canvas.grid.size));
  /* Said once a fight, on the first turn it is laid: after that the map shows it. */
  if (!region || actor.getFlag("cardrpg", "trailSaid") === game.combat.id) return region;
  await actor.setFlag("cardrpg", "trailSaid", game.combat.id);
  await say(actor, `<strong>${actor.name}</strong>'s ground: every square walked from here `
    + `is difficult for their enemies until their next turn (<em>${ruleName("trail")}</em>).`);
  return region;
}

/**
 * The top of a round: a Brendan priest who held one square through the last round puts down roots.
 * **[RULED 2026-12-31]** A rooted square is difficult ground for the priest's enemies, and forced
 * movement never moves the priest off it (`heldInPlace`, through `grown`). It used to be high
 * ground for them too, and high ground only takes away cover from figures, which the engine never
 * traces: the half did nothing.
 */
export async function growRoots(combat, roundStarting) {
  if (!combat?.started || !canvas?.scene) return;
  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!hasRule(actor, "roots") || !((actor.system.health?.value ?? 0) > 0)) continue;
    const doc = actor.getActiveTokens?.()[0]?.document;
    if (!doc) continue;
    const was = actor.getFlag("cardrpg", "roots");
    const held = was?.combat === combat.id && was.round === roundStarting - 1
      && was.x === doc.x && was.y === doc.y
      && actor.getFlag("cardrpg", "path")?.moved !== `${combat.id}:${was.round}`;
    const grown = was?.combat === combat.id ? [...(was.grown ?? [])] : [];
    const fresh = held && !grown.some(at => at.x === doc.x && at.y === doc.y);
    if (fresh) grown.push({ x: doc.x, y: doc.y });
    await actor.setFlag("cardrpg", "roots", { combat: combat.id, round: roundStarting, x: doc.x, y: doc.y, grown });
    if (!held) continue;
    const already = zonesOn(canvas.scene).some(({ ground, region }) => ground.owner === actor.id
      && ground.name === "roots" && region.shapes?.some(s => s.x === doc.x && s.y === doc.y));
    if (already) continue;
    const squares = squaresWalked(doc, doc, canvas.grid.size);
    const common = { squares, until: null, owner: actor.id, ownerType: actor.type, ownerSide: sideOf(actor), by: actor.name };
    const region = await layGround(canvas.scene, { ...common, effects: ["difficult"], only: "enemies",
      name: `${ruleName("roots")} (${actor.name})` });
    if (region) await region.setFlag("cardrpg", "ground", { ...region.getFlag("cardrpg", "ground"), name: "roots" });
    await say(actor, `<strong>${actor.name}</strong> has held this square a whole round: for the rest of the `
      + `fight it is difficult ground for their enemies, and forced movement cannot move them off it `
      + `(<em>${ruleName("roots")}</em>).`);
  }
}

/** An enemy ended its own move beside a priest of the Purple: it is Dazed until its turn ends. */
export async function passCup(mover, square) {
  if (!game.combat?.started || !mover || !square) return;
  const { resolveCondition } = await import("./resolve.mjs");
  for (const priest of cupsPassed(mover, square)) {
    await say(priest, `<strong>${mover.name}</strong> comes to stand beside <strong>${priest.name}</strong> `
      + `and is Dazed until the end of its turn (<em>${ruleName("cupPasses")}</em>).`);
    await resolveCondition(priest, { step: { condition: "dazed", duration: 1 }, target: mover, creatorId: mover.id });
  }
}

/** The fight is over: an Engineer puts right what Corrode and Blunt took, theirs and an adjacent ally's. */
export async function repairAfterFight(combat) {
  for (const combatant of combat?.combatants ?? []) {
    const engineer = combatant.actor;
    if (!hasRule(engineer, "nothingIsScrap")) continue;
    const near = (canvas?.tokens?.placeables ?? []).map(t => t.actor)
      .filter(a => a && a !== engineer && allied(a, engineer) && squaresBetween(engineer, a) === 1);
    const fixed = [];
    for (const who of [engineer, ...new Set(near)]) {
      for (const item of who.items ?? []) {
        if (!item.system?.equipped) continue;
        const update = {};
        if ((item.system.corroded ?? 0) > 0) update["system.corroded"] = 0;
        if ((item.system.blunted ?? 0) > 0) update["system.blunted"] = 0;
        if (!Object.keys(update).length) continue;
        await item.update(update);
        fixed.push(`${who.name}'s ${item.name}`);
      }
    }
    if (fixed.length) await say(engineer, `<strong>${engineer.name}</strong> puts right ${fixed.join(", ")}, `
      + `with no check and no kit (<em>${ruleName("nothingIsScrap")}</em>).`);
  }
}
