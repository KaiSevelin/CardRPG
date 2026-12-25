/**
 * The call for a check: what the GM sets and the player answers.
 *
 * **skill-rules §2 step 1 is "the GM describes the obstacle and sets a difficulty", and the first
 * build had the player set it.** The tray offered every difficulty from Easy 3 to Heroic 9 to
 * whoever clicked their own card, so a Heroic obstacle could be attempted at Easy and nothing in
 * the software disagreed. That is not a tuning problem, it is the step the rules put first being
 * performed by the wrong person.
 *
 * So a check is two halves spoken by two people, and this module is the join:
 *
 *   - the **GM calls** it: an approach (or any), a difficulty, advantage or disadvantage, and a
 *     line of description;
 *   - the **player answers** it with one card, and chooses only what is theirs to choose -- which
 *     tool, whether to push, whether anybody helped.
 *
 * The call lives as a flag on the **active scene** rather than in a chat message, because a call is
 * a state of the table and not an event in its history: it is true until it is answered or
 * withdrawn, every client reads the same one, and `updateScene` already re-renders the tray.
 */

import { CARDRPG } from "./config.mjs";
import { usableEquipment } from "./equipment.mjs";
import { cardName, deckOf, move, moveTop, available, dealSkillHand, discardSkillCards } from "./decks.mjs";

const OBSTACLE = "obstacle";

function idsOf(ids) {
  return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
}

export function readObstacle(scene) {
  const flag = name => scene?.getFlag?.("cardrpg", name);
  const obstacle = flag(OBSTACLE);
  if (obstacle?.version === 1) return obstacle;

  // Legacy IDs agree across clients before the active GM first writes an obstacle.
  const call = flag("call") ?? null;
  const challenge = flag("challenge") ?? null;
  const legacyDebts = flag("twistDebts");
  const id = challenge?.id || call?.id || (call || challenge ? `legacy:${scene.id}` : null);
  const cast = idsOf(challenge ? challenge.who : call?.who);
  const records = Array.isArray(legacyDebts) ? legacyDebts : [];
  const debts = records.filter(debt => typeof debt?.actor === "string")
    .map((debt, index) => ({
      ...debt, id: `legacy-${index}`, obstacle: id, step: call?.id ?? null,
      kind: debt.kind === "fail" ? "fail" : "partial",
      deck: challenge?.ritual ? "ritual" : "scene"
    }));
  return { version: 1, id, cast, call, challenge, debts, choices: [] };
}

export async function writeObstacle(scene, obstacle) {
  await scene.setFlag("cardrpg", OBSTACLE, obstacle);
  return obstacle;
}

function callData({ approaches = [], dc, mode = 0, note = "", who = null } = {}) {
  return {
    id: foundry.utils.randomID(), approaches: approachList(approaches),
    dc: Number(dc) || CARDRPG.difficulties.normal,
    mode: Number(mode) || 0, note, who: who === null ? null : idsOf(who)
  };
}

/**
 * The call in front of the party, or null.
 *
 * Read off the ACTIVE scene, which is the one the players are looking at -- `game.scenes.active`
 * rather than `canvas.scene`, so a GM who has wandered off to draw next week's map does not take
 * the call with them.
 */
export function readCall(scene = game.scenes?.active) {
  const { call, cast } = readObstacle(scene);
  if (!call || typeof call !== "object") return null;
  return {
    /*
     * **A call may name several approaches.**  [2026-11-15] One obstacle often has more than one
     * honest answer: a stuck door yields to Might or to Agility, and a single-approach call made
     * the GM pick which of the two the fiction allowed before anybody had said how they were
     * doing it. An empty list is the old "any".
     */
    approaches: approachList(call.approaches ?? call.approach),
    dc: Number(call.dc) || CARDRPG.difficulties.normal,
    mode: Number(call.mode) || 0,
    note: String(call.note ?? ""),
    /*
     * **Who the call is addressed to**, as actor ids, empty for "whoever is holding a card".
     *
     * A call used to be addressed to the room, which is right for one obstacle in front of one
     * party and wrong for every shape of check that names people: a group check is a call made of
     * several characters, and an opposed one has a second side. Recording the cast on the call is
     * what lets the banner say who is answering and the panel count how many still owe a card.
     */
    who: idsOf(call.who ?? cast),
    scene: scene.id,
    id: call.id ?? ""
  };
}

/** The named cast of a call or a challenge, as actors, skipping any that have been deleted. */
export function castOf(ids) {
  return (ids ?? []).map(id => game.actors?.get(id)).filter(Boolean);
}

/** ...and as one line of names, for a banner or a chat record. */
export function describeCast(ids) {
  const names = castOf(ids).map(a => a.name);
  return names.length ? names.join(", ") : "";
}

/**
 * The approaches a call will accept, cleaned.
 *
 * One reader for a value that arrives from three places: a stored flag written by an older
 * build, the board's checkboxes, and the `@Check` enricher's word list. Empty means any.
 */
export function approachList(value) {
  const list = (Array.isArray(value) ? value : [value])
    .filter(a => typeof a === "string" && a && a !== "any" && a in CARDRPG.approaches);
  return [...new Set(list)];
}

/** Set the call. GM only: it is the GM's half of the step. */
export function setCall(options = {}) {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return null;
    const obstacle = readObstacle(scene);
    if (obstacle.challenge?.mode === "staged") return null;
    const call = callData(options);
    const next = obstacle.challenge ? { ...obstacle, call }
      : { ...obstacle, id: call.id, cast: call.who ?? [], call: { ...call, who: null } };
    await writeObstacle(scene, next);
    return readCall(scene);
  });
}

