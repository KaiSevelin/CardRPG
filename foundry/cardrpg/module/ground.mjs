/**
 * **Ground: what a square is, as opposed to who is standing on it.**  [BUILT 2026-11-16]
 *
 * core-rules 11 is named *Grid, ground and movement* and the ground half of it reached the table
 * only by being read aloud. `CARDRPG.groundShapes` named five shapes, `CARDRPG.groundEffects` six
 * properties, the card schema validated both, eight steps in the content made ground and twelve
 * entries read a shadowed square -- and nothing in the engine had ever asked a square what it was.
 * Two spells, *Longer Shadow* and *The Borrowed Dark*, were the only steps in the game whose whole
 * content was a `ground` block, which made them the only two that announced literally nothing.
 *
 * **A zone is a Foundry Region carrying our flag**, and that is measured rather than assumed: on
 * 14.369 `scene.regions` exists, a grid-aligned region can be made and deleted, `testPoint` says
 * whether a square is inside one, and the shipped behaviours include `modifyMovementCost` --
 * which is *difficult ground*, built in, and the opposite of what this project assumed when it
 * wrote eight Tactics around terrain it thought it would have to invent.
 *
 * Choosing a document over a flag on the scene is not neutral. A region draws itself, survives a
 * reload, and a GM can move or delete one by hand without the system's help -- which is the same
 * reason cover is a checkbox rather than a calculation (resolve.mjs).
 *
 * **Two seams, because this project has twice written one answer in two places and been wrong in
 * both.** `cardrpgGroundSquares` decides which squares a shape covers, and `cardrpgGroundAt`
 * decides what is true of a square. Either can be answered by somebody else.
 */

import { sideOf } from "./sides.mjs";
import { CARDRPG } from "./config.mjs";
import { carriedLightReaches } from "./lights.mjs";
import { renewConditions } from "./conditions.mjs";

/** Where our half of a Region lives. Everything else about it is Foundry's. */
export const FLAG = "ground";

/**
 * **The zones on a scene, as `{ region, ground }`.**
 *
 * A region without our flag is somebody else's -- a GM's lighting cue, another module's trigger --
 * and is left strictly alone. That is the price of using a shared document type and it is worth
 * paying: the alternative is a parallel store nothing else in Foundry can see.
 */
export function zonesOn(scene) {
  const out = [];
  for (const region of scene?.regions ?? []) {
    const ground = region.getFlag?.("cardrpg", FLAG);
    if (ground && typeof ground === "object") out.push({ region, ground });
  }
  return out;
}

/**
 * **Is this point inside that region?**
 *
 * `testPoint` is the canvas object's and the canvas is not always up -- a GM editing a scene they
 * are not looking at, a probe running before `canvasReady`. The fallback is the document's own
 * rectangle shapes, which is all this module ever creates, so it is exact for our zones and
 * honest about the rest: a shape we did not make and cannot measure is reported as not containing
 * anything rather than as containing everything.
 *
 * **The document answers first now.**  **[CHANGED 2026-12-12]** Foundry deprecated the canvas
 * object's `testPoint` in v13 and removes it in v15. In v14 it only forwards to
 * `RegionDocument#testPoint`, which needs no canvas and measures every shape, not just
 * rectangles. It wants an elevated point, and a point given without an elevation is measured at
 * the region's own bottom, which is the default the deprecated call used.
 */
export function regionContainsPoint(region, point) {
  if (typeof region?.testPoint === "function") {
    return region.testPoint({ ...point, elevation: point.elevation ?? region.elevation?.bottom ?? null });
  }
  const live = region.object;
  if (live && typeof live.testPoint === "function") return live.testPoint(point);
  return (region.shapes ?? []).some(s => s.type === "rectangle"
    && point.x >= s.x && point.x < s.x + s.width
    && point.y >= s.y && point.y < s.y + s.height);
}

/**
 * **What is true of this square.** The one question, and the one place it is answered.
 *
 * Returns the union of every zone covering the point: `effects` as a Set of property keys,
 * `damage` as the largest any one zone deals, and `zones` so a caller that needs to say *which*
 * can. Properties are unioned and damage is not summed -- standing where two fires overlap is
 * standing in a fire, and a rule that added them would make two cards worth more than the sum of
 * what either says.
 */
/**
 * **Whether a zone is ground for this figure at all.**  **[BUILT 2026-12-30]**
 *
 * A Tactic lays ground that only one side feels: Brendan's *Roots* is difficult ground **for
 * your enemies**. A zone with
 * `only` names its owner and which of them it is for; a zone without one is everybody's, and a
 * question asked about nobody in particular sees every zone.
 */
