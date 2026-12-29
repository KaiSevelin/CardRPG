/**
 * **The Tactics the engine plays, each read in one place.**  **[BUILT 2026-12-30]**
 *
 * A Tactic names a position or a behaviour (way-cards 2.5), and most of them name things this
 * engine already scores: advantage, cover, adjacency, forced movement, a reaction, a condition. So
 * the rules here are not new mechanics. Each one asks the board a question and answers with a
 * reason, and the caller does what it always did with a reason: an attack draws with advantage, a
 * shove does not move anybody, a condition is kept off. Every reason names its Tactic, so chat says
 * why.
 *
 * **Every title's Tactic, and these read the character's own list.** `system.tacticRules` is every
 * held title's `tacticGrants.rules` (graph.mjs; ruled 2026-12-31): a title keeps its Tactic as any
 * node keeps its grants. Two that do the same thing do it once, since none of them is a number.
 * What Tactics do to each other is settled by the caller's order: every advantage is gathered
 * before *The Running Commentary* takes it away, and cover a Tactic gives is cover a Tactic that
 * ignores cover goes through.
 *
 * Pure questions, no writes, except for the one record a Tactic keeps of the fight: who has
 * already attacked the Fagar priest.
 */
import { opposed, allied } from "./sides.mjs";
import { CARDRPG } from "./config.mjs";
import { squaresBetween, onFarSide } from "./board.mjs";
import { groundFor } from "./ground.mjs";
import { movedThisTurn, movedThisRound, movedSinceOwnTurn, pathThisTurn } from "./moved.mjs";

/** Whether this figure's Tactic is the one that carries `key`. */
export const hasRule = (actor, key) => !!actor?.system?.tacticRules?.includes?.(key);

/** The Tactic's own name, for the line chat prints. */
export const ruleName = key => CARDRPG.tacticRules?.[key] ?? key;

const living = actor => (actor?.system?.health?.value ?? 0) > 0;
const away = (a, b) => squaresBetween(a, b);

/** Every figure placed on the board, once each. */
function figures() {
  const out = [];
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (actor && !out.includes(actor)) out.push(actor);
  }
  return out;
}

const enemiesOf = actor => figures().filter(o => o !== actor && opposed(o, actor) && living(o));
const alliesOf = actor => figures().filter(o => o !== actor && o.id !== actor?.id && allied(o, actor) && living(o));
const within = (list, of, n) => list.filter(o => { const d = away(of, o); return d !== null && d <= n; });
const adjacentEnemies = actor => within(enemiesOf(actor), actor, 1);
const adjacentAllies = actor => within(alliesOf(actor), actor, 1);
const halfOrLess = actor => {
  const h = actor?.system?.health;
  return !!h && (h.value ?? 0) * 2 <= (h.max ?? 0);
};

function fightId() {
  const combat = globalThis.game?.combat;
  return combat?.started ? combat.id : null;
}

/*
 * ---- Attacks: advantage, disadvantage and cover ----
 */

/**
 * **What the attacker's and the target's Tactics do to one attack.**
 *
 * `advantage` and `disadvantage` are lists of reasons; `cover` is a reason the target is in cover
 * that the ground does not know about; `ignoresCover` a reason the attacker sees through it; and
 * `cancels` a reason that any advantage is taken away, which the caller applies LAST.
 */