/** Withdraw the current step. Existing complications keep their original scope. */
export function clearCall() {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return;
    const obstacle = readObstacle(scene);
    await writeObstacle(scene, obstacle.challenge ? { ...obstacle, call: null }
      : { ...obstacle, id: null, cast: [], call: null });
  });
}

export function readDebts(scene = game.scenes?.active) {
  return readObstacle(scene).debts;
}

function debtContext(obstacle) {
  return { obstacle: obstacle.id, step: obstacle.call?.id ?? null,
    deck: obstacle.challenge?.ritual ? "ritual" : "scene" };
}

function addDebt(obstacle, { actor, name, kind }) {
  if (obstacle.challenge?.mode === "staged") return obstacle;
  const { debts } = obstacle;
  const context = debtContext(obstacle);
  const already = debts.find(debt => debt.actor === actor && debt.obstacle === context.obstacle
    && debt.step === context.step);
  if (already) {
    if (already.kind === "fail" || kind !== "fail") return obstacle;
    return { ...obstacle, debts: debts.map(debt => debt === already ? { ...debt, kind } : debt) };
  }
  return { ...obstacle, debts: [...debts, {
    ...context, id: foundry.utils.randomID(), actor, name: String(name ?? ""),
    kind: kind === "fail" ? "fail" : "partial"
  }] };
}

export function oweTwist(debt) {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene || !debt.actor) return null;
    const obstacle = readObstacle(scene);
    const next = addDebt(obstacle, debt);
    if (next !== obstacle) await writeObstacle(scene, next);
    return next.debts;
  });
}

function removeDebts(obstacle, debtIds) {
  const removed = new Set(debtIds);
  return {
    ...obstacle,
    debts: obstacle.debts.filter(debt => !removed.has(debt.id)),
    choices: obstacle.choices.filter(choice => !choice.debtIds.some(id => removed.has(id)))
  };
}

function shareRemainingDebts(obstacle, row) {
  if (!row?.head) return obstacle;
  return {
    ...obstacle,
    debts: obstacle.debts.map(debt => debt.obstacle === row.obstacle && debt.step === row.step
      && debt.deck === row.deck && !row.debtIds.includes(debt.id)
      ? { ...debt, shared: true } : debt)
  };
}

/** Compatibility API for a GM waiving every debt or all debts of named actors. */
export function forgiveDebts(actorIds = null) {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return;
    const obstacle = readObstacle(scene);
    const targets = obstacle.debts.filter(debt => !actorIds || actorIds.includes(debt.actor))
      .map(debt => debt.id);
    const next = debtRows(obstacle).filter(row => row.debtIds.every(id => targets.includes(id)))
      .reduce(shareRemainingDebts, obstacle);
    await writeObstacle(scene, removeDebts(next, targets));
  });
}

export function forgiveTwist(debtId) {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return;
    const obstacle = readObstacle(scene);
    const row = debtRows(obstacle).find(entry => entry.id === debtId);
    if (row) await writeObstacle(scene, removeDebts(shareRemainingDebts(obstacle, row), row.debtIds));
  });
}

