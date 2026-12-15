/**
 * Clickable checks in prepared text.
 *
 * **This is where the table's time actually goes.** A call for a check (checks.mjs) fixed who sets
 * the difficulty; it did not change the fact that the GM has to set it again every time, while
 * reading from a page that already says what it should be. Most out-of-combat checks come from
 * prepared material -- a journal page of a manor, a handout, an item's description -- so the
 * cheapest streamlining available is to let the preparation carry the call.
 *
 *     @Check[wits|hard]{Spot the tripwire}
 *     @Check[shadow|7|advantage]{The shutter is unlatched}
 *     @Staged[Item.UUID]{Start the prison escape}
 *     @Challenge[5|3|shadow|hard]{Into the baron's manor}
 *
 * Writing one in a journal gives a button. The GM clicks it and the call (or the challenge) is set
 * for the whole party, exactly as if they had filled in the dialog.
 *
 * **A player clicking one gets nothing but a reminder**, because step 1 is still the GM's: an
 * enricher is a shortcut for the person who was always allowed to do it, not a way round the rule.
 * And nothing here resolves anything -- the player still plays a card.
 */

import { CARDRPG } from "./config.mjs";
import { setCall, describeCall, startChallenge } from "./checks.mjs";

/** The class every button of ours carries, so one delegated listener serves all of them. */
const CLICK = "cr-enriched";

/**
 * `@Check[approach|difficulty|edge]{label}`.
 *
 * The parts are order-free and all optional, because a GM writing prep should not have to remember
 * a grammar: a word that names an approach is the approach, a word or number that names a
 * difficulty is the difficulty, *advantage* or *disadvantage* is the edge. Anything else is
 * ignored rather than refused, since a page full of red errors is worse than a page with one odd
 * button.
 */
function parseCheck(args) {
  const out = { approaches: [], dc: CARDRPG.difficulties.normal, mode: 0 };
  for (const raw of args) {
    const part = raw.trim().toLowerCase();
    if (!part) continue;
    /* Several are allowed and they accumulate: `@Check[might|agility|hard]` is one obstacle
     * with two honest answers, which is the commonest kind. */
    if (part in CARDRPG.approaches && part !== "any") { out.approaches.push(part); continue; }
    if (part in CARDRPG.difficulties) { out.dc = CARDRPG.difficulties[part]; continue; }
    if (/^\d+$/.test(part)) { out.dc = Number(part); continue; }
    if (part === "advantage" || part === "adv") { out.mode = 1; continue; }
    if (part === "disadvantage" || part === "dis") { out.mode = -1; continue; }
  }
  return out;
}

/** `@Challenge[progress|pressure|approach|difficulty|edge]{label}`. */
function parseChallenge(args) {
  const [progress, pressure, ...check] = args;
  const track = (value, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : fallback;
  };
  return {
    progressMax: track(progress, 5), pressureMax: track(pressure, 3), check: parseCheck(check)
  };
}

/** One button, in Foundry's own content-link shape so it inherits the styling of a document link. */
function button({ kind, label, tip, data }) {
  const a = document.createElement("a");
  a.className = `content-link ${CLICK}`;
  a.dataset.crKind = kind;
  for (const [key, value] of Object.entries(data)) a.dataset[key] = String(value);
  a.dataset.tooltip = tip;
  const icon = document.createElement("i");
  icon.className = kind === "challenge" ? "fa-solid fa-tower-observation" : "fa-solid fa-dice-d20";
  a.append(icon, document.createTextNode(` ${label}`));
  return a;
}

function checkData({ approaches, dc, mode }) {
  return { crApproaches: approaches.join(","), crDc: dc, crMode: mode };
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
      tip: "Choose participants", data: { crUuid: match[1] } })
  });

  enrichers.push({
    pattern: /@Check\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: (match) => {
      const parsed = parseCheck((match[1] ?? "").split("|"));
      const label = (match[2] ?? "").trim() || describeCall({ ...parsed, note: "" });
      return button({
        kind: "check", label,
        tip: `${describeCall({ ...parsed, note: "" })} — click to call it for the party.`,
        data: { ...checkData(parsed), crNote: label }
      });
    }
  });

  enrichers.push({
    pattern: /@Challenge\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: (match) => {
      const { progressMax, pressureMax, check } = parseChallenge((match[1] ?? "").split("|"));
      const label = (match[2] ?? "").trim() || `Challenge ${progressMax}/${pressureMax}`;
      return button({
        kind: "challenge", label,
        tip: `Progress ${progressMax}, Pressure ${pressureMax} — click to begin it.`,
        data: { ...checkData(check), crProgress: progressMax, crPressure: pressureMax, crNote: label }
      });
    }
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
    if (d.crKind === "staged") {
      const gm = await import("./challenges/gm.mjs");
      return gm.launch(d.crUuid).catch(error => ui.notifications.warn(error.message));
    }
    const note = d.crNote ?? "";
    const check = {
      approaches: (d.crApproaches ?? d.crApproach ?? "").split(",").filter(Boolean),
      dc: Number(d.crDc) || CARDRPG.difficulties.normal,
      mode: Number(d.crMode ?? 0)
    };
    if (d.crKind === "challenge") {
      const started = await startChallenge({
        progressMax: Number(d.crProgress), pressureMax: Number(d.crPressure), note, check
      });
      const message = started ? "CARDRPG.Challenge.Started"
        : game.scenes?.active ? "CARDRPG.Board.AlreadyRunning" : "CARDRPG.Check.NoScene";
      if (started) return ui.notifications.info(game.i18n.localize(message));
      return ui.notifications.warn(game.i18n.localize(message));
    }
    const call = await setCall({ ...check, note });
    if (call) {
      await ChatMessage.create({
        content: `<div class="cardrpg"><p><strong>${describeCall(call)}</strong>`
          + `${call.note ? ` &mdash; ${foundry.utils.escapeHTML(call.note)}` : ""}</p></div>`
      });
    }
  });
}
