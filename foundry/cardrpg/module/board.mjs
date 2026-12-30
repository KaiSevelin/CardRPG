/**
 * **How far away a thing is, and which squares a figure could stand in.**  [BUILT 2026-11-21]
 *
 * Two answers, and the first one is the surprise: **this game had no distance.** Chebyshev was
 * computed in two places and both were special cases of it -- `neighbours` capped it at 1, and
 * `watches` worked it out inside the overwatch arc -- so nothing could answer *how many squares is
 * that*. The cost shows up everywhere a card says `within 4`: the step prints the 4 and asks a
 * person, which reads like a design decision and is not one. Nobody decided it; it was never
 * written.
 *
 * `squaresBetween` is that primitive. It is six lines, it is now the only Chebyshev in the system,
 * and the two callers that each had their own are refactored onto it -- which is the whole reason
 * to put it here rather than inline it in the thing that wanted it.
 *
 * **And the highlight, which is where the Move ruling landed.** core-rules 12 called unresolved
 * movement the largest remaining engine gap, and the ruling was that movement stays a sentence the
 * table applies **as long as it is clear to the player how far they can move**. That is a display
 * problem, so this draws and enforces nothing:
 *
 * - **It never moves a figure** and never refuses one. A player drags wherever they like, including
 *   somewhere this said they could not reach, and nothing here objects or corrects them.
 * - **It spends nothing.** No Move is deducted, because no Move is held anywhere to deduct.
 * - **It agrees with the numbers already on the screen.** The budget comes from the tray's own
 *   faces, which already print Move as it actually plays (halved by Slowed, reduced by Frozen,
 *   floored at 0), and the per-square cost comes from `crossingCost`, which is the same formula
 *   the region behaviour hands Foundry's ruler. A highlight that disagreed with either would be
 *   worse than none: the player would have two numbers and no way to tell which lied.
 *
 * **What it assumes, and it is one thing.** A square with another figure in it is not a square you
 * can end in. A Move with `passThrough` may cross one occupied square if its enemy carries the
 * named condition. The highlight is advice, and `cardrpgReachable` lets other rules change it, the
 * same arrangement `cardrpgGroundAt` makes for what a square is.
 *
 * **Diagonals are eight, whatever the scene says.** `canvas.grid.getAdjacentOffsets` honours the
 * scene's diagonal rule and this does not use it: the game's rule is Chebyshev, *a diagonal is one
 * square*, and a highlight that followed a scene setting would quietly contradict every range in
 * the book on a map somebody had configured differently.
 */

import { opposed, allied } from "./sides.mjs";
import { cannotAct } from "./can-act.mjs";
import { CARDRPG } from "./config.mjs";
import { crossingCost, groundAt } from "./ground.mjs";

/** One layer, named, so clearing ours never touches a template's or the ruler's. */
const LAYER = "cardrpg.reach";

/* -------------------------------------------- */
/*  Distance                                   */
/* -------------------------------------------- */

/**
 * **The square anything is standing in, as grid coordinates.**
 *
 * Takes a Token, a TokenDocument, an Actor or a plain point, because every caller in the system has
 * a different one of those in hand and converting at each call site is four chances to convert it
 * wrongly.
 *
 * **Off the document and not off the placeable**, for the reason `groundFor` gives: a placeable's
 * position is its old square, or 0,0, until the canvas has drawn the move -- and *just arrived* is
 * exactly when something asks where a figure is. An actor with two tokens prefers the controlled
 * one, which is right far more often than "the first one".
 */