export function zoneAppliesTo(ground, who = null) {
  if (!ground?.only || !who) return true;
  if (ground.only === "owner") return who.id === ground.owner;
  if (ground.only === "enemies") {
    if (who.id === ground.owner) return false;
    /* [RULED 2026-12-31] Sides are the token's (sides.mjs); a zone laid before that kept a type. */
    if (!ground.ownerSide) return who.type !== ground.ownerType;
    const side = sideOf(who);
    return !!side && side !== "none" && ground.ownerSide !== "none" && side !== ground.ownerSide;
  }
  return true;
}

export function groundAt(scene, point, level = globalThis.canvas?.level?.id, who = null) {
  const answer = { effects: new Set(), damage: 0, zones: [] };
  if (!scene || !point) return answer;
  for (const { region, ground } of zonesOn(scene)) {
    if (!regionContainsPoint(region, point)) continue;
    if (!zoneAppliesTo(ground, who)) continue;
    answer.zones.push({ region, ground });
    for (const key of ground.effects ?? []) {
      if (key in CARDRPG.groundEffects) answer.effects.add(key);
    }
    answer.damage = Math.max(answer.damage, ground.damage ?? 0);
  }
  if (answer.effects.has("shadowed") && carriedLightReaches(scene, point, level)
      && !answer.zones.some(({ ground }) => ground.fromCard && ground.effects?.includes("shadowed"))) {
    answer.effects.delete("shadowed");
  }
  /* Answered before it is returned, so a module can add a property, take one away, or declare a
   * square it owns without patching every reader. */
  Hooks.callAll("cardrpgGroundAt", scene, point, answer);
  return answer;
}

/**
 * **The same, for wherever an actor is standing -- less whatever they do not feel.**
 *
 * [2026-11-16] Phase 4. `ignoresGround` is a list on the character, granted by a node: the Burglar
 * goes *through the window* and the Ironclad is *immovable*, and both of those mean difficult
 * ground specifically. Filtering **here** rather than in each reader is the whole point of there
 * being one reader: the exemption reaches `advantageFor`, the chips and anything later without
 * any of them knowing it exists.
 *
 * What was taken out is handed back in `ignored`, because a square whose difficulty you alone do
 * not feel is worth seeing on your own HUD -- it is the reason you are standing there.
 */
export function groundFor(actor, which = null) {
  /*
   * **The token, when the caller knows which one.**  [FIXED 2026-11-16] An actor with two tokens
   * on the board answers `getActiveTokens()[0]` with whichever comes first, and what square
   * somebody is standing in is the one question where that is never good enough. Five goblins off
   * one actor is the ordinary case. Callers that know pass it; the fallback prefers the token the
   * user has hold of, which is right far more often than "the first one".
   */
  const doc = which?.document ?? which
    ?? actor?.getActiveTokens?.().find(t => t.controlled)?.document
    ?? actor?.getActiveTokens?.()[0]?.document;
  if (!doc) return { effects: new Set(), damage: 0, zones: [], ignored: new Set() };
  /*
   * **The middle of the square, worked out from the document.**  [FIXED 2026-11-16] A placeable's
   * `center` is 0,0 until the canvas has drawn it, so a figure that has just arrived -- which is
   * exactly when something asks what it is standing in -- would be measured at the top-left corner
   * of the map. The document always knows where it is.
   */
  const size = (doc.parent ?? canvas?.scene)?.grid?.size ?? canvas?.grid?.size ?? 100;
  const here = groundAt(doc.parent ?? canvas?.scene, {
    x: doc.x + (size * (doc.width ?? 1)) / 2,
    y: doc.y + (size * (doc.height ?? 1)) / 2
  }, doc.level, actor ?? doc.actor ?? null);
  const blind = new Set(actor?.system?.ignoresGround ?? []);
  /* [BUILT 2026-12-31] The House Helps, by the same rule `reachFrom` prices a walk with. */
  if (actor?.system?.tacticRules?.includes?.("houseHelps") && (doc.parent ?? canvas?.scene)?.getFlag?.("cardrpg", "indoors")) {
    blind.add("difficult");
  }
  const ignored = new Set([...here.effects].filter(key => blind.has(key)));
  for (const key of ignored) here.effects.delete(key);
  return { ...here, ignored };
}

