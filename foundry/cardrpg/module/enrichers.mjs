/**
 * Clickable checks in prepared text.
 *
 * Journal links use the same staged checks as the Table Board. The GM chooses participants.
 *
 *     @Check[might 4|lore 2]{Test the hinges}
 *     @Check[wits|hard]{Spot the tripwire}
 *     @Check[shadow|7|advantage]{The shutter is unlatched}
 *     @Staged[Item.UUID]{Start the prison escape}
 *     @Challenge[5|3|shadow|hard]{Into the baron's manor}
 *
 * The first two Challenge arguments give the number of stages and which failure ends the run.
 */

import { CARDRPG } from "./config.mjs";
import { APPROACHES } from "./challenges/rules.mjs";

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
  const out = { ratings:{}, approaches: [], dc: CARDRPG.difficulties.normal, mode: 0 };
  for (const raw of args) {
    const part = raw.trim().toLowerCase();
    if (!part) continue;
    const rated = /^(\w+)\s+(\d+)$/.exec(part);
    if (rated && APPROACHES.includes(rated[1])) {
      out.ratings[rated[1]]=Number(rated[2]);
      continue;
    }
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

function journalButton(match, challenge=false) {
  const parts=match[1].split("|");
  const count=challenge ? Number(parts.shift()) : 1;
  const limit=challenge ? Number(parts.shift()) : 1;
  if (![count,limit].every(n=>Number.isSafeInteger(n) && n>0)) return null;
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
      tip: "Choose participants", data: { crUuid: match[1] } })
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
    if (d.crKind === "staged") {
      const gm = await import("./challenges/gm.mjs");
      return gm.launch(d.crUuid).catch(error => ui.notifications.warn(error.message));
    }
    try {
      const {chooseCast}=await import("./challenges/gm.mjs");
      const objective=d.crNote;
      const count=Number(d.crCount);
      if (!Number.isSafeInteger(count) || count<1 || count>1000) throw new Error("Check the stage count in this journal link.");
      await chooseCast({objective,consequence:"",allowed:Number(d.crLimit)-1,
        stages:Array.from({length:count},(_,i)=>({goal:count===1?objective:objective+" · "+(i+1),
          deck:"fixed/"+d.crTargets,modifier:0,mode:Number(d.crMode)}))});
    } catch (error) { ui.notifications.warn(error.message); }
  });
}
