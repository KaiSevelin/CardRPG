/**
 * **The Tactics that change the board or the gear, at the moment they do it.**  **[BUILT 2026-12-30]**
 *
 * `tactic-rules.mjs` answers questions. These two act, each on a beat the engine already keeps:
 *
 * - **Roots** (Brendan): a square held for a whole round becomes difficult ground for your
 *   enemies, and a square forced movement cannot move you off, for the rest of the fight. Asked
 *   at the top of each round.
 * - **Nothing Is Scrap** (Engineer): when the fight ends, Corrode and Blunt come off your gear and
 *   an adjacent ally's.
 *
 * - **[BUILT 2026-12-31] The Tide Comes In**, **The Call** and **Already Seen**: a choice at the
 *   top of each round, asked of whoever holds them (tactic-asks.mjs). The Call is answered when an
 *   ally ends a walk on the square (`answerCall`).
 * - **The House Helps**: a scene marked indoors, and the doors told at the start of a fight.
 *
 * Every one of them says so in chat, because a consequence nobody can see is one nobody believes.
 */
import { allied, sideOf } from "./sides.mjs";
import { hasRule, ruleName, squaresWalked } from "./tactic-rules.mjs";
import { layGround, zonesOn } from "./ground.mjs";
import { squaresBetween, freeStep } from "./board.mjs";
import { askOwner } from "./tactic-asks.mjs";
import { say } from "./chat-result.mjs";
import { hasRule as holdsSlate } from "./rule-slates.mjs";
import { SHADE_SIGNATURES } from "./content.mjs";
import { CARDRPG } from "./config.mjs";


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

/*
 * ---- The Tactics that are a choice at the top of a round ----  [BUILT 2026-12-31]
 */
const alive = actor => (actor?.system?.health?.value ?? 0) > 0;
const figureOf = combatant => combatant?.token ?? combatant?.actor;
let asking = Promise.resolve();

/**
 * The top of a round: *The Tide Comes In*, *The Call* and *Already Seen* ask whoever holds them, in
 * the order of play. Queued rather than awaited by the round: a question waits on a player, and the
 * round does not. A figure caught by a surprise acts in nothing that round.
 */
export function roundStartTactics(combat, round) {
  asking = asking.then(() => askAtRoundStart(combat, round))
    .catch(err => console.error("Card RPG | a round-start Tactic failed", err));
  return asking;
}

async function askAtRoundStart(combat, round) {
  if (!combat || !globalThis.game?.combats?.has?.(combat.id)) return;
  for (const combatant of [...(combat.turns ?? [])]) {
    const actor = combatant.actor;
    if (!actor || !alive(actor) || (round === 1 && combatant.getFlag?.("cardrpg", "caught"))) continue;
    if (hasRule(actor, "tide")) await tideComesIn(combat, combatant);
    if (hasRule(actor, "theCall")) await makeTheCall(combat, combatant, round);
    if (hasRule(actor, "alreadySeen")) await alreadySeen(combat, combatant);
    if (round === 1 && holdsSlate(actor, "twoRoomsAgo")) await twoRoomsAgo(combat, combatant);
  }
}

/**
 * **[RULED 2027-01-01] Two Rooms Ago**: a Trapmaker who is not caught lays one trap beside them
 * before round one, the trap *Set* lays (its own step, read off the card), on a free square they
 * click. The Trapmaker's second piece in place of a Tactic, so it is a feature and not a Tactic.
 */
async function twoRoomsAgo(combat, combatant) {
  const actor = combatant.actor;
  const token = combatant.token;
  const scene = token?.parent ?? combat.scene ?? canvas?.scene;
  const step = SHADE_SIGNATURES.find(card => card.name === "Set")?.primary?.[0];
  if (!token || !scene || !step?.ground) return;
  const square = await askOwner(actor, { kind: "square",
    prompt: `Two Rooms Ago: click a free square beside ${actor.name} to lay a trap, as Set does. Escape lays none.` });
  if (!square || !freeStep(token, square)) return;
  const size = scene.grid?.size ?? canvas.grid.size;
  const named = (step.ground.effects ?? []).map(key => game.i18n.localize(CARDRPG.groundEffects[key] ?? key)).join(", ");
  const region = await layGround(scene, {
    squares: [{ type: "rectangle", x: square.x, y: square.y, width: size, height: size }],
    effects: step.ground.effects, condition: step.condition ?? "", lasts: step.duration ?? 0,
    by: actor.name, name: `${named} (${actor.name})`
  });
  if (region) await say(actor, `<strong>${actor.name}</strong> laid a trap before the fight (<em>Two Rooms Ago</em>).`);
}

/** The Tide Comes In: one willing ally in the fight moves 1 square. */
async function tideComesIn(combat, combatant) {
  const actor = combatant.actor;
  const allies = combat.combatants.contents.filter(c => c !== combatant && c.actor && c.token && alive(c.actor)
    && allied(figureOf(c), figureOf(combatant)));
  if (!allies.length) return;
  const pick = await askOwner(actor, { kind: "choose", title: ruleName("tide"),
    prompt: `${ruleName("tide")}: move which ally 1 square?`,
    options: allies.map(c => ({ id: c.id, label: c.name })) });
  const chosen = allies.find(c => c.id === pick);
  if (!chosen) return;
  const square = await askOwner(actor, { kind: "square",
    prompt: `${ruleName("tide")}: click a free square beside ${chosen.name}. Escape cancels.` });
  if (!square || !freeStep(chosen.token, square)) return;
  await chosen.token.update({ x: square.x, y: square.y }, { cardrpgPlaced: true });
  await say(actor, `<strong>${actor.name}</strong> moves ${chosen.name} 1 square (<em>${ruleName("tide")}</em>).`);
}

