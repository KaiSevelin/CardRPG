/** The Table Board starts a single check, a staged challenge or a save. */
import { openStagedBoard } from "./challenges/gm.mjs";

export function castCandidates() {
  const seen = new Map();
  for (const token of canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (!actor || actor.type !== "character") continue;
    if (!seen.has(actor.id)) seen.set(actor.id, { actor, controlled: !!token.controlled });
    else if (token.controlled) seen.get(actor.id).controlled = true;
  }
  return [...seen.values()].sort((a, b) => a.actor.name.localeCompare(b.actor.name));
}

export async function openTableBoard({ preselect = null } = {}) {
  if (!game.user.isGM) return ui.notifications.info(game.i18n.localize("CARDRPG.Check.GMCalls"));
  if (!game.scenes?.active) return ui.notifications.warn(game.i18n.localize("CARDRPG.Check.NoScene"));
  const selected = castCandidates().filter(({actor, controlled}) => controlled || actor.id===preselect)
    .map(({actor})=>actor.id);
  if (preselect && !selected.includes(preselect)) selected.push(preselect);
  return openStagedBoard(selected).catch(error=>ui.notifications.warn(error.message));
}

export function registerTableBoard() {
  Hooks.on("renderTokenHUD", (hud, html) => {
    if (!game.user.isGM) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const column = root?.querySelector?.(".col.left") ?? root?.querySelector?.(".left");
    if (!column || column.querySelector(".cr-hud-board")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "control-icon cr-hud-board";
    button.dataset.tooltip = game.i18n.localize("CARDRPG.Board.Tooltip");
    button.setAttribute("aria-label", game.i18n.localize("CARDRPG.Board.Title"));
    button.innerHTML = `<i class="fa-solid fa-question"></i>`;
    button.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      await openTableBoard({ preselect: hud?.object?.actor?.id ?? null });
    });
    column.append(button);
  });
}
