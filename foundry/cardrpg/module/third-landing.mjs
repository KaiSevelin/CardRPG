import { contentDocument, contentEntry } from "./catalogue.mjs";
import { CASTER_DECK, SHADE_DECK, WARRIOR_DECK } from "./content.mjs";
import { actionCardData, deckOf, move, portraitOf } from "./decks.mjs";
import { setGround } from "./ground.mjs";
import { configureSceneUse } from "./scene-use.mjs";
import { buildCharacterDecks, buildMonster } from "./setup.mjs";

export const THIRD_LANDING_ROWS = Object.freeze([
  "##############",
  "###..LX..P..##",
  ".A.S.F..=....!",
  "..B...##...###",
  "##############"
]);

const GRID_SIZE = 100;
const TITLE = "The Third Landing";
const STARTS = { comparison: ["B3", "C4"], control: ["C4", "D2"], fire: ["B4", "D2"],
  covering: ["H2", "D2"], "read-save": ["G2", "H2"], steady: ["I2", "H2"], support: ["H2", "H3"],
  overwatch: ["G2", "H2"] };
const RUNNERS = [{ name: "Scrip Watcher", square: "D3" }, { name: "Flat Bug", square: "F3" }];
const RUNNER_STARTS = { covering: ["H3"], "read-save": ["E3"], overwatch: ["G3", "K4"] };
const PARTY_ROTATIONS = { fire: [90], overwatch: [null, 90] };
const TRIAL_POSITIONS = { steam: "fire", "overwatch-ordinary": "overwatch" };
const BELL_ACCESS = ["I2", "J2", "K2", "I3", "J3", "K3", "M3"];
const SIGNAL_SQUARE = "M3";
const SITES = [
  { square: "F2", label: "Ledge", color: "#45656d" },
  { square: "G2", label: "Hatch", color: "#45656d" },
  { square: "J2", label: "Brake pin", color: "#876538" },
  { square: "I3", label: "Rubble", color: "#665649" },
  { square: "N3", label: "Bell", color: "#876538" }
];

function squareAt(origin, square) {
  return {
    x: origin.x + (square.charCodeAt(0) - 65) * GRID_SIZE,
    y: origin.y + (Number(square[1]) - 1) * GRID_SIZE
  };
}

function wallsFrom(origin) {
  const walls = [];
  const edges = [
    { dx: 0, dy: -1, corners: [0, 0, 1, 0] },
    { dx: 1, dy: 0, corners: [1, 0, 1, 1] },
    { dx: 0, dy: 1, corners: [0, 1, 1, 1] },
    { dx: -1, dy: 0, corners: [0, 0, 0, 1] }
  ];
  for (const [row, cells] of THIRD_LANDING_ROWS.entries()) {
    for (let column = 0; column < cells.length; column++) {
      if (cells[column] === "#") continue;
      for (const { dx, dy, corners } of edges) {
        const next = THIRD_LANDING_ROWS[row + dy]?.[column + dx];
        if (next && next !== "#") continue;
        // The breach and the deeper passage open off either end of row three.
        if (row === 2 && next === undefined && dx) continue;
        const [x1, y1, x2, y2] = corners;
        walls.push({ c: [origin.x + (column + x1) * GRID_SIZE, origin.y + (row + y1) * GRID_SIZE,
          origin.x + (column + x2) * GRID_SIZE, origin.y + (row + y2) * GRID_SIZE] });
      }
    }
  }
  return walls;
}

