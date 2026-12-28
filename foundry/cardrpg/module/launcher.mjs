/**
 * **The Table Board: a challenge, a check or a save, for the tokens you have selected.**
 * **[BUILT 2026-12-21]**
 *
 * It replaces the dialog on the token HUD, which asked for a challenge, a deck and an action in
 * one form and then for the participants in a second. The board opens from the Tokens scene
 * controls, from the HUD and from `@Staged` and `@Save` links, and stays open:
 *
 *   - **Who** is the top row. It follows the token selection on the canvas: select tokens and the
 *     board ticks their actors. A click on a name changes the ticks until the selection changes.
 *   - **Challenge** lists the library on three shelves -- the GM's own *Prepared* challenges in
 *     their Items-tab folders, the *Common* ones in the system's folders, and *Rituals* -- with a
 *     search box. One click starts one with the ticked characters. *Improvise* runs any deck.
 *   - **Check** lists ready-made checks by what they test, and builds one with two or three
 *     difficulties. A check called while a challenge runs pauses it until the check's card closes.
 *   - **Save** lists ready-made saves the same way, calls one for every ticked token, creatures
 *     included, and remembers the last few.
 *
 * [CHANGED 2026-12-23] A running challenge is managed on its card in the tray, not from here: the
 * GM moves its difficulty there and closes it with the card's X, and a check or a save can still be
 * called at any time.
 *
 * Everything the old dialog did that is not one of those (building decks, the workshop, a found
 * grimoire, treating a Wound, ending a scene) is still one click away under *More GM actions*.
 */
import { CARDRPG } from "./config.mjs";
import { APPROACHES, requireRule, validateChallenge } from "./challenges/rules.mjs";
import { esc, field, option, prompt, library } from "./challenges/forms.mjs";
import { shelve, failuresLabel, approachProfile, priced } from "./challenges/shelves.mjs";
import { begin, openStagedBoard, endScene } from "./challenges/gm.mjs";
import { runSaves } from "./challenges/saves.mjs";
import { staged, stageAction } from "./challenges/runtime.mjs";
import { COMMON_CHECKS, CHECK_FOLDERS, COMMON_SAVES, SAVE_FOLDERS } from "./content/challenges.mjs";
import { saveLink, stagedLink, SAVE_DEFAULTS } from "./enrichers.mjs";
import { insertText } from "./journal-insert.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const ID = "cardrpg-table-board";
const RECENT = 6;

/* -------------------------------------------- */
/*  The selection                               */
/* -------------------------------------------- */

const controlled = () => (canvas?.ready ? canvas.tokens.controlled : []);

/** World ids of the characters whose tokens are selected. A challenge is run by characters. */
export function selectedCharacterIds() {
  return [...new Set(controlled().map(t => game.actors.get(t.document.actorId))
    .filter(a => a?.type === "character").map(a => a.id))];
}

/** The actors of the selected tokens, creatures included: anyone can be made to save. */
function selectedSavers() {
  const seen = new Map();
  for (const token of controlled()) if (token.actor) seen.set(token.actor.uuid, token.actor);
  return [...seen.values()];
}

/** A challenge or check that has ended but is still on the table is cleared before the next starts. */
async function clearFinished() {
  const run = staged();
  if (run && (run.won || run.lost)) await stageAction(run, "close");
}

/** Start a prepared challenge with the selected characters, no board. Shift-click on `@Staged`. */
export async function startPrepared(uuid, who = selectedCharacterIds()) {
  const doc = await fromUuid(uuid);
  requireRule(doc?.documentName === "Item" && doc.type === "challenge", "Relink the missing challenge.");
  requireRule(who.length, "Select the characters' tokens first.");
  await clearFinished();
  return begin(doc.toObject().system, who);
}

/**
 * A check can always be called. One called while a challenge runs pauses the challenge, and the
 * check's X hands the table back to it, so nobody has to end a challenge to ask for a roll.
 */
async function startCheck(def, who) {
  await clearFinished();
  const run = staged();
  requireRule(!run?.parentSession, "Close the check that is running first.");
  requireRule(!run?.pending, "Settle the pending token decision first.");
  return begin(def, who, null, run ? { pause: run.id } : {});
}

/** A ready-made check, as the one-stage challenge the runtime plays. */
function presetCheck(index) {
  const [, name, approaches, failure] = COMMON_CHECKS[index] ?? [];
  requireRule(name, "Choose a check.");
  return { name, targets: priced(approaches, CARDRPG.difficulties.normal), failure };
}