function squareOf(what) {
  if (!what) return null;
  const doc = what.document ?? what;
  /*
   * **An Actor: ask it for a token, and ask for DOCUMENTS.**  [FIXED 2026-11-21]
   *
   * `getActiveTokens()` with no arguments returns placeables and returns only the ones that are
   * `rendered` -- so a token created a moment ago answers with an empty array, and this returned
   * null for a figure that was plainly standing on the board. The live probe found it: distance
   * between two token documents was right, and the reach walk out of the same figure was empty.
   *
   * That is the third time this codebase has been bitten by the same thing (`groundFor`,
   * `onArrival`), and the rule it keeps arriving at is the one applied here: **the document always
   * knows where it is, and the placeable only knows once a frame has been drawn.** The placeables
   * are still asked first, because `controlled` is a placeable's word and which token the user has
   * hold of is worth more than "the first one" -- but when none of them is drawn yet the documents
   * answer.
   */
  if (typeof doc.getActiveTokens === "function") {
    const held = doc.getActiveTokens().find(t => t.controlled);
    if (held) return squareOf(held.document ?? held);
    const [first] = doc.getActiveTokens(false, true);
    return first ? squareOf(first) : null;
  }
  if (typeof doc.x !== "number" || typeof doc.y !== "number") return null;
  const size = (doc.parent ?? canvas?.scene)?.grid?.size ?? canvas?.grid?.size ?? 100;
  /*
   * The CENTRE of the figure, which for one larger than a square is the middle of the whole thing.
   * A 2x2 ogre measured from its top-left corner is a square and a half further away than it is.
   */
  const w = doc.width ?? 1;
  const h = doc.height ?? 1;
  const x = doc.x + (size * (typeof w === "number" ? w : 1)) / 2;
  const y = doc.y + (size * (typeof h === "number" ? h : 1)) / 2;
  /* And the corner and the span, for `footprintOf`: a figure is every square its token covers. A
   * token smaller than a square still stands in one. */
  const span = n => (typeof n === "number" ? Math.max(1, Math.round(n)) : 1);
  return { x, y, size, left: doc.x, top: doc.y, w: span(w), h: span(h) };
}

/**
 * **Which grid square that is**, as the integer pair the grid counts in.
 *
 * **Offsets and not pixels, so the answer is always a whole number of squares.** Measuring centre
 * to centre in pixels and dividing is exact for two figures of the same size and half a square out
 * for a 2x2 ogre, which would make a range check fractional -- and *2.5 squares away* is not a
 * sentence this game can say. The square a figure's centre is in is the square it is in.
 *
 * The fallback is for a caller with no canvas: a probe running before `canvasReady`, which is when
 * half of this system's geometry gets asked about. It is the same arithmetic the grid does.
 */
function offsetOf(what) {
  const at = squareOf(what);
  if (!at) return null;
  const grid = canvas?.grid;
  if (grid && !grid.isGridless && typeof grid.getOffset === "function") {
    const { i, j } = grid.getOffset({ x: at.x, y: at.y });
    return { i, j };
  }
  return { i: Math.floor(at.y / at.size), j: Math.floor(at.x / at.size) };
}

/**
 * **One square, picked on the board.**  **[RULED 2026-12-12]** An area may be aimed at open
 * ground (core-rules 11, *Aiming at a square*), so the tray needs a square rather than a token: the
 * next left click on the canvas, snapped to the top-left of the square it landed in. Escape, or
 * thirty seconds, is no square at all.
 */
export function pickSquare(prompt = "Click a square to aim at. Escape cancels.") {
  if (!canvas?.ready || !canvas.stage) return Promise.resolve(null);
  ui.notifications?.info(prompt);
  return new Promise(resolve => {
    const stage = canvas.stage;
    let timer = null;
    const done = point => {
      stage.off("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, { capture: true });
      clearTimeout(timer);
      resolve(point);
    };
    const onDown = event => {
      if (event.button !== 0) return;
      const at = event.getLocalPosition(stage);
      const corner = canvas.grid.getTopLeftPoint(at);
      done({ x: corner.x, y: corner.y });
    };
    /*
     * **Escape is the picker's alone while it is asking.** Foundry answers Escape too, by closing
     * the open window or releasing the tokens, so one key cancelled the aim and also shut the tray
     * it came from. Caught first, in the capture phase, and stopped there.
     */
    const onKey = event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      done(null);
    };
    timer = setTimeout(() => done(null), 30000);
    stage.on("pointerdown", onDown);
    window.addEventListener("keydown", onKey, { capture: true });
  });
}

/**
 * **Every square a figure stands in**, as the top-left offset and a span.  **[RULED 2026-12-12]**
 *
 * *Token size is the footprint* (core-rules 11): an ogre on a 2x2 token occupies four squares, and
 * distance, adjacency and reach count from the nearest of them. The top-left square is found by
 * asking the grid about the CENTRE of that square rather than the corner, which is the same
 * question `offsetOf` asks, so a 1x1 figure's footprint is exactly the square it always had.
 */
