/** The Table Board starts a single check, a staged challenge or a save. */
/* The window subclasses ApplicationV2, and this file has to load outside Foundry, so the window
 * is imported when it is opened rather than when this module is. */
const board = () => import("./launcher.mjs").then(m => m.TableBoard);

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

/**
 * **[CHANGED 2026-12-21]** Opens the Table Board window (launcher.mjs) rather than the dialog,
 * with the token the HUD was opened on ticked as well as the selection. The dialog is still there
 * under the board's *More GM actions*.
 */
export async function openTableBoard({ preselect = null } = {}) {
  if (!game.user.isGM) return ui.notifications.info(game.i18n.localize("CARDRPG.Check.GMCalls"));
  return (await board()).open({ add: preselect });
}

export function registerTableBoard() {
  /* A button in the Tokens controls, beside select and target: the GM's way in without a token. */
  Hooks.on("getSceneControlButtons", controls => {
    const tokens = controls.tokens;
    if (!tokens?.tools) return;
    tokens.tools.cardrpgBoard = {
      name: "cardrpgBoard",
      title: "CARDRPG.Board.Title",
      icon: "fa-solid fa-dice-d20",
      order: Object.keys(tokens.tools).length,
      button: true,
      visible: game.user.isGM,
      onChange: async () => (await board()).toggle()
    };
  });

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