/** A ready-made save, in the shape `runSaves` and `saveLink` take. */
function presetSave(index) {
  const [, danger, approaches, failure, partial] = COMMON_SAVES[index] ?? [];
  requireRule(danger, "Choose a save.");
  return { danger, targets: priced(approaches, CARDRPG.difficulties.normal), failure, partial };
}

function checkDef(goal, targets, consequence = "", mode = 0) {
  return { objective: goal, consequence, allowed: 0,
    stages: [{ goal, deck: "fixed/" + JSON.stringify(targets), modifier: 0, mode }] };
}

/** Call a save for the selected tokens, no board. Shift-click on `@Save`. */
export async function callSelectedSaves(save, actors = selectedSavers()) {
  requireRule(actors.length, "Select the tokens that save first.");
  return runSaves(actors, save);
}

/* -------------------------------------------- */
/*  The approach grid                           */
/* -------------------------------------------- */

const approachLabel = key => game.i18n.localize(CARDRPG.approaches[key]?.label ?? key);

/** "Might 3 or Lore 4". */
const targetLine = targets => Object.entries(targets).map(([a, dc]) => approachLabel(a) + " " + dc).join(" or ");

/** Ready-made rows in their folders, for the Check and Save tabs. */
function presetFolders(kind, list, folders, open) {
  const normal = CARDRPG.difficulties.normal;
  return folders.map(label => {
    const key = kind + "/" + label;
    const items = list.map((row, index) => ({ row, index })).filter(({ row }) => row[0] === label)
      .map(({ row: [, name, approaches, failure], index }) => ({ index, name,
        meta: targetLine(priced(approaches, normal)) + " · " + failure }));
    return { key, label, items, open: !!open[key] };
  });
}

/** Difficulties by approach, from the ticked rows of one grid. */
function targetsFrom(values, prefix) {
  return Object.fromEntries(APPROACHES.filter(a => values[prefix + "On-" + a])
    .map(a => [a, Number(values[prefix + "Dc-" + a])]));
}

/** Put a save's difficulties into the grid, replacing whatever was ticked. */
function fillGrid(values, prefix, targets = {}) {
  for (const a of APPROACHES) {
    values[prefix + "On-" + a] = a in targets;
    if (a in targets) values[prefix + "Dc-" + a] = targets[a];
  }
}

/**
 * One challenge as the library lists it: where it is shelved, and its one-line summary. A world
 * challenge's folder path is its Items-tab folders from the top down.
 */
function shelfEntry(doc, decks = new Map()) {
  const s = doc.system;
  const stages = s.stages?.length ?? 0;
  /* What it tests, read off the decks its stages draw from: the reason to pick it, so it goes first. */
  const printed = deck => String(deck ?? "").startsWith("fixed/") ? [JSON.parse(deck.slice(6))] : decks.get(deck);
  const tests = approachProfile((s.stages ?? []).map(stage => printed(stage.deck)), APPROACHES).map(approachLabel);
  const folder = doc.pack ? null : doc.folder;
  return { uuid: doc.uuid, name: doc.name, lower: doc.name.toLowerCase(),
    /* `recipe` is an object on every challenge; `ritual` is the mark. */
    ritual: !!(s.ritual || s.recipe?.effect), pack: !!doc.pack, shelf: doc.getFlag("cardrpg", "shelf"),
    path: folder ? [...folder.ancestors].reverse().map(f => f.name).concat(folder.name) : [],
    meta: [tests.join(", "), stages + (stages === 1 ? " stage" : " stages"), failuresLabel(s.allowed, s.unlimited)]
      .filter(Boolean).join(" · ") };
}

/* -------------------------------------------- */
/*  The window                                  */
/* -------------------------------------------- */