function footprintOf(what) {
  const at = squareOf(what);
  if (!at) return null;
  const grid = canvas?.grid;
  const cx = at.left + at.size / 2;
  const cy = at.top + at.size / 2;
  if (grid && !grid.isGridless && typeof grid.getOffset === "function") {
    const { i, j } = grid.getOffset({ x: cx, y: cy });
    return { i, j, w: at.w, h: at.h };
  }
  return { i: Math.floor(cy / at.size), j: Math.floor(cx / at.size), w: at.w, h: at.h };
}

/**
 * **How many squares between two things, Chebyshev, so a diagonal is one.**
 *
 * The one measure in this game: core-rules 11, and every `range` on every step in the book. Returns
 * null when either thing is not on the board, which callers must treat as *no answer* rather than
 * as zero -- an unplaced fight has no geometry, and a rule that needs geometry should do nothing
 * rather than guess. That is `neighbours`' own rule, lifted here because it is this function's
 * rule.
 *
 * 0 is the same square, 1 is adjacent.
 */
export function squaresBetween(a, b) {
  const from = footprintOf(a);
  const to = footprintOf(b);
  if (!from || !to) return null;
  /* Nearest square to nearest square: the gap between two spans, 0 where they overlap. */
  const gap = (p, pn, q, qn) => Math.max(0, q - (p + pn - 1), p - (q + qn - 1));
  return Math.max(gap(from.i, from.h, to.i, to.h), gap(from.j, from.w, to.j, to.w));
}

/** Adjacent, by the measure above: the eight squares around you, and nothing else. */
export function isAdjacent(a, b) {
  const away = squaresBetween(a, b);
  return away !== null && away > 0 && away <= 1;
}

/**
 * **Whether `a` and `b` stand on opposite sides of `between`.**  **[RULED 2026-12-29]**
 * From the middle of each footprint, so a large figure is measured from its centre: the angle at
 * `between` is wider than a right angle. Null when any of the three is off the board.
 */
export function onFarSide(a, between, b) {
  const spans = [a, between, b].map(footprintOf);
  if (spans.some(f => !f)) return null;
  const [p, m, q] = spans.map(f => ({ x: f.j + f.w / 2, y: f.i + f.h / 2 }));
  return (p.x - m.x) * (q.x - m.x) + (p.y - m.y) * (q.y - m.y) < 0;
}

/** A wall can stop movement even when it leaves sight open. */
export function stepBlocked(from, to) {
  const backend = globalThis.CONFIG?.Canvas?.polygonBackends?.move;
  if (!backend?.testCollision || !from || !to) return false;
  try {
    return !!backend.testCollision(from, to, { type: "move", mode: "any" });
  } catch (err) {
    console.warn("Card RPG | no wall test available for movement", err);
    return false;
  }
}

/**
 * **One step to a free square.**  **[BUILT 2026-12-31]** What a Tactic's single step may land on:
 * one square from where the token stands (a diagonal is one), on the scene, with no figure in it
 * and no wall between. *The Tide Comes In*, *Never Cornered* and *Never Leave Them* all ask it.
 */