function drawingsFrom(origin, starts) {
  const rect = (at, width, color, text = "", sort = 0) => ({
    ...at, sort, shape: { type: "r", width, height: GRID_SIZE }, locked: true,
    fillType: CONST.DRAWING_FILL_TYPES.SOLID, fillColor: color, fillAlpha: 0.82,
    strokeWidth: 0, text, fontFamily: "Signika", fontSize: 18, textColor: "#f6efdb"
  });
  const ground = [];
  for (const [row, cells] of THIRD_LANDING_ROWS.entries()) {
    for (const run of cells.matchAll(/#+|[^#]+/g)) {
      const color = run[0].startsWith("#") ? "#17232b" : "#516568";
      ground.push(rect({ x: origin.x + run.index * GRID_SIZE, y: origin.y + row * GRID_SIZE },
        run[0].length * GRID_SIZE, color));
    }
  }
  const locations = [
    ...SITES,
    ...starts.map((square, i) => ({ square, label: i === 0 ? "Start A" : "Start B", color: "#385b4d" }))
  ].map(({ square, label, color }) => rect(squareAt(origin, square), GRID_SIZE, color, label, 1));
  const columns = [...THIRD_LANDING_ROWS[0]].map((_cell, i) => rect({
    x: origin.x + i * GRID_SIZE, y: origin.y - GRID_SIZE
  }, GRID_SIZE, "#18242a", String.fromCharCode(65 + i)));
  const rows = THIRD_LANDING_ROWS.map((_row, i) => rect({
    x: origin.x - GRID_SIZE, y: origin.y + i * GRID_SIZE
  }, GRID_SIZE, "#18242a", String(i + 1)));
  return [...ground, ...locations, ...columns, ...rows];
}

function uniqueName(collection, title) {
  let name = title;
  for (let copy = 2; collection.getName(name); copy++) name = `${title} ${copy}`;
  return name;
}

/** Prepare a fresh map. Players' linked character sheets and the world's active scene stay in place. */
export async function buildThirdLanding({ characters = [], control = false,
  position = control ? "control" : "comparison" } = {}) {
  if (!game.user.isGM) throw new Error("A GM can build The Third Landing.");
  if (!Array.isArray(characters) || characters.length > 2 || new Set(characters).size !== characters.length
    || characters.some(actor => actor?.type !== "character" || game.actors.get(actor.id) !== actor)) {
    throw new Error("Supply up to two different world characters, in setup and payoff order.");
  }

  const starts = STARTS[position];
  if (!starts) throw new Error(`Unknown Third Landing starting position ${position}.`);
  const actors = [];
  for (const { name } of RUNNERS) actors.push(await buildMonster(name));
  const scene = await Scene.create({
    name: uniqueName(game.scenes, TITLE), navigation: false, tokenVision: false, padding: 0.2,
    width: THIRD_LANDING_ROWS[0].length * GRID_SIZE, height: THIRD_LANDING_ROWS.length * GRID_SIZE,
    grid: { type: CONST.GRID_TYPES.SQUARE, size: GRID_SIZE, distance: 1, units: "sq",
      color: "#a4b2b8", alpha: 0.45 },
    background: { color: "#18242a" }
  });
  try {
    const { sceneX: x, sceneY: y } = scene.dimensions;
    const origin = { x, y };
    const shape = square => ({ type: "rectangle", ...squareAt(origin, square),
      width: GRID_SIZE, height: GRID_SIZE });
    await scene.createEmbeddedDocuments("Drawing", drawingsFrom(origin, starts));
    await scene.createEmbeddedDocuments("Wall", wallsFrom(origin));
    /*
     * **Found by name, not by position.**  **[FIXED 2026-12-10]** These were destructured in
     * request order, and in some live runs the bell's scene-use settings landed on the Loose
     * rubble while the bell was left with none: the builder then failed reading `runner`, and a
     * player's tray offered no bell to jam. The client returns whatever order the server
     * reports, and nothing promises that is the order asked for.
     */
    const made = await scene.createEmbeddedDocuments("Region", [
      { name: "Inspection ledge", shapes: [shape("F2"), shape("G2")] },
      { name: "Loose rubble", shapes: [shape("I3")] },
      { name: "Patrol bell", shapes: BELL_ACCESS.map(shape), flags: { cardrpg: { thirdLandingBell: true } } }
    ]);
    const region = name => {
      const found = made.find(doc => doc.name === name);
      if (!found) throw new Error(`The Third Landing region ${name} was not created.`);
      return found;
    };
    const [ledge, rubble, bell] = ["Inspection ledge", "Loose rubble", "Patrol bell"].map(region);
    await setGround(ledge, { effects: ["high"] });
    await setGround(rubble, { effects: ["difficult"] });

    const tokenData = await Promise.all([...actors, ...characters].map(async (actor, i) => {
      const npc = i < RUNNERS.length;
      const partyIndex = i - RUNNERS.length;
      const square = npc ? RUNNER_STARTS[position]?.[i] ?? RUNNERS[i].square : starts[partyIndex];
      const art = npc ? portraitOf(actor) : "";
      const rotation = PARTY_ROTATIONS[position]?.[partyIndex];
      return (await actor.getTokenDocument({ ...squareAt(origin, square), actorLink: !npc,
        level: scene.initialLevel.id, ...(rotation != null ? { rotation } : {}),
        ...(art ? { texture: { src: art } } : {}) }, { parent: scene })).toObject();
    }));
    const tokens = await scene.createEmbeddedDocuments("Token", tokenData);
    const runners = actors.map(actor => tokens.find(token => token.actorId === actor.id));
    if (runners.some(token => !token)) throw new Error("The Third Landing runner tokens could not be placed.");
    if (position === "read-save") {
      // Keep the Watcher in the race so Slowed matters even after a hit.
      await runners[0].actor.update({ "system.health.base": 8, "system.health.value": 8 });
    }
    const configured = await configureSceneUse(bell, { used: "Jammed", closed: "Rung",
      runner: { tokens: runners.map(token => token.id), square: squareAt(origin, SIGNAL_SQUARE) } });
    if (!configured) throw new Error("The patrol bell could not be configured.");

    await scene.update({ navigation: true, "flags.cardrpg.thirdLanding": { origin } });
    if (game.settings.get("core", "gridDiagonals") !== CONST.GRID_DIAGONALS.EQUIDISTANT) {
      ui.notifications.warn("The Third Landing's routes assume Equidistant diagonals in the world settings.");
    }
    return scene;
  } catch (error) {
    await scene.delete();
    throw error;
  }
}

const CASTER_HAND = ["Open the Book", "Back Away", "Back Away", "The Second Breath", "Wand Work"];
const FAITH = {
  name: "Faith", starter: CASTER_DECK, spells: ["Name the Guilty"], belt: "Snare Line",
  cuts: ["The Sharp Word", "The Sharp Word", "The Long Word", "Hand and Word"], hand: CASTER_HAND
};
const STRENGTH = {
  name: "Strength", starter: WARRIOR_DECK, weapon: "Longsword", cuts: ["Strike"], adds: ["Follow the Verdict"],
  hand: ["Follow the Verdict", "Strike", "Advance", "Advance", "Second Wind"]
};
const MIND = {
  name: "Mind", starter: CASTER_DECK, spells: ["The Mark of Things to Come"], belt: "Snare Line", hand: CASTER_HAND
};
const SHADE = {
  name: "Shade", starter: SHADE_DECK, weapon: "Shortbow", cuts: ["Knife Work"]
};
const BASH = {
  ...STRENGTH, cuts: ["Strike", "Heavy Swing"], adds: ["Follow the Verdict", "Shield Bash"],
  hand: ["Follow the Verdict", "Shield Bash", "Advance", "Advance", "Second Wind"]
};
const FIRE_MIND = { ...FAITH, name: "Mind", belt: "Striker Pot" };
const FIRE_BASH = { ...BASH, cuts: ["Heavy Swing"], adds: ["Shield Bash"],
  hand: ["Strike", "Shield Bash", "Advance", "Advance", "Second Wind"] };
const overwatchPair = card => [
  { ...STRENGTH, cuts: [], adds: [], belt: "Marked Arrowhead",
    hand: ["Strike", "Advance", "Advance", "Quick Hands", "Second Wind"] },
  { ...SHADE, adds: [card], hand: [card, "Knife Work", "Quick Step", "Quick Step", "Bind the Wound"] }
];
const TRIALS = new Map([
  ["faith-strength", [FAITH, STRENGTH]],
  ["guard", [FAITH, {
    ...STRENGTH, cuts: ["Strike", "Strike"], adds: ["Follow the Verdict", "Take the Blow"],
    hand: ["Follow the Verdict", "Take the Blow", "Advance", "Advance", "Second Wind"]
  }]],
  ["mind-shade", [MIND, { ...SHADE, adds: ["Take the Shot"],
    hand: ["Take the Shot", "Knife Work", "Quick Step", "Quick Step", "Bind the Wound"] }
  ]],
  ["read-save", [MIND, { ...SHADE, cuts: ["Knife Work", "Knife Work"], adds: ["Pin the Shadow", "Take the Shot"],
    hand: ["Pin the Shadow", "Take the Shot", "Quick Step", "Quick Step", "Bind the Wound"] }
  ]],
  ["covering", [MIND, { ...SHADE, adds: ["Covering Shot"],
    hand: ["Covering Shot", "Knife Work", "Quick Step", "Quick Step", "Bind the Wound"] }
  ]],
  ["control", [FAITH, BASH]],
  ["steady", [FAITH, { ...STRENGTH, adds: ["Steady Your Partner"],
    hand: ["Steady Your Partner", "Strike", "Advance", "Advance", "Second Wind"] }
  ]],
  ["support", [
    { ...SHADE, belt: "Smoke Bomb", adds: ["Pass the Kit"],
      hand: ["Pass the Kit", "Knife Work", "Quick Step", "Off Hand", "Bind the Wound"] },
    { ...STRENGTH, adds: ["Get Them Clear"],
      hand: ["Get Them Clear", "Quick Hands", "Strike", "Advance", "Second Wind"] }
  ]],
  ["overwatch", overwatchPair("Watch the Mark")],
  ["overwatch-ordinary", overwatchPair("At Full Draw")],
  ["fire", [{ ...FIRE_MIND, spells: ["Scorch", "Smoke in the Lungs"] }, FIRE_BASH]],
  ["steam", [{ ...FIRE_MIND, spells: ["Scorch", "Steam Veil"] }, FIRE_BASH]]
]);

function takeTrialCard(cards, name, role) {
  const index = cards.findIndex(card => card.name === name);
  if (index < 0) throw new Error(`Missing ${name} in the ${role} trial deck.`);
  return cards.splice(index, 1)[0];
}

function trialDocument(kind, name, overrides) {
  const entry = contentEntry(kind, name);
  if (!entry) throw new Error(`Missing Third Landing ${kind} named ${name}.`);
  return contentDocument(entry, overrides, { identify: true });
}

function trialLoadout(preset) {
  const deck = preset.starter.flatMap(card => Array.from({ length: card.copies ?? 1 }, () => actionCardData(card)));
  for (const name of preset.cuts ?? []) takeTrialCard(deck, name, preset.name);
  for (const name of preset.adds ?? []) deck.push(trialDocument("card", name));
  const hand = preset.hand.map(name => takeTrialCard(deck, name, preset.name));

  const items = (preset.spells ?? []).map(name => trialDocument("spell", name, { prepared: true }));
  const spellSlots = items.reduce((total, spell) => total + spell.system.strength, 0);
  if (preset.weapon) items.push(trialDocument("item", preset.weapon, { equipped: true, equippedTo: "hands" }));
  if (preset.belt) items.push(trialDocument("item", preset.belt, { equipped: true, equippedTo: "belt" }));
  return { cards: [...hand, ...deck], hand: preset.hand, items, spellSlots };
}

/** Prepare fresh sheets, personal stacks and a map for a paired trial. */
export async function buildThirdLandingTrial({ trial = "faith-strength", players = [], fixedHand = true } = {}) {
  if (!game.user.isGM) throw new Error("A GM can build The Third Landing trials.");
  const presets = TRIALS.get(trial);
  if (!presets) throw new Error(`Unknown Third Landing trial ${trial}.`);
  if (!Array.isArray(players) || (players.length !== 0 && players.length !== 2)
    || new Set(players).size !== players.length
    || players.some(user => !user || game.users.get(user.id) !== user || user.isGM)) {
    throw new Error("Supply two different world players in setup and payoff order, or leave players empty.");
  }

  const loadouts = presets.map(trialLoadout);
  const characters = [];
  try {
    for (const [i, loadout] of loadouts.entries()) {
      const owner = players[i];
      const actor = await Actor.create({
        name: uniqueName(game.actors, `Third Landing · ${presets[i].name}`), type: "character",
        system: { spellSlots: { base: loadout.spellSlots }, actionDeck: { base: loadout.cards.length } },
        items: loadout.items,
        ...(owner ? { ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE,
          [owner.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER } } : {})
      }, { cardrpgManualDecks: true });
      characters.push(actor);
      await buildCharacterDecks(actor);
      const deck = deckOf(actor, "action");
      const cards = await deck.createEmbeddedDocuments("Card", loadout.cards);
      if (fixedHand) {
        // Foundry may return embedded documents in a different order than their inputs.
        const remaining = [...cards];
        const opening = loadout.hand.map(name => takeTrialCard(remaining, name, actor.name).id);
        const dealt = await move(deck, deckOf(actor, "actionHand"), opening);
        if (dealt.length !== opening.length) throw new Error(`Could not deal the ${actor.name} opening hand.`);
      } else {
        await deck.shuffle({ chatNotification: false });
      }
    }
    const position = TRIAL_POSITIONS[trial] ?? (Object.hasOwn(STARTS, trial) ? trial : "comparison");
    return await buildThirdLanding({ characters, position });
  } catch (error) {
    // Include any stacks created before buildCharacterDecks could link them to the new actor.
    const stacks = game.cards.filter(stack => characters.some(actor =>
      stack.getFlag("cardrpg", "cardrpgContent")?.startsWith(`character.${actor.id}.`)));
    await Actor.deleteDocuments(characters.map(actor => actor.id));
    await Cards.deleteDocuments(stacks.map(stack => stack.id));
    throw error;
  }
}

/*
 * **The setup dialog the compendium macro opens.**  **[BUILT 2026-12-11]**
 *
 * The playtest guide set the scene up with a script a GM pasted into a macro and edited by hand:
 * account names typed into `getName`, a trial key from a list in prose. A typo there is an
 * exception in the console at the start of a session. So the choices are menus of what the world
 * actually holds, and the macro in the Macros compendium is one line calling this -- a macro
 * imported into a world is a copy that never updates, and a one-line call cannot go stale.
 */
const trialKit = preset => [...(preset.spells ?? []), ...(preset.adds ?? []), preset.belt]
  .filter(Boolean).join(", ");

/** Each trial as a menu line: its key, and what the two characters carry into it. */
export const THIRD_LANDING_TRIALS = Object.freeze([...TRIALS].map(([key, [setup, payoff]]) => ({
  key, label: `${key}: ${setup.name} (${trialKit(setup)}) and ${payoff.name} (${trialKit(payoff) || payoff.weapon})`
})));

export async function openThirdLanding() {
  if (!game.user.isGM) {
    ui.notifications.warn("Only a GM can build The Third Landing.");
    return null;
  }
  const esc = foundry.utils.escapeHTML;
  const option = (value, label, selected = false) =>
    `<option value="${esc(value)}"${selected ? " selected" : ""}>${esc(label)}</option>`;
  const players = game.users.filter(user => !user.isGM);
  const heroes = game.actors.filter(actor => actor.type === "character")
    .sort((a, b) => a.name.localeCompare(b.name));
  const playerMenu = name => `<select name="${name}">${option("", "Nobody: a GM dry run")}${
    players.map(user => option(user.id, user.name)).join("")}</select>`;
  const heroMenu = name => `<select name="${name}">${option("", "None")}${
    heroes.map(actor => option(actor.id, actor.name)).join("")}</select>`;

  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: "The Third Landing" },
    position: { width: 520 },
    content: `<div class="cardrpg cr-thirdlanding">
      <p>Builds a new map with the walls, ledge, rubble, the two runners and the bell. It opens
        for you only: activate it when the players are ready.</p>
      <label><input type="radio" name="party" value="trial" checked>
        Build two trial characters</label>
      <fieldset><legend>Trial characters</legend>
        <label>Trial <select name="trial">${THIRD_LANDING_TRIALS
          .map(t => option(t.key, t.label, t.key === "faith-strength")).join("")}</select></label>
        <label>Setup player ${playerMenu("setup")}</label>
        <label>Payoff player ${playerMenu("payoff")}</label>
        <label><input type="checkbox" name="fixedHand">
          Deal the prepared opening hands (a demonstration, not a game)</label>
      </fieldset>
      <label><input type="radio" name="party" value="world">
        Use characters already in this world</label>
      <fieldset><legend>World characters</legend>
        <label>Setup character ${heroMenu("first")}</label>
        <label>Payoff character ${heroMenu("second")}</label>
        <label><input type="checkbox" name="control">
          Control starting positions (the Shield Bash and Snare Line trial)</label>
      </fieldset>
    </div>`,
    ok: {
      label: "Build the map",
      callback: (event, button) => {
        const f = button.form.elements;
        return {
          party: f.party.value, trial: f.trial.value, fixedHand: f.fixedHand.checked,
          setup: f.setup.value, payoff: f.payoff.value,
          first: f.first.value, second: f.second.value, control: f.control.checked
        };
      }
    },
    rejectClose: false
  });
  if (!choice) return null;

  try {
    let scene;
    if (choice.party === "trial") {
      const chosen = [choice.setup, choice.payoff].filter(Boolean);
      if (chosen.length === 1) throw new Error("Choose both players, or neither for a GM dry run.");
      if (chosen.length === 2 && chosen[0] === chosen[1]) throw new Error("Choose two different players.");
      scene = await buildThirdLandingTrial({ trial: choice.trial, fixedHand: choice.fixedHand,
        players: chosen.map(id => game.users.get(id)) });
    } else {
      const chosen = [choice.first, choice.second].filter(Boolean);
      if (chosen.length === 2 && chosen[0] === chosen[1]) throw new Error("Choose two different characters.");
      scene = await buildThirdLanding({ control: choice.control,
        characters: chosen.map(id => game.actors.get(id)) });
    }
    await scene.view();
    ui.notifications.info(`${scene.name} is ready. Activate it when the players are ready to enter.`);
    return scene;
  } catch (error) {
    ui.notifications.error(error.message);
    console.error(error);
    return null;
  }
}