export class TableBoard extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(options = {}) {
    super(options);
    this.tab = "challenge";
    this.values = { search: "", quickStages: 1, quickAllowed: 0, checkEdge: "0",
      savePartial: SAVE_DEFAULTS.partial };
    for (const prefix of ["check", "save"]) for (const a of APPROACHES)
      this.values[prefix + "Dc-" + a] = CARDRPG.difficulties.normal;
    this.picked = { characters: new Set(), savers: new Set() };
    this.focus = null;
    /** Shelves and folders the GM has opened or closed, by key, kept across renders. */
    this.open = {};
  }

  static DEFAULT_OPTIONS = {
    id: ID,
    classes: ["cardrpg", "cr-board"],
    window: { title: "CARDRPG.Board.Title", icon: "fa-solid fa-dice-d20", resizable: true },
    position: { width: 500, height: "auto" },
    /* Not `tab`: ApplicationV2 keeps that action for its own tab groups and never calls ours. */
    actions: {
      boardTab: TableBoard.#onTab,
      who: TableBoard.#onWho,
      start: TableBoard.#onStart,
      link: TableBoard.#onLink,
      open: TableBoard.#onOpen,
      improvise: TableBoard.#onImprovise,
      check: TableBoard.#onCheck,
      save: TableBoard.#onSave,
      saveLink: TableBoard.#onSaveLink,
      preset: TableBoard.#onPreset,
      fill: TableBoard.#onFill,
      recent: TableBoard.#onRecent,
      more: TableBoard.#onMore,
      endScene: TableBoard.#onEndScene,
      showRun: TableBoard.#onShowRun,
      reload: TableBoard.#onReload
    }
  };

  static PARTS = {
    who: { template: "systems/cardrpg/templates/board-who.hbs" },
    body: { template: "systems/cardrpg/templates/board-body.hbs", scrollable: [".cr-board__list"] }
  };

  /** Open the board, or bring it forward, on a tab and with a challenge or a save filled in. */
  static open({ tab, challenge, save, add } = {}) {
    if (!game.user.isGM) return ui.notifications.info(game.i18n.localize("CARDRPG.Check.GMCalls"));
    const app = foundry.applications.instances.get(ID) ?? new TableBoard();
    if (tab) app.tab = tab;
    if (challenge) { app.focus = challenge; app.values.search = ""; }
    if (save) {
      fillGrid(app.values, "save", save.targets);
      Object.assign(app.values, { saveDanger: save.danger ?? "", saveFailure: save.failure ?? "",
        savePartial: save.partial ?? SAVE_DEFAULTS.partial });
    }
    app.syncSelection(true);
    if (add) app.picked.characters.add(add);
    return app.render({ force: true });
  }

  /** The scene control: open the board, or close it if it is open. */
  static toggle() {
    const app = foundry.applications.instances.get(ID);
    return app?.rendered ? app.close() : TableBoard.open();
  }

  /**
   * Tick whoever is selected. Called when the board opens and whenever the selection changes; an
   * empty selection leaves the ticks alone unless the board is opening, so clicking empty canvas
   * does not wipe a party the GM has just ticked by hand.
   */
  syncSelection(opening = false) {
    if (!controlled().length && !opening) return false;
    this.picked.characters = new Set(selectedCharacterIds());
    this.picked.savers = new Set(selectedSavers().map(a => a.uuid));
    return true;
  }

  get #savesTab() { return this.tab === "save"; }

  /* -------------------------------------------- */

  #library = null;
  #hooks = [];

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const who = foundry.utils.debounce(() => {
      if (!this.rendered) return;
      this.syncSelection();
      this.render({ parts: ["who"] });
    }, 60);
    const run = foundry.utils.debounce(() => this.rendered && this.render({ parts: ["body"] }), 120);
    this.#hooks = [
      ["controlToken", Hooks.on("controlToken", who)],
      ["canvasReady", Hooks.on("canvasReady", who)],
      ["createToken", Hooks.on("createToken", who)],
      ["deleteToken", Hooks.on("deleteToken", who)],
      ["updateScene", Hooks.on("updateScene", run)]
    ];
    /* A challenge made, renamed or filed while the board is open shows up where it now belongs. */
    const restock = foundry.utils.debounce(() => {
      this.#library = null;
      if (this.rendered) this.render({ parts: ["body"] });
    }, 120);
    const challenge = doc => doc.type === "challenge" && restock();
    const itemFolder = folder => folder.type === "Item" && restock();
    for (const [hook, react] of [["createItem", challenge], ["updateItem", challenge], ["deleteItem", challenge],
      ["createFolder", itemFolder], ["updateFolder", itemFolder], ["deleteFolder", itemFolder]])
      this.#hooks.push([hook, Hooks.on(hook, react)]);
    const remember = event => this.#remember(event.target);
    this.element.addEventListener("input", remember);
    this.element.addEventListener("change", remember);
    /* A shelf or folder opened by hand stays open; one a search opened does not. `toggle` does
     * not bubble, so this listens on the way down. */
    this.element.addEventListener("toggle", event => {
      const box = event.target;
      if (box.dataset?.shelf && (!box.closest("[data-search]") || !String(this.values.search ?? "").trim()))
        this.open[box.dataset.shelf] = box.open;
    }, true);
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    if (String(this.values.search ?? "").trim()) this.#applySearch();
  }

  /** Show only the rows the search matches, and open every shelf and folder that has one. */
  #applySearch() {
    const term = String(this.values.search ?? "").trim().toLowerCase();
    /* The challenge list only: the search box is on that tab, and the Check and Save lists keep theirs. */
    for (const row of this.element.querySelectorAll("[data-search] .cr-board__row"))
      row.hidden = !!term && !row.dataset.name.includes(term);
    for (const box of [...this.element.querySelectorAll("[data-search] details[data-shelf]")].reverse()) {
      const any = !!box.querySelector(".cr-board__row:not([hidden])");
      box.hidden = !!term && !any;
      box.open = term ? any : this.open[box.dataset.shelf] ?? box.dataset.open === "true";
    }
  }

  async _onClose(options) {
    for (const [hook, id] of this.#hooks) Hooks.off(hook, id);
    this.#hooks = [];
    return super._onClose(options);
  }

  /** Keep what was typed, so a re-render or a change of tab does not lose it. */
  #remember(input) {
    if (!input?.name) return;
    if (input.name === "addWho") {
      if (input.value) this.picked.characters.add(input.value);
      return this.render({ parts: ["who"] });
    }
    this.values[input.name] = input.type === "checkbox" ? input.checked : input.value;
    if (input.type === "checkbox") input.closest("label")?.classList.toggle("is-on", input.checked);
    if (input.name === "search") this.#applySearch();
  }

  /* -------------------------------------------- */

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    this.#library ??= Promise.all([library("Item"), library("Cards")]);
    const [challenges, decks] = await this.#library;
    const values = this.values;
    const run = staged();
    const term = String(values.search ?? "").trim().toLowerCase();

    const printed = new Map(decks.map(d => [d.uuid, d.cards.contents.map(c => c.system.overrides)]));
    const entries = challenges.map(doc => ({ ...shelfEntry(doc, printed), focus: doc.uuid === this.focus,
      hidden: !!term && !doc.name.toLowerCase().includes(term) }));
    const shelves = shelve(entries, { open: this.open, focus: this.focus });
    /* A shelf with none of the GM's own says where they come from. */
    const prepared = shelves.find(s => s.key === "Prepared");
    if (prepared && !prepared.own) prepared.hint = "Your own challenges appear here, in the folders you give them in the Items tab.";

    const grid = prefix => APPROACHES.map(key => ({ key, label: approachLabel(key),
      on: !!values[prefix + "On-" + key], dc: values[prefix + "Dc-" + key],
      onName: prefix + "On-" + key, dcName: prefix + "Dc-" + key }));
    /* Numbers, not words (config.mjs): a click sets every ticked approach to that number. */
    const presets = prefix => [2, 3, 4, 5, 6].map(dc => ({ prefix, dc, label: String(dc) }));
    const recent = (game.user.getFlag("cardrpg", "recentSaves") ?? []).map((save, index) => ({ index,
      label: save.danger + " · " + Object.entries(save.targets).map(([a, dc]) => approachLabel(a) + " " + dc).join(" or ") }));

    const people = this.#people();
    const picked = people.filter(p => p.picked).length;
    const selected = people.filter(p => p.selected).length;
    const active = game.scenes.active;
    const sceneNote = this.#savesTab ? ""
      : !active ? "No scene is active. Activate one to run a challenge or a check."
      : canvas?.scene && canvas.scene !== active ? "Challenges and checks run on the active scene, " + active.name + "." : "";
    const running = run && !run.won && !run.lost;

    return Object.assign(context, {
      tabs: [["challenge", "Challenge"], ["check", "Check"], ["save", "Save"]]
        .map(([id, label]) => ({ id, label, active: id === this.tab })),
      isChallenge: this.tab === "challenge", isCheck: this.tab === "check", isSave: this.tab === "save",
      people, others: this.#others(people),
      whoTitle: this.#savesTab ? "Who saves" : "Who takes part",
      hint: selected ? selected + " selected on the scene" + (picked !== selected ? " · " + picked + " ticked" : "")
        : picked ? picked + " ticked · select tokens to follow the selection"
        : "Select tokens, or tick who takes part",
      sceneNote, busy: !!running,
      running: running ? { note: run.note, who: run.who.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ") } : null,
      pauseNote: running && !run.parentSession ? "A check called now pauses " + run.note + " until the check's card is closed." : "",
      checkFolders: presetFolders("check", COMMON_CHECKS, CHECK_FOLDERS, this.open),
      saveFolders: presetFolders("save", COMMON_SAVES, SAVE_FOLDERS, this.open),
      ownCheck: !!this.open["own/check"], ownSave: !!this.open["own/save"],
      shelves,
      values,
      decks: decks.map(d => ({ uuid: d.uuid, name: d.name + (d.pack ? " · Pack" : ""), selected: d.uuid === values.quickDeck })),
      checkGrid: grid("check"), saveGrid: grid("save"),
      checkPresets: presets("check"), savePresets: presets("save"),
      edges: [["-1", "Disadvantage"], ["0", "Normal"], ["1", "Advantage"]]
        .map(([value, label]) => ({ value, label, selected: String(values.checkEdge) === value })),
      recent
    });
  }

  /** The names on the Who row: everyone this tab can tick, with what is ticked and selected. */
  #people() {
    const scene = canvas?.ready ? canvas.scene : null;
    const tokens = scene?.tokens.contents ?? [];
    const selected = new Set(controlled().map(t => t.document.id));
    if (this.#savesTab) {
      const seen = new Map();
      for (const t of tokens) {
        if (!t.actor) continue;
        const entry = seen.get(t.actor.uuid) ?? { key: t.actor.uuid, name: t.name, img: t.texture.src,
          npc: t.actor.type === "npc", selected: false };
        entry.selected ||= selected.has(t.id);
        seen.set(entry.key, entry);
      }
      for (const uuid of this.picked.savers) {
        if (seen.has(uuid)) continue;
        const actor = fromUuidSync(uuid);
        if (actor) seen.set(uuid, { key: uuid, name: actor.name, img: actor.img, npc: actor.type === "npc", selected: false });
      }
      if (!seen.size) for (const a of game.actors.filter(a => a.type === "character"))
        seen.set(a.uuid, { key: a.uuid, name: a.name, img: a.img, npc: false, selected: false });
      return [...seen.values()].map(p => ({ ...p, picked: this.picked.savers.has(p.key) }))
        .sort((a, b) => (a.npc - b.npc) || a.name.localeCompare(b.name));
    }
    const seen = new Map();
    for (const t of tokens) {
      const actor = game.actors.get(t.actorId);
      if (actor?.type !== "character") continue;
      const entry = seen.get(actor.id) ?? { actor, selected: false };
      entry.selected ||= selected.has(t.id);
      seen.set(actor.id, entry);
    }
    if (!seen.size) for (const actor of game.actors.filter(a => a.type === "character")) seen.set(actor.id, { actor, selected: false });
    for (const id of this.picked.characters) {
      const actor = game.actors.get(id);
      if (actor && !seen.has(id)) seen.set(id, { actor, selected: false });
    }
    return [...seen.values()].map(({ actor, selected }) => ({ key: actor.id, name: actor.name, img: actor.img,
      selected, picked: this.picked.characters.has(actor.id),
      note: Number.isFinite(actor.system.rest?.tokens) ? actor.system.rest.tokens + " tokens" : "" }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Characters not on the row, for the *Add* menu. Challenges only: a save lists the scene. */
  #others(people) {
    if (this.#savesTab) return [];
    const shown = new Set(people.map(p => p.key));
    return game.actors.filter(a => a.type === "character" && !shown.has(a.id))
      .sort((a, b) => a.name.localeCompare(b.name)).map(a => ({ id: a.id, name: a.name }));
  }

  /** Who is ticked, as the ids `begin` takes or the actors `runSaves` takes. */
  #characters() { return [...this.picked.characters].filter(id => game.actors.get(id)?.type === "character"); }
  #savers() { return [...this.picked.savers].map(uuid => fromUuidSync(uuid)).filter(Boolean); }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  /** Every action reports a refusal as a warning and leaves the board as it was. */
  async #try(work) {
    try { return await work(); } catch (error) { ui.notifications.warn(error.message ?? String(error)); }
  }

  static #onTab(event, target) {
    this.tab = target.dataset.tab;
    return this.render({ parts: ["who", "body"] });
  }

  static #onWho(event, target) {
    const set = this.#savesTab ? this.picked.savers : this.picked.characters;
    const key = target.dataset.key;
    if (set.has(key)) set.delete(key); else set.add(key);
    return this.render({ parts: ["who"] });
  }

  static #onStart(event, target) {
    return this.#try(async () => {
      await startPrepared(target.dataset.uuid, this.#characters());
      this.focus = null;
      return this.render({ parts: ["body"] });
    });
  }

  static #onLink(event, target) {
    return this.#try(() => insertText(stagedLink(target.dataset.uuid, target.dataset.name)));
  }

  static #onOpen(event, target) {
    return this.#try(async () => (await fromUuid(target.dataset.uuid))?.sheet.render({ force: true }));
  }

  static #onImprovise() {
    return this.#try(async () => {
      const v = this.values;
      const goal = String(v.quickGoal ?? "").trim();
      const count = Number(v.quickStages);
      requireRule(goal, "Name what the characters are trying to do.");
      requireRule(v.quickDeck, "Choose a deck.");
      requireRule(Number.isSafeInteger(count) && count >= 1 && count <= 12, "Use 1 to 12 stages.");
      const def = { objective: goal, consequence: v.quickConsequence ?? "", notes: "",
        allowed: Math.max(0, Number(v.quickAllowed) || 0), unlimited: false,
        stages: Array.from({ length: count }, (_, i) => ({ goal: count === 1 ? goal : goal + " · " + (i + 1),
          deck: v.quickDeck, modifier: 0 })) };
      validateChallenge(def);
      await clearFinished();
      await begin(def, this.#characters());
      return this.render({ parts: ["body"] });
    });
  }

  /** A ready-made check (`data-preset`), or the one built under *Make your own*. */
  static #onCheck(event, target) {
    return this.#try(async () => {
      let def;
      if (target.dataset.preset !== undefined) {
        const { name, targets, failure } = presetCheck(Number(target.dataset.preset));
        def = checkDef(name, targets, failure);
      } else {
        const v = this.values;
        const goal = String(v.checkGoal ?? "").trim();
        requireRule(goal, "Name what the characters are trying to do.");
        const targets = targetsFrom(v, "check");
        requireRule([2, 3].includes(Object.keys(targets).length), "Tick two or three approaches.");
        def = checkDef(goal, targets, v.checkConsequence ?? "", Number(v.checkEdge) || 0);
      }
      await startCheck(def, this.#characters());
      return this.render({ parts: ["body"] });
    });
  }

  /** The save a button means: a ready-made one (`data-preset`), or the one under *Make your own*. */
  #save(target) {
    if (target?.dataset.preset !== undefined) return presetSave(Number(target.dataset.preset));
    const v = this.values;
    return { danger: String(v.saveDanger ?? "").trim(), targets: targetsFrom(v, "save"),
      failure: String(v.saveFailure ?? "").trim(), partial: String(v.savePartial ?? "").trim() || SAVE_DEFAULTS.partial };
  }

  /** Copy a ready-made check or save into *Make your own*, to change before calling it. */
  static #onFill(event, target) {
    const index = Number(target.dataset.preset);
    if (target.dataset.kind === "check") {
      const { name, targets, failure } = presetCheck(index);
      fillGrid(this.values, "check", targets);
      Object.assign(this.values, { checkGoal: name, checkConsequence: failure });
    } else {
      const save = presetSave(index);
      fillGrid(this.values, "save", save.targets);
      Object.assign(this.values, { saveDanger: save.danger, saveFailure: save.failure, savePartial: save.partial });
    }
    this.open["own/" + target.dataset.kind] = true;
    return this.render({ parts: ["body"] });
  }

  static #onSave(event, target) {
    return this.#try(async () => {
      const save = this.#save(target);
      requireRule(Object.keys(save.targets).length, "Tick at least one approach.");
      await runSaves(this.#savers(), save);
      const recent = (game.user.getFlag("cardrpg", "recentSaves") ?? [])
        .filter(r => r.danger !== save.danger || JSON.stringify(r.targets) !== JSON.stringify(save.targets));
      await game.user.setFlag("cardrpg", "recentSaves", [save, ...recent].slice(0, RECENT));
      return this.render({ parts: ["body"] });
    });
  }

  static #onSaveLink(event, target) {
    return this.#try(() => {
      const save = this.#save(target);
      return insertText(saveLink(save));
    });
  }

  static #onPreset(event, target) {
    const prefix = target.dataset.prefix;
    const ticked = APPROACHES.filter(a => this.values[prefix + "On-" + a]);
    for (const a of ticked.length ? ticked : APPROACHES) this.values[prefix + "Dc-" + a] = Number(target.dataset.dc);
    return this.render({ parts: ["body"] });
  }

  static #onRecent(event, target) {
    const save = (game.user.getFlag("cardrpg", "recentSaves") ?? [])[Number(target.dataset.index)];
    if (!save) return;
    fillGrid(this.values, "save", save.targets);
    Object.assign(this.values, { saveDanger: save.danger, saveFailure: save.failure, savePartial: save.partial });
    this.open["own/save"] = true;
    return this.render({ parts: ["body"] });
  }

  static #onMore() {
    return this.#try(() => openStagedBoard(this.#characters()));
  }

  /** [RULED 2026-12-28] On the top row, because Doubt, Burned slots and scene potions wait on it. */
  static #onEndScene() {
    return this.#try(() => endScene(this.#characters()));
  }

  /*
   * **Where the running challenge's card is.**  [FIXED 2026-12-24]
   * Every GM tray shows it, but a GM with no tray open had nowhere to find the X: this opens the
   * first participant's tray, where the card carries the modifier, Bypass and the X.
   */
  static async #onShowRun() {
    const actor = game.actors.get(staged()?.who?.[0]);
    if (!actor) return;
    const { CardRPGTray } = await import("./tray.mjs");
    CardRPGTray.openFor(actor);
  }

  static #onReload() {
    this.#library = null;
    return this.render({ parts: ["body"] });
  }
}