export function attackTactics(actor, target, { ranged = false, area = false, cast = false, verb = "" } = {}) {
  const out = { advantage: [], disadvantage: [], cover: "", ignoresCover: "", cancels: "" };
  if (!actor) return out;
  const say = key => ruleName(key);
  const enemy = target && opposed(target, actor);

  if (target && enemy) {
    /* The attacker's own. */
    if (hasRule(actor, "oneAtATime")) {
      const close = adjacentEnemies(actor);
      if (close.length === 1 && close[0] === target) out.advantage.push(`${say("oneAtATime")}: the only enemy beside you`);
    }
    /* [RULED 2026-12-29] A flank: the ally beside the target stands on its far side from you. */
    if (hasRule(actor, "fromBehind")
      && within(alliesOf(actor), target, 1).some(ally => onFarSide(actor, target, ally))) {
      out.advantage.push(`${say("fromBehind")}: an ally stands on the target's far side`);
    }
    if (hasRule(actor, "longOdds") && adjacentEnemies(actor).length >= 2) {
      out.advantage.push(`${say("longOdds")}: two or more enemies beside you`);
    }
    /* [BUILT 2026-12-31] The Call: an ally who reached the Tactician's square draws with advantage. */
    const call = calledUp(actor);
    if (call) out.advantage.push(`${say("theCall")}: ${actor.name} reached the square ${call.by} called`);
    /* [RULED 2026-12-31] Forward Only: the Berserker's Strikes draw with advantage. */
    if (hasRule(actor, "forwardOnly") && verb === "strike") {
      out.advantage.push(`${say("forwardOnly")}: the Berserker holds nothing back`);
    }
    if (hasRule(actor, "pastCaring") && verb === "strike" && halfOrLess(actor)) {
      out.advantage.push(`${say("pastCaring")}: at half Health or less`);
    }
    if (hasRule(actor, "ranging") && ranged && !movedThisTurn(actor)) out.ignoresCover = say("ranging");
    if (hasRule(actor, "noShelter") && cast) out.ignoresCover = say("noShelter");

    /* The target's. Forward Only: every attack on a Berserker draws with advantage. */
    if (hasRule(target, "forwardOnly")) {
      out.advantage.push(`${say("forwardOnly")}: ${target.name} holds nothing back`);
    }
    if (hasRule(target, "neverQuiteThere") && ranged && (away(actor, target) ?? 0) > 3) {
      out.disadvantage.push(`${say("neverQuiteThere")}: a ranged attack from more than 3 squares`);
    }
    /* [RULED 2026-12-29] Melee only: a caster at the back rarely moves, and the arrow still finds them. */
    if (hasRule(target, "stillPoint") && !ranged && !area && !cast && fightId() && !movedSinceOwnTurn(target)) {
      out.disadvantage.push(`${say("stillPoint")}: a melee attack, and ${target.name} has not Moved since their last turn began`);
    }
    if (hasRule(target, "firstAttacker") && fightId() && target.getFlag?.("cardrpg", "firstAttacked") !== fightId()) {
      out.disadvantage.push(`${say("firstAttacker")}: the first enemy to attack ${target.name} this fight`);
    }
    if (hasRule(target, "aloneUnafraid") && !within(alliesOf(target), target, 2).length) {
      out.disadvantage.push(`${say("aloneUnafraid")}: no ally within 2 of ${target.name}`);
    }
    /* [RULED 2026-12-31] Nobody Falls Beside You: an enemy beside the Shieldsworn has
     * disadvantage against the ally beside them. */
    const sworn = adjacentAllies(target).find(o => hasRule(o, "nobodyFalls") && (away(actor, o) ?? 2) <= 1);
    if (sworn) out.disadvantage.push(`${say("nobodyFalls")}: ${sworn.name} stands beside ${target.name} and you`);
    if (hasRule(target, "nobodyKnows") && (ranged || cast) && movedThisRound(target)) {
      out.disadvantage.push(`${say("nobodyKnows")}: ${target.name} has Moved this round`);
    }
    if (ranged || area) {
      const vax = vaxLine(target);
      if (vax) out.cover = say("lineOfVax");
    }
  }

  /* The Bard takes advantage away from any enemy within 3 of them, after everything has given it. */
  const bard = enemiesOf(actor).find(o => hasRule(o, "commentary") && (away(actor, o) ?? Infinity) <= 3);
  if (bard) out.cancels = `${say("commentary")}: ${bard.name} is within 3`;
  return out;
}

/**
 * **A condition Cast is an attack, and the Tactics see it.**  **[RULED 2026-12-31]**
 *
 * A Cast that only lays a condition draws nothing for its caster: the target saves. So every
 * Tactic that moves an attack's draw moves the save instead, the way the engine already turns the
 * caster's enemy-adjacent disadvantage into the target's advantage (`resolveCondition`): the
 * attacker's advantage is the target's disadvantage, the target's Tactic disadvantage is its
 * advantage, and *The Running Commentary* still takes the attacker's away last.
 */
export function conditionSaveTactics(actor, target, { cast = false } = {}) {
  const t = attackTactics(actor, target, { cast, verb: "" });
  const helps = [...t.disadvantage];
  let hurts = [...t.advantage];
  const notes = [];
  if (hurts.length && t.cancels) { notes.push(t.cancels); hurts = []; }
  return { helps, hurts, notes };
}