export function freeStep(token, square) {
  const doc = token?.document ?? token;
  const grid = canvas?.grid;
  if (!doc || !square || !grid?.size) return false;
  const size = grid.size;
  const half = size / 2;
  /* A gridless scene still measures in squares of its grid size, as `footprintOf` does. */
  const squared = !grid.isGridless && typeof grid.getOffset === "function";
  const cell = point => squared ? grid.getOffset(point)
    : { i: Math.floor(point.y / size), j: Math.floor(point.x / size) };
  const middle = at => squared ? grid.getCenterPoint(at) : { x: at.j * size + half, y: at.i * size + half };
  const at = cell({ x: doc.x + half, y: doc.y + half });
  const to = cell({ x: square.x + half, y: square.y + half });
  if (Math.max(Math.abs(at.i - to.i), Math.abs(at.j - to.j)) !== 1) return false;
  const scene = doc.parent ?? canvas.scene;
  const centre = middle(to);
  const rect = scene?.dimensions?.sceneRect;
  if (rect && !(centre.x >= rect.x && centre.x < rect.x + rect.width
    && centre.y >= rect.y && centre.y < rect.y + rect.height)) return false;
  const taken = [...(scene?.tokens ?? [])].some(other => {
    if (other.id === doc.id) return false;
    const first = cell({ x: other.x + half, y: other.y + half });
    const w = Math.max(1, Math.round(other.width ?? 1));
    const h = Math.max(1, Math.round(other.height ?? 1));
    return to.i >= first.i && to.i < first.i + h && to.j >= first.j && to.j < first.j + w;
  });
  return !taken && !stepBlocked(middle(at), centre);
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Both figures exchange their grid anchors in one update if both footprints fit. */
/**
 * **The options that put tokens on new squares without walking them there.**  **[2026-12-12]**
 *
 * `{ teleport: true }` did this until Foundry v13 deprecated it, and v15 removes it. The v14 way
 * is a movement entry per token whose one waypoint is a *displace*: Foundry fills in the rest of
 * the waypoint from the token, ignores walls and cost, and still fires `updateToken` with the new
 * x and y, so the arrival hook sees a displaced token arrive the same as before.
 *
 * @param {{_id: string, x: number, y: number}[]} updates  The same updates the call is given.
 */
export function displacing(updates) {
  return {
    animate: false,
    movement: Object.fromEntries(updates.map(({ _id, x, y }) =>
      [_id, { waypoints: [{ x, y, action: "displace" }] }]))
  };
}

export function swapPositions(source, target) {
  const scene = source.parent;
  const grid = canvas.grid;
  const { sceneX, sceneY, sceneWidth, sceneHeight } = scene.dimensions;
  const footprint = (token, at = token) => ({
    x: at.x, y: at.y, w: token.width * grid.size, h: token.height * grid.size
  });
  const a = footprint(source, target);
  const b = footprint(target, source);
  const others = scene.tokens.filter(token => token.actor && token.level === source.level
    && token.id !== source.id && token.id !== target.id).map(token => footprint(token));
  const fits = box => {
    if (box.x < sceneX || box.y < sceneY || box.x + box.w > sceneX + sceneWidth
        || box.y + box.h > sceneY + sceneHeight || others.some(other => overlaps(box, other))) return false;
    const first = grid.getOffset(box);
    const last = grid.getOffset({ x: box.x + box.w - 0.001, y: box.y + box.h - 0.001 });
    for (let i = first.i; i <= last.i; i++) {
      for (let j = first.j; j <= last.j; j++) {
        const centre = grid.getCenterPoint({ i, j });
        if (groundAt(scene, centre).effects.has("impassable")
            || (i > first.i && stepBlocked(grid.getCenterPoint({ i: i - 1, j }), centre))
            || (j > first.j && stepBlocked(grid.getCenterPoint({ i, j: j - 1 }), centre))) return false;
      }
    }
    return true;
  };
  if (overlaps(a, b) || !fits(a) || !fits(b)) return null;
  return [
    { _id: source.id, x: a.x, y: a.y, elevation: target.elevation },
    { _id: target.id, x: b.x, y: b.y, elevation: source.elevation }
  ];
}

/* -------------------------------------------- */
/*  Reach                                      */
/* -------------------------------------------- */

const squareKey = ({ i, j }) => `${i},${j}`;

function walkMove(origin, { budget, passThrough }, costTo, taken, mayCross, ends, mayPass = () => false) {
  const frontier = [{ i: origin.i, j: origin.j, cost: 0, crossed: false }];
  const stateKey = (square, crossed) => `${squareKey(square)}:${crossed}`;
  const spent = new Map([[stateKey(origin, false), 0]]);
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const at = frontier.shift();
    if (at.cost !== spent.get(stateKey(at, at.crossed))) continue;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const next = { i: at.i + di, j: at.j + dj };
        const square = squareKey(next);
        const occupants = taken.get(square);
        /* A square walked through rather than crossed: an ally's, or the Burglar's window. It is
         * never the Move's one crossing and never a square to stop in. */
        const passing = !!occupants && mayPass(occupants, next);
        if (occupants && !passing && (at.crossed || !mayCross(occupants, passThrough))) continue;
        const crossed = at.crossed || (!!occupants && !passing);
        const cost = at.cost + costTo(at, next);
        const key = stateKey(next, crossed);
        if (cost > budget || cost >= (spent.get(key) ?? Infinity)) continue;
        spent.set(key, cost);
        frontier.push({ ...next, cost, crossed });
        if (occupants) continue;
        const total = origin.spent + cost;
        if (total < (ends.get(square)?.spent ?? Infinity)) ends.set(square, { ...next, spent: total });
      }
    }
  }
}