/**
 * **Which squares a shape covers, as rectangles.**
 *
 * Only the two shapes that need no judgement are answered here, and that is the whole of the
 * schema's ruling: *where a three-square line goes is a judgement about the map, and the one thing
 * worse than no automation is automation that puts a wall through the party.*
 *
 * - **adjacent** is the block around the caster, which has exactly one honest reading.
 * - **wholeMap** is the scene, which has exactly one.
 *
 * A line, an area or a single chosen square is somebody's decision about the map and this returns
 * nothing for them, so the step announces itself and a person places it. The hook is how a module
 * -- or a later phase of this one -- answers for those three without changing a caller.
 */
export function squaresFor(scene, { shape, origin, radius = 1, facing = "" }) {
  const grid = scene?.grid?.size ?? canvas?.grid?.size ?? 100;
  const answer = { rects: [], placed: false };
  if (shape === "wholeMap") {
    /*
     * The whole canvas, padding and all, rather than the scene rectangle inside it. A figure
     * standing in the padding is still on the map as far as every other rule in this game is
     * concerned, and *The Borrowed Dark* says **the whole map**. `rect` is the padded bounds when
     * Foundry offers it; the pieces are the fallback, in the order that degrades most gently.
     */
    const d = scene?.dimensions ?? canvas?.dimensions;
    const rect = d?.rect ?? (d && {
      x: 0, y: 0,
      width: d.width ?? d.sceneWidth ?? 0,
      height: d.height ?? d.sceneHeight ?? 0
    });
    if (rect?.width > 0 && rect?.height > 0) {
      answer.rects.push({ type: "rectangle",
        x: rect.x ?? 0, y: rect.y ?? 0, width: rect.width, height: rect.height });
      answer.placed = true;
    }
  } else if (shape === "underfoot" && origin) {
    /* The one square containing the origin, snapped to the grid like every other footprint. */
    answer.rects.push({ type: "rectangle",
      x: Math.floor(origin.x / grid) * grid, y: Math.floor(origin.y / grid) * grid,
      width: grid, height: grid });
    answer.placed = true;
  } else if (shape === "line" && origin && facing) {
    /*
     * **Three squares in front of you, and the facing is what aims them.**  **[BUILT 2026-12-04]**
     *
     * A line had to be drawn by a person because nothing told this function which way it ran. A
     * figure already has a direction -- `CARDRPG.facings`, read off the token's own rotation,
     * which is the thing a player turns -- so a tripline is laid along it and rotating the token
     * is how you aim it. The eight directions are the grid's own neighbours, so a diagonal line is
     * three diagonal squares and not an approximation of one.
     *
     * **It starts one square ahead rather than underfoot**, because you do not stand in your own
     * snare. `radius` is how long it is, so `area: 3` on the step is a three-square line.
     */
    const step = CARDRPG.facings[facing]?.step;
    if (step) {
      const [dx, dy] = step;
      const ox = Math.floor(origin.x / grid) * grid;
      const oy = Math.floor(origin.y / grid) * grid;
      /* [2026-12-30] **And it stops at the edge.** *Unmake the Ground* is a line across the field,
       * which is a length of 99 that means *as far as the map goes*: a square off the canvas is no
       * square, and ninety of them would be a region nobody can see the end of. */
      const d = scene?.dimensions ?? canvas?.dimensions;
      const edge = d?.rect ?? (d && { x: 0, y: 0, width: d.width ?? 0, height: d.height ?? 0 });
      const onMap = (x, y) => !(edge?.width > 0) || (x >= (edge.x ?? 0) && y >= (edge.y ?? 0)
        && x + grid <= (edge.x ?? 0) + edge.width && y + grid <= (edge.y ?? 0) + edge.height);
      for (let n = 1; n <= Math.max(1, radius); n++) {
        const x = ox + dx * n * grid, y = oy + dy * n * grid;
        if (!onMap(x, y)) break;
        answer.rects.push({ type: "rectangle", x, y, width: grid, height: grid });
      }
      answer.placed = answer.rects.length > 0;
    }
  } else if (shape === "adjacent" && origin) {
    const r = Math.max(1, radius);
    const left = Math.floor(origin.x / grid) * grid - r * grid;
    const top = Math.floor(origin.y / grid) * grid - r * grid;
    const side = (2 * r + 1) * grid;
    answer.rects.push({ type: "rectangle", x: left, y: top, width: side, height: side });
    answer.placed = true;
  }
  Hooks.callAll("cardrpgGroundSquares", scene, { shape, origin, radius, facing }, answer);
  return answer;
}

/**
 * **Lay a zone down**, or report that it needs a person.
 *
 * `until` is a round number rather than a count, because a duration counted down needs somebody to
 * count it every turn and a round to expire at needs only to be compared. `null` is *all fight*,
 * which two of the eight ask for, and the fight ending takes those.
 */