/** Group debts by the step that caused them, with at most two rows per step. */
function debtRows(obstacle) {
  const reserved = new Set(obstacle.choices.flatMap(choice => choice.debtIds));
  const groups = new Map();
  for (const debt of obstacle.debts) {
    if (reserved.has(debt.id)) continue;
    const key = JSON.stringify([debt.obstacle, debt.step, debt.deck]);
    const group = groups.get(key) ?? [];
    group.push(debt);
    groups.set(key, group);
  }

  const rank = debt => debt.kind === "fail" ? 0 : 1;
  return [...groups.values()].flatMap(group => {
    const [worst, ...rest] = group.sort((a, b) => rank(a) - rank(b));
    const entry = (debts, label, head = false) => {
      const debtIds = debts.map(debt => debt.id);
      return {
        id: [...debtIds].sort().join(","), debtIds, label,
        ids: debts.map(debt => debt.actor),
        kind: debts.some(debt => debt.kind === "fail") ? "fail" : "partial",
        deck: worst.deck, deckLabel: worst.deck === "ritual" ? "Ritual twist" : "Twist",
        obstacle: worst.obstacle, step: worst.step,
        shared: debts.length > 1, head
      };
    };
    const shared = debts => {
      const names = debts.map(debt => debt.name).filter(Boolean);
      const label = names.length > 2
        ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`
        : names.join(" and ");
      return entry(debts, label || game.i18n.localize("CARDRPG.Twist.TheRest"));
    };
    if (group.some(debt => debt.shared)) return [shared(group)];
    const out = [entry([worst], worst.name || game.i18n.localize("CARDRPG.Twist.Someone"), true)];
    if (rest.length) out.push(shared(rest));
    return out;
  });
}

export function twistQueue(scene = game.scenes?.active) {
  return debtRows(readObstacle(scene));
}

/** How a call reads in one line, for the banner and for a chat record. */
export function describeCall(call) {
  if (!call) return "";
  /* "Might or Agility", because that is what the GM said and what the player has to choose
   * between. The separator is a word rather than a comma: a list reads as a requirement. */
  const approach = call.approaches.length
    ? call.approaches
      .map(a => game.i18n.localize(CARDRPG.approaches[a]?.label ?? a))
      .join(` ${game.i18n.localize("CARDRPG.Check.Or")} `)
    : game.i18n.localize("CARDRPG.Check.AnyApproach");
  const edge = call.mode > 0 ? game.i18n.localize("CARDRPG.Check.Advantage")
    : call.mode < 0 ? game.i18n.localize("CARDRPG.Check.Disadvantage") : "";
  return [String(call.dc), approach, edge].filter(Boolean).join(" · ");
}

/**
 * Whether this card can answer this call.
 *
 * §2: *the approach must fit the description* -- you can climb a wall with Might or Agility but not
 * with Presence. When the GM has named an approach the engine can hold the line, and a wild serves
 * any, which is the whole reason an Inspiration is worth a slot that could have held a 3.
 */
export function cardAnswers(card, call) {
  if (!card) return false;
  if (!call || !call.approaches.length) return (card.system?.value ?? 0) >= 0;
  /* Any ONE of them is enough: the call is a list of ways in, not a list of requirements. */
  return call.approaches.some(a => !!card.system?.serves?.(a));
}

/**
 * The best equipped tool for this approach, or null.
 *
 * **Offered first rather than chosen**, which is a correction.  [2026-11-15]
 *
 * This used to pre-select it, and the comment that justified it conceded the whole case against
 * it in its own last sentence: *a tool's bonus is situational -- `Shadow +2 (locks and
 * mechanisms)` is not a bonus to every Shadow check, and only the table can say whether this is
 * a lock.* A modifier that defaults to ON is a modifier that gets applied, because clearing it
 * requires noticing it, and the player holding the tool is the last person who will.
 *
 * It read worst on the plainest case: a **Climbing Rope** is `Might +2 (climbing)`, and
 * every Might check in the game -- shoving a stuck door, holding a portcullis, breaking a
 * cart axle -- came pre-loaded with two points of rope.
 *
 * So this now decides what to offer FIRST, and the dialog defaults to no tool. It is the same
 * arrangement the training claim is under, for the same reason: the engine knows what you are
 * carrying and only the table knows whether it helps here.
 */
export function bestTool(actor, approach) {
  const tools = (actor?.items ?? []).filter(i => usableEquipment(i)
    && i.system.bonus?.approach
    && (i.system.bonus.approach === approach || i.system.bonus.approach === "any"));
  if (!tools.length) return null;
  return tools.sort((a, b) => skillToolBonus(actor, b, approach).value
    - skillToolBonus(actor, a, approach).value || a.name.localeCompare(b.name))[0];
}

export function skillToolBonus(actor, item, approach) {
  const bonus = item?.system?.bonus;
  const serves = bonus && (bonus.approach === approach || bonus.approach === "any");
  return { trained: true, value: serves ? (bonus.value ?? 0) : 0 };
}

/**
 * **Everyone who could help, and it is not an ownership question.**  **[FIXED 2026-12-06]**
 *
 * This returned a **count of the other characters the acting user owns**, and at a table where
 * each player owns one character that is **zero** -- so the one option in the whole check that
 * needs another person was offered to nobody, in every game that has more than one player.
 * skill-rules 2 says *another character plays any card and describes how they help*; whose
 * keyboard that character sits behind is not in the rule.
 *
 * The acting player chooses a character. That character's owner chooses their own card.
 */
export function helpOptions(actor) {
  return game.actors.filter(a => a.type === "character" && a.id !== actor?.id
    && canHelp(a) && helpOwner(a));
}

function canHelp(actor) {
  const challenge = readChallenge();
  return challenge?.mode !== "staged" && !challenge?.won && !challenge?.lost
    && (!challenge?.who.length || challenge.who.includes(actor?.id));
}

/**
 * **What a helper's card is worth**, which is the card and not a number somebody typed.
 *
 * skill-rules 2: *+1, or +2 if their card has the same approach*. The approach is on the card, so
 * neither figure is a choice -- picking the card picks the bonus, and a player cannot claim the
 * two by saying so.
 */
export function helpWorth(card, approach) {
  if (!card) return 0;
  return card.system?.approach && card.system.approach === approach ? 2 : 1;
}

function helpOwner(actor) {
  const player = game.users?.find(user =>
    user.active && !user.isGM && actor.testUserPermission(user, "OWNER"));
  if (player) return player;
  const gm = game.users?.activeGM;
  return gm && actor.testUserPermission(gm, "OWNER") ? gm : null;
}

const pendingHelp = new Map();
const HELP_TIMEOUT = 60_000;

/** Ask the ally's owner to choose and spend a card before the acting character draws fate. */
export async function askForHelp(actor, ally, approach, scope) {
  if (!ally || ally.id === actor.id || !canHelp(ally)) return null;
  const owner = helpOwner(ally);
  if (!owner) return null;
  const request = {
    id: foundry.utils.randomID(), actor: actor.id, ally: ally.id, approach,
    requester: game.user.id, owner: owner.id, scope, expires: Date.now() + HELP_TIMEOUT
  };
  if (owner.id === game.user.id) return offerHelp(request);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingHelp.delete(request.id);
      resolve(null);
    }, HELP_TIMEOUT);
    pendingHelp.set(request.id, { owner: owner.id, finish: value => {
      clearTimeout(timer);
      pendingHelp.delete(request.id);
      resolve(value);
    } });
    const esc = foundry.utils.escapeHTML;
    ChatMessage.create({
      whisper: [owner.id, game.user.id],
      content: `<p>${esc(actor.name)} asks ${esc(ally.name)} for help.</p>`,
      flags: { cardrpg: { helpRequest: request } }
    }).catch(error => {
      clearTimeout(timer);
      pendingHelp.delete(request.id);
      reject(error);
    });
  });
}

async function offerHelp(request) {
  const ally = game.actors?.get(request.ally);
  const actor = game.actors?.get(request.actor);
  if (request.expires <= Date.now() || !actor || !ally || actor.id === ally.id
    || !actor.testUserPermission(game.users?.get?.(request.requester) ?? game.user, "OWNER")
    || !ally.testUserPermission(game.user, "OWNER")
    || !sameScope(request.scope) || !canAnswerCheck(actor) || !canHelp(ally)) return null;

  const hand = deckOf(ally, "skillHand");
  const cards = available(hand).filter(card => card.type === "skill");
  if (!cards.length) return null;
  const esc = foundry.utils.escapeHTML;
  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: "Help with a check" },
    content: `<p>${esc(actor.name)} asks ${esc(ally.name)} for help. Choose a card to play.</p>
      <label>Card <select name="card">${cards.map(card =>
        `<option value="${card.id}">${esc(card.name)} (+${helpWorth(card, request.approach)})</option>`
      ).join("")}</select></label>
      <label>How you help <input name="how" type="text"></label>`,
    ok: { label: "Play to help", callback: (_event, button) => ({
      id: button.form.elements.card.value, how: button.form.elements.how.value.trim()
    }) },
    rejectClose: false
  });
  if (!choice) return null;
  return inTurn(async () => {
    if (request.expires <= Date.now() || !sameScope(request.scope)
      || !canAnswerCheck(actor) || !canHelp(ally)) return null;
    const card = hand.cards.get(choice.id);
    if (card?.type !== "skill") return null;
    const moved = await discardSkillCards(ally, [card.id]);
    if (!moved.length) return null;
    return {
      ally: ally.id, allyName: ally.name, cardName: card.name, how: choice.how,
      bonus: helpWorth(card, request.approach)
    };
  });
}

async function handleHelpMessage(message, userId) {
  const author = userId ?? message.author?.id ?? message.user?.id ?? message.user;
  const request = message.getFlag("cardrpg", "helpRequest");
  if (request?.owner === game.user.id && author === request.requester
    && request.requester !== game.user.id) {
    const helper = await offerHelp(request);
    await ChatMessage.create({
      whisper: [request.requester, game.user.id],
      content: `<p>${helper ? "Help was given." : "No card was played to help."}</p>`,
      flags: { cardrpg: { helpReply: { id: request.id, helper } } }
    });
  }

  const reply = message.getFlag("cardrpg", "helpReply");
  const pending = pendingHelp.get(reply?.id);
  if (pending && author === pending.owner) pending.finish(reply.helper ?? null);
}

/* -------------------------------------------- */
/*  Challenges (skill-rules 3)                  */
/* -------------------------------------------- */

/**
 * A challenge: two tracks, and the only part of section 3 that is arithmetic.
 *
 * **Progress** is how much you need to achieve and **Pressure** is how much can go wrong first, and
 * the table that moves them is exact: Critical +2 progress, Success +1, Partial +1 and +1, Fail +1
 * pressure and a twist. Because `checkOutcome` already decides which of the four a check produced
 * (resolve.mjs), the whole of this is a lookup -- which is why it is worth building at all, and why
 * it could not have been built before a check resolved.
 *
 * It lives beside the call, on the active scene, for the same reason: a challenge is a state of the
 * table, several people act into it, and nobody's sheet owns it.
 */
/** The table of section 3, as data: what each result does to the two tracks. */
export const TRACK_MOVES = {
  critical: { progress: 2, pressure: 0, twist: false },
  success: { progress: 1, pressure: 0, twist: false },
  partial: { progress: 1, pressure: 1, twist: true },
  fail: { progress: 0, pressure: 1, twist: true }
};

/**
 * **One writer for the challenge flag, because there were three and each rebuilt it by hand.**
 *
 * `startChallenge`, `advanceChallenge` and the Catch Breath branch each wrote the whole object
 * out field by field -- five named keys, three times -- so a sixth field would have survived in
 * whichever of them was edited and been dropped by the other two. That is not a hypothetical: the
 * two fields added below would have vanished on the first check of any challenge.
 *
 * The active GM settles requests one at a time so each check or Catch Breath sees the latest
 * scene flags. A failed operation does not stop future work.
 */
let bookkeeping = Promise.resolve();
export function inTurn(work) {
  const next = bookkeeping.then(work, work);
  bookkeeping = next.catch(() => {});
  return next;
}

function challengeView(obstacle) {
  const { challenge, cast } = obstacle;
  if (!challenge || typeof challenge !== "object") return null;
  if (challenge.mode === "staged") return challenge;
  const progress = Math.max(0, Number(challenge.progress) || 0);
  const pressure = Math.max(0, Number(challenge.pressure) || 0);
  const progressMax = Math.max(1, Number(challenge.progressMax) || 5);
  const pressureMax = Math.max(1, Number(challenge.pressureMax) || 3);
  return {
    id: challenge.id ?? obstacle.id ?? "", progress, pressure, progressMax, pressureMax,
    note: String(challenge.note ?? ""), who: cast,
    won: progress >= progressMax,
    lost: progress < progressMax && pressure >= pressureMax,
    ritual: !!challenge.ritual
  };
}

export function readChallenge(scene = game.scenes?.active) {
  return challengeView(readObstacle(scene));
}

export function checkScope(scene = game.scenes?.active) {
  const obstacle = readObstacle(scene);
  return { scene: scene?.id ?? null, obstacle: obstacle.id,
    call: obstacle.call ? obstacle.call.id ?? "" : null,
    challenge: challengeView(obstacle)?.id ?? null };
}

export function sameScope(scope, scene = game.scenes?.active) {
  if (!scope) return false;
  const live = checkScope(scene);
  return (scope.scene ?? null) === live.scene && (scope.call ?? null) === live.call
    && (scope.challenge ?? null) === live.challenge
    && (!Object.hasOwn(scope, "obstacle") || (scope.obstacle ?? null) === live.obstacle);
}

export function canAnswerCheck(actor, scene = game.scenes?.active) {
  const call = readCall(scene);
  const challenge = readChallenge(scene);
  return challenge?.mode !== "staged" && !challenge?.won && !challenge?.lost
    && (!challenge?.who.length || challenge.who.includes(actor?.id))
    && (!call?.who.length || call.who.includes(actor?.id));
}

function canBreathe(actor, scene) {
  const live = readChallenge(scene);
  return !!live && live.mode !== "staged" && !live.won && !live.lost && (!live.who.length || live.who.includes(actor?.id));
}

/** Start the tracks and the first check on a single scene update. */
export function startChallenge({
  progressMax = 5, pressureMax = 3, note = "", ritual = false, who = [], check = null
} = {}) {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return null;
    const obstacle = readObstacle(scene);
    if (obstacle.challenge) return null;
    const id = foundry.utils.randomID();
    const next = {
      ...obstacle, id, cast: idsOf(who),
      call: check ? callData(check) : null,
      challenge: {
        id, progress: 0, pressure: 0,
        progressMax: Math.max(1, Number(progressMax) || 5),
        pressureMax: Math.max(1, Number(pressureMax) || 3),
        note, ritual: !!ritual
      }
    };
    await writeObstacle(scene, next);
    return challengeView(next);
  });
}

/** End the obstacle. Its unresolved twists remain available to the GM. */
export function endChallenge() {
  const scene = game.scenes?.active;
  return inTurn(async () => {
    if (!game.user.isGM || !scene) return;
    const obstacle = readObstacle(scene);
    if (!obstacle.challenge || obstacle.challenge.mode === "staged") return;
    await writeObstacle(scene, { ...obstacle, id: null, cast: [], call: null, challenge: null });
  });
}

function moveTracks(obstacle, move) {
  const live = challengeView(obstacle);
  if (!live || live.mode === "staged" || live.won || live.lost || !move) return obstacle;
  return {
    ...obstacle,
    challenge: {
      ...obstacle.challenge,
      progress: live.progress + move.progress, pressure: live.pressure + move.pressure
    }
  };
}

async function commitObstacle(scene, before, after) {
  if (before === after) return;
  await writeObstacle(scene, after);
  const was = challengeView(before);
  const now = challengeView(after);
  if (!now || (was?.progress === now.progress && was?.pressure === now.pressure)) return;
  const ending = now.won ? game.i18n.localize("CARDRPG.Challenge.Won")
    : now.lost ? game.i18n.localize("CARDRPG.Challenge.Lost") : "";
  const line = `Progress ${now.progress}/${now.progressMax} ? Pressure ${now.pressure}/${now.pressureMax}`;
  await ChatMessage.create({
    content: `<div class="cardrpg"><p>${line}${ending ? ` &mdash; <strong>${ending}</strong>` : ""}</p></div>`
  });
}

export function advanceChallenge(outcome) {
  if (!Object.hasOwn(TRACK_MOVES, outcome)) return null;
  const scene = game.scenes?.active;
  const scope = checkScope(scene);
  return inTurn(() => sameScope(scope, scene) ? advanceOnce(scene, TRACK_MOVES[outcome]) : null);
}

async function advanceOnce(scene, move) {
  if (!game.user.isGM || !scene) return null;
  const obstacle = readObstacle(scene);
  const next = moveTracks(obstacle, move);
  if (next === obstacle) return null;
  await commitObstacle(scene, obstacle, next);
  return challengeView(next);
}

/**
 * **Regroup** (skill-rules 3): the skill side's breather, and it is not the combat Catch Breath.
 * It was called Catch Breath too until the rules review (C7) gave it its own name, so the code
 * still says `catchBreath...` and `breathe` where only players would have read the difference.
 *
 * Four steps in the order the rules give them, and the first is the price: **Pressure +1**, because
 * the other side gets the time you took. Then the discard comes back, one card of your choice is
 * set aside as Spent until your next rest, and you draw up to hand size.
 *
 * The Spent card is the player's choice and the engine does not make it: it is the same shape as a
 * prune (leveling 4), where only the player knows which card they can do without today.
 */
export async function catchBreathInChallenge(actor, spentCardId = null) {
  const scene = game.scenes?.active;
  if (!canBreathe(actor, scene)) {
    ui.notifications.info(game.i18n.localize("CARDRPG.Challenge.NotInOne"));
    return null;
  }
  const scope = checkScope(scene);
  if (isActiveGM()) return inTurn(() => catchBreathOnce(actor, spentCardId, scope, scene));
  const gm = game.users?.activeGM;
  if (!gm) return ui.notifications.warn("A GM must be connected to record a Regroup.");
  return ChatMessage.create({
    whisper: [gm.id, game.user.id],
    content: "<p>Regroup requested.</p>",
    flags: { cardrpg: { breathRequest: { actor: actor.id, spentCardId, scope } } }
  });
}

/** Cards really available to set aside, from either side of the recovery. */
export function breathOptions(actor) {
  return [...available(deckOf(actor, "skill")), ...available(deckOf(actor, "skillDiscard"))]
    .filter(card => card.type === "skill");
}

async function catchBreathOnce(actor, spentCardId, scope, scene) {
  if (!sameScope(scope, scene) || !canBreathe(actor, scene)) return null;
  const deck = deckOf(actor, "skill");
  const discard = deckOf(actor, "skillDiscard");
  const spent = deckOf(actor, "actionSpent");
  if (!deck || !discard || !spent) return null;

  /* The discard comes back here and nowhere else on the skill side: a rest is the only other way
   * (skill-rules 1), which is why dealing a hand must never touch it. */
  const source = [deck, discard].find(stack => available(stack)
    .some(card => card.id === spentCardId && card.type === "skill"));
  if (!source || !(await move(source, spent, [spentCardId])).length) return null;
  const ids = available(discard).map(card => card.id);
  await move(discard, deck, ids);
  const returned = ids.filter(id => !discard.cards.has(id)).length;
  await deck.shuffle({ chatNotification: false });
  const { drawn } = await dealSkillHand(actor, { newScene: false });

  await advanceOnce(scene, { progress: 0, pressure: 1 });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>Regroup</strong> &mdash; `
      + `${returned} back into the skill deck, ${drawn} drawn, and the other side got the time.`
      + "</p></div>"
  });
  return { returned, drawn };
}

/* -------------------------------------------- */
/*  Twists (skill-rules 4)                      */
/* -------------------------------------------- */

/** The GM's deck and its discard, by the tag setup stamped on them. */
/**
 * The two stacks of a twist deck, by which deck it is.
 *
 * `"scene"` is the GM's general deck and `"ritual"` the one whose failures are about the thing
 * being lifted (skill-rules 6). A **tag prefix** rather than two functions, because the only
 * difference between them is which pile is read -- and a second copy of this would be a second
 * place to remember when a third deck arrives.
 */
function twistStacks(which = "scene") {
  const prefix = which === "ritual" ? "ritual-twist" : "twist";
  const find = tag => game.cards?.find(d => d.getFlag("cardrpg", "cardrpgContent") === tag) ?? null;
  return { deck: find(`${prefix}-deck`), discard: find(`${prefix}-discard`) };
}

/**
 * Draw a twist, or two to pick from.
 *
 * **A button and never a consequence.** skill-rules 4 is explicit: *the GM can always choose a cost
 * directly... the deck is there for when inspiration runs out, not to override the GM*, and *never
 * force a twist that makes no sense -- put it back and draw again*. So nothing in the engine draws
 * one on a Fail; the message says one is owed and the GM decides whether the deck is what they
 * want. Two-and-pick is the same button with a flag, for a dramatic failure or a card that does not
 * fit the scene.
 *
 * Reshuffled when it runs out, which is the only shuffle rule the deck has.
 */
/*
 * **A staged challenge's Twist, drawn by the GM after a Partial.**  [BUILT 2026-12-25]
 *
 * The same scene deck the owed-twist row draws from, one card, whispered to the GM. It changes no
 * track: a staged challenge counts failures, not Pressure, so Time is the GM's to read. A Burn
 * card is paid by the lead (`payTwistBurns`), which the caller starts once the queue is free.
 */
// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function stageTwist(label) {
  const {deck,discard} = twistStacks("scene");
  if (!deck || !discard) return null;
  if (!available(deck).length) {
    await move(discard,deck,available(discard).map(c=>c.id));
    await deck.shuffle({chatNotification:false});
  }
  const [card] = await moveTop(deck,discard,1);
  if (!card) return null;
  const drawn = { name: cardName(card), cost: card.system?.cost ?? "", ward: "",
    pressure: card.system?.pressure ?? 0, gives: !!card.system?.gives, burn: card.system?.burn ?? 0 };
  await sayTwist([drawn], label);
  return drawn;
}
/** Pay a drawn Twist's Burn for these actors: each picks their own card. */
export function payTwistBurns(cards, actorIds) {
  return payBurns(cards, actorIds);
}

