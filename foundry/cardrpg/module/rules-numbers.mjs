/**
 * **The rules' numbers, editable from the world's settings.**  **[BUILT 2026-12-13]**
 *
 * Every tuning number the engine reads lives in `config.mjs` -- `CARDRPG.defaults`, the four
 * difficulties and the slot limit -- and until today a world could change two of them, and those
 * two settings were read by nothing: a GM who set *Hand size* to 6 got a hand of 5. This is the
 * one place a world changes any of them, and it changes the object every rule already reads, so
 * there is no second copy of a number anywhere to fall out of step.
 *
 * **Two kinds of number, and the menu says which is which.**
 *
 *  - **What a new character starts with** (`start`). These are copied onto the sheet as a base
 *    when the character is made, because a GM can already edit any one character's base there.
 *    Changing one here changes every character made afterwards, and -- if the GM ticks the box --
 *    every existing character still sitting on the old number. A character whose base was edited
 *    by hand is left alone, because that edit was a decision.
 *  - **The table's rules** (`table`). Read live by the rules every time they are asked, so a change
 *    is in force on the next reload for every character and creature in the world.
 *
 * Saved as overrides only: a world that never opens the menu carries no copy of the defaults, so a
 * system release that re-tunes a number reaches it.
 */
import { CARDRPG } from "./config.mjs";

const d = CARDRPG.defaults;

/* `path` is where a `start` number is stored on a character; `pool` says the path has a `value`
 * beside it that moves with the base (Health and stamina are pools). */
export const RULES_NUMBERS = [
  { key: "startingHealth", group: "start", path: "system.health", pool: true, min: 1 },
  { key: "focus", group: "start", path: "system.focus", pool: true, min: 1 },
  { key: "stamina", group: "start", path: "system.stamina", pool: true, min: 1 },
  { key: "handSize", group: "start", path: "system.handSize.base", min: 1 },
  { key: "skillHandSize", group: "start", path: "system.skillHandSize.base", min: 1 },
  { key: "carryLimit", group: "start", path: "system.carry.base", min: 0 },
  { key: "restTokens", group: "start", path: "system.rest", restPool: true, min: 0 },

  { key: "handSizeMax", group: "table", min: 1 },
  { key: "skillHandSizeMax", group: "table", min: 1 },
  { key: "breathRecovery", group: "table", min: 0 },
  { key: "overloadedStamina", group: "table", min: 0 },
  { key: "woundAt", group: "table", min: 1 },
  { key: "rageStrike", group: "table", min: 0 },
  { key: "tokenBoost", group: "table", min: 0 },
  { key: "actionDeckMin", group: "table", min: 1 },
  { key: "afflictedAt", group: "table", min: 1 },
  { key: "goldPerKilo", group: "table", min: 1 },
  { key: "spellSlotLimit", group: "table", min: 0 },
  ...["normal"].map(level => ({
    key: `difficulty.${level}`, group: "table", min: 0,
    get: () => CARDRPG.difficulties[level], set: v => { CARDRPG.difficulties[level] = v; }
  })),
  { key: "eliteHealth", group: "table", min: 1, step: 0.1 },
  { key: "eliteArmor", group: "table", min: 0 },
  { key: "eliteSave", group: "table", min: 0 },
  { key: "npcReactions", group: "table", min: 0 },
  { key: "eliteReactions", group: "table", min: 0 }
].map(n => ({ get: () => d[n.key], set: v => { d[n.key] = v; }, step: 1, ...n }));

/* What the system shipped with, taken before any world's overrides touch the objects. */
const SHIPPED = Object.fromEntries(RULES_NUMBERS.map(n => [n.key, n.get()]));
export const shippedNumber = key => SHIPPED[key];

/** A saved value worth applying: a finite number at or above the field's floor. */
function usable(n, raw) {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const v = Number(raw);
  if (!Number.isFinite(v) || v < n.min) return undefined;
  return n.step < 1 ? v : Math.round(v);
}

/** What every number will be under a world's saved overrides: the pure half, which writes nothing. */
export function resolveRulesNumbers(saved = {}) {
  return Object.fromEntries(RULES_NUMBERS.map(n => [n.key, usable(n, saved?.[n.key]) ?? SHIPPED[n.key]]));
}

/**
 * Write a world's overrides into the objects the rules read, then seal them. Called once at init,
 * after the setting exists and before any data model builds its schema -- which is what lets a
 * `start` number reach a new character's initial values. config.mjs leaves exactly these two
 * objects unfrozen for this call and no other (see the note above its freeze).
 */