export async function layGround(scene, { shape, effects, damage = null, condition = "",
  /* **What a trap here does to whoever fails its save**, as opposed to `condition`, which is what
   * the square is to everybody standing in it. See the step schema. */
  catches = "", saves = null,
  /*
   * **How far the effect reaches when it springs, which is not the trigger.**
   * **[BUILT 2026-12-04]**
   *
   * The region's own squares are what SETS a trap off. This is what the going-off covers, as a
   * radius in squares around whoever set it off: `0` is them alone, `1` is the three-by-three
   * block they are standing in. A jar of gas is one square to tread on and nine squares of gas,
   * and until this field existed the two had to be the same number -- which made every trap in the
   * catalogue a three-by-three trigger, because that was the only footprint the engine could place.
   */
  burst = 0,
  /*
   * **How long what the burst LEAVES endures, in rounds.**  **[BUILT 2026-12-04]**
   *
   * Not the same clock as `until`, which is the trigger's: a jar sitting unbroken on the floor has
   * its own patience, and the gas it releases is measured from the moment somebody treads on it.
   * `0` means the ground it leaves lasts the fight, which is what `until: null` means everywhere
   * else in this file.
   */
  lasts = 0,
  intensity = null, origin = null, radius = 1, facing = "", until = null, nextTurn = null, by = "", name = "",
  /* [2026-12-30] Squares named outright, for ground a Tactic lays where a figure walked, and the
   * side the zone is for (`zoneAppliesTo`): `only` is `owner` or `enemies`, of `owner`. */
  squares = null, only = "", owner = "", ownerType = "", ownerSide = "",
  /* **Whether a trap here springs once.** See the step schema: *Set* says *the first* enemy and
   * *Spoil the Ground* says it *stays* one, and this is that difference. */
  once = true } = {}) {
  if (!scene || !(shape || squares?.length)) return null;
  const { rects, placed } = squares?.length ? { rects: squares, placed: true }
    : squaresFor(scene, { shape, origin, radius, facing });
  if (!placed || !rects.length) return null;
  const [region] = await scene.createEmbeddedDocuments("Region", [{
    name: name || `Ground: ${effects?.join(", ") || shape}`,
    shapes: rects,
    color: CARDRPG.groundColor ?? "#5a7d9a",
    flags: { cardrpg: { [FLAG]: {
      effects: [...(effects ?? [])], damage, condition, catches, burst, lasts, intensity, saves,
      until, ...(nextTurn ? { nextTurn } : {}), by, once: !!once,
      ...(only ? { only, owner, ownerType, ownerSide } : {}),
      /*
       * **Who made it, which decides what the end of a fight is allowed to delete.**
       *
       * A card's wall is the fight's and goes with it. **A rock a GM drew on the map is the map's
       * and must survive**, and without this the first encounter on a scene would quietly clear
       * the scenery somebody built it out of. That is the kind of loss nobody notices until the
       * second session.
       */
      fromCard: true
    } } }
  }]);
  /* Phase 3: what it costs to cross, if it costs anything. */
  if (region) await syncCrossing(region, region.getFlag("cardrpg", FLAG));
  return region ?? null;
}

/**
 * **What a step means to a square, in one place.**  **[SHARED 2026-12-03]**
 *
 * `layGround` takes a zone's own vocabulary -- an origin, a radius, the round it lasts through.
 * A **step** says it differently: a `duration` in rounds, an `area`, and a `condition` that the
 * square is to carry. Translating between the two lived in the tray, privately, which was right
 * while a card was the only thing that could make ground.
 *
 * An **item** can now, so the translation is here and the tray calls it: the Caltrops have printed
 * *the area is difficult ground for the fight* since they were written and nothing in the engine
 * did it, and a trap you set out of your belt is the same shape. Two callers of one function rather
 * than a second copy of six lines of arithmetic -- which is the defect this project keeps finding
 * in itself, not a style preference.
 *
 * **The condition goes on the SQUARE and not on anybody.** That is what makes this a placement:
 * a jar of gas poisons whoever walks in, and it must not poison the hand that set it down.
 *
 * Returns the region when the shape could be placed, and `null` when it is one of the three a
 * person has to draw -- in which case the caller's chat line says so, which is what the tray has
 * always done.
 */