// Called from inside the staged challenge queue. Do not enqueue a second GM action.
export async function ritualMishap(work, label) {
  const {deck,discard} = twistStacks("ritual");
  if (!deck || !discard) return null;
  if (!available(deck).length) {
    await move(discard,deck,available(discard).map(c=>c.id));
    await deck.shuffle({chatNotification:false});
  }
  const [card] = await moveTop(deck,discard,1);
  if (!card) return null;
  const { RITUAL_TWISTS } = await import("./content/harm.mjs");
  const name=cardName(card);
  const ward = card.system.ward || RITUAL_TWISTS.find(t=>t.name===name)?.ward;
  const {spendWard}=await import("./challenges/recipe-rules.mjs");
  const {blocked,remaining}=spendWard(work.wards,{ward});
  work.wards=remaining;
  await sayTwist([{name,ward,cost:blocked ? "Ward spent. Consequence prevented." : card.system.cost}],label);
  return {name,blocked};
}

export async function drawTwist({ two = false, pay = null, label = "", debt = null } = {}) {
  const scene = game.scenes?.active;
  let owed = null;
  const result = await inTurn(async () => {
    if (!game.user.isGM || !scene) return null;
    const obstacle = readObstacle(scene);
    const rows = debtRows(obstacle);
    const row = debt ? rows.find(entry => entry.id === debt)
      : pay?.length ? rows.find(entry => entry.ids.length === pay.length
        && entry.ids.every(id => pay.includes(id))) : null;
    if ((debt || pay?.length) && !row) return null;

    const origin = row ?? debtContext(obstacle);
    const { deck, discard } = twistStacks(origin.deck);
    if (!deck || !discard) {
      ui.notifications.warn(game.i18n.localize("CARDRPG.Twist.NoDeck"));
      return null;
    }

    const want = two ? 2 : 1;
    if (available(deck).length < want) {
      await move(discard, deck, available(discard).map(card => card.id));
      await deck.shuffle({ chatNotification: false });
    }
    const taken = await moveTop(deck, discard, want);
    if (!taken.length) return null;
    const drawn = taken.map(card => ({
      name: card.name, cost: card.system?.cost ?? "", ward: card.system?.ward ?? "",
      pressure: card.system?.pressure ?? 0, gives: !!card.system?.gives, burn: card.system?.burn ?? 0
    }));
    const heading = label || (row ? `${row.label}${row.shared ? " (shared)" : ""}` : "");
    const debtIds = row?.debtIds ?? [];
    const grouped = shareRemainingDebts(obstacle, row);

    if (two && drawn.length > 1) {
      // The scene stores ownership of the pending choice, while its faces stay in a GM whisper.
      const id = foundry.utils.randomID();
      const message = await sayTwist(drawn, heading, id);
      await writeObstacle(scene, {
        ...grouped, choices: [...grouped.choices, {
          id, message: message.id, label: heading, debtIds,
          obstacle: origin.obstacle, step: origin.step, deck: origin.deck
        }]
      });
      return drawn;
    }

    const next = applyTwistPressure(removeDebts(grouped, debtIds), origin, drawn[0]);
    await commitObstacle(scene, obstacle, next);
    await sayTwist(drawn, heading);
    owed = { cards: drawn, ids: row?.ids ?? [] };
    return drawn;
  });
  // Paid outside the queue: the owner may take a while to pick, and nothing else should wait.
  if (owed) await payBurns(owed.cards, owed.ids);
  return result;
}