/**
 * **Which squares this figure could end in, and what each one costs to get to.**
 *
 * A plain Dijkstra out from the figure's own square, because the costs are not all 1: a step into
 * difficult ground is `CARDRPG.groundCost.difficult`, and into impassable it is the ceiling
 * Foundry's multiplier field allows. Breadth-first would be wrong the moment a bog is in the way --
 * it would find the bog route to a square before the longer dry one and call it the cheaper.
 *
 * Returns a Map keyed `"i,j"` of `{ i, j, x, y, spent }`, not including the square the figure is
 * already in. `spent` is what the walk cost to arrive, so a caller can shade the dear squares
 * differently from the cheap ones.
 *
 * The tray supplies each Move's budget after reductions. Separate Moves start from a free
 * square, so the permission to cross a figure stays on the Move that carries it.
 */
export function reachFrom(actor, budget, token = null, moves = null) {
  const out = new Map();
  if (!canvas?.ready || !(budget > 0)) return out;
  const grid = canvas.grid;
  if (!grid || grid.isGridless) return out;

  /* The subject as a DOCUMENT, for the reason `squareOf` gives: a placeable that has not been
   * drawn is not a figure that is not there. */
  const subject = token?.document ?? token
    ?? actor?.getActiveTokens?.().find(t => t.controlled)?.document
    ?? actor?.getActiveTokens?.(false, true)?.[0];
  const start = offsetOf(subject);
  if (!start) return out;

  const scene = subject?.parent ?? canvas.scene;
  /* What this figure alone does not feel, by the same rule `groundFor` applies where they stand. */
  const blind = new Set(actor?.system?.ignoresGround ?? []);
  /* [BUILT 2026-12-31] The House Helps: indoors, a Household mage walks no difficult ground. */
  if (actor?.system?.tacticRules?.includes?.("houseHelps") && scene?.getFlag?.("cardrpg", "indoors")) blind.add("difficult");

  /*
   * Squares occupied by other figures, which are excluded as destinations. Off the scene's
   * token documents, and off the placeables only when there is no scene to ask -- the same
   * preference, for the same reason: a figure nobody has drawn yet still occupies its square.
   */
  const figures = [...(scene?.tokens ?? [])].length
    ? [...scene.tokens]
    : (canvas.tokens?.placeables ?? []).map(t => t.document ?? t);
  const taken = new Map();
  for (const other of figures) {
    /* By id, because a figure does not stand in its own way. */
    if (!other || other.id === subject?.id || !other.actorId && !other.actor) continue;
    const { x, y, width = 1, height = 1 } = other;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const first = grid.getOffset({ x, y });
    const last = grid.getOffset({ x: x + width * grid.size - 1, y: y + height * grid.size - 1 });
    for (let i = first.i; i <= last.i; i++) {
      for (let j = first.j; j <= last.j; j++) {
        const key = squareKey({ i, j });
        if (!taken.has(key)) taken.set(key, []);
        taken.get(key).push(other);
      }
    }
  }

  /*
   * **[BUILT 2026-12-30] What a Tactic does to a square's price.** The Grey's *Close Enough to
   * Touch* lets its priest into a square beside an enemy at no extra cost.
   */
  const living = o => (o.actor?.system?.health?.value ?? 1) > 0;
  const closeTouch = !!actor?.system?.tacticRules?.includes?.("closeTouch");
  const besideEnemy = to => figures.some(o => {
    if (!o.actor || !opposed(o, actor) || !living(o)) return false;
    const at = grid.getOffset({ x: o.x, y: o.y });
    return Math.max(Math.abs(at.i - to.i), Math.abs(at.j - to.j)) <= 1;
  });
  const passage = Boolean(moves?.some(move => move.passThrough));
  const moveIcon = CARDRPG.verbs.move.icon;
  if (passage && (cannotAct(actor)
      || actor?.system?.activeConditions?.some(c => CARDRPG.conditions[c.key]?.blocks?.includes(moveIcon)))) {
    return out;
  }
  const mayCross = (occupants, condition) => {
    const [other] = occupants;
    return !!(condition && occupants.length === 1 && !other.hidden && other.actor
      && opposed(other, actor) && other.actor.system.health?.value > 0
      && other.actor.system.activeConditions?.some(c => c.key === condition));
  };
  /*
   * **[RULED 2026-12-30] Through allies, not through enemies** (core-rules 11, *Blocking*): an
   * ally's square is one you walk through and do not stop in. The ruler treated every figure as a
   * wall and showed less ground than the rules give. *Through the Window*: no enemy blocks the
   * Burglar in a square that holds an obstacle, which is a square of cover ground.
   */
  const throughWindow = !!actor?.system?.tacticRules?.includes?.("throughWindow");
  const mayPass = (occupants, square) => !!actor && occupants.every(o => o.actor && allied(o, actor)
    || (throughWindow && opposed(o, actor)
      && groundAt(scene, grid.getCenterPoint(square), undefined, actor).effects.has("cover")));
  const costTo = (from, to) => {
    const centre = grid.getCenterPoint(to);
    if (passage && stepBlocked(grid.getCenterPoint(from), centre)) return Infinity;
    const { effects } = groundAt(scene, centre, undefined, actor ?? null);
    for (const seen of blind) effects.delete(seen);
    /* [2026-12-30] A Tactic changes what a square costs one figure. */
    if (closeTouch && besideEnemy(to)) effects.delete("difficult");
    return Math.max(1, crossingCost(effects));
  };
  let ends = new Map([[squareKey(start), { ...start, spent: 0 }]]);
  for (const move of moves ?? [{ budget }]) {
    const next = new Map(ends);
    for (const origin of ends.values()) {
      walkMove(origin, move, costTo, taken, mayCross, next, mayPass);
    }
    ends = next;
  }
  ends.delete(squareKey(start));
  for (const [key, square] of ends) {
    out.set(key, { ...square, ...grid.getTopLeftPoint(square) });
  }
  /* Answered before it is returned, so a Bodyguard's module, or a later phase of this one, can
   * add a square or take one away without patching the walk. */
  Hooks.callAll("cardrpgReachable", actor, budget, out);
  return out;
}