export async function layStepGround(actor, step, { by = "", facing = "", at = actor } = {}) {
  const aimed = at !== actor ? [...(game.user?.targets ?? [])].find(token => token.actor === at) : null;
  const token = aimed ?? at?.getActiveTokens?.()[0] ?? null;
  const scene = token?.scene ?? canvas?.scene ?? null;
  const g = step?.ground ?? {};
  /*
   * **Where it lands, which is underfoot unless it is thrown.**  **[BUILT 2026-12-04]**
   *
   * `ground.range` is a number of squares along the facing: caltrops are scattered two squares off
   * rather than around your own boots, and a jar is lobbed into the doorway the enemy is coming
   * through. A throw with no facing to read lands at the thrower's feet rather than nowhere, which
   * is the same degradation `line` makes -- a figure whose token has never been turned is facing
   * north, and *north* is a real answer.
   */
  const grid = scene?.grid?.size ?? canvas?.grid?.size ?? 100;
  const lob = CARDRPG.facings[facing]?.step;
  const thrown = Math.max(0, g.range ?? 0);
  const from = token?.center ?? null;
  const origin = from && thrown > 0 && lob
    ? { x: from.x + lob[0] * thrown * grid, y: from.y + lob[1] * thrown * grid }
    : from;
  const combat = game.combat;
  const round = combat?.round ?? null;
  /* The caster's own next turn is the clock for a cancelled condition's ground and for a wall
   * that says so (`untilNextTurn`, ruled 2026-12-30). */
  const caster = (g.onCancel || g.untilNextTurn) && combat?.started
    ? combat.combatants.find(entry => entry.actor?.uuid === actor.uuid)
    : null;
  const nextTurn = caster
    ? { combatId: combat.id, combatantId: caster.id, round, index: combat.turn }
    : null;
  // The round fallback clears the zone if Foundry skips the caster's turn after they drop.
  const until = nextTurn ? round + 1
    : Number.isInteger(step?.duration) && Number.isInteger(round) ? round + step.duration - 1 : null;
  const named = (g.effects ?? [])
    .map(key => game.i18n.localize(CARDRPG.groundEffects[key] ?? key)).join(", ");
  const region = await layGround(scene, {
    shape: g.shape,
    effects: g.effects,
    damage: g.damage ?? null,
    once: g.once,
    /* A step's own condition, or the one its ground is made of (`elementStep`). */
    condition: g.onCancel ? "" : step?.condition || g.condition || "",
    catches: g.catches ?? "",
    saves: step?.saves ?? g.saves ?? null,
    burst: g.burst ?? 0,
    /* A trap's `duration` is the clock on what it releases, not on the trap: the three rounds a
     * Choke Jar's gas holds are counted from the moment the jar breaks. A zone that is not a trap
     * keeps using `until` for the same number, which is what every zone before today did. */
    lasts: (g.effects ?? []).includes("trap") ? (step?.duration ?? 0) : 0,
    facing,
    intensity: step?.intensity ?? null,
    origin,
    /* `area` is how big the TRIGGER is -- the length of a line, the reach of a scatter -- and
     * `ground.burst` is how far the going-off reaches. One square is a real answer now, so this no
     * longer floors at 1: `underfoot` ignores it entirely and a radius of 0 is what a bear trap is. */
    radius: step?.area ?? 1,
    until,
    nextTurn,
    by: by || actor?.name || "",
    name: `${named || g.shape} (${by || actor?.name || ""})`
  });
  return { region, named, until };
}

/**
 * **The properties a GM has ticked on a region they drew themselves.**
 *
 * Written straight onto the document as the box is ticked rather than on a form submit: the
 * region config is Foundry's own application and this is a guest in it, so the less of its
 * lifecycle this depends on the better.
 */
export async function setGround(region, { effects = [], damage = null, once = true } = {}) {
  if (!region) return null;
  const keep = region.getFlag?.("cardrpg", FLAG) ?? {};
  const live = effects.filter(key => key in CARDRPG.groundEffects);
  if (!live.length && !damage) {
    await syncCrossing(region, null);
    return region.unsetFlag("cardrpg", FLAG);
  }
  const written = await region.setFlag("cardrpg", FLAG, {
    ...keep,
    effects: live,
    damage: damage || null,
    /* A GM's trap may stay a trap: a spike pit is not spent on the first man into it. */
    once: !!once,
    /* A GM's ground is the map's, not the fight's. See `layGround`. */
    fromCard: false,
    until: keep.until ?? null
  });
  await syncCrossing(region, region.getFlag("cardrpg", FLAG));
  return written;
}

/**
 * **Take away what has run out**, at the top of a round.
 *
 * Compared rather than counted, so a zone laid on round 2 for one round is gone when round 3
 * begins whoever was looking. `until: null` is all fight and survives every round; what takes
 * those is the fight ending.
 */