/* -------------------------------------------- */
/*  The two macros                              */
/* -------------------------------------------- */

/**
 * **Insert challenge link**: choose a prepared challenge and put its `@Staged` link into the
 * journal being written. The challenge sheet open on screen, if there is one, is chosen already.
 */
export async function insertChallengeLink() {
  if (!game.user.isGM) return ui.notifications.info("Only a GM writes challenge links.");
  try {
    const docs = await library("Item");
    requireRule(docs.length, "There are no prepared challenges yet.");
    const open = [...foundry.applications.instances.values()]
      .find(app => app.rendered && app.document?.documentName === "Item" && app.document.type === "challenge");
    /* Grouped as the board shelves them, so the list reads Prepared, Common by kind, Rituals. */
    const groups = shelve(docs.map(doc => shelfEntry(doc))).flatMap(shelf => shelf.groups.map(group =>
      '<optgroup label="' + esc(group.label ? shelf.label + " › " + group.label : shelf.label) + '">'
      + group.items.map(d => option(d.uuid, d.name, d.uuid === open?.document.uuid)).join("") + "</optgroup>"));
    const data = await prompt("Insert challenge link",
      field("uuid", "Challenge", groups.join(""))
      + '<label>Link text<input name="label" placeholder="The challenge’s name"></label>', "Insert");
    if (!data) return;
    const doc = docs.find(d => d.uuid === data.get("uuid"));
    return insertText(stagedLink(doc.uuid, String(data.get("label") ?? "").trim() || doc.name));
  } catch (error) { ui.notifications.warn(error.message); }
}

/** **Insert save link**: describe a save and put its `@Save` link into the journal being written. */
export async function insertSaveLink() {
  if (!game.user.isGM) return ui.notifications.info("Only a GM writes save links.");
  try {
    const data = await prompt("Insert save link",
      '<label>Danger<input name="danger" required placeholder="Falling masonry"></label>'
      + "<p>Give a difficulty to each approach that can save, usually 2 to 6.</p>"
      + '<div class="cr-board__grid">' + APPROACHES.map(a => '<label>' + esc(approachLabel(a))
        + ' <input type="number" min="1" max="20" name="' + a + '"></label>').join("") + "</div>"
      + '<label>On failure<input name="failure" required placeholder="Take 2 damage"></label>'
      + '<label>With one token<input name="partial" value="' + esc(SAVE_DEFAULTS.partial) + '"></label>', "Insert");
    if (!data) return;
    const targets = Object.fromEntries(APPROACHES.filter(a => data.get(a)).map(a => [a, Number(data.get(a))]));
    return insertText(saveLink({ danger: data.get("danger"), targets, failure: data.get("failure"), partial: data.get("partial") }));
  } catch (error) { ui.notifications.warn(error.message); }
}