/*
 * **[RULED 2026-12-25] A Burn Twist is paid, not narrated.**
 *
 * Whoever the Twist was drawn for discards one approach card of their own choice, and that slot
 * stays empty until the GM ends the scene or they rest (the hand refills to one fewer). The owner
 * picks on their own client; for a player who is not connected, or who closes the prompt, the GM
 * picks. A Doubt is never offered: shedding one would be a gift.
 */
async function pickBurn(actor, cards) {
  return foundry.applications.api.DialogV2.wait({
    window: { title: "Burn 1 · " + actor.name },
    content: `<div class="cardrpg"><p>A Burn Twist: discard one approach card. Its slot stays `
      + `empty until the scene ends.</p></div>`,
    buttons: cards.map(c => ({ action: c.id, label: cardName(c) })),
    modal: true, rejectClose: false
  });
}
const burnable = actor => (deckOf(actor, "skillHand")?.cards.contents ?? []).filter(c => c.type !== "doubt");
export async function burnApproach(actorId, count = 1) {
  const actor = game.actors?.get(actorId);
  if (!actor || !deckOf(actor, "skillHand")) return 0;
  let paid = 0;
  for (let i = 0; i < count; i++) {
    const cards = burnable(actor);
    if (!cards.length) break;
    const owner = game.users?.find(u => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"));
    let id = null;
    if (owner) {
      try { id = await owner.query("cardrpg.burnApproach", { actor: actor.id }, { timeout: 120000 }); }
      catch { id = null; }
    }
    if (!cards.some(c => c.id === id)) id = await pickBurn(actor, cards);
    if (!cards.some(c => c.id === id)) id = cards[Math.floor(Math.random() * cards.length)].id;
    const name = cardName(cards.find(c => c.id === id));
    await discardSkillCards(actor, [id]);
    await actor.setFlag("cardrpg", "burnedSlots", (Number(actor.getFlag("cardrpg", "burnedSlots")) || 0) + 1);
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="cardrpg"><p><strong>${foundry.utils.escapeHTML(actor.name)}</strong> burns `
        + `<em>${foundry.utils.escapeHTML(name)}</em>. The slot stays empty until the scene ends.</p></div>` });
    paid++;
  }
  return paid;
}
async function payBurns(cards, actorIds) {
  const owed = cards.reduce((n, c) => n + (Number(c?.burn) || 0), 0);
  if (!owed) return;
  for (const id of new Set(actorIds)) await burnApproach(id, owed);
}

function cardsForChoice(choice) {
  return game.messages?.get(choice.message)?.getFlag?.("cardrpg", "twistChoices") ?? [];
}

/** Select one drawn card, or pass null to settle the cost by narration. */
export async function chooseTwist(choiceId, index) {
  const scene = game.scenes?.active;
  let owed = null;
  const result = await inTurn(async () => {
    if (!game.user.isGM || !scene) return null;
    const obstacle = readObstacle(scene);
    const choice = obstacle.choices.find(entry => entry.id === choiceId);
    if (!choice) return null;
    const selected = Number.isInteger(index) ? cardsForChoice(choice)[index] : null;
    if (index !== null && !selected) return null;
    const owing = obstacle.debts.filter(debt => choice.debtIds.includes(debt.id)).map(debt => debt.actor);
    const cleared = removeDebts(obstacle, choice.debtIds);
    const next = applyTwistPressure({
      ...cleared, choices: cleared.choices.filter(entry => entry.id !== choiceId)
    }, choice, selected);
    await commitObstacle(scene, obstacle, next);
    if (selected) await sayTwist([selected], choice.label);
    if (selected) owed = { cards: [selected], ids: owing };
    return selected ?? { waived: true };
  });
  if (owed) await payBurns(owed.cards, owed.ids);
  return result;
}

function applyTwistPressure(obstacle, origin, selected) {
  const extra = Number(selected?.pressure) || 0;
  if (!extra || !obstacle.challenge || obstacle.challenge.mode === "staged" || obstacle.id !== origin.obstacle) return obstacle;
  // A terminal result stays terminal. Extra Pressure can still record the cost of the same win.
  const live = challengeView(obstacle);
  return { ...obstacle, challenge: { ...obstacle.challenge, pressure: live.pressure + extra } };
}

function sayTwist(cards, label, choiceId = null) {
  const esc = foundry.utils.escapeHTML;
  const heading = label ? `<p class="cr-note">${esc(label)}</p>` : "";
  const body = cards.map(twist => `<p><strong>${esc(twist.name)}</strong>`
    + (twist.ward ? ` · Ward: ${esc(twist.ward)}` : "")
    + `${twist.pressure ? ` (−${twist.pressure} failure allowed)` : ""}`
    + `${twist.gives ? " &mdash; this one gives" : ""}<br>${esc(twist.cost)}</p>`).join("");
  return ChatMessage.create({
    whisper: ChatMessage.getWhisperRecipients("GM"),
    content: `<div class="cardrpg">${heading}${choiceId
      ? "<p><em>Choose a twist in the tray.</em></p>" : ""}${body}</div>`,
    ...(choiceId ? { flags: { cardrpg: { twistChoices: cards } } } : {})
  });
}

export function twistCounts() {
  const obstacle = readObstacle(game.scenes?.active);
  const kind = debtContext(obstacle).deck;
  const { deck, discard } = twistStacks(kind);
  return {
    deck: available(deck).length,
    discard: discard?.cards?.size ?? 0,
    exists: !!deck,
    kind,
    label: kind === "ritual" ? "Ritual twist" : "Twist",
    queue: debtRows(obstacle),
    choices: game.user.isGM ? obstacle.choices.map(choice => ({
      id: choice.id, label: choice.label, cards: cardsForChoice(choice)
    })) : [],
    needed: obstacle.debts.length > 0 || obstacle.choices.length > 0
  };
}

/* -------------------------------------------- */
/*  The one hook that records a result          */
/* -------------------------------------------- */

function isActiveGM() {
  return game.users?.activeGM?.isSelf ?? game.user.isGM;
}

export function registerCheckHooks() {
  /* The owner's half of a Burn Twist: pick the card on the client that holds the hand. */
  if (globalThis.CONFIG?.queries) CONFIG.queries["cardrpg.burnApproach"] = async ({ actor: id }) => {
    const actor = game.actors?.get(id);
    if (!actor?.isOwner) return null;
    const cards = burnable(actor);
    return cards.length ? pickBurn(actor, cards) : null;
  };
  Hooks.on("createChatMessage", (message, _options, userId) => {
    const flag = key => message.getFlag?.("cardrpg", key);
    if (flag("helpRequest") || flag("helpReply")) return handleHelpMessage(message, userId);
    if (!isActiveGM()) return;

    const scene = game.scenes?.active;
    const breath = flag("breathRequest");
    if (breath) {
      const actor = game.actors?.get(breath.actor);
      const user = game.users?.get?.(userId ?? message.author?.id);
      if (!actor || !user || !actor.testUserPermission(user, "OWNER")) return;
      return inTurn(async () => {
        const done = await catchBreathOnce(actor, breath.spentCardId, breath.scope, scene);
        if (!done) await ChatMessage.create({
          whisper: [user.id], content: "<p>Regroup could not be completed. The challenge or card may have changed.</p>"
        });
      });
    }

    const outcome = flag("outcome");
    const trackMove = Object.hasOwn(TRACK_MOVES, outcome) ? TRACK_MOVES[outcome] : null;
    if (!trackMove) return;
    const scope = flag("checkScope");
    const actor = flag("who");
    return inTurn(async () => {
      if (!actor || !sameScope(scope, scene) || !canAnswerCheck({ id: actor }, scene)) return;
      if (!scene) return;
      const obstacle = readObstacle(scene);
      let next = moveTracks(obstacle, trackMove);
      if (trackMove.twist) {
        next = addDebt(next, { actor, name: flag("whoName"), kind: outcome });
        const helper = flag("helper");
        if (outcome === "fail" && helper) {
          next = addDebt(next, { actor: helper, name: flag("helperName"), kind: outcome });
        }
      }
      await commitObstacle(scene, obstacle, next);
    });
  });
}
