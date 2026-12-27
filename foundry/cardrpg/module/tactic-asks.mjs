/**
 * **A Tactic that is a choice asks the figure's owner, and only them.**  **[BUILT 2026-12-31]**
 *
 * Six Tactics are a decision in the middle of a round: name a square (*The Call*), move an ally
 * (*The Tide Comes In*), trade places in the order (*Already Seen*), step before a blow lands
 * (*Never Cornered*) or after an ally (*Never Leave Them*). The engine plays each of them, and the
 * one thing it cannot do is decide, so it asks.
 *
 * The question goes to an active player who owns the figure, through Foundry's queries, and falls
 * back to whoever is running the engine -- the GM -- when nobody else is there to answer. A
 * question nobody answers in time is a *no*: a fight never waits on an empty chair.
 *
 * `asks` is an object rather than two functions so that a probe can answer for the player, the
 * way it stubs a dialog: the canvas click is the one input no script can make.
 */
import { pickSquare } from "./board.mjs";
import { CARDRPG } from "./config.mjs";

const QUERY = "cardrpg.tacticAsk";
const DIALOG = "cardrpg-tactic-ask";

/** How long a question waits, in milliseconds. */
export const askTimeout = () => CARDRPG.askTimeout ?? 60000;

const esc = text => globalThis.foundry?.utils?.escapeHTML?.(String(text ?? "")) ?? String(text ?? "");

export const asks = {
  /** A square on the board, as its top-left corner, or null. */
  square: prompt => pickSquare(prompt),
  /** One of `options` (`{ id, label }`), by id, or null for *not now*. */
  choose: async (title, prompt, options) => {
    const api = globalThis.foundry?.applications?.api?.DialogV2;
    if (!api?.wait || !options?.length) return null;
    let timer = null;
    const closed = new Promise(resolve => {
      timer = setTimeout(() => {
        globalThis.foundry?.applications?.instances?.get?.(DIALOG)?.close?.();
        resolve(null);
      }, askTimeout());
    });
    const picked = Promise.resolve(api.wait({
      id: DIALOG,
      window: { title },
      content: `<p>${esc(prompt)}</p>`,
      buttons: [...options.map(o => ({ action: String(o.id), label: o.label })),
        { action: "none", label: "Not now", default: true }],
      rejectClose: false
    })).catch(() => null);
    const answer = await Promise.race([picked, closed]);
    clearTimeout(timer);
    return typeof answer === "string" && answer !== "none" ? answer : null;
  }
};

function answerHere({ kind, title = "", prompt = "", options = [] } = {}) {
  return kind === "square" ? asks.square(prompt) : asks.choose(title, prompt, options);
}

/**
 * Ask whoever plays this figure. `{ kind: "square", prompt }` or `{ kind: "choose", title, prompt,
 * options }`. Resolves to the answer, or null.
 */
export async function askOwner(actor, request) {
  const owner = globalThis.game?.users?.find?.(u => u.active && !u.isGM
    && actor?.testUserPermission?.(u, "OWNER"));
  if (owner && owner.id !== game.user?.id) {
    try { return await owner.query(QUERY, request, { timeout: askTimeout() }); }
    catch { return null; }
  }
  try { return await answerHere(request); }
  catch { return null; }
}

export function registerTacticAsks() {
  if (globalThis.CONFIG?.queries) CONFIG.queries[QUERY] = request => answerHere(request);
}
