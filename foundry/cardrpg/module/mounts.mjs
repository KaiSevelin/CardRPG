/**
 * **Mounts: getting on, getting off, and being thrown.**  **[RULED 2026-12-13]**
 *
 * A horse is its own figure, and it carries its rider: the rider's token sits on the horse's and
 * moves with it. It never takes a turn and never attacks; a Move half the rider plays moves it the
 * card's number and what the horse carries on top of it (`carries`: Riding Horse 3, Warhorse 2;
 * `moveAsPlayed`, data/actors.mjs). Getting on or off is the rider's Move
 * half. A rider is **thrown** -- Prone, in a square beside the horse, the link gone -- when:
 *
 *  - the horse drops to 0 Health;
 *  - the rider is pushed or pulled (`forceMove`, resolve.mjs);
 *  - the rider is made Prone;
 *  - the horse is Stunned and the rider fails an Agility 5 save (a Partial leaves them Off-Balance
 *    in the saddle).
 *
 * An untrained rider's attacks from the saddle draw fate with disadvantage (`advantageFor`).
 */

import { MOUNT_FLAG, RIDER_FLAG, isMount, isMounted, mountTokenOf, riderTokenOf } from "./mount-link.mjs";
import { squaresBetween } from "./board.mjs";
import { resolveCondition } from "./resolve.mjs";

const say = (actor, text) => ChatMessage.create({
  speaker: ChatMessage.getSpeaker({ actor }),
  content: `<div class="cardrpg"><p>${text}</p></div>`
});
const named = doc => `<strong>${foundry.utils.escapeHTML(doc?.name ?? "")}</strong>`;

/** The rider's own token on the scene the horse is on. */
function riderTokenFor(rider, scene = canvas?.scene) {
  return rider?.getActiveTokens?.(false, true)?.find(t => !scene || t.parent === scene) ?? null;
}

/**
 * **A free square beside the horse**, for a rider getting off or thrown. Nearest the rider's own
 * square first; a square under another figure is not free. Null when the horse is boxed in, and
 * the rider then stays where they are.
 */
export function squareBeside(horseToken, riderToken) {
  const scene = horseToken?.parent;
  const grid = scene?.grid?.size ?? 100;
  if (!scene) return null;
  const w = horseToken.width ?? 1;
  const h = horseToken.height ?? 1;
  const col = Math.round(horseToken.x / grid);
  const row = Math.round(horseToken.y / grid);
  const covered = new Set();
  for (const t of scene.tokens) {
    if (t.id === horseToken.id || t.id === riderToken?.id) continue;
    const c0 = Math.round(t.x / grid);
    const r0 = Math.round(t.y / grid);
    for (let c = 0; c < (t.width ?? 1); c++) for (let r = 0; r < (t.height ?? 1); r++) {
      covered.add(`${c0 + c},${r0 + r}`);
    }
  }
  const cols = Math.floor((scene.dimensions?.width ?? 0) / grid);
  const rows = Math.floor((scene.dimensions?.height ?? 0) / grid);
  const ring = [];
  for (let c = col - 1; c <= col + w; c++) for (let r = row - 1; r <= row + h; r++) {
    const inside = c >= col && c < col + w && r >= row && r < row + h;
    if (inside || c < 0 || r < 0 || (cols && c >= cols) || (rows && r >= rows)) continue;
    if (covered.has(`${c},${r}`)) continue;
    ring.push({ c, r });
  }
  const fromC = Math.round((riderToken?.x ?? horseToken.x) / grid);
  const fromR = Math.round((riderToken?.y ?? horseToken.y) / grid);
  ring.sort((a, b) => Math.max(Math.abs(a.c - fromC), Math.abs(a.r - fromR))
    - Math.max(Math.abs(b.c - fromC), Math.abs(b.r - fromR)));
  const spot = ring[0];
  return spot ? { x: spot.c * grid, y: spot.r * grid } : null;
}

/*
 * Every move this file makes is `animate: false`: a rider is on the horse or beside it, and a
 * token caught halfway through an animation sits on no square at all.
 */

/** **Getting on**: beside your horse, and it is your Move half. */
export async function mountUp(rider, horseToken) {
  const riderToken = riderTokenFor(rider, horseToken?.parent);
  const horse = horseToken?.actor;
  const refuse = text => { ui.notifications.warn(text); return false; };
  if (!riderToken || !horse) return refuse("Both of you have to be on the map.");
  if (!isMount(horse)) return refuse(`${horse.name} cannot be ridden.`);
  if ((horse.system.health?.value ?? 0) <= 0) return refuse(`${horse.name} is down.`);
  if (isMounted(rider)) return refuse(`${rider.name} is already mounted.`);
  if (riderTokenOf(horseToken)) return refuse(`Somebody is already riding ${horse.name}.`);
  if (squaresBetween(riderToken, horseToken) !== 1) return refuse(`Stand next to ${horse.name} first.`);
  await rider.setFlag("cardrpg", MOUNT_FLAG, horseToken.uuid);
  await horseToken.setFlag("cardrpg", RIDER_FLAG, riderToken.uuid);
  await riderToken.update({ x: horseToken.x, y: horseToken.y }, { cardrpgMount: true, animate: false });
  await say(rider, `${named(rider)} mounts ${named(horse)}. That is their Move half.`);
  return true;
}