/**
 * **The two Tactics that read every fate draw, read on a save.**  **[RULED 2026-12-31]**
 *
 * *The Long Odds* and *The Running Commentary* say *draws fate*, not *attacks*, so a save in a
 * fight is theirs too: the Gambler saves with advantage while two or more enemies are beside them,
 * and a figure within 3 of an enemy Bard loses any advantage on its save.
 */
export function saveTactics(actor) {
  const out = { advantage: "", cancels: "" };
  if (!actor || !fightId()) return out;
  if (hasRule(actor, "longOdds") && adjacentEnemies(actor).length >= 2) {
    out.advantage = `${ruleName("longOdds")}: two or more enemies beside ${actor.name}`;
  }
  const bard = enemiesOf(actor).find(o => hasRule(o, "commentary") && (away(actor, o) ?? Infinity) <= 3);
  if (bard) out.cancels = `${ruleName("commentary")}: ${bard.name} is within 3`;
  return out;
}

/** The Vax figure whose line holds this one, or null: Vax with two or more allies beside them. */
function vaxLine(who) {
  const holds = vax => hasRule(vax, "lineOfVax") && living(vax) && adjacentAllies(vax).length >= 2;
  if (holds(who)) return who;
  return adjacentAllies(who).find(holds) ?? null;
}

/** Mark that an enemy has now attacked a figure whose first attacker this fight is at disadvantage. */
export async function noteAttacked(actor, targets = []) {
  const fight = fightId();
  if (!fight || !actor) return;
  for (const target of targets) {
    if (!hasRule(target, "firstAttacker") || !opposed(target, actor)) continue;
    if (target.getFlag?.("cardrpg", "firstAttacked") === fight) continue;
    await target.setFlag("cardrpg", "firstAttacked", fight);
  }
}

/**
 * **The Empty Cell**  **[RULED 2026-12-31]**: a dose of an intruder that works on the mind, dealt by
 * somebody else, is one card smaller. The Anchorite's own prices are theirs to pay.
 */
const MIND_INTRUDERS = ["fear", "doubt", "rage", "compulsion", "confusion"];
export function steadyMind(target, dealer, kind) {
  if (!hasRule(target, "emptyCell") || !MIND_INTRUDERS.includes(kind)) return 0;
  if (dealer && (dealer === target || dealer.id === target.id)) return 0;
  return 1;
}

/** Whether a Cast with an enemy adjacent is spared its disadvantage (Blood Magic). */
export const castsInMelee = actor => hasRule(actor, "bloodNearest");

/*
 * ---- Targeting ----
 */

/** Why this figure cannot single out that one at all, or "". */
export function cannotTarget(actor, target, { verb = "" } = {}) {
  if (!actor || !target || !opposed(target, actor)) return "";
  if (hasRule(target, "homeInDark") && (away(actor, target) ?? 0) > 2
      && groundFor(target).effects.has("shadowed")) {
    return `${ruleName("homeInDark")}: ${target.name} stands in the dark, and nobody more than 2 squares off can target them.`;
  }
  return "";
}

/** Whether a caster's own Blast leaves them out of it. */
export const sparedByOwnBlast = actor => hasRule(actor, "sphereHolds");

/** Whether a heal or help this figure gives reaches any ally, whatever the range. */
export const reachesAnyAlly = actor => hasRule(actor, "airGoes");

/*
 * ---- Reactions ----
 */

/**
 * **[RULED 2026-12-31] Nobody Lies Twice, as a modifier**: why a reaction this figure takes against
 * that opponent reduces half as much, or "". It used to forbid the reaction outright, and no Tactic
 * forbids a reaction any more (way-cards 2.5).
 */
export function liesTwice(reactor, opponent) {
  if (!reactor || !opponent || !opposed(reactor, opponent)) return "";
  if (hasRule(opponent, "nobodyLies")) {
    const opening = (reactor.system?.activeConditions ?? reactor.system?.conditions ?? [])
      .find(c => CARDRPG.openings.includes(c.key) && c.creatorId === opponent.id);
    if (opening) return `${ruleName("nobodyLies")}: ${reactor.name} carries an opening ${opponent.name} put there`;
  }
  return "";
}