/* -------------------------------------------- */
/*  The highlight                              */
/* -------------------------------------------- */

/**
 * **Paint the squares, in two shades.**
 *
 * Cheap squares in one colour and dear ones in another, because *you can get there* and *you can
 * get there and that is the whole card* are different answers and a player deciding which card to
 * play needs the second. A square is dear when arriving there spent more than its Chebyshev
 * distance, which is exactly the squares where ground took something.
 *
 * Idempotent: it clears before it draws, so calling it on every render costs one repaint rather
 * than stacking layers.
 */
export function showReach(actor, budget, token = null, moves = null) {
  if (!canvas?.ready) return 0;
  const squares = reachFrom(actor, budget, token, moves);
  const grid = canvas.interface?.grid;
  if (!grid?.addHighlightLayer) return squares.size;
  grid.addHighlightLayer(LAYER);
  grid.clearHighlightLayer(LAYER);
  const origin = offsetOf(token?.document ?? token ?? actor);

  for (const square of squares.values()) {
    const away = origin
      ? Math.max(Math.abs(square.i - origin.i), Math.abs(square.j - origin.j))
      : square.spent;
    const dear = square.spent > away;
    grid.highlightPosition(LAYER, {
      x: square.x,
      y: square.y,
      color: dear ? CARDRPG.reachColour.dear : CARDRPG.reachColour.plain,
      border: dear ? CARDRPG.reachColour.dear : CARDRPG.reachColour.plain,
      alpha: dear ? 0.14 : 0.22
    });
  }
  return squares.size;
}

/** Take it off. Safe to call when nothing was ever drawn, which is most of the time. */
export function clearReach() {
  canvas?.interface?.grid?.clearHighlightLayer?.(LAYER);
}

/**
 * **What takes the highlight down, and the list is the point.**
 *
 * The squares are an answer to *where could I go from here*, so every one of these is a change to
 * *here* or to *I*. A highlight left standing after the figure moved is the worst thing this could
 * do: it would be a confident, wrong answer sitting on the board with nothing to say it was stale.
 *
 * It is not re-drawn by any of them. Whoever asked for it asks again, because this module does not
 * know whether a Move is still staged and should not start keeping a copy of something the tray
 * already holds.
 */
export function registerBoardHooks() {
  for (const hook of ["updateToken", "deleteToken", "canvasReady", "combatTurn", "combatRound",
    "deleteCombat"]) {
    Hooks.on(hook, () => clearReach());
  }
}