/**
 * **Getting off, or coming off.** `prone` is a throw; without it this is the rider's own Move half.
 * The link goes first, so nothing below can find a rider still in the saddle.
 */
export async function dismount(rider, { why = "", prone = false } = {}) {
  const horseToken = mountTokenOf(rider);
  if (!rider?.getFlag?.("cardrpg", MOUNT_FLAG)) return false;
  const riderToken = riderTokenFor(rider, horseToken?.parent);
  await rider.unsetFlag("cardrpg", MOUNT_FLAG);
  if (horseToken?.getFlag("cardrpg", RIDER_FLAG)) await horseToken.unsetFlag("cardrpg", RIDER_FLAG);
  const spot = horseToken && riderToken ? squareBeside(horseToken, riderToken) : null;
  if (spot) await riderToken.update(spot, { cardrpgMount: true, animate: false });
  const horse = horseToken?.actor;
  if (prone) {
    const already = (rider.system.activeConditions ?? []).some(c => c.key === "prone");
    if (!already) {
      await resolveCondition(rider, { step: { condition: "prone", duration: 1 }, target: rider,
        announce: false });
    }
    await say(rider, `${named(rider)} is thrown from ${named(horse)}${why ? ` &mdash; ${why}` : ""}, `
      + "and lands Prone.");
  } else {
    await say(rider, `${named(rider)} gets down from ${named(horse)}. That is their Move half.`);
  }
  return true;
}

export const throwRider = (rider, why = "") => dismount(rider, { why, prone: true });

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

const gm = () => game.users?.activeGM?.isSelf ?? game.user?.isGM;
const stunnedBefore = new Map();

/**
 * **The two figures move as one, and the throws that happen to them.** GM-side, like every other
 * hook that writes.
 */
export function registerMountHooks() {
  Hooks.on("updateToken", async (doc, change, options) => {
    if (!gm() || options?.cardrpgMount) return;
    if (!("x" in change) && !("y" in change)) return;
    const riderToken = riderTokenOf(doc);
    if (riderToken && (riderToken.x !== doc.x || riderToken.y !== doc.y)) {
      await riderToken.update({ x: doc.x, y: doc.y }, { cardrpgMount: true, animate: false });
      return;
    }
    const horseToken = doc.actor ? mountTokenOf(doc.actor) : null;
    if (horseToken && horseToken.parent === doc.parent
        && (horseToken.x !== doc.x || horseToken.y !== doc.y)) {
      await horseToken.update({ x: doc.x, y: doc.y }, { cardrpgMount: true, animate: false });
    }
  });

  Hooks.on("updateActor", async actor => {
    if (!gm()) return;
    /* A rider made Prone comes off. */
    if (actor.getFlag?.("cardrpg", MOUNT_FLAG)
        && (actor.system.activeConditions ?? []).some(c => c.key === "prone")) {
      await dismount(actor, { why: "knocked flat", prone: true });
      return;
    }
    if (!isMount(actor)) return;
    for (const horseToken of actor.getActiveTokens?.(false, true) ?? []) {
      const riderToken = riderTokenOf(horseToken);
      const rider = riderToken?.actor;
      if (!rider) continue;
      /* A horse that goes down throws its rider. */
      if ((actor.system.health?.value ?? 0) <= 0) {
        await throwRider(rider, `${actor.name} goes down`);
        continue;
      }
      /* A horse that is Stunned: the rider saves or comes off. */
      const stunned = (actor.system.activeConditions ?? []).some(c => c.key === "stunned");
      const was = stunnedBefore.get(horseToken.uuid) ?? false;
      stunnedBefore.set(horseToken.uuid, stunned);
      if (stunned && !was) {
        await resolveCondition(rider, {
          step: { condition: "prone", duration: 1, saves: { agility: 3, shadow: 4 },
            lesser: "offBalance", lesserDuration: 1 },
          target: rider
        });
      }
    }
  });

  /* **On the token's own controls**: the rider's Mount and Dismount. */
  Hooks.on("renderTokenHUD", (hud, html) => {
    const token = hud.object?.document;
    const actor = token?.actor;
    if (!actor || actor.type !== "character" || !actor.isOwner) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const column = root?.querySelector(".col.left");
    if (!column) return;
    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("control-icon");
    const riding = !!actor.getFlag("cardrpg", MOUNT_FLAG);
    button.dataset.tooltip = riding ? "Dismount (your Move half)" : "Mount (your Move half)";
    const icon = document.createElement("i");
    icon.classList.add("fa-solid", "fa-horse");
    button.append(icon);
    button.addEventListener("click", async () => {
      if (riding) return dismount(actor);
      const horse = token.parent.tokens.find(t => isMount(t.actor) && !riderTokenOf(t)
        && squaresBetween(token, t) === 1);
      if (!horse) return ui.notifications.warn("There is no free mount beside you.");
      return mountUp(actor, horse);
    });
    column.append(button);
  });
}