export async function expireGround(scene, round, turn = null) {
  if (!scene || !Number.isInteger(round)) return 0;
  const done = zonesOn(scene)
    .filter(({ ground }) => {
      if (!turn) return Number.isInteger(ground.until) && round > ground.until;
      const made = ground.nextTurn;
      return made?.combatId === turn.combatId && made.combatantId === turn.combatantId
        && (round > made.round || (round === made.round && turn.index !== made.index));
    })
    .map(({ region }) => region.id);
  if (done.length) await scene.deleteEmbeddedDocuments("Region", done);
  return done.length;
}

/**
 * **What crossing a square multiplies a step of movement by, and 0 for ordinary ground.**
 *
 * **[BUILT 2026-11-21]** This formula was written inside `syncCrossing`, which is the one place
 * that needed it until the reachable-square highlight needed exactly the same answer about a
 * square nobody is standing in. Two copies of *what difficult ground costs* is how the ruler and
 * the highlight come to disagree about the same bog, and a player trusting the colours over the
 * ruler would be trusting the wrong one without ever being told which.
 *
 * `effects` is an array or a Set, because a zone carries a list and `groundAt` answers with a Set.
 * **Zero and not one** is the ordinary answer, because the caller that has had this formula the
 * longest reads zero as *attach no behaviour at all* -- a region that charges 1x is a region with
 * a multiplier nobody can see the point of. A caller walking squares wants `Math.max(1, cost)`.
 *
 * Dearest wins rather than the two multiplying: a square can be marked both, and a bog in front of
 * a wall is a wall.
 */
export function crossingCost(effects) {
  const has = key => (effects instanceof Set ? effects.has(key) : (effects ?? []).includes(key));
  return Math.max(
    has("impassable") ? CARDRPG.groundCost.impassable : 0,
    has("difficult") ? CARDRPG.groundCost.difficult : 0
  );
}

/**
 * **What crossing the zone costs, handed to Foundry's own measurement.**  [BUILT 2026-11-16]
 * Phase 3.
 *
 * `modifyMovementCost` is a region behaviour the application ships, and its `difficulties` are
 * per-movement-action multipliers. Attaching one makes **the ruler** charge double for difficult
 * ground while somebody drags a token across it.
 *
 * **It enforces nothing and is not meant to.** core-rules 11 is explicit that *movement is a
 * sentence the table applies*, and nothing in this system spends a Move for anybody. What changes
 * is that the number a player needs is on the screen while they are dragging rather than in
 * somebody's head -- which is the same bargain the chips made in phase 1.
 *
 * Synced rather than added, and from both writers, so unticking *difficult* on a region takes the
 * behaviour off again. A behaviour left behind by an untick is a square that costs double for a
 * reason nobody can see, which is worse than one that costs nothing.
 */
async function syncCrossing(region, ground) {
  if (!region) return;
  /* Foundry's movement cost is everybody's, so ground for one side is charged by this system's own
   * reachable-square highlight (board.mjs) and not by the ruler. */
  const walk = ground?.only ? 0 : crossingCost(ground?.effects);
  const mine = (region.behaviors ?? []).filter(b => b.getFlag?.("cardrpg", "crossing"));
  if (!walk) {
    const ids = mine.map(b => b.id);
    if (ids.length) await region.deleteEmbeddedDocuments("RegionBehavior", ids);
    return;
  }
  if (mine.length) {
    await mine[0].update({ "system.difficulties.walk": walk });
    return;
  }
  await region.createEmbeddedDocuments("RegionBehavior", [{
    type: "modifyMovementCost",
    name: "Card RPG ground",
    system: { difficulties: { walk } },
    flags: { cardrpg: { crossing: true } }
  }]);
}

/**
 * **The traps at a point**, and nothing about what one costs.  **[SPLIT 2026-12-01]**
 *
 * This file used to spring them as well, and springing now means a **saving throw** -- which needs
 * the passive scores and the fate deck, and those live in the resolver. The resolver already
 * imports this module (`groundFor`), so the work moved up rather than the dependency turning
 * round: ground says which squares are trapped and how to clear one, and `springTraps` in
 * resolve.mjs says what walking into one costs.
 */
export function trapsAt(scene, point) {
  if (!scene || !point) return [];
  return groundAt(scene, point).zones
    .filter(({ ground }) => (ground.effects ?? []).includes("trap"));
}

/** Take a zone off the map, which is what springing a one-time trap does. */
export async function clearZone(scene, regionId) {
  if (!scene || !regionId) return false;
  if (!(scene.regions?.has?.(regionId) ?? true)) return false;
  await scene.deleteEmbeddedDocuments("Region", [regionId]);
  return true;
}