/**
 * **[RULED 2026-12-31] Why every reaction answering this Strike reduces half as much, or "".** The
 * Charge and The Drum Does Not Stop used to forbid an answer; a modifier replaced the wall.
 */
export function bluntedReactions(actor, target) {
  if (!actor || !target) return "";
  const path = pathThisTurn(actor);
  if (hasRule(actor, "charge") && path?.straight && (path.length ?? 0) >= 3) {
    return `${ruleName("charge")}: ${actor.name} came ${path.length} squares in a straight line`;
  }
  if (hasRule(actor, "drum") && path?.start) {
    const then = away(path.start, target);
    const now = away(actor, target);
    if (then !== null && now !== null && now < then) {
      return `${ruleName("drum")}: ${actor.name} moved toward ${target.name} this turn`;
    }
  }
  return "";
}

/**
 * **[RULED 2026-12-31] Close Enough to Touch, as a modifier**: why a Strike this arrival sets off
 * deals half damage (The Grey), or "". It used to set off nothing at all.
 */
export function closeTouchArrival(mover, square) {
  if (!hasRule(mover, "closeTouch") || !square) return "";
  return enemiesOf(mover).some(o => { const d = away(square, o); return d !== null && d <= 1; })
    ? `${ruleName("closeTouch")}: ${mover.name} came close enough to touch` : "";
}

/** **[BUILT 2026-12-31] The Call**: the square an ally reached for a Tactician, while it is unspent. */
export function calledUp(actor) {
  const mark = actor?.getFlag?.("cardrpg", "calledUp");
  return mark && mark.combat === fightId() ? mark : null;
}

/*
 * ---- Forced movement and conditions ----
 */

/** Why forced movement does not move this figure, or "". */
export function heldInPlace(target) {
  if (!target) return "";
  if (hasRule(target, "stillPoint") && fightId() && !movedSinceOwnTurn(target)) {
    return `${ruleName("stillPoint")}: ${target.name} has not Moved since their last turn began`;
  }
  const beside = adjacentAllies(target);
  if (hasRule(target, "theLine") && beside.length) return `${ruleName("theLine")}: ${target.name} has an ally beside them`;
  const line = beside.find(ally => hasRule(ally, "theLine"));
  if (line) return `${ruleName("theLine")}: ${target.name} stands beside ${line.name}`;
  const sworn = beside.find(ally => hasRule(ally, "nobodyFalls"));
  if (sworn) return `${ruleName("nobodyFalls")}: ${target.name} stands beside ${sworn.name}`;
  /* [RULED 2026-12-31] Roots: nothing moves a Brendan priest off a square they have rooted. */
  if (hasRule(target, "roots") && rooted(target)) return `${ruleName("roots")}: ${target.name} has put down roots here`;
  return "";
}

/** Whether a figure stands on a square it has rooted this fight (tactic-board `growRoots`). */
function rooted(who) {
  const record = who?.getFlag?.("cardrpg", "roots");
  /* The document, not the placeable: a token not drawn yet still stands where it stands. */
  const doc = who?.getActiveTokens?.(false, true)?.[0];
  return !!doc && record?.combat === fightId() && (record.grown ?? []).some(at => at.x === doc.x && at.y === doc.y);
}

/** Why this condition does not land on this figure right now, or "". */
export function keepsOff(target, key) {
  if (!target || !key) return "";
  if (hasRule(target, "aloneUnafraid") && key === "compelled" && !within(alliesOf(target), target, 2).length) {
    return `${ruleName("aloneUnafraid")}: no ally within 2`;
  }
  if (hasRule(target, "pastCaring") && (key === "compelled" || key === "heckled") && halfOrLess(target)) {
    return `${ruleName("pastCaring")}: at half Health or less`;
  }
  return "";
}

/** Why a figure may not take this condition off itself, or "": a demonologist's terms hold. */
export function bindsOwnRemoval(actor, target, condition) {
  if (!actor || !target || actor !== target && actor.id !== target.id) return "";
  const maker = figures().find(o => o.id === condition?.creatorId) ?? globalThis.game?.actors?.get?.(condition?.creatorId);
  if (!maker || !opposed(maker, target) || !hasRule(maker, "bindingTerms")) return "";
  return `${ruleName("bindingTerms")}: ${maker.name} put it there, and ${target.name} cannot take it off themselves`;
}

