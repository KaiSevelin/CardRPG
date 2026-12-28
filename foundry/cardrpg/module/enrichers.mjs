/**
 * Clickable checks in prepared text.
 *
 * Journal links use the same staged checks as the Table Board. The GM chooses participants.
 *
 *     @Check[might 4|lore 2]{Test the hinges}
 *     @Check[wits 4|agility 5]{Spot the tripwire}
 *     @Check[shadow|7|advantage]{The shutter is unlatched}
 *     @Staged[Item.UUID]{Start the prison escape}
 *     @Challenge[5|3|shadow 4|wits 5]{Into the baron's manor}
 *     @Save[agility 5|might 3|failure: Take 2 damage|partial: Drop what you carry]{Falling masonry}
 *
 * The first two Challenge arguments give the number of stages and the failure allowance: how many
 * failures the party can absorb, the number the challenge card shows.  [RULED 2026-12-28]
 *
 * **[BUILT 2026-12-21]** Clicking `@Staged` or `@Save` opens the Table Board with it filled in and
 * the selected tokens ticked. Shift-click skips the board and runs it for the selected tokens.
 */

import { CARDRPG } from "./config.mjs";
import { APPROACHES } from "./challenges/rules.mjs";

/** The class every button of ours carries, so one delegated listener serves all of them. */
const CLICK = "cr-enriched";

/**
 * `@Check[approach|difficulty|edge]{label}`.
 *
 * The parts are order-free and all optional, because a GM writing prep should not have to remember
 * a grammar: an approach and a number is that approach's difficulty, a bare number is the
 * difficulty of the bare approaches, *advantage* or *disadvantage* is the edge. **[RULED
 * 2026-12-24]** Difficulties are numbers: the words Easy, Normal, Hard and Heroic are not read. Anything else is
 * ignored rather than refused, since a page full of red errors is worse than a page with one odd
 * button.
 */
function parseCheck(args) {
  const out = { ratings:{}, approaches: [], dc: CARDRPG.difficulties.normal, mode: 0 };
  for (const raw of args) {
    const part = raw.trim().toLowerCase();
    if (!part) continue;
    const rated = /^(\w+)\s+(\d+)$/.exec(part);
    if (rated && APPROACHES.includes(rated[1])) {
      out.ratings[rated[1]]=Number(rated[2]);
      continue;
    }
    /* Several are allowed and they accumulate: `@Check[might 4|agility 5]` is one obstacle
     * with two honest answers, which is the commonest kind. */
    if (part in CARDRPG.approaches && part !== "any") { out.approaches.push(part); continue; }
    if (/^\d+$/.test(part)) { out.dc = Number(part); continue; }
    if (part === "advantage" || part === "adv") { out.mode = 1; continue; }
    if (part === "disadvantage" || part === "dis") { out.mode = -1; continue; }
  }
  return out;
}

/** What a save does when its link does not say. */
export const SAVE_DEFAULTS = Object.freeze({ failure: "Suffer the danger", partial: "Avoid the effect" });

/**
 * `@Save[approach difficulty|...|failure: text|partial: text]{danger}`, as `{targets, failure,
 * partial}`, or null when it names no approach. The approach parts read exactly as `@Check`'s do,
 * so `@Save[agility 4|might 3]` is Agility 4 or Might 3.
 */
export function parseSave(body) {
  const keyed = { failure: "", partial: "" };
  const rest = [];
  for (const raw of String(body ?? "").split("|")) {
    const said = /^\s*(failure|fail|partial)\s*:\s*(.*)$/i.exec(raw);
    if (said) keyed[said[1].toLowerCase() === "partial" ? "partial" : "failure"] = said[2].trim();
    else rest.push(raw);
  }
  const { ratings, approaches, dc } = parseCheck(rest);
  for (const key of approaches) ratings[key] ??= dc;
  if (!Object.keys(ratings).length) return null;
  return { targets: ratings, failure: keyed.failure || SAVE_DEFAULTS.failure,
    partial: keyed.partial || SAVE_DEFAULTS.partial };
}

/** Text that goes inside a link: none of the characters that end one. */
const linkText = value => String(value ?? "").replace(/[\[\]{}|\n\r]+/g, " ").replace(/\s+/g, " ").trim();

/** The `@Save` link for a save, the inverse of `parseSave`. */
export function saveLink({ danger, targets, failure, partial }) {
  const parts = Object.entries(targets ?? {}).filter(([, dc]) => Number.isSafeInteger(dc) && dc > 0)
    .map(([approach, dc]) => approach + " " + dc);
  if (!parts.length) throw new Error("Give at least one approach a difficulty.");
  if (linkText(failure)) parts.push("failure: " + linkText(failure));
  if (linkText(partial) && linkText(partial) !== SAVE_DEFAULTS.partial) parts.push("partial: " + linkText(partial));
  return "@Save[" + parts.join("|") + "]" + (linkText(danger) ? "{" + linkText(danger) + "}" : "");
}