/** Renew the conditions from regions under the figure, without a saving throw. */
export async function imposeGround(actor, which = null) {
  if (!actor?.update) return [];
  /* `which` is the figure that arrived, when the caller knows: an actor with two tokens on the
   * board cannot say which square to read, and the arrival hook always knows. */
  const effects = groundFor(actor, which).zones
    .map(({ ground }) => ground)
    .filter(ground => ground.condition && ground.condition in CARDRPG.conditions)
    .map(({ condition, intensity }) => ({ key: condition, value: intensity }));
  return renewConditions(actor, effects);
}

/**
 * **Ticking ground onto a region a GM drew themselves.**  [BUILT 2026-11-16]
 *
 * Phase 0 and 1 only let a **card** make ground, which answers the wrong half of the question. The
 * first thing anybody wants from this is *that rock gives cover*, and a rock is not a card: it is
 * scenery somebody drew once and the party walks behind it all evening.
 *
 * **Foundry already has the hard part and this does not rebuild it.** The Region tool draws
 * rectangles, ellipses and polygons, snaps to the grid, and persists with the scene. So the whole
 * of this is a fieldset in the region's own configuration, and what a GM does is draw a region the
 * normal way and tick what it is. Nothing here owns a drawing tool, a layer or a click handler on
 * the canvas, and that is deliberate: the one thing worse than no automation is a second,
 * worse copy of a tool the application already ships.
 *
 * Written on change rather than on submit. This is a guest in somebody else's application and the
 * less of its lifecycle it depends on, the longer it survives their next release.
 */
export function registerGroundHooks() {
  Hooks.on("renderRegionConfig", (app, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element;
    const region = app?.document;
    if (!root || !region || !game.user?.isGM) return;
    /* ApplicationV2 re-renders parts in place, so a second pass must not add a second copy. */
    if (root.querySelector(".cr-ground")) return;

    const current = region.getFlag?.("cardrpg", FLAG) ?? {};
    const ticked = new Set(current.effects ?? []);
    const box = document.createElement("fieldset");
    box.className = "cr-ground";
    const rows = Object.entries(CARDRPG.groundEffects).map(([key, label]) => {
      const on = ticked.has(key) ? " checked" : "";
      const who = ENFORCED.has(key) ? "the engine applies this" : "the table applies this";
      return `<label class="cr-ground__row" data-tooltip="${who}">`
        + `<input type="checkbox" data-ground="${key}"${on}> `
        + `${game.i18n.localize(label)}</label>`;
    }).join("");
    box.innerHTML = `<legend>${game.i18n.localize("CARDRPG.Ground.Legend")}</legend>`
      + `<div class="cr-ground__rows">${rows}</div>`
      + `<label class="cr-ground__row">`
      + `<input type="number" min="0" step="1" data-ground-damage `
      + `value="${Number(current.damage ?? 0) || 0}"> `
      + `${game.i18n.localize("CARDRPG.Ground.Damage")}</label>`
      /* **A trap may stay a trap.** A spike pit is not spent on the first man into it, and a GM who
       * draws one should not have to re-draw it every time somebody falls in. Ticked ON by default
       * because that is what a trap usually is -- and what every zone in the game was until
       * today. */
      + `<label class="cr-ground__row" `
      + `data-tooltip="${game.i18n.localize("CARDRPG.Ground.OnceHint")}">`
      + `<input type="checkbox" data-ground-once`
      + `${current.once === false ? "" : " checked"}> `
      + `${game.i18n.localize("CARDRPG.Ground.Once")}</label>`
      + `<p class="notes">${game.i18n.localize("CARDRPG.Ground.Hint")}</p>`;

    const host = root.querySelector('[data-application-part="appearance"]')
      ?? root.querySelector("form") ?? root;
    host.appendChild(box);

    box.addEventListener("change", async () => {
      const effects = [...box.querySelectorAll("input[data-ground]")]
        .filter(input => input.checked).map(input => input.dataset.ground);
      const damage = Number(box.querySelector("input[data-ground-damage]")?.value ?? 0) || 0;
      const once = !!box.querySelector("input[data-ground-once]")?.checked;
      await setGround(region, { effects, damage, once });
    });
  });
}