export function applyRulesNumbers(saved = {}) {
  const values = resolveRulesNumbers(saved);
  for (const n of RULES_NUMBERS) if (n.get() !== values[n.key]) n.set(values[n.key]);
  Object.freeze(d);
  Object.freeze(CARDRPG.difficulties);
  return values;
}

/** Move every character still on an old `start` number to its new one. Returns how many moved. */
async function moveCharacters(changes) {
  let moved = 0;
  for (const actor of game.actors?.filter(a => a.type === "character") ?? []) {
    const update = {};
    for (const { n, from, to } of changes) {
      const get = path => foundry.utils.getProperty(actor._source, path);
      if (n.pool) {
        if (get(`${n.path}.base`) !== from) continue;
        update[`${n.path}.base`] = to;
        if (get(`${n.path}.value`) === from) update[`${n.path}.value`] = to;
      } else if (n.restPool) {
        if (get(`${n.path}.max`) !== from) continue;
        update[`${n.path}.max`] = to;
        if (get(`${n.path}.tokens`) === from) update[`${n.path}.tokens`] = to;
      } else if (get(n.path) === from) {
        update[n.path] = to;
      }
    }
    if (!Object.keys(update).length) continue;
    await actor.update(update);
    moved++;
  }
  return moved;
}

const label = key => game.i18n.localize(`CARDRPG.RulesNumbers.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s));

function formHtml(saved) {
  const row = n => {
    const now = usable(n, saved[n.key]) ?? SHIPPED[n.key];
    return `<label class="cr-stat" data-tooltip="${esc(game.i18n.format(
      "CARDRPG.RulesNumbers.Shipped", { value: SHIPPED[n.key] }))}">${esc(label(n.key))}
      <input type="number" name="${n.key}" value="${now}" min="${n.min}" step="${n.step}"></label>`;
  };
  const group = g => RULES_NUMBERS.filter(n => n.group === g).map(row).join("");
  return `<div class="cardrpg cr-rules-numbers">
    <h3>${esc(label("StartTitle"))}</h3>
    <p class="cr-note">${esc(label("StartNote"))}</p>
    <div class="cr-vitals">${group("start")}</div>
    <label><input type="checkbox" name="moveExisting" checked> ${esc(label("MoveExisting"))}</label>
    <h3>${esc(label("TableTitle"))}</h3>
    <p class="cr-note">${esc(label("TableNote"))}</p>
    <div class="cr-vitals">${group("table")}</div>
  </div>`;
}

/** Open the form, save what changed as overrides, and offer the reload the change needs. */
export async function editRulesNumbers() {
  if (!game.user.isGM) return null;
  const saved = game.settings.get("cardrpg", "rulesNumbers") ?? {};
  const read = form => {
    const out = {};
    for (const n of RULES_NUMBERS) out[n.key] = form.elements[n.key]?.value;
    return { values: out, moveExisting: !!form.elements.moveExisting?.checked };
  };
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: label("Title") },
    position: { width: 520 },
    content: formHtml(saved),
    buttons: [
      { action: "save", label: label("Save"), default: true,
        callback: (event, button) => ({ save: read(button.form) }) },
      { action: "reset", label: label("Reset"), callback: () => ({ reset: true }) },
      { action: "cancel", label: label("Cancel"), callback: () => null }
    ],
    rejectClose: false
  });
  if (!choice) return null;

  const before = Object.fromEntries(RULES_NUMBERS.map(n => [n.key, usable(n, saved[n.key]) ?? SHIPPED[n.key]]));
  const next = {};
  if (choice.save) {
    for (const n of RULES_NUMBERS) {
      const v = usable(n, choice.save.values[n.key]);
      if (v !== undefined && v !== SHIPPED[n.key]) next[n.key] = v;
    }
  }
  await game.settings.set("cardrpg", "rulesNumbers", next);

  const after = key => next[key] ?? SHIPPED[key];
  const changes = RULES_NUMBERS.filter(n => n.group === "start" && before[n.key] !== after(n.key))
    .map(n => ({ n, from: before[n.key], to: after(n.key) }));
  const moveExisting = choice.reset || choice.save?.moveExisting;
  if (changes.length && moveExisting) {
    const moved = await moveCharacters(changes);
    ui.notifications.info(game.i18n.format("CARDRPG.RulesNumbers.Moved", { count: moved }));
  }
  const reload = foundry.applications.settings?.SettingsConfig?.reloadConfirm;
  if (reload) await reload({ world: true });
  return next;
}

/** The settings-panel button. A menu class whose render opens the form, like the other two. */
export function rulesNumbersMenu() {
  return class RulesNumbersMenu extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = { id: "cardrpg-rules-numbers" };

    async render() {
      await editRulesNumbers();
      return this;
    }
  };
}