/** The `@Staged` link that starts a prepared challenge. */
export function stagedLink(uuid, label = "") {
  return "@Staged[" + uuid + "]" + (linkText(label) ? "{" + linkText(label) + "}" : "");
}

/** One button, in Foundry's own content-link shape so it inherits the styling of a document link. */
function button({ kind, label, tip, data }) {
  const a = document.createElement("a");
  a.className = `content-link ${CLICK}`;
  a.dataset.crKind = kind;
  for (const [key, value] of Object.entries(data)) a.dataset[key] = String(value);
  a.dataset.tooltip = tip;
  const icon = document.createElement("i");
  icon.className = kind === "challenge" ? "fa-solid fa-tower-observation"
    : kind === "save" ? "fa-solid fa-shield-halved" : "fa-solid fa-dice-d20";
  a.append(icon, document.createTextNode(` ${label}`));
  return a;
}

function journalButton(match, challenge=false) {
  const parts=match[1].split("|");
  const count=challenge ? Number(parts.shift()) : 1;
  const limit=challenge ? Number(parts.shift()) : 0;
  if (!Number.isSafeInteger(count) || count<1 || !Number.isSafeInteger(limit) || limit<0) return null;
  const {ratings,approaches,dc,mode}=parseCheck(parts);
  for (const key of approaches) ratings[key] ??= dc;
  if (!Object.keys(ratings).length) for (const key of APPROACHES) ratings[key]=dc;
  const summary=Object.entries(ratings).map(([a,d])=>a+" "+d).join(" or ");
  const label=match[2]?.trim() || summary;
  return button({kind:challenge?"challenge":"check",label,
    tip:summary+" · "+count+" stage(s) · Choose participants",
    data:{crNote:label,crTargets:JSON.stringify(ratings),crCount:count,crLimit:limit,crMode:mode}});
}

/**
 * Register both patterns.
 *
 * `enricher` returns an element or null; returning null leaves the text alone, which is what a
 * malformed tag should do. Called at `init`, because enrichment happens the first time anything
 * renders a journal page.
 */
export function registerEnrichers() {
  const enrichers = CONFIG.TextEditor?.enrichers;
  if (!enrichers) return;
  enrichers.push({
    pattern: /@Staged\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: match => button({ kind: "staged", label: match[2] || "Start challenge",
      tip: "Open on the Table Board · Shift-click to start with the selected tokens", data: { crUuid: match[1] } })
  });
  enrichers.push({
    pattern: /@Save\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: match => {
      const save = parseSave(match[1]);
      if (!save) return null;
      const danger = match[2]?.trim() || "Save";
      const summary = Object.entries(save.targets).map(([a, dc]) => a + " " + dc).join(" or ");
      return button({ kind: "save", label: danger,
        tip: "Save · " + summary + " · Shift-click to call it for the selected tokens",
        data: { crSave: JSON.stringify({ danger, ...save }) } });
    }
  });

  enrichers.push({
    pattern: /@Check\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: match=>journalButton(match)
  });
  enrichers.push({
    pattern: /@Challenge\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: match=>journalButton(match,true)
  });
}

/**
 * One delegated listener for every button we ever render.
 *
 * Delegated rather than bound per render, because enriched text appears in journals, chat, item
 * descriptions and tooltips, and binding in each place would mean knowing every place.
 */
export function registerEnricherClicks() {
  document.addEventListener("click", async event => {
    const link = event.target?.closest?.(`a.${CLICK}`);
    if (!link) return;
    event.preventDefault();
    if (!game.user.isGM) {
      return ui.notifications.info(game.i18n.localize("CARDRPG.Check.GMCalls"));
    }
    const d = link.dataset;
    const board = await import("./launcher.mjs");
    if (d.crKind === "staged") {
      if (!event.shiftKey) return board.TableBoard.open({ tab: "challenge", challenge: d.crUuid });
      return board.startPrepared(d.crUuid).catch(error => ui.notifications.warn(error.message));
    }
    if (d.crKind === "save") {
      const save = JSON.parse(d.crSave);
      if (!event.shiftKey) return board.TableBoard.open({ tab: "save", save });
      return board.callSelectedSaves(save).catch(error => ui.notifications.warn(error.message));
    }
    try {
      const {chooseCast}=await import("./challenges/gm.mjs");
      const objective=d.crNote;
      const count=Number(d.crCount);
      if (!Number.isSafeInteger(count) || count<1 || count>1000) throw new Error("Check the stage count in this journal link.");
      await chooseCast({objective,consequence:"",allowed:Number(d.crLimit),
        stages:Array.from({length:count},(_,i)=>({goal:count===1?objective:objective+" · "+(i+1),
          deck:"fixed/"+d.crTargets,modifier:0,mode:Number(d.crMode)}))},board.selectedCharacterIds());
    } catch (error) { ui.notifications.warn(error.message); }
  });
}