/** The Call: the Tactician names a square for this round. */
async function makeTheCall(combat, combatant, round) {
  const actor = combatant.actor;
  const square = await askOwner(actor, { kind: "square",
    prompt: `${ruleName("theCall")}: click the square an ally should reach this round. Escape calls none.` });
  if (!square) return;
  await actor.setFlag("cardrpg", "theCall", { combat: combat.id, round, x: square.x, y: square.y });
  await say(actor, `<strong>${actor.name}</strong> calls a square (<em>${ruleName("theCall")}</em>): the `
    + "first ally to end a move there draws Fate with advantage on their next attack.");
}

/** An ally ended a walk: if it is on a square a Tactician called this round, the call is theirs. */
export async function answerCall(mover, square) {
  const combat = globalThis.game?.combat;
  if (!mover || !square || !combat?.started) return null;
  for (const c of combat.combatants) {
    const caller = c.actor;
    if (!caller || caller === mover || caller.id === mover.id || !hasRule(caller, "theCall")) continue;
    const call = caller.getFlag("cardrpg", "theCall");
    if (!call || call.combat !== combat.id || call.round !== combat.round) continue;
    if (call.x !== square.x || call.y !== square.y || !allied(figureOf(c), mover)) continue;
    await caller.setFlag("cardrpg", "theCall", null);
    await mover.setFlag("cardrpg", "calledUp", { combat: combat.id, by: caller.name });
    await say(mover, `<strong>${mover.name}</strong> reaches the square ${caller.name} called, and draws Fate `
      + `with advantage on their next attack (<em>${ruleName("theCall")}</em>).`);
    return caller;
  }
  return null;
}

/**
 * Already Seen: trade places in the order with a willing ally, if neither has acted this round.
 * Asked once the round is under way, so the figure whose turn it is has already begun.
 */
async function alreadySeen(combat, combatant) {
  const later = c => combat.turns.indexOf(c) > (combat.turn ?? -1);
  const allies = () => combat.turns.filter(c => c !== combatant && c.actor && alive(c.actor) && later(c)
    && allied(figureOf(c), figureOf(combatant)));
  if (!later(combatant) || !allies().length) return;
  const pick = await askOwner(combatant.actor, { kind: "choose", title: ruleName("alreadySeen"),
    prompt: `${ruleName("alreadySeen")}: trade your place in the order with which ally?`,
    options: allies().map(c => ({ id: c.id, label: c.name })) });
  const other = allies().find(c => c.id === pick);
  if (!other || !later(combatant)) return;
  const mine = combatant.initiative;
  await combat.updateEmbeddedDocuments("Combatant", [{ _id: combatant.id, initiative: other.initiative },
    { _id: other.id, initiative: mine }]);
  await say(combatant.actor, `<strong>${combatant.name}</strong> trades places in the order with ${other.name} `
    + `(<em>${ruleName("alreadySeen")}</em>).`);
}

/** The House Helps: at the start of a fight indoors, the Household mage knows the doors. */
export async function houseDoors(combat) {
  const scene = combat?.scene ?? canvas?.scene;
  if (!scene?.getFlag?.("cardrpg", "indoors")) return;
  const doors = [...(scene.walls ?? [])].filter(wall => (wall.door ?? 0) > 0);
  const secret = doors.filter(wall => wall.door === (globalThis.CONST?.WALL_DOOR_TYPES?.SECRET ?? 2)).length;
  for (const c of combat.combatants) {
    const actor = c.actor;
    if (!actor || !hasRule(actor, "houseHelps")) continue;
    const whisper = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), whisper,
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> knows every door in this building `
        + `before seeing it: ${doors.length} ${doors.length === 1 ? "door" : "doors"}`
        + (secret ? `, ${secret} of them secret` : "") + ` (<em>${ruleName("houseHelps")}</em>).</p></div>` });
  }
}

/** A scene can be marked indoors, which is what The House Helps reads. */
export function registerTacticBoardHooks() {
  Hooks.on("renderSceneConfig", (app, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    const scene = app.document ?? app.object;
    if (!root || !scene || root.querySelector(".cr-indoors")) return;
    const host = root.querySelector('.tab[data-tab="basics"]') ?? root.querySelector("form") ?? root;
    const group = document.createElement("div");
    group.className = "form-group cr-indoors";
    group.innerHTML = `<label>Indoors</label><div class="form-fields"><input type="checkbox" `
      + `name="flags.cardrpg.indoors" ${scene.getFlag("cardrpg", "indoors") ? "checked" : ""}></div>`
      + "<p class=\"hint\">Card RPG: a building. A Household mage ignores difficult ground here and knows "
      + "its doors (The House Helps).</p>";
    host.append(group);
  });
}