/*
 * ---- Who takes what, and who goes first ----
 */

/**
 * **The Cup Passes**  **[RULED 2026-12-31]**: Taint another figure would put on an ally adjacent to
 * a priest of the Purple goes to the priest instead. Always, with no choice to make, so the fight
 * does not wait on one. A price somebody pays themselves (`dealer` is the target) is theirs, and a
 * priest does not drink from their own cup when they are the one pouring it.
 */
export function cupBearer(target, dealer) {
  if (!target || !dealer || dealer === target || dealer.id === target.id) return null;
  if (hasRule(target, "cupPasses")) return null;
  return adjacentAllies(target).find(o => hasRule(o, "cupPasses") && o !== dealer && o.id !== dealer.id) ?? null;
}

/**
 * **Furthest Forward**  **[RULED 2026-12-31]**: in a fight's first round a Scout acts before every
 * enemy. `order` is the drawn initiative order, best first; `leads(entry)` says who holds the rule
 * and `opposes(a, b)` whether two entries are on opposite sides. Each Scout keeps their drawn place
 * if it is already ahead of every enemy, and otherwise moves to just before the first enemy, so the
 * Scout's allies keep the order they drew. Pure, so it is asked without a board.
 */
export function firstRoundOrder(order, { leads, opposes }) {
  const out = [...order];
  for (const scout of order.filter(leads)) {
    const at = out.indexOf(scout);
    out.splice(at, 1);
    const foe = out.findIndex(other => opposes(other, scout));
    out.splice(foe !== -1 && foe < at ? foe : at, 0, scout);
  }
  return out;
}

/**
 * **What a Guardian or a Street Fighter does to a move.**  **[RULED 2026-12-31]**
 *
 * *The Door*: an enemy that begins its move beside a Guardian ends that move the moment it enters
 * another square beside them, so the answer is the square it stops on. *The Alley*: an enemy beside
 * a Street Fighter whose hands are both empty may not leave the squares beside them, so the move is
 * refused. Forced movement is neither's business, and the caller does not ask for it. `from` and
 * `to` are token positions; `size` is the grid's.
 */
export function holdsTheWay(mover, from, to, size) {
  if (!mover || !from || !to || !fightId()) return null;
  const foes = enemiesOf(mover);
  const besideAt = (point, o) => (away(point, o) ?? 2) <= 1;
  const alley = foes.find(o => hasRule(o, "theAlley") && o.system?.handsUsed === 0
    && besideAt(from, o) && !besideAt(to, o));
  if (alley) {
    return { refuse: true, why: `${ruleName("theAlley")}: ${mover.name} may not leave the squares beside ${alley.name}` };
  }
  const doors = foes.filter(o => hasRule(o, "theDoor") && besideAt(from, o));
  if (!doors.length) return null;
  const walked = squaresWalked(from, to, size).slice(1);
  const stop = walked.find(r => doors.some(o => besideAt({ x: r.x, y: r.y }, o)));
  if (!stop || (stop.x === to.x && stop.y === to.y)) return null;
  const door = doors.find(o => besideAt({ x: stop.x, y: stop.y }, o));
  return { stop: { x: stop.x, y: stop.y },
    why: `${ruleName("theDoor")}: ${mover.name} stops beside ${door.name} and gets no further` };
}

/** The squares on the straight run between two token positions, both ends included. */
export function squaresWalked(from, to, size) {
  const sx = Math.round(from.x / size), sy = Math.round(from.y / size);
  const ex = Math.round(to.x / size), ey = Math.round(to.y / size);
  const steps = Math.max(Math.abs(ex - sx), Math.abs(ey - sy));
  const out = [];
  for (let n = 0; n <= steps; n++) {
    const x = steps ? Math.round(sx + (ex - sx) * n / steps) : sx;
    const y = steps ? Math.round(sy + (ey - sy) * n / steps) : sy;
    if (!out.some(r => r.x === x * size && r.y === y * size)) {
      out.push({ type: "rectangle", x: x * size, y: y * size, width: size, height: size });
    }
  }
  return out;
}