/**
 * **Which properties the engine acts on by itself**, which is a shorter list than the six and will
 * stay shorter for a while.
 *
 * It is here rather than in the HUD because the HUD is not the only thing that will want to say
 * it, and it is a Set rather than a flag on each config entry because `groundEffects` is a map of
 * label keys today and widening it is a phase-1 decision this phase does not need to make.
 *
 * **Saying so is the feature.** Eleven of the twelve entries that read a shadowed square are rules
 * a person applies, and the game is better for that -- *movement is a sentence the table applies*.
 * What a table cannot do is apply a rule about a square nobody can see. A chip that reads
 * *shadowed, the table applies this* is the whole of what those entries were missing.
 */
export const ENFORCED = new Set(["cover", "trap"]);

/**
 * **And the two the engine MEASURES without enforcing.**  [2026-11-16] Phase 3.
 *
 * Foundry's ruler charges double for difficult ground because a behaviour on the region says so,
 * and then nothing spends it: *movement is a sentence the table applies*. Calling that enforced
 * would be a lie on a tooltip, and calling it nothing would hide the one thing that changed. So it
 * is its own answer, and the chip says which.
 */
export const MEASURED = new Set(["difficult", "impassable"]);

/**
 * **What the square under an actor is, ready to show somebody.**
 *
 * One reader, so the HUD, a sheet and anything later all say the same words about the same square
 * and none of them has to know which properties the engine has got round to.
 */
export function groundChips(actor) {
  const here = groundFor(actor);
  const chips = [...here.effects].map(key => {
    const label = game.i18n.localize(CARDRPG.groundEffects[key] ?? key);
    return {
      key,
      label,
      enforced: ENFORCED.has(key),
      tip: ENFORCED.has(key)
        ? `You are standing in ${label}, and the engine applies it.`
        : MEASURED.has(key)
          ? `You are standing in ${label}. The ruler counts it; you spend it.`
          : `You are standing in ${label}. The table applies it.`
    };
  });
  /*
   * **Damage and the zone's condition are chips too, and they are not in `groundEffects`.**
   * [2026-11-16] Phase 2. They are fields beside the property list rather than entries in it --
   * *difficult ground, cover, and 2 damage at the start of your turn* is one zone with two
   * properties and a number -- so they are gathered here rather than looked up, and both are
   * enforced, which is the point of saying them at all.
   */
  if (here.damage > 0) {
    chips.push({
      key: "damage", label: `${here.damage} damage`, enforced: true,
      tip: `Standing here costs ${here.damage} at the start of your turn, before armour and Block.`
    });
  }
  /*
   * **And what this character alone does not feel**, which is worth a chip of its own: a Burglar
   * standing in a bog is the reason the Burglar is standing in the bog, and a HUD that simply
   * showed nothing there would hide the Tactic doing the work.
   */
  for (const key of here.ignored ?? []) {
    const label = game.i18n.localize(CARDRPG.groundEffects[key] ?? key);
    chips.push({
      key: `ignored:${key}`, label, enforced: true, ignored: true,
      tip: `This square is ${label}, and you ignore it.`
    });
  }
  for (const { ground } of here.zones) {
    const key = ground.condition;
    if (!key || !(key in CARDRPG.conditions)) continue;
    const label = game.i18n.localize(CARDRPG.conditions[key]?.label ?? key);
    const value = CARDRPG.conditions[key]?.valued ? ` ${Math.max(0, ground.intensity ?? 1)}` : "";
    if (chips.some(c => c.key === `condition:${key}`)) continue;
    chips.push({
      key: `condition:${key}`, label: `${label}${value}`, enforced: true,
      tip: `The ground keeps you ${label} while you stand in it, and lets go when you leave.`
    });
  }
  return chips;
}

/**
 * **The fight ending takes every zone the FIGHT made**, including the ones that said all fight.
 *
 * And nothing else. A region a GM drew and ticked is scenery: the rock is still a rock when the
 * goblins are dead, and a fight that tidied the map away would be the system deleting somebody's
 * work on its way out of the room.
 */
export async function clearGround(scene) {
  /*
   * **Asked for again at the moment of deleting**, because this is reached from a hook and the
   * same zones can be on their way out already -- a GM deleting the combat while the fight's own
   * `deleteCombat` handler is running is two deletes of one region, and Foundry throws on the
   * second. Reading the ids one line before using them does not make that impossible, but it
   * makes it the narrow race it should be rather than the ordinary case it was.
   */
  const mine = zonesOn(scene)
    .filter(({ ground }) => ground.fromCard)
    .map(({ region }) => region.id)
    .filter(id => scene.regions?.has?.(id) ?? true);
  if (!mine.length) return 0;
  await scene.deleteEmbeddedDocuments("Region", mine);
  return mine.length;
}
