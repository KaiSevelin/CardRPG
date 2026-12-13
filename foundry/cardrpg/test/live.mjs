/**
 * **The engine, executed.**  [BUILT 2026-11-13]
 *
 * `validate.mjs` reads the source. It is fifteen thousand lines of the most useful checking this
 * project has, and it has never once **run** a line of the engine: every check it makes is a
 * statement about text. That is why three of this week's defects were invisible to it and all
 * three were found by eye --
 *
 *   - *Hold all* toggled on `isReserved(card) !== down`, which skips exactly the cards that need
 *     changing. The button did the opposite of its label from the day it shipped.
 *   - `prune` compared an escaped option value against a raw name, so the one action card in
 *     ninety-three with an apostrophe silently pruned nothing, after the level was spent.
 *   - `roomForInjury` read `cap ?? 1`, and `null ?? 1` is `1`, so the one category declared
 *     uncapped was capped at one and the next line could never fire.
 *
 * A source reader cannot catch any of those, because the source says the right thing in all three
 * cases. Only running them does, which is what this is: a real Foundry server, a real browser, the
 * real system, and questions asked of the objects themselves.
 *
 * **It runs on a copy of the world and deletes it afterwards.** The probes are destructive on
 * purpose -- one of them prunes a card out of a deck for ever -- so every run starts from the same
 * state and the world you actually play in is never opened. That is also what makes the run
 * repeatable, which a harness that mutated a live world would not be.
 *
 * **It downloads nothing.** `playwright-core` drives the Edge that is already on the machine, so
 * the harness costs a dev dependency of a few megabytes rather than a browser of a hundred and
 * fifty.
 *
 *   npm run live                 the default world, the default browser
 *   npm run live -- --keep       leave the scratch world behind to look at
 *   npm run live -- --show       a visible browser, for watching it go wrong
 *   npm run live -- --app=<dir>  where Foundry is, if it is somewhere unusual
 *   npm run live -- --only=a,b    only the probes whose names contain a or b
 *
 * `--only` is for writing a probe, not for trusting one: a run that skips nine tenths of the suite
 * says nothing about the nine tenths. It exists because the server takes half a minute to come up
 * and a new probe is wrong four times before it is right, and the whole suite between each of
 * those is the difference between checking a thing and guessing at it. Every claim in a commit
 * message comes from a run with no `--only` at all.
 *
 * **What it is not.** It is not a replacement for `npm test` and never will be: it asks about a
 * dozen things and the validator asks about a thousand. It is the other half -- the half that can
 * only be answered by doing it.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

/** The system folder this file lives in, which is what gets linked into the scratch data dir. */
const SYSTEM_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* -------------------------------------------- */
/*  Where everything is                         */
/* -------------------------------------------- */

const arg = (name, fallback = null) => {
  const hit = process.argv.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const flag = name => process.argv.includes(`--${name}`);

/*
 * **Found rather than configured**, because the one thing a harness must not do is need a setup
 * step of its own. The Windows installer's folder is named for the generation it first installed
 * and never renamed, so a machine running 14 can have it under `FVTT12` -- which is exactly the
 * kind of thing that is worth probing for rather than asserting.
 */
const APP_CANDIDATES = [
  process.env.FOUNDRY_APP,
  arg("app"),
  "C:/Program Files/FVTT12/Foundry Virtual Tabletop/resources/app",
  "C:/Program Files/Foundry Virtual Tabletop/resources/app",
  "/Applications/FoundryVTT.app/Contents/Resources/app",
  `${os.homedir()}/foundryvtt/resources/app`,
  `${os.homedir()}/foundryvtt`
].filter(Boolean);

const DATA_CANDIDATES = [
  process.env.FOUNDRY_DATA,
  arg("data"),
  `${process.env.LOCALAPPDATA ?? ""}/FoundryVTT`,
  `${os.homedir()}/Library/Application Support/FoundryVTT`,
  `${os.homedir()}/.local/share/FoundryVTT`
].filter(Boolean);

function findApp() {
  for (const dir of APP_CANDIDATES) {
    const main = path.join(dir, "main.mjs");
    if (fs.existsSync(main)) return { dir, main };
  }
  throw new Error("Could not find Foundry's resources/app. Pass --app=<dir> or set FOUNDRY_APP.\n"
    + `Looked in:\n  ${APP_CANDIDATES.join("\n  ")}`);
}

function findData() {
  for (const dir of DATA_CANDIDATES) {
    if (fs.existsSync(path.join(dir, "Data", "worlds"))) return dir;
  }
  throw new Error("Could not find a Foundry user data directory. Pass --data=<dir> or set "
    + `FOUNDRY_DATA.\nLooked in:\n  ${DATA_CANDIDATES.join("\n  ")}`);
}

const PORT = Number(arg("port", "30009"));
const SOURCE_WORLD = arg("world", "cardrpg-smoke");
const SCRATCH_WORLD = "cardrpg-live";

/* -------------------------------------------- */
/*  The scratch world                           */
/* -------------------------------------------- */

/**
 * **A data directory of its own**, built fresh and thrown away.  **[BUILT 2026-11-13]**
 *
 * The first version ran against the real one, which works right up until somebody has Foundry
 * open -- the desktop app takes a lock on the whole user data directory, and the harness died with
 * *this directory is already locked by another process* and a stack trace. A test you cannot run
 * while you are looking at the thing it tests is a test you will not run.
 *
 * So the server is given its own directory holding exactly three things:
 *
 *   Config/license.json              copied, the one file a server will not start without
 *   Data/systems/cardrpg             a junction to this repo, because 644 pieces of art are not
 *                                    worth duplicating per run -- and a link means the harness
 *                                    always tests the working tree rather than a stale copy
 *   Data/worlds/cardrpg-live         the copied world
 *
 * Nothing else: no modules, no other systems, no settings. That is a second property worth having
 * for free -- whatever the harness finds is the system's, not a module's.
 */
function makeScratchData(realData) {
  const root = path.join(os.tmpdir(), "cardrpg-live-data");
  removeScratchData(root);
  for (const dir of [["Config"], ["Data", "systems"], ["Data", "worlds"], ["Data", "modules"]]) {
    fs.mkdirSync(path.join(root, ...dir), { recursive: true });
  }

  const licence = path.join(realData, "Config", "license.json");
  if (!fs.existsSync(licence)) {
    throw new Error(`No licence at ${licence}. Run Foundry once, or pass --data=<dir>.`);
  }
  fs.copyFileSync(licence, path.join(root, "Config", "license.json"));
  /* A junction rather than a copy. Windows allows one without elevation; a symlink does not. */
  fs.symlinkSync(SYSTEM_DIR, path.join(root, "Data", "systems", "cardrpg"), "junction");
  return root;
}

/**
 * Delete the scratch directory, **unlinking the junction first and checking that it is one**.
 *
 * `fs.rmSync` does not follow links, so recursing into the repo should be impossible -- and
 * "should be impossible" is not the standard for a recursive delete pointed at a directory that
 * contains a link to the source tree. The link is removed by hand, and only after `lstat` agrees
 * it is a link.
 */
function removeScratchData(root) {
  const link = path.join(root, "Data", "systems", "cardrpg");
  if (fs.existsSync(path.dirname(link))) {
    let stat = null;
    try { stat = fs.lstatSync(link); } catch { stat = null; }
    if (stat?.isSymbolicLink()) fs.unlinkSync(link);
    else if (stat) throw new Error(`${link} is not a link; refusing to delete it.`);
  }
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}

/**
 * Copy the world into the scratch directory.
 *
 * A world is a few hundred kilobytes of LevelDB, so this costs nothing and buys the only property
 * that matters: the probes may break whatever they like. `LOCK` is a running server's file and is
 * left behind; copying one into a fresh world is how you get a world that will not open.
 */
function makeScratchWorld(data, into) {
  const from = path.join(data, "Data", "worlds", SOURCE_WORLD);
  const worlds = path.join(into, "Data", "worlds");
  const to = path.join(worlds, SCRATCH_WORLD);
  if (!fs.existsSync(from)) {
    throw new Error(`No world "${SOURCE_WORLD}" in ${path.dirname(from)}. Pass --world=<id>.`);
  }
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true, filter: src => path.basename(src) !== "LOCK" });

  const manifest = path.join(to, "world.json");
  const world = JSON.parse(fs.readFileSync(manifest, "utf8"));
  world.id = SCRATCH_WORLD;
  world.title = "Card RPG live harness";
  world.description = "Built and deleted by test/live.mjs on every run. Nothing here is kept.";
  delete world.lastPlayed;
  fs.writeFileSync(manifest, JSON.stringify(world, null, 2), "utf8");
  return to;
}

/* -------------------------------------------- */
/*  Boot                                        */
/* -------------------------------------------- */

function startServer(main, data) {
  const server = spawn(process.execPath, [
    main, `--dataPath=${data}`, `--port=${PORT}`, "--noupnp", "--headless",
    `--world=${SCRATCH_WORLD}`
  ], { stdio: ["ignore", "pipe", "pipe"] });

  const log = [];
  server.stdout.on("data", d => log.push(String(d)));
  server.stderr.on("data", d => log.push(String(d)));

  return { server, log, ready: new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Foundry did not start in 90s:\n${log.join("")}`)),
      90000);
    server.stdout.on("data", d => {
      if (String(d).includes("listening")) { clearTimeout(timer); resolve(); }
    });
    server.on("exit", code => {
      clearTimeout(timer);
      const text = log.join("");
      /* It should not happen now the harness has a directory of its own, but this message
       * arrived once buried in a stack trace and cost a run to read. */
      if (/already locked by another process/.test(text)) {
        reject(new Error("Foundry has that data directory locked. The harness uses a scratch "
          + "directory of its own, so this means --data= was pointed at a live one."));
        return;
      }
      reject(new Error(`Foundry exited with ${code} before listening:\n${log.join("")}`));
    });
  }) };
}

/**
 * Join as the given user, or the first user, and reload if the world does not come up.
 *
 * The reload is not superstition. The first socket a freshly redirected client opens can beat the
 * server's association of that session with a user, and `Game.getData` answers the race with an
 * empty payload -- which fails validation on `release` and leaves `game.ready` false for ever. A
 * second load has a session the server already knows about. One retry is enough; three is cheap.
 */
async function join(page, userId) {
  await page.goto(`http://localhost:${PORT}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("select[name=userId]", { timeout: 60000 });
  const user = await page.evaluate(id =>
    [...document.querySelectorAll("select[name=userId] option")]
      .find(o => o.value && (!id || o.value === id))?.value, userId);
  if (!user) throw new Error(userId ? `Could not join as user ${userId}.`
    : "The world has no users to join as.");
  await page.selectOption("select[name=userId]", user);
  await page.click("button[name=join]");
  return waitForGame(page);
}

async function waitForGame(page) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.waitForFunction(() => globalThis.game?.ready === true, null, { timeout: 40000 });
      return attempt;
    } catch {
      if (attempt === 3) throw new Error("The world never reached game.ready.");
      await page.goto(`http://localhost:${PORT}/game`, { waitUntil: "domcontentloaded" });
    }
  }
}

/**
 * Put the engine's own modules on the page under one name, so a probe reads like the code does.
 *
 * Imported over HTTP from the running server rather than from disk: that is the **shipped** module
 * graph, the one the browser actually parses, so a probe cannot accidentally test a file the game
 * does not load.
 */
async function arm(page) {
  await page.evaluate(async () => {
    const [decks, resolve, graph, content, config] = await Promise.all([
      import("/systems/cardrpg/module/decks.mjs"),
      import("/systems/cardrpg/module/resolve.mjs"),
      import("/systems/cardrpg/module/graph.mjs"),
      import("/systems/cardrpg/module/content.mjs"),
      import("/systems/cardrpg/module/config.mjs")
    ]);
    const hero = game.actors.find(a => a.type === "character");
    if (!hero) throw new Error("The world holds no character to probe.");
    globalThis.LIVE = { ...decks, ...resolve, graph, content, CARDRPG: config.CARDRPG, hero };
    /*
     * **A second FIGURE, which means a second actor.**  **[BUILT 2026-12-04]**
     *
     * A second token of a linked actor is the same figure as far as the engine is concerned:
     * `imposeGround` and `areaTargets` both work in actors, and `getActiveTokens()[0]` hands over
     * whichever token Foundry likes. So a probe that put two tokens of one Goblin on the board
     * could not tell *the figure two squares away was caught* from *the thrower was caught* -- and
     * two rows passed on that confusion before it was found.
     *
     * Here rather than in a probe because three probes want it: each `page.evaluate` is its own
     * closure, so a helper defined in one is invisible to the next, and the aura probe wrote this
     * out by hand before the traps did.
     */
    globalThis.LIVE.copyActor = async (from, name) => {
      const data = {
        ...from.toObject(), _id: null, name, items: [],
        prototypeToken: { ...from.prototypeToken.toObject(), name, actorLink: true }
      };
      delete data.system.decks;
      const made = await Actor.create(data, { keepId: false });
      await new Promise(res => setTimeout(res, 200));
      return made;
    };
    /*
     * **What the hero was holding when the run began.**  **[BUILT 2026-12-01]**
     *
     * Equipment is the third thing probes leak into each other, after the hand and the numbers on
     * the sheet, and it is the one that reads least like itself: a Cast refused with *Nothing
     * equipped can cast* is a focus some other probe took out of the hero's hands four hundred
     * lines ago. Three of this harness's own notes record a version of it.
     *
     * Taken once, here, rather than per probe: *the* known state is the state the world arrived
     * in, and a snapshot taken later would freeze whatever the last probe happened to leave.
     */
    /*
     * **A click, and then the thing the click was supposed to do.**  **[BUILT 2026-12-03]**
     *
     * Twelve places in this suite clicked something inside the page and then slept for a fixed
     * number of milliseconds -- 200 for a menu, 600 for an ApplicationV2 sheet, 800 for a chat
     * message. Every one of those is a guess about how busy the browser is, and a full run is
     * busier than a single probe: three checks about opening a slate sheet failed in one full run
     * and passed seventeen of seventeen on their own, which is the shape of a guess that was low.
     *
     * **A duration is not a consequence.** These two wait for the consequence instead, and they
     * return as soon as it arrives -- so the common case is *faster* than the sleep it replaces
     * and the slow case is three seconds rather than a failure.
     *
     * `until` answers false rather than throwing, so a probe can say *the sheet never opened* in
     * its own words instead of reporting whatever the missing thing made it read.
     */
    /*
     * **Created documents, in the order they were asked for.**  **[BUILT 2026-12-10]**
     *
     * Foundry does not promise that a batch create returns its documents in request order,
     * and in full runs it sometimes did not. Every probe that wrote `const [a, b] = await
     * ...createEmbeddedDocuments(...)` then held the wrong documents a few runs in ten: the
     * hero's combatant on the patient's token, the staff where the shield should be, the
     * Quick Hands id under the Second Wind's name. The probes failed somewhere different each
     * run and passed on their own, which read as timing for a long while. third-landing.mjs
     * says the same about its decks, and its region builder was caught by it here too.
     *
     * `key` matches each result to its input: a field both carry (`name`, `actorId`,
     * `tokenId`), or `xy` for twin tokens of one actor. Equal keys are interchangeable.
     */
    globalThis.LIVE.createInOrder = async (key, parent, type, data) => {
      const made = type === null ? await parent.createDocuments(data)
        : await parent.createEmbeddedDocuments(type, data);
      const keyOf = key === "xy" ? d => `${Math.round(d.x)}:${Math.round(d.y)}` : d => d?.[key];
      const pool = [...made];
      return data.map(d => {
        const at = pool.findIndex(doc => keyOf(doc) === keyOf(d));
        if (at < 0) throw new Error(`createInOrder: nothing was created for ${key} ${keyOf(d)}`);
        return pool.splice(at, 1)[0];
      });
    };
    globalThis.LIVE.until = async (test, { tries = 60, gap = 50 } = {}) => {
      for (let i = 0; i < tries; i++) {
        try { if (test()) return true; } catch { /* a node that is not drawn yet */ }
        await new Promise(r => setTimeout(r, gap));
      }
      return false;
    };
    /*
     * **Wait for these actors' card piles to stop moving.**  **[2026-12-12]** Ending a combat runs
     * `onCombatEnd`, and a new round deals hands, from hooks nobody awaits. A teardown that deletes
     * the stacks under either makes a server delete of a card already gone, and the throw hides
     * every row the probe returned. Settled is three quiet polls in a row, six seconds at most.
     */
    globalThis.LIVE.settled = async actors => {
      const piles = () => actors.filter(Boolean)
        .flatMap(actor => globalThis.LIVE.allStacks(actor))
        .map(stack => `${stack.id}:${stack.cards.size}`).join();
      for (let last = "", quiet = 0, i = 0; quiet < 3 && i < 60; i++) {
        await new Promise(r => setTimeout(r, 100));
        const now = piles();
        quiet = now === last ? quiet + 1 : 0;
        last = now;
      }
    };
    globalThis.LIVE.clicked = async (el, test, opts) => {
      el?.click();
      return globalThis.LIVE.until(test, opts);
    };

    globalThis.LIVE.loadout = hero.items.filter(i => i.type === "item")
      .map(i => ({ id: i.id, equipped: !!i.system.equipped,
        slot: i.system.equippedSlot ?? "" }));

    /*
     * **Stage a half, because a stack is an action now.**  [2026-11-22]
     *
     * The play panel used to hold every equipped item the moment it was equipped, so a probe
     * about the panel could open the tray and look. It does not any more: gear joins a stack
     * when a card above it says what the gear is for. Three probes were reading an empty panel
     * and two of them said so.
     *
     * It returns what it staged, so a probe that finds nothing can say *no Strike in hand*
     * rather than fail on a selector twenty seconds later.
     */
    /*
     * **Clean up after a fight rather than leaving it to `settle`.**  **[BUILT 2026-11-24]**
     *
     * `deleteCombat` runs `afterCombat` and does not await it, so a probe that ends a fight and
     * returns hands the NEXT probe a deck that is still being swept. `settle` has guarded against
     * that since it was written and the guard is a guess: it waits for the hand to stop changing
     * for a hundred and fifty milliseconds, which is long enough almost always.
     *
     * Almost always is the problem. One full run in three ended with a thirteen-check cascade
     * three hundred lines downstream -- a HUD with nothing in its hand, reported as *a Strike is
     * staged: false* -- and the probe that caused it had already returned. So a probe that starts
     * a fight finishes it: wait for the combat to be gone, wait for the card movement to stop,
     * then CHECK the hand is at size rather than assume the refill held.
     *
     * The same three steps `settle` does, in the one place that knows a fight just ended.
     */
    globalThis.LIVE.afterFight = async () => {
      const hero = globalThis.LIVE.hero;
      for (let i = 0; i < 40 && (game.combats?.size ?? 0); i++) {
        await new Promise(r => setTimeout(r, 50));
      }
      const hand = globalThis.LIVE.deckOf(hero, "actionHand");
      let last = -1;
      let same = 0;
      for (let i = 0; i < 60 && same < 4; i++) {
        await new Promise(r => setTimeout(r, 50));
        const n = hand?.cards.size ?? 0;
        same = n === last ? same + 1 : 0;
        last = n;
      }
      const want = hero.system.handSize?.max ?? 5;
      for (let i = 0; i < 20 && (hand?.cards.size ?? 0) < want; i++) {
        await globalThis.LIVE.refill(hero);
        await new Promise(r => setTimeout(r, 100));
      }
      return hand?.cards.size ?? 0;
    };

    /**
     * **And it fetches one if the deal did not give it one.**  **[FIXED 2026-12-01]**
     *
     * A hand is dealt with `moveRandom` -- *drawing n random cards without replacement is
     * distributionally identical to drawing from a shuffled deck* -- so **whether a Strike is in it
     * is a coin toss**, and this helper returned `null` when the toss went the other way. Nine rows
     * across three probes then failed with *a Strike is staged: false*, which reads as a renderer
     * fault and is a hand.
     *
     * That was the last of the flakes: settling before every probe fixed the state a probe
     * inherits, and could not fix the one thing the deal does not promise. Measured over four full
     * runs -- three different probe families, always this shape, never the same one twice.
     *
     * So it moves a Strike out of the deck into the hand rather than hoping for one. The hand is
     * one card over size for the rest of the probe and the next `settle` puts it back, which is the
     * same licence every probe here already takes when it plants a card. A helper that asks for a
     * Strike and returns *there is no Strike* is a helper that has handed its caller the harness's
     * own problem.
     */
    /**
     * **A Strike the hero is holding, fetched if the deal did not deal one.**
     * **[BUILT 2026-12-01]**
     *
     * Four places asked this question separately -- `stageStrike` and three probes -- and all four
     * asked it as `hand.cards.find(...)`, which is a **coin toss**: a hand is dealt with
     * `moveRandom`, and *drawing n random cards without replacement is distributionally identical
     * to drawing from a shuffled deck*, so whether a Strike is among five of sixteen is luck. Each
     * of the four then reported the miss in its own vocabulary -- *a Strike is staged: false*, a
     * range chip with no reach, a stack box that was never drawn -- and none of them said *the deal
     * went the other way*.
     *
     * So the deck is asked when the hand comes up short. The hand is one card over size until the
     * next `settle`, which is the same licence every probe here takes when it plants a card, and
     * cheaper than the alternative: three probes' preconditions, each written out again.
     *
     * `skip` is for the one caller that must not stage a card it created itself.
     */
    globalThis.LIVE.strikeInHand = async (half = "primary", skip = () => false) => {
      const L = globalThis.LIVE;
      const hero = L.hero;
      const hand = L.deckOf(hero, "actionHand");
      const strikes = c => !skip(c) && (c.system[half] ?? []).some(st => st.verb === "strike");
      let card = hand?.cards?.contents?.find(strikes);
      if (!card && hand) {
        const deck = L.deckOf(hero, "action");
        const want = L.available(deck).find(strikes);
        if (want) [card] = await L.move(deck, hand, [want.id]);
      }
      return card ?? null;
    };

    globalThis.LIVE.stageStrike = async (half = "primary") => {
      const hero = globalThis.LIVE.hero;
      const card = await globalThis.LIVE.strikeInHand(half);
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.staged = card ? [{ cardId: card.id, half }] : [];
      await tray.render();
      return card?.name ?? null;
    };

    /*
     * **And the companion, because staging leaks.**  [2026-11-22]
     *
     * A staged half changes what the tray shows beyond its own stack: `#conditionsFor` filters the
     * conditions to the ones bearing on the staged verbs, so a Strike left staged by one probe put
     * Graven at the front of the condition cards and the probe three further down -- which asserts
     * the FIRST condition card is the Dazed it just applied -- failed on a picture it was right
     * about. A probe that leaves a stack standing is a probe that edits its neighbours.
     */
    /*
     * **Wait until something is on the screen.**  [BUILT 2026-11-23]
     *
     * The companion to `await tray.render()`, which resolves when the application has handed its
     * element over rather than when the browser has drawn it. Probes that render and then read
     * the DOM in the same breath are asking a question of a screen that may not exist yet, and
     * two of them had been failing on alternate runs for a week because of it.
     *
     * It polls a condition rather than counting frames, because a count is only ever right until
     * the machine is busier: two frames was enough until it was not. Returns whether it ever came
     * true, so a caller can tell *not drawn* from *drawn and wrong* -- and the condition must be
     * about the panel EXISTING, never about the answer being the expected one, or the probe waits
     * for the result it wants.
     */
    /*
     * **And a selector, because that is what twenty-four callers wanted to say.**
     * **[WIDENED 2026-12-06]**
     *
     * This helper had three callers and the argument for it had twenty-seven: every other probe
     * that rendered something and then read the DOM was still **sleeping** -- `sheet.render()`
     * then 600ms, `tray.render()` then 300 -- which is the practice this was built to replace. A
     * second helper would have been the wrong answer to that; the gap was never the mechanism, it
     * was that a predicate is four lines of ceremony to ask *is this on the screen yet*, and a
     * sleep is one.
     *
     * So the common case gets a short way of saying itself. `drawn(".cr-lends", sheet)` is
     * `drawn(() => !!sheet.element?.querySelector(".cr-lends"))`, and **the selector in the call is
     * the selector in the next line** -- which is the discipline the doc above asks for, enforced
     * by how little room there is to write anything else.
     *
     * `app` is re-read on every attempt rather than captured, because an application's element is
     * **replaced** by a render: a version that took the element itself would poll a detached node
     * until it gave up. That is the same fault `clickSlate` records from the other side -- *found,
     * attached when found, gone when used*.
     *
     * `tries` keeps its place as the third argument. No caller passed a second one, so widening
     * cost nothing, and a helper with one name is one thing to learn.
     */
    globalThis.LIVE.drawn = async (ready, app = null, tries = 60) => {
      const test = typeof ready === "string"
        ? () => !!(app ? app.element : document)?.querySelector(ready)
        : ready;
      for (let i = 0; i < tries; i++) {
        /* A node that is not drawn yet can make a selector throw nothing, but a predicate reaching
         * through a half-built application can throw plenty -- `until` has caught for that since
         * it was written and this did not. */
        try { if (test()) return true; } catch { /* not built yet */ }
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      return false;
    };

    /*
     * **An open dialog makes the rest of the document inert.**  **[HOISTED 2026-12-06]**
     *
     * A modal `<dialog>` takes the rest of the page out of the hit-testing tree, so a click lands
     * on an element that is **found, attached and visible** and dispatches nothing at all. From
     * inside a probe that is indistinguishable from *the engine declined*, which is the one
     * failure mode this suite cannot report on -- and it cost three full-suite runs the first time
     * it happened, to a probe that passed alone every single time.
     *
     * It was written inside the one probe that had been bitten. That is the wrong home for it:
     * what leaves a dialog open is some OTHER probe, so every probe that drives the screen is
     * downstream of the fault and only one of them could see it. Hoisted so a probe can sweep
     * before it clicks, and **it returns how many it closed** -- a number a probe can report, so a
     * failure says *a dialog was over the sheet* instead of *the sheet never opened*.
     */
    globalThis.LIVE.closeDialogs = () => {
      const open = [...document.querySelectorAll("dialog[open]")];
      for (const d of open) {
        try { d.close(); } catch { d.remove(); }
      }
      return open.length;
    };

    globalThis.LIVE.unstage = async () => {
      const tray = game.cardrpg.openTray(globalThis.LIVE.hero);
      tray.staged = [];
      tray.waved.clear();
      await tray.render();
    };
  });
}

/* -------------------------------------------- */
/*  The probes                                  */
/* -------------------------------------------- */

const results = [];
const check = (name, got, want) => results.push({ name, got, want });

/*
 * **Everything the page asked the server for and did not get.**
 *
 * A 404 is the one kind of fault a browser reports and then carries on from, which makes it the
 * exact shape of defect a human misses: the deck backs 404'd on every render for months and the
 * piles simply fell back to their hatch, so the game looked drawn rather than broken.
 */
const missing = new Set();

/*
 * **What the browser complained about, so a failing row can say what went wrong.**
 * **[ADDED 2026-12-12]**
 *
 * A flake that only shows up in a full run leaves nothing behind but its row: the six intermittent
 * probes of 2026-12 were each diagnosed by rerunning them and guessing. The page's console errors and
 * uncaught exceptions are collected here; `probe` notes where its own stretch begins, and the report
 * prints that stretch under any of its rows that failed.
 */
const pageErrors = [];
/* And what Foundry says it will stop supporting, which it logs once per call site as a warning. */
const deprecations = new Set();

/** Run one probe in its own try, so a broken probe is one failed row and not a dead run. */
/* See the usage note at the top: this is for writing a probe, never for trusting a run. */
const ONLY = (arg("only", null) ?? "").split(",").filter(Boolean);
/**
 * **The page, held for the gate.** `probe` settles before it runs, and settling drives the browser,
 * so the one thing it needs that it was never given is the page. Set once per run.
 */
let PAGE = null;

/**
 * **Every probe starts from the known state, because the gate does it.**  **[FIXED 2026-12-01]**
 *
 * `settle` existed and 84 of the 103 probes called it. The other 19 inherited whatever the probe
 * before them left -- and the comment inside `settle` already said why that cannot work: *it is
 * cleared here rather than in each probe's teardown because a probe that forgets is
 * indistinguishable from one that does not, four hundred lines downstream.* The same argument
 * applies to the SETUP, and it had not been made there.
 *
 * What it cost was three days of flakes that passed in isolation and failed in a full run -- *the
 * pictures reach the eye* finding no Strike in hand, *a Cast half* refused for stamina it had not
 * spent, *a monster attacks from its HUD* resolving nothing. Three different rows in four runs,
 * each one a true statement about a world the probe before it had left behind, and each one
 * sending a reader to the wrong file.
 *
 * `{ settle: false }` is the way out for a probe that is ABOUT the state it inherits. Nothing uses
 * it yet, and a probe that wants it has to say so, which is the whole point.
 */
async function probe(name, fn, { settle: wanted = true } = {}) {
  if (ONLY.length && !ONLY.some(part => name.includes(part))) return;
  const from = pageErrors.length;
  const first = results.length;
  try {
    if (wanted && PAGE) await settle(PAGE);
    const rows = await fn();
    for (const [label, got, want] of rows) check(label, got, want);
  } catch (err) {
    /*
     * **And what it was waiting for, and what was open.**  **[ADDED 2026-12-10]** A
     * Playwright timeout's first line names the method and not the locator, which is in the
     * call log (with terminal colours). A dialog still open from an earlier probe is the other
     * usual suspect for a click that never lands.
     */
    const lines = String(err.message ?? err).replace(/\u001b\[[0-9;]*m/g, "").split("\n");
    const waited = lines.find(line => /^\s*- waiting for /.test(line))?.trim().slice(2) ?? "";
    const open = PAGE ? await PAGE.evaluate(() => [...new Set(document.querySelectorAll(
      "dialog[open], .application.dialog"))].map(d =>
      d.querySelector(".window-title")?.textContent?.trim() || d.id || d.tagName))
      .catch(() => []) : [];
    const on = waited ? ` (${waited})` : "";
    /* And where in the engine a page error came from, when it did. */
    const frame = lines.find(line => /systems\/cardrpg\/module\//.test(line))?.trim()
      .replace(/https?:\/\/[^/]+\/systems\/cardrpg\//, "") ?? "";
    const where = frame ? ` <${frame}>` : "";
    const seen = open.length ? ` [open: ${open.join(" | ")}]` : "";
    check(name, `threw: ${lines[0]}${where}${on}${seen}`, "no throw");
  } finally {
    const errors = [...new Set(pageErrors.slice(from))].slice(0, 6);
    if (errors.length) {
      for (const row of results.slice(first)) {
        if (String(row.got) !== String(row.want)) row.errors = errors;
      }
    }
  }
}

/** Everything back to a known state, so probes do not inherit each other's leavings. */
async function settle(page) {
  await page.evaluate(async () => {
    const { hero } = LIVE;
    /*
     * **Let go of every target first, and this is the fix for the throw that has been open since
     * 2026-11-26.**  **[FIXED 2026-11-27]**
     *
     * `game.user.targets` is **not** cleared by `releaseAll`, which lets go of control, and it is
     * not cleared by deleting the token either: the target survives its token. Every probe that
     * needs a fight places a token, targets it and deletes it afterwards, so the suite carried a
     * target pointing at a token that no longer exists -- from whichever probe did it last, for
     * the rest of the run.
     *
     * What that costs is a **synthetic actor**. An unlinked token's actor is addressed through
     * the scene, so an update to one is an operation with a `parentUuid` of
     * `Scene.x.Token.y.Actor.z`, and Foundry resolves that before it writes:
     *
     *     Error: undefined id [...] does not exist in the EmbeddedCollection collection
     *         at EmbeddedCollection.get ... at Scene.getEmbeddedDocument ... at fromUuid
     *         at async #configureOperation ... at async #configureUpdate
     *
     * So the next probe to cast at `game.user.targets` hands the resolver a dead actor, the write
     * throws, and the throw lands inside whatever was in flight -- a cast paying its price -- and
     * takes that handler with it. From outside it is indistinguishable from an engine that
     * declined: no cast, no card retired, no half booked, nothing said. That is precisely the
     * failure recorded as `[OPEN]` on the Cast-half probe, and the id differed every run because
     * it is the id of whichever token the previous probe had deleted.
     *
     * It is cleared here rather than in each probe's teardown because a probe that forgets is
     * indistinguishable from one that does not, four hundred lines downstream.
     */
    for (const token of [...(game.user.targets ?? [])]) {
      token.setTarget(false, { user: game.user, releaseOthers: false, groupSelection: true });
    }
    game.user.targets?.clear?.();
    /*
     * **And the hero's own numbers, which is where three flakes actually lived.**
     * **[FIXED 2026-12-01]**
     *
     * Everything above this is about CARDS -- the hand, the piles, the window, the markers. None of
     * it touched the four numbers on the sheet, so a probe that spent a fight's worth of stamina,
     * took a blow or caught a condition handed all of that to every probe after it:
     *
     *  - **stamina**, because a reaction costs one and refuses at nought: *6 card(s) turned
     *    sideways: a reaction costs 1 stamina* is a Cast half being refused for a fight that
     *    happened four hundred lines earlier. core-rules 8 is explicit that stamina measures **one
     *    fight** and is inert outside one, so restoring it between probes is the rule rather than a
     *    convenience.
     *  - **conditions**, because several of them stop an action outright. An **Invisible** hero
     *    cannot be targeted at all (conditions.md, and the engine refuses it), so one left behind
     *    makes the next probe's attack resolve nothing and say nothing -- which is exactly what *a
     *    monster attacks from its HUD* reported.
     *  - **health and block**, because half a dozen probes open with *the hero started at full
     *    health* and were relying on nothing having hurt them yet rather than on anything putting
     *    it right.
     *
     * A condition a probe WANTS is a condition that probe sets, which is how the two of them that
     * do it are already written.
     */
    /*
     * **And what they are holding**, which is `LIVE.loadout` -- the loadout the world arrived in.
     * Only the items that have moved are written, so the common case costs one comparison and no
     * update at all; and it is up here with the numbers for the same reason they are, because an
     * item update re-renders the tray too.
     */
    const moved = (LIVE.loadout ?? []).filter(was => {
      const item = hero.items.get(was.id);
      return item && (!!item.system.equipped !== was.equipped
        || (item.system.equippedSlot ?? "") !== was.slot);
    });
    if (moved.length) {
      await hero.updateEmbeddedDocuments("Item", moved.map(was => ({
        _id: was.id, "system.equipped": was.equipped, "system.equippedSlot": was.slot
      })));
    }

    const max = hero.system.health?.max ?? hero.system.health?.base ?? 12;
    await hero.update({
      "system.health.value": max,
      "system.stamina.value": hero.system.stamina?.max ?? 14,
      "system.block": 0,
      "system.conditions": []
    });

    /*
     * **First, and that is not a stylistic choice.**  **[FIXED 2026-12-01]**
     *
     * This block sat at the END of `settle` and broke *a turned card is its own switch* reliably:
     * an actor update re-renders the tray, and the render was still in flight when the probe
     * clicked a card -- so the click landed on an element the renderer was replacing and the card
     * did not stand up. Measured by bisection, and it was the update rather than any field in it:
     * writing Health alone did it too.
     *
     * At the head of the function the render is absorbed by what already follows it -- the
     * quiet-wait for cards to stop moving, the refill, and the tray fix-ups -- all of which this
     * function does precisely because *a known state has to be checked rather than arranged*.
     */

    /*
     * **Wait for whatever is still moving cards to stop.**  [2026-11-22]
     *
     * `deleteCombat` runs `afterCombat`, which walks every pile putting the hand back, and
     * nothing awaits it -- so a probe that ends a fight hands the next one a deck that is still
     * being shuffled. Settling on top of that emptied the hand, and a probe three further down
     * reported *no Strike in hand*: a true statement about a hand that was mid-move.
     *
     * It has always been possible and it started happening when a fight began dealing a hand,
     * which is twice the card movement in the same unawaited window. A known state has to begin
     * by waiting for the last one to finish.
     */
    const waiting = LIVE.deckOf(hero, "actionHand");
    let last = -1;
    let same = 0;
    for (let i = 0; i < 40 && same < 3; i++) {
      await new Promise(r => setTimeout(r, 50));
      const n = waiting?.cards.size ?? 0;
      same = n === last ? same + 1 : 0;
      last = n;
    }
    await LIVE.afterCombat(hero);
    await LIVE.refill(hero);
    await LIVE.reserveHand(hero, false);
    /*
     * **And then check the hand really is at size.**  [BUILT 2026-11-23]
     *
     * The refill above is awaited, so after it the hand IS full -- unless something still in
     * flight lands afterwards and empties it again, which is exactly what `afterCombat` does when
     * a fight has just ended: `deleteCombat` calls it without awaiting, and the quiet-wait at the
     * head of this function is a guess at how long that takes rather than a fact about it.
     *
     * The symptom is always the same and never says what it is: a probe three hundred lines later
     * reports *nothing in hand*, or times out waiting for a stack panel that has nothing to draw,
     * and takes six checks down with it. A known state has to be checked rather than arranged, so
     * this refills again if the hand has gone and gives up quietly rather than hanging.
     */
    const want = hero.system.handSize?.max ?? 5;
    for (let i = 0; i < 20 && (LIVE.deckOf(hero, "actionHand")?.cards.size ?? 0) < want; i++) {
      await new Promise(r => setTimeout(r, 100));
      await LIVE.refill(hero);
    }
    /*
     * **And the window on the action side.**  [2026-11-14] The mode picks the side now -- a fight
     * is the action deck, a scene is the skill deck -- and these probes run out of combat, so
     * without this the hand they are all about is not on the screen. Pinned here rather than
     * started per probe because it is part of *a known state*, which is what this function is.
     */
    const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
    /*
     * **And close any tray left holding a token that has been deleted.**
     * **[FIXED 2026-11-27]**
     *
     * A fight opens a tray per combatant, and a combatant on an **unlinked** token is a
     * *synthetic* actor -- one addressed through the scene, so every write to it is an operation
     * with a `parentUuid` of `Scene.x.Token.y.Actor.z`. Delete the token and the tray stays in
     * `openTrays` holding that actor, which nothing can resolve any more:
     *
     *     Error: undefined id [...] does not exist in the EmbeddedCollection collection
     *         at EmbeddedCollection.get ... at Scene.getEmbeddedDocument ... at fromUuid
     *         at async #configureOperation ... at async #configureUpdate
     *
     * The throw then lands in whatever is in flight when that tray next renders or writes, which
     * from outside looks exactly like an engine that declined. The id differs every run because
     * it is whichever token a previous probe deleted.
     */
    for (const tray of [...CardRPGTray.openTrays]) {
      const actor = tray.actor;
      const gone = actor?.isToken
        && !(actor.token?.parent?.tokens?.get(actor.token.id));
      if (gone || !actor) await tray.close();
    }
    for (const tray of CardRPGTray.openTrays) {
      if (tray.actor?.type === "npc") continue;
      tray.side = "action";
      /*
       * **And the turn's budget.**  [2026-11-22] A spent turn greys out every half in the hand,
       * so a probe that plays one and walks away hands the next probe a hand it cannot stage
       * from -- which reads exactly like the renderer being broken. Out of combat every turn is
       * the same turn, so nothing else would ever clear it.
       */
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      /*
       * **And the staged stack, which is the fourth thing probes leak.**  **[FIXED 2026-12-01]**
       *
       * A staged half is an action waiting to be played, so a probe that leaves one standing hands
       * the next probe's Play button **somebody else's turn**. This harness already knew it:
       * `unstage` exists, with a note saying *a probe that leaves a stack standing is a probe that
       * edits its neighbours* -- and the remedy was for each probe to remember, which is the
       * arrangement every other line in this function exists to replace.
       *
       * It cost the Cast-half probe about one run in three. That probe empties both hands on
       * purpose, so a Strike left staged by a neighbour resolved down the item path and warned
       * *Nothing equipped can cast* -- a true refusal, of an action this probe never asked for,
       * four hundred lines from the probe that asked for it.
       */
      tray.staged = [];
      /*
       * **And every deck shut.**  [2026-11-23] More than one can be open now, and an open deck
       * puts a row of cards across the middle of the screen -- over whatever the next probe is
       * about to click on. One at a time used to make this self-limiting; a set does not.
       */
      tray.openPiles.clear();
    }
    /*
     * **And the deal marker, which is on the ACTOR now.**  [2026-11-22] It was a field on the
     * tray and went with the two above; it is a flag, so it survives the window being closed and
     * a probe that starts a fight leaves it behind for every probe after. A known state is a
     * state with no memory of a turn in it.
     */
    await hero.unsetFlag("cardrpg", "dealtAt");

  });
}

async function raceOriginClaims(page, otherPage, actorId, clients) {
  // Both clients start on the same actor version. Either origin can win the race.
  const takeOrigin = async ({ actorId, id, start }) => {
    const { takeNode } = await import("/systems/cardrpg/module/graph.mjs");
    const actor = game.actors.get(actorId);
    await new Promise(resolve => setTimeout(resolve, Math.max(0, start - Date.now())));
    return takeNode(actor, id);
  };
  const start = Date.now() + 200;
  const [core, fiord] = await Promise.all([
    page.evaluate(takeOrigin, { actorId, id: "origin.core", start }),
    otherPage.evaluate(takeOrigin, { actorId, id: "origin.fiord", start })
  ]);
  const state = await page.evaluate(id => {
    const actor = game.actors.get(id);
    const copies = name => actor.items.filter(item => item.name === name).length;
    return {
      core: actor.system.nodes.includes("origin.core"), fiord: actor.system.nodes.includes("origin.fiord"),
      clothes: copies("Fine Clothes"), lantern: copies("Lantern")
    };
  }, actorId);
  return [
    [`${clients} accept exactly one competing origin claim`, Number(core === true) + Number(fiord === true), 1],
    [`the stored origins agree with the results from ${clients}`, state.core === core && state.fiord === fiord, true],
    [`${clients} grant only the winning origin's item`, state.clothes + state.lantern === 1
      && state.clothes === Number(core) && state.lantern === Number(fiord), true]
  ];
}

async function advancementAcrossClients(page, { sameGM = false } = {}) {
  const context = await page.context().browser().newContext({ viewport: page.viewportSize() });
  let secondGMContext;
  let fixture;
  try {
    fixture = await page.evaluate(async () => {
      const player = await User.create({ name: "Advancement Probe Player", role: CONST.USER_ROLES.PLAYER });
      const actor = await Actor.create({
        name: "Probe Shared Advancement",
        type: "character",
        system: { nodes: ["root", "shade"] },
        ownership: { [player.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER }
      });
      await player.update({ character: actor.id });
      return { userId: player.id, actorId: actor.id, gmId: game.user.id };
    });
    const { userId, actorId, gmId } = fixture;
    const playerPage = await context.newPage();
    await join(playerPage, userId);
    await page.waitForFunction(id => game.users.get(id)?.active, userId);
    await playerPage.waitForFunction(({ actorId, userId, gmId }) => {
      const actor = game.actors.get(actorId);
      return game.user.id === userId && !game.user.isGM && game.users.activeGM?.id === gmId
        && actor?.isOwner && game.cards.get(actor.system.decks.action)?.isOwner;
    }, fixture);

    let challenger = playerPage;
    let clients = "the GM and player clients";
    if (sameGM) {
      // Foundry disables an already-connected user on /join. A second tab shares the login cookie.
      secondGMContext = await page.context().browser().newContext({
        viewport: page.viewportSize(), storageState: await page.context().storageState()
      });
      challenger = await secondGMContext.newPage();
      await challenger.goto(`http://localhost:${PORT}/game`, { waitUntil: "domcontentloaded" });
      await waitForGame(challenger);
      await challenger.waitForFunction(({ gmId, actorId }) => game.user.id === gmId
        && game.user.isGM && game.users.activeGM?.id === gmId && game.actors.has(actorId), fixture);
      clients = "two sessions of the same GM";
    }
    const originChecks = await raceOriginClaims(page, challenger, actorId, clients);

    const watchGMPrompts = () => {
      const { DialogV2 } = foundry.applications.api;
      const prompt = DialogV2.prompt;
      const observed = { count: 0, restore: () => { DialogV2.prompt = prompt; } };
      globalThis.LIVE_ADVANCEMENT_PROMPTS = observed;
      DialogV2.prompt = async () => {
        observed.count++;
        return null;
      };
    };
    await page.evaluate(watchGMPrompts);
    if (sameGM) await challenger.evaluate(watchGMPrompts);
    const choice = await playerPage.evaluate(async id => {
      const { takeNode } = await import("/systems/cardrpg/module/graph.mjs");
      const { DialogV2 } = foundry.applications.api;
      const prompt = DialogV2.prompt;
      const offered = [];
      DialogV2.prompt = async ({ content }) => {
        const second = offered.length > 0;
        const menu = String(content);
        offered.push(second ? menu.includes("Take the Shot") && !menu.includes("Pin the Shadow")
          : menu.includes("Pin the Shadow") && menu.includes("Take the Shot"));
        return second ? "Take the Shot" : "Pin the Shadow";
      };
      try {
        const actor = game.actors.get(id);
        const first = await takeNode(actor, "shade.repertoire");
        const second = await takeNode(actor, "shade.practice");
        return { taken: first && second, offered };
      } finally {
        DialogV2.prompt = prompt;
      }
    }, actorId);

    const state = await page.evaluate(id => {
      const actor = game.actors.get(id);
      const deck = LIVE.deckOf(actor, "action");
      return {
        repertoire: ["shade.repertoire", "shade.practice"].every(node => actor.system.nodes.includes(node)),
        cards: ["Pin the Shadow", "Take the Shot"].map(name => deck.cards.filter(card => card.name === name).length),
        prompts: globalThis.LIVE_ADVANCEMENT_PROMPTS.count
      };
    }, actorId);
    const secondGMPrompts = sameGM
      ? await challenger.evaluate(() => globalThis.LIVE_ADVANCEMENT_PROMPTS.count) : 0;
    const suffix = sameGM ? " with both GM sessions open" : "";
    return [
      ...originChecks,
      [`the owner takes both choice nodes from the player client${suffix}`, choice.taken && state.repertoire, true],
      [`each choice is offered once on the player's client${suffix}`, choice.offered.length, 2],
      [`the second menu offers Take the Shot and omits the learned card${suffix}`, choice.offered.every(Boolean), true],
      [`the GM is never asked to pick the player's card${suffix}`, state.prompts + secondGMPrompts, 0],
      [`each chosen card is granted once${suffix}`, state.cards.join(","), "1,1"]
    ];
  } finally {
    await secondGMContext?.close();
    await context.close();
    if (fixture) await page.evaluate(async ({ actorId, userId }) => {
      globalThis.LIVE_ADVANCEMENT_PROMPTS?.restore();
      delete globalThis.LIVE_ADVANCEMENT_PROMPTS;
      const actor = game.actors.get(actorId);
      for (const stack of LIVE.allStacks(actor)) await stack.delete();
      await actor.delete();
      await game.users.get(userId).delete();
    }, fixture);
  }
}

async function probes(page) {
  /* The gate settles before every probe, and this is where it is handed the browser to do it. */
  PAGE = page;
  /*
   * **The whole hand turns through one gate, and it sets rather than toggles.**
   *
   * This is the shape the shipped bug could not have survived: ask for `true` twice and the second
   * call must move nothing. A toggle answers `n` both times.
   */
  await probe("the hand gate", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      const size = hand.cards.size;
      const first = await LIVE.reserveHand(hero, true);
      const allHeld = hand.cards.contents.every(c => LIVE.isReserved(c));
      const again = await LIVE.reserveHand(hero, true);
      const back = await LIVE.reserveHand(hero, false);
      const allUp = hand.cards.contents.every(c => !LIVE.isReserved(c));
      return [
        ["a dealt hand has cards in it", size > 0, true],
        ["holding a hand turns every card", first === size && allHeld, true],
        ["and asking twice moves nothing the second time", again, 0],
        ["bringing it back upright turns them all back", back === size && allUp, true]
      ];
    });
  });

  /*
   * **And the button the player actually presses.**
   *
   * The gate above is new code and was correct the day it was written. What shipped broken was the
   * handler, and nothing short of clicking it can tell the two apart -- so this clicks it.
   */
  await probe("the Hold all button", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector("[data-action=reserveAll]", { timeout: 20000 });

    const upright = () => page.evaluate(() => LIVE.uprightCards(LIVE.hero).length);
    const before = await upright();
    await page.click("[data-action=reserveAll]");
    await page.waitForFunction(() => LIVE.uprightCards(LIVE.hero).length === 0, null,
      { timeout: 10000 }).catch(() => {});
    const held = await upright();
    await page.click("[data-action=reserveAll]");
    await page.waitForFunction(n => LIVE.uprightCards(LIVE.hero).length === n, before,
      { timeout: 10000 }).catch(() => {});
    const again = await upright();
    return [
      ["pressing Hold all holds the whole hand", held, 0],
      ["and pressing it again brings the whole hand back", again, before]
    ];
  });

  /*
   * **A turn that is over leaves a hand that will not react.**
   *
   * A breath is a turn, and it is the one that is easy to forget: a hero who breathes has just
   * bought stamina back and would otherwise hand it straight to the next four hits.
   */
  await probe("a breath disarms the hand", async () => {
    await page.evaluate(async () => {
      const { hero } = LIVE;
      await hero.update({ "system.stamina.value": Math.max(1, hero.system.stamina.max - 4) });
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector("[data-action=breathe]", { timeout: 20000 });
    const before = await page.evaluate(() => LIVE.hero.system.stamina.value);
    await page.click("[data-action=breathe]");
    /*
     * Wait on the **last** thing the handler does, not the first. `catchBreath` writes the stamina
     * and `#disarmHand` then turns the hand card by card, so a wait on the number came back with
     * three of five still upright -- a race in the probe that reads exactly like a broken rule.
     */
    await page.waitForFunction(() => LIVE.uprightCards(LIVE.hero).length === 0, null,
      { timeout: 15000 }).catch(() => {});
    return page.evaluate(got => {
      const { hero } = LIVE;
      return [
        ["a breath buys two stamina back", hero.system.stamina.value - got, 2],
        ["and what is left in hand goes sideways", LIVE.uprightCards(hero).length, 0]
      ];
    }, before);
  });

  /*
   * **And the next round stands it back up.**
   *
   * The bug this probe exists for was found by a person looking at their hand, which is the part
   * worth recording. `move` clears the flag on every card it moves and a check pinned that, so
   * *everything you draw arrives upright* was true of the arrivals and false of the survivors: a
   * turn ends by turning the whole hand sideways, and the leftovers came back down a round later
   * under a row of upright new ones. Every check about the flag had asked about a card that moved.
   *
   * So this holds a hand the player cannot have refilled past -- a FULL one, where the refill
   * deals nothing at all -- because a probe that drew five new cards would pass on the arrivals
   * and never ask about the three that stayed.
   */
  await probe("a round stands the hand back up", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      const size = hand.cards.size;
      const held = await LIVE.reserveHand(hero, true);
      const downBefore = hand.cards.contents.filter(c => LIVE.isReserved(c)).length;
      const { drawn, roused } = await LIVE.refill(hero);
      const downAfter = hand.cards.contents.filter(c => LIVE.isReserved(c)).length;
      return [
        ["a full hand was turned down", held === size && downBefore === size, true],
        ["the refill deals nothing into a full hand", drawn, 0],
        ["and it stands every one of them up anyway", downAfter, 0],
        ["counting what it stood up", roused, size],
        ["so the whole hand can react again", LIVE.uprightCards(hero).length, size]
      ];
    });
  });

  /*
   * **A card already down is a click target all over, and the row says which way it is.**
   *
   * Turning one back took hitting the reaction row, which on a rotated card is a sliver of
   * vertical text -- and on an intruder, which has no row, there was nothing to hit at all. The
   * card body is clicked here rather than the button, because the button was never the problem.
   */
  await probe("a turned card is its own switch", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector(".cr-card .cr-half--reaction", { timeout: 20000 });

    const reserveTargets = () => page.locator("[data-action=reserve]").count();
    const upWhenUp = await reserveTargets();
    const armed = await page.locator(".cr-card .cr-half--reaction").first().innerText();

    await page.click("[data-action=reserveAll]");
    await page.waitForSelector(".cr-card--reserved", { timeout: 10000 });
    const downTargets = await reserveTargets();
    const heldText = await page.locator(".cr-card--reserved .cr-half--reaction").first().innerText();

    /*
     * **Wait for the whole hand to be down, not for the first card that is.**  [2026-11-23]
     *
     * `reserveAll` turns every card in the hand, and every card it writes can bring a render of
     * its own, so the selector above is satisfied by a hand that is **still being turned** -- and
     * the click below then lands in the middle of the next render, on a card the renderer is
     * about to replace. It stood up and was drawn again down, and the probe read 0.
     *
     * This was a rare flake for a week and became a reliable one the day `_onRender` grew a
     * fourth measurement, which is the honest version of what happened: the race was always here
     * and the window it needed got wider. The claim being tested is about a hand that is down, so
     * waiting for one is not a workaround -- it is the precondition, written down.
     */
    await page.waitForFunction(() => {
      const held = LIVE.deckOf(LIVE.hero, "actionHand").cards.contents
        .filter(c => LIVE.isReserved(c)).length;
      return held > 0 && document.querySelectorAll(".cr-card--reserved").length === held;
    }, null, { timeout: 10000 }).catch(() => {});

    /*
     * The NAME, not the reaction button: the whole card is the claim being tested.
     *
     * **And the wait watches the card that was clicked**, by the id its own element carries.
     * **[FIXED 2026-12-03]** It waited for the hand's upright *count* to reach one more than
     * before, which is a claim about the whole hand: anything else that moved a card in the same
     * moment made the condition unreachable, the ten-second wait expired into a swallowed
     * `.catch`, and the row reported `0` with nothing to say about why. One card, asked by name,
     * cannot be confused by a second -- and the wait now answers rather than being discarded, so
     * a failure says *the click never took* in its own row.
     */
    /*
     * **And the card is chosen rather than taken first**, which is the other half of the fault.
     * **[FIXED 2026-12-03]**
     *
     * `uprightCards` counts the hand's cards that are neither reserved **nor dead** -- a Wound or
     * a Taint in your hand is not a card you can stand up and play. The selector took whichever
     * reserved card the tray drew first, and once the poison and taint probes upstream started
     * leaving dead cards in hands, that was sometimes a Taint: the click worked, the card came
     * upright, and the count could not see it either way. The delta read 0 and the row blamed the
     * feature.
     *
     * So the probe asks the page for a reserved card the count **can** see, and clicks that one.
     */
    /*
     * **Which cards came upright, not how many are.**  **[FIXED 2026-12-12]** A count of the hand
     * nets out: a late write from `reserveAll` turning another card down at the same moment read
     * as `0` while the row above it said the clicked card had stood. The claim is *the click
     * stood up this card and no other*, so it is measured by id.
     */
    const uprightIds = () => page.evaluate(() => LIVE.uprightCards(LIVE.hero).map(c => c.id));
    const before = new Set(await uprightIds());
    const cardId = await page.evaluate(() => {
      const hand = LIVE.deckOf(LIVE.hero, "actionHand");
      const held = (hand?.cards?.contents ?? [])
        .find(c => LIVE.isReserved(c) && !LIVE.isDeadCard(c));
      return held?.id ?? null;
    });
    if (!cardId) return [["a reserved card the count can see", "none", "one"]];
    const card = page.locator(`.cr-card[data-card-id="${cardId}"]`).first();
    await card.locator(".cr-card__name").click();
    const stood = await page.waitForFunction(id => {
      const held = LIVE.deckOf(LIVE.hero, "actionHand")?.cards?.get(id);
      return !!held && !LIVE.isReserved(held);
    }, cardId, { timeout: 10000 }).then(() => true, () => false);
    const risen = (await uprightIds()).filter(id => !before.has(id));

    await settle(page);
    return [
      ["an upright row says it is armed", /armed/i.test(armed), true],
      ["and a turned one says it is held", /held/i.test(heldText), true],
      ["a turned hand offers more to click than an upright one", downTargets > upWhenUp, true],
      ["the card that was clicked came upright", stood, true],
      ["and clicking the card body alone stands it up", risen.join(",") === cardId, true]
    ];
  });

  /*
   * **A turn is a primary and a secondary, and the tray has to count.**
   *
   * core-rules has said it since the rules were written, and the only thing enforcing it was the
   * staging list holding at most one of each -- which playing then emptied. A five-card hand was
   * five actions. Two halves of this: that playing books what it played, and that a booked half
   * is dead on the face as well as in the handler.
   */
  await probe("a spent turn leaves only the reaction", async () => {
    /*
     * **In a fight, because outside one there is no turn to spend.**  [FIXED 2026-11-23]
     *
     * This probe used to book a spent turn out of combat and assert the hand went dead, and the
     * convenience was written down as one: *these probes run out of combat, where the turn key is
     * the constant the tray compares against*. That constant is exactly what made a card played
     * outside a fight spend its half for ever, which is now ruled against -- so the shortcut was
     * testing the fault rather than the rule.
     *
     * The budget is a turn's and a turn is a thing a fight has, so the fight is set up here and
     * taken down at the end.
     */
    await page.evaluate(async () => {
      const { hero } = LIVE;
      const token = (await hero.getTokenDocument({ x: 1500, y: 1500, actorLink: true }))
        .toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      globalThis.LIVE.spentToken = placed.id;
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();
      await new Promise(r => setTimeout(r, 1200));
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      await tray.render();
    });
    await page.waitForSelector(".cr-card .cr-half--reaction", { timeout: 20000 });

    const playable = () => page.locator(".cr-hud__hand [data-action=stage]").count();
    const switches = () => page.locator(".cr-hud__hand .cr-card--toggles").count();
    const openHalves = await playable();
    const openSwitches = await switches();

    /* Booked directly rather than by playing a turn: what is under test here is what a booked
     * turn DOES, and the booking itself is pinned on the order of two lines offline. The key comes
     * from `turnKey` rather than being spelled here, which is the whole reason that function was
     * exported -- two files cannot disagree about what a turn is called. */
    await page.evaluate(async () => {
      const { turnKey } = await import("/systems/cardrpg/module/combat.mjs");
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.playedAt = turnKey(game.combat.round, game.combat.turn);
      tray.spentHalves = { primary: true, secondary: true };
      await tray.render();
    });
    await page.waitForFunction(
      () => document.querySelectorAll(".cr-hud__hand [data-action=stage]").length === 0,
      null, { timeout: 10000 }).catch(() => {});
    const spentHalves = await playable();
    const spentSwitches = await switches();
    const tips = await page.evaluate(() =>
      [...document.querySelectorAll(".cr-hud__hand .cr-half--blocked [data-tooltip]")]
        .map(el => el.getAttribute("data-tooltip") ?? ""));

    /* Clicking the body of one still toggles it, which is the only move it has left. */
    const upBefore = await page.evaluate(() => LIVE.uprightCards(LIVE.hero).length);
    await page.locator(".cr-hud__hand .cr-card--toggles .cr-card__name").first().click();
    await page.waitForFunction(n => LIVE.uprightCards(LIVE.hero).length === n - 1, upBefore,
      { timeout: 10000 }).catch(() => {});
    const upAfter = await page.evaluate(() => LIVE.uprightCards(LIVE.hero).length);

    /*
     * **And the fight comes down, with the hand put back by hand.**  [2026-11-23]
     *
     * `deleteCombat` runs `afterCombat`, which walks every pile putting the hand away, and nothing
     * awaits it -- so the probe after this one was handed a hand that was still being emptied and
     * reported *nothing in hand*, which is a true statement about a hand mid-move. `settle` has a
     * quiet-wait at its head for exactly this and it is not enough on its own here, because the
     * delete and the wait are in two different evaluates.
     *
     * Both halves awaited in the same breath as the delete, so there is nothing left in flight to
     * land afterwards: this is the same pair `settle` runs, run where the fight ends.
     */
    await page.evaluate(async () => {
      for (const c of [...(game.combats ?? [])]) await c.delete();
      await new Promise(r => setTimeout(r, 1200));
      await LIVE.afterCombat(LIVE.hero);
      await LIVE.refill(LIVE.hero);
      const token = canvas.scene.tokens.get(globalThis.LIVE.spentToken);
      if (token) await token.delete();
    });
    await settle(page);
    await page.evaluate(async () => {
      /* settle restores state; the screen still shows what the spent turn drew. */
      await game.cardrpg.openTray(LIVE.hero).render();
    });
    await page.waitForFunction(
      () => document.querySelectorAll(".cr-hud__hand [data-action=stage]").length > 0,
      null, { timeout: 10000 }).catch(() => {});
    const backAgain = await playable();
    return [
      ["a fresh turn has halves to play", openHalves > 0, true],
      ["and no card is a switch while they can be played", openSwitches, 0],
      ["a spent turn leaves not one half clickable", spentHalves, 0],
      ["and every one of those cards becomes a switch", spentSwitches > 0, true],
      ["the face says why it is dead",
        tips.some(t => /spent this turn|Exhausted/.test(t)) || tips.slice(0, 2).join(" ~ "), true],
      ["clicking one holds its reaction", upBefore - upAfter, 1],
      ["and the next turn gives the halves back", backAgain, openHalves]
    ];
  });

  /*
   * **Stamina is how many cards you may play, and running out is a wall made of the draw pile.**
   */
  await probe("stamina", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      /*
       * **Inside a fight, because stamina is a fight's measure.**  [2026-11-23]
       *
       * It used to be asked of a quiet world, which worked for as long as the stat could be spent
       * anywhere. It cannot: nothing charges stamina outside a fight now, because `afterCombat` is
       * the one routine that gives it back and a fight that never started never ends -- so every
       * point spent in a corridor was gone for the evening, and at zero the draw pile went with
       * it. That ruling made this probe a question about a state the rules forbid, and it threw on
       * the `null` the gate returns, which is the right way for it to have noticed.
       */
      for (const c of [...(game.combats ?? [])]) await c.delete();
      const token = (await hero.getTokenDocument({ x: 1400, y: 1400, actorLink: true }))
        .toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();
      /* The round deals every character their hand, and nothing awaits it: a deck read while that
       * is still moving cards is a deck mid-move. */
      const hand = LIVE.deckOf(hero, "actionHand");
      const want = hero.system.handSize?.max ?? 5;
      for (let i = 0; i < 30 && hand.cards.size < want; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      await new Promise(r => setTimeout(r, 400));
      const fighting = !!game.combat?.started;

      const max = hero.system.stamina.max;
      await hero.update({ "system.stamina.value": max });
      await LIVE.spendStamina(hero, 1);
      const afterOne = hero.system.stamina.value;

      await hero.update({ "system.stamina.value": 1 });
      const deck = LIVE.deckOf(hero, "action");
      /*
       * `available` and not `cards.size`: a deck keeps the cards that have been dealt out of it,
       * marked drawn, so the pile you can actually draw from is the smaller number. The first run
       * of this probe asked for 16 and got 11, which is five cards sitting in a hand.
       */
      const held = LIVE.available(deck).length;
      const out = await LIVE.spendStamina(hero, 1);
      const answer = [
        ["a fight is running, which is the only place stamina is spent", fighting, true],
        ["playing a card costs a point of stamina", max - afterOne, 1],
        ["the draw pile is full before the last point goes", held > 0, true],
        ["at zero the draw pile is discarded", LIVE.available(deck).length, 0],
        ["and it says how many cards that was", out.dumped, held],
        ["stamina never goes below zero", hero.system.stamina.value, 0]
      ];
      /*
       * **Stamina back before anything else**, because this probe deliberately took it to nought
       * and nought is the one state from which the hand cannot be refilled: the wall it measures
       * dumps the draw pile, and a refill with no stamina to spend draws nothing. `afterFight`
       * below then spun twenty times and gave up, and a probe four hundred lines later reported
       * **nothing in hand** -- a true statement about a hand nobody could fill.
       *
       * `afterCombat` would do it too, and is what `settle` leans on; a probe that breaks
       * something on purpose puts it back itself rather than leaving the next one to cope.
       */
      await hero.update({ "system.stamina.value": max });
      /*
       * Ended, and then WAITED FOR. `deleteCombat` sweeps the piles itself and does not await it,
       * so a second sweep from here throws over a card the first has already moved -- and simply
       * returning hands the next probe a deck mid-move. `afterFight` does neither: it waits, then
       * checks the hand is at size.
       */
      await combat.delete();
      await placed.delete();
      await LIVE.afterFight();
      return answer;
    });
  });

  /*
   * **A breath buys the stat and moves no cards**, which is the ruling of 2026-11-12 read back out
   * of the engine rather than out of the comment above it.
   */
  await probe("catch breath", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const max = hero.system.stamina.max;
      await hero.update({ "system.stamina.value": max - 1 });
      const discard = LIVE.deckOf(hero, "actionDiscard");
      const before = { discard: discard.cards.size, hand: LIVE.deckOf(hero, "actionHand").cards.size };
      const got = await LIVE.catchBreath(hero);
      const after = { discard: discard.cards.size, hand: LIVE.deckOf(hero, "actionHand").cards.size };

      await hero.update({ "system.stamina.value": max });
      const atFull = LIVE.canCatchBreath(hero);
      const refused = await LIVE.catchBreath(hero);
      return [
        ["a breath never takes you over your maximum", hero.system.stamina.value, max],
        ["so one short of full buys exactly one", got.recovered, 1],
        ["and it moves no cards at all",
          after.discard === before.discard && after.hand === before.hand, true],
        ["breathing at full stamina is refused", atFull, false],
        ["and refused rather than wasted", refused, null]
      ];
    });
  });

  /*
   * **What a fight costs you past its own end**: Spent cards, Wounds and Taint. Not stamina, not
   * Block, and never a Fear.
   */
  await probe("after the fight", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      const spentPile = LIVE.deckOf(hero, "actionSpent");
      const deck = LIVE.deckOf(hero, "action");

      /* One card set aside as Spent, which must still be set aside afterwards. */
      const victim = hand.cards.contents[0];
      await LIVE.move(hand, spentPile, [victim.id]);
      await LIVE.resolveFear(hero, { amount: 1, target: hero });
      await hero.update({ "system.stamina.value": 1, "system.block": 5 });

      const fearBefore = LIVE.allStacks(hero)
        .flatMap(s => s.cards.contents).filter(c => c.type === "fear").length;
      await LIVE.afterCombat(hero);
      const fearAfter = LIVE.allStacks(hero)
        .flatMap(s => s.cards.contents).filter(c => c.type === "fear").length;

      return [
        ["a fight deals a Fear into the deck", fearBefore > 0, true],
        ["stamina comes back in full, because it measures one fight",
          hero.system.stamina.value, hero.system.stamina.max],
        ["Block does not outlive the fight", hero.system.block, 0],
        ["nor does a Fear", fearAfter, 0],
        ["the hand is swept back in", hand.cards.size, 0],
        ["and a Spent card is still Spent", spentPile.cards.size, 1],
        ["so it is not back in the draw pile either",
          LIVE.available(deck).some(c => c.id === victim.id), false]
      ];
    });
  });

  /** **A rest returns Spent cards**, and a long one heals five rather than one. */
  await probe("a rest", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const spentPile = LIVE.deckOf(hero, "actionSpent");
      const held = spentPile.cards.size;
      await hero.update({ "system.health.value": Math.max(1, hero.system.health.max - 6) });
      const hurt = hero.system.health.value;

      await LIVE.rest(hero);
      const shortHeal = hero.system.health.value - hurt;
      const returned = spentPile.cards.size;

      await hero.update({ "system.health.value": hurt });
      await LIVE.rest(hero, { long: true });
      return [
        ["there was a Spent card to come back", held > 0, true],
        ["a rest brings every Spent card back", returned, 0],
        ["a short rest heals one", shortHeal, 1],
        ["a long rest heals five", hero.system.health.value - hurt, 5]
      ];
    });
  });

  /*
   * **Starting gold, and the same spell in two slots.**  [BUILT 2026-12-11, rules review B17, C8]
   *
   * Both were built with checks and a node test and no live probe, so neither had been run in a
   * world. A fresh character takes an origin and an occupation and must be paid their gold once;
   * then a Mind node gives it two slots, and the sheet's own two buttons -- the handlers the sheet
   * registers, called the way a click calls them -- prepare one strength-1 formula twice. Two
   * casts later the slate is drained, and a long rest gives both copies back.
   */
  /*
   * **A character handed to a player hands over its decks too.**  **[FIXED 2026-12-12]** The stacks
   * copied the actor's ownership once, when `createActor` built them, so the usual order -- the GM
   * makes the character, then gives it away -- left the player owning a sheet and none of its
   * cards. The harness has no player client, so the world-wide default level stands in for one:
   * raised on the actor, every stack must follow, and lowered, every stack must follow back.
   */
  await probe("a character's stacks follow its ownership", async () => {
    return page.evaluate(async () => {
      const actor = await Actor.create({ name: "Probe Handed Over", type: "character",
        system: { nodes: ["root"] } });
      try {
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10);
        const levels = () => [...new Set(LIVE.allStacks(actor).map(stack => stack.ownership?.default ?? 0))]
          .join(",");
        const built = levels();
        await actor.update({ "ownership.default": CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        await LIVE.until(() => levels() === String(CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER), { tries: 100 });
        const given = levels();
        await actor.update({ "ownership.default": CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE });
        await LIVE.until(() => levels() === String(CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE), { tries: 100 });
        const taken = levels();
        return [
          ["a new character's stacks start as the character does", built, "0"],
          ["giving the character away gives every stack", given, "3"],
          ["and taking it back takes every stack", taken, "0"]
        ];
      } finally {
        for (const stack of LIVE.allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **And the player can then play out of them, from their own client.**  **[ADDED 2026-12-12]**
   *
   * The three probes that already join as a player each create the character with the player's
   * ownership already on it, which is why none of them saw the hand-over bug above. This one keeps
   * the table's order -- the GM makes the character, then gives it away -- and then does from the
   * player's tab what a player does with a deck: draw a hand, and take a level that prunes a card.
   * Whatever the player's tab complained about is reported with it, because a permission refused
   * there is an error in that tab and nowhere else.
   */
  await probe("a player draws and prunes out of a character the GM handed over", async () => {
    const browser = page.context().browser();
    const context = await browser.newContext({ viewport: page.viewportSize() });
    let fixture = null;
    try {
      fixture = await page.evaluate(async () => {
        const player = await User.create({ name: "Probe Handed Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Probe Handed Hero", type: "character",
          system: { nodes: ["root", "oblivion"] } });
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10);
        const strike = LIVE.content.WARRIOR_DECK.find(card => card.name === "Strike");
        const want = (actor.system.actionDeck?.min ?? 12) + 3;
        await LIVE.deckOf(actor, "action").createEmbeddedDocuments("Card",
          Array.from({ length: want }, () => LIVE.actionCardData(strike)));
        await actor.update({ [`ownership.${player.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        await LIVE.until(() => LIVE.allStacks(actor)
          .every(stack => stack.ownership?.[player.id] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER), { tries: 100 });
        return { userId: player.id, actorId: actor.id };
      });

      const playerPage = await context.newPage();
      const complaints = [];
      playerPage.on("pageerror", err => complaints.push(String(err.message ?? err).split("\n")[0]));
      playerPage.on("console", msg => {
        if (msg.type() === "error") complaints.push(msg.text().split("\n")[0].slice(0, 200));
      });
      await join(playerPage, fixture.userId);
      const played = await playerPage.evaluate(async ({ actorId }) => {
        const decks = await import("/systems/cardrpg/module/decks.mjs");
        const { takeNode } = await import("/systems/cardrpg/module/graph.mjs");
        const actor = game.actors.get(actorId);
        const stacks = decks.allStacks(actor);
        const owns = !!actor?.isOwner && stacks.length >= 10 && stacks.every(stack => stack.isOwner);
        let drawn = "threw";
        try {
          await decks.refill(actor);
          drawn = decks.deckOf(actor, "actionHand").cards.size;
        } catch (err) { drawn = `threw: ${err.message}`; }
        const actionCards = () => decks.allStacks(actor).flatMap(decks.available)
          .filter(card => card.type === "action").length;
        const { DialogV2 } = foundry.applications.api;
        const prompt = DialogV2.prompt;
        DialogV2.prompt = async () => "0";
        let pruned = "threw";
        try {
          const before = actionCards();
          const took = await takeNode(actor, "oblivion.forget.1");
          pruned = `${took}/${before - actionCards()}`;
        } catch (err) { pruned = `threw: ${err.message}`; } finally { DialogV2.prompt = prompt; }
        return { owns, drawn, pruned };
      }, fixture);
      return [
        ["the player owns the character and all ten stacks", played.owns, true],
        ["and draws a full hand from their own tab", played.drawn, 5],
        ["and takes a level that prunes a card", played.pruned, "true/1"],
        ["and their tab raises no errors doing it", complaints.join(" | ") || "none", "none"]
      ];
    } finally {
      await context.close();
      if (fixture) {
        await page.evaluate(async ({ userId, actorId }) => {
          const actor = game.actors.get(actorId);
          if (actor) {
            await Cards.deleteDocuments(LIVE.allStacks(actor).map(stack => stack.id));
            await actor.delete();
          }
          await game.users.get(userId)?.delete();
        }, fixture);
      }
    }
  });

  /*
   * **A player's actions reach what the GM owns.**  **[BUILT 2026-12-12]** The GM write relay
   * (relay.mjs), driven from the player's own tab: a Strike on a goblin, a condition on it, ground
   * laid as a scene region, and the goblin's token pushed a square. Before the relay the Strike threw
   * *lacks permission to update ActorDelta* and the goblin kept its Health. Every one of these
   * writes is to a document only the GM owns, and the tab's own errors are reported with them.
   */
  await probe("a player's actions reach what the GM owns", async () => {
    const browser = page.context().browser();
    const context = await browser.newContext({ viewport: page.viewportSize() });
    let fixture = null;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const player = await User.create({ name: "Probe Relay Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Probe Relay Hero", type: "character",
          system: { nodes: ["root"] } });
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10);
        await actor.update({ [`ownership.${player.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        await actor.createEmbeddedDocuments("Item", [contentDocument(contentEntry("item", "Longsword"),
          { equipped: true, equippedTo: "hands" })]);
        const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        /* By actor, not position: a batch create does not keep the order asked. [2026-12-13] */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 10 * size, y: 6 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 11 * size, y: 6 * size })).toObject()
        ]);
        const mine = placed.find(t => t.actorId === actor.id);
        const theirs = placed.find(t => t !== mine);
        await theirs.actor.update({ "system.health.value": theirs.actor.system.health.max,
          "system.conditions": [] });
        await LIVE.until(() => LIVE.allStacks(actor)
          .every(stack => stack.ownership?.[player.id] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER), { tries: 100 });
        return { userId: player.id, actorId: actor.id, mine: mine.id, theirs: theirs.id,
          regions: scene.regions.size, size };
      });
      const playerPage = await context.newPage();
      const complaints = [];
      playerPage.on("pageerror", err => complaints.push(String(err.message ?? err).split("\n")[0]));
      playerPage.on("console", msg => {
        if (msg.type() === "error") complaints.push(msg.text().split("\n")[0].slice(0, 200));
      });
      await join(playerPage, fixture.userId);
      const out = await playerPage.evaluate(async f => {
        const { resolveAttack, resolveCondition } = await import("/systems/cardrpg/module/resolve.mjs");
        const { layGround } = await import("/systems/cardrpg/module/ground.mjs");
        const { displacing } = await import("/systems/cardrpg/module/board.mjs");
        const until = async (test, tries = 100) => {
          for (let i = 0; i < tries && !test(); i++) await new Promise(r => setTimeout(r, 50));
          return test();
        };
        await until(() => canvas.ready && !!canvas.scene?.tokens.get(f.theirs));
        const actor = game.actors.get(f.actorId);
        const goblin = () => canvas.scene.tokens.get(f.theirs)?.actor;
        const sword = actor.items.find(i => i.name === "Longsword");
        const attempt = async work => { try { return await work(); } catch (err) { return `threw: ${err.message}`; } };

        /* A Strike can miss, so it is swung until one lands, five times at most. */
        const full = goblin().system.health.value;
        let struck = "no hit in five";
        for (let i = 0; i < 5; i++) {
          const hit = await attempt(() => resolveAttack(actor, { item: sword, targets: [goblin()] }));
          if (typeof hit === "string") { struck = hit; break; }
          await until(() => goblin().system.health.value < full, 20);
          if (goblin().system.health.value < full) { struck = "hurt"; break; }
        }

        const marked = await attempt(async () => {
          await resolveCondition(actor, { step: { condition: "marked", duration: 2 }, target: goblin() });
          await until(() => (goblin().system.conditions ?? []).some(c => c.key === "marked"), 40);
          return (goblin().system.conditions ?? []).some(c => c.key === "marked") ? "marked" : "not marked";
        });

        const laid = await attempt(async () => {
          const here = { x: 14 * f.size + f.size / 2, y: 6 * f.size + f.size / 2 };
          await layGround(canvas.scene, { shape: "adjacent", effects: ["shadowed"], origin: here, radius: 0,
            until: 1, by: actor.name });
          return canvas.scene.regions.size - f.regions;
        });

        const pushed = await attempt(async () => {
          const token = canvas.scene.tokens.get(f.theirs);
          const to = [{ _id: token.id, x: token.x + f.size, y: token.y }];
          await canvas.scene.updateEmbeddedDocuments("Token", to, displacing(to));
          await until(() => canvas.scene.tokens.get(f.theirs).x === to[0].x);
          return canvas.scene.tokens.get(f.theirs).x === to[0].x ? "moved" : "stayed";
        });
        return { struck, marked, laid, pushed };
      }, fixture);
      return [
        ["a player's Strike hurts a goblin the GM owns", out.struck, "hurt"],
        ["a condition the player lays lands on it", out.marked, "marked"],
        ["ground the player lays becomes a region", out.laid, 1],
        ["and the player can push the goblin's token", out.pushed, "moved"],
        ["and the player's tab raises no errors doing any of it", complaints.join(" | ") || "none", "none"]
      ];
    } finally {
      await context.close();
      if (fixture) {
        await page.evaluate(async f => {
          const scene = canvas.scene;
          const { clearGround } = await import("/systems/cardrpg/module/ground.mjs");
          await clearGround(scene);
          await scene.deleteEmbeddedDocuments("Token", [f.mine, f.theirs].filter(id => scene.tokens.has(id)));
          const actor = game.actors.get(f.actorId);
          if (actor) { await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id)); await actor.delete(); }
          await game.users.get(f.userId)?.delete();
        }, fixture);
      }
    }
  });

  /*
   * **A player's turn, played through their own tray.**  **[BUILT 2026-12-12]** The relay probe above
   * calls the resolver; this is what a player actually does. Combat starts and deals on the GM's
   * side, the player targets the goblin in their own tab, stages a Strike in the tray and presses
   * Play. The card leaves the hand, the Strike is announced, and the tab raises nothing.
   */
  await probe("a player plays a Strike from their own tray on their turn", async () => {
    const browser = page.context().browser();
    const context = await browser.newContext({ viewport: page.viewportSize() });
    let fixture = null;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const player = await User.create({ name: "Probe Turn Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Probe Turn Hero", type: "character",
          system: { nodes: ["root"] } });
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10);
        await actor.update({ [`ownership.${player.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        await player.update({ character: actor.id });
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        await actor.createEmbeddedDocuments("Item", [contentDocument(contentEntry("item", "Longsword"),
          { equipped: true, equippedTo: "hands" })]);
        const strike = LIVE.content.WARRIOR_DECK.find(card => card.name === "Strike");
        await LIVE.deckOf(actor, "action").createEmbeddedDocuments("Card",
          Array.from({ length: 14 }, () => LIVE.actionCardData(strike)));
        const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        /* By actor, not position: a batch create does not keep the order asked. [2026-12-13] */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 10 * size, y: 9 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 11 * size, y: 9 * size })).toObject()
        ]);
        const mine = placed.find(t => t.actorId === actor.id);
        const theirs = placed.find(t => t !== mine);
        await theirs.actor.update({ "system.health.value": theirs.actor.system.health.max, "system.conditions": [] });
        await LIVE.until(() => LIVE.allStacks(actor)
          .every(stack => stack.ownership?.[player.id] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER), { tries: 100 });
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [
          { tokenId: mine.id, actorId: actor.id, sceneId: scene.id, initiative: 20 },
          { tokenId: theirs.id, actorId: beast.id, sceneId: scene.id, initiative: 1 }
        ]);
        await combat.startCombat();
        await combat.activate();
        await LIVE.until(() => actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`, { tries: 200 });
        return { userId: player.id, actorId: actor.id, mine: mine.id, theirs: theirs.id, combatId: combat.id,
          said: game.messages.size };
      });
      const playerPage = await context.newPage();
      const complaints = [];
      playerPage.on("pageerror", err => complaints.push(String(err.message ?? err).split("\n")[0]));
      playerPage.on("console", msg => {
        if (msg.type() === "error") complaints.push(msg.text().split("\n")[0].slice(0, 200));
      });
      await join(playerPage, fixture.userId);
      await playerPage.waitForFunction(f => canvas.ready && game.combat?.id === f.combatId
        && game.combat?.combatant?.tokenId === f.mine, fixture, { timeout: 20000 });
      const out = await playerPage.evaluate(async f => {
        const until = async (test, tries = 200) => {
          for (let i = 0; i < tries && !test(); i++) await new Promise(r => setTimeout(r, 50));
          return test();
        };
        const actor = game.actors.get(f.actorId);
        const hand = game.cards.get(actor.system.decks.actionHand);
        await until(() => hand.cards.some(card => card.name === "Strike"));
        const card = hand.cards.find(c => c.name === "Strike");
        if (!card) return { error: `no Strike in a hand of ${hand.cards.size}` };
        canvas.scene.tokens.get(f.theirs).object.setTarget(true, { user: game.user, releaseOthers: true });
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        tray.staged = [{ cardId: card.id, half: "primary" }];
        await tray.render();
        try {
          await tray.options.actions.play.call(tray);
        } catch (err) { return { error: `play threw: ${err.message}` }; }
        await until(() => !hand.cards.has(card.id));
        await until(() => game.messages.size > f.said, 100);
        const lines = game.messages.contents.slice(f.said).map(m => m.content ?? "").join(" ");
        return {
          left: !hand.cards.has(card.id),
          announced: /Strike|strike/.test(lines) && /Goblin|goblin/i.test(lines)
        };
      }, fixture);
      if (out.error) return [["a player plays a Strike from their tray", out.error, "played"]];
      return [
        ["a player's Strike leaves their hand when they press Play", out.left, true],
        ["and is announced against the goblin", out.announced, true],
        ["and the player's tab raises no errors playing it", complaints.join(" | ") || "none", "none"]
      ];
    } finally {
      await context.close();
      if (fixture) {
        await page.evaluate(async f => {
          await game.combats.get(f.combatId)?.delete();
          await LIVE.settled([game.actors.get(f.actorId)]);
          const scene = canvas.scene;
          await scene.deleteEmbeddedDocuments("Token", [f.mine, f.theirs].filter(id => scene.tokens.has(id)));
          const actor = game.actors.get(f.actorId);
          if (actor) { await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id)); await actor.delete(); }
          await game.users.get(f.userId)?.delete();
        }, fixture);
      }
    }
  });

  /*
   * **And a player's cast, from their own tray.**  **[BUILT 2026-12-12]** Frost at a goblin: the
   * goblin's Agility save draws out of its kind's fate deck, which only the GM owns, and the result
   * lands on the goblin, which only the GM owns -- so this is the relay carrying card moves and a
   * condition for a spell rather than a sword. The save can go any way; what is pinned is that the
   * spell is spent, the save is announced, and the player's tab raises nothing. In a fight a spell
   * is cast off a card's Cast half, so the player stages *Open the Book* and presses Play.
   */
  await probe("a player casts Frost at a goblin from their own tray", async () => {
    const browser = page.context().browser();
    const context = await browser.newContext({ viewport: page.viewportSize() });
    let fixture = null;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const { takeNode } = await import("/systems/cardrpg/module/graph.mjs");
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        const player = await User.create({ name: "Probe Casting Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Probe Caster", type: "character",
          system: { nodes: ["root"] } });
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10);
        await takeNode(actor, "origin.core");
        await takeNode(actor, "background.vintner");
        await takeNode(actor, "mind");
        const [frost] = await actor.createEmbeddedDocuments("Item", [
          contentDocument(contentEntry("spell", "Frost"), { prepared: true })
        ]);
        await actor.update({ [`ownership.${player.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
        await player.update({ character: actor.id });
        const strike = LIVE.content.WARRIOR_DECK.find(card => card.name === "Strike");
        await LIVE.deckOf(actor, "action").createEmbeddedDocuments("Card",
          Array.from({ length: 14 }, () => LIVE.actionCardData(strike)));
        const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        /* By actor, not position: a batch create does not keep the order asked. [2026-12-13] */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 10 * size, y: 12 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 12 * size, y: 12 * size })).toObject()
        ]);
        const mine = placed.find(t => t.actorId === actor.id);
        const theirs = placed.find(t => t !== mine);
        await theirs.actor.update({ "system.health.value": theirs.actor.system.health.max, "system.conditions": [] });
        await LIVE.until(() => LIVE.allStacks(actor)
          .every(stack => stack.ownership?.[player.id] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER), { tries: 100 });
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [
          { tokenId: mine.id, actorId: actor.id, sceneId: scene.id, initiative: 20 },
          { tokenId: theirs.id, actorId: beast.id, sceneId: scene.id, initiative: 1 }
        ]);
        await combat.startCombat();
        await combat.activate();
        await LIVE.until(() => actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`, { tries: 200 });
        const book = LIVE.content.CASTER_DECK.find(card => card.name === "Open the Book");
        const [cast] = await LIVE.deckOf(actor, "actionHand").createEmbeddedDocuments("Card", [LIVE.actionCardData(book)]);
        return { userId: player.id, actorId: actor.id, frostId: frost.id, castId: cast.id, mine: mine.id, theirs: theirs.id,
          combatId: combat.id, said: game.messages.size, prepared: !!frost.system.prepared };
      });
      const playerPage = await context.newPage();
      const complaints = [];
      playerPage.on("pageerror", err => complaints.push(String(err.message ?? err).split("\n")[0]));
      playerPage.on("console", msg => {
        if (msg.type() === "error") complaints.push(msg.text().split("\n")[0].slice(0, 200));
      });
      await join(playerPage, fixture.userId);
      await playerPage.waitForFunction(f => canvas.ready && game.combat?.id === f.combatId
        && game.combat?.combatant?.tokenId === f.mine, fixture, { timeout: 20000 });
      const out = await playerPage.evaluate(async f => {
        const until = async (test, tries = 200) => {
          for (let i = 0; i < tries && !test(); i++) await new Promise(r => setTimeout(r, 50));
          return test();
        };
        const actor = game.actors.get(f.actorId);
        const frost = actor.items.get(f.frostId);
        canvas.scene.tokens.get(f.theirs).object.setTarget(true, { user: game.user, releaseOthers: true });
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        await tray.render();
        const warned = [];
        const warn = ui.notifications.warn.bind(ui.notifications);
        ui.notifications.warn = m => { warned.push(String(m)); return warn(m); };
        try {
          tray.staged = [{ cardId: f.castId, half: "primary" }];
          await tray.render();
          await tray.options.actions.play.call(tray);
        } catch (err) { return { error: `cast threw: ${err.message}` }; } finally { ui.notifications.warn = warn; }
        await until(() => !!frost.system.drained);
        /* The save line names the figure and the approach, not the spell: *Goblin resists with
         * Agility 4 +0 = 4 against 5: Wet (1)*. */
        const resisted = () => game.messages.contents.slice(f.said)
          .some(m => /Goblin[\s\S]*resists with Agility/.test((m.content ?? "").replace(/<[^>]+>/g, " ")));
        await until(resisted, 100);
        return { spent: !!frost.system.drained, saved: resisted(),
          warned: warned.join(" | ") || "nothing" };
      }, fixture);
      if (out.error) return [["a player casts Frost from their tray", out.error, "cast"]];
      return [
        ["the caster starts with Frost prepared", fixture.prepared, true],
        ["casting it from the player's tray spends it", out.spent, true],
        ["and the goblin's save is announced", out.saved, true],
        ["and nothing refused the cast", out.warned, "nothing"],
        ["and the player's tab raises no errors casting it", complaints.join(" | ") || "none", "none"]
      ];
    } finally {
      await context.close();
      if (fixture) {
        await page.evaluate(async f => {
          await game.combats.get(f.combatId)?.delete();
          await LIVE.settled([game.actors.get(f.actorId)]);
          const scene = canvas.scene;
          await scene.deleteEmbeddedDocuments("Token", [f.mine, f.theirs].filter(id => scene.tokens.has(id)));
          const actor = game.actors.get(f.actorId);
          if (actor) { await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id)); await actor.delete(); }
          await game.users.get(f.userId)?.delete();
        }, fixture);
      }
    }
  });

  /*
   * **A dagger stabs what is beside it and throws at what is not.**  **[FIXED 2026-12-12]**
   * equipment.md's *a thrown weapon has two modes and the engine knows only one*: every Dagger
   * attack was read as a throw, so a stab took the ranged-in-melee disadvantage and could not be
   * Parried. Asked the way the resolver asks it, on real tokens.
   */
  await probe("a dagger stabs what is beside it and throws at what is not", async () => {
    return page.evaluate(async () => {
      const { isRangedAttack, advantageFor } = await import("/systems/cardrpg/module/resolve.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Knife Hand");
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      const made = [];
      try {
        await actor.update({ "system.conditions": [] });
        /* By name: a batch create does not promise to hand them back in the order asked. */
        const made2 = await actor.createEmbeddedDocuments("Item", [
          contentDocument(contentEntry("item", "Dagger"), {}),
          contentDocument(contentEntry("item", "Shortbow"), {})
        ]);
        const dagger = made2.find(item => item.name === "Dagger");
        const bow = made2.find(item => item.name === "Shortbow");
        /* By actor, not position: a batch create does not keep the order asked. [2026-12-13] */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 20 * size, y: 14 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 21 * size, y: 14 * size })).toObject()
        ]);
        const mine = placed.find(t => t.actorId === actor.id);
        const theirs = placed.find(t => t !== mine);
        made.push(mine.id, theirs.id);
        await LIVE.until(() => !!mine.object && !!theirs.object);
        const goblin = theirs.actor;
        const ask = item => isRangedAttack(actor, { item, line: item.system.verbs.strike, target: goblin });
        const stab = ask(dagger);
        const shotBeside = ask(bow);
        const { reasons } = advantageFor(actor, goblin, { ranged: stab });
        await theirs.update({ x: 23 * size }, { animate: false });
        await LIVE.until(() => theirs.object?.document.x === 23 * size);
        const throwAway = ask(dagger);
        return [
          ["a dagger at the goblin beside you is a stab", stab, false],
          ["and so draws no ranged-in-melee disadvantage", reasons.some(r => /ranged or area/.test(r)), false],
          ["a bow at the same goblin is still a shot", shotBeside, true],
          ["and the dagger at a goblin two squares off is a throw", throwAway, true]
        ];
      } finally {
        await scene.deleteEmbeddedDocuments("Token", made.filter(id => scene.tokens.has(id)));
        for (const stack of LIVE.allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **A crossbow fires, then needs a Ready.**  **[RULED 2026-12-12]** A real fight on the GM's
   * tray: the crossbow is emptied before the fight and the fight loads it, a Strike unloads it, a
   * second Strike with no Ready is refused before its card is paid, a Ready staged beside a Strike
   * loads and fires, a goblin with an empty crossbow spends its Strike loading, and the end of the
   * fight loads everything again.
   */
  /*
   * **A big figure is every square it covers.**  **[RULED 2026-12-12]** A 2x2 goblin token and a
   * hero around it: beside the far corner is adjacent, one square off any edge is 2, and a hero
   * inside the footprint's row reads 0 only where they overlap.
   */
  await probe("a big figure is measured from its nearest square", async () => {
    return page.evaluate(async () => {
      const { squaresBetween, isAdjacent } = await import("/systems/cardrpg/module/board.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      const made = [];
      try {
        const at = (x, y, w = 1) => beast.getTokenDocument({ x: x * size, y: y * size, width: w, height: w })
          .then(doc => doc.toObject());
        const docs = await scene.createEmbeddedDocuments("Token", [
          await at(30, 10, 2),   // covers 30-31 x 10-11
          await at(32, 11),      // right of the bottom-right square
          await at(33, 10),      // one square further out
          await at(29, 9),       // diagonal to the top-left
          await at(31, 13)       // two below the bottom edge
        ]);
        made.push(...docs.map(d => d.id));
        /*
         * Found by the square each one stands on, not by its place in the returned list. Twice in
         * full runs the two single goblins measured exactly as if they had traded places, which
         * a lookup by position cannot do.
         */
        const on = (x, y) => docs.find(d => d.x === x * size && d.y === y * size);
        const [big, right, far, corner, below] = [on(30, 10), on(32, 11), on(33, 10), on(29, 9), on(31, 13)];
        return [
          ["the big token is two squares a side", `${big.width}x${big.height}`, "2x2"],
          ["a figure beside its far corner is adjacent", squaresBetween(big, right), 1],
          ["and isAdjacent agrees", isAdjacent(right, big), true],
          ["one square further out is 2", squaresBetween(big, far), 2],
          ["a diagonal to the top-left square is adjacent", squaresBetween(corner, big), 1],
          ["two below the bottom edge is 2", squaresBetween(big, below), 2]
        ];
      } finally {
        await scene.deleteEmbeddedDocuments("Token", made.filter(id => scene.tokens.has(id)));
      }
    });
  });

  /*
   * **An area can be aimed at a square.**  **[BUILT 2026-12-12]** A Blast 1 bomb thrown at the
   * square between nobody: the resolver widens from the square, the goblin standing on it is the
   * first one caught, and the thrower four squares off is not in it. Then the same throw from the
   * tray with nothing targeted and the square set beforehand. Before it, the two ways a play
   * with nobody targeted used to cost a card for nothing: a Strike with no area, and an area Strike
   * whose square was cancelled with Escape. Both are now refused before anything is paid.
   */
  await probe("an area is aimed at a square", async () => {
    return page.evaluate(async () => {
      const { resolveAttack } = await import("/systems/cardrpg/module/resolve.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const warns = [];
      const warn = ui.notifications.warn;
      ui.notifications.warn = (message, ...rest) => {
        warns.push(String(message));
        return warn.call(ui.notifications, message, ...rest);
      };
      const actor = await Actor.create({ name: "Probe Bomb Thrower", type: "character",
        system: { nodes: ["root"] } });
      const tokens = [];
      let combat = null;
      let tray = null;
      try {
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10, { tries: 100 });
        for (const held of actor.items.filter(i => i.type === "item" && i.system.equipped)) {
          await held.update({ "system.equipped": false });
        }
        const [bomb] = await actor.createEmbeddedDocuments("Item", [{
          name: "Probe Square Bomb", type: "item",
          system: { equipped: true, slot: "hands", hands: 1, tags: [],
            verbs: { strike: { value: 2, range: 6, area: 1, areaKind: "blast" } } }
        }]);
        const strike = LIVE.content.WARRIOR_DECK.find(card => card.name === "Strike");
        await LIVE.deckOf(actor, "action").createEmbeddedDocuments("Card",
          Array.from({ length: 14 }, () => LIVE.actionCardData(strike)));
        const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        /* The far goblin is made first, so nearest-first is not just the order they were made. */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 10 * size, y: 18 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 15 * size, y: 18 * size })).toObject(),
          (await beast.getTokenDocument({ x: 14 * size, y: 18 * size })).toObject()
        ]);
        /* By the square each stands on, not the order the list came back in. */
        const on = x => placed.find(d => d.x === x * size && d.y === 18 * size);
        const [mine, far, near] = [on(10), on(15), on(14)];
        tokens.push(mine.id, far.id, near.id);
        const heal = async () => {
          for (const t of [far, near]) {
            await t.actor.update({ "system.health.value": t.actor.system.health.max, "system.conditions": [] });
          }
        };
        await heal();
        const square = { x: 14 * size, y: 18 * size };
        const startHealth = actor.system.health.value;

        /* The engine, asked directly. */
        const thrown = await resolveAttack(actor, { verb: "strike", item: bomb, targets: [], step: {}, aimAt: square });
        const caught = (thrown?.caught ?? []).map(a => a.token?.id ?? a.id);
        await heal();

        /* And the tray, with nobody targeted and the square set beforehand. */
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [
          { tokenId: mine.id, actorId: actor.id, sceneId: scene.id, initiative: 20 },
          { tokenId: near.id, actorId: beast.id, sceneId: scene.id, initiative: 1 }
        ]);
        await combat.startCombat();
        await combat.activate();
        await LIVE.until(() => actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`, { tries: 200 });
        for (const token of [...(game.user.targets ?? [])]) {
          token.setTarget(false, { user: game.user, releaseOthers: false, groupSelection: true });
        }
        game.user.targets?.clear?.();
        const hand = LIVE.deckOf(actor, "actionHand");
        tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        const play = async (staged) => {
          tray.staged = staged;
          await tray.render();
          await tray.options.actions.play.call(tray);
        };
        const [thrownCard] = await hand.createEmbeddedDocuments("Card", [LIVE.actionCardData(strike)]);

        /* With no area and nobody targeted the play is refused before the card is paid. */
        await bomb.update({ "system.verbs.strike.area": 0 });
        await LIVE.until(() => !Number(actor.items.get(bomb.id)?.system.verbs?.strike?.area));
        await play([{ cardId: thrownCard.id, half: "primary" }]);
        const plainKept = hand.cards.has(thrownCard.id);
        const plainSaid = warns.join(" ");
        await bomb.update({ "system.verbs.strike.area": 1 });
        await LIVE.until(() => Number(actor.items.get(bomb.id)?.system.verbs?.strike?.area) === 1);

        /* With an area it asks for a square, and Escape on the square costs nothing either. */
        const asking = play([{ cardId: thrownCard.id, half: "primary" }]);
        await new Promise(r => setTimeout(r, 300));
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        await asking;
        const escapedKept = hand.cards.has(thrownCard.id);
        const escapedClear = tray.aimAt == null;

        /* The bomb, with the square set beforehand. */
        const refusedBefore = warns.length;
        const said = game.messages.size;
        tray.aimAt = square;
        await play([{ cardId: thrownCard.id, half: "primary" }]);
        await LIVE.until(() => !hand.cards.has(thrownCard.id));
        const spent = !hand.cards.has(thrownCard.id);
        const cleared = tray.aimAt === null;
        const spoke = await LIVE.until(() => game.messages.size > said);
        const unhurt = actor.system.health.value === startHealth;
        const targetless = warns.slice(refusedBefore).join(" ");
        tray.staged = [];
        return [
          ["the engine widens from the square", caught.length, 2],
          ["and the goblin on the square is caught first", caught[0], near.id],
          ["and the one beside it second", caught[1], far.id],
          ["and the thrower four squares off is not in it", caught.includes(mine.id) || caught.includes(actor.id), false],
          ["a Strike with no area and nobody targeted keeps its card", plainKept, true],
          ["and asks for a token", /Target a token first/.test(plainSaid), true],
          ["an area Strike backed out of at the square keeps its card", escapedKept, true],
          ["and holds no square afterwards", escapedClear, true],
          ["the tray plays the bomb with nobody targeted", spent, true],
          ["and asks for no token", /Target a token first/.test(targetless), false],
          ["and the table hears the throw", spoke, true],
          ["and the square is used once", cleared, true],
          ["and the thrower is not hurt by it", unhurt, true]
        ];
      } finally {
        ui.notifications.warn = warn;
        if (tray) { tray.aimAt = null; tray.staged = []; }
        if (combat) await combat.delete();
        await LIVE.settled([actor]);
        await scene.deleteEmbeddedDocuments("Token", tokens.filter(id => scene.tokens.has(id)));
        await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id));
        await actor.delete();
      }
    });
  });

  await probe("a crossbow fires, then needs a Ready", async () => {
    return page.evaluate(async () => {
      const { resolveAttack } = await import("/systems/cardrpg/module/resolve.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const warns = [];
      const warn = ui.notifications.warn;
      ui.notifications.warn = (message, ...rest) => {
        warns.push(String(message));
        return warn.call(ui.notifications, message, ...rest);
      };
      const actor = await Actor.create({ name: "Probe Crossbowman", type: "character",
        system: { nodes: ["root"] } });
      const tokens = [];
      let combat = null;
      try {
        await LIVE.until(() => LIVE.allStacks(actor).length >= 10, { tries: 100 });
        const [bow] = await actor.createEmbeddedDocuments("Item", [contentDocument(
          contentEntry("item", "Crossbow"), { equipped: true, equippedTo: "hands", loaded: false })]);
        /* Weapon Swap is Ready / Strike: one copy loads, another shoots. */
        const pick = name => LIVE.content.WARRIOR_DECK.find(card => card.name === name);
        const strike = pick("Strike");
        const swap = pick("Weapon Swap");
        await LIVE.deckOf(actor, "action").createEmbeddedDocuments("Card",
          Array.from({ length: 14 }, () => LIVE.actionCardData(strike)));
        const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: 10 * size, y: 6 * size, actorLink: true })).toObject(),
          (await beast.getTokenDocument({ x: 14 * size, y: 6 * size })).toObject()
        ]);
        /* By whose token it is, not the order the list came back in. */
        const mine = placed.find(d => d.actorId === actor.id);
        const theirs = placed.find(d => d.actorId !== actor.id);
        tokens.push(mine.id, theirs.id);
        const goblin = theirs.actor;
        /*
         * **And back in the fight, which healing does on a hook nobody awaits.** A Strike 4 with a
         * good fate drops a 5-Health goblin, a downed creature leaves the combat, and `standUp`
         * puts it back only after the update has returned -- so the goblin's own shot came while
         * it was out of the order, `inFight` was false, and its empty crossbow fired. It turned up
         * once the probe before this one changed how the fate draws fell.
         */
        const heal = async () => {
          await goblin.update({ "system.health.value": goblin.system.health.max, "system.conditions": [] });
          if (combat) await LIVE.until(() => combat.combatants.some(c => c.tokenId === theirs.id), { tries: 100 });
        };
        await heal();
        const [theirBow] = await goblin.createEmbeddedDocuments("Item", [contentDocument(
          contentEntry("item", "Crossbow"), { equipped: true, equippedTo: "hands" })]);

        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [
          { tokenId: mine.id, actorId: actor.id, sceneId: scene.id, initiative: 20 },
          { tokenId: theirs.id, actorId: beast.id, sceneId: scene.id, initiative: 1 }
        ]);
        await combat.startCombat();
        await combat.activate();
        /* Reloading reads `game.combat`, so this fight has to be the one in front of the table. */
        const ours = await LIVE.until(() => game.combat?.id === combat.id, { tries: 100 });
        await LIVE.until(() => actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`, { tries: 200 });
        const loadedAtStart = await LIVE.until(() => bow.system.loaded === true, { tries: 100 });

        const hand = LIVE.deckOf(actor, "actionHand");
        theirs.object.setTarget(true, { user: game.user, releaseOthers: true });
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        const play = async (staged) => {
          tray.staged = staged;
          await tray.render();
          await tray.options.actions.play.call(tray);
        };
        const said = () => game.messages.contents.map(m => m.content ?? "").join(" ");

        /* Round 1: one Strike, then a second Strike with nothing to load it. */
        const [first, second] = await hand.createEmbeddedDocuments("Card",
          [LIVE.actionCardData(strike), LIVE.actionCardData(swap)]);
        await play([{ cardId: first.id, half: "primary" }]);
        await LIVE.until(() => !hand.cards.has(first.id));
        const firstGone = !hand.cards.has(first.id);
        const emptyAfterShot = await LIVE.until(() => bow.system.loaded === false)
          || JSON.stringify({ ours, active: game.combat?.id ?? null, mine: combat.id,
            fights: game.combats.contents.map(c => `${c.id}:${c.started}:${c.combatants.size}`) });
        await heal();
        const before = warns.length;
        await play([{ cardId: second.id, half: "secondary" }]);
        const refusedKept = hand.cards.has(second.id);
        const refusal = warns.slice(before).join(" ");
        tray.staged = [];

        /* Round 2: a Ready and a Strike, staged together. */
        await combat.nextRound();
        await LIVE.until(() => combat.round === 2 && combat.combatant?.tokenId === mine.id
          && actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`, { tries: 200 });
        const [load, shoot] = await hand.createEmbeddedDocuments("Card",
          [LIVE.actionCardData(swap), LIVE.actionCardData(swap)]);
        const reloadsBefore = (said().match(/reloads/g) ?? []).length;
        await play([{ cardId: load.id, half: "primary" }, { cardId: shoot.id, half: "secondary" }]);
        await LIVE.until(() => !hand.cards.has(load.id) && !hand.cards.has(shoot.id));
        const bothGone = !hand.cards.has(load.id) && !hand.cards.has(shoot.id);
        await LIVE.until(() => (said().match(/reloads/g) ?? []).length > reloadsBefore);
        const reloaded = (said().match(/reloads/g) ?? []).length > reloadsBefore;
        const emptyAgain = await LIVE.until(() => bow.system.loaded === false);
        await heal();

        /* A goblin never plays a Ready: its Strike loads an empty crossbow instead. Read fresh
         * every time: an update to an unlinked token's item replaces the item object. */
        const gob = () => theirs.actor;
        const gbow = () => gob().items.get(theirBow.id);
        await gbow().update({ "system.loaded": false });
        await LIVE.until(() => gbow().system.loaded === false);
        /* Named rather than true or false when it fails: it failed in full runs and passed alone, and
         * what the goblin was carrying at that moment is what a diagnosis needs. [2026-12-12] */
        const eqm = await import("/systems/cardrpg/module/equipment.mjs");
        const goblinState = () => JSON.stringify({ hp: gob().system.health.value,
          statuses: [...(gob().statuses ?? [])], conditions: (gob().system.conditions ?? []).map(c => c.key),
          inFight: eqm.inFight(gob()), loaded: gbow()?.system.loaded, active: game.combat?.id === combat.id,
          order: combat.combatants.map(c => c.name), warned: warns.slice(-2),
          said: game.messages.contents.slice(-2).map(m => (m.content ?? "").replace(/<[^>]+>/g, " ").trim().slice(0, 80)) });
        const goblinBefore = goblinState();
        const loading = await resolveAttack(gob(), { verb: "strike", item: gbow(), targets: [actor] });
        const goblinLoaded = await LIVE.until(() => gbow().system.loaded === true)
          || `${goblinBefore} then ${goblinState()}`;
        const insteadSaid = await LIVE.until(() => /instead of shooting/.test(said()));
        const shot = await resolveAttack(gob(), { verb: "strike", item: gbow(), targets: [actor] });
        const goblinEmpty = !await LIVE.until(() => gbow().system.loaded === false);

        await combat.delete();
        combat = null;
        await LIVE.settled([actor]);
        const loadedAfter = await LIVE.until(() => bow.system.loaded === true, { tries: 100 });
        return [
          ["an emptied crossbow starts the fight loaded", loadedAtStart, true],
          ["a Strike from the tray spends its card", firstGone, true],
          ["and unloads the crossbow", emptyAfterShot, true],
          ["a second Strike with no Ready keeps its card", refusedKept, true],
          ["and says the crossbow is not loaded", /Crossbow is not loaded/.test(refusal), true],
          ["a Ready and a Strike staged together both play", bothGone, true],
          ["and the Ready reloads before the shot", reloaded, true],
          ["and the shot empties it again", emptyAgain, true],
          ["a goblin's Strike with an empty crossbow is no attack", loading, null],
          ["it loads the crossbow instead", goblinLoaded, true],
          ["and the table hears it", insteadSaid, true],
          ["its next Strike shoots", !!shot, true],
          ["and empties it", goblinEmpty, false],
          ["the end of the fight loads the crossbow", loadedAfter, true]
        ];
      } finally {
        ui.notifications.warn = warn;
        if (combat) await combat.delete();
        await LIVE.settled([actor]);
        await scene.deleteEmbeddedDocuments("Token", tokens.filter(id => scene.tokens.has(id)));
        await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id));
        await actor.delete();
      }
    });
  });

  await probe("starting gold and a spell prepared twice", async () => {
    return page.evaluate(async () => {
      const { takeNode } = await import("/systems/cardrpg/module/graph.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const actor = await Actor.create({ name: "Probe Purse and Copies", type: "character",
        system: { nodes: ["root"] } });
      try {
        await LIVE.until(() => !!LIVE.deckOf(actor, "skill") && !!LIVE.deckOf(actor, "action"));
        const before = actor.system.cash?.gold ?? 0;
        await takeNode(actor, "origin.core");
        await takeNode(actor, "background.vintner");
        const paid = (actor.system.cash?.gold ?? 0) - before;
        await takeNode(actor, "background.vintner");
        const again = (actor.system.cash?.gold ?? 0) - before;

        await takeNode(actor, "mind");
        const slots = actor.system.spellSlots?.max ?? 0;
        const [frost] = await actor.createEmbeddedDocuments("Item", [
          contentDocument(contentEntry("spell", "Frost"), { prepared: false })
        ]);
        const actions = actor.sheet?.options?.actions ?? {};
        const click = async (name) => {
          await actions[name]?.call(actor.sheet, new Event("click"), { dataset: { slateId: frost.id } });
          await new Promise(res => setTimeout(res, 150));
        };
        await click("togglePrepared");
        await click("prepareAgain");
        const twice = `${frost.system.prepared}/${frost.system.copies}/${frost.system.slotCost}`;
        await click("prepareAgain");
        const thirdRefused = frost.system.copies;

        const first = await LIVE.payToCast(actor, frost);
        const afterOne = `${frost.system.copiesUsed}/${frost.system.drained}`;
        await click("togglePrepared");
        const heldWhileSpent = `${frost.system.prepared}/${frost.system.copies}`;
        const second = await LIVE.payToCast(actor, frost);
        const afterTwo = `${frost.system.copiesUsed}/${frost.system.drained}`;
        const third = await LIVE.payToCast(actor, frost);

        await LIVE.rest(actor, { long: true });
        const rested = `${frost.system.copiesUsed}/${frost.system.drained}/${frost.system.copies}`;
        return [
          ["The Core and the Vintner pay their gold", paid, 20],
          ["and taking the occupation again pays nothing", again, 20],
          ["the Mind node gives two slots", slots, 2],
          ["Prepare and Prepare another put Frost in both", twice, "true/2/2"],
          ["and a third copy is refused for want of a slot", thirdRefused, 2],
          ["the first cast spends a copy and leaves the spell ready", `${first}/${afterOne}`, "true/1/false"],
          ["and nothing goes back in the book while a copy is spent", heldWhileSpent, "true/2"],
          ["the second cast drains it", `${second}/${afterTwo}`, "true/0/true"],
          ["and a third is refused", third, false],
          ["a long rest gives both copies back", rested, "0/false/2"]
        ];
      } finally {
        for (const stack of LIVE.allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **Way of Oblivion: a card step, an injury step, and the gate on both.**  [BUILT 2026-12-11]
   *
   * The node test drives the same engine with fakes; this is the one place the real deck, the
   * real injury slate and the real ritual exit meet it. A step with nothing to remove must read
   * *later* and be refused without a dialog; with something to remove it asks once, offers only
   * its own half, and the thing is gone.
   */
  await probe("Way of Oblivion trims a deck and lifts an injury", async () => {
    return page.evaluate(async () => {
      const { actionCardData, allStacks, available, deckOf, isIntruder } =
        await import("/systems/cardrpg/module/decks.mjs");
      const { WARRIOR_DECK } = await import("/systems/cardrpg/module/content.mjs");
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const { ownedIds, stateOf, takeNode } = await import("/systems/cardrpg/module/graph.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Oblivion");
      const { DialogV2 } = foundry.applications.api;
      const prompt = DialogV2.prompt;
      const asked = [];
      try {
        await buildCharacterDecks(actor);
        await actor.update({ "system.nodes": ["root", "oblivion"] });
        const injuries = actor.items.filter(i => i.type === "injury").map(i => i.id);
        if (injuries.length) await actor.deleteEmbeddedDocuments("Item", injuries);
        for (const card of allStacks(actor).flatMap(available).filter(isIntruder)) await card.delete();
        const deck = deckOf(actor, "action");
        const strike = WARRIOR_DECK.find(card => card.name === "Strike");
        const actionCards = () => allStacks(actor).flatMap(available).filter(c => c.type === "action");
        const min = actor.system.actionDeck.min;
        const short = min + 2 - actionCards().length;
        if (short > 0) {
          await deck.createEmbeddedDocuments("Card", Array.from({ length: short }, () => actionCardData(strike)));
        }
        DialogV2.prompt = async request => { asked.push(request.content ?? ""); return "0"; };
        const state = id => stateOf(id, ownedIds(actor), undefined, null, actor);

        const before = actionCards().length;
        const cardOpen = state("oblivion.forget.1");
        const trimmed = await takeNode(actor, "oblivion.forget.1");
        const after = actionCards().length;
        const cardAsk = asked.at(-1) ?? "";

        const mendShut = state("oblivion.mend.1");
        const mendRefused = await takeNode(actor, "oblivion.mend.1");
        const asksBeforeInjury = asked.length;
        await LIVE.applyInjury(actor, "Bad Leg", { cause: "the harness" });
        const mendOpen = state("oblivion.mend.1");
        const lifted = await takeNode(actor, "oblivion.mend.1");
        const injuryAsk = asked.at(-1) ?? "";
        const legLeft = actor.items.filter(i => i.type === "injury" && i.name === "Bad Leg").length;

        for (const card of actionCards().slice(min)) await card.delete();
        const flooredState = state("oblivion.forget.2");
        const asksAtFloor = asked.length;
        const flooredTake = await takeNode(actor, "oblivion.forget.2");
        return [
          ["a card step is open on a deck above its floor", cardOpen, "available"],
          ["and taking it removes one card", `${trimmed}/${before - after}`, "true/1"],
          ["its dialog offers no injury", /injur/i.test(cardAsk) || /Bad Leg/.test(cardAsk), false],
          ["an injury step with no injury waits", mendShut, "later"],
          ["and is refused without a dialog", `${mendRefused}/${asksBeforeInjury}`, "false/1"],
          ["it opens when an injury is taken", mendOpen, "available"],
          ["and lifts it", `${lifted}/${legLeft}`, "true/0"],
          ["its dialog offers the injury and no card", /Bad Leg/.test(injuryAsk) && !/Strike/.test(injuryAsk), true],
          ["a deck at its floor closes the next card step", flooredState, "later"],
          ["and taking it anyway asks nothing", `${flooredTake}/${asked.length - asksAtFloor}`, "false/0"]
        ];
      } finally {
        DialogV2.prompt = prompt;
        for (const stack of allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /** **Hand size is capped at seven**, and the sheet is told what the cap ate. */
  await probe("the hand size cap", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const base = hero.system.handSize.base;
      await hero.update({ "system.handSize.base": 9 });
      const over = { ...hero.system.handSize };
      await hero.update({ "system.handSize.base": base });
      const normal = { ...hero.system.handSize };
      return [
        ["nine wanted comes back as seven", over.max, 7],
        ["the cap is reported, not inferred", over.cap, LIVE.CARDRPG.defaults.handSizeMax],
        ["and the two the cap ate are counted", over.wasted, 2],
        ["under the cap nothing is wasted", normal.wasted, 0],
        ["and the base is what it was", normal.max, base]
      ];
    });
  });

  /*
   * **The caps, asked of the function that enforces them rather than of the table.**
   *
   * `null` is the table's word for *uncapped*, and it had to survive a read that said `?? 1` --
   * which it did not. The readout in `validate.mjs` reads `config.mjs`, where the `null` is still
   * sitting correctly, so the suite was green while the rule was dead.
   */
  await probe("the injury caps", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const made = [];
      const give = async name => {
        const before = hero.items.size;
        await LIVE.applyInjury(hero, name, { cause: "the harness" });
        if (hero.items.size > before) made.push(hero.items.contents.at(-1));
        return hero.items.size > before;
      };
      const room = c => LIVE.roomForInjury(hero, c);

      const rows = [];
      rows.push(["an unhurt hero has room for a maiming", room("maiming"), true]);
      await give("Lost Eye");
      rows.push(["and for a second one, because maimings are uncapped", room("maiming"), true]);
      await give("Bad Leg");
      rows.push(["and a third, which is what uncapped means", room("maiming"), true]);

      rows.push(["breaking has room at none", room("breaking"), true]);
      await give("Shattered Nerves");
      rows.push(["and at one, because the cap is two", room("breaking"), true]);
      await give("Night Fears");
      rows.push(["and none at two", room("breaking"), false]);

      rows.push(["an obligation has room at none", room("obligation"), true]);
      await give("The Debt");
      rows.push(["and none at one", room("obligation"), false]);
      /* Curse and corruption were never touched, so they stay open; maiming is open because it
       * is uncapped, which is the row this whole probe exists for. */
      rows.push(["so the open list is what is left",
        LIVE.openInjuryCategories(hero).sort().join(","), "corruption,curse,maiming"]);

      /*
       * **Lifted, not deleted.**  **[FIXED 2026-12-01]**
       *
       * This deleted the six slates it made, and **an injury is not only a slate**: five of the
       * fourteen deal an intruder card into the hero's deck, and deleting the Item leaves the card
       * behind with nothing to explain it. `liftInjury` exists precisely because *one exit for an
       * injury pulls back the cards it dealt* -- the sentence written above the probe that follows
       * this one.
       *
       * What it cost: *The Debt* deals a **Compulsion** and *Night Fears* a **Fear**, so this probe
       * left two intruders in the hero's action deck for the rest of the run. The Fear resolves and
       * removes itself the first time it is drawn; the Compulsion does not, so the deck ran one
       * card over the number it was built with -- and `resyncPlan` then quite correctly refused to
       * repair *a game in progress*, which failed the probe at 1196 and two more behind it with no
       * hint of where the extra card came from. Three probes measuring the wrong thing, one of them
       * reporting a repair that *cannot* run as a repair that ran and failed.
       *
       * **And the probe below passed throughout.** Its row *and so are the cards it dealt* compares
       * the intruder count against the one it took BEFORE applying its own injury, and that count
       * was 2 rather than 0, so it held while two leaked cards sat in the deck. A clean-up check
       * that never asks whether it started clean cannot tell a tidy world from a tidy diff.
       *
       * The delete stays as the fallback, because the cap rows deliberately include injuries that
       * `liftInjury` may refuse: a slate left behind is this probe's own mess either way.
       */
      for (const slate of made) {
        const lifted = await LIVE.liftInjury(hero, slate);
        /*
         * **And *The Debt* cannot be lifted, which is a rule and not a failure.** It is a
         * permanent obligation: `liftInjury` refuses one outright -- *no ritual lifts it, the one
         * who is owed says what does* -- so the Compulsion it dealt is still in the deck after the
         * slate goes. The harness takes its own card back by the source that card carries, rather
         * than pretending the rule is softer than it is.
         */
        if (!lifted) {
          for (const stack of LIVE.allStacks(hero)) {
            for (const card of [...stack.cards]) {
              if (card.system?.source === slate.name) await LIVE.removeCard(hero, card);
            }
          }
          if (hero.items.get(slate.id)) await slate.delete();
        }
      }
      rows.push(["and the probe leaves no injury behind",
        hero.items.filter(i => i.type === "injury").length, 0]);
      rows.push(["nor a card one of them dealt",
        LIVE.allStacks(hero).flatMap(st => [...st.cards]).filter(c => LIVE.isIntruder(c))
          .map(c => c.type).sort().join(", ") || "none", "none"]);
      return rows;
    });
  });

  /*
   * **One exit for an injury**, which pulls back the cards it dealt rather than leaving them in
   * the deck with nothing to explain them.
   */
  await probe("lifting an injury", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const intruders = () => LIVE.allStacks(hero).flatMap(s => s.cards.contents)
        .filter(c => LIVE.isIntruder(c)).length;
      /* Five of the fourteen carry intruder cards and *Rotted* is not one of them -- the first
       * run of this probe lifted an injury that had dealt nothing and proved nothing by it. */
      const before = intruders();
      await LIVE.applyInjury(hero, "Compelled Step", { cause: "the harness" });
      const slate = hero.items.contents.find(i => i.name === "Compelled Step");
      const dealt = intruders();
      const lifted = await LIVE.liftInjury(hero, slate);
      return [
        /*
         * **The premise, said out loud.**  **[FIXED 2026-12-01]** Every row here is a difference
         * against `before`, and a difference holds just as well at 2 as at 0 -- which is how this
         * probe passed for as long as the probe above it was leaving two intruders in the deck.
         * A clean-up check that never asks whether it started clean is measuring its own
         * arithmetic.
         */
        ["the hero starts with no intruder cards", before, 0],
        ["an injury that deals cards deals them", dealt > before, true],
        ["lifting it is allowed", !!lifted, true],
        ["the slate is gone", !hero.items.contents.some(i => i.name === "Compelled Step"), true],
        ["and so are the cards it dealt", intruders(), before]
      ];
    });
  });

  /*
   * **A prune, driven through its own dialog, on the name that broke it.**
   *
   * The option value is an index now, and the only way to know that is to pick an option whose
   * label cannot survive a round trip through HTML escaping and see whether the card actually
   * goes. One action card in ninety-three carries an apostrophe, so the harness plants one.
   */
  await probe("pruning the card with an apostrophe", async () => {
    const planted = await page.evaluate(async () => {
      const { hero } = LIVE;
      const deck = LIVE.deckOf(hero, "action");
      const model = deck.cards.contents.find(c => c.type === "action");
      const data = model.toObject();
      delete data._id;
      /*
       * **Undrawn, whatever the model was.**  **[FIXED 2026-12-10]** The model is the deck's
       * first action card, and when the deal had lent it to the hand its record says `drawn`.
       * The copy inherited that, `available` rightly skips a drawn record, and the prune
       * dialog never offered the card -- in whichever runs the deal happened to take the model.
       */
      data.drawn = false;
      data.name = "The Order's Shield";
      for (const face of data.faces ?? []) face.name = "The Order's Shield";
      await Card.create(data, { parent: deck });
      return deck.cards.contents.filter(c => c.name === "The Order's Shield").length;
    });

    await page.evaluate(() => {
      globalThis.LIVE.pruning = globalThis.LIVE.graph.prune(globalThis.LIVE.hero);
    });
    await page.waitForSelector("select[name=card]", { timeout: 20000 });
    const offered = await page.evaluate(() =>
      [...document.querySelectorAll("select[name=card] option")].map(o => o.textContent.trim()));
    await page.selectOption("select[name=card]", { label: "The Order's Shield" });
    await page.click("dialog button[data-action=ok], dialog button[type=submit]");
    const returned = await page.evaluate(() => globalThis.LIVE.pruning);

    const left = await page.evaluate(() => LIVE.deckOf(LIVE.hero, "action")
      .cards.contents.filter(c => c.name === "The Order's Shield").length);
    return [
      ["the deck holds the planted card", planted, 1],
      ["and the dialog offers it by name", offered.includes("The Order's Shield"), true],
      ["the prune reports that it pruned", returned, true],
      ["and the card is actually gone", left, 0]
    ];
  });

  /*
   * **Two deck builds at once make one set of stacks.**  [FIXED 2026-12-13] `createActor` builds a
   * character's stacks from a hook nobody awaits, and repair or a probe could start a second build
   * on top of it. Both read no decks, both made ten, and the character pointed at whichever set was
   * written last. Started together here on purpose, which is the race made certain: before the
   * fix this counted 20.
   */
  await probe("two deck builds at once make one set of stacks", async () => {
    return page.evaluate(async () => {
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const actor = await Actor.create({ name: "Probe Twin Build", type: "character",
        system: { nodes: ["root"] } }, { cardrpgManualDecks: true });
      const tagged = () => game.cards.filter(stack =>
        String(stack.getFlag("cardrpg", "cardrpgContent") ?? "").startsWith(`character.${actor.id}.`));
      try {
        const made = await Promise.all([buildCharacterDecks(actor), buildCharacterDecks(actor)]);
        return [
          ["one set of ten stacks", tagged().length, 10],
          ["and the second caller made none of them", made.join("/"), "10/0"],
          ["the character points at that set", LIVE.allStacks(actor).length, 10]
        ];
      } finally {
        await Cards.deleteDocuments(tagged().map(stack => stack.id));
        await actor.delete();
      }
    });
  });

  await probe("pruning a dealt choice counts the card once and repair keeps it gone", async () => {
    return page.evaluate(async () => {
      const { actionCardData, allStacks, deckOf, move } =
        await import("/systems/cardrpg/module/decks.mjs");
      const { WARRIOR_DECK } = await import("/systems/cardrpg/module/content.mjs");
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const { CARDS_BY_SOURCE, prune, prunedNames, repairCharacter } =
        await import("/systems/cardrpg/module/graph.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Pruned Choice");
      const { DialogV2 } = foundry.applications.api;
      const prompt = DialogV2.prompt;
      try {
        await buildCharacterDecks(actor);
        await actor.update({ "system.nodes": ["root", "shade.repertoire"] });
        /*
         * **And the copy's own deck build, which nobody awaits.**  **[FIXED 2026-12-12]** Creating
         * an actor deals its decks from a hook, from the HERO's nodes it was copied with. When that
         * landed after the clean-up below, a hero's At Full Draw arrived in the copy's deck too
         * late to be removed, the prune took it, and the dealt card was left in the hand -- the
         * failure this probe's last row was named to diagnose. So the piles settle first.
         */
        await LIVE.settled([actor]);
        const deck = deckOf(actor, "action");
        const hand = deckOf(actor, "actionHand");
        const choice = CARDS_BY_SOURCE.get("Shade").find(card => card.name === "At Full Draw");
        /*
         * **The copied hero may already hold one.**  **[FIXED 2026-12-12]** The hero is the
         * world's first character, and earlier probes can grant it nodes, so its deck could carry
         * an At Full Draw of its own. The dialog then offered *At Full Draw (2)*, the prompt's "0"
         * took whichever copy came first, and one run in several pruned the hero's copy and left
         * the dealt one in the hand and, drawn, in the deck. So the probe starts from none, and
         * answers by name rather than by position.
         */
        for (const stack of allStacks(actor)) {
          const stale = stack.cards.filter(card => card.name === choice.name).map(card => card.id);
          if (stale.length) await stack.deleteEmbeddedDocuments("Card", stale);
        }
        const strike = WARRIOR_DECK.find(card => card.name === "Strike");
        const fillers = Array.from({ length: actor.system.actionDeck.min - 1 },
          () => actionCardData(strike));
        const [dealt] = await deck.createEmbeddedDocuments("Card",
          [actionCardData(choice), ...fillers]);
        await move(deck, hand, [dealt.id]);
        let asks = 0;
        let offered = "";
        DialogV2.prompt = async config => {
          asks++;
          const html = config.content ?? "";
          const match = [...html.matchAll(/<option value="(\d+)">([^<]*)<\/option>/g)]
            .find(m => m[2].startsWith(choice.name));
          offered = match?.[2] ?? "(not offered)";
          return match?.[1] ?? null;
        };
        const floored = await prune(actor);
        await deck.createEmbeddedDocuments("Card", [actionCardData(strike)]);
        const pruned = await prune(actor);
        /* The removal is the advancement's to finish, and it can land after `prune` returns: wait
         * for the card itself rather than reading the piles the moment the call comes back. */
        await LIVE.until(() => !allStacks(actor).some(stack => stack.cards.has(dealt.id)), { tries: 100 });
        const repair = await repairCharacter(actor);
        return [
          ["the extra home record does not let the floor go below its minimum", floored, false],
          ["the newly legal prune removes the dealt choice", pruned, true],
          ["and the dialog offered it once, by name", offered, choice.name],
          ["the spent choice is recorded", prunedNames(actor).includes(choice.name), true],
          /* Named rather than true or false: it failed once in a full run and passed alone, and
           * the stack still holding the card is the first thing a diagnosis needs. [2026-12-12] */
          ["the choice has no remaining card document",
            allStacks(actor).filter(stack => stack.cards.has(dealt.id))
              .map(stack => `${stack.name} (drawn ${stack.cards.get(dealt.id)?.drawn})`).join(", ") || "none", "none"],
          ["repair offers no replacement for a pruned menu choice", repair.cards.length, 0],
          ["only the legal prune opened a prompt", asks, 1]
        ];
      } finally {
        DialogV2.prompt = prompt;
        for (const stack of allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  await probe("advancement repairs a pending choice and preserves dealt Expertise", async () => {
    return page.evaluate(async () => {
      const { allStacks, deckOf, move, skillCardData } = await import("/systems/cardrpg/module/decks.mjs");
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const { repairCharacter, takeNode } = await import("/systems/cardrpg/module/graph.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Advancement");
      const { DialogV2 } = foundry.applications.api;
      const prompt = DialogV2.prompt;
      try {
        await buildCharacterDecks(actor);
        await actor.update({ "system.nodes": ["root", "strength", "shade", "shade.archer"] });
        const skill = deckOf(actor, "skill");
        const hand = deckOf(actor, "skillHand");
        const discard = deckOf(actor, "skillDiscard");
        const [card] = await skill.createEmbeddedDocuments("Card",
          [skillCardData({ name: "Probe Expertise", approach: "might", value: 1 })]);
        await move(skill, hand, [card.id]);
        DialogV2.prompt = async () => card.id;
        const drill = await takeNode(actor, "strength.drill");
        const raisedInHand = hand.cards.get(card.id)?.system.value;
        await move(hand, discard, [card.id]);
        await move(discard, skill, [card.id]);
        const raisedAtHome = skill.cards.get(card.id)?.system.value;

        await takeNode(actor, "shade.archer.held");
        DialogV2.prompt = async () => null;
        await takeNode(actor, "shade.repertoire");
        let asks = 0;
        DialogV2.prompt = async () => {
          asks++;
          return "Between the Plates";
        };
        await repairCharacter(actor);
        const again = await repairCharacter(actor);
        const action = deckOf(actor, "action");
        const copies = name => action.cards.filter(candidate => candidate.name === name).length;
        return [
          ["the drill node is accepted", drill, true],
          ["the dealt card shows the raise", raisedInHand, 2],
          ["the raise survives returning home", raisedAtHome, 2],
          ["a named card from the pool leaves a separate menu pending", asks, 1],
          ["repair keeps the original fixed reward", copies("At Full Draw"), 1],
          ["repair delivers the choice once", copies("Between the Plates"), 1],
          ["a second repair creates nothing", again.changed, 0]
        ];
      } finally {
        DialogV2.prompt = prompt;
        for (const stack of allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  await probe("advancement across GM and player clients", () => advancementAcrossClients(page));
  await probe("advancement across two sessions of the same GM", () => advancementAcrossClients(page, { sameGM: true }));

  await probe("recovering an interrupted advancement lock", async () => {
    return page.evaluate(async () => {
      const { allStacks } = await import("/systems/cardrpg/module/decks.mjs");
      const { repairCharacter } = await import("/systems/cardrpg/module/graph.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Advancement Lock");
      const { DialogV2 } = foundry.applications.api;
      const confirm = DialogV2.confirm;
      const lockId = "CardRPGAdvLock00";
      let copy;
      try {
        await actor.createEmbeddedDocuments("ActiveEffect", [{
          _id: lockId, name: "Interrupted advancement", disabled: true, showIcon: 0,
          flags: { cardrpg: { advancementLock: { token: "expired", expires: game.time.serverTime - 1 } } }
        }], { keepId: true });

        const blocked = await repairCharacter(actor);
        const retained = actor.effects.has(lockId);
        copy = await LIVE.copyActor(actor, "Probe Copy of Locked Character");
        const inherited = copy.effects.some(effect => effect.getFlag("cardrpg", "advancementLock"));

        DialogV2.confirm = async () => true;
        const cleared = await game.cardrpg.clearAdvancementLock(actor);
        return [
          ["repair leaves an expired lock for the GM to recover", blocked, null],
          ["a character's abandoned lock stays on its original actor", retained, true],
          ["a copied character starts without the old lock", inherited, false],
          ["GM confirmation clears an interrupted lock", cleared, true],
          ["the confirmed recovery releases the original actor", actor.effects.has(lockId), false]
        ];
      } finally {
        DialogV2.confirm = confirm;
        for (const candidate of [copy, actor].filter(Boolean)) {
          for (const stack of allStacks(candidate)) await stack.delete();
          await candidate.delete();
        }
      }
    });
  });

  /*
   * **The pictures are where the page looks for them.**  **[FIXED 2026-11-13]**
   *
   * A relative `url()` inside a **custom property** resolves against the stylesheet that consumes
   * the `var()`, not against the document -- so `systems/cardrpg/art/backs/action.webp` was asked
   * for as `systems/cardrpg/styles/systems/cardrpg/art/backs/action.webp` and every deck back in
   * the game 404'd. The path in the content was right, the file was there, the helper returned it
   * correctly, and nothing was wrong anywhere a reader of source would look.
   *
   * So this asks the browser what it computed, and then asks the server for it.
   */
  await probe("the art is where the page asks for it", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector(".cr-pile--faced", { timeout: 20000 });
    return page.evaluate(async () => {
      const faced = [...document.querySelectorAll(".cr-pile--faced")];
      const urls = faced.map(e => getComputedStyle(e).getPropertyValue("--cr-art").trim()
        .replace(/^url\(['"]?/, "").replace(/['"]?\)$/, ""));
      const codes = await Promise.all(urls.map(u =>
        fetch(u, { method: "HEAD" }).then(r => r.status).catch(() => 0)));
      return [
        ["the piles wear a back at all", faced.length > 0, true],
        ["every back is absolute from the server root",
          urls.filter(u => !u.startsWith("/")).join(" | ") || "all of them", "all of them"],
        ["every back names a real file", urls.every(u => /\.(webp|png|jpg|svg)$/.test(u)), true],
        ["and every one of them is served", [...new Set(codes)].join(","), "200"]
      ];
    });
  });

  /*
   * **And the cards wear theirs.**  **[FIXED 2026-11-13]**
   *
   * The starter deck was the one deck in `setup.mjs` that wrote its own card literal instead of
   * calling `actionCardData`, and that literal never carried the face's `img`. So the ten cards a
   * first session actually touches were the ten with no picture, in every world ever built, while
   * the files sat in `art/cards/starter/`. Both halves read correctly on their own: the builder
   * sets the art, the content names it, the files exist, and the deck that skipped the builder was
   * not visibly skipping anything.
   *
   * Setup is re-run here rather than trusted, because that is also the repair an existing world
   * needs: the signature moves with the fix, so a stack that is not mid-fight rebuilds itself.
   */
  await probe("the starter deck wears its pictures", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const setup = await import("/systems/cardrpg/module/setup.mjs");
      const content = await import("/systems/cardrpg/module/content.mjs");
      /* Everything back in the deck: `resyncPlan` holds a stack with a game in progress, which is
       * the right refusal and would make this probe measure nothing. */
      await LIVE.afterCombat(hero);
      const before = LIVE.deckOf(hero, "action");
      /*
       * **The plan is checked rather than inferred from the result.** A probe that only looked at
       * the cards afterwards reported `0 of 16` and said nothing about why -- and the reason was
       * that an earlier probe had left the stack a card short of the number it was built with, so
       * `resyncPlan` quite correctly refused to touch a game in progress. A repair that cannot run
       * is a different fault from a repair that runs and fails, and the harness has to tell them
       * apart or it sends you hunting the wrong one.
       */
      const want = JSON.stringify(content.WARRIOR_DECK.flatMap(d =>
        Array.from({ length: d.copies ?? 1 }, () => LIVE.actionCardData(d))));
      const plan = setup.resyncPlan({
        built: before.getFlag("cardrpg", "cardrpgBuilt"), want, held: before.cards.size
      });

      await game.cardrpg.createStarterContent();
      const deck = LIVE.deckOf(hero, "action");
      const cards = deck.cards.contents.filter(c => c.type === "action");
      const drawn = cards.filter(c => LIVE.artOf(c));
      return [
        ["the deck is in a state setup may repair",
          plan === "held" ? `held: ${before.cards.size} cards against a build of `
            + `${JSON.parse(before.getFlag("cardrpg", "cardrpgBuilt") ?? "[]").length}` : plan,
          plan === "unchanged" ? "unchanged" : "rebuild"],
        ["the deck holds its cards", cards.length > 0, true],
        ["every one of them has a picture", drawn.length, cards.length],
        ["and it is the one drawn for that card",
          cards.every(c => LIVE.artOf(c).includes("art/cards/starter/")), true]
      ];
    });
  });

  await probe("Shield Bash pushes into a snare without weapon damage", async () => {
    return page.evaluate(async () => {
      const { hero, copyActor, deckOf, available, until, resolveCondition } = LIVE;
      const { layGround } = await import("/systems/cardrpg/module/ground.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const deck = await game.packs.get("cardrpg.decks").getDocument("nfIAB5yBnWRwobEb");
      const bash = deck.cards.get("TWiADJgXqxstWImq").toObject();
      delete bash._id;
      delete bash._stats;
      const legacy = structuredClone(bash);
      legacy.system.text = "No damage: push 2 and step into the square it left.";
      delete legacy.system.primary[0].noDamage;

      const occupied = new Set(scene.tokens.map(token => `${token.x},${token.y}`));
      let lane;
      for (let y = 400; y < 1500 && !lane; y += grid) {
        for (let x = 400; x < 1500 && !lane; x += grid) {
          if ([0, 1, 2, 3].every(n => !occupied.has(`${x + n * grid},${y}`))) lane = { x, y };
        }
      }
      if (!lane) throw new Error("No free lane for Shield Bash");
      const attacker = await copyActor(hero, "Bash probe attacker");
      const target = await Actor.create({ name: "Bash probe target", type: "npc",
        system: { health: { value: 5, base: 5 } }, prototypeToken: { actorLink: true } });
      await attacker.createEmbeddedDocuments("Item", [contentDocument(contentEntry("item", "Longsword"),
        { equipped: true, equippedTo: "hands" })]);
      await target.update({ "system.health.value": target.system.health.max, "system.block": 2 });
      const { x, y } = lane;
      const [from, to] = await LIVE.createInOrder("actorId", scene, "Token", await Promise.all([
        attacker.getTokenDocument({ x, y }).then(t => t.toObject()),
        target.getTokenDocument({ x: x + grid, y }).then(t => t.toObject())
      ]));
      const position = () => scene.tokens.get(to.id).toObject().x;
      const [wall] = await scene.createEmbeddedDocuments("Wall", [{
        c: [x + 3 * grid, y, x + 3 * grid, y + grid]
      }]);
      const snare = contentEntry("item", "Snare Line").definition.triggers[0].step;
      const trap = await layGround(scene, { ...snare.ground, name: "Snare Line", radius: snare.area,
        facing: "n", origin: { x: x + 2.5 * grid, y: y + 1.5 * grid } });
      const health = target.system.health.value;
      const tray = game.cardrpg.openTray(attacker);
      const actions = tray.constructor.DEFAULT_OPTIONS.actions;
      const fate = deckOf(attacker, "fate");
      const hand = deckOf(attacker, "actionHand");
      const checks = [["the shipped card is a control Strike", bash.system.primary[0].noDamage, true]];
      try {
        if (!await until(() => from.object && to.object && wall.object && trap?.object)) {
          throw new Error("The bash lane did not draw");
        }
        from.object.control({ releaseOthers: true });
        to.object.setTarget(true, { releaseOthers: true });
        for (const [label, selected, data, distance] of [
          ["positive Fate", c => c.system.value === 2, legacy, 1],
          ["Critical", c => c.system.special === "crit", bash, 1],
          ["Miss", c => c.system.special === "miss", bash, 0]
        ]) {
          const chosen = available(fate).find(selected);
          await chosen.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
          const [card] = await hand.createEmbeddedDocuments("Card", [structuredClone(data)]);
          checks.push([label + " uses no damage after loading", card.system.primary[0].noDamage, true]);
          tray.staged = [{ cardId: card.id, half: "primary" }];
          let drawn;
          const hook = Hooks.on("cardrpgFateDrawn", e => { if (e.actor === attacker) drawn = e.used; });
          try { await actions.play.call(tray); } finally { Hooks.off("cardrpgFateDrawn", hook); }
          checks.push([label + " was drawn", !!drawn && selected(drawn), true]);
          checks.push([label + " pushed the expected distance", (position() - x) / grid - 1, distance]);
          checks.push([label + " left Health and Block alone", `${target.system.health.value}/${target.system.block}`,
            `${health}/2`]);
          if (data === legacy) {
            checks.push(["the pushed figure landed in and sprang the snare",
              await until(() => !scene.regions.has(trap.id)), true]);
          }
          await to.update({ x: x + grid }, { animate: false });
          await until(() => to.x === x + grid);
        }
        await resolveCondition(target, { step: { condition: "invisible", duration: 1 }, target });
        const [card] = await hand.createEmbeddedDocuments("Card", [structuredClone(bash)]);
        tray.staged = [{ cardId: card.id, half: "primary" }];
        await actions.play.call(tray);
        checks.push(["a rejected Strike never shoves", position(), x + grid]);
        return checks;
      } finally {
        to.object?.setTarget(false, { releaseOthers: false });
        await tray.close();
        if (scene.regions.has(trap?.id)) await trap.delete();
        await wall.delete();
        await scene.deleteEmbeddedDocuments("Token", [from.id, to.id]);
        const stacks = [...LIVE.allStacks(attacker), ...LIVE.allStacks(target)];
        await Actor.deleteDocuments([attacker.id, target.id]);
        await Cards.deleteDocuments([...new Set(stacks.map(stack => stack.id))]);
      }
    });
  });

  await probe("a player jams the patrol bell through the tray", async () => {
    const browser = page.context().browser();
    const context = await browser.newContext({ viewport: page.viewportSize() });
    let otherGM;
    let fixture;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const player = await User.create({ name: "Patrol Bell Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Patrol Bell Character", type: "character",
          ownership: { [player.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER } });
        await player.update({ character: actor.id });
        if (!await LIVE.until(() => !!actor.system.decks.actionHand)) throw new Error("No character hand");
        const hand = LIVE.deckOf(actor, "actionHand");
        const make = name => LIVE.actionCardData(LIVE.content.WARRIOR_DECK.find(card => card.name === name));
        const [moveCard, useCard] = await LIVE.createInOrder("name", hand, "Card", [make("Advance"), make("Second Wind")]);
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        const [potion] = await actor.createEmbeddedDocuments("Item", [contentDocument(contentEntry("item", "Healing Potion"),
          { equipped: true, equippedTo: "belt" })]);
        const first = 12 * size;
        const second = 17 * size;
        const y = 12 * size;
        const [token] = await scene.createEmbeddedDocuments("Token", [
          (await actor.getTokenDocument({ x: first - 2 * size, y, actorLink: true })).toObject()
        ]);
        const [region] = await scene.createEmbeddedDocuments("Region", [{ name: "Patrol bell", shapes:
          [first, second].map(x => ({ type: "rectangle", x, y, width: size, height: size })) }]);
        await game.cardrpg.sceneUse.configure(region, { used: "Jammed", closed: "Rung" });
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [{
          actorId: actor.id, tokenId: token.id, sceneId: scene.id, initiative: 20
        }]);
        await combat.startCombat();
        await combat.activate();
        return { actorId: actor.id, userId: player.id, sceneId: scene.id,
          tokenId: token.id, regionId: region.id, combatId: combat.id,
          first, second, moveId: moveCard.id, useId: useCard.id, potionId: potion.id };
      });

      const playerPage = await context.newPage();
      await join(playerPage, fixture.userId);
      await playerPage.waitForFunction(f => game.user.id === f.userId && canvas.ready
        && canvas.scene?.id === f.sceneId && game.combat?.combatant?.tokenId === f.tokenId, fixture);

      // The active GM can have two tabs, so the server must grant only one receipt and payment.
      otherGM = await browser.newContext({ storageState: await page.context().storageState() });
      const gmPage = await otherGM.newPage();
      await gmPage.goto(`http://localhost:${PORT}/game`, { waitUntil: "domcontentloaded" });
      await waitForGame(gmPage);
      await gmPage.waitForFunction(id => game.user.isGM && game.combat?.id === id, fixture.combatId);

      const far = await playerPage.evaluate(async f => {
        const region = canvas.scene.regions.get(f.regionId);
        const reply = await game.users.activeGM.query("cardrpg.sceneUse", {
          id: foundry.utils.randomID(), sceneId: f.sceneId, regionId: f.regionId,
          revision: region.getFlag("cardrpg", "sceneUse").revision, tokenId: f.tokenId,
          cardId: f.useId, half: "secondary", combatId: f.combatId,
          turn: `${game.combat.round}:${game.combat.turn}`
        });
        const actor = game.actors.get(f.actorId);
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        tray.staged = [{ cardId: f.moveId, half: "primary" }, { cardId: f.useId, half: "secondary" }];
        await tray.render();
        return { reply, stamina: actor.system.stamina.value };
      }, fixture);
      await playerPage.evaluate(f => canvas.scene.tokens.get(f.tokenId).update({ x: f.first }, { animate: false }), fixture);
      const button = playerPage.locator(`button[data-scene-use="${fixture.regionId}"]:enabled`);
      await button.click();
      await page.waitForFunction(f => {
        const actor = game.actors.get(f.actorId);
        return canvas.scene.regions.get(f.regionId).behaviors.some(b => b.getFlag("cardrpg", "sceneUseReceipt")?.finished)
          && actor.system.stamina.value === f.stamina - 2;
      }, { ...fixture, stamina: far.stamina });
      await playerPage.getByText("Patrol bell · Jammed", { exact: true }).waitFor();
      const first = await page.evaluate(async f => {
        const region = canvas.scene.regions.get(f.regionId);
        const actor = game.actors.get(f.actorId);
        const discard = LIVE.deckOf(actor, "actionDiscard");
        const paid = [f.moveId, f.useId].filter(id => discard.cards.has(id)).length;
        const closed = await game.cardrpg.sceneUse.close(region);
        const receipts = region.behaviors.size;
        await game.cardrpg.sceneUse.reset(region);
        await game.combat.nextRound();
        const hand = LIVE.deckOf(actor, "actionHand");
        const [a, b] = await LIVE.createInOrder("name", hand, "Card", ["Quick Hands", "Second Wind"]
          .map(name => LIVE.actionCardData(LIVE.content.WARRIOR_DECK.find(card => card.name === name))));
        return { paid, closed, receipts, keptPotion: actor.items.has(f.potionId),
          ids: [a.id, b.id], stamina: actor.system.stamina.value,
          round: game.combat.round, revision: region.getFlag("cardrpg", "sceneUse").revision };
      }, fixture);

      await playerPage.waitForFunction(({ f, first }) => {
        const actor = game.actors.get(f.actorId);
        const hand = game.cards.get(actor.system.decks.actionHand);
        const region = canvas.scene.regions.get(f.regionId);
        return game.combat.round === first.round && first.ids.every(id => hand.cards.has(id))
          && region.getFlag("cardrpg", "sceneUse").revision === first.revision && !region.behaviors.size;
      }, { f: fixture, first });
      const race = await playerPage.evaluate(async ({ f, first }) => {
        const token = canvas.scene.tokens.get(f.tokenId);
        await token.update({ x: f.second }, { animate: false });
        const region = canvas.scene.regions.get(f.regionId);
        const { playSceneUse } = await import("/systems/cardrpg/module/scene-use.mjs");
        const actor = game.actors.get(f.actorId);
        return Promise.all(first.ids.map((cardId, i) =>
          playSceneUse(actor, region.id, { cardId, half: i ? "secondary" : "primary" })));
      }, { f: fixture, first });
      const last = await page.evaluate(async ({ f, first }) => {
        const actor = game.actors.get(f.actorId);
        const region = canvas.scene.regions.get(f.regionId);
        const discard = LIVE.deckOf(actor, "actionDiscard");
        const paid = first.ids.filter(id => discard.cards.has(id)).length;
        const stamina = actor.system.stamina.value;
        const receipts = region.behaviors.size;
        /*
         * **Wait for this tab to see the ring finished.**  **[FOUND 2026-12-12]** The winning Use
         * was recorded by whichever GM tab answered the query, and a reset refuses while the
         * receipt still reads unfinished -- correctly, since a half-finished Use is not one to
         * wipe. Read straight after the race, this tab sometimes still held the unfinished copy,
         * the reset refused, and the close that follows found a receipt and refused too.
         */
        await LIVE.until(() => region.behaviors.get("CardRPGUseDone00")
          ?.getFlag("cardrpg", "sceneUseReceipt")?.finished === true, { tries: 200 });
        await game.cardrpg.sceneUse.reset(region);
        const closed = await game.cardrpg.sceneUse.close(region);
        return { paid, stamina, receipts, closed };
      }, { f: fixture, first });
      const afterRing = await playerPage.evaluate(async ({ f, first, race }) => {
        const { playSceneUse } = await import("/systems/cardrpg/module/scene-use.mjs");
        const i = race[0] ? 1 : 0;
        return playSceneUse(game.actors.get(f.actorId), f.regionId,
          { cardId: first.ids[i], half: i ? "secondary" : "primary" });
      }, { f: fixture, first, race });
      return [
        ["the GM refuses a request outside the access region", far.reply, false],
        ["the player plays the Move and Use halves through the tray", first.paid, 2],
        ["scene Use leaves the equipped potion in the belt", first.keptPotion, true],
        ["the bell has one receipt across both GM tabs", first.receipts, 1],
        ["the jammed bell cannot ring", first.closed, false],
        ["one simultaneous request wins at the other access point", race.filter(Boolean).length, 1],
        ["only the winning card is spent", last.paid, 1],
        ["the single Use costs one Stamina", last.stamina, first.stamina - 1],
        ["the shared outcome is recorded once", last.receipts, 1],
        ["the GM can record the bell ringing after reset", last.closed, true],
        ["a rung bell refuses a late jam", afterRing, false]
      ];
    } finally {
      await otherGM?.close();
      await context.close();
      if (fixture) await page.evaluate(async f => {
        const actor = game.actors.get(f.actorId);
        const stacks = LIVE.allStacks(actor);
        await game.combats.get(f.combatId)?.delete();
        await LIVE.until(() => !LIVE.deckOf(actor, "actionHand")?.cards.size);
        const scene = game.scenes.get(f.sceneId);
        await scene.tokens.get(f.tokenId)?.delete();
        await scene.regions.get(f.regionId)?.delete();
        await actor.delete();
        await Cards.deleteDocuments(stacks.map(stack => stack.id));
        await game.users.get(f.userId)?.delete();
      }, fixture);
    }
  });

  await probe("Marked Arrowhead sets up selective Overwatch through the player tray", async () => {
    const context = await page.context().browser().newContext({ viewport: page.viewportSize() });
    let fixture;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const player = await User.create({ name: "Overwatch Player", role: CONST.USER_ROLES.PLAYER });
        const actor = await Actor.create({ name: "Overwatch Archer", type: "character",
          ownership: { [player.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER } });
        await player.update({ character: actor.id });
        const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
        await buildCharacterDecks(actor);
        const decoy = await Actor.create({ name: "Unmarked Decoy", type: "npc",
          system: { health: { value: 10, base: 10 } } });
        const quarry = await Actor.create({ name: "Marked Quarry", type: "npc",
          system: { health: { value: 10, base: 10 } } });
        const positions = [[actor, 12, 12, 90], [decoy, 15, 8, 0], [quarry, 16, 8, 0]];
        const data = await Promise.all(positions.map(async ([who, x, y, rotation]) =>
          (await who.getTokenDocument({ x: x * size, y: y * size, rotation, actorLink: true })).toObject()));
        const [archer, first, second] = await LIVE.createInOrder("actorId", scene, "Token", data);
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        const itemData = (name, slot) => contentDocument(contentEntry("item", name),
          { equipped: true, equippedTo: slot });
        const oldArrowhead = itemData("Marked Arrowhead", "belt");
        delete oldArrowhead.system.active.opening;
        const [arrowhead] = await LIVE.createInOrder("name", actor, "Item", [oldArrowhead, itemData("Shortbow", "hands")]);
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [archer, first, second].map((token, i) => ({
          actorId: token.actor.id, tokenId: token.id, sceneId: scene.id, initiative: 30 - i
        })));
        await combat.startCombat();
        await combat.activate();
        if (!await LIVE.until(() => actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`)) {
          throw new Error("The archer's first turn did not begin");
        }
        const hand = LIVE.deckOf(actor, "actionHand");
        await hand.deleteEmbeddedDocuments("Card", hand.cards.map(card => card.id));
        const [watch] = await hand.createEmbeddedDocuments("Card", [
          LIVE.actionCardData(LIVE.content.SHADE_POOL.find(card => card.name === "Watch the Mark"))
        ]);
        return { sceneId: scene.id, combatId: combat.id, userId: player.id, actorId: actor.id,
          actorIds: [actor.id, decoy.id, quarry.id], tokenIds: [archer.id, first.id, second.id],
          itemId: arrowhead.id, watchId: watch.id, stamina: actor.system.stamina.value, size };
      });

      const playerPage = await context.newPage();
      await join(playerPage, fixture.userId);
      await playerPage.waitForFunction(f => game.user.id === f.userId && canvas.ready
        && canvas.scene?.id === f.sceneId && canvas.tokens.get(f.tokenIds[2]), fixture);
      const opening = await playerPage.evaluate(async f => {
        const actor = game.actors.get(f.actorId);
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        tray.openPiles.add("items");
        canvas.tokens.get(f.tokenIds[0]).setTarget(true, { releaseOthers: true });
        await tray.render();
        return actor.items.get(f.itemId).system.active.opening;
      }, fixture);
      const button = playerPage.locator(`button[data-action="drainOpening"][data-slate-id="${fixture.itemId}"]`);
      await button.click();
      await playerPage.getByText("Select one visible enemy on your level and make sure your own token is on the scene.",
        { exact: true }).waitFor();
      await page.evaluate(f => canvas.scene.tokens.get(f.tokenIds[1]).update({ y: 12 * f.size },
        { animate: false }), fixture);
      await playerPage.evaluate(f => canvas.tokens.get(f.tokenIds[2]).setTarget(true, { releaseOthers: true }), fixture);
      await button.click();
      await button.filter({ hasText: "Drained" }).waitFor();
      const setup = await page.evaluate(async f => {
        const actor = game.actors.get(f.actorId);
        const decoy = canvas.scene.tokens.get(f.tokenIds[1]).actor;
        const quarry = canvas.scene.tokens.get(f.tokenIds[2]).actor;
        const hand = LIVE.deckOf(actor, "actionHand");
        const mark = who => who.system.activeConditions.find(condition => condition.key === "marked")?.duration ?? 0;
        const result = { decoyHealth: decoy.system.health.value, decoyMark: mark(decoy), quarryMark: mark(quarry),
          stamina: actor.system.stamina.value, held: hand.cards.has(f.watchId) };
        const [ordinary] = await hand.createEmbeddedDocuments("Card", [
          { ...LIVE.actionCardData(LIVE.content.SHADE_POOL.find(card => card.name === "At Full Draw")), sort: -100 }
        ]);
        return { ...result, ordinaryId: ordinary.id };
      }, fixture);
      const shot = await page.evaluate(async ({ f, setup }) => {
        const actor = game.actors.get(f.actorId);
        const quarry = canvas.scene.tokens.get(f.tokenIds[2]);
        const hand = LIVE.deckOf(actor, "actionHand");
        const discard = LIVE.deckOf(actor, "actionDiscard");
        await quarry.update({ y: 12 * f.size }, { animate: false });
        if (!await LIVE.until(() => discard.cards.has(f.watchId))) throw new Error("No selective shot on arrival");
        /* Every Overwatch card fires now (2026-12-11), so the ordinary one follows the selective
         * one, and combat is not ended until both have landed. */
        if (!await LIVE.until(() => discard.cards.has(setup.ordinaryId))) throw new Error("No ordinary shot after it");
        if (!await LIVE.until(() => quarry.actor.system.health.value === 6)) throw new Error("The shots dealt no damage");
        const result = { stamina: actor.system.stamina.value, ordinary: hand.cards.has(setup.ordinaryId),
          health: quarry.actor.system.health.value };
        await game.combats.get(f.combatId).delete();
        const recharged = await LIVE.until(() => !actor.items.get(f.itemId).system.drained);
        return { ...result, recharged };
      }, { f: fixture, setup });
      return [
        ["an existing Arrowhead gains its opening in Foundry", opening, "marked"],
        ["the unmarked decoy takes no damage", setup.decoyHealth, 10],
        ["only the selected enemy gains Marked", `${setup.decoyMark},${setup.quarryMark}`, "0,1"],
        ["marking the enemy keeps the card in hand", setup.held, true],
        ["the decoy and the item spend no Stamina", setup.stamina, fixture.stamina],
        ["each shot spends one Stamina automatically", shot.stamina, fixture.stamina - 2],
        ["each arrow hits with the bow's damage", shot.health, 6],
        ["the ordinary Overwatch fires as well, and stacks", shot.ordinary, false],
        ["the Arrowhead recharges when combat ends", shot.recharged, true]
      ];
    } finally {
      await context.close();
      if (fixture) await page.evaluate(async f => {
        const stacks = f.actorIds.flatMap(id => LIVE.allStacks(game.actors.get(id))).map(stack => stack.id);
        await game.combats.get(f.combatId)?.delete();
        await game.scenes.get(f.sceneId).deleteEmbeddedDocuments("Token", f.tokenIds);
        await Actor.deleteDocuments(f.actorIds);
        if (stacks.length) await Cards.deleteDocuments([...new Set(stacks)]);
        await game.users.get(f.userId)?.delete();
      }, fixture);
    }
  });

  await probe("a patrol runner rings only after surviving arrival", async () => {
    const otherGM = await page.context().browser().newContext({
      storageState: await page.context().storageState()
    });
    try {
      const tab = await otherGM.newPage();
      await tab.goto(`http://localhost:${PORT}/game`, { waitUntil: "domcontentloaded" });
      await waitForGame(tab);
      await tab.waitForFunction(() => game.user.isGM && canvas.ready);
      return await page.evaluate(async () => {
        const { layGround } = await import("/systems/cardrpg/module/ground.mjs");
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const y = 16 * size;
        const x = 14 * size;
        const brake = { x: x - 4 * size, y: y - 2 * size };
        const signal = { x, y };
        const primaryStart = { x: x - size, y };
        const backupStart = { x: x - 2 * size, y };
        const create = async name => Actor.create({ name, type: "npc", system: {
          health: { value: 2, base: 2 }, passives: { agility: 2, shadow: 2 }
        } });
        const primary = await create("Probe Watcher");
        const backup = await create("Probe Flat Bug");
        const data = await Promise.all([[primary, primaryStart], [backup, backupStart]]
          .map(async ([actor, at]) => (await actor.getTokenDocument({ ...at, actorLink: true })).toObject()));
        const [watcher, bug] = await LIVE.createInOrder("actorId", scene, "Token", data);
        const [bell] = await scene.createEmbeddedDocuments("Region", [{ name: "Runner probe bell", shapes:
          [brake, signal].map(at => ({ type: "rectangle", ...at, width: size, height: size })) }]);
        await game.cardrpg.sceneUse.configure(bell, { used: "Jammed", closed: "Rung",
          runner: { tokens: [watcher.id, bug.id], square: signal } });
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [[watcher, 20], [bug, 10]].map(([token, initiative]) => ({
          actorId: token.actorId, tokenId: token.id, sceneId: scene.id, initiative
        })));
        const go = (token, at) => token.update(at, { animate: false });
        const state = () => bell.behaviors.find(b => b.getFlag("cardrpg", "sceneUseReceipt"))
          ?.getFlag("cardrpg", "sceneUseReceipt")?.state ?? "ready";
        const waitForTurn = async token => {
          if (!await LIVE.until(() => combat.combatant?.tokenId === token.id
            && combat.getFlag("cardrpg", "turnDone") === `${combat.round}:${combat.turn}`)) {
            throw new Error(`Expected ${token.name}, got ${combat.combatant?.name} at ${combat.round}:${combat.turn}`
              + ` with turnDone ${combat.getFlag("cardrpg", "turnDone")}`);
          }
        };
        const advance = async token => {
          await combat.nextTurn();
          await waitForTurn(token);
        };
        const rungBy = actor => game.messages.some(message => message.speaker.actor === actor.id
          && message.content.includes("Runner probe bell") && message.content.includes("Rung"));
        const checks = [];
        try {
          await combat.startCombat();
          await combat.activate();
          await waitForTurn(watcher);
          await go(bug, signal);
          await advance(bug);
          await go(bug, backupStart);
          checks.push(["the backup cannot ring while the Watcher is standing", state(), "ready"]);
          await go(watcher, signal);
          await new Promise(resolve => setTimeout(resolve, 200));
          checks.push(["the Watcher cannot ring on another creature's turn", state(), "ready"]);
          await advance(watcher);
          checks.push(["a Watcher already at the bell rings at the start of its own turn",
            await LIVE.until(() => state() === "closed" && rungBy(primary)), true]);
          await game.cardrpg.sceneUse.reset(bell);

          await go(watcher, brake);
          await new Promise(resolve => setTimeout(resolve, 200));
          checks.push(["the runner cannot ring at the brake pin", state(), "ready"]);
          await go(watcher, signal);
          checks.push(["the Watcher rings when it reaches the bell on its turn",
            await LIVE.until(() => state() === "closed" && rungBy(primary)), true]);

          await game.cardrpg.sceneUse.reset(bell);
          await go(watcher, primaryStart);
          const fate = LIVE.deckOf(primary, "fate");
          const miss = LIVE.available(fate).find(card => card.system.special === "miss");
          await miss.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
          const trap = await layGround(scene, {
            name: "Bell arrival trap", shape: "underfoot", effects: ["trap"], catches: "grappled",
            damage: 9, origin: { x: x + size / 2, y: y + size / 2 }
          });
          await go(watcher, signal);
          checks.push(["the arrival trap springs and drops the Watcher",
            await LIVE.until(() => !scene.regions.has(trap.id) && primary.system.health.value === 0), true]);
          checks.push(["a runner dropped on arrival never rings", state(), "ready"]);
          const trapPosts = game.messages.filter(message => message.speaker.actor === primary.id
            && message.content.includes("walks into")).length;
          checks.push(["two GM tabs resolve the arriving runner's trap once", trapPosts, 1]);

          if (combat.combatant?.tokenId !== bug.id) await advance(bug);
          await go(bug, signal);
          checks.push(["the Flat Bug can ring once the Watcher has dropped",
            await LIVE.until(() => state() === "closed" && rungBy(backup)), true]);
          checks.push(["the automatic ring has one shared outcome", bell.behaviors.size, 1]);
          return checks;
        } finally {
          await combat.delete();
          const stacks = [...LIVE.allStacks(primary), ...LIVE.allStacks(backup)];
          await scene.deleteEmbeddedDocuments("Token", [watcher.id, bug.id]);
          await bell.delete();
          await Actor.deleteDocuments([primary.id, backup.id]);
          await Cards.deleteDocuments([...new Set(stacks.map(stack => stack.id))]);
        }
      });
    } finally { await otherGM.close(); }
  });

  await probe("the Third Landing builder produces a playable scene", async () => {
    return page.evaluate(async () => {
      const { clearGround, groundAt } = await import("/systems/cardrpg/module/ground.mjs");
      const previous = canvas.scene;
      const activeId = game.scenes.active?.id;
      const setup = LIVE.hero;
      const payoff = await LIVE.copyActor(setup, "Third Landing setup probe partner");
      const characters = [setup, payoff];
      const health = setup.system.health.value;
      const decks = JSON.stringify(setup.system.decks);
      const scenes = [];
      try {
        const standard = await game.cardrpg.buildThirdLanding({ characters });
        scenes.push(standard);
        const control = await game.cardrpg.buildThirdLanding({ characters, control: true });
        scenes.push(control);
        const withoutView = canvas.scene.id === previous.id && game.scenes.active?.id === activeId;
        const square = (scene, { x, y }) => {
          const { sceneX, sceneY } = scene.dimensions;
          return String.fromCharCode(65 + (x - sceneX) / scene.grid.size) + (1 + (y - sceneY) / scene.grid.size);
        };
        const starts = scene => characters.map(actor => square(scene, scene.tokens.find(t => t.actorId === actor.id))).join(", ");
        const { sceneX: x, sceneY: y, size } = control.dimensions;
        const at = (col, row) => ({ x: x + col * size, y: y + row * size });
        const bells = [...control.regions].filter(region => region.getFlag("cardrpg", "thirdLandingBell"));
        const bell = bells[0].getFlag("cardrpg", "sceneUse");
        const [watcher, bug] = bell.runner.tokens.map(id => control.tokens.get(id));
        const rubble = control.regions.getName("Loose rubble");
        const keeper = control.tokens.find(token => token.actorId === payoff.id);
        await control.view();
        if (!await LIVE.until(() => canvas.ready && canvas.scene.id === control.id && watcher.object && keeper.object)) {
          throw new Error("The generated Third Landing canvas did not draw");
        }
        const condition = point => [...groundAt(control, { x: point.x + 50, y: point.y + 50 }).effects].join(", ");
        const shove = await LIVE.forceMove(keeper.actor, watcher.actor, 2, { from: keeper, token: watcher });
        await clearGround(control);
        return [
          ["building scenes leaves the active and viewed scene alone", withoutView, true],
          ["replays create separate named scenes", control.id !== standard.id && control.name !== standard.name, true],
          ["the scene has a 14 by 5 square grid", `${control.width / size} by ${control.height / size}`, "14 by 5"],
          ["the comparison starts the party at B3 and C4", starts(standard), "B3, C4"],
          ["the control trial starts the party at C4 and D2", starts(control), "C4, D2"],
          ["both party tokens link to the original sheets", control.tokens.filter(t => t.actorLink).length, 2],
          ["the actor's Health and deck links stay intact",
            setup.system.health.value === health && JSON.stringify(setup.system.decks) === decks, true],
          ["both runners use separate token Health", !watcher.actorLink && !bug.actorLink, true],
          ["the stock Watcher and Flat Bug have their authored speeds", `${watcher.actor.system.speed}/${bug.actor.system.speed}`, "7/3"],
          ["the two NPCs carry their authored token art", [watcher, bug].every(t => t.texture.src.includes("art/tokens/")), true],
          ["the bell is set once and uses the stated signal square", `${bells.length}/${square(control, bell.runner.square)}`, "1/M3"],
          ["both runners start at their marked squares", standard.regions.getName("Patrol bell")
            .getFlag("cardrpg", "sceneUse").runner.tokens.map(id => square(standard, standard.tokens.get(id))).join(", "), "D3, F3"],
          ["both ledge squares give high ground", `${condition(at(5, 1))}/${condition(at(6, 1))}`, "high/high"],
          ["the rubble doubles the native ruler cost", rubble.behaviors.contents[0]?.system.difficulties.walk, 2],
          ["the wall at D5 stops the control-trial shove at D4", `${shove.moved}/${shove.why}/${square(control, watcher.toObject())}`, "1/a wall/D4"],
          ["ending combat keeps both terrain regions and the bell", control.regions.size, 3],
          ["the GM sees the map labels in the drawing layer", canvas.drawings.placeables.some(d => d.document.text === "Brake pin"), true],
          ["reviewing the map leaves the players' active scene in place", game.scenes.active?.id, activeId]
        ];
      } finally {
        if (canvas.scene?.id !== previous.id) await previous.view();
        await Scene.deleteDocuments(scenes.map(scene => scene.id));
        const stacks = LIVE.allStacks(payoff);
        await payoff.delete();
        await Cards.deleteDocuments(stacks.map(stack => stack.id));
      }
    });
  });

  /*
   * **The compendium macro, run the way a GM runs it.**  **[ADDED 2026-12-11]** The macro is one
   * line calling `openThirdLanding`, so what is tested here is that the line is in the pack, that
   * it opens the dialog, and that the dialog's two roads each build a map -- chosen with real menu
   * picks and a real click, because a form that reads a field by the wrong name builds nothing.
   */
  await probe("the Third Landing macro builds a map from its dialog", async () => {
    const start = () => page.evaluate(async () => {
      const pack = game.packs.get("cardrpg.macros");
      const macro = (await pack.getDocuments()).find(m => m.name === "The Third Landing");
      LIVE.macroRun = { before: new Set(game.scenes.map(s => s.id)), previous: canvas.scene.id,
        active: game.scenes.active?.id };
      if (!macro) return { found: false };
      const img = await fetch(macro.img).then(r => r.ok, () => false);
      macro.execute();
      return { found: true, command: macro.command, type: macro.type, img };
    });
    const dialog = page.locator(".application.dialog", { hasText: "Build two trial characters" });
    const built = () => page.evaluate(async () => {
      const { until } = LIVE;
      const { before, previous, active } = LIVE.macroRun;
      const fresh = () => game.scenes.filter(s => !before.has(s.id));
      await until(() => fresh().length && canvas.ready && canvas.scene.id === fresh()[0].id);
      const scene = fresh()[0];
      const bell = scene?.regions.find(r => r.getFlag("cardrpg", "thirdLandingBell"))?.getFlag("cardrpg", "sceneUse");
      const party = scene?.tokens.filter(t => t.actorLink).map(t => t.actor) ?? [];
      return { id: scene?.id, name: scene?.name, viewed: canvas.scene.id === scene?.id,
        activeKept: game.scenes.active?.id === active, previous,
        runners: bell?.runner?.tokens.length ?? 0, party: party.map(a => a.id),
        partyNames: party.map(a => a.name), mark: party.some(a => a.items.getName("The Mark of Things to Come")) };
    });
    const cleanup = (result, { deleteParty }) => page.evaluate(async ({ result, deleteParty }) => {
      await game.scenes.get(result.previous)?.view();
      await game.scenes.get(result.id)?.delete();
      if (deleteParty) {
        const actors = result.party.map(id => game.actors.get(id)).filter(Boolean);
        const stacks = actors.flatMap(actor => LIVE.allStacks(actor).map(stack => stack.id));
        await Actor.deleteDocuments(actors.map(a => a.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
      }
    }, { result, deleteParty });

    const macro = await start();
    if (!macro.found) return [["the Macros compendium holds The Third Landing", false, true]];
    await dialog.waitFor();
    const trials = await dialog.locator('select[name="trial"] option').count();
    await dialog.locator('select[name="trial"]').selectOption("read-save");
    await dialog.getByRole("button", { name: "Build the map" }).click();
    const trial = await built();
    await cleanup(trial, { deleteParty: true });

    await start();
    await dialog.waitFor();
    const heroId = await page.evaluate(() => LIVE.hero.id);
    await dialog.locator('input[name="party"][value="world"]').check();
    await dialog.locator('select[name="first"]').selectOption(heroId);
    await dialog.getByRole("button", { name: "Build the map" }).click();
    const world = await built();
    await cleanup(world, { deleteParty: false });

    return [
      ["the Macros compendium holds The Third Landing", macro.found, true],
      ["it is a script that calls the system", `${macro.type}/${macro.command}`, "script/game.cardrpg.openThirdLanding();"],
      ["and its icon loads", macro.img, true],
      ["the dialog offers every trial", trials, 12],
      ["a trial run builds a scene and opens it for the GM", `${/^The Third Landing/.test(trial.name)}/${trial.viewed}`, "true/true"],
      ["without changing the players' active scene", trial.activeKept, true],
      ["with both runners on the bell", trial.runners, 2],
      ["and the chosen trial's two characters", `${trial.party.length}/${trial.mark}`, "2/true"],
      ["a world-character run places the chosen character", world.party.join(), heroId],
      ["and builds the bell too", world.runners, 2]
    ];
  });

  await probe("the Third Landing trials prepare both character sheets", async () => {
    return page.evaluate(async () => {
      const players = await User.createDocuments(["Trial Setup Player", "Trial Payoff Player"]
        .map(name => ({ name, role: CONST.USER_ROLES.PLAYER })));
      const scenes = [];
      const actors = [];
      const checks = [];
      const { deckOf, allStacks, available } = LIVE;
      const names = (actor, pile) => deckOf(actor, pile).cards.map(card => card.name).sort().join("|");
      const casterHand = "Back Away|Back Away|Open the Book|The Second Breath|Wand Work";
      try {
        for (const [trial, spell, slots, weapon, payoffHand] of [
          ["faith-strength", "Name the Guilty", 1, "Longsword", "Advance|Advance|Follow the Verdict|Second Wind|Strike"],
          ["guard", "Name the Guilty", 1, "Longsword", "Advance|Advance|Follow the Verdict|Second Wind|Take the Blow"],
          ["mind-shade", "The Mark of Things to Come", 2, "Shortbow", ""],
          ["control", "Name the Guilty", 1, "Longsword", "Advance|Advance|Follow the Verdict|Second Wind|Shield Bash"],
          ["fire", "Scorch", 2, "Longsword", "Advance|Advance|Second Wind|Shield Bash|Strike"]
        ]) {
          const fixedHand = trial !== "mind-shade";
          const scene = await game.cardrpg.buildThirdLandingTrial({ trial, players, fixedHand });
          scenes.push(scene);
          const [setup, payoff] = players.map(player => scene.tokens.find(token => token.actorLink
            && token.actor.testUserPermission(player, "OWNER")).actor);
          actors.push(setup, payoff);
          const total = actor => available(deckOf(actor, "action")).length + deckOf(actor, "actionHand").cards.size;
          const fire = trial === "fire";
          const payoffCard = deckOf(payoff, "action").cards.getName(
            fire ? "Shield Bash" : trial === "mind-shade" ? "Take the Shot" : "Follow the Verdict");
          checks.push(
            [trial + " gives the setup character their deck", total(setup),
              trial === "mind-shade" ? 16 : 12],
            [trial + " gives the payoff character sixteen cards", total(payoff), 16],
            [trial + " sets the caster hand", names(setup, "actionHand"), fixedHand ? casterHand : ""],
            [trial + " sets the payoff hand", names(payoff, "actionHand"), payoffHand],
            [trial + " carries the matching payoff",
              fire ? payoffCard?.system.primary[0].shove : payoffCard?.system.primary[0].when.needs,
              fire ? 2 : trial === "mind-shade" ? "marked" : "judged"],
            [trial + " prepares the correct spell and slots", `${setup.items.getName(spell).system.prepared}/${setup.system.spellSlots.max}`,
              `true/${slots}`],
            [trial + " equips the setup tool and payoff weapon",
              `${setup.items.getName(fire ? "Striker Pot" : "Snare Line").system.equippedTo}/${payoff.items.getName(weapon).system.equippedTo}`,
              "belt/hands"],
            [trial + " builds exactly ten private stacks for each owner", [setup, payoff].every((actor, index) => {
              const personal = game.cards.filter(stack => stack.getFlag("cardrpg", "cardrpgContent")?.startsWith(`character.${actor.id}.`));
              return personal.length === 10 && allStacks(actor).length === 10
                && personal.every(stack => stack.testUserPermission(players[index], "OWNER")
                  && !stack.testUserPermission(players[1 - index], "OBSERVER"));
            }), true]
          );
          if (trial === "guard") {
            const reaction = deckOf(payoff, "actionHand").cards.getName("Take the Blow").system.reactionWhen;
            checks.push(["the guard trial preserves the Judged reduction", `${reaction.needs}/${reaction.reduce}`, "judged/1"]);
          }
          if (fire) {
            const smoke = setup.items.getName("Smoke in the Lungs").system;
            const scorch = setup.items.getName("Scorch").system;
            checks.push(["the fire trial prepares both Burning payoffs",
              `${scorch.effect.doubleWhen}/${smoke.prepared}/${smoke.effect.when.needs}/${smoke.effect.when.dc}`,
              "burning/true/burning/7"]);
            const legacy = setup.items.getName("Scorch").toObject();
            delete legacy._id;
            delete legacy.system.effect.doubleWhen;
            legacy.system.description = "<p>Carries no combo clause at all, and is still the proof.</p>";
            const [migrated] = await setup.createEmbeddedDocuments("Item", [legacy]);
            checks.push(["a previously prepared Scorch keeps its preparation and gains the payoff",
              `${migrated.system.prepared}/${migrated.system.effect.doubleWhen}`, "true/burning"]);
          }
          if (!fixedHand) {
            for (const actor of [setup, payoff]) await LIVE.refill(actor);
            checks.push(["a shuffled replay deals five per hand through normal refill",
              `${deckOf(setup, "actionHand").cards.size}/${deckOf(payoff, "actionHand").cards.size}`, "5/5"]);
          }
        }
        return checks;
      } finally {
        const ids = actors.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await Scene.deleteDocuments(scenes.map(scene => scene.id));
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments(ids);
        await User.deleteDocuments(players.map(player => player.id));
      }
    });
  });

  await probe("the Third Landing support trial passes the bomb and reaches the brake", async () => {
    const browser = page.context().browser();
    const contexts = await Promise.all([0, 1].map(() => browser.newContext({ viewport: page.viewportSize() })));
    let fixture;
    try {
      fixture = await page.evaluate(async () => {
        const previous = game.scenes.active?.id ?? canvas.scene.id;
        const users = await User.createDocuments(["Third Landing Shade Player", "Third Landing Strength Player"]
          .map(name => ({ name, role: CONST.USER_ROLES.PLAYER })));
        const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "support", players: users });
        const party = users.map(user => scene.tokens.find(token => token.actorLink
          && token.actor.testUserPermission(user, "OWNER")));
        const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
        const bug = scene.tokens.find(token => token.actor.system.kind === "flat-bug");
        await Promise.all(users.map((user, i) => user.update({ character: party[i].actor.id })));
        await scene.activate();
        await scene.view();
        if (!await LIVE.until(() => canvas.ready && canvas.scene.id === scene.id && party.every(token => token.object))) {
          throw new Error("The generated support trial did not draw");
        }
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [...party, watcher, bug].map((token, i) => ({
          sceneId: scene.id, tokenId: token.id, actorId: token.actor.id, initiative: 30 - i
        })));
        await combat.startCombat();
        await combat.activate();
        const info = party.map((token, i) => ({ actorId: token.actor.id, tokenId: token.id, userId: users[i].id }));
        const origin = scene.getFlag("cardrpg", "thirdLanding").origin;
        return { sceneId: scene.id, previous, combatId: combat.id, party: info, watcherId: watcher.id, bugId: bug.id,
          bellId: scene.regions.getName("Patrol bell").id, origin, size: scene.grid.size };
      });

      const clients = await Promise.all(contexts.map(context => context.newPage()));
      await Promise.all(clients.map((client, i) => join(client, fixture.party[i].userId)));
      const waitTurn = i => clients[i].waitForFunction(({ sceneId, party, i }) => {
        const { actorId, tokenId, userId } = party[i];
        const actor = game.actors.get(actorId);
        const combat = game.combat;
        return canvas.ready && canvas.scene?.id === sceneId && game.user.id === userId
          && combat?.combatant?.tokenId === tokenId
          && actor?.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`;
      }, { ...fixture, i });
      const stage = (i, names, ally) => clients[i].evaluate(async ({ fixture, i, names, ally }) => {
        const { deckOf } = await import("/systems/cardrpg/module/decks.mjs");
        const actor = game.actors.get(fixture.party[i].actorId);
        const hand = deckOf(actor, "actionHand");
        const tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        if (ally === null) {
          for (const token of [...game.user.targets]) token.setTarget(false);
        } else {
          canvas.tokens.get(fixture.party[ally].tokenId).setTarget(true, { releaseOthers: true });
        }
        tray.staged = names.map((name, half) => {
          const card = hand.cards.getName(name);
          if (!card) throw new Error(`${name} is missing from ${actor.name}'s hand`);
          return { cardId: card.id, half: half === 0 ? "primary" : "secondary" };
        });
        await tray.render();
        return tray.element.id;
      }, { fixture, i, names, ally });
      const play = (i, trayId) => clients[i].locator(
        `[id="${trayId}"] button[data-action="play"]:not([data-scene-use])`).click();

      await waitTurn(0);
      const shortOfBrake = await clients[0].evaluate(async f => {
        const { sceneUseOptions } = await import("/systems/cardrpg/module/scene-use.mjs");
        const option = sceneUseOptions(game.actors.get(f.party[0].actorId)).find(option => option.id === f.bellId);
        if (!option) {
          const names = canvas.scene.regions.map(region => `${region.name}/${!!region.getFlag("cardrpg", "sceneUse")}`);
          /* Which scene, because the names are the same on every generated trial. */
          const where = `viewing ${canvas.scene?.id}, trial ${f.sceneId}, active ${game.scenes.active?.id}`;
          throw new Error(`The player's scene has no configured bell (${where}). Regions seen: ${names.join(", ")}`);
        }
        return option.available;
      }, fixture);
      await play(0, await stage(0, ["Quick Step", "Pass the Kit"], 1));
      const transfer = await page.evaluate(async f => {
        const [shade, warrior] = f.party.map(({ actorId }) => game.actors.get(actorId));
        if (!await LIVE.until(() => !shade.items.getName("Smoke Bomb")
          && warrior.items.getName("Smoke Bomb")?.system.equippedSlot === "belt")) {
          throw new Error("The Smoke Bomb never reached Strength's belt");
        }
        const consumed = warrior.items.getName("Smoke Bomb").system.consumed;
        await game.combats.get(f.combatId).nextTurn();
        return consumed;
      }, fixture);

      await waitTurn(1);
      await play(1, await stage(1, ["Quick Hands", "Get Them Clear"], 0));
      const help = await page.evaluate(async f => {
        const [shade, warrior] = f.party.map(({ actorId }) => game.actors.get(actorId));
        const grantsMove = () => game.messages.some(message => message.speaker.actor === warrior.id
          && message.content.includes(shade.name) && message.content.includes("<strong>Move 1</strong>"));
        if (!await LIVE.until(grantsMove)) throw new Error("Strength did not grant the Move");
        const invisible = actor => actor.system.activeConditions.some(condition => condition.key === "invisible");
        return { warriorInvisible: invisible(warrior), shadeInvisible: invisible(shade),
          spentBomb: !warrior.items.getName("Smoke Bomb") };
      }, fixture);
      const step = await clients[0].evaluate(async f => {
        const token = canvas.scene.tokens.get(f.party[0].tokenId);
        const stamina = token.actor.system.stamina.value;
        await token.update({ x: token.x + f.size }, { animate: false });
        return token.actor.system.stamina.value === stamina;
      }, fixture);

      await page.evaluate(async f => {
        const combat = game.combats.get(f.combatId);
        const next = async tokenId => {
          await combat.nextTurn();
          if (!await LIVE.until(() => combat.combatant?.tokenId === tokenId
            && combat.getFlag("cardrpg", "turnDone") === `${combat.round}:${combat.turn}`)) {
            throw new Error("The next trial combatant did not start");
          }
        };
        await next(f.watcherId);
        await canvas.scene.tokens.get(f.watcherId).update({
          x: f.origin.x + 6 * f.size, y: f.origin.y + f.size
        }, { animate: false });
        await next(f.bugId);
        await next(f.party[0].tokenId);
      }, fixture);

      await waitTurn(0);
      const jam = await stage(0, ["Off Hand", "Bind the Wound"], null);
      const state = await clients[0].evaluate(async f => {
        const { sceneUseOptions } = await import("/systems/cardrpg/module/scene-use.mjs");
        const token = canvas.scene.tokens.get(f.party[0].tokenId);
        const option = sceneUseOptions(token.actor).find(option => option.id === f.bellId);
        const square = `${(token.x - f.origin.x) / f.size},${(token.y - f.origin.y) / f.size}`;
        return { square, available: option?.available, status: option?.status };
      }, fixture);
      if (!state.available) throw new Error(`The brake was unavailable from ${state.square} (${state.status})`);
      await clients[0].locator(`[id="${jam}"] button[data-scene-use="${fixture.bellId}"]`).click({ timeout: 10000 });
      const outcome = await page.evaluate(async f => {
        const bell = canvas.scene.regions.get(f.bellId);
        const receipt = () => bell.behaviors.find(behavior => behavior.getFlag("cardrpg", "sceneUseReceipt"))
          ?.getFlag("cardrpg", "sceneUseReceipt");
        if (!await LIVE.until(() => receipt()?.finished)) throw new Error("The patrol bell did not resolve");
        const shade = canvas.scene.tokens.get(f.party[0].tokenId);
        return { receipt: receipt().state, x: (shade.x - f.origin.x) / f.size, round: game.combat.round };
      }, fixture);
      return [
        ["the trial starts Shade one square short of the brake", shortOfBrake, false],
        ["Shade hands over a usable Smoke Bomb", transfer, true],
        ["Strength uses the received bomb on themselves while targeting Shade", help.warriorInvisible
          && !help.shadeInvisible && help.spentBomb, true],
        ["Shade takes the granted step without spending Stamina", step, true],
        ["Shade jams the bell from I2 before the Watcher takes its second turn",
          `${outcome.receipt}/${outcome.x}/${outcome.round}`, "used/8/2"]
      ];
    } finally {
      await Promise.all(contexts.map(context => context.close()));
      if (fixture) await page.evaluate(async f => {
        const actors = f.party.map(({ actorId }) => game.actors.get(actorId));
        const stacks = actors.flatMap(actor => LIVE.allStacks(actor)).map(stack => stack.id);
        await game.combats.get(f.combatId)?.delete();
        await LIVE.until(() => actors.every(actor => !LIVE.deckOf(actor, "actionHand").cards.size));
        const previous = game.scenes.get(f.previous);
        await previous?.activate();
        await previous?.view();
        await game.scenes.get(f.sceneId)?.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
        await User.deleteDocuments(f.party.map(({ userId }) => userId));
      }, fixture);
    }
  });

  await probe("the Third Landing overwatch trials compare shots on the same route", async () => {
    const run = (trial, shotName) => page.evaluate(async ({ trial, shotName }) => {
      const { deckOf, allStacks, until } = LIVE;
      const { watches, carries } = await import("/systems/cardrpg/module/resolve.mjs");
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial });
      const bell = scene.regions.getName("Patrol bell");
      const marker = scene.tokens.find(token => token.actorLink && token.actor.items.getName("Marked Arrowhead"));
      const shade = scene.tokens.find(token => token.actorLink && token.id !== marker.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      const bug = scene.tokens.find(token => token.actor.system.kind === "flat-bug");
      const arrowhead = marker.actor.items.getName("Marked Arrowhead");
      const bow = shade.actor.items.getName("Shortbow");
      const hand = token => deckOf(token.actor, "actionHand");
      const watch = hand(shade).cards.getName(shotName);
      const discarded = () => deckOf(shade.actor, "actionDiscard").cards.has(watch.id);
      const { x, y } = scene.getFlag("cardrpg", "thirdLanding").origin;
      const size = scene.grid.size;
      const at = (col, row) => ({ x: x + col * size, y: y + row * size });
      const signal = at(12, 2);
      const entry = at(11, 1);
      const receipt = () => bell.behaviors.find(behavior => behavior.getFlag("cardrpg", "sceneUseReceipt"))
        ?.getFlag("cardrpg", "sceneUseReceipt");
      let combat;
      let tray;
      try {
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id && watcher.object && shade.object)) {
          throw new Error("The generated overwatch trial did not draw");
        }
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [marker, shade, bug, watcher].map((token, i) => ({
          sceneId: scene.id, tokenId: token.id, actorId: token.actor.id, initiative: 30 - i
        })));
        await combat.startCombat();
        await combat.activate();
        const wait = async token => {
          if (!await until(() => combat.combatant?.tokenId === token.id
            && combat.getFlag("cardrpg", "turnDone") === `${combat.round}:${combat.turn}`)) {
            throw new Error(`Expected ${token.name}, got ${combat.combatant?.name} at ${combat.round}:${combat.turn}`);
          }
        };
        const next = async token => {
          await combat.nextTurn();
          await wait(token);
        };
        await wait(marker);
        const initialStamina = marker.actor.system.stamina.value;
        const initialHand = hand(marker).cards.size;
        tray = game.cardrpg.openTray(marker.actor);
        watcher.object.setTarget(true, { releaseOthers: true });
        await tray.options.actions.drainOpening.call(tray, new Event("click"), { dataset: { slateId: arrowhead.id } });
        const setup = arrowhead.system.drained && carries(watcher.actor, "marked")
          && !carries(bug.actor, "marked") && marker.actor.system.stamina.value === initialStamina
          && hand(marker).cards.size === initialHand;
        if (!setup) throw new Error("The trial Arrowhead did not mark only the runner without spending an action");
        await next(shade);
        const lane = [bug, watcher].every(token => !watches(shade.actor, token, bow))
          && watches(shade.actor, entry, bow) && watches(shade.actor, signal, bow);
        if (!lane) throw new Error("The decoy and runner must both enter the eastern lane");
        const stamina = shade.actor.system.stamina.value;
        const bugHealth = bug.actor.system.health.value;
        const watcherHealth = watcher.actor.system.health.value;
        await next(bug);
        await bug.update(entry, { animate: false });
        if (trial === "overwatch-ordinary" && !await until(() => discarded() && bug.actor.system.health.value < bugHealth)) {
          throw new Error("At Full Draw did not fire on the decoy");
        }
        await next(watcher);
        const decoyPassed = hand(shade).cards.has(watch.id) && shade.actor.system.stamina.value === stamina;
        await watcher.update(signal, { animate: false });
        if (trial === "overwatch-ordinary") {
          await until(() => receipt()?.finished);
          return [
            ["ordinary Overwatch uses the same marking setup and watched lane", setup && lane, true],
            ["At Full Draw spends its shot on the unmarked decoy", !decoyPassed && discarded(), true],
            ["the Shortbow deals 1 damage after the Flat Bug's armour", bugHealth - bug.actor.system.health.value, 1],
            ["ordinary Overwatch spent one Stamina", stamina - shade.actor.system.stamina.value, 1],
            ["the marked Watcher reaches M3 unharmed",
              `${watcher.x === signal.x && watcher.y === signal.y}/${watcher.actor.system.health.value}`, `true/${watcherHealth}`],
            ["the surviving Watcher rings", receipt()?.state ?? `ready (${deckOf(watcher.actor, "intent")?.cards.contents[0]?.name})`, "closed"]
          ];
        }
        if (!await until(() => watcher.actor.system.health.value === 0
          && !combat.combatants.some(combatant => combatant.tokenId === watcher.id)
          && discarded())) {
          throw new Error(`The watched entry left the runner at ${watcher.actor.system.health.value} Health`);
        }
        const cost = stamina - shade.actor.system.stamina.value;
        // Foundry can advance the tracker itself when the active runner is removed.
        if (combat.combatant?.tokenId !== marker.id) await next(marker);
        const stopped = !receipt();

        await marker.update(at(8, 1), { animate: false });
        const move = hand(marker).cards.getName("Advance");
        const use = hand(marker).cards.getName("Second Wind");
        tray.staged = [{ cardId: move.id, half: "primary" }, { cardId: use.id, half: "secondary" }];
        await tray.options.actions.play.call(tray, new Event("click"), { dataset: { sceneUse: bell.id } });
        const jammed = await until(() => receipt()?.finished && receipt().state === "used");
        return [
          ["the trial marks only the Watcher without playing a half", setup, true],
          ["both arrivals cross into the same watched lane", lane, true],
          ["the unmarked Flat Bug crosses unharmed and leaves the shot armed",
            decoyPassed && bug.actor.system.health.value === bugHealth, true],
          ["the shot drops the Watcher at M3 before it can ring", stopped, true],
          ["the automatic shot costs one Stamina", cost, 1],
          ["the other player can jam the brake before the backup's turn", jammed, true]
        ];
      } finally {
        await tray?.close();
        await combat?.delete();
        const actors = [marker.actor, shade.actor];
        await until(() => actors.every(actor => !deckOf(actor, "actionHand").cards.size));
        const stacks = actors.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await previous.view();
        await scene.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
      }
    }, { trial, shotName });
    return [...await run("overwatch", "Watch the Mark"), ...await run("overwatch-ordinary", "At Full Draw")];
  });

  await probe("Covering Shot buys the step to the Third Landing brake pin", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, available, until } = LIVE;
      const { playSceneUse, sceneUseOptions } = await import("/systems/cardrpg/module/scene-use.mjs");
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "covering" });
      const bell = scene.regions.getName("Patrol bell");
      const mark = "The Mark of Things to Come";
      const mind = scene.tokens.find(token => token.actorLink && token.actor.items.getName(mark));
      const shade = scene.tokens.find(token => token.actorLink && token.id !== mind.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      let combat;
      let mindTray;
      let shadeTray;
      try {
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id
          && mind.object && shade.object && watcher.object)) {
          throw new Error("The generated covering trial did not draw");
        }
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [mind, shade].map((token, i) => ({
          tokenId: token.id, actorId: token.actor.id, sceneId: scene.id, initiative: 20 - i
        })));
        await combat.startCombat();
        await combat.activate();
        const turnIs = token => until(() => combat.combatant?.tokenId === token.id
          && token.actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`);
        if (!await turnIs(mind)) throw new Error("Mind's opening turn did not begin");
        const accessible = () => sceneUseOptions(mind.actor).find(option => option.id === bell.id)?.available;
        const useCard = deckOf(mind.actor, "actionHand").cards.getName("Wand Work");
        const approach = { cardId: useCard.id, half: "primary" };
        const before = await playSceneUse(mind.actor, bell.id, approach);

        watcher.object.setTarget(true, { releaseOthers: true });
        mindTray = game.cardrpg.openTray(mind.actor);
        const cast = deckOf(mind.actor, "actionHand").cards.getName("Open the Book");
        mindTray.staged = [{ cardId: cast.id, half: "primary" }];
        await mindTray.options.actions.play.call(mindTray);
        const marked = watcher.actor.system.activeConditions.some(condition => condition.key === "marked");

        await combat.nextTurn();
        if (!await turnIs(shade)) throw new Error("Shade's turn did not begin");
        const fate = deckOf(shade.actor, "fate");
        const neutral = available(fate).find(card => !card.system.special && card.system.value === 0);
        await neutral.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
        shade.object.control({ releaseOthers: true });
        watcher.object.setTarget(true, { releaseOthers: true });
        const { x, y } = mind.toObject();
        const stamina = mind.actor.system.stamina.value;
        shadeTray = game.cardrpg.openTray(shade.actor);
        const card = deckOf(shade.actor, "actionHand").cards.getName("Covering Shot");
        shadeTray.staged = [{ cardId: card.id, half: "primary" }];
        await shadeTray.options.actions.play.call(shadeTray);
        const offer = game.messages.contents.findLast(message => message.content.includes("may immediately"));
        const held = mind.x === x && mind.y === y && mind.actor.system.stamina.value === stamina
          && deckOf(mind.actor, "actionHand").cards.has(useCard.id);
        await mind.update({ x: x + scene.grid.size }, { animate: false });
        if (!await until(() => mind.toObject().x === x + scene.grid.size)) {
          throw new Error("Mind's covered step did not finish");
        }
        await combat.nextTurn();
        if (!await turnIs(mind)) throw new Error("Mind's next turn did not begin");
        const reached = await until(accessible);
        const beforeJamStamina = mind.actor.system.stamina.value;
        const jammed = await playSceneUse(mind.actor, bell.id, approach);
        return [
          ["the Mind character cannot reach the brake from H2", before, false],
          ["the prepared formula puts Marked on the Watcher", marked, true],
          ["Shade's printed shot grants only Mind an immediate Move 1",
            !!offer?.content.includes(`<strong>${mind.actor.name}</strong> may immediately <strong>Move 1`), true],
          ["the ally keeps control and pays nothing for the offered movement", held, true],
          ["one eastward step reaches the brake at I2", reached, true],
          ["the Use half jams the bell and pays once",
            jammed && deckOf(mind.actor, "actionDiscard").cards.has(useCard.id)
              && mind.actor.system.stamina.value === beforeJamStamina - 1, true]
        ];
      } finally {
        watcher.object?.setTarget(false, { releaseOthers: false });
        await shadeTray?.close();
        await mindTray?.close();
        if (combat) {
          await combat.delete();
          await until(() => [mind, shade].every(token => deckOf(token.actor, "actionHand").cards.size === 0));
        }
        if (canvas.scene?.id !== previous.id) await previous.view();
        const actors = [...new Set(scene.tokens.map(token => game.actors.get(token.actorId)).filter(Boolean))];
        const stacks = actors.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await scene.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
      }
    });
  });

  await probe("Read the Save lets Shade choose whether to draw the Watcher's Fate", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, available, cardName, topOf, reshuffleFate, until } = LIVE;
      const mark = "The Mark of Things to Come";
      const previous = canvas.scene;
      const checks = [];
      for (const [label, value, shot, slows] of [
        ["weak Fate", -2, "Pin the Shadow", true],
        ["strong Fate", 2, "Take the Shot", false],
        ["forcing the strong save", 2, "Pin the Shadow", false],
        ["heading for the brake", 2, null, false]
      ]) {
        const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "read-save" });
        const mind = scene.tokens.find(token => token.actorLink && token.actor.items.getName(mark));
        const shade = scene.tokens.find(token => token.actorLink && token.id !== mind.id);
        const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
        let combat;
        const trays = [];
        try {
          await scene.view();
          if (!await until(() => canvas.ready && canvas.scene.id === scene.id
            && mind.object && shade.object && watcher.object)) {
            throw new Error("The generated Read the Save trial did not draw");
          }
          combat = await Combat.create({ scene: scene.id, active: true });
          await combat.createEmbeddedDocuments("Combatant", [mind, shade, watcher].map((token, i) => ({
            tokenId: token.id, actorId: token.actor.id, sceneId: scene.id, initiative: 20 - i
          })));
          await combat.startCombat();
          await combat.activate();
          const turnIs = token => until(() => combat.combatant?.tokenId === token.id
            && token.actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`);
          if (!await turnIs(mind)) throw new Error("Mind's opening turn did not begin");

          await reshuffleFate(watcher.actor);
          const fate = deckOf(watcher.actor, "fate");
          const foreseen = available(fate).find(card => !card.system.special && card.system.value === value);
          await foreseen.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
          const order = topOf(fate, 2).map(card => card.id).join("|");
          const play = async (token, name) => {
            token.object.control({ releaseOthers: true });
            watcher.object.setTarget(true, { releaseOthers: true });
            const tray = game.cardrpg.openTray(token.actor);
            trays.push(tray);
            const card = deckOf(token.actor, "actionHand").cards.getName(name);
            tray.staged = [{ cardId: card.id, half: "primary" }];
            await tray.options.actions.play.call(tray);
          };
          const firstMessage = game.messages.size;
          await play(mind, "Open the Book");
          const read = game.messages.contents.slice(firstMessage)
            .filter(message => message.content.includes("reads <strong>1</strong> off"));
          checks.push(
            [label + " applies Marked", watcher.actor.system.activeConditions.some(c => c.key === "marked"), true],
            [label + " reveals the face only in the whisper",
              read.some(message => message.whisper.includes(game.user.id)
                && message.content.includes(cardName(foreseen)))
                && read.some(message => message.whisper.length === 0)
                && !read.some(message => message.whisper.length === 0
                  && message.content.includes(cardName(foreseen))), true],
            [label + " leaves the top of the deck in order", topOf(fate, 2).map(card => card.id).join("|"), order]
          );
          await combat.nextTurn();
          if (!await turnIs(shade)) throw new Error("Shade's turn did not begin");
          if (!shot) {
            const bell = scene.regions.getName("Patrol bell");
            shade.object.control({ releaseOthers: true });
            const tray = game.cardrpg.openTray(shade.actor);
            trays.push(tray);
            const hand = deckOf(shade.actor, "actionHand");
            const move = hand.cards.getName("Quick Step");
            const use = hand.cards.getName("Bind the Wound");
            tray.staged = [{ cardId: move.id, half: "primary" }, { cardId: use.id, half: "secondary" }];
            await shade.update({ x: shade.x + scene.grid.size }, { animate: false });
            await tray.options.actions.play.call(tray, null, { dataset: { sceneUse: bell.id } });
            const discard = deckOf(shade.actor, "actionDiscard");
            checks.push(
              ["Shade jams the bell and pays both staged halves",
                bell.behaviors.some(b => b.getFlag("cardrpg", "sceneUseReceipt")?.finished)
                  && [move, use].every(card => discard.cards.has(card.id)), true],
              ["the route to the brake leaves the Watcher's Fate untouched", topOf(fate, 1)[0]?.id, foreseen.id]
            );
            continue;
          }
          const shadeFate = deckOf(shade.actor, "fate");
          const normal = available(shadeFate).filter(card => !card.system.special && card.system.value === 0).slice(0, 2);
          const sort = Math.min(...shadeFate.cards.map(card => card.sort ?? 0));
          await shadeFate.updateEmbeddedDocuments("Card",
            normal.map((card, i) => ({ _id: card.id, sort: sort - (2 - i) * 100 })));

          const draws = [];
          const hook = Hooks.on("cardrpgFateDrawn", event => draws.push(event));
          try { await play(shade, shot); } finally { Hooks.off("cardrpgFateDrawn", hook); }
          const save = draws.find(event => event.actor.uuid === watcher.actor.uuid);
          const attack = draws.find(event => event.actor.uuid === shade.actor.uuid);
          const forceSave = shot === "Pin the Shadow";
          checks.push(
            [label + " uses the right attack draw", attack?.mode, forceSave ? 0 : 1],
            [label + " draws the foreseen face only for the save",
              save?.why.startsWith("saving throw:") ? save.used.system.value : null, forceSave ? value : null],
            [label + " changes the target's next card only if it rolled a save",
              topOf(fate, 1)[0]?.id !== foreseen.id, forceSave],
            [label + " inflicts Slowed only on the failed save",
              watcher.actor.system.activeConditions.some(c => c.key === "slowed" && c.duration === 1), slows],
            [label + " damages the Watcher without dropping it",
              watcher.actor.system.health.value > 0 && watcher.actor.system.health.value < 8, true],
            [label + " leaves the original Watcher at 2 Health",
              game.actors.get(watcher.actorId).system.health.base, 2]
          );
        } finally {
          watcher.object?.setTarget(false, { releaseOthers: false });
          for (const tray of trays) await tray.close();
          if (combat) {
            await combat.delete();
            await until(() => [mind, shade].every(token => deckOf(token.actor, "actionHand").cards.size === 0));
          }
          if (canvas.scene?.id !== previous.id) await previous.view();
          const characters = [mind.actor, shade.actor];
          const stacks = characters.flatMap(actor => allStacks(actor).map(stack => stack.id));
          await scene.delete();
          await Actor.deleteDocuments(characters.map(actor => actor.id));
          await Cards.deleteDocuments(stacks);
        }
      }
      return checks;
    });
  });

  await probe("Rupture from the compendium counts conditions without consuming them", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, available, until } = LIVE;
      const pack = game.packs.get("cardrpg.spells");
      const entry = (await pack.getIndex()).getName("Rupture");
      const data = (await pack.getDocument(entry._id)).toObject();
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "read-save" });
      const mark = "The Mark of Things to Come";
      const mind = scene.tokens.find(token => token.actorLink && token.actor.items.getName(mark));
      const shade = scene.tokens.find(token => token.actorLink && token.id !== mind.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      let combat;
      let tray;
      try {
        await mind.actor.items.getName(mark).update({ "system.prepared": false });
        data.system.prepared = true;
        const [spell] = await mind.actor.createEmbeddedDocuments("Item", [data]);
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id && mind.object && watcher.object)) {
          throw new Error("The Rupture trial did not draw");
        }
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [{
          tokenId: mind.id, actorId: mind.actor.id, sceneId: scene.id, initiative: 20
        }]);
        await combat.startCombat();
        await combat.activate();
        if (!await until(() => mind.actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`)) {
          throw new Error("Mind's casting turn did not start");
        }
        await watcher.actor.update({ "system.armorBase": 1, "system.conditions": [
          { key: "marked", duration: 1 }, { key: "wet", duration: 1 },
          { key: "frozen", value: 2, duration: 1 }
        ] });
        const conditions = JSON.stringify(watcher.actor.system.conditions);
        const fate = deckOf(mind.actor, "fate");
        const neutral = available(fate).filter(card => !card.system.special && card.system.value === 0).slice(0, 2);
        const sort = Math.min(...fate.cards.map(card => card.sort ?? 0));
        await fate.updateEmbeddedDocuments("Card",
          neutral.map((card, i) => ({ _id: card.id, sort: sort - (2 - i) * 100 })));

        watcher.object.setTarget(true, { releaseOthers: true });
        tray = game.cardrpg.openTray(mind.actor);
        const cast = deckOf(mind.actor, "actionHand").cards.getName("Open the Book");
        tray.staged = [{ cardId: cast.id, half: "primary" }];
        await tray.options.actions.play.call(tray);
        return [
          ["the packed spell prepares and resolves through the ordinary Cast half",
            spell.system.effect.damageFromConditions && spell.system.drained, true],
          ["three conditions yield 3 base damage and 2 after armour", watcher.actor.system.health.value, 6],
          ["the Watcher keeps all conditions with their values and durations",
            JSON.stringify(watcher.actor.system.conditions), conditions]
        ];
      } finally {
        watcher.object?.setTarget(false, { releaseOthers: false });
        await tray?.close();
        if (combat) {
          await combat.delete();
          await until(() => deckOf(mind.actor, "actionHand").cards.size === 0);
        }
        if (canvas.scene?.id !== previous.id) await previous.view();
        const characters = [mind.actor, shade.actor];
        const stacks = characters.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await scene.delete();
        await Actor.deleteDocuments(characters.map(actor => actor.id));
        await Cards.deleteDocuments(stacks);
      }
    });
  });

  await probe("Trade Places swaps exact tokens, resolves enemy saves, and springs both arrival traps", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, available, until } = LIVE;
      const { layGround } = await import("/systems/cardrpg/module/ground.mjs");
      const { displacing } = await import("/systems/cardrpg/module/board.mjs");
      const pack = game.packs.get("cardrpg.spells");
      const entry = (await pack.getIndex()).getName("Trade Places");
      const spellData = (await pack.getDocument(entry._id)).toObject();
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "read-save" });
      const mark = "The Mark of Things to Come";
      const mind = scene.tokens.find(token => token.actorLink && token.actor.items.getName(mark));
      const shade = scene.tokens.find(token => token.actorLink && token.id !== mind.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      const position = token => {
        const { x, y } = token.toObject();
        return { x, y };
      };
      const at = (token, square) => position(token).x === square.x && position(token).y === square.y;
      const start = position(mind);
      const shadeStart = position(shade);
      const distance = scene.grid.size;
      const spareStart = { x: shadeStart.x + distance, y: shadeStart.y };
      const enemyStart = position(watcher);
      let spare;
      let combat;
      let tray;
      try {
        await mind.actor.items.getName(mark).update({ "system.prepared": false });
        spellData.system.prepared = true;
        const [spell] = await mind.actor.createEmbeddedDocuments("Item", [spellData]);
        const [clone] = await scene.createEmbeddedDocuments("Token", [
          (await shade.actor.getTokenDocument({ ...spareStart, actorLink: true,
            level: scene.initialLevel.id }, { parent: scene })).toObject()
        ]);
        spare = clone;
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id
          && mind.object && shade.object && spare.object && watcher.object)) {
          throw new Error("The Trade Places scene did not draw");
        }
        mind.object.control({ releaseOthers: true });
        tray = game.cardrpg.openTray(mind.actor);
        const pick = target => target.object.setTarget(true, { releaseOthers: true });
        const playBook = () => tray.options.actions.playSlate.call(tray, new Event("click"),
          { dataset: { slateId: spell.id } });
        /* **Every Wild the deck holds, drawn or not.**  **[FIXED 2026-12-12]** This counted the
         * undrawn ones, and the caster's own trap save draws from this deck in the same swap: when
         * it drew the new Wild the count stood still and the row said the spell had not paid. A
         * Wild is permanent -- drawn, it stays in the deck marked drawn -- so the whole deck is the
         * honest count of how many were put in. */
        const wilds = () => deckOf(mind.actor, "fate").cards.contents
          .filter(card => card.system.special === "wild").length;
        const beforeWilds = wilds();
        const planFor = target => {
          pick(target);
          return LIVE.planTradePlaces(mind.actor, spell.system.effect, [target.actor]);
        };
        const nodes = shade.actor.system.nodes;
        await shade.actor.update({ "system.nodes": ["root", "strength.ironclad"] });
        const immovable = planFor(spare).reason;
        await shade.actor.update({ "system.nodes": nodes });

        const far = { x: start.x - 5 * distance, y: enemyStart.y };
        await watcher.update(far, displacing([{ _id: watcher.id, ...far }]));
        if (!await until(() => at(watcher, far))) throw new Error("The distant target did not move");
        const outOfRange = planFor(watcher).reason;
        await watcher.update(enemyStart, displacing([{ _id: watcher.id, ...enemyStart }]));
        if (!await until(() => at(watcher, enemyStart))) throw new Error("The distant target did not return");

        const [wall] = await scene.createEmbeddedDocuments("Wall", [
          { c: [start.x, start.y, start.x, start.y + 2 * distance] }
        ]);
        if (!await until(() => wall.object)) throw new Error("The sight-blocking wall did not draw");
        const noSight = planFor(watcher).reason;
        await wall.delete();
        await watcher.update({ width: 2 });
        if (!await until(() => watcher.width === 2)) throw new Error("The Watcher did not resize");
        await playBook();
        const blocked = !spell.system.drained && at(mind, start) && at(watcher, enemyStart) && wilds() === beforeWilds;
        await watcher.update({ width: 1 });
        if (!await until(() => watcher.width === 1)) throw new Error("The Watcher did not return to its original size");

        const trapAt = async (name, { x, y }) => layGround(scene, {
          name, shape: "underfoot", effects: ["trap"],
          origin: { x: x + distance / 2, y: y + distance / 2 }
        });
        const origins = await Promise.all([trapAt("Caster's square", start), trapAt("Target's square", spareStart)]);
        const middle = await trapAt("In between", shadeStart);
        const wildsBeforeAlly = wilds();
        pick(spare);
        await playBook();
        /* Ten seconds rather than the default three [2026-12-12]: a trap springs through a region
         * behaviour the server runs, and late in a full run that took longer than three seconds
         * once in three runs while passing alone every time. */
        const swapped = await until(() => at(mind, spareStart) && at(spare, start), { tries: 200 });
        const exact = at(shade, shadeStart);
        await until(() => origins.every(trap => !scene.regions.has(trap.id)), { tries: 200 });
        /* **Which one stayed**, because a longer wait did not cure this. [2026-12-12] The witness
         * named the caster's landing, and the browser errors under the row named the cause: the
         * two arrivals of one swap sprang their traps at once, both saves drew the same fate card,
         * and the second move threw. Arrivals now settle one at a time (cardrpg.mjs,
         * `oneArrivalAtATime`). The diagnostic stays, because it costs nothing when it passes. */
        const sprung = origins.filter(trap => scene.regions.has(trap.id)).map(trap => trap.name)
          .join(", ") || "both";
        const skipped = scene.regions.has(middle.id);
        const paid = spell.system.drained && wilds() === wildsBeforeAlly + 1;
        await middle.delete();
        await spell.update({ "system.drained": false });
        const home = [{ _id: mind.id, ...start }, { _id: spare.id, ...spareStart }];
        await scene.updateEmbeddedDocuments("Token", home, displacing(home));
        if (!await until(() => at(mind, start) && at(spare, spareStart))) throw new Error("Could not reset the exchange");

        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [{
          tokenId: mind.id, actorId: mind.actor.id, sceneId: scene.id, initiative: 20
        }]);
        await combat.startCombat();
        await combat.activate();
        const settled = () => until(() => mind.actor.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`);
        const playCast = async () => {
          if (!await settled()) throw new Error("Mind's casting turn did not begin");
          const fate = deckOf(watcher.actor, "fate");
          const normal = available(fate).find(card => !card.system.special && card.system.value === 0);
          await normal.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
          pick(watcher);
          const hand = deckOf(mind.actor, "actionHand");
          let cast = hand.cards.getName("Open the Book");
          if (!cast) {
            const authored = LIVE.content.CASTER_DECK.find(card => card.name === "Open the Book");
            [cast] = await hand.createEmbeddedDocuments("Card", [LIVE.actionCardData(authored)]);
          }
          tray.staged = [{ cardId: cast.id, half: "primary" }];
          await tray.options.actions.play.call(tray);
        };
        await playCast();
        const resisted = spell.system.drained && at(mind, start) && at(watcher, enemyStart);
        await spell.update({ "system.drained": false });
        await combat.nextTurn();
        if (!await settled()) throw new Error("Mind's next turn did not begin");
        await watcher.actor.update({ "system.conditions": [{ key: "marked", duration: 1 }] });
        await playCast();
        const opened = await until(() => at(mind, enemyStart) && at(watcher, start));
        return [
          ["Immovable prevents either figure from being exchanged", immovable, "Immovable prevents either figure from trading places."],
          ["Trade Places only reaches four squares", outOfRange, "Trade Places reaches 4 squares."],
          ["the caster needs a clear line of sight", noSight, "A wall blocks sight for Trade Places."],
          ["the larger foe cannot land across the ally's square and the preparation remains", blocked, true],
          ["the willing ally swaps and the other linked token stays in its own square", swapped && exact, true],
          ["both landing traps spring", sprung, "both"],
          ["the intervening trap stays armed", skipped, true],
          ["the prepared spell is spent and places one Wild in Fate", paid, true],
          ["an ordinary Might 2 save with neutral Fate is a Partial against 5 and holds both squares", resisted, true],
          ["Marked raises the save to 7, so the same Fate face produces a swap", opened, true]
        ];
      } finally {
        for (const token of [shade, spare, watcher]) token?.object?.setTarget(false, { releaseOthers: false });
        await tray?.close();
        if (combat) {
          await combat.delete();
          await until(() => deckOf(mind.actor, "actionHand").cards.size === 0);
        }
        if (canvas.scene?.id !== previous.id) await previous.view();
        const characters = [mind.actor, shade.actor];
        const stacks = characters.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await scene.delete();
        await Actor.deleteDocuments(characters.map(actor => actor.id));
        await Cards.deleteDocuments(stacks);
      }
    });
  });

  await probe("Steady Your Partner restores another player's secondary at the brake pin", async () => {
    const browser = page.context().browser();
    const [faithContext, strengthContext] = await Promise.all([
      browser.newContext({ viewport: page.viewportSize() }),
      browser.newContext({ viewport: page.viewportSize() })
    ]);
    let otherGM;
    let fixture;
    try {
      fixture = await page.evaluate(async () => {
        const previous = game.scenes.active?.id ?? canvas.scene.id;
        const [faithUser, strengthUser] = await LIVE.createInOrder("name", User, null, ["Steady Faith Player", "Steady Strength Player"]
          .map(name => ({ name, role: CONST.USER_ROLES.PLAYER })));
        const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "steady", players: [faithUser, strengthUser] });
        const [faith, strength] = [faithUser, strengthUser].map(user =>
          scene.tokens.find(token => token.actorLink && token.actor.testUserPermission(user, "OWNER")));
        await faithUser.update({ character: faith.actor.id });
        await strengthUser.update({ character: strength.actor.id });
        await scene.activate();
        await scene.view();
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [strength, faith].map((token, index) => ({
          tokenId: token.id, sceneId: scene.id, actorId: token.actor.id, initiative: 20 - index
        })));
        await combat.startCombat();
        await combat.activate();
        await faith.actor.update({ "system.conditions": [
          { key: "dazed", duration: 1 }, { key: "burning", duration: 2, value: 1 }
        ] });
        return { previous, sceneId: scene.id, combatId: combat.id, bellId: scene.regions.getName("Patrol bell").id,
          faith: { actorId: faith.actor.id, tokenId: faith.id, userId: faithUser.id },
          strength: { actorId: strength.actor.id, tokenId: strength.id, userId: strengthUser.id } };
      });

      const [faithPage, strengthPage] = await Promise.all([faithContext.newPage(), strengthContext.newPage()]);
      await Promise.all([join(faithPage, fixture.faith.userId), join(strengthPage, fixture.strength.userId)]);
      otherGM = await browser.newContext({ storageState: await page.context().storageState() });
      const gmPage = await otherGM.newPage();
      await gmPage.goto(`http://localhost:${PORT}/game`, { waitUntil: "domcontentloaded" });
      await waitForGame(gmPage);
      await gmPage.waitForFunction(id => game.user.isGM && game.combat?.id === id, fixture.combatId);
      await strengthPage.waitForFunction(f => canvas.ready && canvas.scene?.id === f.sceneId
        && game.combat?.combatant?.tokenId === f.strength.tokenId, fixture);
      const unable = await faithPage.evaluate(f => game.actors.get(f.faith.actorId).system.noSecondary, fixture);
      const result = await strengthPage.evaluate(async f => {
        const { deckOf } = await import("/systems/cardrpg/module/decks.mjs");
        const actor = game.actors.get(f.strength.actorId);
        const hand = deckOf(actor, "actionHand");
        const card = hand.cards.getName("Steady Your Partner");
        const tray = game.cardrpg.openTray(actor);
        const play = async () => {
          tray.staged = [{ cardId: card.id, half: "secondary" }];
          await tray.options.actions.play.call(tray);
        };
        const stamina = actor.system.stamina.value;
        await play();
        const kept = hand.cards.has(card.id) && stamina === actor.system.stamina.value;
        const ally = canvas.tokens.get(f.faith.tokenId);
        ally.setTarget(true, { releaseOthers: true });
        const owner = ally.actor?.isOwner;
        await play();
        return { owner, kept, paid: deckOf(actor, "actionDiscard").cards.has(card.id),
          cost: stamina - actor.system.stamina.value };
      }, fixture);
      const healed = await page.evaluate(f => {
        const ally = game.actors.get(f.faith.actorId);
        return !ally.system.noSecondary && ally.system.activeConditions.some(condition => condition.key === "burning");
      }, fixture);
      await page.evaluate(f => game.combats.get(f.combatId).nextTurn(), fixture);
      await faithPage.waitForFunction(f => game.combat?.combatant?.tokenId === f.faith.tokenId, fixture);
      const jammed = await faithPage.evaluate(async f => {
        const { deckOf } = await import("/systems/cardrpg/module/decks.mjs");
        const actor = game.actors.get(f.faith.actorId);
        const card = deckOf(actor, "actionHand").cards.getName("The Second Breath");
        const tray = game.cardrpg.openTray(actor);
        tray.staged = [{ cardId: card.id, half: "secondary" }];
        await tray.options.actions.play.call(tray, new Event("click"), { dataset: { sceneUse: f.bellId } });
        return deckOf(actor, "actionDiscard").cards.has(card.id)
          && canvas.scene.regions.get(f.bellId).behaviors.some(b =>
            b.getFlag("cardrpg", "sceneUseReceipt")?.state === "used");
      }, fixture);
      return [
        ["Dazed blocks Faith's secondary before the support card", unable, true],
        ["the helper does not own Faith's sheet", result.owner, false],
        ["playing without a target keeps the card and Stamina", result.kept, true],
        ["the helper pays one card and one Stamina with two GM tabs open", result.paid && result.cost === 1, true],
        ["Shake Off clears Dazed and leaves Burning in place", healed, true],
        ["Faith can use the recovered secondary to jam the brake", jammed, true]
      ];
    } finally {
      await otherGM?.close();
      await Promise.all([faithContext.close(), strengthContext.close()]);
      if (fixture) await page.evaluate(async f => {
        const scene = game.scenes.get(f.sceneId);
        const party = [f.faith, f.strength].map(({ actorId }) => game.actors.get(actorId));
        const actors = [...new Set(scene.tokens.map(token => game.actors.get(token.actorId)).filter(Boolean))];
        const stacks = actors.flatMap(actor => LIVE.allStacks(actor).map(stack => stack.id));
        await game.combats.get(f.combatId)?.delete();
        await LIVE.until(() => party.every(actor => LIVE.deckOf(actor, "actionHand").cards.size === 0));
        await game.scenes.get(f.previous)?.activate();
        await scene.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
        await User.deleteDocuments([f.faith.userId, f.strength.userId]);
      }, fixture);
    }
  });

  await probe("Get Them Clear and Pass the Kit support a separately owned ally", async () => {
    const context = await page.context().browser().newContext({ viewport: page.viewportSize() });
    let fixture;
    try {
      fixture = await page.evaluate(async () => {
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const users = await LIVE.createInOrder("name", User, null, ["Support Player", "Support Partner"].map(name => ({
          name, role: CONST.USER_ROLES.PLAYER
        })));
        const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
        const actors = await LIVE.createInOrder("name", Actor, null, users.map(user => ({
          name: user.name, type: "character", ownership: { [user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER }
        })));
        for (const [i, actor] of actors.entries()) {
          await users[i].update({ character: actor.id });
          await buildCharacterDecks(actor);
        }
        const tokens = await LIVE.createInOrder("actorId", scene, "Token", await Promise.all(actors.map(async (actor, i) =>
          (await actor.getTokenDocument({ x: (12 + i) * size, y: 12 * size, actorLink: true })).toObject())));
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        const kitData = (name, equipped) => contentDocument(contentEntry("item", name),
          { equipped, equippedTo: equipped ? "belt" : "" });
        const [giver, ally] = actors;
        const [potion, smoke] = await LIVE.createInOrder("name", giver, "Item", [
          kitData("Healing Potion", true), kitData("Smoke Bomb", false)
        ]);
        await ally.createEmbeddedDocuments("Item", [kitData("Healing Potion", true)]);
        const combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", tokens.map((token, i) => ({
          actorId: token.actor.id, tokenId: token.id, sceneId: scene.id, initiative: 30 - i
        })));
        await combat.startCombat();
        await combat.activate();
        const wait = () => LIVE.until(() => giver.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`);
        if (!await wait()) throw new Error("The giver's turn did not begin");
        const hand = LIVE.deckOf(giver, "actionHand");
        const [move] = await hand.createEmbeddedDocuments("Card", [
          LIVE.actionCardData(LIVE.content.STRENGTH_POOL.find(card => card.name === "Get Them Clear"))
        ]);
        await ally.update({ "system.conditions": [{ key: "grappled", duration: 1 }] });
        return { sceneId: scene.id, combatId: combat.id, userIds: users.map(user => user.id),
          actorIds: actors.map(actor => actor.id), tokenIds: tokens.map(token => token.id),
          potionId: potion.id, smokeId: smoke.id, moveId: move.id };
      });

      const playerPage = await context.newPage();
      /* A timeout names the step it was on [2026-12-10]: five waits shared one message. */
      const waitStep = (label, ...args) => playerPage.waitForFunction(...args).catch(err => {
        throw new Error(`${label}: ${String(err.message).split("\n")[0]}`);
      });
      await join(playerPage, fixture.userIds[0]);
      await waitStep("player joined the scene", f => game.user.id === f.userIds[0] && canvas.ready
        && canvas.scene?.id === f.sceneId && canvas.tokens.get(f.tokenIds[1])
        && game.actors.get(f.actorIds[0])?.isOwner, fixture);
      const action = async (cardId, targetIndex) => playerPage.evaluate(async ({ f, cardId, targetIndex }) => {
        const { deckOf } = await import("/systems/cardrpg/module/decks.mjs");
        const actor = game.actors.get(f.actorIds[0]);
        const tray = game.cardrpg.openTray(actor);
        if (!tray) throw new Error(`Could not open the support tray for ${actor?.name ?? f.actorIds[0]}`);
        canvas.tokens.get(f.tokenIds[targetIndex]).setTarget(true, { releaseOthers: true });
        tray.staged = [{ cardId, half: "secondary" }];
        const before = actor.system.stamina.value;
        await tray.options.actions.play.call(tray);
        return { spent: deckOf(actor, "actionDiscard").cards.has(cardId), cost: before - actor.system.stamina.value };
      }, { f: fixture, cardId, targetIndex });

      const blocked = await action(fixture.moveId, 1);
      await page.evaluate(f => game.actors.get(f.actorIds[1]).update({ "system.conditions": [] }), fixture);
      await waitStep("the ally is no longer Grappled", f => !game.actors.get(f.actorIds[1]).system.activeConditions
        .some(condition => condition.key === "grappled"), fixture);
      const move = await action(fixture.moveId, 1);
      const prepared = await page.evaluate(async f => {
        const [giver, ally] = f.actorIds.map(id => game.actors.get(id));
        const permission = game.messages.some(message => message.speaker.actor === giver.id
          && message.content.includes(ally.name) && message.content.includes("<strong>Move 1</strong>"));
        const combat = game.combats.get(f.combatId);
        await combat.nextRound();
        if (!await LIVE.until(() => giver.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`)) {
          throw new Error("The giver's next turn did not begin");
        }
        const hand = LIVE.deckOf(giver, "actionHand");
        const [pass] = await hand.createEmbeddedDocuments("Card", [
          LIVE.actionCardData(LIVE.content.SHADE_POOL.find(card => card.name === "Pass the Kit"))
        ]);
        return { id: pass.id, permission };
      }, fixture);
      await waitStep("Pass the Kit reached the hand", ({ f, cardId }) => {
        const actor = game.actors.get(f.actorIds[0]);
        return game.cards.get(actor.system.decks.actionHand).cards.has(cardId);
      }, { f: fixture, cardId: prepared.id });
      const self = await action(prepared.id, 0);
      const pass = await action(prepared.id, 1);
      const receipt = await page.evaluate(f => {
        const [giver, ally] = f.actorIds.map(id => game.actors.get(id));
        const potions = ally.items.filter(item => item.name === "Healing Potion");
        return { given: !giver.items.has(f.potionId), smoke: giver.items.has(f.smokeId),
          count: potions.length, ready: potions.every(item => item.system.equippedSlot === "belt" && item.system.consumed),
          owner: ally.testUserPermission(game.users.get(f.userIds[0]), "OWNER") };
      }, fixture);
      const packCardId = await page.evaluate(async f => {
        const giver = game.actors.get(f.actorIds[0]);
        const combat = game.combats.get(f.combatId);
        await giver.items.get(f.smokeId).update({ "system.equipped": true, "system.equippedTo": "belt" });
        await combat.nextRound();
        if (!await LIVE.until(() => giver.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`)) {
          throw new Error("The giver's third turn did not begin");
        }
        const [card] = await LIVE.deckOf(giver, "actionHand").createEmbeddedDocuments("Card", [
          LIVE.actionCardData(LIVE.content.SHADE_POOL.find(card => card.name === "Pass the Kit"))
        ]);
        return card.id;
      }, fixture);
      await waitStep("the pack card reached the hand", ({ f, cardId }) => {
        const actor = game.actors.get(f.actorIds[0]);
        return game.cards.get(actor.system.decks.actionHand).cards.has(cardId);
      }, { f: fixture, cardId: packCardId });
      const passToPack = await action(packCardId, 1);
      const pack = await page.evaluate(f => {
        const [giver, ally] = f.actorIds.map(id => game.actors.get(id));
        const smoke = ally.items.getName("Smoke Bomb");
        return !giver.items.has(f.smokeId) && smoke?.system.equippedSlot === null
          && ally.items.filter(item => item.system.equippedSlot === "belt").length === 2;
      }, fixture);
      const rescueId = await page.evaluate(async f => {
        const [giver, ally] = f.actorIds.map(id => game.actors.get(id));
        await ally.update({ "system.health.value": 0 });
        return LIVE.deckOf(giver, "actionHand").cards.find(card => card.type === "action"
          && card.system.primary?.length)?.id;
      }, fixture);
      await waitStep("the player sees the ally at 0 Health", f => game.user.id === f.userIds[0] && game.actors.get(f.actorIds[0])?.isOwner
        && game.actors.get(f.actorIds[1])?.system.health.value === 0, fixture);
      const rescued = await playerPage.evaluate(async ({ f, rescueId }) => {
        const actor = game.actors.get(f.actorIds[0]);
        const tray = game.cardrpg.openTray(actor);
        if (!tray) throw new Error(`Could not open the stabilization tray for ${actor?.name ?? f.actorIds[0]}`);
        canvas.tokens.get(f.tokenIds[1]).setTarget(true, { releaseOthers: true });
        tray.staged = [{ cardId: rescueId, half: "primary" }];
        await tray.options.actions.stabilize.call(tray);
        return game.actors.get(f.actorIds[1]).getFlag("cardrpg", "dyingState");
      }, { f: fixture, rescueId });
      return [
        ["a Grappled ally cannot accept a Move and no price is paid", !blocked.spent && blocked.cost === 0, true],
        ["the actor pays one card and one Stamina for the ally's Move", move.spent && move.cost === 1, true],
        ["the Move is granted to the named ally rather than the actor", prepared.permission, true],
        ["the giver cannot pass an item to themselves", !self.spent && self.cost === 0, true],
        ["the giver pays the secondary and only the belt item leaves their sheet", pass.spent && pass.cost === 1
          && receipt.given && receipt.smoke, true],
        ["the potion reaches the other owner's belt intact", receipt.count === 2 && receipt.ready && !receipt.owner, true],
        ["a full belt sends the item to the pack and keeps both equipped items", passToPack.spent && pack, true],
        ["a player can stabilize a separately owned ally", rescued, "stable"]
      ];
    } finally {
      await context.close();
      if (fixture) await page.evaluate(async f => {
        const actors = f.actorIds.map(id => game.actors.get(id));
        const stacks = actors.flatMap(actor => LIVE.allStacks(actor)).map(stack => stack.id);
        await game.combats.get(f.combatId)?.delete();
        await LIVE.until(() => actors.every(actor => !LIVE.deckOf(actor, "actionHand").cards.size));
        await game.scenes.get(f.sceneId).deleteEmbeddedDocuments("Token", f.tokenIds);
        await Actor.deleteDocuments(f.actorIds);
        await Cards.deleteDocuments([...new Set(stacks)]);
        await User.deleteDocuments(f.userIds);
      }, fixture);
    }
  });

  await probe("Steam Veil quenches a partner and lasts until the caster's next turn", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, until } = LIVE;
      const { groundAt } = await import("/systems/cardrpg/module/ground.mjs");
      const { advantageFor } = await import("/systems/cardrpg/module/resolve.mjs");
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "steam" });
      const mind = scene.tokens.find(token => token.actorLink && token.actor.items.getName("Steam Veil"));
      const strength = scene.tokens.find(token => token.actorLink && token.id !== mind.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      const spell = mind.actor.items.getName("Steam Veil");
      const has = (actor, key) => actor.system.activeConditions.some(condition => condition.key === key);
      let combat;
      let tray;
      try {
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id && mind.object && strength.object)) {
          throw new Error("The generated steam trial did not draw");
        }
        const square = { x: strength.object.center.x, y: strength.object.center.y };
        const at = point => groundAt(scene, point).effects.has("cover");
        tray = game.cardrpg.openTray(mind.actor);
        strength.object.setTarget(true, { releaseOthers: true });
        await tray.options.actions.playSlate.call(tray, new Event("click"), { dataset: { slateId: spell.id } });
        const dryCast = has(strength.actor, "wet") && !at(square);
        await spell.update({ "system.drained": false });
        await strength.actor.update({ "system.conditions": [] });

        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [strength, mind].map((token, i) => ({
          tokenId: token.id, actorId: token.actor.id, sceneId: scene.id, initiative: 20 - i
        })));
        await combat.startCombat();
        await combat.activate();
        const settled = token => until(() => {
          const at = `${combat.round}:${combat.turn}`;
          return combat.combatant?.tokenId === token.id && combat.getFlag("cardrpg", "turnDone") === at
            && token.actor.getFlag("cardrpg", "dealtAt") === at;
        });
        if (!await settled(strength)) throw new Error("Strength did not start combat first");
        await combat.nextTurn();
        if (!await settled(mind)) throw new Error("Mind's casting turn did not start");

        await strength.actor.update({ "system.conditions": [{ key: "burning", duration: 2, value: 2 }] });
        await mind.actor.items.getName("Scorch").update({ "system.drained": true });
        strength.object.setTarget(true, { releaseOthers: true });
        const cast = deckOf(mind.actor, "actionHand").cards.getName("Open the Book");
        tray.staged = [{ cardId: cast.id, half: "primary" }];
        await tray.options.actions.play.call(tray);
        const quenched = spell.system.drained && !has(strength.actor, "wet") && !has(strength.actor, "burning");
        const laid = at(square) && !at(mind.object.center);
        const covered = advantageFor(watcher.actor, strength.actor, { ranged: true }).reasons
          .includes("target is standing in cover");
        await combat.nextTurn();
        if (!await settled(strength)) throw new Error("Strength's next turn did not start");
        const persisted = at(square);
        await strength.update({ x: strength.x + scene.grid.size }, { animate: false });
        const east = { x: square.x + scene.grid.size, y: square.y };
        const stayed = at(square) && !at(east);
        await combat.nextTurn();
        if (!await settled(mind)) throw new Error("Mind's next turn did not start");
        return [
          ["the steam preset prepares Steam Veil alongside Scorch", mind.actor.system.spellSlots.max, 2],
          ["the spell on an ordinary target applies Wet alone", dryCast, true],
          ["a Cast against Burning extinguishes it and leaves no Wet", quenched, true],
          ["the cover is centered on the target's square", laid, true],
          ["ranged attacks read the steam as cover", covered, true],
          ["the steam survives the round rollover before Mind's turn", persisted, true],
          ["the steam stays in the square when the ally moves", stayed, true],
          ["the steam clears as the caster's next turn starts", await until(() => !at(square)), true]
        ];
      } finally {
        strength.object?.setTarget(false, { releaseOthers: false });
        await tray?.close();
        if (combat) {
          await combat.delete();
          await until(() => [mind, strength].every(token => deckOf(token.actor, "actionHand").cards.size === 0));
        }
        if (canvas.scene?.id !== previous.id) await previous.view();
        const actors = [...new Set(scene.tokens.map(token => game.actors.get(token.actorId)).filter(Boolean))];
        const stacks = actors.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await scene.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
      }
    });
  });

  await probe("the Third Landing fire trial springs a thrown pot with Shield Bash", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, available, until } = LIVE;
      const { resolveUse } = await import("/systems/cardrpg/module/resolve.mjs");
      const { groundAt, trapsAt } = await import("/systems/cardrpg/module/ground.mjs");
      const previous = canvas.scene;
      const scene = await game.cardrpg.buildThirdLandingTrial({ trial: "fire" });
      const { sceneX, sceneY, size } = scene.dimensions;
      const cell = (column, row) => ({ x: sceneX + (column + 0.5) * size, y: sceneY + (row + 0.5) * size });
      const setup = scene.tokens.find(token => token.actorLink && token.actor.items.getName("Striker Pot"));
      const payoff = scene.tokens.find(token => token.actorLink && token.id !== setup.id);
      const watcher = scene.tokens.find(token => token.actor.system.kind === "scrip-watcher");
      let tray;
      try {
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id
          && setup.object && payoff.object && watcher.object)) {
          throw new Error("The generated fire trial did not draw");
        }
        await watcher.actor.update({ "system.health.base": 6, "system.health.value": 6 });
        const pot = setup.actor.items.getName("Striker Pot");
        await resolveUse(setup.actor, { item: pot });
        const center = cell(3, 3);
        const [trap] = trapsAt(scene, center);
        const armed = !!trap && trapsAt(scene, cell(2, 3)).length === 0;
        const fate = deckOf(payoff.actor, "fate");
        const neutral = available(fate).find(card => !card.system.special && card.system.value === 0);
        await neutral.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
        payoff.object.control({ releaseOthers: true });
        watcher.object.setTarget(true, { releaseOthers: true });
        tray = game.cardrpg.openTray(payoff.actor);
        const bash = deckOf(payoff.actor, "actionHand").cards.getName("Shield Bash");
        tray.staged = [{ cardId: bash.id, half: "primary" }];
        await tray.constructor.DEFAULT_OPTIONS.actions.play.call(tray);
        const landed = await until(() => watcher.x === center.x - size / 2 && watcher.y === center.y - size / 2);
        const burned = await until(() => !scene.regions.has(trap?.region.id)
          && watcher.actor.system.activeConditions.some(c => c.key === "burning"));
        const hasFire = point => groundAt(scene, point).zones.some(({ ground }) => ground.condition === "burning");
        return [
          ["the setup character starts facing east", setup.rotation, 90],
          ["the eastward throw spends the pot and arms only D4", armed && !setup.actor.items.has(pot.id), true],
          ["a hit shoves the Watcher south into D4", landed, true],
          ["the pot is spent and a living Watcher is Burning",
            burned && watcher.actor.system.health.value > 0 && trapsAt(scene, center).length === 0, true],
          ["fire reaches both corners and clears both players' starting squares",
            hasFire(cell(2, 2)) && hasFire(cell(4, 4)) && !hasFire(cell(1, 3)) && !hasFire(cell(3, 1)), true],
          ["the player shoving from D2 stays out of the fire",
            payoff.actor.system.activeConditions.some(c => c.key === "burning"), false]
        ];
      } finally {
        await tray?.close();
        if (canvas.scene?.id !== previous.id) await previous.view();
        const actors = [...new Set(scene.tokens.map(token => game.actors.get(token.actorId)).filter(Boolean))];
        const stacks = actors.flatMap(actor => allStacks(actor).map(stack => stack.id));
        await scene.delete();
        await Actor.deleteDocuments(actors.map(actor => actor.id));
        await Cards.deleteDocuments([...new Set(stacks)]);
      }
    });
  });

  await probe("Pull Them Down checks the target when its secondary resolves", async () => {
    return page.evaluate(async () => {
      const { hero, copyActor, deckOf, allStacks, until, resolveCondition } = LIVE;
      const scene = canvas.scene;
      const attacker = await copyActor(hero, "Follow-up probe attacker");
      const target = await Actor.create({ name: "Follow-up probe target", type: "npc",
        prototypeToken: { actorLink: true } });
      const tray = game.cardrpg.openTray(attacker);
      const hand = deckOf(attacker, "actionHand");
      const actions = tray.constructor.DEFAULT_OPTIONS.actions;
      let combat;
      let source;
      let victim;
      let fateDraws = 0;
      const hook = Hooks.on("cardrpgFateDrawn", event => { if (event.actor === attacker) fateDraws++; });
      try {
        const pool = await game.packs.get("cardrpg.decks").getDocument("nfIAB5yBnWRwobEb");
        const printed = pool.cards.getName("Pull Them Down").toObject();
        delete printed._id;
        delete printed._stats;
        const legacy = structuredClone(printed);
        delete legacy.system.secondary[0].requiresTarget;
        legacy.system.text = "The secondary only against a Prone or Grappled target.";
        const { sceneX, sceneY, size } = scene.dimensions;
        const tokens = await scene.createEmbeddedDocuments("Token", await Promise.all(
          [attacker, target].map(async (actor, index) => (await actor.getTokenDocument({
            x: sceneX + size * (1 + index), y: sceneY + size, actorLink: true, level: scene.initialLevel.id
          }, { parent: scene })).toObject())
        ));
        source = tokens.find(token => token.actorId === attacker.id);
        victim = tokens.find(token => token.actorId === target.id);
        if (!await until(() => source.object && victim.object)) throw new Error("The follow-up tokens did not draw");
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [source, victim].map((token, index) => ({
          tokenId: token.id, sceneId: scene.id, actorId: token.actor.id, initiative: 20 - index
        })));
        await combat.startCombat();
        /*
         * **Let the turn's own deal finish first.**  **[FOUND 2026-12-12]** Starting combat deals the
         * attacker's hand in the background, and this probe deals into the same hand straight
         * after: once in a full run the turn's deal moved a card the probe had just placed, and the
         * probe's next read threw *Card does not exist*. Trade Places waits on the same flag.
         */
        await until(() => attacker.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`,
          { tries: 200 });
        const deck = deckOf(attacker, "action");
        const { move } = await import("/systems/cardrpg/module/decks.mjs");
        const deal = async data => {
          const [card] = await deck.createEmbeddedDocuments("Card", [data]);
          await move(deck, hand, [card.id]);
          if (!await until(() => hand.cards.has(card.id))) throw new Error(`${data.name} did not reach the hand`);
          return hand.cards.get(card.id);
        };
        const followup = await deal(printed);
        const migrated = await deal(legacy);
        const knockdown = await deal({
          name: "Probe knockdown", type: "action", system: { primary: [{ condition: "prone", duration: 1 }] }
        });
        const legacyRequirement = migrated.system.secondary[0].requiresTarget.join("/");
        victim.object.setTarget(true, { releaseOthers: true });

        const before = attacker.system.stamina.value;
        tray.staged = [{ cardId: followup.id, half: "secondary" }];
        await actions.play.call(tray);
        const refused = [hand.cards.has(followup.id), fateDraws, attacker.system.stamina.value - before].join("/");

        tray.staged = [{ cardId: knockdown.id, half: "primary" }, { cardId: followup.id, half: "secondary" }];
        await actions.play.call(tray);
        const prone = [!hand.cards.has(followup.id), fateDraws, before - attacker.system.stamina.value].join("/");

        await combat.nextRound();
        /* **And the new round's deal too.** `nextRound` fires a hook nobody awaits, which refills
         * the hand while the next play is moving cards out of it. [2026-12-12] */
        await until(() => attacker.getFlag("cardrpg", "dealtAt") === `${combat.round}:${combat.turn}`,
          { tries: 200 });
        await target.update({ "system.conditions": [], "system.health.value": target.system.health.max });
        await resolveCondition(attacker, { step: { condition: "grappled", duration: 1 }, target });
        tray.staged = [{ cardId: migrated.id, half: "secondary" }];
        await actions.play.call(tray);
        return [
          ["an ineligible target leaves the card, Fate and stamina alone", refused, "true/0/0"],
          ["Prone from an earlier half makes the secondary legal and both cards pay", prone, "true/1/2"],
          ["a legacy copy gains the shipped restriction", legacyRequirement, "prone/grappled"],
          ["a Grappled target also permits the secondary", `${!hand.cards.has(migrated.id)}/${fateDraws}`, "true/2"]
        ];
      } finally {
        Hooks.off("cardrpgFateDrawn", hook);
        victim?.object?.setTarget(false, { releaseOthers: false });
        await tray.close();
        await combat?.delete();
        /* *Card ... does not exist* in three December full runs: the stacks went under the end of
         * the fight. See `LIVE.settled`. [2026-12-12] */
        await LIVE.settled([attacker, target]);
        await victim?.delete();
        await source?.delete();
        const stacks = [...allStacks(attacker), ...allStacks(target)];
        await Actor.deleteDocuments([attacker.id, target.id]);
        await Cards.deleteDocuments(stacks.map(stack => stack.id));
      }
    });
  });

  /*
   * **What a picture actually looks like once the page has drawn it.**  **[FIXED 2026-11-13]**
   *
   * Two complaints, and the source read correctly for both, which is the whole reason this probe
   * exists.
   *
   * **The art was at 14%.** Four separate rules painted an 86% scrim on the name row, both halves,
   * the front and the back -- five boxes that tile a card -- so what each rule called *a ground
   * under text* multiplied into a lid. No single declaration was wrong and the product of them
   * was: strong ink-on-cream drawings read as a faint stain. A composite of alphas is not a thing
   * anybody checks by reading CSS, so it is measured here.
   *
   * **And the gear had no pictures at all: `0 of 5`.** Not a styling fault -- the documents were
   * empty. Setup finds a slate by its tag and reuses it verbatim, so every Item made before art
   * was wired up kept the blank `img` it was born with, along with every copy embedded on an
   * actor. The decks had learned to come back in line; the slates had not.
   */
  await probe("the pictures reach the eye", async () => {
    const staged = await page.evaluate(() => LIVE.stageStrike());
    await page.waitForSelector(".cr-hud__play", { timeout: 20000 });
    const rows = await page.evaluate(async () => {
      const alphaOf = el => {
        const m = getComputedStyle(el).backgroundColor
          .match(/rgba?\(([^)]+)\)/);
        if (!m) return 0;
        const parts = m[1].split(",").map(Number);
        return parts.length > 3 ? parts[3] : 1;
      };
      const artOn = el => getComputedStyle(el).getPropertyValue("--cr-art").trim();
      const out = [];

      // What is left of a picture after everything the card lays over it.
      const faced = [...document.querySelectorAll(".cr-card")].filter(artOn);
      /* A staged half is deliberately solid -- it inverts to say *this one is in the stack* -- so
       * it is not a scrim and counting it would read as the fault this probe is about. */
      const covered = faced.flatMap(card =>
        [...card.querySelectorAll(".cr-card__name, .cr-half:not(.cr-half--staged),"
          + " .cr-card__front, .cr-card__back")].map(alphaOf));
      const worst = covered.length ? Math.max(...covered) : 0;
      out.push(["a card on the scene carries a picture", faced.length > 0, true]);
      /* A third is the floor, not the target: the wash is 0.6, which leaves 40%. The gap is
       * there so a rule laid over a card in future has to be deliberate about it. */
      out.push(["and at least a third of it is still visible",
        (1 - worst) >= 0.33 ? "at least 33%" : `${Math.round((1 - worst) * 100)}%`,
        "at least 33%"]);

      // The gear. `img` is the field, `--cr-art` is what the page did with it.
      const gear = LIVE.hero.items.filter(i => i.type === "item");
      const withImg = gear.filter(i => LIVE.artOf(i));
      out.push(["the hero carries gear at all", gear.length > 0, true]);
      out.push(["and every piece of it names a picture", withImg.length, gear.length]);

      const stacked = [...document.querySelectorAll(".cr-hud__play .cr-card--stacked")];
      const named = stacked.filter(artOn);
      out.push(["a card is staged in the play panel", stacked.length > 0, true]);
      /* By NAME, not by count. `4 of 5` sends you looking through five cards; the name of the one
       * that is bare is the whole answer. [2026-11-22] */
      const bare = stacked.filter(e => !artOn(e))
        .map(e => e.querySelector(".cr-card__title")?.textContent.trim() || "unnamed");
      out.push(["and every one of them wears its picture", bare.join(", ") || "all of them",
        "all of them"]);

      const urls = named.map(e => artOn(e).replace(/^url\(['"]?/, "").replace(/['"]?\)$/, ""));
      const codes = await Promise.all(urls.map(u =>
        fetch(u, { method: "HEAD" }).then(r => r.status).catch(() => 0)));
      out.push(["and the server serves it", [...new Set(codes)].join(",") || "none", "200"]);
      return out;
    });
    /* Said rather than assumed: every row below the stack depends on one being there, so a hand
     * with no Strike in it should report that and not three picture faults. */
    await page.evaluate(() => LIVE.unstage());
    /* **An expectation computed from the result is a check that cannot fail.**
     * **[FIXED 2026-12-01]** This read `staged ?? "a card"` on BOTH sides, so it was a tautology
     * whenever it passed and only said anything when it failed -- and `stageStrike` fetches a
     * Strike out of the deck now, so there is a fact to assert rather than a hope to report. */
    return [["a Strike was staged to look at", staged ? "a card" : "nothing in hand", "a card"],
      ...rows];
  });

  /*
   * **A condition is a card, and it had nothing on it.**  **[BUILT 2026-11-13]**
   *
   * Twenty-five of them, face up on the table all fight under a duration counting down, and they
   * were on no art shelf at all -- so the brief reported every piece in the game drawn while the
   * cards a player reads most often were blank paper with a word on them.
   *
   * A condition is the one card with no document behind it: it is a record on the actor read
   * against `CARDRPG.conditions`, so there is no `img` for `artOf` to find and nothing for
   * `artIn` to be handed. The path is resolved from the key instead, and this is the probe that
   * says the resolution survives the trip through the template -- which is exactly the half that
   * source-reading cannot answer.
   *
   * **Drawn as of 2026-11-13**, so it asks the server for the files like every other shelf. The
   * two allowances this probe shipped with -- no fetch here, and `art/conditions/` dropped from
   * the missing set -- are gone with the commission that justified them.
   */
  await probe("a condition wears a picture", async () => {
    const rows = await page.evaluate(async () => {
      const { hero } = LIVE;
      await LIVE.resolveCondition(hero, {
        step: { condition: "dazed", duration: 3 }, target: hero
      });
      await game.cardrpg.openTray(hero);
      /* The tray re-renders off the update; give the application its frame. */
      await LIVE.drawn(".cr-card--condition");
      const card = [...document.querySelectorAll(".cr-card--condition")][0];
      const art = card ? getComputedStyle(card).getPropertyValue("--cr-art").trim() : "";
      const url = art.replace(/^url\(['"]?/, "").replace(/['"]?\)$/, "");
      const every = Object.keys(LIVE.CARDRPG.conditions).map(k => LIVE.conditionArt(k));
      /* Every one of them, not only the one on screen: a condition nobody happens to be carrying
       * during this run is still a card somebody will draw tonight. */
      const codes = await Promise.all(every.map(p => fetch(foundry.utils.getRoute(p),
        { method: "HEAD" }).then(r => r.status).catch(() => 0)));
      return [
        ["the condition landed and is on a card", !!card, true],
        ["the card names a picture", url.includes("art/conditions/") ? "yes" : url || "nothing",
          "yes"],
        ["absolute from the server root, not from the stylesheet",
          url.startsWith("/") ? "yes" : "no", "yes"],
        ["and it is this condition's own", url.endsWith("/dazed.webp") ? "yes" : url, "yes"],
        ["every condition in the game has one", every.filter(Boolean).length,
          Object.keys(LIVE.CARDRPG.conditions).length],
        ["and no two of them share a file", new Set(every).size, every.length],
        ["and the server serves every one", [...new Set(codes)].join(","), "200"]
      ];
    });
    /* Put the hero back as it was found, or every probe after this one is reading a Dazed hero. */
    await page.evaluate(() => LIVE.hero.update({ "system.conditions": [] }));
    return rows;
  });

  /*
   * **The fate deck's eight faces, and the three cards that wore nothing at all.**
   * **[BUILT 2026-11-13]**
   *
   * Two separate things, in the one deck that is always face down.
   *
   * The faces are new: the shelf was argued out of the brief on the grounds that twenty cards
   * which are a number want a design rather than twenty pictures, and it is **eight** faces over
   * twenty cards -- the ratio the twist deck is already drawn at. The glyph stays the subject, so
   * what this asks is only that every rung resolves to its own file.
   *
   * The second is a defect of the kind this project keeps finding. **`addFateCards` built a card
   * with no `faces` and no `back`** -- so a Blessed's temporary Critical, a Cursed's temporary
   * Miss and Shadow Magic's permanent Wild were the three cards in a fate deck wearing Foundry's
   * placeholder, face down, in front of everybody. `fateCards` has carried the back since the
   * backs were drawn; a second builder of the same document is a second place to forget a field.
   *
   * **Drawn as of 2026-11-13**, so the files are fetched like every other shelf's; the allowance
   * this probe shipped with lasted about an hour.
   */
  /*
   * **The critical deck, whose exemption argued only half of itself.**  **[BUILT 2026-11-13]**
   *
   * The brief said it *needs neither faces nor a back* and then gave one reason: a card is turned
   * face up the instant a Critical lands and read out, so it is never face down in front of
   * anybody. That is an argument about the **back** -- which still stands, and is checked here,
   * because a back on this deck would be a picture nobody ever sees. Applied to the **face** the
   * same sentence runs the other way: this is the one card in the game that is only ever seen
   * face up, read out to the table, at the loudest moment a fight has.
   *
   * Asked of the built documents rather than of `critCardData`, because the two halves of the
   * claim live in one object literal and a probe that reads the source would pass on a deck that
   * was never created.
   *
   * **Drawn as of 2026-11-13**, so the faces are fetched like every other shelf's. Every shelf
   * in the game is now held to a 200, and the harness carries no art allowance at all.
   */
  await probe("the critical deck is faced and backless", async () => {
    return page.evaluate(async () => {
      const deck = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent") === "crit-deck")
        ?? game.cards.find(c => c.name === "Critical Deck");
      const cards = deck?.cards.contents ?? [];
      const faces = cards.map(c => c.faces?.[0]?.img ?? "");
      return [
        ["the world has a critical deck", cards.length > 0, true],
        ["every card wears a face",
          faces.filter(f => f.includes("art/cards/crit/")).length, cards.length],
        ["seven faces over twelve cards", new Set(faces).size, 7],
        /*
         * **Read off `_source`, not off the document.** `card.back.img` came back set on all
         * twelve: Foundry derives a back for every Card whether one was written or not, so the
         * live field cannot tell "this system prints none" from "core filled it in". The claim
         * being checked is the first of those, and `_source` is the only place it is visible.
         * It does not matter to a player either way -- this deck is never face down -- which is
         * the whole reason it has no back to print.
         */
        ["and this system prints no back on any of them",
          cards.filter(c => c._source.back?.img).length, 0],
        ["and the server serves every face", [...new Set(await Promise.all(
          [...new Set(faces)].map(p => fetch(foundry.utils.getRoute(p), { method: "HEAD" })
            .then(r => r.status).catch(() => 0))))].join(","), "200"]
      ];
    });
  });

  /*
   * **And the trap deck, on the same terms.**  **[BUILT 2026-12-03]**
   *
   * The critical deck's argument about a quieter moment: a trap card is turned over the instant
   * somebody walks into something, read out, and never looked at from behind. So it has faces and
   * no back, and both halves are asked of the built documents rather than of `trapCardData` -- a
   * probe that read the source would pass on a deck that was never created.
   *
   * **The seven faces are NOT fetched here, and that is the one difference from the deck above.**
   * The critical deck's pictures exist; these are commissioned and undrawn (`art-list.md`, the
   * trap shelf), so a server check would fail on art rather than on anything this change did. The
   * cards still NAME their files, which is what makes them appear in the shoot list -- and the
   * day the shelf is drawn, this probe wants the `server serves every face` row its twin has.
   */
  await probe("the trap deck is faced and backless", async () => {
    return page.evaluate(async () => {
      const deck = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent") === "trap-deck")
        ?? game.cards.find(c => c.name === "Trap Deck");
      const cards = deck?.cards.contents ?? [];
      const faces = cards.map(c => c.faces?.[0]?.img ?? "");
      const discard = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent")
        === "trap-discard");
      return [
        ["the world has a trap deck", cards.length, 12],
        ["and a discard for it", !!discard, true],
        ["every card is a trap card", cards.filter(c => c.type === "trap").length, cards.length],
        ["every card names a face",
          faces.filter(f => f.includes("art/cards/trap/")).length, cards.length],
        ["seven faces over twelve cards", new Set(faces).size, 7],
        /* Read off `_source` for the critical deck's reason: Foundry derives a back for every
         * Card whether one was written or not, so the live field cannot tell the two apart. */
        ["and this system prints no back on any of them",
          cards.filter(c => c._source.back?.img).length, 0],
        /* Four of the twelve do nothing but the damage, which is the old rule kept as a face. */
        ["and four of them are the plain one",
          cards.filter(c => !c.system.effect?.condition && !c.system.effect?.verb).length, 4]
      ];
    });
  });

  await probe("the fate deck wears its faces", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const deck = LIVE.deckOf(hero, "fate");
      const faces = deck.cards.contents.map(c => c.faces?.[0]?.img ?? "");
      const backs = deck.cards.contents.map(c => c.back?.img ?? "");
      const rungs = ["miss", "minusTwo", "minusOne", "zero", "plusOne", "plusTwo", "critical",
        "wild"];
      const every = rungs.map(k => LIVE.fateArt(k));

      /* The Wild is the one `addFateCards` builds, and the one that used to come out bare. */
      const before = deck.cards.size;
      await LIVE.addFateCards(hero, { special: "wild", count: 1, source: "the harness" });
      const wild = LIVE.deckOf(hero, "fate").cards.contents
        .find(c => c.system.special === "wild");
      const wildFace = wild?.faces?.[0]?.img ?? "";
      const wildBack = wild?.back?.img ?? "";
      if (wild) await wild.delete();

      return [
        ["the deck holds the fixed twenty", before, 20],
        ["every rung has a picture of its own", new Set(every).size, rungs.length],
        ["and none of them is empty", every.filter(Boolean).length, rungs.length],
        ["a card dealt by setup wears a face",
          faces.filter(f => f.includes("art/cards/fate/")).length, before],
        ["and the fate back", backs.filter(b => b.includes("backs/fate")).length, before],
        ["a card shuffled in later wears one too",
          wildFace.endsWith("/wild.webp") ? "yes" : wildFace || "nothing", "yes"],
        ["and is not the one card in the deck with no back",
          wildBack.includes("backs/fate") ? "yes" : wildBack || "nothing", "yes"],
        ["and the server serves every rung", [...new Set(await Promise.all(
          every.map(p => fetch(foundry.utils.getRoute(p), { method: "HEAD" })
            .then(r => r.status).catch(() => 0))))].join(","), "200"]
      ];
    });
  });

  /*
   * **And the decks fit on the scene.**  **[FIXED 2026-11-13]**
   *
   * The two columns are anchored from opposite ends -- the piles from the top, the action deck
   * from the hand's baseline -- and nothing related them, so below a window 924px tall the action
   * deck sat on top of Conditions. Measured at **1366x768**, which is the smallest window Foundry
   * will run in at all, so what is pinned is the worst case rather than this machine's.
   */
  await probe("the decks fit the window", async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__decks--action", { timeout: 20000 });
    const rows = await page.evaluate(() => {
      const box = sel => document.querySelector(sel)?.getBoundingClientRect();
      const left = box(".cr-hud__decks--left");
      const action = box(".cr-hud__decks--action");
      return [
        ["the pile column stops before the action deck starts",
          Math.round(Math.max(0, left.bottom - action.top)), 0],
        ["the action deck is on the screen", action.bottom <= window.innerHeight, true],
        ["the column starts on the screen", left.top >= 0, true],
        ["and a pile is still big enough to read a number on", Math.round(action.height) >= 110,
          true]
      ];
    });
    await page.setViewportSize({ width: 1600, height: 900 });
    return rows;
  });

  /*
   * **The HUD belongs to the fight that opened it.**  **[FIXED 2026-11-13]**
   *
   * Three hooks opened one and none closed it: `deleteCombat` was wired to *refresh* every tray,
   * so an ended encounter left a hand, four deck backs and a Play button lying on the scene for a
   * character nobody had selected.
   *
   * A real encounter is started and ended here rather than calling the closer directly, because
   * what was missing was never the closing -- it was the wiring, and a probe that calls the
   * function proves the half that was already fine.
   */
  await probe("the HUD belongs to the fight", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      /*
       * **Polled, not slept at.** A fixed wait of 600ms reported a close that had not finished:
       * `deleteCombat` handlers are not awaited by the caller, so the clock starts before the
       * closing does. This waits for the count to hold still instead of betting on a number.
       */
      const settled = async () => {
        let last = -1;
        let same = 0;
        for (let i = 0; i < 40 && same < 3; i++) {
          await new Promise(r => setTimeout(r, 100));
          const n = CardRPGTray.openTrays.length;
          same = n === last ? same + 1 : 0;
          last = n;
        }
        return last;
      };
      for (const t of CardRPGTray.openTrays) await t.close();

      /* A HUD opened by hand is the user's and survives the fight ending. */
      game.cardrpg.openTray(hero);
      const byHand = await settled();
      CardRPGTray.closeAfterFight();
      const kept = await settled();
      for (const t of CardRPGTray.openTrays) await t.close();

      /* And a real encounter, so the hooks are what is tested. */
      const token = (await hero.getTokenDocument({ x: 1000, y: 1000 })).toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();
      const duringFight = await settled();
      const owned = CardRPGTray.openTrays.map(t => String(t.openedByFight)).join(",");
      let fired = "no";
      Hooks.once("deleteCombat", () => { fired = "yes"; });
      await combat.delete();
      const afterFight = await settled();
      const stillThere = CardRPGTray.openTrays.map(t => String(t.openedByFight)).join(",");
      await placed.delete();

      return [
        ["a HUD opened by hand is open", byHand, 1],
        ["and the end of a fight is not its business", kept, 1],
        ["starting a fight opens one", duringFight, 1],
        ["the fight owns the HUD it opened", owned, "true"],
        ["the delete hook fires", fired, "yes"],
        ["what is left afterwards", stillThere || "nothing", "nothing"],
        ["and ending the fight takes it off the scene", afterFight, 0]
      ];
    });
  });

  /*
   * **And the names in the play panel are readable.**  **[FIXED 2026-11-13]**
   *
   * Two buttons in a 90px row left 30px for a name needing 54, so the panel read *den Sl* and
   * *ngswc*. Measured at 1366x768, where a card is at its smallest and the fault is at its worst.
   */
  await probe("the played items name themselves", async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await settle(page);
    await page.evaluate(() => LIVE.stageStrike());
    await page.waitForSelector(".cr-hud__play .cr-card__title", { timeout: 20000 });
    const rows = await page.evaluate(() => {
      const titles = [...document.querySelectorAll(".cr-hud__play .cr-card__title")];
      /*
       * **Both directions.** Width alone passed a name that had been allowed to wrap inside a
       * 30px column and was then clipped from below -- `ong` over `swor`, which measures as
       * fitting horizontally and is not readable by anybody.
       */
      const cut = titles.filter(t => t.scrollWidth > t.clientWidth + 1)
        .map(t => t.textContent.trim());
      const squashed = titles.filter(t => t.scrollHeight > t.clientHeight + 1)
        .map(t => t.textContent.trim());
      return [
        ["the panel names what is played", titles.length > 0, true],
        ["and no name is cut off at the side", cut.join(", ") || "none", "none"],
        ["nor clipped from below", squashed.join(", ") || "none", "none"]
      ];
    });
    await page.evaluate(() => LIVE.unstage());
    await page.setViewportSize({ width: 1600, height: 900 });
    return rows;
  });

  /*
   * **A stack is an action, and the stack is what counts.**  **[BUILT 2026-11-22]**
   *
   * Two rules met here and neither could be tested offline.
   *
   * The first is what a stack holds: gear used to join one the moment it was equipped, so the
   * starter Warrior's primary stood with a Longsword, a Wooden Shield and **a Healing Potion** in
   * it before a hand was dealt. The potion is the row worth having -- nothing about a Strike wants
   * it, and an engine that put it there was not answering a question anybody asked.
   *
   * The second is what a stack MEANS. The tray drew Strong into it with a cross on it, the cross
   * wrote to a Set, and the Set never left the tray -- so the +1 landed whatever the player
   * clicked. **The number on the card face is the assertion**, because it is what a player reads
   * before committing and it is rendered from the same set the resolver is handed. If the face
   * moves when the cross is clicked, the wiring is real.
   */
  await probe("a stack is an action, and the stack is what counts", async () => {
    const rows = [];

    /* Its own preconditions: later probes unequip weapons, and this one is about what is in hand. */
    const ready = await page.evaluate(async () => {
      const { hero } = LIVE;
      for (const name of ["Longsword", "Wooden Shield", "Healing Potion"]) {
        const it = hero.items.find(i => i.name === name && i.type === "item");
        if (it && !it.system.equipped) await it.update({ "system.equipped": true });
      }
      const strong = hero.items.find(i => i.name === "Strong" && i.type === "feature");
      const sword = hero.items.find(i => i.name === "Longsword");
      return {
        strongId: strong?.id ?? null,
        heavy: !!sword?.system.tags?.has?.("heavy"),
        sword: sword?.system.verbs?.strike?.value ?? null
      };
    });
    rows.push(["the hero holds a heavy sword that strikes",
      `${ready.sword}, heavy ${ready.heavy}`, "3, heavy true"]);
    rows.push(["and owns the feature that boosts it", !!ready.strongId, true]);

    /** The names in a play stack, which is most of what this probe reads. */
    const stackNames = () => page.evaluate(() =>
      [...document.querySelectorAll(".cr-hud__play .cr-card--stacked")]
        .map(e => e.querySelector(".cr-card__title")?.textContent.trim())
        .filter(Boolean).sort().join(", "));

    /* 1. Nothing staged. */
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.staged = [];
      tray.waved.clear();
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__play", { timeout: 20000 });
    rows.push(["nothing stands in a stack before a half is staged", await stackNames(), ""]);

    /* 2. A Strike staged: what serves it, and nothing else. */
    const staged = await page.evaluate(() => LIVE.stageStrike());
    rows.push(["a Strike is staged", !!staged, true]);
    const armed = await stackNames();
    rows.push(["the sword joins it", armed.includes("Longsword"), true]);
    /* The shield strikes for 1 -- a bash -- so it belongs in a Strike stack and gets an arrow. */
    rows.push(["and so does the shield, which can bash", armed.includes("Wooden Shield"), true]);
    rows.push(["and the free feature is in it at last", armed.includes("Strong"), true]);
    /* **The row this probe exists for.** */
    rows.push(["and the potion, which strikes nothing, is not",
      armed.includes("Healing Potion") ? "in the stack" : "out", "out"]);

    /* And the card says what it is worth, rather than *always on* beside a cross that removes it. */
    const boostNote = await page.evaluate(() => {
      const card = [...document.querySelectorAll(".cr-hud__play .cr-card--stacked")]
        .find(e => e.querySelector(".cr-card__title")?.textContent.trim() === "Strong");
      return card?.querySelector(".cr-note")?.textContent.replace(/\s+/g, " ").trim()
        ?? "no note";
    });
    rows.push(["and the boost card prints its value", boostNote, "+1 in this action"]);

    /** What the staged card promises, as the player reads it. */
    const faceSays = () => page.evaluate(() => [
      ...document.querySelectorAll(".cr-hud__play .cr-card--stacked .cr-card__line")
    ].map(e => e.textContent.replace(/\s+/g, " ").trim()).join(" | ") || "no line");

    /*
     * 3. **The number, with the feature in the stack and then waved out of it.**
     *
     * Read as a DIFFERENCE and not as a figure. The first version of this wanted *Strike 4* --
     * sword 3 plus Strong 1 -- and got *Strike 6*, because the live hero is carrying a Graven
     * tattoo worth +2 that an earlier probe put on. The absolute number is a fact about whatever
     * state the run has reached by here; Strong's own +1 is the claim, and it is the difference
     * the cross makes.
     */
    const strikeOn = text => Number(text.match(/Strike (\d+)/)?.[1] ?? NaN);
    const withStrong = strikeOn(await faceSays());
    await page.evaluate(id => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.waved.add(id);
      return tray.render();
    }, ready.strongId);
    const waved = strikeOn(await faceSays());
    rows.push(["the face prints a number at all", Number.isFinite(withStrong), true]);
    rows.push(["and waving the feature out moves it by exactly its value",
      withStrong - waved, 1]);
    rows.push(["and the card goes with it",
      (await stackNames()).includes("Strong") ? "still there" : "gone", "gone"]);

    /*
     * 4. **And the resolver agrees**, which is the half a grep cannot reach: the set the cross
     * writes to has to arrive at `collectBonuses` through two more hands. Asked of the resolver
     * directly with the three sets the tray can hand it, so the comparison is about `using` alone
     * and not about targeting, fate or armor.
     */
    const counted = await page.evaluate(() => {
      const { hero } = LIVE;
      const sword = hero.items.find(i => i.name === "Longsword");
      const strong = hero.items.find(i => i.name === "Strong");
      return {
        open: LIVE.collectBonuses(hero, "strike", sword, { using: null }).total,
        held: LIVE.collectBonuses(hero, "strike", sword, { using: new Set([strong.id]) }).total,
        none: LIVE.collectBonuses(hero, "strike", sword, { using: new Set() }).total
      };
    });
    /* Differences again, and the three of them pin the whole rule: a stack holding the feature
     * agrees with no stack at all, and one that does not is exactly its value lower. */
    rows.push(["the stack that holds it agrees with no stack at all",
      counted.held, counted.open]);
    rows.push(["and the stack without it is lower by the feature's value",
      counted.open - counted.none, 1]);
    /* The condition rides through either way, which is the exemption said out loud: a Graven
     * tattoo is done to you and has a duration, so declining it is not a move. */
    rows.push(["and whatever else is on the hero rides through regardless",
      counted.none >= 0 && counted.none === counted.open - 1, true]);

    /*
     * **A hand with two Strikes in it, made rather than hoped for.**
     *
     * The first version of the two rows below looked for a card with a Strike on its SECONDARY
     * half, and the starter deck holds exactly one -- *Weapon Swap*, one copy in sixteen -- so a
     * five-card hand had it about a third of the time. The rows passed on the run they were written
     * on and reported *no two Strikes in hand* on the next. **A test whose subject depends on the
     * deal is a test that reports the deal**, so the hand is given the case and handed back after.
     */
    const twoStrikes = await page.evaluate(async () => {
      const cards = LIVE.deckOf(LIVE.hero, "actionHand")?.cards?.contents ?? [];
      if (cards.length < 2) return { fail: `only ${cards.length} cards in hand` };
      const [a, b] = cards;
      const was = [a, b].map(c => ({
        id: c.id, primary: c.system.primary ?? [], secondary: c.system.secondary ?? []
      }));
      await a.update({ "system.primary": [{ verb: "strike" }] });
      await b.update({ "system.secondary": [{ verb: "strike" }] });
      return { firstId: a.id, secondId: b.id, was };
    });
    if (twoStrikes.fail) {
      rows.push(["a hand to stage two Strikes from", twoStrikes.fail, "two cards"]);
      await page.evaluate(() => LIVE.unstage());
      return rows;
    }
    rows.push(["a hand holding a Strike on each side", !!twoStrikes.secondId, true]);

    /*
     * 5. **Two Strikes, and the feature rides the one clicked first.** The order you click is the
     * order the halves resolve, so staging the secondary first has to move the feature to it --
     * the case *the primary* got wrong, and one no offline check could see.
     */
    const lead = await page.evaluate(async ({ firstId, secondId }) => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      const first = hand?.cards?.get(firstId);
      const second = hand?.cards?.get(secondId);
      if (!first || !second) return { skipped: "the staged cards went missing" };
      const tray = game.cardrpg.openTray(hero);
      tray.waved.clear();
      const whereStrong = async order => {
        /*
         * **Mark what is on the screen before asking for a new screen.**  [FIXED 2026-11-23]
         *
         * The wait below is *two stack panels with titles in them*, and after the first call of
         * this closure that is already true -- so the second call polled a condition the OLD
         * render had satisfied, read the stale panels, and reported `nowhere` for a feature that
         * was about to arrive in the right half. It failed exactly once in a full run and passed
         * on its own every time, which is the signature of a wait that cannot tell the two
         * renders apart.
         *
         * The previous fix replaced a fixed pair of frames with this condition and was a real
         * improvement; it was still a condition about the panel existing rather than about THIS
         * render having happened. Stamping the outgoing nodes is what makes the difference
         * observable: a panel carrying the stamp is one the browser has not replaced yet.
         */
        for (const panel of document.querySelectorAll(".cr-stack[data-half]")) {
          panel.dataset.probeStale = "yes";
        }
        tray.staged = order;
        await tray.render();
        /*
         * **And then wait until the panel has actually been drawn.**  [FIXED 2026-11-23]
         *
         * `await tray.render()` resolves when the application has handed its element over, which
         * is not the instant the browser has laid it out -- and the read on the next line asks a
         * question of a screen that may not exist yet. It fails the way a race fails: rarely, on
         * alternate runs, and reading as though the feature were broken. This read reported
         * `nowhere` for a stack it had just staged, and the one further down `NaN` for a number
         * the card prints.
         *
         * Confirmed against the shipped build before any of this session's work was in the tree:
         * the same two checks, on the same alternate runs. It is the probe that is wrong.
         *
         * **A fixed number of frames is the wrong wait** -- it was two, and two was enough until
         * it was not. What this needs is the condition itself: a stack panel with cards in it. The
         * poll is for cards being there at all, NOT for Strong being in the half the check wants,
         * so a feature in the wrong half still reports the wrong half rather than waiting for the
         * right one.
         */
        await LIVE.drawn(() => {
          const panels = [...document.querySelectorAll(".cr-stack[data-half]")];
          return panels.length >= 2
            && panels.every(h => h.querySelector(".cr-card__title") && !h.dataset.probeStale);
        });
        /* `data-half` rather than a class: the template writes the half as an attribute, and
         * sniffing it out of `className` found "secondary" nowhere and reported "primary" for
         * both. */
        const read = () => [...document.querySelectorAll(".cr-stack[data-half]")]
          .filter(h => [...h.querySelectorAll(".cr-card__title")]
            .some(t => t.textContent.trim() === "Strong"))
          .map(h => h.dataset.half)
          .join(",") || "nowhere";
        /*
         * **Read until it stops changing, not once.**  **[FIXED 2026-11-24]**
         *
         * Every wait this probe has had has been a statement about the panel EXISTING, and a
         * render that lands late replaces a panel that already existed and already had titles --
         * so each version was satisfiable by the previous staging's DOM. It failed about one run
         * in three, always on the second staging, always reporting `nowhere` for a feature that
         * arrived a moment later; the two fixes before this one (a pair of frames, then a poll
         * for titles, then stamping the outgoing nodes) each narrowed the window without closing
         * it.
         *
         * Two equal samples a frame-and-a-half apart is a statement about the screen having
         * SETTLED, which is the thing actually being waited for. It is deliberately not
         * outcome-aware: it agrees on `nowhere` as readily as on `secondary`, so a feature in the
         * wrong half is still reported as the wrong half rather than waited for until it moves.
         */
        /*
         * **[TRIED AND REVERTED 2026-11-28] A stronger settle made it worse, measured.**
         *
         * This loop agrees as soon as its own answer repeats and its answer is a single word, so
         * two consecutive `nowhere`s look settled while the panel is still arriving -- which is
         * what failed on 2026-11-27. The obvious next narrowing is to settle on a fingerprint of
         * every title and line in both stacks instead: not outcome-aware, and unable to be stable
         * before the panels are.
         *
         * **It took the suite from 741 of 741 to 736**, and the new failures were in these very
         * probes plus two about equipment elsewhere -- a longer wait lets more of the tray's own
         * async work land between the staging and the read, which is a different window rather
         * than a smaller one. So the flake stays recorded rather than half-fixed, and the next
         * attempt should start by asking what else is still running at this point.
         */
        let last = read();
        for (let i = 0; i < 20; i++) {
          await new Promise(r => setTimeout(r, 150));
          const again = read();
          if (again === last) return again;
          last = again;
        }
        return last;
      };
      const primaryFirst = await whereStrong([
        { cardId: first.id, half: "primary" },
        { cardId: second.id, half: "secondary" }
      ]);
      const secondaryFirst = await whereStrong([
        { cardId: second.id, half: "secondary" },
        { cardId: first.id, half: "primary" }
      ]);
      tray.staged = [];
      await tray.render();
      return { primaryFirst, secondaryFirst };
    }, twoStrikes);
    if (lead.skipped) {
      rows.push(["two Strikes in one hand to order", lead.skipped, "two of them"]);
    } else {
      rows.push(["clicking the primary first puts the feature there",
        lead.primaryFirst, "primary"]);
      rows.push(["and clicking the secondary first moves it", lead.secondaryFirst, "secondary"]);
    }

    /*
     * 6. **A weapon serves one Strike a turn.**
     *
     * The sword went to both Strikes before today, so a sword swung twice was twice the sword.
     * With the shield put away there is nothing left for the second one but the fist, and the fist
     * is Light -- so it collects no Strong, which is the balance of the whole rule: the first
     * Strike is the sword and its feature, the second is a flat 1 and whatever is true of the
     * character regardless.
     */
    const twice = await page.evaluate(async ({ firstId, secondId }) => {
      const { hero } = LIVE;
      const shield = hero.items.find(i => i.name === "Wooden Shield");
      if (shield) await shield.update({ "system.equipped": false });
      const hand = LIVE.deckOf(hero, "actionHand");
      const first = hand?.cards?.get(firstId);
      const second = hand?.cards?.get(secondId);
      if (!first || !second) return { skipped: "the staged cards went missing" };
      const tray = game.cardrpg.openTray(hero);
      tray.waved.clear();
      /* Stamped before the render, for the reason written over the same wait in the probe above:
       * panels left on the screen by the probe before this one satisfy the condition without this
       * render having happened at all, and the read then reports a number off the wrong staging --
       * `NaN`, as it happens, because the panel it read holds no Strike line. */
      for (const panel of document.querySelectorAll(".cr-stack[data-half]")) {
        panel.dataset.probeStale = "yes";
      }
      tray.staged = [
        { cardId: first.id, half: "primary" },
        { cardId: second.id, half: "secondary" }
      ];
      await tray.render();
      await LIVE.drawn(() => {
        const panels = [...document.querySelectorAll(".cr-stack[data-half]")];
        return panels.length >= 2
          && panels.every(h => h.querySelector(".cr-card__title") && !h.dataset.probeStale);
      });
      /*
       * **And settled here too**, for the reason written over the same read in the probe above: a
       * render that lands late replaces panels that already satisfied every wait, and this read
       * took a Strike number off the staging before it -- `NaN`, because the panel it read had no
       * Strike line at all.
       */
      /*
       * **[TRIED AND REVERTED 2026-11-28]** This sampler watches card TITLES while the number read
       * off the settled screen is a card **line**, so a panel can be title-stable with its lines
       * still arriving -- which is the `6 against NaN` this probe reported on 2026-11-27. Adding
       * the lines to the fingerprint is the obvious fix and it measured **worse**: see the note on
       * the same change in the probe above.
       */
      const sample = () => [...document.querySelectorAll(".cr-stack[data-half]")]
        .map(h => `${h.dataset.half}:${[...h.querySelectorAll(".cr-card__title")]
          .map(t => t.textContent.trim()).join("/")}`)
        .join("|");
      let seen = sample();
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 150));
        const again = sample();
        if (again === seen) break;
        seen = again;
      }
      /* Per half: the weapons drawn into it, and the Strike number its card prints. */
      const read = which => {
        const box = document.querySelector(`.cr-stack[data-half="${which}"]`);
        const names = [...(box?.querySelectorAll(".cr-card__title") ?? [])]
          .map(t => t.textContent.trim());
        const line = [...(box?.querySelectorAll(".cr-card__line") ?? [])]
          .map(e => e.textContent).join(" ");
        return { names, strike: Number(line.match(/Strike (\d+)/)?.[1] ?? NaN) };
      };
      /* The names of what the hero is actually holding, so the rows below can ask *is a weapon
       * drawn into this stack* instead of counting cards -- the stack also holds the action card
       * and any condition bearing on the half, and counting those reported two where the rule
       * cares about none. */
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped).map(i => i.name);
      return { primary: read("primary"), secondary: read("secondary"), held };
    }, twoStrikes);
    if (twice.skipped) {
      rows.push(["two Strikes to spend a weapon across", twice.skipped, "two of them"]);
    } else {
      rows.push(["the first Strike takes the sword",
        twice.primary.names.includes("Longsword"), true]);
      /* **The row the rule is for.** */
      rows.push(["and the second cannot have it again",
        twice.secondary.names.includes("Longsword") ? "it did" : "spent", "spent"]);
      rows.push(["and no gear at all is drawn into the second",
        twice.secondary.names.filter(n => twice.held.includes(n)).join(", ") || "none", "none"]);
      /* The fist is 1 and the sword is 3, so whatever else is true of this hero the first Strike
       * is strictly the better one -- read as an inequality because the hero's conditions move
       * both numbers together. */
      rows.push(["and the fist is the weaker Strike of the two",
        twice.primary.strike > twice.secondary.strike
          ? "weaker" : `${twice.primary.strike} against ${twice.secondary.strike}`, "weaker"]);
    }

    /* The two halves put back as they were dealt, so nothing downstream inherits a Strike this
     * probe wrote onto somebody else's card. */
    await page.evaluate(async ({ was }) => {
      const hand = LIVE.deckOf(LIVE.hero, "actionHand");
      for (const old of was ?? []) {
        await hand?.cards?.get(old.id)?.update({
          "system.primary": old.primary, "system.secondary": old.secondary
        });
      }
      const shield = LIVE.hero.items.find(i => i.name === "Wooden Shield");
      if (shield) await shield.update({ "system.equipped": true });
    }, twoStrikes);

    /*
     * 7. **And a character holding nothing can still Strike**, which was refused outright: the
     * resolver warned *nothing equipped can strike* while equipment.md had printed the fist's
     * value since the catalogue was written.
     */
    const empty = await page.evaluate(async () => {
      const { hero } = LIVE;
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped
        && (i.system.verbs?.strike?.value ?? null) !== null);
      for (const i of held) await i.update({ "system.equipped": false });
      const one = await LIVE.strikeInHand("primary");
      const tray = game.cardrpg.openTray(hero);
      tray.staged = one ? [{ cardId: one.id, half: "primary" }] : [];
      await tray.render();
      const box = document.querySelector(`.cr-stack[data-half="primary"]`);
      const line = [...(box?.querySelectorAll(".cr-card__line") ?? [])]
        .map(e => e.textContent).join(" ");
      const out = {
        staged: !!one,
        strike: Number(line.match(/Strike (\d+)/)?.[1] ?? NaN),
        /* And the fist is what the resolver would be handed, asked of the resolver itself. */
        fistStrong: LIVE.collectBonuses(hero, "strike", LIVE.BARE_HANDS, { using: null }).total
      };
      for (const i of held) await i.update({ "system.equipped": true });
      return out;
    });
    rows.push(["a Strike with empty hands is staged at all", empty.staged, true]);
    rows.push(["and it prints a number rather than refusing",
      Number.isFinite(empty.strike), true]);
    /* Light, so Strong is not in it -- the one number that keeps *Off-Hand Blow* worth printing. */
    rows.push(["and the fist collects no heavy feature", empty.fistStrong, 0]);

    await page.evaluate(() => LIVE.unstage());
    return rows;
  });

  /*
   * **The character sheet, which had three faults nobody could see from the source.**
   * **[FIXED 2026-11-13]**
   *
   * Stamina was on no sheet at all -- the stat that decides how many cards you may play existed
   * only in the combat HUD, with *Deck floor* sitting where a reader looked for it. The three
   * short lists were edited as one comma-separated string each. And the gear slot headings fell
   * through every rule this system writes onto the core sheet's pale display face, which is a
   * thing you can only find by looking at it, so the contrast is measured here rather than
   * admired.
   */
  await probe("the character sheet", async () => {
    await page.evaluate(() => LIVE.hero.sheet.render(true));
    await page.waitForSelector('input[name="system.stamina.value"]', { timeout: 20000 });
    const rows = [];

    rows.push(...await page.evaluate(() => {
      const { hero } = LIVE;
      const root = hero.sheet.element;
      const val = root.querySelector('input[name="system.stamina.value"]');
      const base = root.querySelector('input[name="system.stamina.base"]');
      const floor = root.querySelector('input[name="system.actionDeck.min"]');
      return [
        ["the sheet shows stamina at all", Number(val?.value), hero.system.stamina.value],
        ["and what it can go back up to", Number(base?.value), hero.system.stamina.base],
        ["the deck floor is a different number", Number(floor?.value) === hero.system.stamina.max
          ? "the same as stamina" : "its own", "its own"],
        ["and says so when you ask it",
          /not your stamina/.test(floor?.dataset.tooltip ?? "") ? "yes" : "no", "yes"]
      ];
    }));

    /* A list, added to and taken from, through the buttons a player uses. */
    const trainings = () => page.evaluate(() => [...(LIVE.hero.system.trainings ?? [])]);
    const before = await trainings();
    await page.fill('.cr-entries__add input[data-field="trainings"]', "lockpicks");
    await page.click('[data-action="addEntry"][data-field="trainings"]');
    await page.waitForFunction(n => (LIVE.hero.system.trainings ?? []).length > n, before.length,
      { timeout: 10000 }).catch(() => {});
    const added = await trainings();

    /* The same word again, in a different case: one training, not two. */
    await page.fill('.cr-entries__add input[data-field="trainings"]', "LOCKPICKS");
    await page.click('[data-action="addEntry"][data-field="trainings"]');
    await new Promise(r => setTimeout(r, 600));
    const twice = await trainings();

    await page.click('.cr-entry__x[data-field="trainings"][data-index="'
      + (added.length - 1) + '"]');
    await page.waitForFunction(n => (LIVE.hero.system.trainings ?? []).length < n, twice.length,
      { timeout: 10000 }).catch(() => {});
    const removed = await trainings();

    rows.push(
      ["a training is added as an entry", added.includes("lockpicks"), true],
      ["the same one twice is still one", twice.length, added.length],
      ["and removing it by index removes that one", removed.includes("lockpicks"), false],
      ["leaving what was there alone", removed.length, before.length]
    );

    /* The gear headings, measured against the paper they sit on. */
    await page.click('[data-action="switchTab"][data-tab="gear"]');
    await page.waitForSelector(".cr-slot > h4", { timeout: 10000 });
    rows.push(...await page.evaluate(() => {
      const lum = c => {
        const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => {
          const x = v / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const head = document.querySelector(".cr-slot > h4");
      let behind = head.parentElement;
      let bg = getComputedStyle(behind).backgroundColor;
      while (behind && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) {
        behind = behind.parentElement;
        bg = behind ? getComputedStyle(behind).backgroundColor : "rgb(255,255,255)";
      }
      const a = lum(getComputedStyle(head).color);
      const b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return [
        ["a gear slot names itself", head.textContent.trim().length > 0, true],
        ["and does it legibly", ratio >= 4.5 ? "yes" : `only ${ratio.toFixed(1)}:1`, "yes"]
      ];
    }));

    /* And Edit is behind the dots rather than shouting on every row. */
    await page.waitForSelector(".cr-menu__dots", { timeout: 10000 });
    const shown = () => page.evaluate(() =>
      [...document.querySelectorAll(".cr-menu__items")]
        .filter(m => getComputedStyle(m).display !== "none").length);
    const hidden = await shown();
    await page.click(".cr-menu__dots");
    await new Promise(r => setTimeout(r, 300));
    const opened = await shown();
    rows.push(
      ["Edit is out of the way until it is asked for", hidden, 0],
      ["and the dots are what asks", opened, 1]
    );
    await page.evaluate(() => LIVE.hero.sheet.close());
    return rows;
  });

  await probe("the level-up pane", async () => {
    const rows = await page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const { hero } = LIVE;
      const out = [];
      const wait = ms => new Promise(r => setTimeout(r, ms));

      /* A clean slate, so the frontier is the four Ways and the arithmetic below is readable. */
      await hero.update({ "system.nodes": ["root"] });
      game.cardrpg.levelUp(hero);
      await wait(900);
      const pane = [...foundry.applications.instances.values()]
        .find(a => a.constructor.name === "LevelUpPane");
      const root = pane?.element;
      out.push(["the pane opens", !!root, true]);
      if (!root) return out;


      /*
       * **Nothing is grabbable**, asked of cytoscape rather than of the source. The option is one
       * word and the consequence was a quarter of the graph coming away in somebody's hand: the
       * four Ways are compound parents, so dragging one drags its whole subtree, which is what
       * *panning only pans a subgraph* was.
       */
      out.push(["no node can be dragged out of place",
        pane.cy.nodes().filter(n => n.grabbable()).length, 0]);
      out.push(["and the territories are among the ones that cannot",
        pane.cy.nodes(":parent").length > 0, true]);

      const detail = () => root.querySelector(".cr-levelup__detail");
      const accept = () => root.querySelector("[data-action=accept]");
      /* Through cytoscape's own event, so the pane's real handler runs. */
      const tap = id => pane.cy.getElementById(id).emit("tap");
      /*
       * **And it opens on something.**  [BUILT 2026-11-14] It used to open on an empty panel
       * reading *tap a node*, with 237 boxes behind it; the arrows always knew where the takeable
       * ones were and nothing pressed one. Asked of the pane's own state rather than the DOM,
       * because what must be true is that a node is MARKED -- the panel following is the part
       * that already worked.
       */
      const opensOn = graph.frontier(graph.ownedIds(hero))
        .sort((a, b) => (graph.DEPTH.get(a) ?? 0) - (graph.DEPTH.get(b) ?? 0)
          || (graph.GRAPH.get(a)?.name ?? a).localeCompare(graph.GRAPH.get(b)?.name ?? b))[0];
      out.push(["and on a node you can actually take", pane.tentative, opensOn]);
      out.push(["with the panel showing it",
        detail().querySelector("h3")?.textContent, graph.GRAPH.get(opensOn)?.name]);
      out.push(["and Accept already live", accept().disabled, false]);

      /*
       * **What a node would open, lit on the map.** The panel has printed *Opens: …* as a list of
       * names since it was written, and on a graph of 237 the player then had to find each name
       * by eye. Asked of cytoscape rather than of the panel: the classes are the answer, and the
       * set of lit nodes has to be exactly the successors the engine knows about.
       */
      const lit = () => pane.cy.nodes(".opens").map(n => n.id()).sort();
      tap("origin.core");
      await wait(80);
      const leadsTo = [...(graph.SUCCESSORS.get("origin.core") ?? [])].sort();
      out.push(["reading a node lights what it opens", lit().join(", "), leadsTo.join(", ")]);
      out.push(["and the roads to them",
        pane.cy.edges(".opens-edge").length, leadsTo.length]);
      /* Moving on clears it, or yesterday's halo stays on the map behind today's. */
      tap("origin.fiord");
      await wait(80);
      out.push(["moving on clears the last one",
        lit().some(id => !(graph.SUCCESSORS.get("origin.fiord") ?? []).includes(id)), false]);
      /* An unavailable node answers the same question, which is most of what reading ahead is. */
      tap("shade.thief");
      await wait(80);
      out.push(["and an unavailable node answers it too", lit().length > 0, true]);

      /*
       * **And the half a player cannot undo.** An exclusive node shuts every branch its siblings
       * led to -- taking an origin closes the other fourteen and everything behind them -- and
       * that was a list of names beside a map that knew where all of them were.
       */
      const barred = () => pane.cy.nodes(".bars").map(n => n.id()).sort();
      tap("origin.core");
      await wait(80);
      const shuts = graph.wouldCloseIds("origin.core", graph.ownedIds(hero)).sort();
      out.push(["and what it would bar is lit too", barred().join() === shuts.join(), true]);
      out.push(["which for a place is the other fourteen and their trades",
        shuts.length > 14, true]);
      out.push(["and the two halos never name the same node",
        barred().some(id => lit().includes(id)), false]);
      /* A node that shuts nothing lights nothing: the halo is a warning, not decoration. */
      tap("shade.thief");
      await wait(80);
      out.push(["a node that bars nothing lights nothing", barred().length, 0]);

      /* Two creation bands, and they used to be called the same thing. */
      const bands = pane.cy.nodes(":parent").map(n => n.data("label"));
      out.push(["every band is named once",
        bands.length === new Set(bands).size ? "yes" : bands.sort().join(", "), "yes"]);
      out.push(["and creation is two of them",
        bands.filter(l => /Where you are from|What you did before/.test(l)).length, 2]);

      /* Nothing is grabbable, and everything is draggable-to-pan. */
      out.push(["and every element pans rather than moves",
        pane.cy.nodes().filter(n => !n.pannable()).length, 0]);


      /*
       * **Reading an unavailable node writes the panel.** `root` is owned, which makes it the
       * nearest node that is not available; it used to answer with a toast and leave the panel on
       * whatever was there before.
       */
      tap("root");
      await wait(80);
      out.push(["an owned node still says what it is",
        /Root|Birth/.test(detail().textContent) ? "yes"
          : detail().textContent.trim().slice(0, 40) || "nothing", "yes"]);
      out.push(["and which state it is in", !!detail().querySelector(".cr-levelup__state"), true]);
      out.push(["and reading it does not arm Accept", accept().disabled, true]);

      /* **The arrows step the engine's own frontier**, so they cannot offer what Accept refuses. */
      const want = graph.frontier(graph.ownedIds(hero)).length;
      const seen = new Set();
      for (let i = 0; i < want; i++) {
        root.querySelector('[data-action=stepChoice][data-dir="1"]').click();
        await wait(60);
        seen.add(pane.tentative);
      }
      out.push(["the arrows reach every choice there is", seen.size, want]);
      out.push(["and each one is a node the engine would accept",
        [...seen].every(id => graph.canTake(id, graph.ownedIds(hero))), true]);
      out.push(["the panel says where you are in the list",
        /\d+ \/ \d+/.test(root.querySelector(".cr-levelup__choice-at")?.textContent ?? ""), true]);

      /*
       * **And Accept is live.** It required an award counter that a GM raised from the sheet, so
       * to anybody who had not found that button it read as broken -- which is how it was
       * reported. The counter is retired; the only condition is a marked node.
       */
      out.push(["a marked node arms the button", accept().disabled, false]);

      /* The authored prose, which is what a Way node had none of, and where the Way leads. */
      tap("strength");
      await wait(80);
      out.push(["a Way says what it means", !!detail().querySelector(".cr-levelup__lore"), true]);
      /*
       * **And shows a picture of it.** The panel was prose and a list of grants, in a window whose
       * argument is that a level-up is a direction rather than a menu -- and a direction with no
       * picture is a menu with longer entries. Three shelves were commissioned for it: an origin is
       * a place, a background is a trade, a title is a person.
       *
       * This row reads the URL; the 200 is asked for by the response sweep above, which no longer
       * excuses `art/nodes/`. The two together are the whole promise: the pane names a file, and
       * the file is there.
       */
      const shownArt = () => {
        const el = detail().querySelector(".cr-levelup__art");
        const bg = el ? getComputedStyle(el).backgroundImage : "";
        return bg.includes("/art/nodes/title/") ? "yes" : bg.slice(0, 60) || "nothing";
      };
      /*
       * **The picture is one press away now.**  [2026-11-15] Picture and prose stacked came to
       * more than the panel on every node worth a picture, so the grants -- the half being read
       * to decide -- sat below the fold and the area scrolled. The panel shows one face at a
       * time and the whole area is the switch, with what the node DOES leading, because the pane
       * is open because somebody is deciding.
       *
       * So the probe presses it. The promise is unchanged: the pane names a file and the file is
       * there.
       */
      out.push(["what it means comes first", !!detail().querySelector(".cr-levelup__lore"), true]);
      out.push(["and no picture until it is asked for", !detail().querySelector(".cr-levelup__art"),
        true]);
      out.push(["and where it leads",
        /Knight|Berserker|Infantry/
          .test(detail().querySelector(".cr-levelup__leads")?.textContent ?? ""), true]);
      detail().click();
      await wait(60);
      out.push(["and a picture of its own", shownArt(), "yes"]);

      /*
       * **The name is read before the picture, not after it.**  [2026-11-14] A panel that opened
       * on an unfamiliar node showed an unlabelled illustration and the player had to look past
       * it to find out what they were looking at. Asked of the DOM order rather than the source,
       * because what matters is which one the eye reaches first.
       */
      const first = detail().firstElementChild;
      out.push(["the panel names the node before it shows one",
        first?.tagName?.toLowerCase() ?? "nothing", "h3"]);
      out.push(["and the picture is under the name",
        detail().querySelector("h3")?.nextElementSibling?.classList
          ?.contains("cr-levelup__art") ?? false, true]);
      /* Back to what it does, so the rows after this read the panel they expect. */
      detail().click();
      await wait(60);
      out.push(["and pressing it again gives the words back",
        !!detail().querySelector(".cr-levelup__lore"), true]);

      /*
       * **The legend is two columns and names the two shapes.** The map has drawn a title as a
       * hexagon since it was built and never said so, which left the one structural distinction
       * on it for the player to infer from 169 boxes.
       */
      const legend = root.querySelector(".cr-levelup__legend");
      out.push(["the legend is in two columns",
        getComputedStyle(legend).gridTemplateColumns.split(" ").length, 2]);
      out.push(["and names both kinds of node",
        !!legend.querySelector(".cr-swatch--major") && !!legend.querySelector(".cr-swatch--minor"),
        true]);
      /* And the map really does draw them differently, which is what the legend is promising. */
      const shapeOf = kind => pane.cy.nodes(`[kind = '${kind}']`)[0]?.style("shape");
      out.push(["a title is a different shape from a step toward one",
        shapeOf("major") !== shapeOf("minor")
          ? `${shapeOf("major")} vs ${shapeOf("minor")}` : "the same",
        "round-hexagon vs round-rectangle"]);

      /* Breadth-first was the nearest thing to `tiers` and the worse version of it. */
      const options = [...root.querySelectorAll("[name=layout] option")].map(o => o.value);
      out.push(["the layout picker offers", options.join(", "), "tiers, concentric, cose, grid"]);

      /*
       * **Where first, then what.** An occupation follows the origins it could have come out of,
       * so a blank sheet offers the places and the Ways and no trades at all -- and taking a
       * place opens some of the trades but not all twelve. Asked of the pane's own graph, because
       * what a player meets is the frontier and not the content list.
       */
      const blank = graph.ownedIds(hero);
      const atBirth = graph.frontier(blank);
      const isTrade = id => graph.GRAPH.get(id)?.exclusive === "background";
      out.push(["a blank sheet offers no occupation", atBirth.filter(isTrade).length, 0]);
      out.push(["but every place there is", atBirth.filter(
        id => graph.GRAPH.get(id)?.exclusive === "origin").length, 15]);
      const withPlace = new Set([...blank, "origin.wolfpeak"]);
      const opened = graph.frontier(withPlace).filter(isTrade);
      out.push(["a place opens some trades", opened.length > 0, true]);
      out.push(["and not all of them", opened.length < 12, true]);
      out.push(["the ones the place could have made",
        opened.map(id => graph.GRAPH.get(id).name).sort().join(", "),
        "Acolyte, Forester, Miner, Soldier"]);

      await pane.close({ animate: false });
      return out;
    });
    await page.evaluate(() => LIVE.hero.update({ "system.nodes": ["root"] }));
    return rows;
  });

  /*
   * **The release button, pressed.**  [BUILT 2026-11-13]
   *
   * `createStarterContent` is what a world runs to pick up a content change, and it now has a
   * button in the settings panel because once per release is the wrong cadence for a console call.
   * Everything about that button is a claim about somebody else's campaign, so it is run here
   * rather than read.
   *
   * The claim worth proving is **idempotence**, and the only honest way to prove it is to run the
   * thing twice: the second run must create nothing, repair nothing and rebuild nothing. That is
   * the same shape as the hand gate at the top of this file -- *ask twice, and the second answer
   * must be zero* -- and it is the shape a bug in this routine would break first, because every
   * mistake here looks like a duplicate rather than an error.
   *
   * The world this runs against is a copy, so a wrong answer costs a scratch directory.
   */
  await probe("the content rebuild", async () => {
    return page.evaluate(async () => {
      const menu = game.settings.menus.get("cardrpg.rebuildContent");
      const out = [
        ["the rebuild has a button in settings", !!menu, true],
        ["and no player is shown it", menu?.restricted, true],
        /* `registerMenu` only checks the class; the panel is what calls `new type()`, so this is
         * the one place the constructor is actually exercised. */
        ["and the panel can build its window", (() => {
          try { return !!new menu.type(); } catch (e) { return String(e.message).slice(0, 60); }
        })(), true]
      ];

      /*
       * **Twice, and the second one is the test.** This is where the content builders were found
       * to be editing the content: five NPC decks were rebuilt on every run and could never
       * settle, because Foundry fills a schema's defaults in on the object it is given and the
       * builders were handing it `INTENTS`' own arrays. See `own` in decks/carddata.mjs.
       */
      await game.cardrpg.createStarterContent();
      const again = await game.cardrpg.createStarterContent();
      out.push(["running it hands back a tally", typeof again?.actors, "number"]);
      out.push(["and a second run creates nothing",
        `${again.actors} actors, ${again.slates} slates`, "0 actors, 0 slates"]);
      out.push(["and repairs no pictures, because none are missing", again.pictures, 0]);
      out.push(["and rebuilds no deck, because none disagree",
        again.rebuilt.join(", ") || "none", "none"]);
      out.push(["and holds none back, because nothing is in play",
        again.held.join(", ") || "none", "none"]);
      return out;
    });
  });

  /*
   * **And the world opens at all.** Nine days of engine changes went in without one of them being
   * loaded, so the cheapest question worth asking is whether the system still boots -- which every
   * probe above depends on and none of them states.
   */
  /*
   * **Every slate wears its picture, whoever made the document.**  [BUILT 2026-11-14]
   *
   * `slateData` stamps a path on when a slate is created and `resyncArt` repairs one made before
   * its art was drawn -- and both are writes, so both only ever reach the documents in front of
   * them. A world last rebuilt before the items were drawn showed a Dagger with a picture beside
   * a Leather Armor without one, and nothing in the source said so: the rule was right, the files
   * were there, the stamping had simply not happened to that document.
   *
   * `artOf` derives it now, so the question this asks is the honest one: not *was it stamped*,
   * but **does every slate on this character report a picture**. Blanked first, deliberately --
   * a probe that only passes on freshly stamped documents is the probe that missed this.
   */
  await probe("a slate with no stamp still finds its picture", async () => {
    return page.evaluate(async () => {
      const { hero, artOf } = LIVE;
      const slates = hero.items.filter(i => ["item", "feature", "spell"].includes(i.type));
      /* Named rather than counted: "6 of 7" sends you looking, and a name is the answer. */
      const blank = slates.filter(i => !artOf(i)).map(i => `${i.type}:${i.name}`);

      /* Take the stamp off one and ask again. */
      const victim = slates.find(i => i.type === "item" && artOf(i));
      const kept = victim.img;
      const want = artOf(victim);
      await victim.update({ img: "icons/svg/item-bag.svg" });
      const derived = artOf(victim);
      await victim.update({ img: kept });

      return [
        ["every slate the hero holds names a picture", blank.join(", ") || "none", "none"],
        ["and one wearing core's placeholder still does", derived || "nothing", want],
        ["which is the file the rule names", derived.startsWith("systems/cardrpg/art/"), true]
      ];
    });
  });

  /*
   * **The claim, which is the only source of advantage the engine cannot prove.**
   *
   * Three things have to hold and only the first is obvious: it reaches `advantageFor`; it does
   * not STACK, so a claim on top of a rule that already gives advantage is still one advantage;
   * and it CANCELS against disadvantage like every other source. The second and third are why it
   * is folded in through the same two booleans rather than added to the mode.
   */
  await probe("the claim", async () => {
    return page.evaluate(async () => {
      const { hero, advantageFor, setEdge, clearEdge, readEdge } = LIVE;
      await clearEdge(hero);
      const plain = advantageFor(hero, null, {}).mode;

      await setEdge(hero, 1, "high ground");
      const claimed = advantageFor(hero, null, {});
      const stored = readEdge(hero);

      await setEdge(hero, -1, "in the dark");
      const against = advantageFor(hero, null, {}).mode;

      /* Normal is the absence of a claim, not a third kind of one. */
      await setEdge(hero, 0);
      const cleared = readEdge(hero);

      return [
        ["with nothing claimed the draw is plain", plain, 0],
        ["a claim reaches the draw", claimed.mode, 1],
        ["and says who said it and why", stored.reason, "high ground"],
        ["and the reason is printed with the result",
          claimed.reasons.some(r => r.includes("high ground")), true],
        ["disadvantage can be claimed too", against, -1],
        ["and the middle state stores nothing", cleared, null]
      ];
    });
  });

  /*
   * **And it is spent by the action it was claimed for**, like a target or a staged half. A claim
   * that survived its own turn would be a permanent buff written in a UI control.
   */
  await probe("a claim is spent", async () => {
    return page.evaluate(async () => {
      const { hero, setEdge, readEdge, resolveAttack } = LIVE;
      const weapon = hero.items.find(i => i.type === "item" && i.system.equipped
        && i.system.verbs?.strike?.value !== null);
      await setEdge(hero, 1, "they have not seen me");
      const held = !!readEdge(hero);
      await resolveAttack(hero, { verb: "strike", item: weapon, targets: [hero] });
      return [
        ["it is there before the attack", held, true],
        ["and gone after it", readEdge(hero), null]
      ];
    });
  });

  /*
   * **A creature of a kind can be given a deck of its own.**  [MEASURED 2026-12-01]
   *
   * The gate on per-individual decks, asked of the running game rather than assumed -- the same
   * way `scene.regions` was asked before the ground scope leaned on it.
   *
   * **Why it matters.** `deckOf` reads `actor.system.decks[which]`, which is an **id**, and NPC
   * tokens are created with `actorLink: false`. So every goblin token inherits the one id and
   * every goblin shares one deck: that is not a drawing convention laid over the top, it is the
   * storage, and it is why core-rules draws one intent per **type** and why a Wound in a
   * creature's deck would be *fatal for a wound* -- one goblin's wound is the species' dead round.
   *
   * **What this asks** is whether an ActorDelta can override that id, so a creature can step onto
   * a deck of its own while its siblings keep the shared one. If it can, decks are shared by
   * default and individual on demand, the rule generalises to *one intent card per deck*, and
   * Forestall keeps the swarm design it was given. If it cannot, per-individual decks mean
   * duplicating the Actor and the sidebar fills with Goblin (2), Goblin (3).
   */
  await probe("a creature of a kind can carry a deck of its own", async () => {
    return page.evaluate(async () => {
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return [["the world has a creature", false, true]];
      const scene = canvas.scene;

      const shared = npc.system.decks?.intent ?? null;
      if (!shared) return [["and it has an intent deck wired", false, true]];

      const [one, two] = await LIVE.createInOrder("xy", scene, "Token", [
        (await npc.getTokenDocument({ x: 1500, y: 1500 })).toObject(),
        (await npc.getTokenDocument({ x: 1600, y: 1500 })).toObject()
      ]);
      const startedSame = one.actor.system.decks.intent === two.actor.system.decks.intent
        && one.actor.system.decks.intent === shared;

      /* A stack of its own, and the override written through the token's own actor -- which is
       * the delta, for an unlinked token. */
      const mine = await Cards.create({ name: "Private intent (probe)", type: "pile" });
      const mineId = mine.id;
      await one.actor.update({ "system.decks.intent": mineId });

      const nowOne = one.actor.system.decks.intent;
      const nowTwo = two.actor.system.decks.intent;
      const resolvedOne = LIVE.deckOf(one.actor, "intent")?.id ?? null;
      const resolvedTwo = LIVE.deckOf(two.actor, "intent")?.id ?? null;
      const baseLeftAlone = npc.system.decks.intent;

      await one.delete();
      await two.delete();
      await mine.delete();

      return [
        ["two tokens of one creature start on the same deck", startedSame, true],
        ["one of them can be given a deck of its own", nowOne, mineId],
        ["and its sibling is left on the shared one", nowTwo, shared],
        ["what deckOf resolves for it is the private stack", resolvedOne, mineId],
        ["and the shared stack for the sibling", resolvedTwo, shared],
        ["and the creature everything was copied from is untouched", baseLeftAlone, shared]
      ];
    });
  });

  /*
   * **A creature's own condition, and the first saving throw a creature has ever forced.**
   * **[BUILT 2026-12-01]**
   *
   * Two things that were measured as absent a day ago. `signature: { condition, intensity,
   * duration }` was in the NPC schema, authored on eight creatures, copied by `applyVariant` --
   * and **read by nothing**, so *Envenom*'s *it carries whatever you carry* resolved to a plain
   * Strike. And of the steps in the whole content that force a save, **26 were the players' and 0
   * were the creatures'**: every creature condition rode on an attack that connected or was an
   * opening, which is never resisted.
   *
   * So a player could not make a saving throw unless a GM improvised one, which is what made this
   * the gate on the approach-deck scope rather than one item in it.
   *
   * It sets the signature on a creature rather than hunting for one that has it: which creatures
   * carry one is content, pinned offline, and what this probe is for is the engine -- the
   * substitution, the save, and the line the table reads.
   */
  await probe("a creature's own condition, and a creature forcing a save", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return [["the world has a creature", false, true]];

      const wasSig = foundry.utils.duplicate(npc.system.signature ?? {});
      const wasHero = foundry.utils.duplicate(hero.system.conditions ?? []);
      const said = [...game.messages].map(m => m.id);

      await npc.update({ "system.signature": { condition: "poisoned", intensity: 2, duration: 3 } });
      await hero.update({ "system.conditions": [] });

      /* 1. The substitution: a step that says *my own* becomes an ordinary condition step, with the
       *    creature supplying all three numbers and the card keeping the resist. */
      const bare = { signature: true, resist: "might", dc: 5 };
      const filled = LIVE.signatureStep(bare, npc);
      /* And it leaves a step alone that does not ask, which is what lets every caller run it. */
      const untouched = LIVE.signatureStep({ verb: "strike" }, npc);

      /* 2. The save. The outcome is a fate draw and is NOT asserted -- what is asserted is that a
       *    saving throw happened and said so, which is the thing that did not exist. */
      await LIVE.resolveCondition(npc, { step: filled, target: hero });
      const card = [...game.messages].reverse()
        .find(m => !said.includes(m.id))?.content ?? "";
      const landed = (hero.system.conditions ?? []).find(c => c.key === "poisoned") ?? null;

      await npc.update({ "system.signature": wasSig });
      await hero.update({ "system.conditions": wasHero });
      const mine = [...game.messages].filter(m => !said.includes(m.id)).map(m => m.id);
      if (mine.length) await ChatMessage.deleteDocuments(mine);

      return [
        ["a step that says 'my own' gets the creature's condition", filled.condition, "poisoned"],
        ["and the creature's intensity", filled.intensity, 2],
        ["and the creature's duration", filled.duration, 3],
        ["while the card keeps the resist it printed", filled.resist, "might"],
        ["a step that does not ask is returned untouched", untouched.condition ?? "none", "none"],
        ["the creature forced a saving throw", /resists with/.test(card) ? "yes" : card || "nothing",
          "yes"],
        ["and it was resisted with the printed approach",
          /resists with Might/i.test(card) ? "yes" : "no", "yes"],
        ["and against the printed difficulty",
          /against 5/.test(card) ? "yes" : "no", "yes"],
        /* Saved and landed are both correct outcomes -- it is a fate draw -- so this asserts the
         * one thing that must hold either way: nothing lands that the creature did not print. An
         * expectation computed from the result would be a check that cannot fail, which is how a
         * probe comes to pass for ever while testing nothing. A Partial halves the DURATION, so
         * the key and the intensity are what to hold. */
        ["nothing lands that the creature did not print",
          !landed || (landed.key === "poisoned" && landed.value === 2), true]
      ];
    });
  });

  /*
   * **A saving throw reads what the target is carrying.**  **[BUILT 2026-12-01]**
   *
   * `drawFate` was handed a flat `0` on the save path, so a saving throw was the one fate draw in
   * the game no condition could touch. **Heckled's whole text is *you draw fate with
   * disadvantage***, and the moment it most obviously means is somebody trying to put something on
   * you.
   *
   * **The outcome is not asserted, the sentence is.** Whether the save lands is a fate draw; what
   * must hold is that the draw was swayed and that the line says so, because a save that quietly
   * drew two cards and kept the worse one is a result a table cannot audit. The plain save is
   * measured in the same breath, because a line that always says *disadvantage* says nothing.
   */
  await probe("a saving throw reads what the target is carrying", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return { ready: false };
      const was = foundry.utils.duplicate(hero.system.conditions ?? []);
      const said = [...game.messages].map(m => m.id);
      const step = { condition: "poisoned", duration: 1, resist: "might", dc: 5 };
      const latest = () => [...game.messages].reverse()
        .find(m => !said.includes(m.id))?.content ?? "";

      await hero.update({ "system.conditions": [] });
      await LIVE.resolveCondition(npc, { step, target: hero });
      const plain = latest();

      /* Heckled: *you draw fate with disadvantage*, with no approach named -- a heckle does not
       * say where it hurts, which is why it reaches a save about poison at all. */
      await hero.update({ "system.conditions": [{ key: "heckled", duration: 3 }] });
      await LIVE.resolveCondition(npc, { step, target: hero });
      const heckled = latest();
      const name = game.i18n.localize(LIVE.CARDRPG.conditions.heckled.label);

      await hero.update({ "system.conditions": was });
      const mine = [...game.messages].filter(m => !said.includes(m.id)).map(m => m.id);
      if (mine.length) await ChatMessage.deleteDocuments(mine);
      return { ready: true, plain, heckled, name };
    });
    if (!out.ready) return [["the world has a creature", false, true]];
    return [
      ["a plain save says nothing about advantage either way",
        /advantage/.test(out.plain) ? out.plain : "nothing", "nothing"],
      ["a Heckled target draws with disadvantage",
        /disadvantage/.test(out.heckled) ? "yes" : "no", "yes"],
      ["and the line names the condition that did it",
        out.heckled.includes(out.name) ? "yes" : "no", "yes"]
    ];
  });

  /*
   * **A Partial pays out the lesser condition, for its own duration.**  **[BUILT 2026-12-01]**
   *
   * The middle band of the save table, measured rather than reasoned about -- and a Partial cannot
   * be waited for, so the difficulty is fitted to the draw instead of the draw to the difficulty.
   *
   * **It asks the deck what it is about to deal.** `topOf` is the engine's own answer to *which
   * card comes off next* (it exists because a **Read** arranges an order), so the probe reads the
   * top card, works out what the save will score with it, and prints a difficulty one point above
   * that -- which is `short = 1`, the first rung of the Partial band. A Critical or a Miss decides
   * a save by itself, so one on top is dealt into the discard and the next card asked instead.
   *
   * **The first version of this planted a card with `reorderTop` and it did not hold.** The deck
   * reordered, the top two cards came back sharing a sort value, and the save drew a **Miss** --
   * so the first of the two rows measured a failed save and called it a Partial. Reading the deck
   * rather than arranging it needs no assumption about sort values at all, and the row that failed
   * is the reason this probe is written the way it is.
   *
   * **Both halves of the new rule**: a step that prints a number beside the lesser condition gives
   * that number, and a step that prints only a name falls back to the greater's duration -- which
   * is what every card in the catalogue did before the field existed.
   *
   * Every card this probe moves is put back, because a fate deck two cards short is a fate deck
   * somebody else's probe is counting.
   */
  await probe("a Partial gives the lesser condition for its own duration", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return { ready: false };
      const fate = LIVE.deckOf(hero, "fate");
      const discard = LIVE.deckOf(hero, "fateDiscard");
      if (!fate || !discard) return { ready: false };

      const was = foundry.utils.duplicate(hero.system.conditions ?? []);
      const said = [...game.messages].map(m => m.id);
      const score = LIVE.passiveScore(hero, "might");
      const swing = LIVE.CHECK_SWING ?? 2;
      const held = LIVE.available(fate).length;
      const moved = [];

      /* One save forced into the Partial band, returning what landed on the hero as text. */
      const partial = async step => {
        /* A Critical or a Miss answers the save on its own, so it is not the card to measure a
         * band with. Dealt off rather than hunted for, and put back at the end. */
        let top = LIVE.topOf(fate, 1)[0];
        while (top?.system.special) {
          const [gone] = await LIVE.moveTop(fate, discard, 1);
          if (gone) moved.push(gone.id);
          top = LIVE.topOf(fate, 1)[0];
        }
        if (!top) return "no ordinary fate card";
        const dc = score + (top.system.value ?? 0) * swing + 1;
        moved.push(top.id);
        await hero.update({ "system.conditions": [] });
        await LIVE.resolveCondition(npc, { step: { ...step, dc }, target: hero });
        return (hero.system.conditions ?? []).map(c => `${c.key} (${c.duration})`).join(", ");
      };

      const printed = await partial({
        condition: "grappled", duration: 2, resist: "might", lesser: "slowed", lesserDuration: 1
      });
      const inherited = await partial({
        condition: "grappled", duration: 2, resist: "might", lesser: "slowed"
      });

      /*
       * **And a real card, not a step this probe wrote.**  **[BUILT 2026-12-01]**
       *
       * The two rows above measure the rule; this one measures the **content**, which is the half
       * a synthetic step cannot reach. *Sweep the Leg* is the card the whole pass turns on: it
       * prints Prone (1), it already READS Off Balance in its own combo clause, and its Partial
       * now pays that opening -- so a half-sweep sets up the next sweep. Taken from the pool
       * rather than retyped, because a probe that retypes a card tests the typing.
       */
      const sweep = (LIVE.content.STRENGTH_POOL ?? [])
        .find(c => c.name === "Sweep the Leg")?.primary?.[0] ?? null;
      const card = sweep ? await partial(sweep) : "Sweep the Leg is not in the pool";

      await hero.update({ "system.conditions": was });
      const back = [...new Set(moved)].filter(id => discard.cards.get(id));
      if (back.length) await LIVE.move(discard, fate, back);
      const mine = [...game.messages].filter(m => !said.includes(m.id)).map(m => m.id);
      if (mine.length) await ChatMessage.deleteDocuments(mine);
      return { ready: true, printed, inherited, card, held,
        now: LIVE.available(fate).length };
    });
    if (!out.ready) return [["the world has a creature and a fate deck", false, true]];
    return [
      ["a lesser condition with a number of its own lands for that number",
        out.printed, "slowed (1)"],
      ["and one with no number lands for as long as the greater would have",
        out.inherited, "slowed (2)"],
      /* The content half: a card that prints Prone pays the opening it reads. */
      ["a real card's Partial pays the opening it prints", out.card, "offBalance (1)"],
      ["and the fate deck is as long as it was", out.now, out.held]
    ];
  });

  /*
   * **Invisible stops a single target, and an area still finds them.**  [RULED 2026-11-28]
   *
   * conditions.md printed *Enemies can't target you* for as long as there have been conditions and
   * the engine did something else entirely: `grantsAdvantage` handed the invisible figure
   * advantage on its own attacks, and nothing anywhere stopped one being targeted. It was the only
   * condition in the game whose written effect and implemented effect were different things.
   *
   * The clause beside it is what settled it: *ends early if you Strike or Cast* only makes sense
   * for a condition you are hiding behind, so an Invisible that is purely an attack bonus spends
   * itself on the attack it was buying.
   *
   * Four legs, because the ruling has four halves: the refusal, the area that is exempt, the
   * advantage that went with it, and the Shadow check that keeps it. **The ammunition leg is not
   * here** -- the *Silvered Head*'s `seesInvisible` is the one thing that buys past the refusal,
   * and this suite has no ammunition coverage at all (`grep -n ammo test/live.mjs` finds nothing),
   * so it is held by an offline pin on the line that reads it and is named here as the gap.
   */
  await probe("Invisible stops a single target and an area still finds them", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return [["the world has a creature to hide", false, true]];

      const weapon = hero.items.find(i => i.system?.verbs?.strike && i.system.equipped)
        ?? hero.items.find(i => i.system?.verbs?.strike);
      if (!weapon) return [["the hero holds something to swing", false, true]];

      const wasNpc = foundry.utils.duplicate(npc.system.conditions ?? []);
      const wasHero = foundry.utils.duplicate(hero.system.conditions ?? []);
      const saidBefore = [...game.messages].map(m => m.id);
      /*
       * **And their Health, because two of the legs below land a real blow.**
       * **[FIXED 2026-11-28]**
       *
       * The control leg and the area leg both have to actually resolve -- that is what makes
       * *struck* different from *refused* -- so this probe hits a real creature with a real weapon
       * twice. The first version did not put the Health back, and three probes four hundred lines
       * later failed: they build **unlinked** tokens from this same creature, an unlinked token's
       * synthetic actor copies whatever the base actor is carrying, and a creature that arrives in
       * a damage test already half dead reads 0 for damage it cannot take.
       *
       * Same rule as the equipped slots and the chat log before it: a probe leaves the world the
       * way it found it.
       */
      const hpNpc = npc.system.health.value;
      const hpHero = hero.system.health.value;

      /* Clear, so what the legs below read is what this probe set. */
      await npc.update({ "system.conditions": [] });
      await hero.update({ "system.conditions": [] });

      const plain = await LIVE.resolveAttack(hero,
        { verb: "strike", item: weapon, targets: [npc] });

      await LIVE.resolveCondition(npc, {
        step: { condition: "invisible", duration: 2 }, target: npc
      });
      const unseen = LIVE.carries(npc, "invisible");

      const refused = await LIVE.resolveAttack(hero,
        { verb: "strike", item: weapon, targets: [npc] });
      /* The same attack, widened to an area by the step -- the rule's own exception. */
      const byArea = await LIVE.resolveAttack(hero,
        { verb: "strike", item: weapon, targets: [npc], step: { area: 1 } });

      /*
       * And the advantage half, read off the attacker rather than the target.
       *
       * **With the Health put back first.**  **[FIXED 2026-12-10]** The two blows above can
       * leave the creature at 0, and a figure at 0 is derived Unconscious AND Prone since
       * `downedConditions` in data/actors.mjs. A melee swing at a Prone target has advantage,
       * so this read `target is Prone` and blamed Invisible for it.
       */
      await npc.update({ "system.conditions": [], "system.health.value": hpNpc });
      await LIVE.resolveCondition(hero, {
        step: { condition: "invisible", duration: 2 }, target: hero
      });
      const swings = LIVE.advantageFor(hero, npc, {});
      const sneaks = LIVE.conditionSway(hero, { approach: "shadow" });
      const recalls = LIVE.conditionSway(hero, { approach: "lore" });
      const attacks = LIVE.conditionSway(hero, {});

      await npc.update({ "system.conditions": wasNpc, "system.health.value": hpNpc });
      await hero.update({ "system.conditions": wasHero, "system.health.value": hpHero });
      const mine = [...game.messages].filter(m => !saidBefore.includes(m.id)).map(m => m.id);
      if (mine.length) await ChatMessage.deleteDocuments(mine);

      return [
        ["a creature with nothing on it can be struck", plain === null ? "refused" : "struck",
          "struck"],
        ["Invisible lands on it", unseen, true],
        ["and then a single target is refused", refused, null],
        ["while an area still finds them", byArea === null ? "refused" : "struck", "struck"],
        ["being unseen no longer sharpens your own swing", swings.mode, 0],
        ["it still helps you sneak", sneaks.advantage, true],
        ["and still does nothing for recalling a genealogy", recalls.advantage, false],
        ["and an attack is not one of the approaches it reaches", attacks.advantage, false]
      ];
    });
  });

  /*
   * **A Dazed creature loses the second step of its intent.**  [BUILT 2026-11-28]
   *
   * **Nothing in this suite had ever played an intent card**, which is how the defect under it
   * lived: `grep -n '"intent"' test/live.mjs` found one line, and that line counts the stacks a
   * creature is wired with. The monster tray has been the GM's whole interface to every creature
   * in a fight since 2026-11-14 and no probe had opened it.
   *
   * What it is pointed at: `NpcData#noSecondary` is commented *a monster loses its secondary to
   * Dazed too*, `refusesAction` reads it, and the refusal needs `half === "secondary"` -- which
   * all three NPC call sites hard-coded to `"primary"`. The getter was asked every round with the
   * one argument that can never make it true, so **Dazed did nothing to a creature**, and three of
   * its four appliers are player cards. Halted worked throughout, off the same getter pair and the
   * same routine, because a turn-wide ban does not care which half it is asked about.
   *
   * It checks the rule where the GM meets it -- the row greys out and the tooltip says why -- and
   * where the engine holds it, because a greyed button is not a rule (conditions.md 8).
   *
   * **It restores the intent stack to the action deck rather than to where it found it.** Nothing
   * else in the suite reads that stack, and an empty intent with a full deck is exactly the state
   * a round draws from, so this is the state before rather than a dirty one.
   */
  /*
   * **Marked runs both ways now.**  **[BUILT 2026-12-11]**
   *
   * Every reader of Marked was a player's card, so no creature set one. *Single It Out* is a
   * commander pointing a character out and *Close on the Mark* is its pack closing in, and the
   * Grey's *A Hand on the Shoulder* is Faith's first Mark. The steps are the content's own, played
   * through the engine's own functions: the validator already holds the pack to the content, and
   * what it cannot see is whether a condition laid BY a creature ON a character is one the
   * advantage rule then reads.
   */
  await probe("a creature Marks a character, and its pack closes with advantage", async () => {
    return page.evaluate(async () => {
      const { hero, content, resolveCondition, advantageFor, carries } = LIVE;
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc || !hero) return [["the world has a creature and a hero", false, true]];
      const intent = name => content.INTENTS.find(c => c.name === name);
      const point = intent("Single It Out")?.sequence?.[1];
      const close = intent("Close on the Mark")?.sequence?.find(st => st.when);
      const touch = content.FAITH_POOL.find(s => s.name === "A Hand on the Shoulder")?.effect;
      if (!point || !close || !touch) return [["the three pieces are in the content", false, true]];

      const heroWas = foundry.utils.duplicate(hero.system.conditions ?? []);
      const npcWas = foundry.utils.duplicate(npc.system.conditions ?? []);
      const since = new Set(game.messages.map(m => m.id));
      const clear = async () => {
        await hero.update({ "system.conditions": heroWas });
        await npc.update({ "system.conditions": npcWas });
      };
      try {
        await hero.update({ "system.conditions": [] });
        await npc.update({ "system.conditions": [] });
        const before = advantageFor(npc, hero, { when: close.when });

        await resolveCondition(npc, { step: point, target: hero });
        const marked = (hero.system.conditions ?? []).find(c => c.key === "marked");
        const after = advantageFor(npc, hero, { when: close.when });

        await resolveCondition(hero, { step: touch, target: npc });
        const touched = (npc.system.conditions ?? []).find(c => c.key === "marked");

        return [
          ["the commander's second step is a Mark", point.condition, "marked"],
          ["and the character carries it", carries(hero, "marked"), true],
          ["for one round", marked?.duration, 1],
          ["the pack had no advantage before it", before.reasons.some(r => /Marked/.test(r)), false],
          ["and has it against the Marked character", after.reasons.some(r => /Marked/.test(r)), true],
          ["the Grey's touch Marks the creature", carries(npc, "marked"), true],
          ["for two rounds", touched?.duration, 2]
        ];
      } finally {
        await clear();
        const said = game.messages.filter(m => !since.has(m.id)).map(m => m.id);
        if (said.length) await ChatMessage.deleteDocuments(said);
      }
    });
  });

  /*
   * **Judged, both sides of the table, and the breaths that carry something.**  **[BUILT 2026-12-11]**
   *
   * Three things the validator can count and cannot run. The Church's pair, played through the
   * engine's own functions as the Horde's is above. The Accuser's Ring on a real board, because
   * its whole difference from the Arrowhead is a distance and distance needs tokens. And a built
   * Wyvern and Dragon, because the statblock reaches a deck through `capsOf` at setup and a
   * signature the setup did not hand over is a sting that draws a plain Strike.
   */
  await probe("the Church judges, the ring reaches three squares, and a breath carries", async () => {
    return page.evaluate(async () => {
      const { hero, content, resolveCondition, advantageFor, carries, deckOf } = LIVE;
      const rows = [];
      const since = new Set(game.messages.map(m => m.id));
      const made = { actors: [], tokens: [] };
      const heroWas = foundry.utils.duplicate(hero.system.conditions ?? []);
      try {
        /* -- the Church's pair -- */
        const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
        const npcWas = foundry.utils.duplicate(npc.system.conditions ?? []);
        const intent = name => content.INTENTS.find(c => c.name === name);
        const accuse = intent("Accuse")?.sequence?.[1];
        const scourge = intent("Scourge the Accused")?.sequence?.find(st => st.when);
        await hero.update({ "system.conditions": [] });
        const before = advantageFor(npc, hero, { when: scourge.when });
        await resolveCondition(npc, { step: accuse, target: hero });
        const after = advantageFor(npc, hero, { when: scourge.when });
        rows.push(
          ["a zealot's accusation Judges the character", carries(hero, "judged"), true],
          ["the flagellants had no advantage before it", before.reasons.some(r => /Judged/.test(r)), false],
          ["and have it against the accused", after.reasons.some(r => /Judged/.test(r)), true]);
        await hero.update({ "system.conditions": heroWas });
        await npc.update({ "system.conditions": npcWas });

        /* -- the breaths and stings, built from the roster -- */
        const { buildMonster } = await import("/systems/cardrpg/module/setup.mjs");
        for (const [name, card, condition] of [["Wyvern", "Envenom", "poisoned"],
          ["Dragon", "Foul the Air", "burning"]]) {
          const existed = !!game.actors.getName(name);
          const beast = await buildMonster(name);
          if (!existed && beast) made.actors.push(beast.id);
          const names = (deckOf(beast, "action")?.cards ?? []).map(c => c.name);
          rows.push([`a built ${name} carries ${condition}`, beast?.system.signature?.condition, condition],
            [`and draws ${card}`, names.includes(card), true]);
        }

        /* -- the ring, on the board -- */
        const scene = canvas.scene;
        const size = canvas.grid.size;
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        const { playOpeningItem } = await import("/systems/cardrpg/module/opening-item.mjs");
        const accuser = await Actor.create({ name: "Ring Accuser", type: "character" });
        const quarry = await Actor.create({ name: "Ring Quarry", type: "npc",
          system: { health: { value: 10, base: 10 } } });
        const distant = await Actor.create({ name: "Ring Bystander", type: "npc",
          system: { health: { value: 10, base: 10 } } });
        made.actors.push(accuser.id, quarry.id, distant.id);
        const [ring] = await accuser.createEmbeddedDocuments("Item", [contentDocument(
          contentEntry("item", "Accuser's Ring"), { equipped: true, equippedTo: "fingers" })]);
        /* A ring made before it applied anything, as one in an existing world was. */
        const oldRing = contentDocument(contentEntry("item", "Accuser's Ring"), {});
        delete oldRing.system.active.opening;
        delete oldRing.system.active.range;
        const [older] = await quarry.createEmbeddedDocuments("Item", [oldRing]);
        rows.push(["an existing ring gains its opening and reach in Foundry",
          `${older.system.active.opening},${older.system.active.range}`, "judged,3"]);
        /* Two figures rather than one that moves, and both inside the scene's 38 by 19 squares:
         * a figure placed off the map is clamped onto its edge, and a probe about reach should
         * not also be a probe about where Foundry puts things. */
        const data = await Promise.all([[accuser, 20, 14], [distant, 24, 14], [quarry, 20, 17]]
          .map(async ([who, x, y]) =>
            (await who.getTokenDocument({ x: x * size, y: y * size, actorLink: true })).toObject()));
        const [from, away, to] = await LIVE.createInOrder("actorId", scene, "Token", data);
        made.tokens.push(from.id, away.id, to.id);
        await LIVE.until(() => canvas.tokens.get(to.id) && canvas.tokens.get(away.id));
        canvas.tokens.get(away.id).setTarget(true, { releaseOthers: true });
        const warned = [];
        const warn = ui.notifications.warn;
        ui.notifications.warn = (message, ...rest) => { warned.push(String(message)); return warn.call(ui.notifications, message, ...rest); };
        let far, near, farJudged;
        try {
        far = await playOpeningItem(accuser, ring);
        farJudged = carries(distant, "judged");
        canvas.tokens.get(to.id).setTarget(true, { releaseOthers: true });
        near = await playOpeningItem(accuser, ring);
        } finally { ui.notifications.warn = warn; }
        const judged = (quarry.system.conditions ?? []).find(c => c.key === "judged");
        rows.push(
          ["the ring carries the Judged opening", ring.system.active.opening, "judged"],
          ["and reaches three squares", ring.system.active.range, 3],
          ["four squares away, it refuses", `${far},${farJudged}`, "false,false"],
          ["and says how far it reaches", warned[0] ?? "nothing", "Accuser's Ring reaches 3 squares. Select an enemy within that."],
          ["three squares away, it Judges", `${near},${judged?.duration ?? 0}`, "true,1"],
          ["and the ring is drained", accuser.items.get(ring.id).system.drained, true],
          ["with nothing else refused", warned.slice(1).join(" | ") || "none", "none"]);
        game.user.targets.forEach(t => t.setTarget(false, { releaseOthers: false }));
        return rows;
      } finally {
        await hero.update({ "system.conditions": heroWas });
        if (made.tokens.length) await canvas.scene.deleteEmbeddedDocuments("Token", made.tokens);
        const stacks = made.actors.flatMap(id => LIVE.allStacks(game.actors.get(id))).map(st => st.id);
        if (made.actors.length) await Actor.deleteDocuments(made.actors);
        if (stacks.length) await Cards.deleteDocuments([...new Set(stacks)]);
        const said = game.messages.filter(m => !since.has(m.id)).map(m => m.id);
        if (said.length) await ChatMessage.deleteDocuments(said);
      }
    });
  });

  /*
   * **The other conditions pay off: Grappled, Poisoned, Wet, and a caster's curse.**  **[BUILT 2026-12-11]**
   *
   * Each new card reads a condition something else already sets, so what the validator cannot see
   * is whether the engine's own reader agrees: `advantageFor` for the advantage clauses, and
   * `effectMagnitude` for a second dose that lands twice as hard. And two built creatures, because
   * a Naga's swim and a Shaman's curse reach a deck only through `capsOf` at setup.
   */
  await probe("Grappled, Poisoned and Wet pay off, and a caster lays its curse", async () => {
    return page.evaluate(async () => {
      const { hero, content, advantageFor } = LIVE;
      const { effectMagnitude } = await import("/systems/cardrpg/module/resolve.mjs");
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc || !hero) return [["the world has a creature and a hero", false, true]];
      const rows = [];
      const made = [];
      const since = new Set(game.messages.map(m => m.id));
      const heroWas = foundry.utils.duplicate(hero.system.conditions ?? []);
      const npcWas = foundry.utils.duplicate(npc.system.conditions ?? []);
      const lay = (key) => [{ key, duration: 2, intensity: 1 }];
      const named = (list, name) => list.find(c => c.name === name);
      try {
        const knife = named(content.SHADE_POOL, "Held for the Knife")?.primary?.[0];
        const sick = named(content.INTENTS, "Strike the Sick")?.sequence?.[0];
        const dose = named(content.FAITH_POOL, "The Second Dose")?.effect;
        if (!sick || !dose) return [["the pieces are in the content", false, true]];

        await hero.update({ "system.conditions": [] });
        await npc.update({ "system.conditions": [] });
        const sickBefore = advantageFor(npc, hero, { when: sick.when });
        const doseBefore = effectMagnitude(dose, dose.intensity, npc);
        await hero.update({ "system.conditions": lay("poisoned") });
        const sickAfter = advantageFor(npc, hero, { when: sick.when });
        await npc.update({ "system.conditions": lay("poisoned") });
        const doseAfter = effectMagnitude(dose, dose.intensity, npc);
        rows.push(
          ["a venomous creature has no edge on a clean character", sickBefore.reasons.some(r => /Poisoned/.test(r)), false],
          ["and strikes a Poisoned one with advantage", sickAfter.reasons.some(r => /Poisoned/.test(r)), true],
          ["the Purple's dose lands once on a clean creature", doseBefore, 1],
          ["and twice on a Poisoned one", doseAfter, 2]);

        if (knife) {
          await npc.update({ "system.conditions": [] });
          const knifeBefore = advantageFor(hero, npc, { when: knife.when });
          await npc.update({ "system.conditions": lay("grappled") });
          const knifeAfter = advantageFor(hero, npc, { when: knife.when });
          rows.push(
            ["the knife has no edge on a free creature", knifeBefore.reasons.some(r => /Grappled/.test(r)), false],
            ["and has advantage on a Grappled one", knifeAfter.reasons.some(r => /Grappled/.test(r)), true]);
        } else rows.push(["Held for the Knife is in the Shade pool", false, true]);

        /* `buildMonster` hands back a creature the world already holds, deck and all, and the
         * smoke world has a Shaman dealt before its curse had a card. So the deck read is the one
         * setup deals from the actor's own statblock -- the same `deckFor` call, on real data. */
        const { buildMonster } = await import("/systems/cardrpg/module/setup.mjs");
        const { deckFor } = await import("/systems/cardrpg/module/monsters.mjs");
        for (const [name, cards] of [["Naga", ["Drag Under", "Call the Storm"]],
          ["Goblin Shaman", ["Lay It On"]], ["Mole Man Priest", ["Lay It On"]]]) {
          const existed = !!game.actors.getName(name);
          const beast = await buildMonster(name);
          if (!existed && beast) made.push(beast.id);
          const names = deckFor(beast?.system.capabilities ?? [], content.INTENTS, beast?.system.kind,
            { signature: beast?.system.signature?.condition ?? "" }).map(c => c.name);
          for (const card of cards) rows.push([`a built ${name} draws ${card}`, names.includes(card), true]);
        }
        const shaman = game.actors.getName("Goblin Shaman");
        rows.push(["and the Shaman's curse is Cursed", shaman?.system.signature?.condition, "cursed"]);
        return rows;
      } finally {
        await hero.update({ "system.conditions": heroWas });
        await npc.update({ "system.conditions": npcWas });
        const stacks = made.flatMap(id => LIVE.allStacks(game.actors.get(id))).map(st => st.id);
        if (made.length) await Actor.deleteDocuments(made);
        if (stacks.length) await Cards.deleteDocuments([...new Set(stacks)]);
        const said = game.messages.filter(m => !since.has(m.id)).map(m => m.id);
        if (said.length) await ChatMessage.deleteDocuments(said);
      }
    });
  });

  await probe("a Dazed creature loses the second step of its intent", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      /* **Named, because *the first NPC* is not a creature** -- the lesson *a monster attacks
       * from its HUD* records four hundred lines down, after one row in three failed there on a
       * Smash Beetle the collection happened to hand back. This probe runs before that world is
       * built and would have been right by luck. */
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc) return [["the world has a creature to daze", false, true]];

      const deck = LIVE.deckOf(npc, "action");
      const intent = LIVE.deckOf(npc, "intent");
      if (!deck || !intent) return [["and it has an action deck and an intent", false, true]];

      const wasConditions = foundry.utils.duplicate(npc.system.conditions ?? []);
      /* What this creature had said before, so the two cards below can be taken back: applying a
       * condition posts one spoken by whoever applied it, and a creature left talking is state. */
      const saidBefore = [...game.messages]
        .filter(m => m.speaker?.actor === npc.id).map(m => m.id);
      for (const tray of [...CardRPGTray.openTrays]) await tray.close();
      /* Clear it first, so what the rows show is the card this probe chose. */
      if (intent.cards.size) await LIVE.move(intent, deck, intent.cards.map(c => c.id));

      /* A two-step card by name rather than a draw: 14 of the 43 intents have two steps, so a
       * random one is a coin flip and a probe that passes half the time is worse than none. */
      const two = LIVE.available(deck).find(c => (c.system.sequence ?? []).length === 2);
      if (!two) return [["its deck holds a two-step intent", false, true]];
      const which = two.name;
      await LIVE.move(deck, intent, [two.id]);

      const rows = async () => {
        const tray = game.cardrpg.openTray(npc);
        await tray.render();
        await LIVE.drawn(".cr-card--intent .cr-half", tray);
        return [...(tray.element?.querySelectorAll(".cr-card--intent .cr-half") ?? [])]
          .map(el => ({
            playable: !!el.querySelector("button.cr-half__play"),
            /* **Every tooltip in the row, not the first one.** The first is the icon marker's,
             * which answered `sword-wound` -- so this read the picture's name and called it the
             * reason the step was refused. A row has three things that can carry one. */
            tips: [...el.querySelectorAll("[data-tooltip]")]
              .map(e => e.dataset.tooltip).join(" | ")
          }));
      };

      const whole = await rows();

      await LIVE.resolveCondition(npc, {
        step: { condition: "dazed", duration: 2 }, target: npc
      });
      const dazedFlag = !!npc.system.noSecondary;
      const hurt = await rows();
      /* The engine's own answer, which is the half a greyed button cannot give. */
      const refusedSecond = LIVE.refusesAction(npc, { half: "secondary", what: "a strike" });
      const keepsFirst = LIVE.refusesAction(npc, { half: "primary", what: "a strike" });

      await npc.update({ "system.conditions": wasConditions });
      const after = await rows();

      for (const tray of [...CardRPGTray.openTrays]) await tray.close();
      if (intent.cards.size) await LIVE.move(intent, deck, intent.cards.map(c => c.id));
      /* **And the creature stops talking.** Two chat cards go up here -- the Dazed landing and
       * the restore -- and *a monster attacks from its HUD* waits for this creature to speak. It
       * reads a baseline now, so this is belt as well as braces, and it is the rule the equipped
       * slots taught: a probe leaves the world the way it found it. */
      const mine = [...game.messages]
        .filter(m => m.speaker?.actor === npc.id && !saidBefore.includes(m.id)).map(m => m.id);
      if (mine.length) await ChatMessage.deleteDocuments(mine);

      return [
        [`the intent on the table has two steps (${which})`, whole.length, 2],
        ["and a creature that is whole can play both", whole.filter(r => r.playable).length, 2],
        ["Dazed reaches the creature's own getter", dazedFlag, true],
        ["it keeps the first step", hurt[0]?.playable, true],
        ["and loses the second", hurt[1]?.playable, false],
        ["which says why rather than just greying",
          /Dazed/.test(hurt[1]?.tips ?? "") ? "named" : hurt[1]?.tips || "nothing", "named"],
        ["the engine refuses a secondary too", refusedSecond, true],
        ["and refuses no primary", keepsFirst, false],
        ["and the step comes back when it does", after.filter(r => r.playable).length, 2]
      ];
    });
  });

  /*
   * **A transformation quarantines a card that is in the player's hand.**  [BUILT 2026-11-28]
   *
   * **The transformation had no live coverage whatsoever** -- `grep -n "ransform" test/live.mjs`
   * found nothing -- and it is a subsystem that moves a player's own cards out of play and is
   * supposed to put every one of them back.
   *
   * What it is pointed at: a card **in hand** leaves a shadow behind. Foundry keeps the original
   * in its home deck and marks it drawn, so the action deck lists the originals of everything the
   * player is holding, and `quarantineCards` visits the hand first and the deck second. Reading
   * `stack.cards` therefore found each held card twice, and the second was not a second copy:
   * `pass` refuses a drawn card out of a deck **for the whole call**, the shadow was flagged
   * before that so `endTransformation` would never clear it, and it was counted so the chat card
   * over-reported.
   *
   * **Latent rather than live**, and worth saying: no card in the content carries a `shape` step,
   * so nothing a player can play reaches this. The probe writes the step it needs, which is what a
   * probe is for -- the next card to carry one would have walked straight into it.
   */
  await probe("a transformation quarantines a card that is in hand", async () => {
    return page.evaluate(async () => {
      const resolve = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero, deckOf } = LIVE;
      const FORM = "transformation";

      /* The tray is one object for the whole run and so is the hero: an earlier probe may have
       * left a form on. */
      if (hero.getFlag("cardrpg", FORM)) await resolve.endTransformation(hero);

      const deck = deckOf(hero, "action");
      const hand = deckOf(hero, "actionHand");
      const shelf = deckOf(hero, "quarantine");
      if (!deck || !hand || !shelf) return [["the hero has the three stacks this needs", false, true]];
      if (!hand.cards.size) return [["the hero is holding a card to quarantine", false, true]];

      const name = hand.cards.contents[0].name;
      /* **Counted, not assumed.** The quarantine filter is by NAME and the starter deck carries
       * three copies of a Strike, so a hand very often holds two of the chosen name. The first
       * version of this probe expected one and read two, which is the filter working. */
      const held = hand.cards.filter(c => c.name === name).length;
      /*
       * **And the copies still in the deck, which a quarantine takes as well.**
       * **[FIXED 2026-11-28]**
       *
       * This probe asserted that the shelf ends up holding exactly the copies that were in hand,
       * and that is not what `quarantineCards` does: it visits the hand **and** the deck, so every
       * copy of the name goes out of play. It passed first time round because the name that came
       * up had no undrawn copies left in the deck, and failed the next run on a name that had one
       * -- a probe that depends on which card a shuffle dealt. The engine was right both times.
       */
      const undrawn = deck.cards.filter(c => c.name === name && !c.drawn).length;
      /*
       * **The shadows of the cards in hand, by id and captured now.** The claim this probe exists
       * for is about *these* cards: a held card leaves its original in the deck flagged `drawn`,
       * and the original must not be flagged, counted or moved. Asking afterwards which cards in
       * the deck carry the flag cannot answer it -- a copy legitimately taken out of the deck also
       * leaves a drawn original behind, and that one is **supposed** to carry the flag, which is
       * the second thing this probe got wrong.
       */
      const heldShadows = deck.cards
        .filter(c => c.name === name && c.drawn).map(c => c.id);
      const shadows = heldShadows.length;

      let threw = "none";
      try {
        await resolve.resolveShape(hero, {
          step: { shape: { transformation: "Doomfly", quarantine: { cards: [name] } } }
        });
      } catch (err) { threw = err.message; }

      const onShelf = shelf.cards.filter(c => c.name === name).length;
      const leftInHand = hand.cards.filter(c => c.name === name).length;
      const flaggedShadow = heldShadows
        .filter(id => deck.cards.get(id)?.getFlag("cardrpg", FORM)).length;
      const wore = !!hero.getFlag("cardrpg", FORM);

      await resolve.endTransformation(hero);
      const back = deckOf(hero, "actionHand").cards.filter(c => c.name === name).length;
      const shelfAfter = deckOf(hero, "quarantine").cards.size;
      const stillWorn = !!hero.getFlag("cardrpg", FORM);

      return [
        ["the held card is shadowed in its home deck", shadows >= 1, true],
        ["transforming does not throw", threw, "none"],
        ["and the form goes on", wore, true],
        ["every copy of it is on the quarantine shelf", onShelf, held + undrawn],
        ["and is out of the hand", leftInHand, 0],
        ["and the shadow of the one in hand is left alone", flaggedShadow, 0],
        ["ending it puts every one of them back in the hand", back, held],
        ["and leaves the shelf empty", shelfAfter, 0],
        ["and takes the form off", stillWorn, false]
      ];
    });
  });

  /*
   * **A Blast fills its footprint, and it burns the caster.**  [BUILT 2026-11-27]
   *
   * core-rules 11 says an Area *hits the target square and all squares within X of it*, and the
   * icon table says a Blast catches *everyone in the area -- enemies, allies and you, if you're in
   * it* where an Aimed area catches *only your enemies*. **None of it happened.** An area was
   * targeted by hand, `area` was read for the disadvantage and nothing else, and no code anywhere
   * computed a footprint -- so a player simply did not target themselves or their party and the
   * sentence cost nothing.
   *
   * It was found from the other side: `sim/combat_sim.py` had the same hole, and the Caster starter
   * deck read **+7.1** against the Warrior's until the simulator charged a caster for their own
   * Blast (../../../sim/analysis-2026-11-27.md).
   *
   * **And the armour half, which is a ruling rather than a footprint.** Charged through armour the
   * deterrent was switched off where it mattered: a caster in Plate took `max(0, 2 - 4)` from
   * their own wand, which is nothing. So a Blast you set off is not reduced by your armour. Armour
   * **5** against a wand that casts **2** would stop every point of it if it applied, which is
   * what makes a single point of Health lost here decisive rather than suggestive.
   *
   * Membership rather than a full list, because the board is shared with every probe above it and
   * a stray token in the footprint would fail a probe about the rule for a reason about the scene.
   */
  await probe("a Blast fills its footprint and burns the caster", async () => {
    return page.evaluate(async () => {
      const resolve = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const npc = game.actors.find(a => a.type === "npc");

      /*
       * **Two different bodies, and both of them NEW.**
       *
       * A footprint is a set of actors, so two tokens of one actor would read as one creature and
       * the probe would pass on half of what it is asking. And `areaTargets` measures from
       * `getActiveTokens()[0]`, which is whichever token Foundry lists first -- so an actor that
       * already has one somewhere else on this shared board would have been the centre instead of
       * the token this probe placed. **The first version of this probe used the world's own goblin
       * and measured a footprint around a token two probes away.**
       */
      const twins = [];
      for (const name of ["Probe Blast One", "Probe Blast Two"]) {
        twins.push(await npc.clone({ name }, { save: true }));
      }

      /*
       * And the caster is placed where the caster already is, rather than somewhere tidy: the hero
       * has a token on this board and it is the one the engine will measure from.
       */
      const made = [];
      let heroTok = hero.getActiveTokens()[0]?.document ?? null;
      if (!heroTok) {
        /*
         * **`actorLink: true`, said out loud.** An unlinked token carries its own synthetic actor,
         * so `token.actor` would not be the hero this probe holds -- the footprint would come back
         * correct and every identity test in it would read false, and the Health the cast took
         * would come off a copy. Which is exactly what the first version of this probe did, and
         * what sent `myself` into the resolver.
         */
        const doc = (await hero.getTokenDocument({ x: 1200, y: 1500 })).toObject();
        doc.actorLink = true;
        [heroTok] = await scene.createEmbeddedDocuments("Token", [doc]);
        made.push(heroTok);
      }
      const me = heroTok.actor;
      const place = async (actor, col) => {
        const doc = (await actor.getTokenDocument(
          { x: heroTok.x + col * grid, y: heroTok.y })).toObject();
        const [t] = await scene.createEmbeddedDocuments("Token", [doc]);
        made.push(t);
        return t;
      };
      /* In a row from the caster: one of them adjacent, the other a square beyond it. */
      const near = await place(twins[0], 1);
      const far = await place(twins[1], 2);

      const onNear = resolve.areaTargets(near.actor, 1, { actor: me }) ?? [];
      const onFar = resolve.areaTargets(far.actor, 1, { actor: me }) ?? [];
      const aimed = resolve.areaTargets(near.actor, 1, { aimed: true, actor: me }) ?? [];
      const both = list => list.includes(near.actor) && list.includes(far.actor);

      /*
       * **Armour is DERIVED**, summed from every worn slot in `prepareDerivedData` -- so
       * `update({"system.armor": 5})` wrote a field nothing reads and the first version of this
       * probe measured the hero's real Leather instead. It is a coat, so the probe puts on a coat.
       */
      const before = me.system.health.value;
      /*
       * **Every equipped item, recorded before anything is put on.**
       *
       * **[FIXED 2026-11-27]** The first version unequipped the body slot and re-equipped it, and
       * left the rest alone -- but a wand goes in **hands**, the slot has a capacity, and Foundry
       * bumps whatever was there to make room. So this probe handed the rest of the run a hero
       * with an empty weapon hand: a later probe reported a bare-handed Strike as **NaN** and a
       * Cast refused with *nothing equipped can cast*. The tray is one object for the whole run
       * and so is the hero, which this file already says twice about other state.
       *
       * So the whole equipped set is recorded and restored, not the one slot being written.
       */
      const equipped = me.items.filter(i => i.type === "item" && i.system.equipped)
        .map(i => i.id);
      /* The body slot holds one thing (config.mjs), and the hero is already wearing Leather. */
      const worn = me.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "body").map(i => i.id);
      for (const id of worn) await me.items.get(id)?.update({ "system.equipped": false });
      /*
       * **`slot`, not `equippedSlot`.** The latter is a GETTER -- `equippedTo || slot` -- so a
       * document created with it drops the key on the floor and the item lands in `pack`, which is
       * not worn and contributes no armour. The first version of this probe did exactly that and
       * then asserted the hero was wearing 5 while the sheet said 1.
       */
      const plate = (await me.createEmbeddedDocuments("Item", [{
        name: "Probe Blast Plate", type: "item",
        system: { equipped: true, slot: "body", armor: 5, tags: ["armor"] }
      }]))[0];
      const wearing = me.system.armor;
      const wand = (await me.createEmbeddedDocuments("Item", [{
        name: "Probe Blast Wand", type: "item",
        system: {
          equipped: true, slot: "hands", hands: 1, tags: ["arcane"],
          verbs: { cast: { value: 2, range: 4, area: 1, areaKind: "blast" } }
        }
      }]))[0];
      /* Twelve, because one Miss in twenty is a Blast that arrives nowhere. */
      for (let i = 0; i < 12; i++) {
        await resolve.resolveAttack(me, { verb: "cast", item: wand, targets: [near.actor] });
      }
      const burned = before - me.system.health.value;

      await wand.delete();
      await plate.delete();
      /* Back exactly as it was found, and that is the whole set rather than the slot written. */
      for (const id of equipped) await me.items.get(id)?.update({ "system.equipped": true });
      await me.update({ "system.health.value": before });
      for (const t of made) await t.delete();
      for (const t of twins) await t.delete();

      return [
        ["a Blast centred next to the caster catches them", onNear.includes(me), true],
        ["and both bodies in it", both(onNear), true],
        ["one centred a square further over does not", onFar.includes(me), false],
        ["and still catches both bodies", both(onFar), true],
        ["an Aimed area of the same size spares your own side", aimed.includes(me), false],
        ["and catches the same two enemies", both(aimed), true],
        /* The precondition said out loud, because without it the last row proves nothing: a
         * wand that casts 2 gets a point through Leather anyway. Five points of coat would stop
         * every one of them if armour applied at all. */
        ["the coat the probe put on is worn", wearing >= 5, true],
        ["and your own Blast goes through it", burned > 0, true]
      ];
    });
  });

  await probe("Rain wets the whole blast from one selected target", async () => {
    return page.evaluate(async () => {
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const { carries } = await import("/systems/cardrpg/module/resolve.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const previous = canvas.scene;
      const caster = await Actor.create({ name: "Probe Rain Caster", type: "character" });
      const npc = game.actors.find(actor => actor.type === "npc");
      const tray = new CardRPGTray(caster);
      let scene;
      try {
        const [rain] = await caster.createEmbeddedDocuments("Item", [
          contentDocument(contentEntry("spell", "Rain"), { prepared: true })
        ]);
        scene = await Scene.create({ name: "Probe Rain", width: 800, height: 400,
          tokenVision: false, grid: { type: CONST.GRID_TYPES.SQUARE, size: 100 } });
        const { sceneX, sceneY, size } = scene.dimensions;
        const tokenData = await Promise.all([caster, npc, LIVE.hero, npc].map(async (actor, index) => {
          const x = sceneX + [0, 1, 4, 5][index] * size;
          const token = await actor.getTokenDocument({ x, y: sceneY + size, actorLink: index === 0,
            level: scene.initialLevel.id }, { parent: scene });
          return token.toObject();
        }));
        const tokens = await scene.createEmbeddedDocuments("Token", tokenData);
        const [self, centre, ally, outside] = tokens.sort((a, b) => a.x - b.x);
        await scene.view();
        if (!await LIVE.until(() => canvas.ready && canvas.scene.id === scene.id && centre.object)) {
          throw new Error("The Rain probe canvas did not draw");
        }
        centre.object.setTarget(true, { user: game.user, releaseOthers: true });
        const figures = [self, centre, ally, outside];
        const healthBefore = figures.map(token => token.actor.system.health.value);
        await tray.options.actions.playSlate.call(tray, new Event("click"), { dataset: { slateId: rain.id } });
        const wet = token => carries(token.actor, "wet");
        return [
          ["Rain was cast", rain.system.drained, true],
          ["Rain wets the selected centre", wet(centre), true],
          ["Rain also wets the caster and the ally at the edge", wet(self) && wet(ally), true],
          ["Rain leaves a token beyond the edge dry", wet(outside), false],
          ["Rain does no damage to anyone", figures.every((token, i) =>
            token.actor.system.health.value === healthBefore[i]), true]
        ];
      } finally {
        for (const token of game.user.targets) token.setTarget(false, { user: game.user });
        await tray.close();
        if (canvas.scene?.id !== previous.id) await previous.view();
        await scene?.delete();
        await caster.delete();
      }
    });
  });

  await probe("Gust doubles its push against Frozen targets", async () => {
    return page.evaluate(async () => {
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero, copyActor, deckOf, allStacks, available, until } = LIVE;
      const previous = canvas.scene;
      const caster = await copyActor(hero, "Gust probe caster");
      const quarry = await Actor.create({ name: "Gust probe target", type: "npc" });
      const tray = new CardRPGTray(caster);
      let scene;
      try {
        const [gust] = await caster.createEmbeddedDocuments("Item", [
          contentDocument(contentEntry("spell", "Gust"), { prepared: true })
        ]);
        const legacy = contentDocument(contentEntry("spell", "Frost"), { prepared: true });
        legacy.system.effect.condition = "slowed";
        /* Saved before the world's five elements (2026-12-13): Frost was its own sphere then. */
        legacy.system.element = "frost";
        delete legacy.system.effect.intensity;
        delete legacy.system.effect.doubleWhen;
        const [frost] = await caster.createEmbeddedDocuments("Item", [legacy]);
        scene = await Scene.create({ name: "Probe Gust", width: 800, height: 300, tokenVision: false,
          grid: { type: CONST.GRID_TYPES.SQUARE, size: 100 } });
        const { sceneX, sceneY, size } = scene.dimensions;
        const tokens = await scene.createEmbeddedDocuments("Token", await Promise.all(
          [caster, quarry].map(async (actor, index) => (await actor.getTokenDocument({
            x: sceneX + index * 2 * size, y: sceneY + size, actorLink: true, level: scene.initialLevel.id
          }, { parent: scene })).toObject())
        ));
        const victim = tokens.find(token => token.actorId === quarry.id);
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id && victim.object)) {
          throw new Error("The Gust probe canvas did not draw");
        }
        const fate = deckOf(caster, "fate");
        const currentToken = () => canvas.tokens.get(victim.id).document;
        const { x: start, y: row } = currentToken();
        const checks = [["a prepared legacy Frost migrates to the new rule",
          `${frost.system.effect.condition}/${frost.system.effect.intensity}/${frost.system.effect.doubleWhen}`,
          "frozen/1/frozen"], ["and its old sphere is Water's now", frost.system.element, "water"]];
        for (const value of [1, 2]) {
          await quarry.update({ "system.conditions": [{ key: "frozen", value, duration: 1 }] });
          checks.push([`Frozen ${value} subtracts ${value} from Move 3`, quarry.system.moveAsPlayed(3).played, 3 - value]);
        }
        for (const [condition, miss, distance] of [["", false, 1], ["wet", false, 1],
          ["frozen", false, 2], ["frozen", true, 0]]) {
          const label = `${condition || "ordinary"} target on ${miss ? "a Miss" : "a hit"}`;
          await currentToken().update({ x: start, y: row }, { animate: false });
          await quarry.update({ "system.conditions": condition ? [{ key: condition, duration: 1,
            ...(condition === "frozen" ? { value: 1 } : {}) }] : [], "system.block": 2 });
          await gust.update({ "system.drained": false });
          const chosen = available(fate).find(card => miss ? card.system.special === "miss"
            : !card.system.special && card.system.value === 0);
          await chosen.update({ sort: Math.min(...fate.cards.map(card => card.sort ?? 0)) - 100 });
          canvas.tokens.get(victim.id).setTarget(true, { releaseOthers: true });
          const health = quarry.system.health.value;
          await tray.options.actions.playSlate.call(tray, new Event("click"), { dataset: { slateId: gust.id } });
          if (distance) await until(() => currentToken().x === start + size * distance);
          const moved = (currentToken().x - start) / size;
          const actual = moved === distance && currentToken().y === row ? moved
            : `${moved}, y ${row}→${currentToken().y}. ${game.messages.contents.at(-1)?.content}`;
          checks.push([label + " pays for the cast", gust.system.drained, true],
            [label + " moves the right distance", actual, distance],
            [label + " keeps Health and Block", `${quarry.system.health.value}/${quarry.system.block}`, `${health}/2`]);
        }
        return checks;
      } finally {
        for (const token of game.user.targets) token.setTarget(false, { releaseOthers: false });
        await tray.close();
        if (canvas.scene?.id !== previous.id) await previous.view();
        await scene?.delete();
        const stacks = [...allStacks(caster), ...allStacks(quarry)];
        await Actor.deleteDocuments([caster.id, quarry.id]);
        await Cards.deleteDocuments(stacks.map(stack => stack.id));
      }
    });
  });

  /*
   * **A monster is played from the HUD.**  [BUILT 2026-11-14]
   *
   * The window refused NPCs outright until today and sent the GM to a sheet that cannot attack
   * with anything, so the one actor in a fight nobody could play was every actor the GM was
   * playing. What this asks is what a GM asks: can I open it, and is there a button on a weapon.
   */
  await probe("the monster HUD", async () => {
    const opened = await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      const beast = game.actors.find(a => a.type === "npc");
      globalThis.LIVE.beast = beast;
      return !!game.cardrpg.openTray(beast);
    });
    await page.waitForSelector(".cr-npc", { timeout: 20000 });
    const rows = await page.evaluate(() => {
      const { beast } = LIVE;
      const strikes = [...document.querySelectorAll(".cr-npc__strike")];
      const stacks = document.querySelector(".cr-play__stacks");
      const name = document.querySelector(".cr-options__name")?.textContent ?? "";
      return [
        ["the HUD opens on a monster", true, true],
        ["and names it", name.includes(beast.name), true],
        ["it offers a button per weapon", strikes.length > 0, true],
        ["each one reading a value off the gear",
          strikes.every(b => /\d/.test(b.textContent)), true],
        ["and no play stacks, because a monster stages nothing", stacks, null]
      ];
    });
    rows.unshift(["the window agrees to open", opened, true]);
    await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      game.cardrpg.openTray(LIVE.hero);
    });
    return rows;
  });

  /*
   * **Selecting a token moves the window.**  [BUILT 2026-11-14]
   *
   * The second half of *there is no way to attack as a goblin*, and the half that is not about
   * monsters at all: the HUD kept drawing whoever it had opened on, so a GM running four heroes
   * could reach exactly one of them. Controlling a token is the gesture; what it has to produce
   * is a window showing that actor and no second window beside it.
   */
  await probe("the HUD follows the selection", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      const beast = game.actors.find(a => a.type === "npc");

      const place = async actor => {
        const doc = (await actor.getTokenDocument({ x: 1400, y: 1400 })).toObject();
        const [made] = await canvas.scene.createEmbeddedDocuments("Token", [doc]);
        return made;
      };
      const hero = await place(LIVE.hero);
      const other = await place(beast);

      /*
       * **Polled, because `render` is asynchronous.** The hook calls `openFor` synchronously and
       * the application only joins Foundry's registry once it has drawn, so reading the registry
       * on the next line reports the window that has not finished opening as no window at all.
       * The same lesson the fight-close probe above records, from the other direction.
       */
      const showing = async want => {
        for (let i = 0; i < 50; i++) {
          const ids = CardRPGTray.openTrays.map(t => t.actor.id);
          if (ids.length === 1 && ids[0] === want) return ids;
          await new Promise(r => setTimeout(r, 100));
        }
        return CardRPGTray.openTrays.map(t => t.actor.id);
      };

      hero.object.control({ releaseOthers: true });
      const first = await showing(LIVE.hero.id);
      other.object.control({ releaseOthers: true });
      const second = await showing(beast.id);

      /* Letting go of a token is not a request to put the window away. */
      other.object.release();
      await new Promise(r => setTimeout(r, 300));
      const afterRelease = CardRPGTray.openTrays.length;

      for (const t of CardRPGTray.openTrays) await t.close();
      await hero.delete();
      await other.delete();
      game.cardrpg.openTray(LIVE.hero);

      return [
        ["selecting a hero opens their HUD", first.join(","), LIVE.hero.id],
        ["selecting a monster moves it there", second.join(","), beast.id],
        ["and never leaves two of them up", second.length, 1],
        ["letting go closes nothing", afterRelease, 1]
      ];
    });
  });

  /*
   * **And the button on it resolves an attack.**  [BUILT 2026-11-14]
   *
   * The probe above proves the window draws. This one presses the thing a GM presses: target a
   * hero, click the monster's weapon, and ask whether the hero lost health. That is the sentence
   * *there is no way to attack as a goblin* turned into a measurement, and nothing short of
   * clicking it answers it -- the row renders fine whether or not the handler is wired.
   */
  /*
   * **A skill check, resolved end to end, which nothing here had ever done.**  [BUILT 2026-11-15]
   *
   * Every probe in this file was about combat or about the window, and `resolveCheck` is the
   * other half of the game. That is not a gap worth noting in passing: the one defect this
   * harness has ever caught that no source check could have is `attackCard` reading two free
   * names, and it was caught because something *ran* it. The check path had the same exposure and
   * nothing pointed at it.
   *
   * The floor is what makes it worth writing now. It renamed the variable the whole chain is
   * built from -- `base` became `printed`, and `base` came back meaning something slightly
   * different -- which is exactly the edit that reads correctly and resolves wrongly.
   *
   * **It reads the chain rather than the total**, because the total has a fate card in it. The
   * chain is everything before the draw, so it is the same string twice for the same inputs, and
   * it is the string that would be wrong if the floor were applied in the wrong place.
   */
  await probe("a trained hand does not fumble", async () => {
    return page.evaluate(async () => {
      const { hero, resolveCheck, SKILL_FLOOR, CARDRPG } = LIVE;
      const stacks = Object.values(hero.system.decks ?? {})
        .map(id => game.cards.get(id)).filter(Boolean);
      const all = stacks.flatMap(stack => stack.cards.contents).filter(c => c.type === "skill");
      const low = all.find(c => !c.system.wild && c.system.value === 1);
      const high = all.find(c => !c.system.wild && c.system.value === 3);
      /* The first line of the last message, which is the chain: everything before the fate card. */
      /*
       * **The check's own line, not whichever line happens to be newest.**  [2026-11-16]
       *
       * The arrival machinery runs from a hook that does not await it, so a Sidestep or a piece of
       * ground answering a token moved in an EARLIER probe can land its message in the middle of
       * this one. That was impossible while the hook silently did nothing; the moment it started
       * working, this probe read *Halted (1)* where it wanted *Might 1* -- once, and not again,
       * which is the worst kind of failure to leave lying about.
       *
       * A check prints its approach first, so the newest message beginning with one is the answer
       * however much has arrived since.
       */
      const approachLabels = Object.values(CARDRPG.approaches)
        .map(a => game.i18n.localize(a.label ?? "")).filter(Boolean);
      const firstLine = m => (m?.content?.match(/<p>(.*?)<\/p>/)?.[1] ?? "");
      const chain = () => {
        const mine = [...game.messages.contents].reverse()
          .find(m => approachLabels.some(l => firstLine(m).startsWith(l)));
        return firstLine(mine ?? game.messages.contents.at(-1))
          .replace(/&middot;/g, "\u00b7").replace(/&mdash;/g, "\u2014");
      };
      const label = a => game.i18n.localize(CARDRPG.approaches[a]?.label ?? a);

      await resolveCheck(hero, { approach: low.system.approach, dc: 5, card: low });
      const plain = chain();
      await resolveCheck(hero, {
        approach: low.system.approach, dc: 5, card: low, training: "lockpicks"
      });
      const lifted = chain();
      const liftedSaid = game.messages.contents.at(-1)?.content ?? "";
      /* The same claim on a card the floor cannot help, which is the half a floor gets wrong by
       * becoming a bonus. */
      await resolveCheck(hero, {
        approach: high.system.approach, dc: 5, card: high, training: "lockpicks"
      });
      const ceiling = chain();

      /* And the card's own clause: said out loud, and changing nothing. */
      const edged = all.find(c => c.system.edge && !c.system.wild);
      await resolveCheck(hero, {
        approach: edged.system.approach, dc: 5, card: edged
      });
      const quiet = chain();
      await resolveCheck(hero, {
        approach: edged.system.approach, dc: 5, card: edged, useEdge: true
      });
      const claimedEdge = ([...game.messages.contents].reverse()
        .find(m => /claimed/.test(m.content ?? "")) ?? game.messages.contents.at(-1))
        ?.content ?? "";

      return [
        ["an unclaimed 1 is worth 1", plain, `${label(low.system.approach)} 1`],
        ["a claimed training lifts it to the floor", lifted,
          `${label(low.system.approach)} ${SKILL_FLOOR} (printed 1, trained)`],
        ["and the claim is printed where the GM can see it",
          liftedSaid.includes("trained in lockpicks"), true],
        ["a 3 is not raised by it", ceiling, `${label(high.system.approach)} 3`],
        ["an edge changes no number", chain(), quiet],
        ["and is said out loud when it is claimed",
          claimedEdge.includes("edge claimed"), true],
        ["in the card's own words",
          claimedEdge.includes(edged.system.edge.slice(0, 24)), true]
      ];
    });
  });

  /*
   * **[RULED 2026-12-13] A secret, played on a check.** skill-rules 5: advantage on a check against
   * the one it is about, which cancels a disadvantage and does not stack, and then it is spent. The
   * chat line is what the GM rules on, so the probe reads it.
   */
  await probe("a secret buys advantage once", async () => {
    return page.evaluate(async () => {
      const { hero, resolveCheck } = LIVE;
      const all = Object.values(hero.system.decks ?? {}).map(id => game.cards.get(id))
        .filter(Boolean).flatMap(stack => stack.cards.contents).filter(c => c.type === "skill");
      const card = all.find(c => !c.system.wild);
      const [secret] = await hero.createEmbeddedDocuments("Item", [{
        name: "Baron Aldric", type: "secret",
        system: { about: "Baron Aldric", text: "Owes 400 gold to the Night Market." }
      }]);
      const said = () => game.messages.contents.at(-1)?.content ?? "";
      try {
        /* Both surfaces drawn, because a template that fails to compile fails only when drawn. */
        const slateSheet = await secret.sheet.render(true);
        const edits = !!slateSheet.element?.querySelector("input[name='system.about']")
          && !slateSheet.element?.querySelector("[name='system.active.text']");
        await slateSheet.close();
        const sheet = hero.sheet;
        sheet.tab = "notes";
        await sheet.render(true);
        const listed = [...(sheet.element?.querySelectorAll(".cr-secrets .cr-slate-row") ?? [])]
          .some(row => row.textContent.includes("Owes 400 gold"));
        await sheet.close();
        await resolveCheck(hero, { approach: card.system.approach, dc: 5, card, mode: -1, secret });
        const first = said();
        const spent = hero.items.get(secret.id)?.system.spent;
        await resolveCheck(hero, { approach: card.system.approach, dc: 5, card, secret: hero.items.get(secret.id) });
        const again = said();
        return [
          ["a secret's sheet edits who, what and spent, and nothing else", edits, true],
          ["and the Notes tab lists it", listed, true],
          ["the secret is named where the GM can see it", first.includes("played a secret about Baron Aldric"), true],
          ["and it cancels a called disadvantage", first.includes("advantage and disadvantage cancel"), true],
          ["and the check spends it", spent, true],
          ["a spent secret buys nothing", again.includes("played a secret"), false]
        ];
      } finally {
        await hero.items.get(secret.id)?.delete();
      }
    });
  });

  /*
   * **A dimmed card says why it is dimmed.**  [BUILT 2026-11-15]
   *
   * The rule is to dim rather than hide, *because hiding it would hide why it cannot be played* --
   * and the card then wore the same tooltip as every playable one, so the display kept it in
   * sight in order to explain itself and explained nothing.
   *
   * Driven because the claim is about what a player READS while hovering. The template could take
   * the right field and the field could be built from the wrong call, and only rendering a real
   * hand against a real call shows which. It also has to be true of BOTH kinds of card at once:
   * the playable one must still say how to play it.
   */
  await probe("a card that cannot go says so on hover", async () => {
    const rows = await page.evaluate(async () => {
      const checks = await import("/systems/cardrpg/module/checks.mjs");
      const decks = await import("/systems/cardrpg/module/decks.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const wait = ms => new Promise(r => setTimeout(r, ms));

      /*
       * **A hand with cards in it**, through the deck layer's own lookup rather than by matching a
       * stack's NAME: the hand is \`system.decks.skillHand\`, and the first version of this probe
       * looked for a stack called "Skill Hand", found nothing, and passed four assertions over an
       * empty list. An \`.every()\` on nothing is true.
       */
      const hand = decks.deckOf(hero, "skillHand");
      const deck = decks.deckOf(hero, "skill");
      if (hand.cards.size < 3) await decks.moveRandom(deck, hand, 3 - hand.cards.size);
      await wait(200);
      const held = [...hand.cards.contents].filter(c => !c.system.wild);
      /* An approach NOTHING in hand serves, so every plain card in it is dimmed at once. */
      const serves = new Set(held.map(c => c.system.approach));
      const other = ["might", "agility", "shadow", "wits", "lore", "presence"]
        .find(a => !serves.has(a));

      /* Called for the approach nothing in hand serves, so every plain card is dimmed. */
      await checks.setCall({ dc: 5, approaches: [other], mode: 0 });
      for (const t of CardRPGTray.openTrays) await t.close();
      await CardRPGTray.openFor(hero);
      await wait(700);
      const root = [...CardRPGTray.openTrays][0]?.element;
      /*
       * **The wild is read separately**, because it is the one card that answers every call: the
       * first version of this probe asserted that every card in hand went dim and failed 2 of 3
       * whenever a wild had been dealt. That is the rule working, so it is asserted rather than
       * worked around.
       */
      const tips = () => [...root.querySelectorAll(".cr-card--skill")]
        .map(el => ({
          mute: el.classList.contains("cr-card--mute"),
          wild: el.classList.contains("cr-card--wild"),
          tip: el.dataset.tooltip ?? ""
        }));
      const called = tips();

      await checks.clearCall();
      await wait(600);
      const open = tips();

      const plain = called.filter(c => !c.wild);
      const out = [
        /* Said out loud, because every row below it is vacuously true of an empty hand. */
        ["there is a hand to read", called.length >= 3, true],
        ["and plain cards in it", plain.length > 0, true],
        ["every card that cannot answer is dimmed",
          plain.filter(c => c.mute).length, plain.length],
        /* And the one card that is never the wrong card is not among them. */
        ["while the wild answers the call whatever it was",
          called.filter(c => c.wild).some(c => c.mute), false],
        ["and the dimmed tooltips name the card and the call",
          plain.filter(c => c.mute).every(c => c.tip.includes("cannot answer")), true],
        ["and say the card stays in your hand",
          plain.filter(c => c.mute).every(c => c.tip.includes("stays in your hand")), true],
        ["and do not tell you to play it",
          plain.filter(c => c.mute).every(c => !c.tip.startsWith("Play it")), true],
        ["with no call, every card says how to play it",
          open.every(c => c.tip.startsWith("Play it")), true],
        ["and none of them is dimmed", open.some(c => c.mute), false]
      ];
      for (const t of CardRPGTray.openTrays) await t.close();
      return out;
    });
    return rows;
  });

  await probe("skill cards play directly and offer optional modifiers separately", async () => {
    return page.evaluate(async () => {
      const { setCall, clearCall } = await import("/systems/cardrpg/module/checks.mjs");
      const { allStacks, deckOf, skillCardData } = await import("/systems/cardrpg/module/decks.mjs");
      const { WARRIOR_SKILLS } = await import("/systems/cardrpg/module/content.mjs");
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Skill Options");
      const tray = game.cardrpg.openTray(actor);
      tray.side = "skill";
      const selector = (action, card) => `[data-action="${action}"][data-card-id="${card.id}"]`;
      const dialog = () => document.querySelector("dialog .cr-check")?.closest("dialog");
      const call = approaches => setCall({ dc: 5, approaches, who: [actor.id] });
      try {
        await buildCharacterDecks(actor);
        const hand = deckOf(actor, "skillHand");
        const heave = WARRIOR_SKILLS.find(card => card.name === "Heave");
        const wild = WARRIOR_SKILLS.find(card => card.name === "Inspiration");
        const [quick, chosen, push, flexible] = await LIVE.createInOrder("name", hand, "Card",
          [heave, heave, heave, wild].map(skillCardData));
        await call(["might"]);
        await tray.render();
        await LIVE.drawn(selector("check", quick), tray);
        tray.element.querySelector(selector("check", quick)).click();
        const resolvedOnClick = await LIVE.drawn(() => !hand.cards.has(quick.id) || dialog());
        const skippedDialog = resolvedOnClick && !dialog();
        if (!skippedDialog) dialog()?.close();

        await call(["might"]);
        await LIVE.drawn(selector("checkOptions", chosen), tray);
        tray.element.querySelector(selector("checkOptions", chosen)).click();
        await LIVE.drawn(() => dialog()?.querySelector("select[name=push]"));
        const pushPicker = dialog()?.querySelector("select[name=push]");
        const canPush = !!pushPicker?.querySelector(`option[value="${push.id}"]`);
        const heldBeforeSubmit = hand.cards.has(chosen.id) && hand.cards.has(push.id);
        if (pushPicker) {
          pushPicker.value = push.id;
          dialog().querySelector("button[data-action=ok], button[type=submit]").click();
          await LIVE.drawn(() => !hand.cards.has(chosen.id) && !hand.cards.has(push.id));
        }

        await call(["might", "agility"]);
        await LIVE.drawn(selector("check", flexible), tray);
        tray.element.querySelector(selector("check", flexible)).click();
        await LIVE.drawn(() => dialog()?.querySelector("select[name=approach]"));
        const picker = dialog()?.querySelector("select[name=approach]");
        return [
          ["ordinary play resolves without a dialog even with another card that could push",
            skippedDialog && !hand.cards.has(quick.id), true],
          ["Modifiers shows the push and keeps both cards until confirmed",
            canPush && heldBeforeSubmit, true],
          ["confirming modifiers spends both the chosen card and its push",
            !hand.cards.has(chosen.id) && !hand.cards.has(push.id), true],
          ["a wild card still asks for one of the called approaches",
            [...(picker?.options ?? [])].map(option => option.value).sort().join(","),
            "agility,might"],
          ["a required approach choice leaves optional fields out",
            Boolean(dialog()?.querySelector("select[name=push], select[name=help]")), false]
        ];
      } finally {
        dialog()?.close();
        await clearCall();
        await tray.close();
        for (const stack of allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **Invisible helps you sneak, and nothing else.**  [BUILT 2026-11-15]
   *
   * `conditionSway` was split out so that Heckled -- *you draw fate with disadvantage* -- would
   * reach a check as well as an attack, and reading the flags rather than the keys took Invisible
   * along with it: being unseen became an advantage on all six approaches, which is the strongest
   * condition in the game arriving by accident.
   *
   * Driven rather than grepped because the question is about the ARITHMETIC. The narrowing could
   * be written correctly and still read the wrong approach, and both halves have to be true at
   * once: present on Shadow, absent on Might. A source check can see the filter; only running it
   * can see which side of the filter a check lands on.
   */
  await probe("Invisible helps you sneak and nothing else", async () => {
    return page.evaluate(async () => {
      const { hero, resolveCheck } = LIVE;
      const stacks = Object.values(hero.system.decks ?? {})
        .map(id => game.cards.get(id)).filter(Boolean);
      const all = stacks.flatMap(stack => stack.cards.contents).filter(c => c.type === "skill");
      const said = () => game.messages.contents.at(-1)?.content ?? "";
      const run = async approach => {
        const card = all.find(c => !c.system.wild && c.system.approach === approach);
        if (!card) return "no card";
        await resolveCheck(hero, { approach, dc: 5, card });
        return said().includes("checking while") ? "named" : "silent";
      };

      await hero.update({
        "system.conditions": [{ key: "invisible", duration: 2, creatorId: hero.id }]
      });
      const onShadow = await run("shadow");
      const onMight = await run("might");

      /* Heckled is the other half of the same reader, and it names no place it does not reach. */
      await hero.update({
        "system.conditions": [{ key: "heckled", duration: 2, creatorId: hero.id }]
      });
      const heckledMight = await run("might");
      await hero.update({ "system.conditions": [] });

      return [
        ["Invisible is read on a Shadow check", onShadow, "named"],
        ["and says nothing about a Might check", onMight, "silent"],
        ["while Heckled spoils whatever you were drawing for", heckledMight, "named"]
      ];
    });
  });

  /*
   * **A creature is hard to beat at some things and not at others.**  [BUILT 2026-11-15]
   *
   * Every creature in the roster carried the schema's initial `passive: 4`, and `passiveScore`
   * returned it for all six approaches -- so the opposed difficulty the GM's board offers was 4
   * for every creature in the game.
   *
   * Asked of `passiveScore` on documents that went through the pack round trip, which is the half a
   * source check cannot reach: the numbers are derived in Node and have to survive being written
   * to a pack, validated by the data model and read back off an Actor. A `SchemaField` the model
   * silently dropped would pass every check in the static suite.
   */
  await probe("a creature's six passive scores", async () => {
    return page.evaluate(async () => {
      const { passiveScore } = await import("/systems/cardrpg/module/resolve.mjs");
      const made = [];
      for (const name of ["Grey Assassin", "Smash Beetle"]) {
        made.push(game.actors.getName(name) ?? await game.cardrpg.buildMonster(name));
      }
      const [assassin, beetle] = made;
      const six = ["might", "agility", "shadow", "wits", "lore", "presence"];
      const read = a => six.map(k => passiveScore(a, k));

      return [
        ["a creature arrives with six scores and not one",
          new Set(read(assassin)).size > 1, true],
        ["sneaking past the assassin is the number the roster authored",
          passiveScore(assassin, "shadow"), 7],
        ["and past the beetle is not the same number",
          passiveScore(beetle, "shadow") < passiveScore(assassin, "shadow"), true],
        ["while overpowering the beetle is the harder of the two",
          passiveScore(beetle, "might") > passiveScore(assassin, "might"), true],
        ["and the weight class is what an unsaid approach falls back to",
          passiveScore({ system: { passive: 5, passives: {} } }, "lore"), 5]
      ];
    });
  });

  /*
   * **The GM can see and change them**, which this sheet could not do for the flat number either:
   * there was no passive field on it at all, so the knob that says how hard a creature is to hold,
   * trick or outrun was reachable only from the console.
   */
  await probe("and the NPC sheet offers them", async () => {
    const rows = await page.evaluate(async () => {
      const beast = game.actors.getName("Grey Assassin");
      await beast.sheet.render({ force: true });
      await LIVE.drawn("[name^='system.passives.']", beast.sheet);
      const root = beast.sheet.element;
      const boxes = [...root.querySelectorAll("[name^='system.passives.']")];
      const shadow = boxes.find(b => b.name === "system.passives.shadow");
      const out = [
        ["one box per approach", boxes.length, 6],
        ["the authored Shadow is the one shown", shadow?.value, "7"],
        ["and the weight class has a box of its own",
          !!root.querySelector("[name='system.passive']"), true],
        /* An empty box is not a missing number: it is the baseline, said where it is read. */
        ["and every box says what it would fall back to",
          boxes.every(b => b.placeholder === String(beast.system.passive)), true]
      ];
      await beast.sheet.close();
      return out;
    });
    return rows;
  });

  /*
   * **A character gets what their nodes said they would.**  [BUILT 2026-11-15]
   *
   * Two engine faults handed over nothing and said nothing: a character with no card stacks, and
   * a feature lookup that could not see `FEATURES`. Fixing them fixes the next character, so the
   * repair walks what somebody already owns.
   *
   * Driven because the claim is about DOCUMENTS appearing on a sheet and not appearing twice, and
   * idempotence is the half no grep can see: the second run has to find what the first one made.
   * The nodes are chosen here rather than taken from the hero, so that nothing in the set opens a
   * dialog -- a menu node would stop the probe dead waiting for somebody to pick.
   */
  /*
   * **[BUILT 2026-11-16] The two Tactics that are engine rules rather than prose.**
   *
   * For fifty of the fifty-two a Tactic is derived text: `tacticOf` reads the deepest title and the
   * sheet prints it. Two of them do not describe a position, they **set a casting rule aside** --
   * *Nothing to Prepare* and *One Hand Free* -- and that is a claim about a grant accumulator, a
   * data model and a getter all agreeing, which is the exact shape a grep passes and a game fails.
   *
   * So it is driven. Give the hero the school, read the flags off the document the browser built,
   * put Silenced on them and ask the **tray's own** blocked-icon set whether it stopped them. The
   * icon comes from config rather than being typed here, because the thing under test is whether
   * the exemption lifts whatever Silenced blocks, not whether somebody spelled the icon right.
   *
   * The baseline is the exemption rather than the free hand on purpose: an equipped ring can excuse
   * a free hand, so a world whose hero wears one would make that comparison meaningless. Nothing
   * but a node can grant the Silenced exemption, so nothing but a node can contaminate it.
   */
  /*
   * **[FOUND 2026-11-16] The GM's HUD was one turn behind, every turn.**
   *
   * Reported from a table as *there is no way to attack as a goblin* -- for the second time. The
   * rule that answers it was built on 2026-11-14 and reads correctly: a GM follows the turn
   * marker, so the acting combatant's HUD is the one on the screen. What it read was
   * \`combat.combatant\`, and **inside a \`combatTurn\` hook that is still the combatant whose turn
   * just ended** -- Foundry calls the hook from \`_onUpdate\` and hands the new turn over in
   * \`updateData\`. So the HUD did move, one turn late, for ever: the goblin's turn came round and
   * the hero's cards were on the screen.
   *
   * Nothing could have caught that by reading. The diagnostic that found it asked the browser for
   * \`combat.combatant\` inside the hook (the hero) and for \`combat.turns[updateData.turn]\` (the
   * goblin) in the same breath, which is the whole bug in two values.
   *
   * **A second's grace before counting the trays**, because closing one is an ApplicationV2
   * transition of up to a second and the instance stays in the registry until it finishes -- read
   * sooner and two HUDs look open when one is on its way out. That cost a false reading on the
   * way to this and is worth the comment.
   */
  /*
   * **[2026-11-16] Is the claim control on the screen, and does clicking it do anything?**
   *
   * Reported from a table as *there is no easy way to change fate card draw between disadvantage,
   * normal and advantage*, and as *we need a loose way of adding advantage the player can argue
   * for*. Both of those are built -- three named buttons on the character panel, a reason, the
   * know-how and training tags listed beside them to argue from -- which is exactly the state the
   * HUD-follows-the-turn rule was in an hour ago: correct in the source and not happening.
   *
   * So the question is asked of pixels. Not *is there a control* but **is it a box with a size,
   * inside the window, and does pressing it change what the resolver would draw.**
   */
  /*
   * **[FOUND 2026-11-16] The start-of-turn routine never ran for anybody but the first combatant
   * of each round.**
   *
   * `onTurnStart` guards itself with a once-per-turn marker, `round:turn`, read off the combat --
   * and inside a `combatTurn` hook `combat.turn` is still the turn that **ended**. So on the second
   * combatant's turn it computed the marker it had already written for the first, matched it, and
   * returned having done nothing at all. Measured before the fix:
   *
   *     turnDone markers: 1:0 then 2:0        (the goblin's turn wrote none)
   *     after:            1:1 then 2:0
   *
   * Everything in that routine was skipped for them: Block never cleared, recharges never ticked,
   * an NPC never revealed its intent, conditions created by them never ticked -- so a condition
   * could outlive its duration -- and Burning and Poisoned never took their Health.
   *
   * **The condition goes on the combatant's own actor, which is the lesson this probe cost.** A
   * token that is not linked carries a copy, and a first draft of this test applied Burning to the
   * base actor, read 0 damage and accused the engine of something it does not do. `turnOf` hands
   * back the actor the combat is actually about, and that is the one a condition has to go on.
   */
  await probe("the start-of-turn tick, for somebody who is not first in the order", async () => {
    return page.evaluate(async () => {
      const combatMod = await import("/systems/cardrpg/module/combat.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();

      const place = async (actor, x) =>
        (await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1600 })).toObject()]))[0];
      const ph = await place(hero, 1000);
      const pn = await place(npc, 1200);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      const pause = () => new Promise(r => setTimeout(r, 700));
      await pause();

      /* Second in the order: the one the marker used to swallow. Its OWN actor, token or not. */
      const second = combat.turns[1].actor;
      const wasHealth = second.system.health.value;
      await second.update({ "system.conditions":
        [{ key: "burning", duration: 5, value: 2, creatorId: second.id, round: combat.round }] });
      const before = second.system.health.value;

      const marks = [];
      const dbg = Hooks.on("combatTurn", () => {});
      await combat.nextTurn();
      await pause();
      marks.push(combat.getFlag("cardrpg", "turnDone"));
      const acting = combat.combatant?.actor?.name ?? "nobody";
      const after = combat.turns[1].actor.system.health.value;
      Hooks.off("combatTurn", dbg);

      await combat.delete();
      await ph.delete();
      await pn.delete();
      await second.update({ "system.conditions": [], "system.health.value": wasHealth })
        .catch(() => {});
      for (const t of CardRPGTray.openTrays) await t.close();

      return [
        ["the second combatant is the one acting", acting, combat.turns?.[1]?.actor?.name ?? npc.name],
        ["and the turn marker is written for their turn, not the first one's",
          marks[0], "1:1"],
        ["and Burning on them costs them the value on it", before - after, 2]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Ground, phase 0: a square can be something.**
   *
   * core-rules 11 is named *Grid, ground and movement* and the ground half reached the table only
   * by being read aloud -- five shapes, six properties, a validated schema field, eight steps in
   * the content using it, twelve entries reading a shadowed square, and not one reader in the
   * engine. *Longer Shadow* and *The Borrowed Dark* were the only steps in the game whose whole
   * content was a `ground` block, which made them the only two that announced nothing at all.
   *
   * Driven, because every part of this is a claim about a live document: that a Region can be made
   * and flagged, that a point inside it answers, that the round rolls it up, and that the fight
   * ending takes even the ones that said *all fight*.
   */
  await probe("ground, which a square could not have been until today", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const { hero } = LIVE;
      const scene = canvas.scene;
      await g.clearGround(scene);

      const [placed] = await canvas.scene.createEmbeddedDocuments("Token",
        [(await hero.getTokenDocument({ x: 600, y: 600 })).toObject()]);
      /* Inside the scene rectangle on purpose: the map is 3840x1920 and a token parked
       * outside it is outside *wholeMap* too, which cost this probe a run. */
      const here = placed.object?.center ?? { x: placed.x, y: placed.y };
      const far = { x: here.x + canvas.grid.size * 8, y: here.y };

      const before = g.groundAt(scene, here).effects.size;
      /* The block around the caster: *Longer Shadow*, which needs nobody to place it. */
      const made = await g.layGround(scene, {
        shape: "adjacent", effects: ["shadowed"], origin: here, radius: 1, until: 2
      });
      const onIt = [...g.groundAt(scene, here).effects].join(",");
      const offIt = [...g.groundAt(scene, far).effects].join(",");
      const forActor = [...g.groundFor(hero).effects].join(",");

      /* A shape that is somebody's judgement about the map is not placed for them. */
      const line = await g.layGround(scene, {
        shape: "line", effects: ["impassable"], origin: here, until: null
      });

      /* The round rolls it up by comparison, not by counting. */
      const beforeExpiry = g.zonesOn(scene).length;
      await g.expireGround(scene, 2);
      const atItsLastRound = g.zonesOn(scene).length;
      await g.expireGround(scene, 3);
      const afterItsLastRound = g.zonesOn(scene).length;

      /* And somebody else can answer the question. */
      const hook = Hooks.on("cardrpgGroundAt", (sc, point, answer) => answer.effects.add("cover"));
      const overridden = g.groundAt(scene, far).effects.has("cover");
      Hooks.off("cardrpgGroundAt", hook);

      await g.layGround(scene, {
        shape: "wholeMap", effects: ["shadowed"], until: null
      });
      const everywhere = [...g.groundAt(scene, far).effects].join(",");
      const left = await g.clearGround(scene);
      const after = g.zonesOn(scene).length;
      await placed.delete();

      return [
        ["a square is nothing before anybody makes it something", before, 0],
        ["the block around the caster places itself", made ? "made" : "not made", "made"],
        ["and the square they are on is shadowed", onIt, "shadowed"],
        ["and one eight squares away is not", offIt, ""],
        ["and the actor is asked the same way", forActor, "shadowed"],
        ["a line is nobody's to place but a person's", line, null],
        ["the zone survives the round it lasts through", atItsLastRound, beforeExpiry],
        ["and is gone the round after", afterItsLastRound, 0],
        ["a module may answer for a square itself", overridden, true],
        ["the whole map is a shape too", everywhere, "shadowed"],
        ["and the fight ending takes what it made", left > 0 && after === 0, true]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Ground phase 1: a square can give cover, and you can see what you are
   * standing in.**
   *
   * Cover has been *a declared state, not a line traced across the canvas* since it was written,
   * and a zone is the same kind of statement -- somebody put the wall there and somebody walked
   * behind it. *Wall of the Sphere* has asked for exactly this since it was written and had
   * nothing to ask.
   *
   * The second half is the one that matters more and automates less: eleven of the twelve entries
   * that read a shadowed square are rules a person applies, which is right. What a table cannot do
   * is apply a rule about a square nobody can see.
   */
  await probe("a square that gives cover, and a square you can read", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const resolve = await import("/systems/cardrpg/module/resolve.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      await g.clearGround(scene);
      for (const t of CardRPGTray.openTrays) await t.close();

      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await npc.getTokenDocument({ x: 700, y: 700 })).toObject()]);
      const target = tok.actor;
      const here = tok.object?.center ?? { x: tok.x, y: tok.y };

      const bare = resolve.advantageFor(hero, target, { ranged: true });
      await g.layGround(scene, {
        shape: "adjacent", effects: ["cover"], origin: here, radius: 0, until: null
      });
      const behind = resolve.advantageFor(hero, target, { ranged: true });
      const ignoring = resolve.advantageFor(hero, target, { ranged: true, ignoresCover: true });
      /* Melee is untouched: cover has never been a melee rule. */
      const melee = resolve.advantageFor(hero, target, {});

      /* And the chips, for whoever is standing in it. */
      const [heroTok] = await scene.createEmbeddedDocuments("Token",
        [(await hero.getTokenDocument({ x: 700, y: 700 })).toObject()]);
      const chips = g.groundChips(hero);
      await g.layGround(scene, {
        shape: "wholeMap", effects: ["shadowed"], until: null
      });
      const both = g.groundChips(hero).map(c => `${c.label}${c.enforced ? "*" : ""}`).sort().join(", ");

      await g.clearGround(scene);
      await tok.delete();
      await heroTok.delete();
      return [
        ["an open square is no cover", bare.mode, 0],
        ["a square that gives cover costs the shooter", behind.mode, -1],
        ["and the reason says it was the square",
          behind.reasons.join("; ").includes("standing in cover"), true],
        ["a shot that ignores cover is not costed", ignoring.mode, 0],
        ["and cover was never a melee rule", melee.mode, 0],
        ["standing in it reads as one chip", chips.map(c => c.label).join(","), "cover"],
        ["and the engine says which of them it applies itself", both, "cover*, shadowed"]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] A GM draws a rock and ticks it.**
   *
   * Phases 0 and 1 only let a CARD make ground, which answers the wrong half of the question. The
   * first thing anybody wants is *that rock gives cover*, and a rock is not a card: it is scenery
   * drawn once that the party walks behind all evening.
   *
   * Foundry's Region tool already draws, snaps and persists, so this adds a fieldset to the
   * region's own configuration and nothing else -- no layer, no drawing tool, no click handler.
   * What is driven here is that the fieldset arrives, that ticking it writes the document, that
   * the resolver then reads it, and above all **that the end of a fight does not delete it**.
   */
  await probe("ground a GM ticks onto a region they drew", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const resolve = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      await g.clearGround(scene);

      /* A region drawn the ordinary way: no system involvement at all. */
      const [region] = await scene.createEmbeddedDocuments("Region", [{
        name: "A rock",
        shapes: [{ type: "rectangle", x: 700, y: 700, width: 300, height: 300 }]
      }]);
      const beforeTick = g.zonesOn(scene).length;

      await region.sheet.render(true);
      await LIVE.drawn(".cr-ground input[data-ground]", region.sheet);
      const root = region.sheet.element;
      const boxes = root ? root.querySelectorAll(".cr-ground input[data-ground]").length : 0;
      const cover = root?.querySelector('.cr-ground input[data-ground="cover"]');
      if (cover) {
        cover.checked = true;
        cover.dispatchEvent(new Event("change", { bubbles: true }));
      }
      await LIVE.until(() =>
        (region.getFlag("cardrpg", "ground")?.effects ?? []).includes("cover"));
      await region.sheet.close();

      const flagged = g.zonesOn(scene).length;
      const props = [...(region.getFlag("cardrpg", "ground")?.effects ?? [])].join(",");

      /* And the resolver reads it, for a target standing on the rock. */
      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await npc.getTokenDocument({ x: 800, y: 800 })).toObject()]);
      const shot = resolve.advantageFor(hero, tok.actor, { ranged: true });

      /* The fight ending must take a card's wall and leave the GM's rock. */
      await g.layGround(scene, {
        shape: "adjacent", effects: ["shadowed"],
        origin: { x: 1500, y: 800 }, radius: 1, until: null
      });
      const withBoth = g.zonesOn(scene).length;
      const swept = await g.clearGround(scene);
      const left = g.zonesOn(scene).map(z => z.region.name).join(",");

      await tok.delete();
      await region.delete();
      return [
        ["an untouched region is not ground", beforeTick, 0],
        ["the fieldset offers every property", boxes, Object.keys(LIVE.CARDRPG.groundEffects).length],
        ["ticking one makes the region ground", flagged, 1],
        ["and it is the one that was ticked", props, "cover"],
        ["a shot at somebody on it is costed", shot.mode, -1],
        ["a card's wall stands beside it", withBoth, 2],
        ["the fight takes its own", swept, 1],
        ["and leaves what the GM drew", left, "A rock"]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Ground phase 2: the ground bites, and the water keeps you wet.**
   *
   * *The Sphere Entire* is *difficult ground, cover, and 2 damage at the start of your turn*, and
   * *The Standing Flood* is deep water that leaves everything in it Wet (2). Both were prose with
   * a validated field behind them and nothing reading either.
   *
   * The condition is renewed by standing there and starts the moment you walk in, which is two
   * call sites of one function: the turn tick, and the arrival hook. Leaving is what ends it --
   * a zone hands out one round at a time, because a zone that handed out five would be a puddle
   * you carry around.
   *
   * The actor is taken off the combat, not out of `game.actors`: an unlinked token carries a copy,
   * and a condition written to the wrong document is a test that accuses the engine of nothing.
   */
  await probe("ground that bites, and ground that soaks", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      await g.clearGround(canvas.scene);

      const place = async (actor, x, y) =>
        (await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]))[0];
      const ph = await place(hero, 500, 500);
      const pn = await place(npc, 900, 500);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      const pause = () => new Promise(r => setTimeout(r, 900));
      await pause();

      /* Second in the order, standing in a burning flood: 2 damage and Wet 2. */
      const second = combat.turns[1].actor;
      const where = pn.object?.center ?? { x: pn.x, y: pn.y };
      await g.layGround(canvas.scene, {
        shape: "adjacent", effects: ["difficult"], damage: 2,
        condition: "wet", intensity: 2, origin: where, radius: 0, until: null
      });
      /* And a second, overlapping, dealing less: the larger wins rather than the sum. */
      await g.layGround(canvas.scene, {
        shape: "adjacent", effects: ["difficult"], damage: 1,
        origin: where, radius: 0, until: null
      });
      const reads = g.groundFor(second).damage;

      const before = second.system.health.value;
      const wetBefore = (second.system.conditions ?? []).some(c => c.key === "wet");
      await combat.nextTurn();
      await pause();
      const acting = combat.combatant?.actor?.name ?? "nobody";
      const after = combat.turns[1].actor.system.health.value;
      const wet = (combat.turns[1].actor.system.conditions ?? []).find(c => c.key === "wet");

      /*
       * And the other half of intensity: it means something only where the condition has a value.
       * Burning does, so a zone that burns carries how fiercely. Imposed by hand rather than by
       * advancing the turn, because advancing it would also deal the burn and move the number this
       * probe is holding still.
       */
      const first = combat.turns[0].actor;
      await g.layGround(canvas.scene, {
        shape: "adjacent", effects: ["difficult"], condition: "burning", intensity: 3,
        origin: ph.object?.center ?? { x: ph.x, y: ph.y }, radius: 0, until: null
      });
      await g.imposeGround(first);
      const burned = (combat.turns[0].actor.system.conditions ?? []).find(x => x.key === "burning");

      /* The chips say both, and say the engine owns them. */
      const chips = g.groundChips(combat.turns[1].actor)
        .map(c => `${c.label}${c.enforced ? "*" : ""}`).sort().join(", ");

      await g.layGround(canvas.scene, {
        shape: "adjacent", condition: "wet",
        origin: ph.object?.center ?? { x: ph.x, y: ph.y }, radius: 0, until: null
      });
      await g.imposeGround(first);
      const fireOrWater = first.system.conditions.some(c => c.key === "burning" || c.key === "wet");

      /* The fight's own end takes the zones it made, so this must not ask for them twice:
       * two deletes of one region is a throw, and the first draft of this probe was the
       * second delete. */
      await combat.delete();
      await pause();
      await ph.delete();
      await pn.delete();
      const swept = g.zonesOn(canvas.scene).length;
      return [
        ["two zones on one square give the larger, not the sum", reads, 2],
        ["and the fight's end took them both without being asked twice", swept, 0],
        ["it is their turn", acting, combat.turns?.[1]?.actor?.name ?? npc.name],
        ["standing in it costs them its damage", before - after, 2],
        ["and the water leaves them Wet", wet ? "wet" : "dry", "wet"],
        ["and carries no intensity, because Wet has no value to carry",
          wet?.value ?? null, null],
        ["while a zone whose condition IS valued carries one", burned?.value ?? 0, 3],
        ["a new Wet zone and existing Burning cancel each other", fireOrWater, false],
        ["which they did not have before they stood there", wetBefore, false],
        ["and it lasts one round at a time", wet?.duration ?? 0, 1],
        ["and the chips name both, as the engine's",
          chips, "2 damage*, Wet*, difficult ground"]
      ];
    });
  });

  /*
   * **[BUILT 2026-12-02] An aura is ground that walks, and this is the probe that says so.**
   *
   * It sits beside the zone probe because it is the same mechanism with the anchor moved from a
   * square to a figure, and because everything it tests only exists in a running world: the
   * placeables, the Chebyshev measure off a drawn token, the turn boundary the renewal hangs on,
   * and a schema field that is only text offline.
   *
   * **Five things, and each of them is a rule stated somewhere else.** The pass is a read with no
   * side effects, so it can be asked before any turn moves; the renewal happens on the standing
   * figure's own turn, which is `imposeGround`'s beat; the bonus arrives through the reader that
   * already counts a condition's bonus, which is the whole reason an aura needed no new one; an
   * unequipped standard counts for nothing, which is `slateCounts` and not a rule of its own; and
   * four squares is past two.
   *
   * The ally is a copy of the hero and **linked**, for the reason the probe forty lines up records:
   * an unlinked clone inherits the prototype's name and every figure on the board then reads as
   * the hero. Its conditions are cleared, because a copy of a character halfway through a suite
   * carries whatever the last probe left on them.
   */
  /*
   * **[FIXED 2026-12-02] A printed rule survives being loaded.**
   *
   * The only place this could ever have been caught. The content was right, `slateData` and
   * `actionCardData` both wrote `system.text`, `build-packs` stored it in every `_source` JSON --
   * and `ItemSlateData` and `ActionCardData` did not declare the field, so **Foundry discarded the
   * key at load** and 129 documents carried a rule nothing in the game could read. Offline every
   * one of those files is text; the discard happens in a running world or nowhere.
   *
   * So the probe reads the **compendium**, not the content: `getDocuments()` is the step that
   * turns stored JSON into a document through its data model, which is the step that was eating
   * the field. Two counts and two sentences -- the counts because a single document proves one
   * document, and the sentences because a count of 52 non-empty strings would be satisfied by 52
   * copies of the word "x".
   */
  /*
   * **[FIXED 2026-12-02] An item whose name the table does not know yet.**
   *
   * `identified` and `unidentifiedName` were set by twelve catalogue entries and read by nothing.
   * Three getters answer three different questions now, and **two of the three depend on who is
   * asking** -- so this is a probe that can only be written in a running world, against a real
   * `game.user`.
   *
   * The suite joins as a GM (asserted further up), which is the half that would otherwise go
   * untested: a GM reads through the switch, and a check run only as a GM would pass with the
   * player's half missing entirely. So `isGM` is **shadowed with an own property** for the length
   * of two reads -- the prototype getter is untouched and `delete` puts it back -- which is the
   * only way to ask this engine what a player would have seen.
   */
  /*
   * **[BUILT 2026-12-02] A ring that makes you Strong, and gives it back.**
   *
   * The whole mechanism is a document hook, so there is nothing offline to look at: the field is
   * text, the module is text, and whether a feature arrives when a ring goes on is a fact about a
   * running world. All three rules are asked here, and the two that matter most are about **not**
   * doing something -- a ring that already finds you Strong must lend nothing, and must therefore
   * take nothing away when it comes off.
   *
   * **On a character of its own, because the hero already owns Strong.** The first draft ran on
   * `LIVE.hero` and every interesting assertion was answered by a feature that was there before
   * the ring: *a ring in the pack lends nothing* read 1, *worn, the feature arrives* passed without
   * the hook having run, and the provenance check failed against somebody else's document. A probe
   * whose subject already has the thing it is testing for is a probe that cannot fail for the right
   * reason.
   *
   * The hook does its work without being awaited by the update that fired it, so every assertion
   * waits for the effect rather than assuming the next line can see it.
   */
  /*
   * **[BUILT 2026-12-02] A staff lends a spell and a card, and the card is drawn before it goes.**
   *
   * The card half, and the one assertion that could not be guessed at: **a dealt card is a copy.**
   * `Cards#pass` marks the home card `drawn` and makes a second document with the same id, so a
   * lent card sitting in a hand is two documents -- and deleting the one in the hand would leave
   * the home card in the deck, flagged, invisible and permanently unavailable, with the deck
   * quietly one card smaller and nothing to say why.
   *
   * So this probe **draws the lent card into the hand on purpose** before taking the staff away,
   * and then counts the deck back to where it started. That number is the whole point: it is the
   * difference between `removeCard` and `card.delete()`, and no amount of reading either one tells
   * you which you have.
   */
  /*
   * **[BUILT 2026-12-02] A blade that puts Taint in what it hits.**
   *
   * The rider path, which is the only thing in the game that is neither damage nor a condition
   * arriving on a hit. Offline it is a field and a loop; whether a Taint card actually lands in
   * somebody's discard pile when a sword connects is a fact about a running world.
   *
   * **Counted against the hits rather than asserted once**, because an attack draws fate and a
   * Miss is a real outcome: the probe strikes until it has landed a few, counts the misses as
   * misses, and then asks whether the discard pile grew by exactly the number of hits. That also
   * catches the two failures a single strike could not tell apart -- a rider that fires on a miss,
   * and a rider that fires twice.
   */
  /*
   * **[BUILT 2026-12-02] A sword that will not come off, and the Miss it puts in your luck.**
   *
   * Three things that only exist at runtime. The **condition** has to go on through
   * `resolveCondition`, which is what shuffles a temporary **Miss** into the fate deck -- so the
   * check that matters is not *is Cursed on the sheet* but *is the deck one card worse*. The two
   * **refusals** are `pre*` hooks returning false, which is Foundry's own cancel: offline they are
   * two `if`s, and whether an update actually fails to happen is a fact about a running world.
   *
   * **And the GM is exempt**, which is tested by doing it twice: once with `isGM` shadowed to
   * false, where the unequip must fail, and once as the GM, where it must succeed -- because a
   * curse the GM cannot lift is a curse nobody can end, and every entry in equipment.md 11.4 has a
   * *Lifted by* line for them to adjudicate.
   */
  /*
   * **[BUILT 2026-12-02] Dropping a thing on a slate to make it lend that thing.**
   *
   * The first drag-and-drop target in the system, so there was nothing to copy -- `#onDropNode` and
   * `dropGraphNode` both turned out to be *discard* buttons. And a drop target is the one kind of
   * UI that cannot be tested by reading it: the listener, the payload, the refusals and the row it
   * grows are four separate things, and a real `DragEvent` carrying a real `DataTransfer` is the
   * only way to ask whether they meet.
   *
   * **Three drops and two of them must fail.** A name the catalogue has not got, and a document
   * that is not a lendable kind at all -- because a sheet that accepts either is a sheet that
   * accepts what the table then warns about.
   */
  /*
   * **[BUILT 2026-12-02] An artifact that wakes up, and the two gates in front of it.**
   *
   * Every assertion here turns on **who is asking**, which is why none of it can be read off the
   * source: `shownPowers` answers for the user at the browser, so the probe shadows `isGM` to ask
   * the same object the player's question. The sequence is the table's own -- the sword arrives
   * unknown, the GM wakes something while it is still unknown, and only identifying it lets the
   * player see what woke.
   *
   * **And the chat line is the half that reaches anybody who was not looking at the sheet**, which
   * is the whole reason the reveal is a button and not a bound checkbox. It has to carry the name
   * the *table* knows -- `tableName`, not `shownName` -- because a message is baked by one client
   * and read by everybody.
   */
  /*
   * **A reaction cast costs a card now, and with no card there is no ward.**
   * **[BUILT 2026-12-05]**
   *
   * core-rules 4 prices a cast at *the card, the half, and the preparation*, and excused a reaction
   * spell from all three on an argument that reaches only the half -- *a trigger is not a turn*.
   * `spendReaction` returned before the discard and before the stamina, so a ward was the one
   * effect in the game that arrived for nothing.
   *
   * It is asked through `answerCheck`, which is the one reaction-spell path with an exported door:
   * a pact answering its owner's own failed check. The prices are counted on the documents rather
   * than read off the return value, because the return value is this change's own claim.
   *
   * Two of the three prices are visible here. The **stamina** is not, and that is a rule rather
   * than a gap: `spendStamina` spends nothing outside a fight, and this probe starts none.
   *
   * **What is deliberately NOT asked here is the priority order.** A draft of it prepared a second
   * Cast ward and spent four runs failing on the slot budget rather than on the sort -- and the
   * fifth crashed the page. The thing under test is a `sort` over a content field, and both halves
   * of that are what a source reader is good at: validate.mjs pins the comparator, that all nine
   * priorities are unique and non-zero, and that *Unmake* outranks *The Mirror*. A probe that
   * cannot reach its subject in two tries is testing the harness.
   */
  await probe("a reaction cast pays the preparation, the card and the stamina", async () => {
    const out = await page.evaluate(async () => {
      const { SPELLS } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const content = await import("/systems/cardrpg/module/content.mjs");
      const scene = canvas.scene;

      const who = await LIVE.copyActor(LIVE.hero, "Probe Warded");
      /* Slots for three wards at once: the budget is what refused the second pair the first time
       * this probe was written, and a refusal reads exactly like an engine that ignored them. */
      await who.update({ "system.spellSlots.base": 14 });
      const def = [...SPELLS.values()].find(x => x.reaction === "bargain");
      if (!def) return { missing: "a spell that answers a failed check" };
      const [ward] = await who.createEmbeddedDocuments("Item",
        [{ ...slateData({ ...def }, "spell"), system: { ...slateData({ ...def }, "spell").system,
          prepared: true, drained: false } }]);

      /* A hand to pay from, and the stamina every reaction costs. */
      const hand = LIVE.deckOf(who, "actionHand");
      if (hand?.cards.size) {
        await hand.deleteEmbeddedDocuments("Card", hand.cards.map(c => c.id));
      }
      const plain = content.WARRIOR_DECK.find(d => d.name === "Strike");
      await hand.createEmbeddedDocuments("Card",
        Array.from({ length: 3 }, () => LIVE.actionCardData(plain)));
      await who.update({ "system.stamina.value": 14 });

      /* `answerCheck` scans the board, so the figure has to be on it. */
      const tok = (await scene.createEmbeddedDocuments("Token",
        [{ ...who.prototypeToken.toObject(), actorId: who.id, actorLink: true,
          x: canvas.grid.size * 9, y: canvas.grid.size * 9 }]))[0];

      const offered = LIVE.reactionsFor(who, "check").length;
      const said = [...game.messages].map(m => m.id);
      const held = await LIVE.answerCheck(who);
      const line = [...game.messages].filter(m => !said.includes(m.id))
        .map(m => String(m.content).replace(/<[^>]*>/g, " ")).join(" ");
      const paid = {
        answered: !!held,
        drained: !!who.items.get(ward.id)?.system.drained,
        hand: hand.cards.size,
        stamina: who.system.stamina?.value ?? -1,
        namesTheCard: /Strike spent/.test(line)
      };

      /* And again with an empty hand: the ward is not even offered. */
      await who.items.get(ward.id).update({ "system.drained": false });
      await hand.deleteEmbeddedDocuments("Card", hand.cards.map(c => c.id));
      const offeredBare = LIVE.reactionsFor(who, "check").length;
      const heldBare = await LIVE.answerCheck(who);
      const stillThere = !who.items.get(ward.id)?.system.drained;

      await tok.delete();
      await who.delete();
      return { offered, paid, offeredBare, bare: !!heldBare, stillThere };
    });

    if (out.missing) return [["the spell the probe needs", `missing ${out.missing}`, "present"]];
    return [
      /* With a card in hand, the ward is offered and answers. */
      ["a prepared ward with a card behind it is offered", out.offered, 1],
      ["and it answers the failed check", out.paid.answered, true],
      /* The three prices. The second is the one that was waived. */
      ["the preparation is spent", out.paid.drained, true],
      ["the card is spent", out.paid.hand, 2],
      /*
       * **And no stamina, because this probe is not in a fight.** `spendStamina` returns early
       * unless `game.combat?.started` -- *stamina measures ONE FIGHT*, and outside one there is no
       * fight for it to measure and nothing that would hand it back. So the row asserts the rule it
       * actually meets; that the point is spent after the card is held by a source check instead.
       */
      ["and no stamina outside a fight, which is its own rule", out.paid.stamina, 14],
      ["and the line says which card went", out.paid.namesTheCard, true],
      /* With nothing in hand there is no ward at all, which is the rule read from the other side. */
      ["with an empty hand the ward is not offered", out.offeredBare, 0],
      ["nor does it answer", out.bare, false],
      ["and the preparation is still there", out.stillThere, true]
    ];
  });

  /*
   * **A failed saving throw is not answered from the hand.**  **[RULED 2026-12-11]**
   *
   * A Brace used to turn a failed trap save into a Partial off any upright card. There is no Brace
   * now: a failed save is answered by a prepared Endure ward and by nothing in the hand.
   *
   * **Staged so that nothing here is a sample.** The figure's fate deck holds one card, the -2, so
   * the save fails by arithmetic rather than by luck; the trap deals exactly its Health, so the
   * failure is a drop -- the strongest case there is for spending a card, and none is spent. The
   * same trap on a figure holding nothing upright lands the same, which is the row that says the
   * hand made no difference.
   */
  await probe("a failed trap save is not answered from the hand", async () => {
    const out = await page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const content = await import("/systems/cardrpg/module/content.mjs");
      const { SPELLS } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const scene = canvas.scene;

      const staged = async (name, withHand) => {
        const who = await LIVE.copyActor(LIVE.hero, name);
        /* One bad card and no others: the save is then a fact. */
        const fate = LIVE.deckOf(who, "fate");
        const keep = fate.cards.find(c => c.name === "−2")?.id;
        if (!keep) return { missing: "the -2" };
        await fate.deleteEmbeddedDocuments("Card",
          fate.cards.filter(c => c.id !== keep).map(c => c.id));
        /* A hand to spend, or deliberately none. */
        const hand = LIVE.deckOf(who, "actionHand");
        if (hand?.cards.size) {
          await hand.deleteEmbeddedDocuments("Card", hand.cards.map(c => c.id));
        }
        /*
         * **Cards built into the hand rather than drawn into it.** `copyActor` drops
         * `system.decks` so the copy builds its own, and the fate deck comes back full because
         * fate cards are generated -- an **action** deck's contents are the character's chosen
         * cards and a fresh actor has none, so there was nothing to draw. The second gate below is
         * what said so rather than leaving it to be guessed.
         *
         * Three plain Strikes: their Parry answers a hit, and a trap is not one.
         */
        if (withHand) {
          const plain = content.WARRIOR_DECK.find(d => d.name === "Strike");
          await hand.createEmbeddedDocuments("Card",
            Array.from({ length: 3 }, () => LIVE.actionCardData(plain)));
        }
        /*
         * **Stamina as well as Health, and the reason is worth keeping.** `exhausted` is
         * `stamina.value <= 1` and `reactionsFor` returns nothing at all for an exhausted figure --
         * so a copy of a hero who has been played through three hundred probe actions can hold a
         * full hand and brace with none of it. The first version of this probe did exactly that and
         * reported the fix as broken.
         */
        await who.update({ "system.health.value": 6, "system.stamina.value": 14 });
        return { who, hand };
      };

      const spring = async (who) => {
        const tok = (await scene.createEmbeddedDocuments("Token",
          [{ ...who.prototypeToken.toObject(), actorId: who.id, actorLink: true,
            x: canvas.grid.size * 6, y: canvas.grid.size * 6 }]))[0];
        const here = tok.object?.center ?? { x: tok.x, y: tok.y };
        await g.layGround(scene, {
          shape: "adjacent", effects: ["trap"], origin: here, radius: 0, damage: 6, until: null
        });
        const said = [...game.messages].map(m => m.id);
        await LIVE.springTraps(who, here);
        const lines = [...game.messages].filter(m => !said.includes(m.id))
          .map(m => String(m.content).replace(/<[^>]*>/g, " ")).join(" ");
        const left = who.system.health?.value ?? -1;
        await tok.delete();
        for (const z of g.zonesOn(scene)) await g.clearZone(scene, z);
        return { lines, left };
      };

      const armed = await staged("Probe Braced", true);
      if (armed.missing) return { missing: armed.missing };
      await armed.who.update({ "system.spellSlots.base": 14 });
      const [cold] = await armed.who.createEmbeddedDocuments("Item",
        [slateData(SPELLS.get("The Cold Word"), "spell")]);
      await cold.update({ "system.prepared": true, "system.drained": false });
      const handBefore = armed.hand.cards.size;
      const braced = await spring(armed.who);
      const handAfter = armed.hand.cards.size;
      const coldStillReady = cold.system.prepared && !cold.system.drained;
      await armed.who.delete();

      const bare = await staged("Probe Bare", false);
      const unbraced = await spring(bare.who);
      await bare.who.delete();

      return {
        handBefore, handAfter, coldStillReady,
        /* Why, if it did not fire: the two gates that make a hand worth nothing. */
        upright: LIVE.uprightCards(armed.who).length, exhausted: !!armed.who.system.exhausted,
        bracedSays: /braces against the trap/.test(braced.lines),
        bracedLeft: braced.left, bareLeft: unbraced.left,
        bareSays: /braces against the trap/.test(unbraced.lines)
      };
    });

    if (out.missing) return [["the card the probe stages", `missing ${out.missing}`, "present"]];
    return [
      /* The two gates first, so a failure here names itself instead of pointing at the engine. */
      ["the figure holds cards to spend", out.handBefore, 3],
      ["and is not exhausted, which would refuse every reaction", out.exhausted, false],
      /* Nothing in the hand answered it, nothing was spent, and all of it landed. */
      ["nothing braces the failed save", out.bracedSays, false],
      ["and no card is spent", out.handBefore - out.handAfter, 0],
      ["and a Burning ward stays prepared", out.coldStillReady, true],
      ["and the whole of it lands", out.bracedLeft, 0],
      /* The same save and the same trap, with nothing upright: the same outcome. */
      ["with no cards it lands the same", out.bareLeft, 0],
      ["and nothing says otherwise", out.bareSays, false]
    ];
  });

  await probe("an ally can Mend while the struck character still Parries", async () => {
    const out = await page.evaluate(async () => {
      const { resolveAttack, redirectHit } = await import("/systems/cardrpg/module/resolve.mjs");
      const { SPELLS, spellKindOf } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { WARRIOR_DECK } = await import("/systems/cardrpg/module/content.mjs");
      const actors = [];
      const tokens = [];
      const stage = async (label, x) => {
        const actor = await LIVE.copyActor(LIVE.hero, label);
        actors.push(actor);
        await actor.update({ "system.health.value": 2, "system.block": 0,
          "system.stamina.value": 14, "system.conditions": [], "system.spellSlots.base": 14 });
        const fate = LIVE.deckOf(actor, "fate");
        await fate.deleteEmbeddedDocuments("Card", fate.cards
          .filter(c => c.system.special || c.system.value !== 0).map(c => c.id));
        const [token] = await canvas.scene.createEmbeddedDocuments("Token", [{
          ...actor.prototypeToken.toObject(), actorId: actor.id, actorLink: true,
          x: canvas.grid.size * x, y: canvas.grid.size * 5
        }]);
        tokens.push(token);
        return actor;
      };
      const prepare = async (actor, name) => {
        const definition = SPELLS.get(name);
        const slate = slateData({ ...definition, kind: spellKindOf(definition.pool ?? definition.node) }, "spell");
        const [spell] = await actor.createEmbeddedDocuments("Item", [slate]);
        if (!spell) throw new Error(`Could not create ${name} for the Mend probe.`);
        await spell.update({ "system.prepared": true, "system.drained": false });
        return spell;
      };
      try {
        const attacker = await stage("Mend Probe Attacker", 6);
        const target = await stage("Mend Probe Target", 5);
        /* A Parry reads the weapon's Defend, so the target holds a Longsword (Defend 1) rather
         * than whatever the copied hero happened to carry. Brace never needed one. */
        const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
        await target.createEmbeddedDocuments("Item", [contentDocument(contentEntry("item", "Longsword"),
          { equipped: true, equippedTo: "hands" })]);
        const healer = await stage("Mend Probe Healer", 3);
        const hand = LIVE.deckOf(healer, "actionHand");
        const targetHand = LIVE.deckOf(target, "actionHand");
        const card = WARRIOR_DECK.find(d => d.name === "Strike");
        for (const stack of [hand, targetHand]) {
          await stack.createEmbeddedDocuments("Card", [LIVE.actionCardData(card)]);
        }
        const aside = await prepare(healer, "Turn Aside");
        const manual = await redirectHit(attacker, target, 5);
        const manualIntact = !manual && !aside.system.drained && hand.cards.size === 1;

        const breath = await prepare(healer, "Breath of the Spirit");
        const fateBefore = LIVE.deckOf(healer, "fateDiscard").cards.size;
        const item = { name: "Probe Blade",
          system: { verbs: { strike: { value: 5 + target.system.armor } } } };
        const hit = await resolveAttack(attacker, { item, targets: [target] });
        return { manualIntact, paid: breath.system.drained && hand.cards.size === 0,
          braced: (hit.rows[0]?.reactions ?? []).some(r => r.key === "parry") && targetHand.cards.size === 0,
          fateSpent: LIVE.deckOf(healer, "fateDiscard").cards.size - fateBefore,
          target: target.system.health.value, healer: healer.system.health.value,
          guarded: !!hit.rows[0]?.guard };
      } finally {
        for (const token of tokens) await token.delete();
        for (const actor of actors) await actor.delete();
      }
    });
    return [
      ["a manual reaction keeps its preparation and card", out.manualIntact, true],
      ["Mend spends the preparation and card", out.paid, true],
      ["the original target then Parries with its Strike", out.braced, true],
      ["Mend uses its printed heal without drawing Fate", out.fateSpent, 0],
      ["the struck character stays up", out.target, 1],
      ["the Mend caster keeps their Health", out.healer, 2],
      ["the hit is not logged as redirected", out.guarded, false]
    ];
  });

  await probe("drawn Mind Taint can drop a character", async () => {
    return page.evaluate(async () => {
      const { allStacks, dealSkillHand, harmCardData } = await import("/systems/cardrpg/module/decks.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Mind Taint");
      try {
        await actor.update({ "system.health.value": 1, "system.conditions": [] });
        const skill = LIVE.deckOf(actor, "skill");
        await skill.deleteEmbeddedDocuments("Card", skill.cards.map(card => card.id));
        await skill.createEmbeddedDocuments("Card", [harmCardData("taint", { flavour: "mind" })]);
        /*
         * **The draws are counted as they happen, not read off the discard.**  **[FIXED 2026-12-12]**
         * This counted the fate discard growing by one, and the discard is the wrong witness. A
         * critical or a miss reshuffles the discard into the deck the moment it is drawn, the card
         * just drawn included. A Blessed or Cursed card is deleted when drawn. Either way the injury
         * was drawn and the row read 0, in about one full run in four. `cardrpgFateDrawn` fires once
         * per draw and says why.
         */
        let injuryDraws = 0;
        const counting = Hooks.on("cardrpgFateDrawn", ({ actor: who, why }) => {
          if (who?.id === actor.id && why === "injury draw") injuryDraws++;
        });
        try {
          await dealSkillHand(actor);
        } finally {
          Hooks.off("cardrpgFateDrawn", counting);
        }
        return [
          ["the drawn Taint can take the last Health", actor.system.health.value, 0],
          ["the Taint goes to the skill discard", LIVE.deckOf(actor, "skillDiscard").cards.size, 1],
          ["the skill hand gets no replacement", LIVE.deckOf(actor, "skillHand").cards.size, 0],
          ["the drop creates one Wound", LIVE.deckOf(actor, "actionDiscard").cards.filter(c => c.type === "wound").length, 1],
          ["the drop draws once for injury", injuryDraws, 1]
        ];
      } finally {
        for (const stack of allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **Morale, which is cards here, so it is counted rather than rolled.**  **[BUILT 2026-12-05]**
   *
   * *Seen Worse* takes one card off a dose of Fear (core-rules 8). The arithmetic is asked of
   * `grants.mjs` offline by validate.mjs -- that module touches no Foundry global for exactly that
   * reason -- so what is left for a live run is the half a sum cannot answer: **does the stack end
   * up with fewer cards in it**, and does a dose of one get refused outright rather than floored
   * back up to one by the `Math.max(1, amount)` this feature had to be threaded through.
   *
   * Counted on the deck rather than read off the return value, because the return value is this
   * change's own claim and the cards are the game's.
   */
  await probe("a fright lands as fewer cards, and one can be refused outright", async () => {
    const out = await page.evaluate(async () => {
      const { FEATURES } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const who = await LIVE.copyActor(LIVE.hero, "Probe Steady");

      const discard = () => LIVE.deckOf(who, "actionDiscard");
      const fears = () => discard().cards.filter(c => c.type === "fear").length;
      const clear = async () => {
        const junk = discard().cards.filter(c => c.type === "fear").map(c => c.id);
        if (junk.length) await discard().deleteEmbeddedDocuments("Card", junk);
      };

      /* 1. Nothing steeling it: two doses land as two cards. */
      await LIVE.resolveFear(who, { amount: 2, target: who, source: "probe" });
      const bare = fears();
      await clear();

      /* 2. With the feature: the same dose lands one card lighter. */
      const [slate] = await who.createEmbeddedDocuments("Item",
        [slateData({ ...FEATURES.find(f => f.name === "Seen Worse") }, "feature")]);
      await LIVE.resolveFear(who, { amount: 2, target: who, source: "probe" });
      const steeled = fears();
      await clear();

      /* 3. **A dose of one is refused**, which is the floor this had to be threaded past. */
      const refused = await LIVE.resolveFear(who, { amount: 1, target: who, source: "probe" });
      const afterOne = fears();
      await clear();

      /* 4. And it steels against Fear only: a Doubt is dealt whole, into the other deck. */
      await LIVE.resolveDoubt(who, { amount: 1, target: who, source: "probe" });
      const doubts = LIVE.deckOf(who, "skillDiscard").cards
        .filter(c => c.type === "doubt").length;

      /* 5. The slate goes and the dose lands whole again. */
      await slate.delete();
      await LIVE.resolveFear(who, { amount: 2, target: who, source: "probe" });
      const pruned = fears();

      await who.delete();
      return { bare, steeled, refused: refused?.amount ?? null, afterOne, doubts, pruned };
    });

    return [
      ["two Fear land as two cards", out.bare, 2],
      ["and one card lighter once something steels it", out.steeled, 1],
      /* The row the floor made worth writing: `Math.max(1, amount)` would have dealt one here. */
      ["a dose of one is refused rather than floored back up", out.afterOne, 0],
      ["and the routine says it dealt nothing", out.refused, 0],
      ["it steels against Fear and not against Doubt", out.doubts, 1],
      ["and after a prune the dose lands whole again", out.pruned, 2]
    ];
  });

  /*
   * **The first per-character luck, drawn rather than asserted.**  **[BUILT 2026-12-05]**
   *
   * *No Worse Than That* makes the hero's **-2** read as **±0** (core-rules 6). It is **derived**
   * off the slates rather than swapped into the deck, so the card is still in there and the only
   * place the rule exists is `drawFate` -- which makes this probe the only thing that can see it
   * work. validate.mjs can check that the field is declared, that the reader asks the actor and
   * that the rank is softened; it cannot draw a card.
   *
   * **The middle row is the one this exists for.** Advantage and disadvantage pick a card BEFORE
   * anything is applied, so with disadvantage a softened -2 is no longer the worse of a -2 and a
   * -1. An engine that softened only the arithmetic would hand over 0 where the rules owe -1 --
   * the feature quietly worth more than the +0.3/+2.8/+4.5/+3.1 it was measured at. Staged by
   * leaving exactly two cards in the deck, so there is nothing else it could have drawn.
   */
  await probe("a weak fate card reads as a plain one, and only for its holder", async () => {
    const out = await page.evaluate(async () => {
      const { FEATURES } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const who = await LIVE.copyActor(LIVE.hero, "Probe Lucky");

      /* Two cards and no others, so the draw is a fact rather than a sample.
       *
       * **The copy's deck is its own first**, which is checked rather than assumed: this probe
       * DELETES eighteen cards, and a copy that had inherited the hero's deck ids would be
       * deleting the hero's fate deck for the rest of the run. `copyActor` drops `system.decks`
       * so the new actor builds its own, and that is the whole reason this is safe. */
      const deck = LIVE.deckOf(who, "fate");
      const ownDeck = deck?.id && deck.id !== LIVE.deckOf(LIVE.hero, "fate")?.id;
      const keep = ["−2", "−1"].map(n => deck.cards.find(c => c.name === n)?.id);
      if (keep.some(id => !id)) return { missing: "the -2 or the -1 in a fresh fate deck" };
      await deck.deleteEmbeddedDocuments("Card",
        deck.cards.filter(c => !keep.includes(c.id)).map(c => c.id));

      const draw = async (mode) => {
        const r = await LIVE.drawFate(who, 4, mode, { why: "probe" });
        return { used: r.used?.name ?? "none", result: r.result, softened: !!r.softened,
          reshuffled: !!r.reshuffled };
      };

      /* 1. No feature yet: disadvantage takes the -2 and it bites. */
      const plain = await draw(-1);
      await LIVE.reshuffleFate(who);

      /* 2. With the feature: the -2 reads as a plain card, so the -1 is now the worse one. */
      const [slate] = await who.createEmbeddedDocuments("Item",
        [slateData({ ...FEATURES.find(f => f.name === "No Worse Than That") }, "feature")]);
      const softenedSet = [...(who.system.fateSoftened ?? [])];
      const dis = await draw(-1);
      await LIVE.reshuffleFate(who);

      /* 3. And drawn on its own, it is worth nothing instead of -2. */
      const minusOne = LIVE.deckOf(who, "fate").cards.find(c => c.name === "−1");
      await minusOne.delete();
      const alone = await draw(0);

      /*
       * 3b. **The seam that shipped broken, asked at the seam.**  [2026-12-05]
       *
       * A check and both saves do not use the number `drawFate` returns -- every one of them
       * recomputes from the card through `swingOf` -- so for one day this feature worked on damage
       * and healing and did nothing at all on the two rolls a player makes most. The fix is a
       * parameter, so the test is the function with and without it: the same drawn card, worth
       * nothing when the holder softens it and its printed -4 when nobody does.
       */
      await LIVE.reshuffleFate(who);
      const onACheck = await (async () => {
        const r = await LIVE.drawFate(who, 0, 0, { why: "probe: the check seam" });
        return { card: r.used?.name ?? "none", softened: !!r.softened,
          worth: LIVE.swingOf(r.used, r.softened), printed: LIVE.swingOf(r.used) };
      })();

      /* 4. The holder only: the slate goes and the card bites again. */
      await slate.delete();
      await LIVE.reshuffleFate(who);
      const pruned = await draw(0);
      const afterPrune = [...(who.system.fateSoftened ?? [])];

      await who.delete();
      return { plain, dis, alone, pruned, onACheck, softenedSet, afterPrune, ownDeck,
        heroDeck: LIVE.deckOf(LIVE.hero, "fate")?.cards.size ?? 0 };
    });

    if (out.missing) return [["the deck the probe needs", `missing ${out.missing}`, "present"]];
    return [
      /* First, that this probe was allowed to do what it did. */
      ["the probe cut up a deck of its own", out.ownDeck, true],
      ["and the hero's own fate deck is untouched", out.heroDeck, 20],
      /* The derivation, which is the half a prune has to be able to undo. */
      ["the feature says which value it softens", out.softenedSet.join(","), "-2"],
      ["and pruning it says nothing at all", out.afterPrune.join(",") || "none", "none"],
      /* Without it, disadvantage takes the worse card and a Strike of 4 lands for 2. */
      ["disadvantage takes the -2 when nothing softens it", out.plain.used, "−2"],
      ["and a 4 lands for", out.plain.result, 2],
      /* **The row this probe exists for**: the rank is softened, so the -1 is now the worse card. */
      ["with it, disadvantage takes the -1 instead", out.dis.used, "−1"],
      ["and the 4 lands for what the -1 says", out.dis.result, 3],
      ["and the engine does not claim it softened anything", out.dis.softened, false],
      /* Drawn on its own it is worth nothing, and it still reshuffles nothing. */
      ["drawn alone, the -2 is the card used", out.alone.used, "−2"],
      ["and the 4 lands whole", out.alone.result, 4],
      ["and the draw says it was softened", out.alone.softened, true],
      ["and a softened card reshuffles nothing", out.alone.reshuffled, false],
      /* The check and save seam: `swingOf` is what both of them read. */
      ["the card a check would read is the softened one", out.onACheck.card, "−2"],
      ["and on a check it is worth nothing", out.onACheck.worth, 0],
      ["while its printed worth is unchanged", out.onACheck.printed, -4],
      /* And it is the slate doing it, not the deck: the same card, after a prune. */
      ["after a prune the same card bites again", out.pruned.result, 2],
      ["and nothing is reported softened", out.pruned.softened, false]
    ];
  });

  /*
   * **A printed reach, and the two slates that move it.**  **[BUILT 2026-12-05]**
   *
   * `rangeOnLine` is the reader `bonus.range` got on 2026-11-08, and **it threw from the day it
   * was written**: it asked the item's tag set for `.includes`, which a `SetField` has not got.
   * So every actor holding *Good Aim* or *Lost Eye* -- the only two slates in the game that carry
   * a `bonus.range` -- raised a TypeError the moment anything asked how far their weapon reached,
   * which is the tray drawing a reach chip or a line.
   *
   * **Nothing in fifteen thousand lines of source reading could see it.** validate.mjs checks that
   * the function exists, that both models expose it, that both printers ask for it and that the two
   * entries setting the field are the two it expects -- every one of those statements is true, and
   * the function could not run. This probe is the question a grep cannot ask: *what number comes
   * back.* A throw here reports itself, because `probe` catches one and prints it as a row.
   *
   * **The second fix is in the differences on the dagger.** *Good Aim* reads *+2 range on Ranged
   * and Thrown items* and asked for the `ranged` tag, which no thrown weapon in the catalogue
   * carries -- so half its sentence reached nothing. The range reader accepts the ranged or
   * thrown weapon tag. *Lost Eye* keeps its narrower requirement,
   * and the dagger row is what tells the two of them apart.
   */
  await probe("a printed reach reads, and the slates that move it move it", async () => {
    const out = await page.evaluate(async () => {
      const { ITEMS, FEATURES, INJURIES } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { BARE_HANDS } = await import("/systems/cardrpg/module/resolve.mjs");
      const who = await LIVE.copyActor(LIVE.hero, "Probe Marksman");
      const give = async (def, kind) =>
        (await who.createEmbeddedDocuments("Item", [slateData({ ...def }, kind)]))[0];

      const bow = await give(ITEMS.find(d => d.name === "Shortbow"), "item");
      const knife = await give(ITEMS.find(d => d.name === "Dagger"), "item");
      /* The question itself, asked of the model the way the tray asks it. */
      /* The verb is an argument since 2026-12-06: a line knows its range and not its name, and a
       * Strike bonus must not lengthen a Cast. The probe asks the way the engine asks. */
      const reach = () => ({
        bow: who.system.rangeOnLine(bow.system.verbs?.strike, bow, "strike"),
        knife: who.system.rangeOnLine(knife.system.verbs?.strike, knife, "strike"),
        fist: who.system.rangeOnLine(BARE_HANDS.system.verbs.strike, BARE_HANDS, "strike")
      });

      const bare = reach();
      const aim = await give(FEATURES.find(f => f.name === "Good Aim"), "feature");
      const aimed = reach();
      await aim.delete();
      const eye = await give(INJURIES.find(i => i.name === "Lost Eye"), "injury");
      const lost = reach();
      await eye.delete();
      await who.delete();
      return { bare, aimed, lost };
    });

    return [
      /* The rows the throw made unreachable: a number at all, off both kinds of weapon. */
      ["a shot's printed reach reads at all", out.bare.bow, 6],
      ["and a throw's does too", out.bare.knife, 3],
      /* Differences from here, because what each slate is worth is the claim. */
      ["Good Aim adds two to the shot", out.aimed.bow - out.bare.bow, 2],
      ["and two to the throw, which it has printed all along",
        out.aimed.knife - out.bare.knife, 2],
      ["but the unarmed Strike still only reaches one square", out.aimed.fist, 1],
      ["a lost eye takes two off the shot", out.lost.bow - out.bare.bow, -2],
      ["and leaves the throw alone, which is what its own text says",
        out.lost.knife - out.bare.knife, 0]
    ];
  });

  await probe("an artifact wakes up, and only then", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { hero } = LIVE;

      const data = {
        ...hero.toObject(), _id: null, name: "Probe Bearer", items: [],
        prototypeToken: { ...hero.prototypeToken.toObject(), name: "Probe Bearer", actorLink: true }
      };
      delete data.system.decks;
      const who = await Actor.create(data, { keepId: false });

      const asPlayer = fn => {
        Object.defineProperty(game.user, "isGM", { value: false, configurable: true });
        try { return fn(); } finally { delete game.user.isGM; }
      };
      /* Named rows only: a power is a row the table reads, and plumbing has no name. */
      const names = list => list.filter(row => row.name)
        .map(row => `${row.name}${row.hidden ? "(asleep)" : ""}`).join(", ");

      const def = ITEMS.find(d => d.name === "The Sword of Saag et Haar");
      if (!def) return { missing: "The Sword of Saag et Haar" };
      const [sword] = await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);

      /* 1. Unknown, and asleep. The GM reads everything; the player reads nothing at all, because
       *    two named powers under *a sword with notches* would say "artifact" out loud. */
      const gmSees = names(sword.system.shownTriggers);
      const playerUnknown = asPlayer(() => sword.system.shownTriggers.length);

      /* 2. The GM wakes one while it is still unknown, through the sheet, so the chat line is the
       *    real one. It must name the sword as the TABLE knows it. */
      const sheet = sword.sheet;
      await sheet.render({ force: true });
      await LIVE.drawn('[data-action="togglePower"]', sheet);
      const before = game.messages.size;
      await LIVE.clicked(sheet.element.querySelector('[data-action="togglePower"]'),
        () => game.messages.size > before);
      const said = game.messages.contents.slice(before)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ")).join(" ");
      const awake = names(sword.system.shownTriggers);
      /* Still nothing for the player: the item is unknown, which is the outer gate. */
      const playerStillNothing = asPlayer(() => sword.system.shownTriggers.length);

      /* 3. Identified, and now the player sees the one that woke and not the one that did not. */
      await sword.update({ "system.identified": true });
      await new Promise(r => setTimeout(r, 300));
      const playerSees = asPlayer(() => names(sword.system.shownTriggers));

      /* 4. Putting it back to sleep says nothing, because a mis-click is not an announcement. */
      await sheet.render({ force: true });
      await LIVE.drawn('[data-action="togglePower"]', sheet);
      const quietBefore = game.messages.size;
      /*
       * **The claim here is that nothing is said, and a duration is the only tool for proving a
       * silence.** But the row going back to sleep is a positive consequence, so that is waited
       * for first and the silence is measured after the work rather than during it.
       */
      await LIVE.clicked(sheet.element.querySelector('[data-action="togglePower"]'),
        () => sword.system.triggers[0]?.hidden === true);
      await new Promise(r => setTimeout(r, 400));
      const quiet = game.messages.size - quietBefore;
      const asleepAgain = asPlayer(() => sword.system.shownTriggers.length);

      await sheet.close();
      await who.delete();
      return [
        ["the GM reads both, asleep", gmSees,
          "The Second Name(asleep), What the Notches Count(asleep)"],
        ["and an unknown item tells a player nothing", playerUnknown, 0],
        ["waking one says so in chat", /wakes up/.test(said), true],
        ["naming the sword as the table knows it",
          /four hundred years of notches/.test(said), true],
        ["and naming what woke", /The Second Name/.test(said), true],
        ["the GM now reads one awake", awake,
          "The Second Name, What the Notches Count(asleep)"],
        ["while the item is unknown the player still reads nothing", playerStillNothing, 0],
        ["identified, the player reads the one that woke", playerSees, "The Second Name"],
        ["putting it back to sleep says nothing", quiet, 0],
        ["and the player reads nothing again", asleepAgain, 0]
      ];
    });
  });

  await probe("a slate lends what you drop on it", async () => {
    return page.evaluate(async () => {
      const { ITEMS, FEATURES, INJURIES } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { hero } = LIVE;

      const data = {
        ...hero.toObject(), _id: null, name: "Probe Author", items: [],
        prototypeToken: { ...hero.prototypeToken.toObject(), name: "Probe Author", actorLink: true }
      };
      delete data.system.decks;
      const who = await Actor.create(data, { keepId: false });

      const make = async (name, list, kind) => {
        const def = (list ?? ITEMS).find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await who.createEmbeddedDocuments("Item", [slateData({ ...def }, kind)]))[0];
      };

      /* The slate being authored, and the three things to drop on it. */
      const target = await make("Longsword", ITEMS, "item");
      const feature = await make("Strong", FEATURES, "feature");
      const injury = await make(INJURIES[0].name, INJURIES, "injury");
      const stranger = (await who.createEmbeddedDocuments("Item",
        [slateData({ name: "A Thing Nobody Wrote", slot: "pack" }, "item")]))[0];

      const sheet = target.sheet;
      await sheet.render({ force: true });
      await LIVE.drawn(".cr-lends", sheet);
      const zone = sheet.element.querySelector(".cr-lends");
      const hasZone = !!zone;

      const drop = async doc => {
        const dt = new DataTransfer();
        dt.setData("text/plain", JSON.stringify({ type: doc.documentName, uuid: doc.uuid }));
        zone.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true }));
        await new Promise(r => setTimeout(r, 500));
        return (target.system.triggers ?? [])
          .map(t => `${t.at}:${t.give.name}:${t.give.kind}`);
      };

      /* 1. A feature, which is lendable and in the catalogue. */
      const afterFeature = await drop(feature);
      /* 2. An item nobody wrote: a name `lend` could make nothing from. */
      const afterStranger = await drop(stranger);
      /* 3. An injury, which is an Item of a fourth type and deliberately not a lend: an injury is
       *    dealt, and `applyInjury` is the one gate permanence passes through. */
      const afterInjury = await drop(injury);

      /* And the rim answers a thing held over it, which is the only sign a target gives. */
      zone.dispatchEvent(new DragEvent("dragover", { dataTransfer: new DataTransfer(),
        bubbles: true, cancelable: true }));
      const litUp = zone.classList.contains("cr-lends--over");

      /* 4. A condition, which cannot be dragged because the name IS the thing. */
      await sheet.render({ force: true });
      await LIVE.drawn('[data-action="addLendCondition"]', sheet);
      const add = sheet.element.querySelector('[data-action="addLendCondition"]');
      const pick = sheet.element.querySelector(".cr-lends__add select");
      if (pick) pick.value = "cursed";
      const rowsBefore = (target.system.triggers ?? []).length;
      await LIVE.clicked(add, () => (target.system.triggers ?? []).length > rowsBefore);
      const afterCondition = (target.system.triggers ?? [])
        .map(t => `${t.at}:${t.give.name}:${t.give.kind}`);
      /* Only liftable conditions are offered, which is the one-way-door rule said in a dropdown. */
      const offered = [...(sheet.element.querySelectorAll(".cr-lends__add option") ?? [])]
        .map(o => o.value).sort().join(" ");

      /* 5. And a row comes off by index. */
      await sheet.render({ force: true });
      await LIVE.drawn('[data-action="removeLend"]', sheet);
      const rowsHeld = (target.system.triggers ?? []).length;
      await LIVE.clicked(sheet.element.querySelector('[data-action="removeLend"]'),
        () => (target.system.triggers ?? []).length < rowsHeld);
      const afterRemove = (target.system.triggers ?? [])
        .map(t => `${t.at}:${t.give.name}:${t.give.kind}`);

      await sheet.close();
      await who.delete();
      return [
        ["the sheet has somewhere to drop a thing", hasZone, true],
        ["a dropped feature becomes a trigger at equip", afterFeature.join(" "),
          "equip:Strong:feature"],
        ["a name the catalogue has not got is refused", afterStranger.join(" "),
          "equip:Strong:feature"],
        ["and so is an injury", afterInjury.join(" "), "equip:Strong:feature"],
        ["the rim answers what is held over it", litUp, true],
        ["a condition is added by name", afterCondition.join(" "),
          "equip:Strong:feature equip:cursed:condition"],
        ["and only liftable ones are offered", offered, "blessed cursed"],
        ["and a row comes off by index", afterRemove.join(" "), "equip:cursed:condition"]
      ];
    });
  });

  await probe("catalogue lending keeps both versions of The Kit distinct", async () => {
    return page.evaluate(async () => {
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Catalogue Lends");
      let imported, sheet;
      try {
        if (!await LIVE.until(() => !!LIVE.deckOf(actor, "actionHand"))) {
          throw new Error("The catalogue probe's action stacks were never created.");
        }
        const [gear, signature] = await Promise.all([
          game.packs.get("cardrpg.items").getDocument("MSgERwrVzxUt2Ap4"),
          game.packs.get("cardrpg.signatures").getDocument("aiQuBHBrkGcx2FPE")
        ]);
        [imported] = await Item.createDocuments([game.items.fromCompendium(gear)]);
        const [lender] = await actor.createEmbeddedDocuments("Item", [
          { type: "item", name: "Probe Lender", system: { slot: "hands" } }
        ]);
        sheet = lender.sheet;
        await sheet.render({ force: true });
        await LIVE.drawn(".cr-lends", sheet);
        const references = () => lender.system.triggers.map(trigger => trigger.give?.catalogueId);
        const drop = async (doc, count) => {
          const transfer = new DataTransfer();
          transfer.setData("text/plain", JSON.stringify({ type: "Item", uuid: doc.uuid }));
          sheet.element.querySelector(".cr-lends").dispatchEvent(new DragEvent("drop", {
            dataTransfer: transfer, bubbles: true
          }));
          await LIVE.until(() => references().length === count);
        };
        await drop(imported, 1);
        await drop(signature, 2);

        const expected = ["gear", "signature"].map(source => contentEntry("item", "The Kit", { source }));
        const ids = expected.map(entry => entry.id).join(" | ");
        const authoredArt = expected.map(entry => contentDocument(entry).img).join(" | ");
        const recorded = references().join(" | ");
        const lent = () => actor.items.filter(item => item.system.lentBy === lender.id);
        await lender.update({ "system.equipped": true });
        await LIVE.until(() => lent().length === 2);
        const copies = lent();
        const lentIds = copies.map(item => item.getFlag("cardrpg", "catalogueId")).sort().join(" | ");
        const art = expected.map(entry => copies.find(item =>
          item.getFlag("cardrpg", "catalogueId") === entry.id)?.img).join(" | ");
        await lender.update({ "system.equipped": false });
        const reclaimed = await LIVE.until(() => !lent().length);
        return [
          ["imported gear and the Signature save distinct trigger references", recorded, ids],
          ["equipping the lender creates both named entries", lentIds, expected.map(entry => entry.id).sort().join(" | ")],
          ["both lent copies keep their authored art", art, authoredArt],
          ["unequipping the lender reclaims both copies", reclaimed, true]
        ];
      } finally {
        await sheet?.close();
        await imported?.delete();
        for (const stack of LIVE.allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  await probe("a cursed sword will not come off", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const { hero } = LIVE;

      const data = {
        ...hero.toObject(), _id: null, name: "Probe Cursed", items: [],
        prototypeToken: { ...hero.prototypeToken.toObject(), name: "Probe Cursed", actorLink: true }
      };
      delete data.system.decks;
      const who = await Actor.create(data, { keepId: false });
      for (let i = 0; i < 40 && !who.system.decks?.fate; i++) {
        await new Promise(r => setTimeout(r, 100));
      }

      const until = async test => {
        for (let i = 0; i < 40; i++) {
          if (test()) return true;
          await new Promise(r => setTimeout(r, 100));
        }
        return false;
      };
      const asPlayer = async fn => {
        Object.defineProperty(game.user, "isGM", { value: false, configurable: true });
        try { return await fn(); } finally { delete game.user.isGM; }
      };
      const cursed = () => (who.system.conditions ?? []).some(c => c.key === "cursed");
      const misses = () => ["fate", "fateDiscard"].reduce((n, which) => n
        + [...(deckOf(who, which)?.cards ?? [])]
          .filter(c => c.type === "fate" && c.system.temporary && c.system.special === "miss")
          .length, 0);

      const def = ITEMS.find(d => d.name === "Sword of the Closed Hand");
      if (!def) return { missing: "Sword of the Closed Hand" };
      const [sword] = await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);
      const missesBefore = misses();

      /* 1. Take it up. */
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const landed = await until(cursed);
      const whose = (who.system.conditions ?? []).find(c => c.key === "cursed")?.creatorId
        === sword.id;
      const missLanded = await until(() => misses() === missesBefore + 1);

      /* 2. A player tries to put it down, and cannot. */
      const playerTried = await asPlayer(async () => {
        await sword.update({ "system.equipped": false, "system.equippedTo": "" });
        return who.items.get(sword.id)?.system?.equipped;
      });
      /* And cannot be rid of it either. */
      const playerDeleted = await asPlayer(async () => {
        await sword.delete();
        return !!who.items.get(sword.id);
      });
      const stillCursed = cursed();

      /* 3. The GM can, which is what makes the Lifted by lines possible. */
      await sword.update({ "system.equipped": false, "system.equippedTo": "" });
      const gmOff = !who.items.get(sword.id)?.system?.equipped;
      const lifted = await until(() => !cursed());
      /* And the Miss comes out with it, which is the half a spliced array would have left behind. */
      const missGone = await until(() => misses() === missesBefore);

      await who.delete();
      return [
        ["taking it up curses you", landed, true],
        ["and the blade is what did it", whose, true],
        ["and a Miss joins your fate deck", missLanded, true],
        ["a player cannot put it down", playerTried, true],
        ["nor be rid of it", playerDeleted, true],
        ["so the curse is still there", stillCursed, true],
        ["the GM can take it off", gmOff, true],
        ["and the curse goes with it", lifted, true],
        ["and the Miss comes out of the deck", missGone, true]
      ];
    });
  });

  await probe("a tainted blade taints what it hits", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;

      /*
       * **A copy must be given its own decks.**  [FIXED 2026-12-02]
       *
       * `hero.toObject()` carries `system.decks`, which is **ten document ids**, so a copy made
       * from it points at the hero's stacks rather than owning any. This probe tainted what it
       * thought was its own victim and put six Taint cards in the **hero's** discard pile; three
       * probes further down counted them and failed. Deleting the block lets the `createActor`
       * hook wire fresh ones, which is the same repair `repairCharacter` makes for a character
       * dragged out of a compendium.
       */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const wielder = await clean("Probe Wielder");
      const victim = await clean("Probe Victim");

      const def = ITEMS.find(d => d.name === "The Rotted Edge");
      if (!def) return { missing: "The Rotted Edge" };
      const [blade] = await wielder.createEmbeddedDocuments("Item",
        [slateData({ ...def }, "item")]);
      await blade.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await new Promise(res => setTimeout(res, 400));

      /* The rider is declared on the document, which is the half the schema owns. */
      /* The rider is a trigger at `hit` now, which is the migration this probe is holding
       * down: the blade still taints, and it says so in the one shape. */
      const onHit = (blade.system.triggers ?? []).filter(t => t.at === "hit");
      const declared = onHit.map(t => `${t.step.verb}/${t.step.param}`).join(" ");

      const taints = () => [...(deckOf(victim, "actionDiscard")?.cards ?? [])]
        .filter(c => c.type === "taint").length;
      const before = taints();
      const healthBefore = victim.system.health.value;

      let hits = 0;
      let misses = 0;
      for (let i = 0; i < 6; i++) {
        const out = await r.resolveAttack(wielder, {
          verb: "strike", item: blade, targets: [victim]
        });
        if (!out) break;
        if (out.missed) misses++;
        else hits++;
        await new Promise(res => setTimeout(res, 250));
      }
      const landed = taints() - before;
      const hurt = healthBefore - victim.system.health.value > 0;

      /* And an ordinary sword carries nothing, which is what says the rider is the rider and not
       * something every attack now does. */
      const plain = ITEMS.find(d => d.name === "Longsword");
      const [sword] = await wielder.createEmbeddedDocuments("Item",
        [slateData({ ...plain }, "item")]);
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const beforePlain = taints();
      let plainHits = 0;
      for (let i = 0; i < 4; i++) {
        const out = await r.resolveAttack(wielder, {
          verb: "strike", item: sword, targets: [victim]
        });
        if (out && !out.missed) plainHits++;
        await new Promise(res => setTimeout(res, 250));
      }
      const fromPlain = taints() - beforePlain;

      await wielder.delete();
      await victim.delete();
      return [
        ["the blade declares what it carries", declared, "tainting/1"],
        ["it landed some hits", hits > 0, true],
        ["and a Taint went in for each one", landed, hits],
        /* Every one of the six resolved, so `landed === hits` above is over a full sample
         * rather than over however many happened to get that far. */
        ["all six attacks resolved", hits + misses, 6],
        ["and the hits still did their damage", hurt, true],
        ["an ordinary sword hit too", plainHits > 0, true],
        ["and carried nothing with it", fromPlain, 0]
      ];
    });
  });

  await probe("a staff lends a spell and a card", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { deckOf, move } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const { hero } = LIVE;

      /* Its own decks, not the hero's: `toObject()` carries ten document ids. See the note in
       * the tainted-blade probe, which is where that cost three downstream failures. */
      const staffData = {
        ...hero.toObject(), _id: null, name: "Probe Staffbearer", items: [],
        prototypeToken: {
          ...hero.prototypeToken.toObject(), name: "Probe Staffbearer", actorLink: true
        }
      };
      delete staffData.system.decks;
      const who = await Actor.create(staffData, { keepId: false });
      for (let i = 0; i < 40 && !who.system.decks?.action; i++) {
        await new Promise(r => setTimeout(r, 100));
      }

      const until = async test => {
        for (let i = 0; i < 40; i++) {
          if (test()) return true;
          await new Promise(r => setTimeout(r, 100));
        }
        return false;
      };
      const make = async (name, { legacy = false } = {}) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        const data = slateData({ ...def }, "item");
        if (legacy) {
          delete data.system.triggers[0].step.doubleWhen;
          data.system.text = "Crossbow. Frozen 1 (1).";
        }
        return (await who.createEmbeddedDocuments("Item", [data]))[0];
      };
      const everywhere = name => {
        let n = 0;
        for (const stack of [deckOf(who, "action"), deckOf(who, "actionHand"),
          deckOf(who, "actionDiscard"), deckOf(who, "actionSpent"), deckOf(who, "skill"),
          deckOf(who, "skillHand"), deckOf(who, "skillDiscard")]) {
          for (const c of stack?.cards ?? []) if (c.name === name) n++;
        }
        return n;
      };

      const deckAtStart = deckOf(who, "action").cards.size;

      /* 1. In the pack, the staff lends nothing. */
      const staff = await make("Staff of the Spoken Word");
      await new Promise(r => setTimeout(r, 500));
      const idle = `${who.items.filter(i => i.name === "Scorch").length}/`
        + `${everywhere("The Long Formula")}`;

      /* 2. In both hands. */
      await staff.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const both = await until(() => who.items.some(i => i.name === "Scorch")
        && everywhere("The Long Formula") > 0);
      const spell = who.items.find(i => i.name === "Scorch");
      const spellIs = `${spell?.type}/${spell?.system?.prepared}`;
      const spellLent = spell?.system?.lentBy === staff.id;
      const deckGrew = deckOf(who, "action").cards.size - deckAtStart;
      const card = [...deckOf(who, "action").cards].find(c => c.name === "The Long Formula");
      const cardLent = card?.system?.lentBy === staff.id;

      /* 3. Draw it, so the thing that has to be reclaimed is a copy with a flagged home. */
      await move(deckOf(who, "action"), deckOf(who, "actionHand"), [card.id]);
      await new Promise(r => setTimeout(r, 400));
      const copies = everywhere("The Long Formula");

      /* 4. Put the staff down. */
      await staff.update({ "system.equipped": false, "system.equippedTo": "" });
      const bothGone = await until(() => !who.items.some(i => i.name === "Scorch")
        && everywhere("The Long Formula") === 0);
      const deckBack = deckOf(who, "action").cards.size - deckAtStart;
      await staff.delete();

      /* 5. And a skill card, which is the third deck and the one a creature may not have. */
      const sword = await make("The Questioning Sword");
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const taught = await until(() => everywhere("The Long Study") === 1);
      const skillCard = [...(deckOf(who, "skill")?.cards ?? [])]
        .find(c => c.name === "The Long Study");
      const skillLent = skillCard?.system?.lentBy === sword.id;
      const skillIs = `${skillCard?.type}/${skillCard?.system?.approach}`;
      await sword.update({ "system.equipped": false, "system.equippedTo": "" });
      const unlearned = await until(() => everywhere("The Long Study") === 0);

      await who.delete();
      return [
        ["a staff in the pack lends nothing", idle, "0/0"],
        ["held, the spell and the card both arrive", both, true],
        ["the spell is a spell, and in the book", spellIs, "spell/false"],
        ["carrying the staff's id", spellLent, true],
        ["the deck is one card richer", deckGrew, 1],
        ["and the card carries the staff's id too", cardLent, true],
        ["drawn, the lent card is two documents", copies, 2],
        ["put the staff down and both go", bothGone, true],
        ["and the deck is exactly the size it was", deckBack, 0],
        ["a sword teaches a skill card", taught, true],
        ["into the skill deck, with its approach", skillIs, "skill/lore"],
        ["and the sword's id on it", skillLent, true],
        ["sheathed, the lesson goes", unlearned, true]
      ];
    });
  });

  await probe("a ring lends a feature and takes it back", async () => {
    return page.evaluate(async () => {
      const { ITEMS, FEATURES } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { hero } = LIVE;

      /* A character with no items at all, so nothing it owns can answer for the ring. Linked, and
       * named, for the reason the probe two hundred lines up records. */
      /* Its own decks, for the reason the tainted-blade probe records. */
      const lenderData = {
        ...hero.toObject(), _id: null, name: "Probe Lender", items: [],
        prototypeToken: {
          ...hero.prototypeToken.toObject(), name: "Probe Lender", actorLink: true
        }
      };
      delete lenderData.system.decks;
      const who = await Actor.create(lenderData, { keepId: false });
      for (let i = 0; i < 40 && !who.system.decks?.action; i++) {
        await new Promise(r => setTimeout(r, 100));
      }

      const until = async test => {
        for (let i = 0; i < 40; i++) {
          if (test()) return true;
          await new Promise(r => setTimeout(r, 100));
        }
        return false;
      };
      const strongs = () => who.items.filter(i => i.name === "Strong");
      const make = async (name, list) => {
        const def = (list ?? ITEMS).find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await who.createEmbeddedDocuments("Item",
          [slateData({ ...def }, list === FEATURES ? "feature" : "item")]))[0];
      };

      /* 1. Carried and not worn: a ring in the pack lends nothing. */
      const ring = await make("Ring of the Ox");
      await new Promise(r => setTimeout(r, 500));
      const carried = strongs().length;

      /* 2. On the finger. */
      await ring.update({ "system.equipped": true, "system.equippedTo": "fingers" });
      const arrived = await until(() => strongs().length === 1);
      const lent = strongs()[0];
      const provenance = lent?.system?.lentBy === ring.id;
      const isFeature = lent?.type;
      /* And the real feature rather than a husk: Strong is +1 Strike with Heavy items. */
      const bonus = `${lent?.system?.bonus?.verb}+${lent?.system?.bonus?.value}`
        + `/${lent?.system?.bonus?.requiresTag}`;

      /* 3. Off again. */
      await ring.update({ "system.equipped": false, "system.equippedTo": "" });
      const reclaimed = await until(() => strongs().length === 0);

      /* 4. Rule 2, which is the one that could eat a level-up: a Strong of their own first. */
      const own = await make("Strong", FEATURES);
      await ring.update({ "system.equipped": true, "system.equippedTo": "fingers" });
      await new Promise(r => setTimeout(r, 700));
      const noSecond = strongs().length;
      const ownUnclaimed = !who.items.get(own.id)?.system?.lentBy;
      await ring.update({ "system.equipped": false, "system.equippedTo": "" });
      await new Promise(r => setTimeout(r, 700));
      const ownSurvived = !!who.items.get(own.id);
      await own.delete();
      await ring.delete();

      /* 5. The crown, which is the lend that has to argue with a slot. A helm on the head first,
       *    so `displace` is doing something rather than finding it empty. */
      const handBefore = who.system.handSize.max;
      const helm = await make("Great Helm");
      await helm.update({ "system.equipped": true, "system.equippedTo": "head" });
      await new Promise(r => setTimeout(r, 400));
      const sword = await make("Sword of the Crowned");
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const crowned = await until(() => who.items.some(i =>
        i.name === "Crown of the Quiet Mind" && i.system.equipped));
      const onHead = who.items.find(i => i.name === "Crown of the Quiet Mind")
        ?.system?.equippedSlot ?? "nowhere";
      /* Displaced, not destroyed: the helm comes off and goes back to being carried. */
      const helmNow = who.items.get(helm.id);
      const helmOff = !!helmNow && !helmNow.system.equipped;
      /* And what the crown grants is on the character, which is the grant sum reading a document
       * that only exists because the sword is in a hand. */
      const handAfter = who.system.handSize.max;

      await sword.update({ "system.equipped": false, "system.equippedTo": "" });
      const crownGone = await until(() => !who.items.some(i =>
        i.name === "Crown of the Quiet Mind"));

      await who.delete();
      return [
        ["a ring in the pack lends nothing", carried, 0],
        ["worn, the feature arrives", arrived, true],
        ["as a feature and not an item", isFeature, "feature"],
        ["carrying the ring's own id", provenance, true],
        ["and the real bonus with it", bonus, "strike+1/heavy"],
        ["off again, it is gone", reclaimed, true],
        ["a ring lends nothing to somebody already Strong", noSecond, 1],
        ["and does not claim the one they had", ownUnclaimed, true],
        ["so taking it off leaves that one alone", ownSurvived, true],
        ["the sword calls the crown onto a full head", crowned, true],
        ["and the crown is on the head", onHead, "head"],
        ["the helm is displaced rather than destroyed", helmOff, true],
        ["and the crown's hand size is on the character", handAfter - handBefore, 1],
        ["sheathe the sword and the crown goes with it", crownGone, true]
      ];
    });
  });

  /*
   * **Charges, which no source-text pin can prove.**  **[BUILT 2026-12-02]**
   *
   * Everything here is a number moving in a document: a row that fires twice and then stops, a
   * refusal that costs nothing, one charge spent on a swing that hit two people, and two
   * boundaries giving back different rows. `runTriggers` is called directly rather than through a
   * swing, because what is being measured is the counter and not the attack.
   */
  await probe("a wand spends its charges and a boundary gives them back", async () => {
    return page.evaluate(async () => {
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const { runTriggers } = await import("/systems/cardrpg/module/triggers.mjs");
      const { rechargeTriggers } = await import("/systems/cardrpg/module/charges.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Charger");
      const one = await clean("Probe Mark One");
      const two = await clean("Probe Mark Two");
      const taints = actor => [...(deckOf(actor, "actionDiscard")?.cards ?? [])]
        .filter(c => c.type === "taint").length;
      const row = (wand, index) => wand.system.triggers[index].charges.spent;

      /*
       * A wand nobody wrote: two charged rows, so the two payloads and the two boundaries are
       * both under test, and so is the claim that the count belongs to the row.
       */
      const [wand] = await who.createEmbeddedDocuments("Item", [slateData({
        name: "Probe Wand", weight: 1,
        triggers: [
          { at: "hit", step: { verb: "tainting", param: 1 },
            charges: { max: 2, per: "longRest" } },
          { at: "equip", give: { name: "Strong", kind: "feature" },
            charges: { max: 2, per: "combat" } }
        ]
      }, "item")]);
      if (!wand) return { missing: "the wand was refused" };

      /* 1. Three firings of a row with two charges. */
      let fired = 0;
      for (let i = 0; i < 3; i++) fired += await runTriggers(who, wand, "hit", { targets: [one] });
      const dosed = taints(one);
      const hitSpent = row(wand, 0);

      /* 2. Twice at a feature somebody can only have once: the refusal costs nothing. */
      await runTriggers(who, wand, "equip");
      await runTriggers(who, wand, "equip");
      const strongs = who.items.filter(i => i.name === "Strong").length;
      const equipSpent = row(wand, 1);

      /* 3. What the slate says while one row is out and the other is not. */
      const leftSaid = wand.system.chargesLeft.map(c => `${c.left}/${c.max}`).join(" ");
      const notYet = wand.system.allSpent;

      /* 4. A fight's end gives back the row that said `combat`, and only that row. */
      const backFromFight = await rechargeTriggers(who, ["combat"]);
      const afterFight = `${row(wand, 0)}/${row(wand, 1)}`;

      /* 5. And a rest gives back the other one. */
      await rechargeTriggers(who, ["shortRest", "longRest"]);
      const afterRest = `${row(wand, 0)}/${row(wand, 1)}`;

      /*
       * 6. One charge for the row, not one per target -- and `per: ""` is a boundary that never
       *    comes, so nothing anywhere gives this one back.
       */
      const [dart] = await who.createEmbeddedDocuments("Item", [slateData({
        name: "Probe Dart", weight: 1,
        triggers: [{ at: "hit", step: { verb: "tainting", param: 1 },
          charges: { max: 1, per: "" } }]
      }, "item")]);
      await runTriggers(who, dart, "hit", { targets: [one, two] });
      const spread = `${taints(one) - dosed}/${taints(two)}`;
      const dartSpent = row(dart, 0);
      await rechargeTriggers(who, ["combat", "shortRest", "longRest"]);
      const stillGone = row(dart, 0);
      /* Nothing left on it and no ability to drain, so the slate reads spent. */
      const dartSaysSpent = dart.system.allSpent;

      /*
       * 7. And the fourth dialect, folded in: a **named, hidden row** is what `powers` was. Asleep
       *    it is inert, which is the half that had to be built rather than renamed -- prose did
       *    nothing in any case, and a row that can taint what you hit has to be stopped.
       */
      const [relic] = await who.createEmbeddedDocuments("Item", [slateData({
        name: "Probe Relic", weight: 1,
        triggers: [{ at: "hit", hidden: true, name: "The Second Name",
          text: "It answers to a name nobody living has said aloud.",
          step: { verb: "tainting", param: 1 } }]
      }, "item")]);
      const markedBefore = taints(two);
      const asleepFired = await runTriggers(who, relic, "hit", { targets: [two] });
      const asleepDose = taints(two) - markedBefore;
      /* The GM sees it while it sleeps, which is the whole point of a secret kept on the sheet. */
      const gmSees = relic.system.shownTriggers.length;
      const woke = relic.toObject().system.triggers;
      woke[0].hidden = false;
      await relic.update({ "system.triggers": woke });
      const awakeFired = await runTriggers(who, relic, "hit", { targets: [two] });
      const awakeDose = taints(two) - markedBefore;

      await who.delete();
      await one.delete();
      await two.delete();
      return [
        ["a row with two charges fires twice", fired, 2],
        ["and only two doses land", dosed, 2],
        ["and the counter says two", hitSpent, 2],
        ["a feature they can only have once arrives once", strongs, 1],
        ["and the refusal costs nothing", equipSpent, 1],
        ["the slate says what is left on each row", leftSaid, "0/2 1/2"],
        ["and one charge left is not spent", notYet, false],
        ["a fight gives back the row that said so", backFromFight.join(","), "Probe Wand"],
        ["and leaves the other one alone", afterFight, "2/0"],
        ["a rest gives back the row that said that", afterRest, "0/0"],
        ["a swing that hit two spends one charge", dartSpent, 1],
        ["and both of them were dosed", spread, "1/1"],
        ["a row with no boundary never comes back", stillGone, 1],
        ["and the slate says it is spent", dartSaysSpent, true],
        ["a sleeping row does not fire", asleepFired, 0],
        ["and nothing lands while it sleeps", asleepDose, 0],
        ["though the GM can see it", gmSees, 1],
        ["woken, it fires", awakeFired, 1],
        ["and what it does lands", awakeDose, 1]
      ];
    });
  });

  /*
   * **The six moments that arrived second, each measured where it fires.**  **[BUILT 2026-12-02]**
   *
   * Counted by **charges** rather than by what the step did, which is the trick that makes this
   * readable: every row carries `{ max: 9, per: "" }`, so `spent` is a firing count and the step
   * is only there to make the row a row. What is under test is the call site.
   */
  /*
   * **An arrow that carries something, fired for real.**  **[BUILT 2026-12-02]**
   *
   * There was no live probe for this at all, which is worth recording: the field an arrow's
   * condition lived in was declared, validated, content-expressible and read by one branch, and
   * the thing that caught a whole class of it not working was a reading rather than a run. Now
   * that an arrow's landing half is a trigger row like a sword's, it gets a run.
   */
  await probe("an arrow lands what it carries, and is spent either way", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Archer");
      const foe = await clean("Probe Quarry");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const make = async name => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]))[0];
      };

      const bow = await make("Crossbow");
      await bow.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await wait(400);

      /* What the documents say, before anything is fired. */
      const sample = await make("Frost-dipped Bolt", { legacy: true });
      const suits = sample.system.suits(bow);
      const row = (sample.system.triggers ?? [])
        .map(t => `${t.at}:${t.step.condition}/${t.step.duration}/${t.step.intensity}/${t.step.doubleWhen}`).join(" ");
      /* The four and only the four: a step left here would be two dozen fields that look
       * authorable and do nothing. */
      const shotKeys = Object.keys(sample.system.shot).join(" ");
      const bodkin = await make("Bodkin Points");
      const pierce = bodkin.system.shot.ignores;

      /*
       * Fired until one lands, because a miss carries nothing and the draw is the draw. A fresh
       * bolt each time: core-rules 4 spends the piece whether it hits or not, and this probe
       * checks that as well -- the document is gone after every shot.
       */
      const intensities = [];
      let kept = 0;
      for (let i = 0; i < 12 && intensities.length < 3; i++) {
        await foe.update({ "system.health.value": foe.system.health.max });
        const bolt = await make("Frost-dipped Bolt");
        const out = await r.resolveAttack(who,
          { verb: "strike", item: bow, ammo: bolt, targets: [foe] });
        await wait(350);
        if (who.items.get(bolt.id)) kept++;
        if (!out) break;
        if (!out.missed) intensities.push(foe.system.conditions.find(c => c.key === "frozen")?.value);
      }

      await who.delete();
      await foe.delete();
      return [
        ["the bolt suits the crossbow", suits, true],
        ["and a legacy bolt migrates to the new hit rule", row, "hit:frozen/1/1/frozen"],
        ["while the shot is the four numbers alone", shotKeys, "mod area areaKind ignores"],
        ["and a bodkin still carries its pierce", pierce, 2],
        ["the landed bolts apply Frozen 1 then 2 and renew at 2", intensities.join("/"), "1/2/2"],
        ["and every piece fired is spent", kept, 0]
      ];
    });
  });

  /*
   * **The same mechanism under its second name.**  **[BUILT 2026-12-02]**
   *
   * equipment.md 11.6 said poison was *the same verb a crossbow reloads with* before any of it was
   * wired, so this probe asks the engine to agree: a vial suits a blade, is spent on the swing,
   * and lands what the handbook's table prints -- and a mace suits nothing, which is the trade.
   */
  await probe("a poison is readied onto a blade the way a shaft is nocked", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Poisoner");
      const foe = await clean("Probe Victim of It");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const make = async name => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]))[0];
      };

      const sword = await make("Longsword");
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      const mace = await make("Mace");
      const vial = await make("Blade Venom");
      /* On the belt, which is what "within reach" means: equipped into a slot the config calls
       * `freeEquip`. Belt holds two, so a poisoner carries two doses to hand. */
      await vial.update({ "system.equipped": true, "system.equippedTo": "belt" });
      await wait(400);

      /* Both halves of the suitability rule, which is where the trade lives. */
      const fitsBlade = vial.system.suits(sword);
      const fitsBlunt = vial.system.suits(mace);
      /* And the engine offers it: a vial within reach of a coatable weapon is a choice. */
      const offered = r.reachableAmmo(who, sword).map(p => p.name).join(", ");
      const offeredOnBlunt = r.reachableAmmo(who, mace).length;
      const says = vial.system.shotLine;

      /*
       * Swung until one connects, because a miss carries nothing. A fresh vial each time: one
       * application, whether it lands or not.
       *
       * **Serpent's Milk and not Blade Venom, because the numbers have to be deterministic.** A
       * save that comes up Partial *halves the duration* (`resolveCondition`), so a poison with a
       * save lands `(2)` or `(1)` depending on the draw -- which is correct and which made the
       * first draft of this probe fail against the handbook's own table. The Milk prints no save,
       * so what lands is what the table says: **Poisoned 0 (3)**, three rounds of no secondary
       * action and no damage at all.
       */
      let landed = false;
      let kept = 0;
      let swings = 0;
      for (let i = 0; i < 14 && !landed; i++) {
        const dose = await make("Serpent's Milk");
        swings++;
        const out = await r.resolveAttack(who,
          { verb: "strike", item: sword, ammo: dose, targets: [foe] });
        await wait(350);
        if (who.items.get(dose.id)) kept++;
        if (!out) break;
        if (!out.missed) landed = true;
      }
      const sick = (foe.system.conditions ?? []).find(c => c.key === "poisoned");

      await who.delete();
      await foe.delete();
      return [
        ["a vial suits a blade", fitsBlade, true],
        ["and suits no mace", fitsBlunt, false],
        ["the blade is offered the vial", offered, "Blade Venom"],
        ["and the mace is offered nothing", offeredOnBlunt, 0],
        ["the dialog reads what the vial promises", (says ?? "").slice(0, 21),
          "Apply with a Ready. N"],
        ["a blow connects inside fourteen swings", landed, true],
        ["and it poisons", !!sick, true],
        ["at the strength the table prints", sick ? `${sick.value}/${sick.duration}` : "none",
          "0/3"],
        ["and every vial used is spent", kept, 0]
      ];
    });
  });

  /*
   * **The charges archetype, end to end.**  **[BUILT 2026-12-02]**
   *
   * The *Wand of the Open Guard* is the first item in the catalogue that counts its own firings, so
   * this is the first time anything has asked a real world for the whole arc: three uses that land,
   * a fourth that does not, and a night that gives them back. The wand is not consumed, which is
   * the half charges exist for -- a Flask of Oil answers the same question once and is gone.
   */
  /*
   * **A blast that reaches its blast, and smoke that lands on the thrower.**  **[BUILT 2026-12-03]**
   *
   * These two printed their rules and did not keep them, each for a different reason, and each
   * reason was one word wide. The Firepot needed the use path to expand an area the way an attack
   * does; the Smoke Bomb needed a row to be able to say `self`, because `resolveUse` hands over
   * whoever the player had selected and a bomb at your own feet is the whole item.
   *
   * **Tokens on the scene, which this probe is the first of its family to need.** `areaTargets`
   * reads `getActiveTokens()` and the grid, so an actor with no token is an actor no blast can
   * find -- and the fallback it takes then is exactly what made the old behaviour look right.
   */
  await probe("a firepot burns its whole blast and a smoke bomb only the thrower", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { squaresBetween } = await import("/systems/cardrpg/module/board.mjs");
      const { hero } = LIVE;
      const scene = canvas.scene;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const thrower = await clean("Probe Thrower");
      const aimed = await clean("Probe Aimed At");
      const beside = await clean("Probe Beside Them");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const step = canvas.grid.size;

      /* One square apart, and the thrower three away -- a blast spares nobody, so standing in
       * your own fire is a thing this checks rather than a thing it avoids by luck. */
      const tokens = await scene.createEmbeddedDocuments("Token", [
        (await aimed.getTokenDocument({ x: 1500, y: 1500 })).toObject(),
        (await beside.getTokenDocument({ x: 1500 + step, y: 1500 })).toObject(),
        (await thrower.getTokenDocument({ x: 1500, y: 1500 + step * 3 })).toObject()
      ]);
      await wait(400);
      /* **Found by actor and not by index.** `createEmbeddedDocuments` handed this array back in
       * a different order on a full run than on a single one, and the two distances below came
       * out swapped -- the mechanism checks passed throughout, so the only thing order-dependent
       * here was the probe's own arithmetic about its own setup. */
      const tok = who => tokens.find(t => t.actor?.id === who.id)?.object;
      const apart = squaresBetween(tok(aimed), tok(beside));
      const away = squaresBetween(tok(aimed), tok(thrower));

      const burning = who => (who.system.conditions ?? []).find(c => c.key === "burning");
      const unseen = who => (who.system.conditions ?? []).some(c => c.key === "invisible");
      const make = async (who, name) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]))[0];
      };

      const pot = await make(thrower, "Firepot");
      await r.resolveUse(thrower, { item: pot, target: aimed });
      await wait(500);
      const onAimed = burning(aimed);
      const caught = `${onAimed ? `${onAimed.value}/${onAimed.duration}` : "none"}`;
      const alsoBeside = !!burning(beside);
      const notTheThrower = !burning(thrower);
      const potGone = !thrower.items.get(pot.id);

      /* And the smoke, thrown with somebody else selected -- which is the case that was wrong. */
      const bomb = await make(thrower, "Smoke Bomb");
      await r.resolveUse(thrower, { item: bomb, target: aimed });
      await wait(500);
      const throwerHidden = unseen(thrower);
      const aimedHidden = unseen(aimed);

      for (const t of tokens) await t.delete();
      await thrower.delete();
      await aimed.delete();
      await beside.delete();
      return [
        ["the two in the blast are one square apart", apart, 1],
        ["and the thrower is three away", away, 3],
        ["the pot burns what it was aimed at", caught, "1/2"],
        ["and the figure beside them too", alsoBeside, true],
        ["while three squares away is out of it", notTheThrower, true],
        ["and the pot is spent", potGone, true],
        ["the smoke hides whoever threw it", throwerHidden, true],
        ["and not the figure they had selected", aimedHidden, false]
      ];
    });
  });

  /*
   * **Armour eaten, which until now only a critical could do to you.**  **[BUILT 2026-12-03]**
   *
   * `corrode` lived on one face of the critical deck and on nothing else. *Reaver's Edge* printed
   * *on a Critical, Corrode 1* and nothing connected the two; the **Bog-Iron Edge** does it on
   * every landed Strike and pays for that as a relic.
   *
   * **The critical is arranged rather than waited for**, and that is a legitimate thing to do to
   * this deck: a fate draw comes off the **top**, the top is the lowest `sort`, and arranging the
   * top is what a **Read** does (core-rules 6). So the probe reads the deck down to the card it
   * needs instead of swinging twenty times and hoping.
   */
  /*
   * **Six places in the lore, each answering its own moment.**  **[BUILT 2026-12-03]**
   *
   * `cast`, `unequip`, `check`, `down`, `longRest`, `attack` and `turnStart` were all fired by
   * the engine and answered by nothing in the catalogue. These seven items answer them, and this
   * probe asks the world rather than the source whether each one does.
   *
   * Three of them charge a **cost** on a counter, so the second firing in the same fight must do
   * nothing -- which is the half a source pin cannot show.
   */
  /*
   * **Both kinds of aura, from one pair of hands.**  **[BUILT 2026-12-03]**
   *
   * The engine had one side of this branch and one rule about the bearer: every aura reached its
   * emitter's **own kind**, and never the emitter. Both halves were deliberately unwritten because
   * no content asked, and both have content now -- the *Wolf Peak Censer* points the other way and
   * *Marshal's Field Colours* takes the man holding it in.
   *
   * **The colours also prove the second home the field has.** An aura that takes in its bearer is
   * a fact about the bearer, so the colours carry no aura of their own: they lend *The Marshal's
   * Line*, and the aura rides on the feature. Three auras, two slates, and this probe is where the
   * difference is visible -- offline pins can read both fields but cannot watch a lent feature
   * arrive, reach two figures and be taken back.
   *
   * So the test is the one a half-finished implementation fails in exactly one direction: the
   * Company Standard must rally the friend and **not** the bearer, the colours must rally
   * **both**, and the censer must slow the enemy and neither of them.
   *
   * Tokens on the scene, because an aura is geometry: `aurasReaching` reads `squaresBetween` and
   * an unplaced figure is left out rather than guessed at.
   */
  await probe("three auras from one pair of hands, and one of them reaches the hands", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;
      const scene = canvas.scene;

      const clean = async (from, name) => {
        const data = {
          ...from.toObject(), _id: null, name, items: [],
          prototypeToken: { ...from.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        await new Promise(res => setTimeout(res, 200));
        return made;
      };
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!beast) return { missing: "no npc in the world" };
      const bearer = await clean(hero, "Probe Censer Bearer");
      const friend = await clean(hero, "Probe Friend");
      const enemy = await clean(beast, "Probe Enemy");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const step = canvas.grid.size;

      const tokens = await scene.createEmbeddedDocuments("Token", [
        (await bearer.getTokenDocument({ x: 1500, y: 1500 })).toObject(),
        (await friend.getTokenDocument({ x: 1500 + step, y: 1500 })).toObject(),
        (await enemy.getTokenDocument({ x: 1500 - step, y: 1500 })).toObject()
      ]);
      await wait(500);

      const make = async (name, slot) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        const [made] = await bearer.createEmbeddedDocuments("Item",
          [slateData({ ...def }, "item")]);
        await made.update({ "system.equipped": true, "system.equippedTo": slot });
        return made;
      };
      const censer = await make("Wolf Peak Censer", "hands");
      const standard = await make("Company Standard", "hands");
      await wait(400);
      /* Two hands are full, so the colours go on after the standard comes off -- which is also the
       * only way to tell the two standards apart, since both impose the same condition. */

      /* What each aura says it reaches, asked of the engine's own reader. */
      const reach = who => r.aurasReaching(who).map(a => `${a.slate.name}:${a.aura.condition}`)
        .sort().join(" ") || "nothing";
      const atFriend = reach(friend);
      const atEnemy = reach(enemy);
      const atBearer = reach(bearer);

      /* And what actually lands, through the pass the turn hook runs. */
      await r.imposeAuras(friend);
      await r.imposeAuras(enemy);
      await r.imposeAuras(bearer);
      await wait(400);
      const on = who => (who.system.conditions ?? []).map(c => c.key).sort().join(" ") || "none";
      const friendHas = on(friend);
      const enemyHas = on(enemy);
      /*
       * The bonus the standard carries rides on the condition instance, and the censer's carries
       * none -- read as a **value** and not as the field, because `bonus` is a sub-field of every
       * condition instance and so always reads back as an object. `collectBonuses` skips one with
       * no value at the other end, which is the same reading made here.
       */
      const enemyBonus = (enemy.system.conditions ?? [])
        .find(c => c.key === "slowed")?.bonus?.value ?? null;
      const friendBonus = (friend.system.conditions ?? [])
        .find(c => c.key === "rallied")?.bonus?.value ?? null;
      /* The standard leaves its bearer out: *a standard is worth nothing to the man holding it.* */
      const bearerUnderStandard = on(bearer);

      /*
       * And then the colours, which are the ruling: one hand, reach 1, and the Marshal is in it.
       * The standard comes off first because both hands are full and both impose `rallied` -- so
       * what is being measured could not be told apart otherwise.
       */
      await standard.update({ "system.equipped": false, "system.equippedTo": "" });
      await bearer.update({ "system.conditions": [] });
      await friend.update({ "system.conditions": [] });
      await wait(400);
      const colours = await make("Marshal's Field Colours", "hands");
      await wait(400);
      /*
       * **This pair of lines is the whole of the second home.** The colours carry no `aura` of
       * their own: equipping them lends *The Marshal's Line*, and the aura is on that feature. So
       * what `aurasReaching` names here has to be the **feature**, and if the lending did not fire
       * the next line reads "nothing" rather than failing somewhere near the trigger runner.
       */
      const lent = bearer.items.filter(i => i.type === "feature").map(i => i.name).join(", ");
      const atBearerNow = reach(bearer);
      await r.imposeAuras(bearer);
      await r.imposeAuras(friend);
      await r.imposeAuras(enemy);
      await wait(400);
      const bearerUnderColours = on(bearer);
      const friendUnderColours = on(friend);

      /*
       * **And the aura has to end when the pole goes down**, which for a lent feature is two
       * things rather than one: `reclaim` deletes the feature, and the aura goes with it because
       * the aura was never on the item. An item aura stops for the plainer reason -- `slateCounts`
       * wants it equipped -- so this half is only testable on the colours.
       */
      await colours.update({ "system.equipped": false, "system.equippedTo": "" });
      await wait(500);
      const lentAfter = bearer.items.filter(i => i.type === "feature").map(i => i.name).join(", ")
        || "none";
      const atBearerAfter = reach(bearer);

      for (const t of tokens) await t.delete();
      await bearer.delete();
      await friend.delete();
      await enemy.delete();
      void censer;
      void standard;
      return [
        ["the friend is reached by the standard alone", atFriend, "Company Standard:rallied"],
        ["the enemy by the censer alone", atEnemy, "Wolf Peak Censer:slowed"],
        ["and the bearer by neither", atBearer, "nothing"],
        ["the friend is rallied and not slowed", friendHas, "rallied"],
        ["the enemy is slowed and not rallied", enemyHas, "slowed"],
        ["and the censer's condition carries no bonus", enemyBonus, null],
        ["while the standard's carries its defend", friendBonus, 1],
        ["the standard leaves its own bearer out", bearerUnderStandard, "none"],
        ["the colours lend a feature", lent, "The Marshal's Line"],
        ["and the feature is what reaches the bearer", atBearerNow, "The Marshal's Line:rallied"],
        ["and rallies him", bearerUnderColours, "rallied"],
        ["and the friend beside him too", friendUnderColours, "rallied"],
        ["putting the pole down takes the feature back", lentAfter, "none"],
        ["and the aura with it", atBearerAfter, "nothing"]
      ];
    });
  });

  await probe("seven items out of the lore, each answering its own moment", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { applyHarm } = await import("/systems/cardrpg/module/harm.mjs");
      const { rest } = await import("/systems/cardrpg/module/decks/play.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Pilgrim");
      const foe = await clean("Probe Struck At");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const make = async (owner, name, slot) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        const [made] = await owner.createEmbeddedDocuments("Item",
          [slateData({ ...def }, "item")]);
        if (slot) await made.update({ "system.equipped": true, "system.equippedTo": slot });
        return made;
      };
      const taints = () => [...(deckOf(who, "actionDiscard")?.cards ?? []),
        ...(deckOf(who, "actionHand")?.cards ?? [])].filter(c => c.type === "taint").length;
      const has = key => (who.system.conditions ?? []).some(c => c.key === key);

      /* 1. A cast, taxed once a fight. */
      const seal = await make(who, "Blood-Tax Seal", "fingers");
      await wait(400);
      const [spell] = await who.createEmbeddedDocuments("Item",
        [slateData({ name: "Probe Cantrip", strength: 1, kind: "formula" }, "spell")]);
      await spell.update({ "system.prepared": true });
      const taintStart = taints();
      await r.payToCast(who, spell);
      await wait(400);
      const taxed = taints() - taintStart;
      await spell.update({ "system.prepared": true, "system.drained": false });
      await r.payToCast(who, spell);
      await wait(400);
      const taxedTwice = taints() - taintStart;

      /* 2. A check, taxed once a rest. */
      const tin = await make(who, "Dreamwort Tin", "belt");
      await wait(300);
      const skill = [...(deckOf(who, "skill")?.cards ?? [])].find(c => c.type === "skill");
      const beforeCheck = taints();
      if (skill) {
        await r.resolveCheck(who, { approach: skill.system.approach, dc: 10, card: skill });
      }
      await wait(400);
      const checked = taints() - beforeCheck;

      /* 3. Going down, which the goddess attends. */
      const fallen = await clean("Probe Fallen Pilgrim");
      await fallen.update({ "system.health.value": 1, "system.conditions": [] });
      const obol = await make(fallen, "Aecht's Obol", "belt");
      const fall = await applyHarm(fallen, 1);
      // The injury draw may immediately consume Blessed, so check the Obol's activation.
      const attended = fall.dropped && obol.system.triggers[0].charges.spent === 1;
      await fallen.delete();

      /* 4. A swing, which marks whether or not it lands. */
      const club = await make(who, "The Club of Vax", "hands");
      await wait(400);
      await r.resolveAttack(who, { verb: "strike", item: club, targets: [foe] });
      await wait(400);
      const marked = (foe.system.conditions ?? []).some(c => c.key === "marked");

      /* 5. A night, which brews a dose. */
      const kit = await make(who, "The Purple's Alembic", "belt");
      await wait(300);
      const vialsBefore = who.items.filter(i => i.name === "Blade Venom").length;
      await rest(who, { long: true });
      await wait(900);
      const vialsAfter = who.items.filter(i => i.name === "Blade Venom").length;

      /* 6. And the token, whose whole rule is that you keep wearing it. */
      const token = await make(who, "Guest Token of Echterhof", "neck");
      await wait(400);
      const curseBefore = has("cursed");
      await token.update({ "system.equipped": false, "system.equippedTo": "" });
      await wait(600);
      const curseAfter = has("cursed");

      /*
       * 7. And the start of a turn, which only a curse wants: everything else an item might do on
       *    that beat is a heal, a draw or a point of stamina, and a step can do none of the three.
       *    Called directly rather than through a fight, because what is under test is the row --
       *    the call site in `onTurnStart` is held down offline.
       */
      const { runMoment } = await import("/systems/cardrpg/module/triggers.mjs");
      const brand = await make(who, "Token of the Soot Club", "neck");
      await wait(400);
      const beforeTurn = taints();
      await runMoment(who, "turnStart");
      await wait(400);
      const firstTurn = taints() - beforeTurn;
      await runMoment(who, "turnStart");
      await wait(400);
      const secondTurn = taints() - beforeTurn;
      void brand;

      await who.delete();
      await foe.delete();
      return [
        ["the seal taxes the first cast", taxed, 1],
        ["and not the second in the same fight", taxedTwice, 1],
        ["the tin taxes a check", checked, 1],
        ["the goddess attends a fall", attended, true],
        ["the club marks what it swung at", marked, true],
        ["a night brews one dose", `${vialsBefore}->${vialsAfter}`, "0->1"],
        ["the token is quiet while it is worn", curseBefore, false],
        ["and taking it off is the curse", curseAfter, true],
        ["the slag takes its due on the first turn", firstTurn, 1],
        ["and not again in the same fight", secondTurn, 1]
      ];
    });
  });

  await probe("a critical eats armour, and the bog iron eats it every swing", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Reaver");
      const foe = await clean("Probe Armoured");
      const other = await clean("Probe Armoured Too");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const make = async (owner, name) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await owner.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]))[0];
      };

      /* Something to eat: a mail shirt is armour 2, so one bite leaves one. */
      const mail = await make(foe, "Mail Shirt");
      await mail.update({ "system.equipped": true, "system.equippedTo": "body" });
      const spare = await make(other, "Mail Shirt");
      await spare.update({ "system.equipped": true, "system.equippedTo": "body" });
      const sword = await make(who, "Reaver's Edge");
      await sword.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await wait(400);
      const armourStart = mail.system.armorNow;

      /* Read the deck down to the critical. */
      const fate = LIVE.deckOf(who, "fate");
      const crit = fate.cards.find(c => c.system.special === "crit");
      if (!crit) return { missing: "no critical in the fate deck" };
      const top = Math.min(...fate.cards.map(c => c.sort ?? 0));
      await crit.update({ sort: top - 100 });
      await wait(250);
      const arranged = [...fate.cards].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))[0]?.id
        === crit.id;

      const out = await r.resolveAttack(who, { verb: "strike", item: sword, targets: [foe] });
      await wait(500);
      /* The same reading the resolver makes: `critical` is the drawn fate card being one.
       * The first draft guessed at `out.crit`, which the return does not carry -- and the
       * corrode below passed anyway, because a sword with no `hit` row has only one way to
       * have eaten that point. */
      const wasCrit = out?.fate?.used?.system?.special === "crit";
      const afterCrit = mail.system.armorNow;
      /*
       * **Eaten, and possibly twice over.**  One of the twelve faces of the critical deck is
       * *The Armour Gives*, which corrodes a point itself -- so a critical that draws it eats one for the
       * deck and one for the sword, and the mail goes from 2 to 0 in a single blow. That is
       * correct and it is why this cannot be an equality: the first version of this probe asserted
       * exactly 1, passed on its own, and failed in a full run the moment the deck drew its own
       * corrode.
       */
      const eaten = armourStart - afterCrit;

      /* And the relic on its own mail, because the sword may have eaten all of the first. */
      await sword.update({ "system.equipped": false, "system.equippedTo": "" });
      const bog = await make(who, "The Bog-Iron Edge");
      await bog.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await wait(400);
      const before = spare.system.armorNow;
      let landed = false;
      for (let i = 0; i < 14 && !landed; i++) {
        const swing = await r.resolveAttack(who, { verb: "strike", item: bog, targets: [other] });
        await wait(300);
        if (swing && !swing.missed) landed = true;
      }
      const afterBog = spare.system.armorNow;

      await who.delete();
      await foe.delete();
      await other.delete();
      return [
        ["the mail starts at two", armourStart, 2],
        ["the critical is on top of the fate deck", arranged, true],
        ["and the swing is a critical", wasCrit, true],
        ["the sword eats at least a point of it", eaten >= 1, true],
        ["and no more than the deck can add to it", eaten <= 2, true],
        ["a landed swing of the relic eats one too", landed && afterBog < before, true]
      ];
    });
  });

  /*
   * **And the other half of the pair: an edge taken off whoever swung at you.**
   *
   * `blunt` was the critical deck's other private verb. The **Chitin Gorget** answers at `defend`,
   * which fires on the gear of whoever was *attacked* -- so what it blunts is the attacker's own
   * weapon, twice a fight and then not at all.
   */
  await probe("a gorget of chitin takes the edge off whoever swings, twice", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const worn = await clean("Probe Gorgeted");
      const swinger = await clean("Probe Swinger");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const make = async (owner, name) => {
        const def = ITEMS.find(d => d.name === name);
        if (!def) throw new Error(`no content for ${name}`);
        return (await owner.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]))[0];
      };

      const gorget = await make(worn, "Chitin Gorget");
      await gorget.update({ "system.equipped": true, "system.equippedTo": "neck" });
      const blade = await make(swinger, "Longsword");
      await blade.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await wait(400);
      const strikes = [blade.system.valueFor("strike")];

      /* Three swings at the gorget's wearer. Two are answered and the third is not. */
      for (let i = 0; i < 3; i++) {
        await r.resolveAttack(swinger, { verb: "strike", item: blade, targets: [worn] });
        await wait(400);
        strikes.push(blade.system.valueFor("strike"));
      }
      const spent = gorget.system.triggers[0].charges.spent;

      await worn.delete();
      await swinger.delete();
      return [
        ["the longsword starts at three", strikes[0], 3],
        ["and reads 3 2 1 1 across three swings", strikes.join(" "), "3 2 1 1"],
        ["two charges spent and no more", spent, 2]
      ];
    });
  });

  await probe("a wand spends three charges a day and a night returns them", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { rest } = await import("/systems/cardrpg/module/decks/play.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Waver");
      const foe = await clean("Probe Waved At");
      const wait = ms => new Promise(res => setTimeout(res, ms));

      const def = ITEMS.find(d => d.name === "Wand of the Open Guard");
      if (!def) return { missing: "Wand of the Open Guard" };
      const [wand] = await who.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);
      await wand.update({ "system.equipped": true, "system.equippedTo": "hands" });
      await wait(400);

      const spent = () => wand.system.triggers[0].charges.spent;
      const unbalanced = () => (foe.system.conditions ?? []).some(c => c.key === "offBalance");
      const clear = async () => {
        await foe.update({ "system.conditions": [] });
        await wait(150);
      };

      /* Three that land. */
      const landed = [];
      for (let i = 0; i < 3; i++) {
        await clear();
        await r.resolveUse(who, { item: wand, target: foe });
        await wait(300);
        landed.push(unbalanced() ? "yes" : "no");
      }
      const afterThree = spent();

      /* And a fourth that is still a use -- the wand is not consumed -- and lands nothing. */
      await clear();
      await r.resolveUse(who, { item: wand, target: foe });
      await wait(300);
      const fourth = unbalanced() ? "yes" : "no";
      const stillThere = !!who.items.get(wand.id);
      const afterFour = spent();

      /* A night gives them back; an hour would not, because the row says `longRest`. */
      await rest(who, { long: false });
      await wait(600);
      const afterHour = spent();
      await rest(who, { long: true });
      await wait(700);
      const afterNight = spent();

      await clear();
      await r.resolveUse(who, { item: wand, target: foe });
      await wait(300);
      const again = unbalanced() ? "yes" : "no";

      await who.delete();
      await foe.delete();
      return [
        ["three uses, three landings", landed.join(" "), "yes yes yes"],
        ["and the counter says three", afterThree, 3],
        ["the fourth lands nothing", fourth, "no"],
        ["and spends nothing", afterFour, 3],
        ["the wand is still in hand", stillThere, true],
        ["an hour gives back nothing", afterHour, 3],
        ["a night gives back all three", afterNight, 0],
        ["and it works again", again, "yes"]
      ];
    });
  });

  await probe("a swing, a cast, a check and a night are all moments", async () => {
    return page.evaluate(async () => {
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { rest } = await import("/systems/cardrpg/module/decks/play.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks/stacks.mjs");
      const { hero } = LIVE;

      /* Own decks, for the reason the tainted-blade probe records. */
      const clean = async name => {
        const data = {
          ...hero.toObject(), _id: null, name, items: [],
          prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
        };
        delete data.system.decks;
        const made = await Actor.create(data, { keepId: false });
        for (let i = 0; i < 40 && !made.system.decks?.actionDiscard; i++) {
          await new Promise(res => setTimeout(res, 100));
        }
        return made;
      };
      const who = await clean("Probe Mover");
      const foe = await clean("Probe Foe");
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const spent = (doc, at) =>
        (doc.system.triggers ?? []).find(row => row.at === at)?.charges?.spent ?? -1;

      const counted = { step: { verb: "tainting", param: 1 }, charges: { max: 9, per: "" } };
      const [kit] = await who.createEmbeddedDocuments("Item", [slateData({
        name: "Probe Kit", slot: "hands", hands: 1, weight: 1,
        verbs: { strike: { value: 4 } },
        triggers: [
          { at: "attack", ...counted }, { at: "cast", ...counted }, { at: "check", ...counted },
          { at: "shortRest", ...counted }, { at: "longRest", ...counted }
        ]
      }, "item")]);
      await kit.update({ "system.equipped": true, "system.equippedTo": "hands" });
      /* And the one thing on the other side of the blow, because `defend` is the only moment that
       * fires on gear its owner did not swing. */
      const [cloak] = await foe.createEmbeddedDocuments("Item", [slateData({
        name: "Probe Cloak", slot: "body", weight: 1,
        triggers: [{ at: "defend", ...counted }]
      }, "item")]);
      await cloak.update({ "system.equipped": true, "system.equippedTo": "body" });
      await wait(500);

      await r.resolveAttack(who, { verb: "strike", item: kit, targets: [foe] });
      await wait(500);
      const swung = spent(kit, "attack");
      const answered = spent(cloak, "defend");

      /* A spell with no price at all, which is the path the argument was about: `cast` hung off a
       * return instead of `consume` would have missed exactly this one. */
      const [spell] = await who.createEmbeddedDocuments("Item",
        [slateData({ name: "Probe Cantrip", strength: 1, kind: "formula" }, "spell")]);
      await spell.update({ "system.prepared": true });
      const paid = await r.payToCast(who, spell);
      await wait(400);
      const cast = spent(kit, "cast");

      /*
       * **A check needs a card**, which `resolveCheck` does not draw for you -- and the first
       * draft of this probe called it without one, got a refusal and a `check` count of nought,
       * and was right to: a moment fires when the thing happens, and nothing happened. So the
       * approach comes off the card, which is the idiom the check probes upstream already use.
       */
      const skill = [...(deckOf(who, "skill")?.cards ?? [])].find(c => c.type === "skill");
      const made = skill
        ? await r.resolveCheck(who, { approach: skill.system.approach, dc: 10, card: skill })
        : null;
      await wait(500);
      const checked = `${made ? "checked" : "no card"}/${spent(kit, "check")}`;

      /* The night first, because it is what puts the rest tokens back that an hour costs. */
      await rest(who, { long: true });
      await wait(700);
      const afterNight = `${spent(kit, "shortRest")}/${spent(kit, "longRest")}`;
      await rest(who, { long: false });
      await wait(700);
      const afterHour = `${spent(kit, "shortRest")}/${spent(kit, "longRest")}`;

      await who.delete();
      await foe.delete();
      return [
        ["a swing is a moment", swung, 1],
        ["and the one swung at answers with their own", answered, 1],
        ["a cast with no price to pay is still a cast", `${paid}/${cast}`, "true/1"],
        ["a check is a moment", checked, "checked/1"],
        ["a night wakes the night's row and not the hour's", afterNight, "0/1"],
        ["and then an hour wakes the hour's", afterHour, "1/1"]
      ];
    });
  });

  await probe("an unidentified item is what it looks like", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { hero } = LIVE;

      const def = ITEMS.find(i => i.name === "Blade of the Eager Hand");
      if (!def) return { missing: "Blade of the Eager Hand" };
      const [blade] = await hero.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);

      const asPlayer = fn => {
        Object.defineProperty(game.user, "isGM", { value: false, configurable: true });
        try { return fn(); } finally { delete game.user.isGM; }
      };

      /* The GM, who decided it was unidentified and must be able to read it. */
      const gmSees = blade.system.shownName;
      const gmSecret = blade.system.secret;
      /* What the table knows, which has no viewer in it and is what chat bakes. */
      const table = blade.system.tableName;
      /* And the player at the other end of the same world. */
      const playerSees = asPlayer(() => blade.system.shownName);
      const playerSecret = asPlayer(() => blade.system.secret);

      /* Identifying it is one field, and both ends agree again afterwards. */
      await blade.update({ "system.identified": true });
      const afterPlayer = asPlayer(() => blade.system.shownName);
      const afterSecret = asPlayer(() => blade.system.secret);
      const afterTable = blade.system.tableName;
      /* And the GM is a GM again, which is the thing a shadowed property could have broken. */
      const stillGM = game.user.isGM;

      await blade.delete();
      return [
        ["the GM reads through it", gmSees, "Blade of the Eager Hand"],
        ["and nothing is withheld from them", gmSecret, false],
        ["what the table knows is what it looks like", table, "an old sword, very sharp"],
        ["and that is what a player reads", playerSees, "an old sword, very sharp"],
        ["with the rest of the row withheld", playerSecret, true],
        ["identified, the player reads the name", afterPlayer, "Blade of the Eager Hand"],
        ["and nothing is withheld any more", afterSecret, false],
        ["and the table knows it too", afterTable, "Blade of the Eager Hand"],
        ["and the GM is still a GM afterwards", stillGM, true]
      ];
    });
  });

  await probe("a printed rule survives being loaded", async () => {
    return page.evaluate(async () => {
      const items = await game.packs.get("cardrpg.items").getDocuments();
      const withText = items.filter(d => (d.system?.text ?? "") !== "");
      const lotus = items.find(d => d.name === "Black Lotus");

      /* An action card lives inside a Cards document, so the cards are the children. */
      const decks = await game.packs.get("cardrpg.decks").getDocuments();
      const cards = decks.flatMap(d => [...d.cards]);
      const actions = cards.filter(c => c.type === "action" && (c.system?.text ?? "") !== "");
      const bash = cards.find(c => c.name === "Shield Bash");

      /* And the other half of the point: the tray's own tooltip, which is where a player meets it.
       * Built off a real card rather than asserted about the template. */
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      void CardRPGTray;
      return [
        /* 77 since *Marshal's Field Colours* gained one [2026-12-03]: it carries no aura of
         * its own any more, it lends a feature that does, and the sentence saying so is the
         * `text` the catalogue cannot derive. The Company Standard still has none, because
         * its aura IS on the item and the handbook derives that sentence. */
        ["items off the shelf that kept their printed rule", withText.length, 77],
        ["and the dose still says what it does",
          lotus?.system?.text ?? "nothing",
          "Apply with a Ready. Next Strike that hits: Poisoned 3 (2), resist Might 9."],
        /* 63 since *Pull Them Down* traded its sentence for `requiresTarget` [2026-12-10]:
         * the Prone-or-Grappled limit is now a field the resolver enforces, not text. */
        ["action cards that kept theirs", actions.length, 63],
        ["and the shield still says it does no damage",
          bash?.system?.text ?? "nothing",
          "No damage. On contact, push 2. Use a separate Move to take the vacated square."]
      ];
    });
  });

  await probe("a standard rallies the men around it", async () => {
    return page.evaluate(async () => {
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      const pause = () => new Promise(res => setTimeout(res, 900));

      const made = [];
      const put = async (actor, x, y) => {
        const [doc] = await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc);
        return doc;
      };
      const mate = await Actor.create({
        ...hero.toObject(), _id: null, name: "Probe Rallied",
        prototypeToken: {
          ...hero.prototypeToken.toObject(), name: "Probe Rallied", actorLink: true
        }
      }, { keepId: false });
      await mate.update({ "system.conditions": [] });

      const def = ITEMS.find(i => i.name === "Company Standard");
      if (!def) return { missing: "Company Standard" };
      const [standard] = await hero.createEmbeddedDocuments("Item",
        [slateData({ ...def }, "item")]);
      await standard.update({ "system.equipped": true, "system.equippedTo": "hands" });

      /* Two squares apart on a 100-unit grid, which is inside the aura's range of 2. */
      const th = await put(hero, 700, 1300);
      const tm = await put(mate, 900, 1300);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: th.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: tm.id, sceneId: canvas.scene.id, actorId: mate.id, initiative: 10 }
      ]);
      await combat.startCombat();
      await pause();

      /* The read, which changes nothing and is the half a sheet would show a player. */
      const reaching = r.aurasReaching(mate).map(a => a.slate.name).join(",");
      const bearerSees = r.aurasReaching(hero).length;

      /* And the renewal, on the standing figure's own turn. */
      await combat.nextTurn();
      await pause();
      const live = (mate.system.conditions ?? []).find(c => c.key === "rallied");
      const total = r.collectBonuses(mate, "defend", null).total;
      const bearer = (hero.system.conditions ?? []).some(c => c.key === "rallied");

      /* In the pack it is a pole in a bag: *what you are is simply true, an item has to be
       * equipped*, and the aura asks that question through the same function the grant sum does. */
      await standard.update({ "system.equipped": false });
      const unequipped = r.aurasReaching(mate).length;

      /* And the other way out, which is the one that makes it an aura: distance. */
      await standard.update({ "system.equipped": true });
      await tm.update({ x: 1100, y: 1300 });
      await pause();
      const far = r.aurasReaching(mate).length;

      await combat.delete();
      await pause();
      for (const doc of made) await doc.delete();
      await mate.delete();
      await standard.delete();

      return [
        ["the pass finds the standard two squares off", reaching, "Company Standard"],
        ["and the man holding it is not inside his own aura", bearerSees, 0],
        ["their turn comes round and it lands", live ? "rallied" : "not rallied", "rallied"],
        ["one round at a time, like the ground", live?.duration ?? 0, 1],
        ["carrying the bonus the standard carries",
          `${live?.bonus?.verb ?? "none"}+${live?.bonus?.value ?? 0}`, "defend+1"],
        ["which the bonus reader was already counting", total, 1],
        ["and the bearer gets nothing out of it himself", bearer, false],
        ["an unequipped standard rallies nobody", unequipped, 0],
        ["and four squares off is out of reach", far, 0]
      ];
    });
  });

  await probe("the claim control, measured rather than read", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const resolve = await import("/systems/cardrpg/module/resolve.mjs");
      const { hero } = LIVE;
      await resolve.clearEdge(hero);
      for (const t of CardRPGTray.openTrays) await t.close();
      const tray = game.cardrpg.openTray(hero);
      await tray.render({ force: true });
      await LIVE.drawn(".cr-edge__state");

      const states = [...document.querySelectorAll(".cr-edge__state")];
      const labels = states.map(b => b.textContent.trim()).join(", ");
      /* On the screen means: a box with area, and inside the window. A control the layout has
       * pushed off the edge is a control nobody has. */
      const shown = states.filter(b => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0
          && r.bottom > 0 && r.right > 0
          && r.top < window.innerHeight && r.left < window.innerWidth;
      }).length;

      /* And the portrait, which is the other thing reported missing from this same panel. */
      const face = document.querySelector(".cr-options__face");
      const faceBox = face?.getBoundingClientRect();
      const faceShown = !!faceBox && faceBox.width > 0 && faceBox.height > 0;
      const faceLoaded = !!face && face.complete && face.naturalWidth > 0;

      /* Press the one that claims advantage, as a player would. */
      const plus = states.find(b => b.dataset.mode === "1");
      const modeBefore = resolve.readEdge(hero)?.mode ?? 0;
      await LIVE.clicked(plus, () => (resolve.readEdge(hero)?.mode ?? 0) !== modeBefore);
      const claimed = resolve.readEdge(hero)?.mode ?? 0;

      /* And does the resolver draw differently for it. */
      const npc = game.actors.find(a => a.type === "npc");
      const withClaim = resolve.advantageFor(hero, npc, {});
      await resolve.clearEdge(hero);
      const without = resolve.advantageFor(hero, npc, {});
      for (const t of CardRPGTray.openTrays) await t.close();

      return [
        ["the three states the panel offers", labels, "Disadvantage, Normal, Advantage"],
        ["and how many are a box inside the window", shown, 3],
        ["the actor's face is on the same panel", faceShown, true],
        ["and the picture actually loaded", faceLoaded, true],
        ["pressing advantage claims it", claimed, 1],
        ["and the resolver draws with it", withClaim.mode, 1],
        ["and says why, in the words the table will read",
          withClaim.reasons.some(r => /claimed/.test(r)), true],
        ["and without it once it is spent", without.mode, 0]
      ];
    });
  });

  await probe("the HUD a GM gets when the goblin's turn comes", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      if (!npc) return [["a monster to take a turn", "none in the world", "one"]];
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();

      const place = async (actor, x) =>
        (await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1000 })).toObject()]))[0];
      const ph = await place(hero, 1000);
      const pn = await place(npc, 1200);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      /* Long enough for a close transition to finish, so a HUD on its way out is not counted. */
      const settled = () => new Promise(r => setTimeout(r, 1400));
      const whose = () => CardRPGTray.openTrays.map(t => t.actor?.name).sort().join(", ");

      await combat.startCombat();
      await settled();
      const onFirstTurn = whose();

      /* What the hook could see, which is the fault itself rather than its symptom. */
      let stale = "none";
      let fresh = "none";
      const id = Hooks.on("combatTurn", (c, upd) => {
        stale = c.combatant?.actor?.name ?? "nobody";
        fresh = c.turns?.[upd?.turn]?.actor?.name ?? "nothing in updateData";
      });
      await combat.nextTurn();
      await settled();
      Hooks.off("combatTurn", id);
      const acting = combat.combatant?.actor?.name ?? "nobody";
      const onGoblinTurn = whose();

      /* And the other half of the report: picking the token up by hand. */
      pn.object?.control({ releaseOthers: true });
      await settled();
      const bySelection = whose();

      await combat.delete();
      await ph.delete();
      await pn.delete();
      for (const t of CardRPGTray.openTrays) await t.close();
      return [
        ["the client running this is a GM", game.user.isGM, true],
        ["the fight opens on the hero", onFirstTurn, hero.name],
        ["and the goblin's turn comes round", acting, npc.name],
        ["what the combat says inside the hook is the turn that ended", stale, hero.name],
        ["and what updateData says is the turn that started", fresh, npc.name],
        ["so the HUD on the screen is the goblin's", onGoblinTurn, npc.name],
        ["and one HUD is open, not two", bySelection, npc.name]
      ];
    });
  });

  /*
   * **And the three it was reported beside**, each of which turned out to be built. They stay
   * because a rule somebody reported broken is worth a check whatever the answer was: *selecting a
   * token out of a fight gives you a HUD*, *it offers the skill side out of combat*, and *the
   * sheet lists the cards you have rather than counting them*.
   */
  await probe("a HUD out of a fight, and which deck it offers", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      for (const c of [...game.combats]) await c.delete();
      for (const t of CardRPGTray.openTrays) await t.close();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token",
        [(await hero.getTokenDocument({ x: 900, y: 900 })).toObject()]);
      placed.object?.control({ releaseOthers: true });
      await new Promise(r => setTimeout(r, 1400));
      const open = CardRPGTray.openTrays.map(t => t.actor?.name).join(", ");
      const corner = document.querySelector(".cr-pile--action .cr-pile__label")
        ?.textContent?.trim() ?? "nothing";
      await placed.delete();
      return [
        ["selecting a token out of a fight opens a HUD", open, hero.name],
        ["and the corner it offers is the skill deck", corner, "Skill deck"]
      ];
    });
  });

  /*
   * **The spells, on the sheet at last.**  **[BUILT 2026-11-24]**
   *
   * Reported from a table as *spells are not visible on player sheet, spells cannot be viewed or
   * edited*, and the two halves were one omission: a spell is an embedded slate like a feature,
   * the slate sheet has been able to edit one since it was written, and this sheet listed items,
   * features and injuries and never spells. Every field was editable and nothing linked to it.
   *
   * Asked of a browser rather than of the source, because what was wrong was not a missing
   * function: every piece existed and no screen showed any of it. So the questions are a reader's
   * -- is the row there, does it say what the cast costs, does the button change what is in the
   * caster's head -- and the last one is the point. `prepared` is a boolean the data model has
   * carried since it was written and nothing in the game ever set it.
   */
  /*
   * **Casting spends the preparation.**  **[RULED 2026-11-24]**
   *
   * Nothing limited how often a prepared spell could be cast: `strength` is a slot cost, so slots
   * bounded how many spells a caster HELD and no rule bounded the casting -- and 117 of the 147
   * spells in the content print no price at all, so for most of the list a cast was free,
   * repeatable and unlimited, inside a two-halves budget everybody else obeys.
   *
   * Asked of `payToCast` rather than of a click, because that is the door every cast comes
   * through and the rule has to hold for a macro as well as for the window. The rest is asked of
   * `rest`, for the same reason.
   */
  /*
   * **Afflicted, which was wrong in two different ways.**  **[FIXED 2026-11-24]**
   *
   * `taint`, `afflicted`, `wounds` and the Health penalty that follows are counted out of the
   * Cards documents an actor points at, and both halves of that counting were broken.
   *
   * - **A card on loan was counted twice.** A dealt card is a COPY: Foundry marks the home card
   *   `drawn` and creates a second document where it went, and this counter asked for `cards`
   *   rather than `available` -- the one helper written to say exactly that. Measured below: one
   *   Taint in the draw pile is one document, the same Taint drawn out of it is **two**. So one
   *   real Taint read as two from the moment it was drawn, and **Afflicted could bite at two
   *   instead of three**, taking 3 Health off a character who had not earned it. The deck size had
   *   it too: 21 against a limit of 20 for a legal 16-card deck with a hand out.
   * - **And nothing recomputed it.** A Card is not embedded in the actor, so creating one does not
   *   re-prepare the actor at all -- the numbers were right whenever something else happened to
   *   touch it and stale until then. Found by a probe asserting the threshold bites, which it did
   *   not until something re-prepared the hero.
   *
   * No `prepareData` anywhere below: the hook is half of what is being tested.
   */
  await probe("one Taint is one Taint, wherever it is sitting", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const stacks = ["action", "actionHand", "actionDiscard", "actionSpent"];
      const documents = () => stacks.flatMap(w => [...(LIVE.deckOf(hero, w)?.cards ?? [])])
        .filter(c => c.type === "taint").length;
      /*
       * What to put back, read before any of this. The MAXIMUM moves while they are Afflicted, so
       * restoring *to the maximum* afterwards writes whatever the maximum happens to be then.
       */
      const wasHealth = hero.system.health.value;
      const deck = LIVE.deckOf(hero, "action");
      const taint = () => ({
        ...LIVE.harmCardData("taint", { source: "A Probe" }),
        system: { flavour: "body", source: "A Probe" }
      });

      /* ---- one, in the draw pile ---- */
      const [made] = await deck.createEmbeddedDocuments("Card", [taint()]);
      const atHome = { docs: documents(), counted: hero.system.taint.total };

      /* ---- and the same one, drawn out of it ---- */
      await LIVE.move(deck, LIVE.deckOf(hero, "actionDiscard"), [made.id]);
      const onLoan = { docs: documents(), counted: hero.system.taint.total };

      /* ---- and up to the threshold, which is where it bites ---- */
      const health = hero.system.health.max;
      await deck.createEmbeddedDocuments("Card", [taint(), taint()]);
      const atThree = {
        counted: hero.system.taint.total,
        afflicted: hero.system.afflicted,
        health: hero.system.health.max
      };

      for (const w of stacks) {
        const st = LIVE.deckOf(hero, w);
        const ids = [...(st?.cards ?? [])].filter(c => c.type === "taint").map(c => c.id);
        if (ids.length) await st.deleteEmbeddedDocuments("Card", ids);
      }
      const after = { counted: hero.system.taint.total, afflicted: hero.system.afflicted };
      /* `reset` rather than `prepareData`: this model clamps a value in place, so re-deriving
               * over derived data applies the clamp to its own output and ratchets it down. */
              hero.reset();
      await hero.update({ "system.health.value": wasHealth });
      return { atHome, onLoan, atThree, after, health };
    });
    return [
      ["a Taint in the draw pile is one document", out.atHome.docs, 1],
      ["and counts as one", out.atHome.counted, 1],
      /* **The measurement this probe exists for.** The engine leaves two documents behind. */
      ["drawn out of it, there are two documents", out.onLoan.docs, 2],
      ["and it still counts as one", out.onLoan.counted, 1],
      /* And the threshold, with no re-prepare asked for above: the hook is the claim. */
      ["three Taint counts as three", out.atThree.counted, 3],
      ["and that is Afflicted, without anything else touching the actor",
        out.atThree.afflicted, true],
      ["and it costs the Health the rules say", out.health - out.atThree.health, 3],
      /* And it lifts again when they go, which is the same hook from the other side. */
      ["taking them away lifts it", out.after.afflicted, false],
      ["and the count goes back to nothing", out.after.counted, 0]
    ];
  });

  /*
   * **Out of reach: pinned offline, and NOT probed here.**  **[2026-11-24]**
   *
   * The chat note a blow out of reach now carries (resolve.mjs) is checked by the offline suite,
   * and the HUD's half -- the chip reading `3/1`, marked out of reach -- is checked by the range
   * probe above. What is deliberately absent is a live probe of the note itself, and the reason is
   * worth writing down rather than quietly leaving a gap.
   *
   * Such a probe has to put two figures a measured distance apart and swing. The engine measures
   * **actor to actor**, so both need exactly one token, which means either borrowing the board
   * from every other probe or building a creature of its own -- and three versions of it each cost
   * three unrelated checks two hundred lines away:
   *
   *   - deleting the other tokens and restoring them put **nothing** back, because `toObject()`
   *     carries an `_id` and a create that is not told `keepId` discards the document;
   *   - the version that passed `keepId` threw when the id was still settling;
   *   - and the version that built its own creature still left the hero three Health down, because
   *     two real Strikes provoke answers that are not all awaited and land after the probe has
   *     returned and tidied up.
   *
   * Every one of those was a probe fault rather than an engine one, and every one read as a broken
   * feature somewhere else. The manual plan walks it instead (2g.5), which is the right place for
   * a check whose setup is two figures and a tape measure.
   */
  /*
   * **A rest, and the three things it did not do.**  **[BUILT 2026-11-24]**
   *
   * Found by sweeping the schema for fields no rule reads, which is how `rest` came to be read at
   * all. It returned the action deck's Spent cards, healed, and set the tokens -- and skill-rules
   * says the skill discard comes back on a rest, the Rests table says a long rest takes a Wound,
   * and a short rest said nothing at all when it had nothing visible to do.
   */
  await probe("a rest brings back everything a rest brings back", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const size = which => LIVE.deckOf(hero, which)?.cards.size ?? 0;

      /* Put the three things a rest is supposed to answer into the world. */
      const skillHand = LIVE.deckOf(hero, "skillHand");
      if (!skillHand.cards.size) await LIVE.dealSkillHand(hero);
      const played = skillHand.cards.contents.slice(0, 2).map(c => c.id);
      if (played.length) await LIVE.discardSkillCards(hero, played);
      const inDiscard = size("skillDiscard");
      /*
       * **`available` and not `cards.size`.** A dealt card is a COPY: the home card stays in the
       * deck marked `drawn` and the copy lives where it went, so moving the copy back clears the
       * flag rather than adding a document. The size never changes and the first run of this probe
       * read that as the cards not coming back.
       */
      const inDeck = LIVE.available(LIVE.deckOf(hero, "skill")).length;
      await LIVE.resolveWound(hero, { reason: "a probe" });
      const woundsBefore = [...LIVE.allStacks(hero)]
        .flatMap(st => [...st.cards]).filter(c => c.type === "wound").length;

      await hero.update({ "system.health.value": 1, "system.rest.tokens": 1 });
      const before = game.messages.size;

      /* ---- the short rest ---- */
      await LIVE.rest(hero, { long: false });
      const afterShort = {
        discard: size("skillDiscard"),
        deck: LIVE.available(LIVE.deckOf(hero, "skill")).length,
        wounds: [...LIVE.allStacks(hero)].flatMap(st => [...st.cards])
          .filter(c => c.type === "wound").length,
        tokens: hero.system.rest.tokens,
        health: hero.system.health.value
      };
      /* ---- and a second one, with no token left ---- */
      const refused = await LIVE.rest(hero, { long: false });
      const stillTokens = hero.system.rest.tokens;

      /* ---- then the long rest ---- */
      await LIVE.rest(hero, { long: true });
      const afterLong = {
        wounds: [...LIVE.allStacks(hero)].flatMap(st => [...st.cards])
          .filter(c => c.type === "wound").length,
        tokens: hero.system.rest.tokens
      };
      const said = game.messages.contents.slice(before)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim())
        .join(" || ");

      /* The Wound this probe made is gone with the long rest; the health it spent is not. */
      await hero.update({ "system.health.value": hero.system.health.max });
      for (const which of ["actionDiscard", "actionHand", "action"]) {
        const ids = [...(LIVE.deckOf(hero, which)?.cards ?? [])]
          .filter(c => c.type === "wound").map(c => c.id);
        if (ids.length) await LIVE.deckOf(hero, which).deleteEmbeddedDocuments("Card", ids);
      }
      return {
        hadDiscard: inDiscard > 0, inDeck,
        woundsBefore,
        shortDiscard: afterShort.discard, shortDeck: afterShort.deck,
        shortWounds: afterShort.wounds, shortTokens: afterShort.tokens,
        healedShort: afterShort.health - 1,
        refused: refused === null, stillTokens,
        longWounds: afterLong.wounds, longTokens: afterLong.tokens,
        said
      };
    });
    return [
      /* The setup really happened, or every row below is about an empty discard. */
      ["two skill cards were played", out.hadDiscard, true],
      ["and a Wound was taken", out.woundsBefore >= 1, true],
      /* **The row this probe exists for.** */
      ["a short rest empties the skill discard", out.shortDiscard, 0],
      ["and the cards are back in the skill deck", out.shortDeck > out.inDeck, true],
      /* The asymmetry between the two rests is the Wound and the tokens, not the deck. */
      ["a short rest sheds no Wound", out.shortWounds, out.woundsBefore],
      ["and heals 1", out.healedShort, 1],
      ["and costs the token", out.shortTokens, 0],
      /* The gate at the door rather than only on the button. */
      ["a second short rest is refused", out.refused, true],
      ["and takes nothing for it", out.stillTokens, 0],
      /* And the long rest, which is the only thing that sheds one. */
      ["a long rest sheds a Wound", out.longWounds, out.woundsBefore - 1],
      ["and hands every token back", out.longTokens >= 1, true],
      /* A control that cannot be told from a broken one is a broken control. */
      ["and a rest says what it did", /takes a short rest and/.test(out.said), true],
      ["naming the skill cards it shuffled back",
        /skill cards? back into the skill deck/.test(out.said), true],
      ["and the Wound it shed", /sheds a Wound/.test(out.said), true]
    ];
  });

  /*
   * **Elite or boss, which was a checkbox with no consequence.**  **[BUILT 2026-11-24]**
   *
   * A GM ticked it and the creature was exactly as hard as before. Asked of a creature rather than
   * of the source because the whole claim is that the numbers MOVE -- and then move back, which is
   * what being derived rather than stored buys and the half a source reading cannot see.
   */
  await probe("ticking Elite makes a creature tougher, and unticking it does not", async () => {
    const out = await page.evaluate(async () => {
      const beast = game.actors.find(a => a.type === "npc");
      const was = !!beast.system.elite;
      const read = () => ({
        health: beast.system.health.max,
        armor: beast.system.armor,
        might: LIVE.passiveScore(beast, "might"),
        shadow: LIVE.passiveScore(beast, "shadow")
      });
      await beast.update({ "system.elite": false });
      const plain = read();
      await beast.update({ "system.elite": true });
      const elite = read();
      await beast.update({ "system.elite": false });
      const back = read();
      /* And nothing was written while it was ticked: the stored numbers are what they were. */
      const stored = {
        base: beast.system.health.base,
        armorBase: beast.system.armorBase,
        passive: beast.system.passive
      };
      await beast.update({ "system.elite": was });
      return { plain, elite, back, stored, name: beast.name };
    });
    return [
      ["an elite has half again the Health", out.elite.health,
        Math.ceil(out.plain.health * 1.5)],
      ["and a point more armour", out.elite.armor - out.plain.armor, 1],
      ["and a point on every passive",
        `${out.elite.might - out.plain.might},${out.elite.shadow - out.plain.shadow}`, "1,1"],
      /* **The row the ruling turns on.** Derived, so there is nothing to undo. */
      ["unticking it takes all of it back",
        `${out.back.health},${out.back.armor},${out.back.might}`,
        `${out.plain.health},${out.plain.armor},${out.plain.might}`],
      /* And the stored numbers were never touched, which is WHY it comes back. */
      ["and the stored numbers were never touched",
        out.stored.base === out.plain.health && out.stored.passive === out.plain.might, true]
    ];
  });

  /*
   * **A Cleansing, which core-rules named and nothing could do.**  **[BUILT 2026-11-24]**
   *
   * Taint survives rests by rule, and the two ways out the rules give -- a cure and a Cleansing --
   * had no engine path at all, so a character three Taint deep was Afflicted for the rest of the
   * campaign. And `bound` carried *neither a cure nor Cleansing lifts it* from the day it was
   * written with nothing reading it, because the thing it was an exception to did not exist.
   */
  await probe("a cleansing takes Taint out, and leaves what an obligation put there", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const taints = () => [...LIVE.allStacks(hero)].flatMap(st => [...st.cards])
        .filter(c => c.type === "taint");
      const wasHealth = hero.system.health.value;

      /* Two of the ordinary kind and one an obligation put there. */
      await LIVE.resolveTaint(hero, { amount: 2, target: hero, flavour: "body", quiet: true });
      const discard = LIVE.deckOf(hero, "actionDiscard");
      await discard.createEmbeddedDocuments("Card", [{
        ...LIVE.harmCardData("taint", { source: "A Probe Obligation" }),
        system: { flavour: "body", source: "A Probe Obligation", bound: true }
      }]);
      const before = taints().length;
      const boundBefore = taints().filter(c => c.system.bound).length;

      const done = await LIVE.resolveCleansing(hero, { how: "a probe's Cleansing" });
      const after = taints();
      const said = String(game.messages.contents.at(-1)?.content ?? "")
        .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

      for (const card of after) await LIVE.removeCard(hero, card);
      /* Afflicted takes the maximum and lifting it does not heal, so the value is put back by
       * hand -- and to the number this probe found rather than to whatever the maximum is now. */
      /* `reset` rather than `prepareData`: this model clamps a value in place, so re-deriving
               * over derived data applies the clamp to its own output and ratchets it down. */
              hero.reset();
      await hero.update({ "system.health.value": wasHealth });
      return {
        before, boundBefore,
        taken: done.taken, boundLeft: done.bound,
        left: after.length, leftBound: after.filter(c => c.system.bound).length,
        said
      };
    });
    return [
      ["three Taint went in", out.before, 3],
      ["one of them bound", out.boundBefore, 1],
      /* **The rows this probe exists for.** */
      ["a cleansing takes the ordinary ones", out.taken, 2],
      ["and leaves the bound one where it is", out.leftBound, 1],
      ["so one card is left", out.left, 1],
      ["and it reports the bound Taint it could not touch", out.boundLeft, 1],
      ["saying why it stayed", /only what the obligation names takes it back/.test(out.said), true]
    ];
  });

  await probe("casting a prepared spell spends it", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const wasBase = hero.system.spellSlots?.base ?? 0;
      await hero.update({ "system.spellSlots.base": 3 });
      /*
       * **A hand free, because a prepared spell is gestured** (core-rules 4), and this world's
       * hero holds a sword and a shield. The first run of this probe reported the very first cast
       * as refused, which was `payToCast` being right: both hands were full.
       */
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "hands").map(i => i.id);
      for (const id of held) await hero.items.get(id)?.update({ "system.equipped": false });
      /* Free to cast on purpose: the common case in the content, and the one where the
       * preparation IS the whole price. */
      const [spell] = await hero.createEmbeddedDocuments("Item", [{
        name: "Probe Cantrip Spent", type: "spell",
        system: { prepared: true, strength: 1, source: "Probe Magic" }
      }]);

      const slotsHeld = hero.system.spellSlots?.used ?? 0;
      const first = await LIVE.payToCast(hero, spell);
      const drained = !!spell.system.drained;
      const stillPrepared = !!spell.system.prepared;
      const slotsAfter = hero.system.spellSlots?.used ?? 0;
      /* The second cast, which is the whole ruling. */
      const second = await LIVE.payToCast(hero, spell);

      /* A SHORT rest is not enough. */
      await LIVE.rest(hero, { long: false });
      const afterShort = !!spell.system.drained;
      /* A long one is. */
      const rested = await LIVE.rest(hero, { long: true });
      const afterLong = !!spell.system.drained;
      const third = await LIVE.payToCast(hero, spell);

      /* And a feature that prints a rest boundary, which nothing had ever honoured. */
      const [feature] = await hero.createEmbeddedDocuments("Item", [{
        name: "Probe Boundary Feature", type: "feature",
        system: { drained: true, active: { text: "a probe", boundary: "longRest" } }
      }]);
      await LIVE.rest(hero, { long: false });
      const featureAfterShort = !!feature.system.drained;
      await LIVE.rest(hero, { long: true });
      const featureAfterLong = !!feature.system.drained;

      await spell.delete();
      await feature.delete();
      await hero.update({ "system.spellSlots.base": wasBase });
      /* And the hands back as they were found, which the probes further down read. */
      for (const id of held) {
        await hero.items.get(id)
          ?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      return {
        first, drained, stillPrepared, second, third,
        slotsHeld, slotsAfter,
        afterShort, afterLong,
        woken: (rested?.woken ?? []).join(","),
        featureAfterShort, featureAfterLong
      };
    });
    return [
      ["a prepared spell casts", out.first, true],
      /* The preparation is the cost, in the engine's own vocabulary for a thing that was never in
       * your hand. */
      ["and the cast spends it", out.drained, true],
      /* In your head and used up, not back in the book: the slot is what the rest is about. */
      ["and it stays in your head", out.stillPrepared, true],
      ["and still costs its slot", `${out.slotsHeld} then ${out.slotsAfter}`, "1 then 1"],
      /* **The row this probe exists for.** */
      ["a second cast is refused", out.second, false],
      ["and a short rest does not bring it back", out.afterShort, true],
      ["a long rest does", out.afterLong, false],
      ["and says what came back", out.woken, "Probe Cantrip Spent"],
      ["and then it casts again", out.third, true],
      /* And the two rest boundaries nothing had ever read: only the end of a fight was honoured,
       * so a feature printed *recharges: a long rest* was drained for the rest of the campaign. */
      ["a feature that recharges on a long rest survives a short one", out.featureAfterShort, true],
      ["and comes back from a long one", out.featureAfterLong, false]
    ];
  });

  await probe("Ready commits equipment before staged Defend", async () => {
    return page.evaluate(async () => {
      const { DialogV2 } = foundry.applications.api;
      const wait = DialogV2.wait;
      const actor = await LIVE.copyActor(LIVE.hero, "Probe Ready Equipment");
      let token, combat, tray, observeCommit;
      try {
        if (!await LIVE.until(() => !!LIVE.deckOf(actor, "actionHand"))) {
          throw new Error("The Ready probe's action stacks were never created.");
        }
        const equipped = (item) => item.system.equippedSlot === "hands";
        const [staff, shield] = await LIVE.createInOrder("name", actor, "Item", [
          { name: "Probe Committed Staff", type: "item", system: {
            slot: "hands", hands: 2, equipped: true, verbs: { defend: { value: 1 } }
          } },
          { name: "Probe Pending Shield", type: "item", system: {
            slot: "hands", verbs: { defend: { value: 5 } },
            triggers: [{ at: "equip", give: { kind: "condition", name: "blessed" } }]
          } }
        ]);
        const blessed = () => actor.system.activeConditions.some(condition => condition.key === "blessed");
        const deck = LIVE.deckOf(actor, "action");
        const hand = LIVE.deckOf(actor, "actionHand");
        const discard = LIVE.deckOf(actor, "actionDiscard");
        const [ready, defend] = await LIVE.createInOrder("name", deck, "Card", [
          LIVE.actionCardData({ name: "Probe Ready Payment", primary: [{ verb: "ready" }] }),
          LIVE.actionCardData({ name: "Probe Staged Defend", secondary: [{ verb: "defend" }] })
        ]);
        const tokenData = await actor.getTokenDocument({ x: 1500, y: 1500, actorLink: true });
        [token] = await canvas.scene.createEmbeddedDocuments("Token", [tokenData.toObject()]);
        combat = await Combat.create({ scene: canvas.scene.id });
        await combat.createEmbeddedDocuments("Combatant", [
          { actorId: actor.id, tokenId: token.id, sceneId: canvas.scene.id }
        ]);
        await combat.startCombat();
        await combat.activate();
        if (!await LIVE.until(() => !!actor.getFlag("cardrpg", "dealtAt")
          && hand.cards.has(ready.id) && hand.cards.has(defend.id))) {
          throw new Error("The Ready probe's turn hand was never dealt.");
        }

        const commits = [];
        observeCommit = Hooks.on("preUpdateItem", (item, _changes, options) => {
          if (item.id === shield.id && options.cardrpgReadyCommit) {
            commits.push({ paymentInHand: hand.cards.has(ready.id), paymentInDiscard: discard.cards.has(ready.id),
              block: actor.system.block });
          }
        });

        tray = game.cardrpg.openTray(actor);
        tray.side = "action";
        tray.openPiles.add("items");
        await tray.render();
        const selector = `[data-action="playSlate"][data-slate-id="${shield.id}"]`;
        await LIVE.drawn(selector, tray);
        const reached = !!tray.element?.querySelector(selector);
        const action = (name, target) => tray.constructor.DEFAULT_OPTIONS.actions[name].call(tray, null, target);
        DialogV2.wait = async ({ buttons }) => buttons.find(button => button.action === staff.id)?.callback();
        const stage = () => action("playSlate", { dataset: { slateId: shield.id } });
        const stageCards = () => {
          tray.staged = [{ cardId: ready.id, half: "primary" }, { cardId: defend.id, half: "secondary" }];
        };

        await stage();
        const staged = tray.pendingEquips.length;
        const beforePlay = equipped(staff) && !equipped(shield) && !blessed();
        stageCards();
        await action("clear");
        const cleared = tray.pendingEquips.length === 0 && equipped(staff) && !equipped(shield)
          && !blessed() && hand.cards.has(ready.id) && hand.cards.has(defend.id);

        await stage();
        stageCards();
        const stamina = actor.system.stamina.value;
        await action("play");
        return [
          ["the Items spread offers the pack shield", reached, true],
          ["choosing a replacement stages one Ready", staged, 1],
          ["current gear and its replacement's equip effect wait for Play", beforePlay, true],
          ["Clear cancels the draft and keeps the original equipment and cards", cleared, true],
          ["the shield placement commits once", commits.length, 1],
          ["the Ready card has already moved to discard when the placement commits",
            commits[0]?.paymentInHand === false && commits[0]?.paymentInDiscard === true, true],
          ["the normal equip effect applies with the committed shield", equipped(shield) && !equipped(staff)
            && blessed(), true],
          ["Defend runs after the swap and uses the new shield", `${commits[0]?.block} then ${actor.system.block}`, "0 then 5"],
          ["the two halves retire once each", discard.cards.has(ready.id) && discard.cards.has(defend.id)
            && !hand.cards.has(ready.id) && !hand.cards.has(defend.id)
            && stamina - actor.system.stamina.value === 2, true]
        ];
      } finally {
        DialogV2.wait = wait;
        if (observeCommit !== undefined) Hooks.off("preUpdateItem", observeCommit);
        await tray?.close();
        await combat?.delete();
        if (combat) await LIVE.until(() => !LIVE.deckOf(actor, "actionHand")?.cards.size
          && !LIVE.deckOf(actor, "actionDiscard")?.cards.size);
        await token?.delete();
        for (const stack of LIVE.allStacks(actor)) await stack.delete();
        await actor.delete();
      }
    });
  });

  /*
   * **A prepared spell is cast off a \u2726 Cast half, and in a fight only off one.**
   * **[BUILT 2026-11-26]**
   *
   * Clicking a spell in the book cost **nothing**: no card, no half, no stamina. So a caster took
   * two card halves and a cast where everybody else took two halves, four slots could all go in
   * round one on top of them, and nothing that costs a half reached a caster at all -- **Dazed**
   * takes your secondary, and a cast had no half to lose.
   *
   * It had been nobody's decision. On the day this was built there were 25 \u2726 Cast steps in the
   * whole game and **not one of them on any of 234 cards**, so there was no half to spend.
   *
   * What the probe has to tell apart is four states, and three of them look alike from outside:
   * out of a fight the book still casts, in a fight it refuses and spends nothing, the card half
   * casts, and Dazed on a secondary refuses. A probe that only checked the last would pass against
   * an engine that had quietly stopped casting altogether.
   *
   * **[CLOSED 2026-11-27] It was a stale TARGET, and `settle` lets go of them now.**
   *
   * This probe was green alone and failed in the full suite, and the note here used to read *by
   * the time the run reaches here the world contains a dangling Token UUID*. That was the right
   * error and the wrong holder. The stack, once it was printed rather than guessed at, named the
   * frame that mattered:
   *
   *     Error: undefined id [...] does not exist in the EmbeddedCollection collection
   *         at EmbeddedCollection.get ... at Scene.getEmbeddedDocument ... at fromUuid
   *         at async #configureOperation ... at async #configureUpdate
   *
   * `#configureUpdate` is Foundry resolving the **parent of a document it is about to write**.
   * `game.user.targets` survives both `releaseAll` -- which lets go of *control* -- and the
   * deletion of the token itself, so the suite carried a target pointing at a token some earlier
   * probe had deleted. An unlinked token's actor is addressed through the scene, so writing to one
   * is an operation with a `parentUuid` of `Scene.x.Token.y.Actor.z`; the next cast aimed at that
   * target handed the resolver a dead actor, and the throw landed inside the handler paying for
   * the cast. From outside: no cast, no card retired, no half booked, nothing said. The id
   * differed every run because it was whichever token the previous probe had deleted.
   *
   * Chat speakers were the first guess and clearing them changed nothing, which is recorded here
   * because it is the useful part: **the same message comes from at least three causes** -- a
   * stale target, a tray left open on a deleted token's actor (both now handled in `settle`), and
   * a `Card` handle deleted after a rest has moved it (see the ritual probe below). The message
   * names an id and not a kind, so it cannot be told apart by reading it, only by catching it and
   * printing the stack.
   *
   * The rows that found it are still here and are why it was findable: *and nothing threw* prints
   * the stack, and *and nothing refused it* reads what the screen said rather than trusting a
   * wrapper. Both exist because the first days of this probe's life were spent guessing at a
   * silence.
   */
  await probe("a prepared spell is cast off a Cast half", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      /*
       * **Notifications are the only register a refusal speaks in, so they are read twice.**
       * **[FOUND 2026-11-26]**
       *
       * Wrapping `ui.notifications.warn` is the obvious way and it is not enough on its own: the
       * object does not belong to this probe, and anything that replaces or re-binds it during the
       * run takes the wrapper with it -- which makes every *nothing refused it* row pass
       * **vacuously**, exactly when it is most needed. That is the worst failure a check can have
       * and it is invisible: an empty list reads the same as a quiet engine.
       *
       * So the rendered notifications are scraped as well, and the two are concatenated. The DOM
       * cannot be re-bound out from under a probe, and a notification that was shown is a
       * notification a player would have read.
       */
      const notes = [];
      const warn = ui.notifications.warn.bind(ui.notifications);
      const info = ui.notifications.info.bind(ui.notifications);
      /*
       * **Tagged by channel, because a row about a refusal must read the refusals.**
       * **[FIXED 2026-12-01]**
       *
       * These both pushed a bare string, so `said()` was *everything the window told anybody* --
       * and the rows below ask whether anything **refused** an action. Those are different
       * questions, and the difference is a whole class of false failure: ending a turn disarms the
       * leftovers and says so (*6 card(s) turned sideways: a reaction costs 1 stamina*), which is
       * an **info** about a rule working, collected as though it were a complaint. It passed only
       * when the hand happened to have no leftovers, which is a property of the deal.
       */
      ui.notifications.warn = m => { notes.push(`warn: ${String(m)}`); return warn(m); };
      ui.notifications.info = m => { notes.push(`info: ${String(m)}`); return info(m); };
      const errs = [];
      const onReject = e => errs.push("REJECT: "
        + String(e.reason?.stack ?? e.reason ?? "").slice(0, 900));
      window.addEventListener("unhandledrejection", onReject);
      const errNote = ui.notifications.error.bind(ui.notifications);
      ui.notifications.error = (m, o) => {
        errs.push("ERROR: " + String(m) + " @@ " + String(o?.error?.stack ?? "").slice(0, 900));
        return errNote(m, o);
      };
      const onScreen = () => [...document.querySelectorAll(
        "#notifications .notification, .notification-pip, #notifications li")]
        .map(el => (el.textContent ?? "").replace(/\s+/g, " ").trim())
        .filter(t => t);
      /*
       * **And what is still on the screen, by channel.**  **[FIXED 2026-12-01]**
       *
       * `onScreen` reads the toasts, which is what catches a notification posted by something the
       * stubs above do not route through -- and Foundry marks each one with its own class, so
       * *which kind* is on the screen is there to be read. The first version of `refused` took all
       * of them on the grounds that *a toast still up is a complaint*, and the first full run
       * showed what is wrong with that: the disarm line, an **info** about a rule working, arriving
       * through the screen rather than the stub and reading as a refusal.
       */
      const screenNotes = kinds => [...document.querySelectorAll(
        "#notifications .notification, .notification-pip, #notifications li")]
        .filter(el => !kinds || kinds.some(k => el.classList.contains(k)))
        .map(el => (el.textContent ?? "").replace(/\s+/g, " ").trim())
        .filter(t => t);
      const said = () => [...new Set([...notes, ...onScreen()])].join(" | ") || "nothing";
      /* Only what refused something: the warnings, and the warnings on the screen. */
      const refused = () => [...new Set([...notes.filter(n => n.startsWith("warn:")),
        ...screenNotes(["warning", "error"])])].join(" | ") || "nothing";
      /*
       * **And cleared before every measured click**, because a notification stays on screen for
       * about five seconds: without this, the refusal the previous step was *supposed* to raise
       * reads as this step's. The first run with the DOM scrape reported the in-fight refusal as
       * the reason the next turn had not happened.
       */
      const clearNotes = () => {
        notes.length = 0;
        for (const el of document.querySelectorAll(
          "#notifications .notification, #notifications li")) el.remove();
      };

      /*
       * **Chat messages pointing at tokens that are gone.**  **[FOUND 2026-11-26]**
       *
       * Every probe that needs a fight places a token, makes a Combat on it, and deletes the token
       * afterwards -- and every chat line those turns produced still names that token as its
       * speaker. Foundry resolves a speaker lazily through `fromUuid`, and a UUID whose Token has
       * been deleted throws out of `EmbeddedCollection.get`, which is a **strict** get:
       *
       *     Error: undefined id [...] does not exist in the EmbeddedCollection collection
       *         at EmbeddedCollection.get ... at Scene.getEmbeddedDocument ... at fromUuid
       *
       * Nothing in this system calls `fromUuid`, so this is Foundry rendering the log. The throw
       * lands in the middle of whatever created the message -- here, a cast paying its price -- and
       * takes the rest of that handler with it. From outside it looks exactly like an engine that
       * declined: no cast, no card retired, no half booked, and no refusal to read.
       *
       * So the dangling ones are cleared, and only those: a blunt wipe would take the lines a
       * neighbouring probe reads. This is the suite's own rot rather than a rule, and it had been
       * accumulating unseen because no probe before this one read what the screen was saying.
       */
      /*
       * **Every message whose speaker names a token, not only the ones that look dangling.** The
       * narrower filter -- resolve the scene, ask it for the token -- still left the throw behind,
       * because a speaker can name a scene this client is not looking at and the id resolves
       * differently from how `fromUuid` resolves it. A message that names a token is a message
       * that can rot the moment the token goes, and the token always goes: a probe that places one
       * deletes it. Lines with no token speaker are left alone, and a probe that reads chat reads
       * its own, created after this one ran.
       */
      const dangling = (game.messages?.contents ?? [])
        .filter(m => m.speaker?.token).map(m => m.id);
      if (dangling.length) {
        await ChatMessage.deleteDocuments(dangling);
      }

      /*
       * **The hero arrives carrying whatever the suite put on them**, and three of the conditions
       * in this game refuse a turn or take a half. A probe about a cast that is really measuring
       * somebody else's Dazed is a probe that reports the order the file happens to be in, so they
       * come off here and the one this probe applies itself goes on later.
       */
      const worn = (hero.system.activeConditions ?? []).map(c => c.key);
      for (const key of worn) await LIVE.liftCondition(hero, key);

      const wasBase = hero.system.spellSlots?.base ?? 0;
      await hero.update({ "system.spellSlots.base": 4 });
      /*
       * **Nobody else's spells in the slots.**  **[FOUND 2026-11-26]**
       *
       * `strength` is the slot cost, so a spell prepared by an earlier probe spends budget this
       * one needs -- and the symptom is the worst kind: the cast simply does not happen, with no
       * refusal to read, because what failed is a derived field rather than a guard. Alone the
       * probe passed; in the suite it reported *nothing refused it* and nothing cast.
       *
       * So every prepared spell is set aside and put back at the end, which is what the hands
       * below already do and for the same reason.
       */
      const booked = hero.items.filter(i => i.type === "spell" && i.system.prepared)
        .map(i => i.id);
      for (const id of booked) {
        await hero.items.get(id)?.update({ "system.prepared": false });
      }
      /*
       * **Both hands empty**, for two reasons at once: a prepared spell is gestured (core-rules 4),
       * and an implement in hand would raise the *Cast what?* dialog, which no probe can answer.
       */
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "hands").map(i => i.id);
      for (const id of held) await hero.items.get(id)?.update({ "system.equipped": false });

      /* A miracle that needs no target, so the cast is measured by whether it was SPENT rather
       * than by whatever it did to somebody. */
      const make = async name => (await hero.createEmbeddedDocuments("Item", [{
        name, type: "spell",
        system: {
          prepared: true, strength: 1, source: "Probe Magic",
          effect: { verb: "heal", param: 1, targets: "self" }
        }
      }]))[0];

      /*
       * **The tray is one object for the whole run, so it arrives as the last probe left it.**
       * **[FOUND 2026-11-26]**
       *
       * A pending equipment change would require a Ready in the spell probe's turn. The probe
       * starts a separate fight, so clear the earlier draft along with the staged cards.
       *
       * `roles` and `waved` change which item a verb reaches for, `flipped` and `openPiles` change
       * what is drawn, and `playedAt` is a turn this fight has never had. A probe that starts from
       * the tray the previous one left is a probe measuring the previous one.
       */
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.staged = [];
      tray.pendingEquips = [];
      tray.roles.clear();
      tray.waved.clear();
      tray.flipped.clear();
      tray.openPiles.clear();
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      tray.openPiles.add("spells");
      await tray.render();
      await LIVE.drawn('[data-action="playSlate"]', tray);

      /*
       * **Any dialog left open over the tray is closed first.**  **[FOUND 2026-11-26]**
       *
       * A modal `<dialog>` makes the rest of the document **inert**, so a click lands on an element
       * that is found, attached and visible, and dispatches nothing at all. Alone this probe
       * passed; in the suite both of its clicks did nothing and no refusal was raised, which is
       * exactly what an inert document looks like from the inside -- the one failure mode that
       * cannot be told apart from *the engine declined* without asking.
       */
      const closeDialogs = LIVE.closeDialogs;
      const dialogsFound = closeDialogs();

      /*
       * **Re-queried on every attempt, and asked whether it landed.**  **[FOUND 2026-11-26]**
       *
       * Creating the spell is a document update and a document update re-renders the tray, so the
       * element found 300ms ago is **detached** by the time it is clicked -- and a click on a
       * detached node dispatches nothing. Found, attached when found, gone when used.
       *
       * The retry is not a way of hoping. `landed` is the very effect the row asserts, so the loop
       * stops the moment the engine has answered and the row fails exactly as it did if it never
       * does. A click that reaches no handler is a harness artefact, and this one cost three
       * full-suite runs while the probe passed alone every time.
       */
      const clickSlate = async (id, landed = () => true) => {
        for (let i = 0; i < 8; i++) {
          closeDialogs();
          await tray.render();
          await LIVE.drawn(`[data-action="playSlate"][data-slate-id="${id}"]`, tray);
          const el = tray.element
            ?.querySelector(`[data-action="playSlate"][data-slate-id="${id}"]`);
          if (!el?.isConnected) continue;
          el.click();
          for (let j = 0; j < 12 && !landed(); j++) {
            await new Promise(r => setTimeout(r, 100));
          }
          if (landed()) return true;
        }
        return !!tray.element?.querySelector(`[data-action="playSlate"][data-slate-id="${id}"]`);
      };

      /* ---------- out of a fight, the book is still the road ---------- */
      for (const c of [...(game.combats ?? [])]) await c.delete();
      await new Promise(r => setTimeout(r, 200));
      const quiet = await make("Probe Book Out Of Fight");
      /* The premise, asserted rather than assumed: a spell that did not fit the budget is not
       * prepared, and an unprepared spell cannot be cast by any road. */
      const quietPrepared = !!quiet.system.prepared;
      clearNotes();
      const quietReached = await clickSlate(quiet.id, () => !!quiet.system.drained);
      const quietDrained = !!quiet.system.drained;
      /*
       * **Why, when it does not.** A cast has five refusals in front of it and four of them are
       * about the caster rather than about the spell, so a probe that only reported *it did not
       * cast* would be reporting the state the suite happened to leave the hero in. The sentence
       * is collected and asserted empty, which turns a contaminated run into a legible one.
       */
      let quietSaid = said();
      const quietState = [
        ...(hero.system.activeConditions ?? []).map(c => c.key),
        `hands:${hero.items.filter(i => i.type === "item" && i.system.equipped
          && i.system.equippedSlot === "hands").length}`,
        `freehanded:${!!hero.system.castsFreehanded}`,
        `slots:${hero.system.spellSlots?.used ?? "?"}/${hero.system.spellSlots?.max ?? "?"}`,
        `needsFreeHand:${!!quiet.system.needsFreeHand}`
      ].join(" ");
      /* The state rides along with the refusal rather than being asserted on its own: the hero
       * carries whatever the suite left on them, and *graven* is not this probe's business. */
      if (quietSaid !== "nothing") quietSaid += " :: " + quietState;
      await quiet.delete();

      /* ---------- in a fight, it is shut ---------- */
      const token = (await hero.getTokenDocument({ x: 1500, y: 1500, actorLink: true }))
        .toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();
      /*
       * **And the hero targets their own token, because a caster aiming at themselves does.**
       * **[FIXED 2026-11-27]**
       *
       * This probe used to run with whatever target an earlier probe had left lying in
       * `game.user.targets` -- which `settle` now clears, for the reason written there -- and the
       * turn it plays reached a target check with nothing in it. The spell is a self-heal and
       * needs no target of its own; the \u2726 Cast half's other road does, and that is the one
       * being measured. A probe that depends on the previous probe's leftovers is a probe that
       * passes for a reason nobody wrote down.
       */
      const mark = canvas.tokens?.get(placed.id);
      mark?.setTarget(true, { user: game.user, releaseOthers: true });
      /*
       * **And activated, which nothing in this file had ever done.**  **[FOUND 2026-11-26]**
       *
       * `startCombat` sets `round` and `started`; `active` is a separate flag, and `game.combat` is
       * the **active** combat for the viewed scene. So inside the tray `game.combat?.started` read
       * **false** while this probe's own `page.evaluate` read true -- two answers to one question
       * from the same page, because the two reach the combat by different routes.
       *
       * What that hid is the turn's own budget. `#onPlay` books the spent halves and turns the hand
       * sideways behind `if (game.combat?.started)`, so a turn played in an unactivated fight
       * resolved its steps, retired its cards and spent its stamina -- and then spent **no half**.
       * Every probe in this file builds its fight the same way, which is why the budget could only
       * ever be checked by writing `spentHalves` directly, and why the probe that does says so in
       * its own comment.
       *
       * The engine was right the whole time. One line, and the halves book.
       */
      await combat.activate();
      /* The round deals every character a hand and nothing here awaits it; a card read out from
       * under the refill throws. A known state, not a sleep. */
      const hand = LIVE.deckOf(hero, "actionHand");
      const want = hero.system.handSize?.max ?? 5;
      for (let i = 0; i < 30 && hand.cards.size < want; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      await new Promise(r => setTimeout(r, 400));

      const shut = await make("Probe Book In Fight");
      clearNotes();
      /* This one is refused on purpose, so what it waits for is the refusal arriving. */
      const shutReached = await clickSlate(shut.id, () => notes.length > 0);
      const shutSaid = said();
      const shutDrained = !!shut.system.drained;
      await shut.delete();

      /* ---------- and off a half, which is the road now ---------- */
      const bolt = await make("Probe Cast Off A Half");
      /*
       * **Two cards, because the play button wants a whole turn.** `canPlay` is *one primary and
       * one secondary staged* (core-rules 3), and you may never use both halves of one card -- so
       * the filler is not scaffolding, it is the turn the rule describes. The first version of this
       * probe staged one half, found the button disabled, and reported four rows about a click that
       * never happened.
       */
      const castTrial = await hand.createEmbeddedDocuments("Card", [
        { name: "Probe Cast Half", type: "action",
          system: {
            primary: [{ verb: "cast" }],
            secondary: [{ verb: "move", param: 1 }]
          } },
        { name: "Probe Cast Filler", type: "action",
          system: {
            primary: [{ verb: "move", param: 1 }],
            secondary: [{ verb: "move", param: 1 }]
          } },
        /* The Dazed run's card: the Cast is on the SECONDARY, which is the half Dazed takes. */
        { name: "Probe Cast Half Two", type: "action",
          system: {
            primary: [{ verb: "move", param: 1 }],
            secondary: [{ verb: "cast" }]
          } }
      ]);
      const card = castTrial.find(created => created.system.primary[0].verb === "cast");
      const second = castTrial.find(created => created.system.secondary[0].verb === "cast");
      const filler = castTrial.find(created => created !== card && created !== second);
      tray.staged = [
        { cardId: card.id, half: "primary" },
        { cardId: filler.id, half: "secondary" }
      ];
      await tray.render();
      await LIVE.drawn('[data-action="play"]', tray);
      const playable = !!tray.element?.querySelector('[data-action="play"]:not([disabled])');
      /*
       * **The budget is read off the screen rather than off the window object.** `spentHalves`
       * lives on the application instance, and the instance a probe holds is not reliably the one
       * the click handler ran on -- the first version of this probe read `playedAt: null` on a turn
       * that had demonstrably resolved, cast and retired. What a player sees is the stageable
       * halves going away, and that is the budget core-rules 3 is about.
       */
      const stageable = () =>
        document.querySelectorAll(".cr-hud__hand [data-action=stage]").length;
      const offersBefore = stageable();
      /*
       * **Waited for rather than slept through, and re-queried like the slate above.** The handler
       * awaits a chat message and a card move before it books the halves, so a fixed wait reads a
       * turn mid-flight -- and the button is as detachable as anything else the tray draws.
       */
      /*
       * **And it counts the dialogs it closes.**  **[BUILT 2026-12-01]**
       *
       * `closeDialogs` runs at the head of every attempt, and closing a dialog **cancels whatever
       * raised it** -- a price declined, a spell unchosen -- which from outside is a turn that
       * played and cast nothing, with nothing said, because declining a price is a choice rather
       * than a refusal. That is the one shape *and playing it casts the spell: false* could take
       * without a warning beside it, so the count is returned and asserted instead of discarded.
       */
      let closedDuring = 0;
      /*
       * **Pressed once, and then only waited for.**  **[FIXED 2026-12-01]**
       *
       * The retry existed because the button is detachable -- a render between the query and the
       * click leaves a dead element -- and it retried the **click**, which is a second turn.
       *
       * That is the last flake in the suite and it wore two faces, which is why it took four runs
       * to see as one thing. A ✦ Cast half with exactly one prepared spell casts it without
       * asking (`#whatToCast`), and the cast **spends** the spell -- so the second press finds the
       * book empty, falls through to the implement path and warns *Nothing equipped can cast*. One
       * run reported that as *nothing refused the turn* failing, with the cast having worked; the
       * next reported *playing it casts the spell* failing, same cause, one row along. Neither said
       * *this probe pressed play twice*.
       *
       * So the retry now covers only what it was for: a button that was not there to press. Once
       * the press has landed, the loop waits and never presses again -- and if the turn still has
       * not resolved, that is a finding to report rather than a thing to try harder at.
       */
      const playTurn = async landed => {
        let pressed = false;
        for (let i = 0; i < 8; i++) {
          closedDuring += closeDialogs();
          if (!pressed) {
            const btn = tray.element?.querySelector('[data-action="play"]');
            if (!btn?.isConnected) {
              await tray.render();
              await LIVE.drawn('[data-action="play"]', tray);
              continue;
            }
            btn.click();
            pressed = true;
          }
          for (let j = 0; j < 40 && !landed(); j++) {
            await new Promise(r => setTimeout(r, 100));
          }
          if (landed()) return true;
        }
        return false;
      };
      clearNotes();
      /*
       * **The premise, waited for and then asserted.**  **[FIXED 2026-12-01]**
       *
       * A bare Cast half casts **the prepared spell**, and with none prepared it falls through to
       * the implement path and warns *Nothing equipped can cast* -- which this probe sees, because
       * it empties both hands on purpose. That is what the last two flakes in the suite were: one
       * run in three, the half played and cast nothing, and the row that failed was either the
       * refusal or the drain depending on which one noticed first.
       *
       * So the state the rows depend on is waited for rather than assumed, and then **asserted**:
       * a precondition a probe needs and does not check is a probe that reports the renderer when
       * the fault is a spell book. `prepared` is read back off the document because the price of
       * preparing is charged by a hook, which is a second write this probe does not own.
       */
      for (let i = 0; i < 40 && !bolt.system.prepared; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      const halfHadASpell = !!bolt.system.prepared && !bolt.system.drained;
      const preparedNow = hero.items
        .filter(i => i.type === "spell" && i.system.prepared && !i.system.drained).length;
      await playTurn(() => !hand.cards.get(card.id));
      /*
       * **Two writes, and this row is about the second one.**  **[FIXED 2026-12-01]**
       *
       * `playTurn` waits for the card to leave the hand, which is the turn being spent; the spell
       * being **drained** is a separate write that lands after it, and reading it in the same
       * breath caught it unwritten about one run in three -- *and playing it casts the spell:
       * false*, on a turn that had demonstrably played.
       *
       * Waited for rather than re-clicked: `playTurn` presses the button again when its condition
       * is unmet, and pressing play twice is not a thing this probe may do.
       */
      for (let i = 0; i < 40 && !bolt.system.drained; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      const halfDrained = !!bolt.system.drained;
      /* **Read here, not at the return.** The first version captured this with everything else at
       * the end, so it carried the warnings of the three sections AFTER the play -- a Dazed this
       * probe applies itself two hundred lines later read as the reason the cast did not happen.
       * A diagnostic that arrives with the wrong evidence is worse than none. */
      const playAll = said();
      const cardLeftTheHand = !hand.cards.get(card.id);
      /*
       * **And the turn says why, when it does not happen.** `#onPlay` has four refusals in front
       * of the first step -- a Ready it cannot settle, a Strain declined, and the whole turn
       * refused for a condition -- and every one of them warns. Collected for the same reason the
       * book click's are: *it did not cast* is the state the suite left the hero in, not a finding.
       */
      const playSaid = refused();
      await new Promise(r => setTimeout(r, 400));
      const offersAfter = stageable();

      /* ---------- and Dazed takes a secondary Cast, which it never could before ---------- */
      await bolt.delete();
      const dazedSpell = await make("Probe Cast While Dazed");
      /* Give this case a fresh turn budget. New cards alone leave the previous halves spent,
       * which would refuse the replay before the resolver checks Dazed. */
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      const [filler2] = await hand.createEmbeddedDocuments("Card", [{
        name: "Probe Cast Filler Two", type: "action",
        system: { primary: [{ verb: "move", param: 1 }], secondary: [{ verb: "move", param: 1 }] }
      }]);
      await LIVE.resolveCondition(hero, {
        step: { condition: "dazed", duration: 2 }, target: hero
      });
      tray.staged = [
        { cardId: filler2.id, half: "primary" },
        { cardId: second.id, half: "secondary" }
      ];
      await tray.render();
      await LIVE.drawn(".cr-hud__hand .cr-card", tray);
      clearNotes();
      await playTurn(() => notes.length > 0);
      const dazedDrained = !!dazedSpell.system.drained;
      const dazedSaid = said();
      await LIVE.liftCondition(hero, "dazed");

      /*
       * ---------- and a Cast half with nothing to cast is refused before it is staged ----------
       *
       * A card is retired when the turn is played, whether its steps resolved or warned, so a half
       * staged with an empty book and empty hands would cost the card and deliver nothing. The
       * staging click is the last place *a refused cast charges nothing* can still be true.
       */
      const [gateCard] = await hand.createEmbeddedDocuments("Card", [{
        name: "Probe Cast Gate", type: "action",
        system: { primary: [{ verb: "cast" }], secondary: [{ verb: "move", param: 1 }] }
      }]);
      const faceOf = async () => {
        tray.staged = [];
        /* **A fresh turn's worth of halves**, because the turn above spent both of this one's and
         * *your primary is spent this turn* is a different refusal from the one being read. The
         * budget is booked directly here for the same reason the spent-turn probe books it
         * directly: what is under test is the Cast gate, not the booking. */
        tray.playedAt = null;
        tray.spentHalves = { primary: false, secondary: false };
        await tray.render();
        /* The named card, for the same reason the slate row above waits for its own: a hand that
         * has drawn one card has not drawn this one. */
        await LIVE.drawn(() => [...document.querySelectorAll(".cr-hud__hand .cr-card")]
          .some(c => c.querySelector(".cr-card__name")?.textContent.trim() === "Probe Cast Gate"));
        const el = [...document.querySelectorAll(".cr-hud__hand .cr-card")].find(c =>
          c.querySelector(".cr-card__name")?.textContent.trim() === "Probe Cast Gate");
        const seat = el?.querySelector(".cr-half--primary");
        /* The half's own span, not the marker icon's tooltip, which comes first in document
         * order: the lesson the Followup probe records further down this file. */
        const tip = seat?.querySelector(":scope > span[data-tooltip]:not([class])")
          ?? seat?.querySelector(":scope > .cr-half__play[data-tooltip]");
        return {
          blocked: !!seat?.classList.contains("cr-half--blocked"),
          tip: tip?.getAttribute("data-tooltip") ?? ""
        };
      };
      /* Nothing prepared and nothing in hand: the dazed spell was the last one. */
      await dazedSpell.update({ "system.prepared": false });
      const empty = await faceOf();
      /* And the other side of the gate, which is what makes it a rule and not a removal. */
      await dazedSpell.update({ "system.prepared": true, "system.drained": false });
      const armed = await faceOf();

      /* ---------- put the world back ---------- */
      tray.staged = [];
      tray.openPiles.delete("spells");
      await dazedSpell.delete();
      /*
       * **Deleted from wherever they are now, not skipped if they have moved.**
       * **[FIXED 2026-11-27]**
       *
       * This read `if (hand.cards.get(id))` and deleted only what was still in the hand -- a
       * guard against the strict-get throw that `Card#delete` raises on a stale handle, and a
       * guard that **leaks**: a turn played in this probe retires its cards to the discard, so
       * five cards carrying a bare \u2726 Cast were left in this hero's deck for every probe
       * downstream to draw. Of all the ways to make a suite flaky, adding cards to the deck it
       * measures is among the better ones.
       *
       * So the card is found by id across the stacks and deleted there. Same cost, no leak, and
       * no stale handle: `game.cards` is asked where the document is rather than told.
       */
      for (const id of [card.id, filler.id, second.id, filler2.id, gateCard.id]) {
        const live = game.cards.contents
          .flatMap(stack => stack.cards.contents).find(c => c.id === id);
        if (live) await live.delete();
      }
      await combat.delete();
      await placed.delete();
      await hero.update({ "system.spellSlots.base": wasBase });
      for (const id of booked) await hero.items.get(id)?.update({ "system.prepared": true });
      for (const id of held) {
        await hero.items.get(id)
          ?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      ui.notifications.warn = warn;
      ui.notifications.info = info;
      ui.notifications.error = errNote;
      window.removeEventListener("unhandledrejection", onReject);
      await tray.render();
      await LIVE.afterFight();

      return {
        quietReached, quietDrained, quietSaid, quietPrepared, dialogsFound,
        shutReached, shutSaid, shutDrained,
        playable, halfDrained, cardLeftTheHand, offersBefore, offersAfter, playSaid,
        halfHadASpell, preparedNow, closedDuring, playAll,
        dazedDrained, dazedSaid,
        emptyBlocked: empty.blocked, emptyTip: empty.tip,
        armedBlocked: armed.blocked,
        dangling: dangling.length,
        errs: errs.join(" ;; ").slice(0, 2000) || "none"
      };
    });

    return [
      /* The premise: the probe found the spell on the screen in both states, or the three rows
       * about clicking it would all be rows about an empty selector. */
      ["no dialog was left open over the tray", out.dialogsFound, 0],
      ["the probe's own spell is prepared", out.quietPrepared, true],
      ["the spell is on the screen out of a fight", out.quietReached, true],
      ["and in one", out.shutReached, true],
      /*
       * **Out of a fight the book is the road, and that is the same ruling the half budget makes.**
       * There is no turn out there to spend, so there is no half to charge: opening a door and then
       * opening another is two actions in a game that is not counting.
       */
      ["out of a fight, clicking it in the book casts it", out.quietDrained, true],
      ["and nothing refused it", out.quietSaid, "nothing"],
      ["and nothing threw", out.errs, "none"],
      /* **And in a fight it does not**, which is the whole increment. */
      ["in a fight, the book refuses", out.shutDrained, false],
      ["and says where to go instead", /cast off a .* Cast half/.test(out.shutSaid), true],
      ["and says the book is still the road out of one", /out of a fight/.test(out.shutSaid), true],
      /* The road itself, and the premise under it: a bare Cast half casts the prepared spell, so
       * with none prepared the half has nowhere to go and the two rows below are about a spell
       * book rather than about a turn. */
      ["the half had exactly one spell to cast", `${out.halfHadASpell} and ${out.preparedNow}`,
        "true and 1"],
      ["a Cast half is playable", out.playable, true],
      ["and nothing refused the turn", out.playSaid, "nothing"],
      /* The evidence travels with the failure: *not cast* and nothing else sends a reader to
       * the engine, and three of the four times this row has failed the fault was in this file. */
      ["and the play raised no dialog to be closed", out.closedDuring, 0],
      ["and playing it casts the spell",
        out.halfDrained ? "cast" : `not cast (${String(out.playAll).slice(0, 160)})`, "cast"],
      ["and costs the card", out.cardLeftTheHand, true],
      ["and the hand had halves to stage before the turn", out.offersBefore > 0, true],
      ["and none after it", out.offersAfter, 0],
      /*
       * **Dazed reaches a cast now.** The condition takes your secondary half, and `refusesAction`
       * only knows about a half when it is told which one -- the book told it nothing, so a caster
       * carried Dazed for free. The spell must be unspent as well as the turn refused: a refusal
       * that drained the slate would be the worse of the two bugs.
       */
      ["Dazed refuses a Cast on a secondary", out.dazedDrained, false],
      ["and says which half it took", /secondary half/.test(out.dazedSaid) || out.dazedSaid, true],
      /*
       * **And the gate, in the register a player reads rather than only in the handler.** The
       * sentence has to name both empty places, because a player with a full spell book and no
       * staff and a player with a staff and nothing prepared are both sent somewhere by it.
       */
      ["a Cast half with nothing to cast is blocked", out.emptyBlocked, true],
      ["and says so in words", /Nothing prepared, and nothing in hand that casts/
        .test(out.emptyTip), true],
      ["and preparing one gives the half back", out.armedBlocked, false]
    ];
  });

  /*
   * **[BUILT 2026-11-27] A ritual is the work of a night, and it had no road at all.**
   *
   * Three guards pointed the same way and the result was a kind of spell that could not be cast:
   * `!prepared` greyed every ritual in the tray, so the seven in the game were decoration on a
   * pile; `payToCast` refused an unprepared spell, so a reachable one would have been turned away
   * at the door; and **Prepare quietly said yes**, because `outsideBudget` zeroed the slot cost --
   * which left *a prepared ritual*, a state three documents say does not exist. Two wrongs
   * pointing the same way look exactly like a rule.
   *
   * Driven live because every one of those is a question about state the engine holds at the
   * moment of the click: is there a fight, is this slate prepared, what has been drained, how many
   * nights are left. The arithmetic of `nights` is pinned offline; what cannot be pinned offline
   * is that a click reaches the resolver at all.
   *
   * **The rows are each about a different one of them**, and the last three are the price: a
   * three-night working is gone for three long rests, and a short rest is not a night.
   */
  await probe("a ritual is cast out of the book, and costs nights", async () => {
    const out = await page.evaluate(async () => { try {
      const { hero } = LIVE;
      const { SPELLS, slateFieldsOf } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");

      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      for (const id of (hero.effects ?? []).map(e => e.id)) {
        await hero.deleteEmbeddedDocuments("ActiveEffect", [id]).catch(() => null);
      }
      /*
       * **Other prepared spells are set aside, and the premise is asserted below.** A spell an
       * earlier probe left prepared occupies the budget, and a budget that cannot take the slate
       * under test makes a refusal that looks like this rule and is not.
       */
      const parked = hero.items.filter(i => i.type === "spell" && i.system.prepared);
      for (const sp of parked) await sp.update({ "system.prepared": false });
      /*
       * **And a hand free, because every spell in the game needs one.**  [FOUND 2026-11-27]
       *
       * `payToCast` refuses a cast with both hands full -- *a prepared spell is gestured* -- and
       * the hero of this world arrives holding whatever the suite last equipped. The first run of
       * this probe spent eight retries clicking a card that was being turned away for its hands,
       * and the row that was supposed to notice looked for one particular sentence and therefore
       * read *nothing refused it*. The rows below say what was said instead of asking whether one
       * phrase was in it.
       *
       * A ritual needing a free hand is the rule and not an oversight: a night of chalk, salt and
       * a book is not done one-handed. So the probe frees the hand rather than the engine.
       */
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "hands");
      for (const it of held) await it.update({ "system.equipped": false });

      /* Notifications off the SCREEN as well as through a wrapper: a wrapper on `ui.notifications`
       * is lost the moment anything rebinds the object, and "nothing refused it" would then pass
       * exactly when it mattered. The lesson the Cast-half probe records above. */
      const said = [];
      const warn = ui.notifications.warn.bind(ui.notifications);
      const info = ui.notifications.info.bind(ui.notifications);
      ui.notifications.warn = (m, o) => { said.push(String(m)); return warn(m, o); };
      ui.notifications.info = (m, o) => { said.push(String(m)); return info(m, o); };
      const onScreen = () => [...document.querySelectorAll("#notifications .notification")]
        .map(el => el.textContent.trim());
      /*
       * **Cleared twice, with a wait between.**  **[FIXED 2026-11-27]**
       *
       * Foundry **queues** notifications and renders them on a later tick, so a refusal raised by
       * the step before this one can arrive on screen *after* the clear and be read as this one's.
       * It cost a row that said *nothing was said about it at all* and quoted the Prepare
       * refusal from two steps earlier -- about one run in three, which is the worst frequency
       * there is.
       */
      const clearSaid = async () => {
        for (let i = 0; i < 2; i++) {
          said.length = 0;
          for (const el of document.querySelectorAll("#notifications .notification")) el.remove();
          await new Promise(done => setTimeout(done, 350));
        }
        said.length = 0;
      };
      const heard = () => [...said, ...onScreen()].join(" || ");
      const pause = ms => new Promise(done => setTimeout(done, ms));
      globalThis.__ritualPhase = "start";
      const phase = where => { globalThis.__ritualPhase = where; };

      const make = async name => {
        const def = SPELLS.get(name);
        if (!def) return null;
        const [slate] = await hero.createEmbeddedDocuments("Item",
          [slateData({ ...slateFieldsOf(def), kind: "formula" }, "spell")]);
        return slate;
      };
      const pot = await make("The Clean Pot");      // one night
      const door = await make("The Door Home");     // three nights
      if (!pot || !door) {
        return { missing: `${pot ? "" : "The Clean Pot "}${door ? "" : "The Door Home"}` };
      }

      phase("1 slate fields");
      /* 1. What the slate says about itself before anything is clicked. */
      const arrives = [pot.system.prepared, door.system.prepared].join(",");
      const slots = pot.system.slotCost + door.system.slotCost;
      const nights = [pot.system.nightsOf, door.system.nightsOf].join(",");

      phase("2 face");
      /* 2. The face, out of a fight: priced in nights, and clickable while it sits in the book. */
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.openPiles = new Set(["spells"]);
      await tray.render();
      await pause(400);
      /*
       * **By id off the tray's own element, not by name off the document.** A spread card's name
       * is one node inside it and the slate id is on the clickable seat, so matching the printed
       * name meant knowing which node the name is in -- the first draft read `.cr-card__name` and
       * found nothing, which reports as *the rule is broken* rather than as *the probe looked in
       * the wrong place*. The id is what the handler uses, so it is what the probe uses.
       */
      const faceOf = slate => {
        const seat = tray.element?.querySelector(`[data-slate-id="${slate.id}"]`);
        const card = seat?.closest(".cr-card") ?? seat;
        if (!card) return { text: "not shown", tip: "", passive: null };
        return {
          text: card.textContent.replace(/\s+/g, " ").trim(),
          tip: card.getAttribute("data-tooltip")
            ?? card.querySelector("[data-tooltip]")?.getAttribute("data-tooltip") ?? "",
          passive: card.classList.contains("cr-card--passive")
        };
      };
      /* And the click, through the seat the handler is bound to, retried because creating an Item
       * re-renders the tray and an element found 200ms ago is detached by the time it is used. */
      const clickSlate = async (slate, landed = () => true) => {
        for (let i = 0; i < 8; i++) {
          for (const el of document.querySelectorAll(".dialog .header-button.close, "
            + "dialog .header-control[data-action=close]")) el.click();
          await tray.render();
          await pause(220);
          const el = tray.element
            ?.querySelector(`[data-action="playSlate"][data-slate-id="${slate.id}"]`);
          if (!el?.isConnected) continue;
          el.click();
          for (let j = 0; j < 14 && !landed(); j++) await pause(100);
          if (landed()) return true;
        }
        return false;
      };
      const book = faceOf(pot);

      /*
       * 3. **Prepare, through the handler the sheet actually registers.** Not a copy of the rule:
       * `options.actions.togglePrepared` is the function the button is wired to, called with the
       * sheet as its `this` and the dataset a click would carry.
       */
      phase("3 prepare");
      await clearSaid();
      const prepare = hero.sheet?.options?.actions?.togglePrepared;
      let prepareRefused = "no handler";
      if (typeof prepare === "function") {
        await prepare.call(hero.sheet, new Event("click"), { dataset: { slateId: door.id } });
        await pause(250);
        prepareRefused = heard();
      }
      const stillBook = door.system.prepared;

      phase("4 cast");
      /* 4. The click that casts it, out of a fight, unprepared. */
      await clearSaid();
      const chatBefore = game.messages.size;
      await tray.render();
      await pause(250);
      const clicked = await clickSlate(pot, () => !!pot.system.drained);
      const castDrained = pot.system.drained;
      const castSaid = heard();
      const lines = game.messages.contents.slice(chatBefore)
        .map(m => m.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).join(" || ");

      phase("5 fight");
      /* 5. In a fight, the refusal has to be the timing's and not the book's. */
      const made = [];
      const place = async (actor, x) => {
        const [doc] = await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1500 })).toObject()]);
        made.push(doc);
        return doc;
      };
      const npc = game.actors.find(a => a.type === "npc");
      const ph = await place(hero, 900);
      const pn = await place(npc, 1100);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      await combat.activate();
      await pause(700);

      await clearSaid();
      await tray.render();
      await pause(250);
      const fightFace = faceOf(door);
      /*
       * **The click cannot be the test here, because there is nothing to click.** In a fight the
       * card is `passive` and the template only writes `data-action="playSlate"` on a card that
       * is not -- which is the HUD doing its job one step before the refusal. So the refusal
       * itself is asked of the routine that makes it, with a real fight running and the hero's
       * own turn in progress: that is live state, and a stub told the same thing would agree
       * with whatever it was told.
       *
       * `#bookShut`'s ritual branch is behind this: a second road in -- a macro, `playSlate`
       * called directly -- would reach it, and it must not answer *stage a \u2726 Cast half*,
       * which is advice no card in the game can satisfy. Hence the second row.
       */
      const barred = LIVE.refusesTiming(hero, door, { what: `casting ${door.name}` });
      const inFight = heard();
      const fightDrained = door.system.drained;

      /*
       * 6. **And no card half can reach one.** The gate card carries a bare \u2726 Cast and the
       * hero has nothing prepared and nothing in hand that casts -- only two rituals. If a ritual
       * counted, this half would be playable.
       */
      const hand = LIVE.deckOf(hero, "actionHand");
      phase("6 gate");
      const [gate] = await hand.createEmbeddedDocuments("Card", [{
        name: "Probe Ritual Gate", type: "action",
        system: { primary: [{ verb: "cast" }], secondary: [{ verb: "move", param: 1 }] }
      }]);
      /*
       * **And it says whether it found the card**, which is not pedantry.  **[FIXED 2026-11-27]**
       *
       * `blocked: !!seat?.classList...` reads **false** for a card that is not on the screen at
       * all, and *false* is the passing answer for one of the rows below -- so a measurement of a
       * card that had been swept out of the hand read as *the half is playable*. It cost two runs
       * and a diagnostic row to see, because the number it produced was a plausible one.
       */
      const gateFace = async (name = "Probe Ritual Gate") => {
        tray.staged = [];
        tray.playedAt = null;
        tray.spentHalves = { primary: false, secondary: false };
        await tray.render();
        await pause(400);
        const el = [...document.querySelectorAll(".cr-hud__hand .cr-card")].find(c =>
          c.querySelector(".cr-card__name")?.textContent.trim() === name);
        const seat = el?.querySelector(".cr-half--primary");
        const tip = seat?.querySelector(":scope > span[data-tooltip]:not([class])")
          ?? seat?.querySelector(":scope > .cr-half__play[data-tooltip]");
        return {
          found: !!seat,
          blocked: !!seat?.classList.contains("cr-half--blocked"),
          tip: tip?.getAttribute("data-tooltip") ?? ""
        };
      };
      const ritualsOnly = await gateFace();

      /* And the other side of the gate, so this is a rule rather than a removal: one ordinary
       * spell prepared and the same half is playable. */
      const bolt = await make("Grave Chill");
      if (bolt) await bolt.update({ "system.prepared": true });
      phase("7 teardown");
      const withSpell = await gateFace();

      await combat.delete();
      for (const doc of made.reverse()) await doc.delete();
      canvas.tokens?.releaseAll?.();
      await pause(300);

      /*
       * **And the row that can tell this rule from its neighbours: a ritual written prepared,
       * out of a fight.**  **[BUILT 2026-11-27]**
       *
       * `#castable` holds **three** guards that each keep a ritual off the menu, and only one of
       * them is the rule: `prepared` (a ritual never is), `timingBars` (not while a fight is on),
       * and `notOnCard` (a night is not a turn). Measured in its honest state, or measured during
       * a fight, the first two do all the work -- so removing the third changed nothing a probe
       * could see, which two break tests proved in turn. A row that passes either way is a row
       * about nothing.
       *
       * So: no fight, `prepared` written straight onto the slate, and nothing else prepared. That
       * is not a state the sheet can produce -- it refuses, and there is a row above for that --
       * but it is one a macro, a module or an older world can, and it is the case the flag exists
       * for. Without it this half becomes playable and offers a night's work as a turn's action.
       */
      /* A second card, because **ending a fight sweeps the hand back into the deck**: the one
       * made above is not in the hand any more, and measuring it there read *not blocked* for a
       * card that was not on the screen. */
      const [gate2] = await hand.createEmbeddedDocuments("Card", [{
        name: "Probe Ritual Gate Two", type: "action",
        system: { primary: [{ verb: "cast" }], secondary: [{ verb: "move", param: 1 }] }
      }]);
      if (bolt) await bolt.update({ "system.prepared": false });
      await door.update({ "system.prepared": true });
      const preparedRitual = await gateFace("Probe Ritual Gate Two");
      await door.update({ "system.prepared": false });
      /*
       * **The gate card is deleted from wherever it now is, not from where it was made.**
       * **[FOUND 2026-11-27]**
       *
       * A card created in the hand does not stay in the hand: ending a fight sweeps the hand back
       * into the deck, and a rest returns Spent cards and shuffles the discard in. `Card#delete`
       * resolves its own id through a **strict** `EmbeddedCollection.get` on the stack it believes
       * it belongs to, so a stale handle throws:
       *
       *     Error: undefined id [...] does not exist in the EmbeddedCollection collection
       *         at EmbeddedCollection.get ... at #preDeleteDocumentArray
       *         at async ClientDatabaseBackend._deleteDocuments
       *
       * It threw out of the teardown and took the probe's return with it -- which from outside is
       * a probe that found nothing, with the id of a document nobody recognises as the only clue.
       * **That error has been read once already as a dangling *Token* UUID** (the open note on the
       * Cast-half probe above): same message, same strict get, entirely different cause. The
       * message names an id and not a kind, so it cannot be told apart by reading it -- only by
       * catching it and printing the stack, which is what the `nothing threw` row is for.
       *
       * So the card is looked up by id across the stacks before it is deleted. Two moves happen
       * between its creation and here and neither is this probe's business to predict.
       */
      for (const id of [gate.id, gate2?.id].filter(Boolean)) {
        const wherever = game.cards.contents
          .flatMap(stack => stack.cards.contents).find(c => c.id === id);
        if (wherever) await wherever.delete();
      }

      /*
       * **No sweep of the chat log here, and that is the finding.**  **[FOUND 2026-11-27]**
       *
       * One was written first, on the reading that the throw this probe kept dying on was a
       * **dangling token speaker**: every fight places a token, posts chat that names it, and
       * deletes the token, so the log holds UUIDs nothing can resolve. That reading is recorded
       * as an open note on the Cast-half probe above, and it was wrong here -- the throw was a
       * **Card deleted after a rest had moved it**, which raises the same strict-get error from
       * `#preDeleteDocumentArray` instead of from `fromUuid`.
       *
       * The sweep is not kept "just in case": with nothing to sweep it is a guard nothing proves,
       * and this suite has a rule about checks that cannot fail. If a dangling speaker ever does
       * throw, the `nothing threw` row below prints the stack and says so.
       */
      await pause(300);

      /*
       * 7. **The nights, counted on long rests.** A long rest is a night's sleep (core-rules 8),
       * so it is the one thing in the system that knows a night has gone by. The short rest in
       * the middle is the control: an hour is not a night.
       */
      phase("8 nights");
      await door.update({ "system.drained": false, "system.nightsLeft": null });
      await clearSaid();
      const cast3 = await clickSlate(door, () => !!door.system.drained);
      const booked = door.system.nightsLeft;
      const readRecovery = number => LIVE.until(() => {
        const face = faceOf(door);
        const ending = `${number} more long rest${number === 1 ? "" : "s"}.`;
        return face.tip.endsWith(ending) && face.text.includes(ending);
      });
      const initialRecovery = await readRecovery(3);
      await LIVE.rest(hero, { long: false });
      const afterShort = `${door.system.drained}/${door.system.nightsLeft}`;
      await LIVE.rest(hero, { long: true });
      const afterOne = `${door.system.drained}/${door.system.nightsLeft}`;
      const firstRecovery = await readRecovery(2);
      await LIVE.rest(hero, { long: true });
      const afterTwo = `${door.system.drained}/${door.system.nightsLeft}`;
      const secondRecovery = await readRecovery(1);
      await LIVE.rest(hero, { long: true });
      const afterThree = `${door.system.drained}/${door.system.nightsLeft}`;

      phase("9 restore");
      /* Put the world back. */
      ui.notifications.warn = warn;
      ui.notifications.info = info;
      tray.openPiles.clear();
      const mine = [pot.id, door.id, bolt?.id].filter(Boolean);
      await hero.deleteEmbeddedDocuments("Item", mine);
      for (const sp of parked) await sp.update({ "system.prepared": true });
      for (const it of held) await it.update({ "system.equipped": true });
      await tray.render();

      return {
        missing: "", arrives, slots, nights, clicked, cast3,
        otherPrepared: hero.items.filter(i => i.type === "spell" && i.system.prepared).length,
        bookText: book.text, bookTip: book.tip, bookPassive: book.passive,
        prepareRefused, stillBook,
        castDrained, castSaid, lines,
        inFight, barred, fightPassive: fightFace.passive, fightTip: fightFace.tip, fightDrained,
        ritualsBlocked: ritualsOnly.blocked, ritualsTip: ritualsOnly.tip,
        preparedRitualBlocked: preparedRitual.blocked, preparedRitualTip: preparedRitual.tip,
        gatesFound: `${ritualsOnly.found}/${withSpell.found}/${preparedRitual.found}`,
        spellBlocked: withSpell.blocked,
        booked, initialRecovery, firstRecovery, secondRecovery, afterShort, afterOne, afterTwo, afterThree
      };
    } catch (err) {
      return { blew: `${globalThis.__ritualPhase}: ${String(err?.stack ?? err).slice(0, 1200)}` };
    } });

    if (out.blew) return [["nothing threw", out.blew, "none"]];
    if (out.missing) return [["the two rituals exist to cast", out.missing, "both"]];

    return [
      /* The premise. A budget that could not take a spell would refuse like this rule and not be
       * it, so the slots are asserted rather than assumed. */
      ["the two rituals arrive unprepared", out.arrives, "false,false"],
      /* **And nothing else is prepared**, which is the premise that matters: a ritual needs no
       * slot, so a free budget is not the question -- another spell holding the road is. The
       * hero in this world has no slots at all, which is exactly why a ritual is the one kind of
       * magic they can do. */
      ["and no other spell is prepared", out.otherPrepared, 0],
      /* **Strength was a number standing in for nothing**, and nights is what it stands for now. */
      ["neither costs a slot", out.slots, 0],
      ["and each carries its nights", out.nights, "1,3"],
      /* **The face: priced in nights, and clickable in the book.** `!prepared` greyed every
       * ritual in the game, so there was no state in which one could be clicked at all. */
      ["the face prints nights where a spell prints slots",
        /1 night of work/.test(out.bookText), true],
      ["and it is clickable while it sits in the book", out.bookPassive, false],
      ["and the tip says what a ritual is", /never prepared/.test(out.bookTip), true],
      /* **Prepare said yes to a ritual for as long as rituals existed**, because the slot cost was
       * zero -- so the refusal is the rule and the unchanged field is the proof. */
      ["preparing a ritual is refused in words", /is a ritual/.test(out.prepareRefused), true],
      ["and it stays in the book", out.stillBook, false],
      /* **The cast itself, unprepared, out of a fight**: the road that did not exist. */
      ["a ritual clicked in the book casts", out.castDrained, true],
      /* **What was said, not whether one sentence was in it.** The first draft asked whether the
       * *in your book* refusal had fired, which is one of five refusals in front of a cast -- so
       * a cast turned away for its hands read as *nothing refused it*. A probe that names the
       * refusal it expects can only ever find that one. */
      ["and nothing was said about it at all", out.castSaid, ""],
      ["and it says how many nights it took", /a ritual: 1 night/.test(out.lines), true],
      ["and the step itself resolved", /day's rations/.test(out.lines), true],
      /* **In a fight it is the timing that refuses**, not the sentence that names a card half --
       * which for a ritual is advice no card in the game can satisfy. */
      ["in a fight a ritual is not cast", out.fightDrained, false],
      ["the fight refuses it", out.barred, true],
      /* The refusal and the card say the same thing in two registers: the tooltip is *Ritual: not
       * while the fight is on* and the refusal is *The Door Home is Ritual: casting it cannot
       * happen while the fight is on*. Both are asserted, because a player meets one or the
       * other depending on which road they came in by. */
      ["by its timing, naming it", /is Ritual \(overnight, out of combat\):/.test(out.inFight),
        true],
      ["and saying what is in the way", /cannot happen while the fight\s+is on/.test(out.inFight),
        true],
      ["and not by the sentence that names a \u2726 Cast half",
        /stage one from your hand/.test(out.inFight), false],
      /* And the card is greyed before any of that, which is the refusal a player actually meets:
       * there is no seat to click, and the tooltip is where the reason is. */
      ["and the card is not clickable at all", out.fightPassive, true],
      ["and says why on its face", /not while the fight is on/.test(out.fightTip), true],
      /* **And no half reaches one, which is the rule rather than the clock.** Two rituals in the
       * book, nothing prepared, nothing in hand that casts: if a ritual counted, this would play. */
      /* All three gate measurements found a card to measure. A half that is not on the screen
       * reads as *not blocked*, which is the passing answer for one of these rows. */
      ["every gate measurement found its card", out.gatesFound, "true/true/true"],
      ["a \u2726 Cast half with only rituals to cast is blocked", out.ritualsBlocked, true],
      ["and says there is nothing to cast",
        /Nothing prepared, and nothing in hand that casts/.test(out.ritualsTip), true],
      /* **Even a ritual written prepared is not on the menu**, which is the rule rather than the
       * accident: `prepared` would have kept it off by itself, and this is the row that notices
       * when `notOnCard` goes. */
      ["and a ritual written prepared is still not castable", out.preparedRitualBlocked, true],
      ["and the half still says there is nothing to cast",
        /Nothing prepared, and nothing in hand that casts/.test(out.preparedRitualTip), true],
      ["and one ordinary spell prepared gives the half back", out.spellBlocked, false],
      /* **The price, paid in nights.** A three-night working is gone for three of them, and the
       * short rest is the control: an hour is not a night. */
      ["a three-night working books its nights", out.booked, 3],
      ["its face and tooltip count down the long rests",
        [out.initialRecovery, out.firstRecovery, out.secondRecovery].every(Boolean), true],
      ["a short rest advances none of them", out.afterShort, "true/3"],
      ["the first long rest works one off", out.afterOne, "true/2"],
      ["the second another", out.afterTwo, "true/1"],
      ["and the third puts it back", out.afterThree, "false/null"]
    ];
  });

  await probe("the Table Board configures and updates one obstacle", async () => {
    const open = () => page.evaluate(async () => {
      const { openTableBoard } = await import("/systems/cardrpg/module/table.mjs");
      window.boardAnswer = openTableBoard();
    });
    const confirm = async () => {
      await page.getByRole("button", { name: "Put it to the table" }).click();
      await page.evaluate(() => window.boardAnswer);
      await page.locator(".cr-board").waitFor({ state: "detached" });
    };
    await page.evaluate(async () => {
      const checks = await import("/systems/cardrpg/module/checks.mjs");
      for (const combat of [...game.combats]) await combat.delete();
      await checks.endChallenge();
      await checks.clearCall();
    });
    try {
      await open();
      let form = page.locator(".cr-board");
      await form.locator("input[name=shape][value=challenge]").check();
      await form.locator("input[name=note]").fill("The Third Landing");
      await form.locator("input[name=dc]").fill("5");
      await form.locator("input[name=approaches][value=wits]").check();
      await form.locator("input[name=progressMax]").fill("4");
      await form.locator("input[name=pressureMax]").fill("3");
      await confirm();
      const initial = await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        const challenge = checks.readChallenge();
        const call = checks.readCall();
        await checks.advanceChallenge("partial");
        return { challenge, call };
      });
      await open();
      form = page.locator(".cr-board");
      await form.locator("input[name=approaches][value=wits]").uncheck();
      await form.locator("input[name=approaches][value=might]").check();
      await form.locator("input[name=dc]").fill("7");
      await confirm();
      const revised = await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        return { challenge: checks.readChallenge(), call: checks.readCall() };
      });
      const trayId = await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        await checks.oweTwist({ actor: LIVE.hero.id, name: "Third Landing crew", kind: "partial" });
        const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
        /*
         * **Unpinned, because the debt row lives in the scene area.**  **[FIXED 2026-12-10]**
         * `openFor` hands back the actor's cached tray, closed or not, and a cached tray keeps
         * the side an earlier probe pinned. Pinned to action it drew no scene area, and Draw
         * Two never appeared: in every full run, and never on its own.
         */
        const tray = CardRPGTray.openFor(LIVE.hero);
        tray.side = null;
        await tray.render();
        return tray.id;
      });
      const debt = page.locator(`[id="${trayId}"] .cr-owed`).filter({ hasText: "Third Landing crew" });
      await debt.locator('[data-action="twist"][data-two="yes"]').click();
      const choice = debt.locator('[data-action="chooseTwist"][data-index="0"]');
      await choice.waitFor();
      const beforeChoice = await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        const pending = checks.twistCounts().choices.find(choice => choice.label === "Third Landing crew");
        return { count: pending.cards.length, cost: pending.cards[0].pressure,
          pressure: checks.readChallenge().pressure };
      });
      await choice.click();
      await debt.waitFor({ state: "detached" });
      const afterChoice = await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        return checks.readChallenge().pressure;
      });
      return [
        ["the board starts the rescue with Progress and Pressure", `${initial.challenge?.progressMax}/${initial.challenge?.pressureMax}`, "4/3"],
        ["its first step is Wits at difficulty 5", `${initial.call?.approaches}/${initial.call?.dc}`, "wits/5"],
        ["changing the current step keeps the challenge identity", revised.challenge?.id, initial.challenge?.id],
        ["and keeps both accumulated tracks", `${revised.challenge?.progress}/${revised.challenge?.pressure}`, "1/1"],
        ["the new step uses the revised approach and difficulty", `${revised.call?.approaches}/${revised.call?.dc}`, "might/7"],
        ["Draw Two puts both choices in the GM's tray", beforeChoice.count, 2],
        ["drawing the choice does not advance Pressure", beforeChoice.pressure, 1],
        ["picking a card applies only that card's Pressure", afterChoice, 1 + beforeChoice.cost]
      ];
    } finally {
      await page.evaluate(async () => {
        const checks = await import("/systems/cardrpg/module/checks.mjs");
        await checks.endChallenge();
        await checks.clearCall();
        delete window.boardAnswer;
      });
    }
  });

  /* Exercise the recipe's sheet action and the deck selected by the resulting scene obstacle. */
  await probe("a recipe puts its own ritual on the board", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const { RITUALS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const checks = await import("/systems/cardrpg/module/checks.mjs");

      for (const c of [...game.combats]) await c.delete();
      await checks.endChallenge();
      await checks.clearCall();

      const def = RITUALS.find(r => r.name === "Recipe: Regrowth");
      if (!def) return { missing: "Recipe: Regrowth" };
      const patient = await LIVE.copyActor(hero, "Probe Regrowth Subject");
      try {
        if (!await LIVE.until(() => !!LIVE.deckOf(patient, "actionHand"))) {
          throw new Error("The Regrowth subject's action stacks were never created.");
        }
        const [recipe] = await patient.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);
        const reads = recipe.system.ritualChallenge;
        const known = reads
          ? `${reads.name}/${reads.lifts}/${reads.approach}/${reads.progress}/${reads.pressure}/${reads.permanent}`
          : "nothing";
        const injury = await LIVE.applyInjury(hero, "Bad Leg", { target: patient });
        const covered = injury?.system.permanent && injury.system.liftedBy === reads?.name;

        // Use the sheet action and give its resulting Challenge a covered injury on the participant.
        const sheet = recipe.sheet;
        const begin = sheet?.options?.actions?.beginRitual;
        if (typeof begin !== "function") return { missing: "the beginRitual action" };
        await begin.call(sheet, new Event("click"), { dataset: {} });
        const live = checks.readChallenge();
        const board = live
          ? `${live.progressMax}/${live.pressureMax}/${live.ritual}/${live.who.includes(patient.id)}`
          : "no challenge";
        const call = checks.readCall();
        const asked = call ? call.approaches.join("+") : "no call";
        const dc = call?.dc ?? null;

        const counts = checks.twistCounts();
        const deck = `${counts?.kind ?? "?"}/${counts?.label ?? "?"}`;
        const drawn = await checks.drawTwist();
        const fromRitual = Array.isArray(drawn) && drawn.length > 0
          && (drawn[0]?.name ?? "").length > 0;
        const stillRitual = checks.twistCounts()?.kind ?? "?";

        for (let progress = 0; progress < (live?.progressMax ?? 0); progress += 2) {
          await checks.advanceChallenge("critical");
        }
        const afterWin = patient.items.get(injury?.id);
        const won = checks.readChallenge()?.won;
        const lifted = await LIVE.liftInjury(patient, afterWin);
        const remains = patient.items.has(injury?.id);

        return {
          missing: "", known, board, asked, dc, deck, fromRitual, stillRitual,
          twist: Array.isArray(drawn) ? (drawn[0]?.name ?? "nameless") : `${drawn}`,
          dcDefault: LIVE.CARDRPG.difficulties.normal,
          covered, won, presentAfterWin: !!afterWin, lifted, remains
        };
      } finally {
        await checks.endChallenge();
        await checks.clearCall();
        for (const stack of LIVE.allStacks(patient)) await stack.delete();
        await patient.delete();
      }
    });

    if (out.missing) return [["the recipe and its button exist", out.missing, "both"]];

    return [
      /* One place says what a Regrowth costs, and it is `injuryCategories`. The recipe reads it. */
      ["the recipe reads its own challenge out of the one table", out.known,
        "Regrowth/maiming/lore/6/4/true"],
      /* **The numbers reach the board**, which is the half that had no caller: a GM typed these. */
      ["pressing it puts those numbers and the recipe holder on the board", out.board, "6/4/true/true"],
      ["and sets the call to the recipe's approach", out.asked, "lore"],
      /* **And invents no difficulty.** No ritual in the content states a DC, so the call takes the
       * engine's own default and the GM moves it -- a number chosen here would have been a fifth
       * place a ritual's difficulty is described. */
      ["and leaves the difficulty at the engine's default", out.dc, out.dcDefault],
      /* **The deck is the point of `ritual: true`.** A ritual twist is about the injury being
       * lifted rather than about the scene, and the pile is chosen by reading the challenge. */
      ["a twist comes off the ritual pile", out.deck, "ritual/Ritual twist"],
      /* And a real card came off it, named: the pile being chosen correctly and the pile having
       * anything in it are two different claims, and an empty deck would have passed the first. */
      ["and one really does", out.fromRitual, true],
      ["and it is a ritual twist by name", out.twist.length > 0 && out.twist !== "nameless", true],
      ["and the pile is still the ritual one afterwards", out.stillRitual, "ritual"],
      ["the subject has a permanent maiming Regrowth covers", out.covered, true],
      ["winning the recipe keeps the injury on the subject for the GM to settle",
        `${out.won}/${out.presentAfterWin}`, "true/true"],
      ["the GM's separate lift removes the injury", `${out.lifted}/${out.remains}`, "true/false"]
    ];
  });

  await probe("a caster can see and prepare their spells", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      /*
       * **And slots to put them in**, because the hero of this world is a warrior with none.
       * Without this every Prepare is refused for the right reason and the probe reports the
       * button as broken -- which is what the first run did, and the row about the refusal passed
       * at the same time by accident: everything was being refused.
       */
      const wasBase = hero.system.spellSlots?.base ?? 0;
      await hero.update({ "system.spellSlots.base": 3 });
      /* Two spells, because the interesting states are a pair: one in the head and one in the
       * book, which is also what the list's order is about. */
      const made = await LIVE.createInOrder("name", hero, "Item", [
        {
          name: "Probe Spell Prepared", type: "spell",
          system: { prepared: true, strength: 1, source: "Probe Magic", cost: { health: 2 } }
        },
        {
          name: "Probe Spell Booked", type: "spell",
          system: { prepared: false, strength: 1, source: "Probe Magic" }
        }
      ]);
      await hero.sheet.render(true);
      await LIVE.drawn('[data-action="switchTab"][data-tab="features"]', hero.sheet);
      const tab = hero.sheet.element
        ?.querySelector('[data-action="switchTab"][data-tab="features"]');
      await LIVE.clicked(tab, () => [...(hero.sheet.element?.querySelectorAll("h3") ?? [])]
        .some(h => /Features/.test(h.textContent)));

      const root = hero.sheet.element;
      const heads = [...(root?.querySelectorAll("h3") ?? [])]
        .map(h => h.textContent.replace(/\s+/g, " ").trim());
      const rowOf = name => [...(root?.querySelectorAll(".cr-slate-row") ?? [])]
        .find(li => li.querySelector(".cr-slate-row__name")?.textContent.trim() === name);
      const prepared = rowOf("Probe Spell Prepared");
      const booked = rowOf("Probe Spell Booked");
      /* The row the sheet shows first is the prepared one, which is the tray's order. */
      const order = [...(root?.querySelectorAll(".cr-slate-row__name") ?? [])]
        .map(n => n.textContent.trim())
        .filter(n => n.startsWith("Probe Spell"))
        .join(",");
      const lineOf = row => [...(row?.querySelectorAll(".cr-note") ?? [])]
        .map(n => n.textContent.replace(/\s+/g, " ").trim()).join(" | ");
      const priceLine = lineOf(prepared);
      const bookedLine = lineOf(booked);
      const bookDimmed = !!booked?.classList.contains("cr-slate-row--book");

      /* And the button, which is the whole report: clicking it changes what is in the head. */
      const button = booked?.querySelector('[data-action="togglePrepared"]');
      const freeBefore = hero.system.spellSlots?.free ?? 0;
      const label = button?.textContent.trim() ?? "nothing";
      button?.click();
      for (let i = 0; i < 30 && !made[1].system.prepared; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      const nowPrepared = !!made[1].system.prepared;

      /* Over budget is refused rather than written: the free slots are derived from what is
       * prepared, so a list over budget is a state the rules do not have. */
      const [third] = await hero.createEmbeddedDocuments("Item", [{
        name: "Probe Spell Huge", type: "spell",
        system: { prepared: false, strength: 99, source: "Probe Magic" }
      }]);
      await hero.sheet.render(true);
      /* **The row this probe is about to read, not any row.** A selector is the short way to say
       * what to wait for and it can only ask about shape -- and a list that has drawn its first
       * row has not necessarily drawn the one just added. Three rows of this probe failed on a
       * full run with `.cr-slate-row`, which was true the moment the old list redrew. */
      await LIVE.drawn(() => [...(hero.sheet.element?.querySelectorAll(".cr-slate-row__name") ?? [])]
        .some(n => n.textContent.trim() === "Probe Spell Huge"));
      const hugeRow = [...(hero.sheet.element?.querySelectorAll(".cr-slate-row") ?? [])]
        .find(li => li.querySelector(".cr-slate-row__name")?.textContent.trim()
          === "Probe Spell Huge");
      /* Another claim about nothing happening -- the budget refuses this one -- so a duration is
       * the right tool again, and this one only has to outlast a notification. */
      hugeRow?.querySelector('[data-action="togglePrepared"]')?.click();
      await new Promise(r => setTimeout(r, 500));
      const huge = !!third.system.prepared;

      /*
       * **And a row opens the document that can edit it**, which is what *cannot be viewed* meant.
       *
       * Re-found rather than reused: the render above replaced the list, so the node captured
       * before it is detached from the document and a click on it bubbles to nothing. The first
       * run of this probe clicked the old node and reported the sheet as never opening.
       */
      /*
       * **Re-found on every attempt, not once.**  **[FIXED 2026-12-03]**
       *
       * The note below was already right that a render replaces the list and a captured node is
       * detached -- it re-found the row **once**, which is enough for the render it knew about and
       * not for the next one. Three rows of this probe failed in two separate full runs and
       * passed seventeen of seventeen alone, through a fixed sleep and then through a three-second
       * wait: the wait was never the problem, the stale node was.
       *
       * So nothing holds a row across a render any more. `rowNow()` asks the live sheet each time,
       * and the two waits below **click inside the test** -- which is the shape a retry under a
       * re-render has to take, because the thing to click may not be the thing that was there a
       * moment ago.
       */
      const rowNow = () => [...(hero.sheet.element?.querySelectorAll(".cr-slate-row") ?? [])]
        .find(li => li.querySelector(".cr-slate-row__name")?.textContent.trim()
          === "Probe Spell Prepared");
      /*
       * **The dots first, because that is where Edit lives.** *Edit* opens a document a player
       * touches once a session and it sits behind the row menu rather than shouting beside the
       * name (sheets.mjs). Clicking the hidden button straight was this probe's own first attempt
       * and nothing happened -- which is correct: a menu that has not been opened has not been
       * clicked.
       */
      /*
       * **And when it fails it says which half failed.**  **[BUILT 2026-12-06]**
       *
       * These three rows are the suite's longest-running flake: they failed again on a full run
       * after the stale node was fixed, and all three reports read `false (want true)`, which
       * names neither the row, nor the menu, nor the sheet. Six seconds of retrying that reports
       * one boolean is six seconds spent learning nothing.
       *
       * So the two waits keep a note of **how far they got** -- was the row ever on the sheet, did
       * Edit ever appear under the dots -- and the sweep runs at the head of every attempt, because
       * an open dialog over the sheet is exactly what *a click that dispatches nothing* looks like
       * and this probe was the one place driving a sheet without it.
       */
      let dialogsClosed = 0;
      let rowSeen = false;
      let menuSeen = false;
      const menued = await LIVE.until(() => {
        dialogsClosed += LIVE.closeDialogs();
        const li = rowNow();
        if (!li) return false;
        rowSeen = true;
        if (li.querySelector('[data-action="editSlate"]')) {
          menuSeen = true;
          return true;
        }
        li.querySelector('[data-action="rowMenu"]')?.click();
        return false;
      }, { tries: 80, gap: 75 });
      /*
       * **And the second wait can re-open the menu, which is what it could not do.**
       * **[FOUND 2026-12-06]**
       *
       * `menued` opens the dots and `opened` clicked Edit under them -- and **the dots close on a
       * re-render**, which this sheet does on every document update. Once that happened the
       * optional chain did nothing at all, eighty times in a row, and the probe reported
       * `false (want true)` for a menu it had already opened once. An `?.` on the thing you are
       * retrying is a retry that cannot see its own precondition has lapsed.
       *
       * So the test asks for Edit and **puts the menu back when it is not there**, which makes the
       * two waits the same shape: each one drives whatever is missing rather than assuming the
       * last one still holds. `menuSeen` above is what separated these two cases in the report and
       * is why this was findable at all.
       */
      let reopened = 0;
      const opened = await LIVE.until(() => {
        dialogsClosed += LIVE.closeDialogs();
        if (made[0].sheet?.rendered) return true;
        const li = rowNow();
        const edit = li?.querySelector('[data-action="editSlate"]');
        if (edit) edit.click();
        else if (li) {
          reopened++;
          li.querySelector('[data-action="rowMenu"]')?.click();
        }
        return false;
      }, { tries: 80, gap: 75 });
      /*
       * **And if it still did not open, the probe does it itself and reports what happened.**
       *
       * Three rows of `false (want true)` is the report this probe gave for a fortnight and it
       * names nothing. Opening the sheet the way the handler does separates *the click never
       * reached it* from *this sheet cannot render* -- and the second is a real bug the step editor
       * has had before, which took every caller of that partial down with it.
       */
      let editSaid = "opened";
      if (!made[0].sheet?.rendered) {
        try {
          await made[0].sheet.render({ force: true });
          editSaid = await LIVE.drawn(() => made[0].sheet?.rendered)
            ? "the click never reached it" : "the sheet would not render";
        } catch (err) {
          editSaid = String(err?.message ?? err).slice(0, 90);
        }
      }
      const slateSheet = (made[0].sheet?.rendered ?? false) && menued && opened;
      const fields = made[0].sheet?.element
        ? [...made[0].sheet.element.querySelectorAll("[name]")].map(i => i.name)
        : [];
      /*
       * **And a card's own config sheet, which was broken by the same line.** The step editor is
       * one partial shared by a card half, a spell's effect, an NPC's sequence and a piece of
       * ammunition -- that is why it is a partial -- so the timing that could not render took
       * every one of its callers down with it. A spell was the one the table noticed because a
       * spell has nowhere else to be read.
       */
      const anyCard = LIVE.deckOf(hero, "action")?.cards?.contents?.[0];
      let cardSheet = "no card in the deck";
      if (anyCard) {
        try {
          await anyCard.sheet.render({ force: true });
          await LIVE.until(() => anyCard.sheet.rendered);
          cardSheet = anyCard.sheet.rendered ? "opens" : "did not open";
        } catch (err) { cardSheet = String(err?.message ?? err).slice(0, 60); }
        anyCard.sheet?.close();
      }

      made[0].sheet?.close();
      await hero.sheet.close();
      for (const doc of [...made, third]) await doc.delete();
      await hero.update({ "system.spellSlots.base": wasBase });
      return {
        freeBefore, bookedLine, cardSheet,
        heads: heads.filter(h => h.startsWith("Spells")).join(" | ") || "nothing",
        listed: !!prepared && !!booked,
        order,
        priceLine,
        bookDimmed,
        label,
        nowPrepared,
        huge,
        slateSheet, rowSeen, menuSeen, dialogsClosed, reopened, editSaid,
        canEditPrepared: fields.includes("system.prepared"),
        canEditStrength: fields.includes("system.strength")
      };
    });
    return [
      /* The section is on the tab, and its heading carries the budget rather than making a caster
       * add the column up. */
      ["the sheet has a Spells block", /^Spells/.test(out.heads), true],
      ["and the heading says the slot budget", /of \d+ slots/.test(out.heads), true],
      ["both a prepared spell and a booked one are listed", out.listed, true],
      ["and the prepared one comes first", out.order,
        "Probe Spell Prepared,Probe Spell Booked"],
      /* What the cast costs, which is the half a player cannot get from the name. */
      /*
       * Two costs, printed as two: slots are paid once to keep it in your head, and the cast price
       * every time it is cast. **The preparation is part of that second one** since the ruling of
       * 2026-11-24, which is why no row says *nothing* any more -- a spell that prints no price
       * still costs the spell, and that was the whole point of the ruling.
       */
      ["and the row says what each cast takes", /Each cast: 2 Health/.test(out.priceLine), true],
      ["and what it costs to keep in your head", /1 slot while prepared/.test(out.priceLine), true],
      ["and that a cast spends the preparation",
        /the preparation . back on a long rest/.test(out.priceLine), true],
      ["and a spell with no price still costs the spell",
        /Each cast: the preparation/.test(out.bookedLine), true],
      ["and the book is dimmed rather than hidden", out.bookDimmed, true],
      /* The button that did not exist: `prepared` had no surface anywhere in the game. */
      /* And there really was room for it, so the refusal below is the budget talking and not
       * every Prepare failing. */
      ["and there is a slot free for it", out.freeBefore > 0, true],
      ["the booked spell offers Prepare", out.label, "Prepare"],
      ["and clicking it puts the spell in the caster's head", out.nowPrepared, true],
      ["but a spell past the budget is refused", out.huge, false],
      /* And *cannot be viewed or edited*, answered by opening the thing that edits it. */
      /* The two halves first, so a failure below has already been narrowed: a row that was never
       * on the sheet is a different fault from a menu that never opened over it. */
      ["the row the menu hangs off is on the sheet", out.rowSeen, true],
      ["and Edit is under its dots", out.menuSeen, true],
      ["and no dialog was holding the sheet inert", out.dialogsClosed, 0],
      ["a row's menu opens the slate sheet", out.slateSheet, true],
      /* And the reason, in the probe's own words, for the one failure this row has ever had. */
      ["and nothing had to be worked around to open it", out.editSaid, "opened"],
      ["and that sheet can edit what is prepared", out.canEditPrepared, true],
      ["and the spell's strength", out.canEditStrength, true],
      /* The same partial, the same line, every other caller of it. */
      ["and a card's own config sheet opens too", out.cardSheet, "opens"]
    ];
  });

  await probe("the cards an actor has, read off the sheet", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      await hero.sheet.render(true);
      await LIVE.drawn('[data-action="switchTab"][data-tab="deck"]', hero.sheet);
      const tab = hero.sheet.element?.querySelector('[data-action="switchTab"][data-tab="deck"]');
      const offered = tab ? "yes" : "no";
      await LIVE.clicked(tab,
        () => (hero.sheet.element?.querySelectorAll(".cr-cardlist__row").length ?? 0) > 0);
      const root = hero.sheet.element;
      const rows = root?.querySelectorAll(".cr-cardlist__row").length ?? 0;
      const heads = [...(root?.querySelectorAll("h3") ?? [])].map(h => h.textContent.trim());
      await hero.sheet.close();
      return [
        ["the sheet offers a deck tab", offered, "yes"],
        ["and it lists the cards rather than counting them", rows > 0, true],
        ["and both decks are on it",
          ["Action deck", "Skill deck"].filter(h => heads.includes(h)).join(", "),
          "Action deck, Skill deck"]
      ];
    });
  });

  /*
   * **And the parenthesis that said nothing, asked of a browser rather than of the source.**
   * The suite already checks it is gone from the source; this asks whether a Move whose number
   * was cut still explains itself on the card, which is what replaced it.
   */
  await probe("what a Move prints when something is taking squares off it", async () => {
    return page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { hero } = LIVE;
      const was = (hero.system.conditions ?? []).map(c => ({ ...c }));
      await hero.update({ "system.conditions": [{ key: "slowed", duration: 2, creatorId: "" }] });
      const asPlayed = hero.system.moveAsPlayed(3);
      const tray = game.cardrpg.openTray(hero);
      await tray.render({ force: true });
      await LIVE.drawn(".cardrpg.cr-hud");
      const onScreen = document.querySelector(".cardrpg.cr-hud")?.textContent ?? "";
      await hero.update({ "system.conditions": was });
      for (const t of CardRPGTray.openTrays) await t.close();
      return [
        ["Slowed takes a Move 3 down to", asPlayed.played, 1],
        ["and says what took the squares", asPlayed.why.length > 0, true],
        ["and nothing on the screen prints the parenthesis that said nothing",
          onScreen.includes("(was"), false]
      ];
    });
  });

  await probe("a tattoo mage casts with both hands full and through Silenced", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const before = [...(hero.system.nodes ?? [])];
      const wasConditions = (hero.system.conditions ?? []).map(c => ({ ...c }));
      const silence = [{ key: "silenced", duration: 2, creatorId: "" }];
      const [icon] = LIVE.CARDRPG.conditions.silenced.blocks;

      await hero.update({ "system.nodes": ["root"], "system.conditions": silence });
      const plainExempt = hero.system.exemptFrom.has("silenced");
      const plainBlocked = hero.system.blockedIcons.has(icon);

      /* The school. `mind.tattoo` grants a feature and the two flags, and asks no question. */
      await hero.update({ "system.nodes": ["root", "mind.tattoo"] });
      const mageFree = hero.system.castsFreehanded;
      const mageExempt = hero.system.exemptFrom.has("silenced");
      const mageBlocked = hero.system.blockedIcons.has(icon);
      /* Exempt is not dispelled: it is still on them, and still ticking. */
      const stillOn = hero.system.activeConditions.some(c => c.key === "silenced");

      /* And the Half-mage, whose Tactic promises the hand and claims nothing about speech. */
      await hero.update({ "system.nodes": ["root", "shade.half-mage"] });
      const halfFree = hero.system.castsFreehanded;
      const halfBlocked = hero.system.blockedIcons.has(icon);

      await hero.update({ "system.nodes": before, "system.conditions": wasConditions });

      return [
        ["a character with neither node is not exempt from Silenced", plainExempt, false],
        ["and Silenced blocks their magic", plainBlocked, true],
        ["Tattoo Magic casts with both hands full", mageFree, true],
        ["and is exempt from Silenced", mageExempt, true],
        ["so Silenced blocks nothing of theirs", mageBlocked, false],
        ["while still being on them, because exempt is not dispelled", stillOn, true],
        ["the Half-mage casts with both hands full too", halfFree, true],
        ["and Silenced still stops them, which is the half their Tactic never claimed",
          halfBlocked, true]
      ];
    });
  });

  await probe("a character is given what their nodes promised", async () => {
    return page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const { hero } = LIVE;
      const before = [...(hero.system.nodes ?? [])];

      /* A node that grants a feature and one that grants gear, and neither asks a question. */
      const quiet = id => {
        const g = graph.GRAPH.get(id)?.grants ?? {};
        return !g.choose && !g.expertise && !g.prune;
      };
      const giving = [...graph.GRAPH.keys()].filter(id => {
        const g = graph.GRAPH.get(id)?.grants ?? {};
        return quiet(id) && (g.feature || (g.item ?? []).length);
      }).slice(0, 3);

      await hero.update({ "system.nodes": ["root", ...giving] });
      /* Nothing arrived, which is the state every character made before today is in. */
      const owed = new Set(giving.flatMap(id => {
        const g = graph.GRAPH.get(id).grants;
        return [g.feature, ...[g.item ?? []].flat()].filter(Boolean);
      }));
      for (const item of hero.items.filter(i => owed.has(i.name))) await item.delete();
      const started = hero.items.filter(i => owed.has(i.name)).length;

      const first = await graph.repairCharacter(hero);
      const after = hero.items.filter(i => owed.has(i.name)).length;
      /* And again, which is what makes it safe on a button rather than in a release note. */
      const second = await graph.repairCharacter(hero);
      const stillAfter = hero.items.filter(i => owed.has(i.name)).length;

      await hero.update({ "system.nodes": before });

      return [
        ["the nodes were owned and had handed over nothing", started, 0],
        ["the repair hands over every one of them", after, owed.size],
        ["and names them", first.items.length, owed.size],
        ["a second run finds them rather than making a second set", stillAfter, owed.size],
        ["and reports nothing to do", second.changed, 0],
        ["an NPC is refused rather than half-repaired",
          await graph.repairCharacter(game.actors.find(a => a.type === "npc")), null]
      ];
    });
  });

  await probe("a monster attacks from its HUD", async () => {
    const opened = await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      /*
       * **Named, not "whichever NPC is first".**  [FIXED 2026-11-15]
       *
       * It was `find(a => a.type === "npc")`, which was unambiguous while the starter world held
       * the goblin line and nothing else. The creature-passives probe above now builds a Grey
       * Assassin and a Smash Beetle into the world, so *the first NPC* became whatever the
       * collection happened to hand back -- and a Smash Beetle swings a Tail Club, which the
       * weapon assertion below did not recognise. One row in three failed, intermittently, in a
       * probe about something else entirely.
       *
       * A probe that needs a particular creature should say which. The fallback is the old
       * behaviour, for a world that somehow has no goblin in it.
       */
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      globalThis.LIVE.beast = beast;
      /* A target, which is the one thing the click does not supply. The hero is standing in for
       * whoever the goblin would be swinging at. */
      const doc = (await LIVE.hero.getTokenDocument({ x: 1200, y: 1200 })).toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [doc]);
      globalThis.LIVE.mark = placed;
      /*
       * **Wait for the token to exist on the canvas, not just in the database.** A placeable is
       * drawn a tick after its document is created, and a probe that ran straight after another
       * one that deleted tokens found `placed.object` undefined -- so the target was never set
       * and the attack correctly refused for want of one. The failure looked like a broken
       * button and was a race in the probe.
       */
      for (let i = 0; i < 50 && !placed.object; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      placed.object?.setTarget(true, { releaseOthers: true });
      await LIVE.hero.update({ "system.health.value": LIVE.hero.system.health.max });
      game.cardrpg.openTray(beast);
      /*
       * **How much this creature had already said.**  [FIXED 2026-11-28]
       *
       * The signal below was *has the beast ever spoken*, which is true of a creature that spoke
       * in an earlier probe about something else -- and then the loop never clicks, `said` is the
       * stale card, and all three rows fail. That is not hypothetical: the Dazed probe applies a
       * condition to a creature, `resolveCondition` posts the card **spoken by whoever applied
       * it**, and so the goblin had already talked by the time this ran. Two full runs failed here
       * on a probe four hundred lines away.
       *
       * A baseline makes the signal *this probe's* message rather than any message. It is the
       * same correction the creature-name comment above makes: a probe that depends on the state
       * of the world has to say which state.
       */
      globalThis.LIVE.beastSaid = [...game.messages]
        .filter(m => m.speaker?.actor === beast.id).length;
      return { health: LIVE.hero.system.health.value, targets: game.user.targets.size };
    });
    await page.waitForSelector(".cr-npc__strike", { timeout: 20000 });
    /*
     * **Pressed until it answers, because the HUD redraws under the cursor.**
     *
     * The tray re-renders on \`updateActor\`, \`updateCard\` and half a dozen other hooks, and this
     * probe sets the hero's health two lines above -- so the button can be detached between the
     * wait and the click, and a click into a node that is no longer in the document is a click
     * that resolves and does nothing. The first version of this failed about one run in four,
     * which is worse than failing every time: it reads as a flaky feature rather than a flaky
     * probe.
     *
     * So the click is the thing retried and the monster SPEAKING **once more than it already
     * had** is the signal. A Miss is a real outcome -- no damage, but a chat card all the same --
     * so health is the wrong thing to wait on and the message is the right one.
     */
    const spoke = () => page.evaluate(() =>
      [...game.messages].filter(m => m.speaker?.actor === LIVE.beast.id).length
        > LIVE.beastSaid);
    for (let i = 0; i < 4 && !(await spoke()); i++) {
      await page.click(".cr-npc__strike", { force: true }).catch(() => {});
      await page.waitForFunction(() =>
        [...game.messages].filter(m => m.speaker?.actor === LIVE.beast.id).length
          > LIVE.beastSaid,
      null, { timeout: 5000 }).catch(() => {});
    }
    /*
     * **This probe was the one in its family still undiagnosed.**  **[CLOSED 2026-12-12]** The
     * finding is in the rows below: the attack was said, and something said after it was read
     * instead.
     *
     * It failed three rows in one full run and passed five of five alone, twice. Everything that
     * can be hardened has been: the creature is named, the target is placed and waited for, the
     * baseline is this probe's own, and the click is retried four times over twenty seconds. A
     * failure after all that is not a race in the clicking -- so the two rows below record **which
     * half** broke, because the next failure is the only thing that can tell them apart: a monster
     * with no target refuses silently, and a monster with a target that still says nothing is a
     * different fault entirely.
     */
    const state = await page.evaluate(() => ({
      answered: [...game.messages].filter(m => m.speaker?.actor === LIVE.beast.id).length
        > LIVE.beastSaid,
      targets: game.user.targets.size
    }));

    await page.evaluate(s => {
      globalThis.LIVE.lastTargets = s.targets;
      globalThis.LIVE.lastAnswered = s.answered;
    }, state);

    const rows = await page.evaluate(async () => {
      const { hero } = LIVE;
      /*
       * **This probe's messages, not the creature's latest.**  **[FOUND 2026-12-12]**
       *
       * The failure the rows above were left to catch arrived: target held, click answered, and
       * the LAST thing the goblin said named the hero and carried neither a fate card nor a
       * weapon. Something posted after the attack under the goblin's name -- a reaction answering
       * it, most likely, now that every card has one -- and reading only the latest message read
       * that instead of the attack. So the attack card is looked for among everything the goblin
       * said since the baseline, and if none of it drew fate the whole lot is what gets reported.
       */
      const spoken = [...game.messages].filter(m => m.speaker?.actor === LIVE.beast.id)
        .slice(LIVE.beastSaid).map(m => m.content ?? "");
      const said = spoken.find(content => /Fate/.test(content)) ?? spoken.join("\n");
      LIVE.mark.object?.setTarget(false);
      await LIVE.mark.delete();
      await hero.update({ "system.health.value": hero.system.health.max });
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      game.cardrpg.openTray(hero);
      return [
        /* A Miss is a real outcome, so what is asserted is that the attack RESOLVED: a fate card
         * was drawn against a target, and the card says which weapon swung. */
        ["the monster still had its target", LIVE.lastTargets, 1],
        ["and answered the click", LIVE.lastAnswered, true],
        ["the monster's attack resolves", /Fate/.test(said), true],
        /*
         * **Asked of the creature's own gear** rather than a hand-written list of weapon names.
         * The list was the half that went stale: it had seven names in it, and the roster is
         * seventy-five creatures carrying rather more than seven weapons between them.
         */
        ["naming the weapon it swung",
          LIVE.beast.items.filter(i => i.type === "item" && i.system.equipped)
            .some(i => said.includes(i.name)), true],
        /*
         * **And it is resolved against the figure that was marked**, which the card names in a
         * row of its own. Not *the hero lost health*: the starter Warrior wears Leather Armor,
         * a goblin spear is 3, and a fate card of -2 leaves nothing to get through. Zero damage
         * is the armour doing its job, and an assertion that reads it as a failure is an
         * assertion about the dice.
         */
        ["and it resolves against the figure that was marked",
          said.includes(hero.name), true]
      ];
    });
    rows.unshift(["the hero started at full health", opened.health, 12],
      ["and was the one targeted", opened.targets, 1]);
    return rows;
  });

  /*
   * **One hand at a time, and a button to say which.**  [BUILT 2026-11-14]
   *
   * Out of combat the window drew both: the action hand laid across the scene, the skill hand
   * under it, and a deck in the corner that was always the action one. Two hands on the screen is
   * two hands to read and only one of them could be played.
   *
   * The mode picks the side and the toggle overrules it, so the probe presses it: out of a fight
   * it must open on the skill deck, the button must turn it to the action deck, and the pin must
   * hold -- a check called in the middle of a fight is the whole reason the override exists.
   */
  await probe("the two decks", async () => {
    await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      /* No combat running and nothing pinned, so the mode picks the skill side by itself. */
      for (const c of [...game.combats]) await c.delete();
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = null;
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__decks--action", { timeout: 20000 });
    const read = () => page.evaluate(() => {
      const corner = document.querySelector(".cr-pile--action .cr-pile__label")?.textContent ?? "";
      return {
        corner: corner.trim(),
        hands: document.querySelectorAll(".cr-hud__hand").length,
        scenes: document.querySelectorAll(".cr-scene").length,
        flip: document.querySelector(".cr-pile__flip")?.textContent?.trim() ?? ""
      };
    });
    const scene = await read();
    await page.click(".cr-pile__flip");
    await page.waitForFunction(() =>
      document.querySelector(".cr-pile--action .cr-pile__label")?.textContent?.includes("Action"),
    null, { timeout: 20000 }).catch(() => {});
    const combatSide = await read();
    await page.click(".cr-pile__flip").catch(() => {});
    return [
      ["out of a fight the corner is the skill deck", scene.corner, "Skill deck"],
      ["and the skill hand is the one on the screen", `${scene.scenes}/${scene.hands}`, "1/0"],
      ["the button offers the other deck", scene.flip, "Action deck"],
      ["pressing it turns the window over", combatSide.corner, "Action deck"],
      ["and only one hand is ever drawn",
        combatSide.scenes + combatSide.hands <= 1, true],
      ["the button now offers the way back", combatSide.flip, "Skill deck"]
    ];
  });

  /*
   * **A condition card is a card, not a window.**  [FIXED 2026-11-14]
   *
   * \`.cr-card--passive\` set \`opacity: 0.7\` on the card, which takes the card's own BACKGROUND
   * with it -- so an open Conditions pile laid a 70% card over the tray and three sentences
   * showed through each other, none of them readable. The rule was saying *you cannot pick this
   * up*; what it did was make the card transparent.
   *
   * Measured where it was wrong: the card's computed opacity, and the ground actually painted
   * behind its text. A card you can see the tray through has neither.
   */
  await probe("a passive card is opaque", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    /* Burdened arrives from carried weight, so the pile has something in it to look at. */
    await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const tray = CardRPGTray.openTrays[0];
      tray.openPiles = new Set(["conditions"]);
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__spread .cr-card", { timeout: 20000 });
    return page.evaluate(() => {
      const card = document.querySelector(".cr-hud__spread .cr-card");
      const css = getComputedStyle(card);
      const name = card.querySelector(".cr-card__name");
      /*
       * **And the dark cards, measured rather than looked at.** A Compulsion's whole face is one
       * note and \`.cr-note\` is painted in \`--cardrpg-dim\`, a dark warm grey that is right on
       * paper and invisible on oxblood. The contrast of the text against the ground it is
       * actually laid on is the only honest test of that.
       */
      const luminance = rgb => {
        const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => {
        const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };
      const harm = [...document.querySelectorAll(".cr-card--harm")];
      const worst = Math.min(99, ...harm.flatMap(card => {
        const ground = getComputedStyle(card).backgroundColor;
        return [...card.querySelectorAll(".cr-note, .cr-card__name")]
          .map(el => ratio(getComputedStyle(el).color, ground));
      }));

      return [
        ["the card itself is fully opaque", Number(css.opacity), 1],
        ["and every word on a dark card clears 4.5:1",
          harm.length ? Math.round(worst * 10) / 10 >= 4.5 : "no dark card on screen", true],
        ["its ground is painted rather than let through",
          css.backgroundColor !== "rgba(0, 0, 0, 0)", true],
        ["and its text carries a halo against the picture",
          /\d/.test(getComputedStyle(name).textShadow ?? ""), true]
      ];
    });
  });

  /*
   * **The face carries the short register and the tooltip carries the long one.**
   *
   * *Shield Up* printed "Defend (Block applies to every attack until your next turn)" across its
   * own picture, and *Strike* printed "Move 0 (was 1)" -- a number with its cause cut off. Both
   * are measurements rather than opinions: nothing on a face is a sentence, and the sentence is
   * reachable from the thing it explains.
   */
  await probe("a card face stays short", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__hand .cr-half", { timeout: 20000 });
    return page.evaluate(() => {
      const halves = [...document.querySelectorAll(".cr-hud__hand .cr-half")];
      const faces = halves.map(h => h.querySelector(".cr-half__play, span:not(.cr-half__marker)"))
        .filter(Boolean);
      const longest = Math.max(0, ...faces.map(f => (f.textContent ?? "").trim().length));
      const parenthesised = faces.filter(f => /\(was \d/.test(f.textContent ?? "")).length;
      /*
       * **Counted in LINES, not in pixels.** The first version of this measured the half's own
       * box, which is laid out by `flex: 2 1 0` and is the same height whatever is written in it
       * -- so it reported five wrapped halves on a hand where nothing wrapped at all. What the
       * complaint was about is text running to a paragraph, and that is the text's own height
       * over its line height.
       */
      const lines = f => {
        const css = getComputedStyle(f);
        const lh = parseFloat(css.lineHeight) || parseFloat(css.fontSize) * 1.2;
        return Math.round(f.getBoundingClientRect().height / lh);
      };
      const tallest = Math.max(0, ...faces.map(lines));
      return [
        ["no half prints the parenthesis that said nothing", parenthesised, 0],
        ["and none of them runs on", longest <= 48, true],
        ["so none wraps past two lines", tallest <= 2, true]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Ground phase 3: what it costs to cross, and what is waiting in it.**
   *
   * Difficult ground is handed to Foundry's own `modifyMovementCost`, whose `difficulties` are
   * per-action multipliers -- so the RULER charges double and nothing else does. That is the
   * honest limit of it: *movement is a sentence the table applies*, and no part of this system
   * spends a Move for anybody. What changed is that the number is on the screen during the drag.
   *
   * A trap is the opposite shape: it springs once, takes what it carries, and the square is clear.
   * *Set* both slows and springs, which is why the arrival hook imposes before it springs -- a
   * trap that went off first would be a trap that never slowed anybody.
   */
  await probe("what a square costs to cross, and what is waiting in it", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      /* No combat is needed and none is touched: nothing here is about a turn, and a probe that
       * tidied away somebody else's fight would be the reason three later ones failed. */
      await g.clearGround(scene);
      const grid = canvas.grid.size;

      /* A GM draws a bog and ticks it difficult. */
      const [bog] = await scene.createEmbeddedDocuments("Region", [{
        name: "A bog", shapes: [{ type: "rectangle", x: 1200, y: 1200, width: 400, height: 400 }]
      }]);
      await g.setGround(bog, { effects: ["difficult"] });
      await new Promise(r => setTimeout(r, 500));
      const cost = bog.behaviors.find(b => b.getFlag("cardrpg", "crossing"));
      const walk = cost?.system?.difficulties?.walk ?? 0;

      /* Ticking impassable as well takes the larger of the two. */
      await g.setGround(bog, { effects: ["difficult", "impassable"] });
      await new Promise(r => setTimeout(r, 500));
      const worse = bog.behaviors.find(b => b.getFlag("cardrpg", "crossing"))
        ?.system?.difficulties?.walk ?? 0;

      /* And unticking everything takes the behaviour off again. */
      await g.setGround(bog, { effects: [] });
      await new Promise(r => setTimeout(r, 500));
      const left = bog.behaviors.filter(b => b.getFlag("cardrpg", "crossing")).length;
      await bog.delete();

      /*
       * A trap, sprung. Called where the arrival hook calls it rather than through a token drag.
       * When this was written, a programmatic `token.update({x, y})` did not reach `onArrival` in
       * this harness. **[SETTLED 2026-12-12]** It was the hook: it read the placeable, which lags
       * a move (fixed 2026-11-16). *Trade Places* now drives two arrivals end to end through a
       * scene update and watches both traps spring. This probe keeps the direct call because what
       * it measures is what springing does, not how a move reaches it.
       */
      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await npc.getTokenDocument({ x: 1000, y: 1600 })).toObject()]);
      const victim = tok.actor;
      const was = victim.system.health.value;
      const centre = tok.object?.center ?? { x: tok.x + grid / 2, y: tok.y + grid / 2 };
      await g.layGround(scene, {
        shape: "adjacent", effects: ["trap"], damage: 3, condition: "slowed",
        origin: centre, radius: 0, until: null, by: "The Trapmaker"
      });
      const armed = g.zonesOn(scene).length;

      /* The ground takes hold first, then the trap goes off: *Set* both slows and springs, and
       * springing is what deletes the zone.
       *
       * **Through the resolver, because springing is a saving throw now.**  [MOVED 2026-12-01]
       * `g.springTraps` was this file's own entry point into the ground layer; a trap makes a save
       * with Agility or Shadow, and a save needs the passive scores and the fate deck. */
      await g.imposeGround(victim);
      const slowed = (tok.actor.system.conditions ?? []).some(c => c.key === "slowed");
      const said = [...game.messages].map(m => m.id);
      /*
       * **This zone names a condition, so it speaks for itself and draws nothing.**
       * **[CHANGED 2026-12-03]**
       *
       * It is *Set*'s shape -- a trap that slows -- and the trap deck answers for the traps nobody
       * answered for. These rows used to measure a draw here; the drawing case is the *Spoil the
       * Ground* zone below, which names no condition, and that is the one the deck was written
       * for.
       */
      await victim.update({ "system.conditions": [] });
      const trapDeck = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent") === "trap-deck");
      const trapPile = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent")
        === "trap-discard");
      /*
       * **Counted the way the engine counts, which is not `cards.size`.**  **[MEASURED 2026-12-03]**
       *
       * A draw leaves the card in the deck document with `drawn: true` and puts a copy in the
       * discard, so the deck's `size` is 12 before and 12 after -- the first draft of this row read
       * `size` and called a working draw a failure (`deck 12->12 pile 0->1 drawn 1`). That is
       * precisely why `available()` exists in `stacks.mjs` and why `drawTrapEffect` reshuffles on
       * `available(deck).length` rather than on the size: the size never falls.
       */
      const inDeck = trapDeck?.cards.filter(c => !c.drawn).length ?? 0;
      const inPile = trapPile?.cards.size ?? 0;
      await LIVE.springTraps(victim, centre);
      const after = tok.actor.system.health.value;
      /* Nothing left the deck and nothing reached the discard: the zone's own rule is the card. */
      const spoke = (trapDeck?.cards.filter(c => !c.drawn).length ?? 0) === inDeck
        && (trapPile?.cards.size ?? 0) === inPile;
      const line = [...game.messages].reverse()
        .find(m => !said.includes(m.id))?.content ?? "";
      const stillArmed = g.zonesOn(scene).length;
      const twice = await LIVE.springTraps(victim, centre);

      /*
       * **And a trap that says it stays.**  [BUILT 2026-12-01] *Spoil the Ground* is *a trap now,
       * and stays one*, which the engine could not say until `once` existed -- so this lays one and
       * springs it twice. Both springs are real: what is asserted is that the zone is still there
       * afterwards, not what either save did.
       */
      const [tok2] = await scene.createEmbeddedDocuments("Token",
        [(await npc.getTokenDocument({ x: 1200, y: 1600 })).toObject()]);
      const centre2 = tok2.object?.center ?? { x: tok2.x + grid / 2, y: tok2.y + grid / 2 };
      await g.layGround(scene, {
        shape: "adjacent", effects: ["trap"], damage: 1, origin: centre2, radius: 0,
        by: "The Spoiler", once: false
      });
      const armedAgain = g.zonesOn(scene).length;
      /*
       * **And this is the trap the deck was written for**, which is why the drawing rows live
       * here: *Spoil the Ground* names no condition at all -- *one square within reach is a trap
       * now, and stays one* says nothing about what is in it -- so the face is the only thing at
       * the table that can answer *what was that*.
       *
       * Conditions cleared first, and that is not tidying: `gained` has to be a difference, or the
       * one face whose condition the figure already had would read as nothing arriving.
       */
      await tok2.actor.update({ "system.conditions": [] });
      const heldToo = new Set((tok2.actor.system.conditions ?? []).map(c => c.key));
      const deckBefore = trapDeck?.cards.filter(c => !c.drawn).length ?? 0;
      const pileBefore = trapPile?.cards.size ?? 0;
      const saidToo = [...game.messages].map(m => m.id);
      await LIVE.springTraps(tok2.actor, centre2);
      const afterFirst = g.zonesOn(scene).length;
      /* **This row needs the world's trap deck, which the starter-content probe builds.** Run with
       * `--only` on this probe alone it reads `avail 0->none`, because there is no deck to draw
       * from -- the one run-order dependency in this file, and the reason the full suite is what a
       * trap claim is read off. */
      const drew = (trapDeck?.cards.filter(c => !c.drawn).length ?? 0) === deckBefore - 1
        && (trapPile?.cards.size ?? 0) === pileBefore + 1;
      /* The card that moved, which is the top of the discard: `moveRandom` puts it there. */
      const face = trapPile?.cards.contents.at(-1) ?? null;
      const lineToo = [...game.messages].reverse()
        .find(m => !saidToo.includes(m.id))?.content ?? "";
      const gained = (tok2.actor.system.conditions ?? []).map(c => c.key)
        .filter(k => !heldToo.has(k));
      /*
       * **What the save did, read off the line the table reads.** The three outcomes print three
       * different sentences, and the face's teeth are allowed to land in exactly one of them --
       * the rule this probe exists to hold, since no offline pin can watch a condition arrive
       * because of a card drawn at random.
       */
      const caught = !/is clear of it|half of it/.test(lineToo);
      const wanted = caught && face?.system.effect?.condition
        ? [face.system.effect.condition] : [];
      const sprungTwice = (await LIVE.springTraps(tok2.actor, centre2)).length;
      await tok2.actor.update({ "system.conditions": [] });
      await tok2.delete();

      await tok.update({ "system.health.value": was }).catch(() => {});
      await tok.delete();
      await g.clearGround(scene);
      /* It made a token and a region on a live board, so it puts the board back: anything it
       * selected released, anything it opened shut. Run before the rest of this file, it cost
       * three later probes their monster. */
      canvas.tokens?.releaseAll?.();
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      return [
        ["a bog charges the ruler double", walk, LIVE.CARDRPG.groundCost.difficult],
        ["and impassable charges the most the ruler allows", worse,
          LIVE.CARDRPG.groundCost.impassable],
        ["unticking it takes the cost off again", left, 0],
        ["a trap is armed", armed, 1],
        ["the ground slows them before it springs", slowed, true],
        /*
         * **What it costs is a saving throw, so the row is the band and not the number.**
         * **[CHANGED 2026-12-01]** This read *springing it costs what it carries: 3*, which was
         * true of a trap that could not be resisted. A trap is answered with Agility or Shadow
         * now, so the damage is 3 on a fail, 1 on a Partial (half, rounded down) and 0 on a save
         * -- and which of those happens is a fate draw. All three are correct outcomes; what must
         * hold is that it is one of them.
         */
        ["springing it costs what it carries, or less", [0, 1, 3].includes(was - after), true],
        /* And the line says which approach answered, which is the half a player reads. */
        /* **Lower-case now, and the figure's name in front of it.**  **[CHANGED 2026-12-04]** The
         * line is written per figure, because a burst may hold several: *Alice resists with
         * Agility 5* rather than *Resists with Agility 5*. The row the sentence belongs to is the
         * one that moved, so this is where it is noticed. */
        ["and the line names the approach that answered",
          /resists with (Agility|Shadow)/.test(line) ? "yes" : "no", "yes"],
        /*
         * **A trap that says what it does draws nothing**, which is the deck's own rule: this zone
         * slows, somebody wrote that it slows, and two things speaking for one trap is how a cloud
         * of gas ends up taking a sword.
         */
        ["a trap that names a condition draws no face", spoke, true],
        ["and the square is clear afterwards", stillArmed, 0],
        ["so there is nothing left to spring twice", twice.length, 0],
        /* The other kind: *Spoil the Ground* says a square stays a trap, and now it can. */
        ["a trap that says it stays is armed", armedAgain, 1],
        ["and is still armed after it springs", afterFirst, 1],
        ["and springs again for the next figure", sprungTwice, 1],
        /* And a trap nobody answered for plays a card, which is what the deck is for. */
        ["a trap with no rule of its own takes one face out of the deck", drew, true],
        ["and the line reads the face out", face ? lineToo.includes(face.name) : "no card", true],
        ["and the card is face up", face?.face, 0],
        /*
         * **The face's condition landed exactly when the line says it caught him.** Both sides in
         * one row: nothing on a save or a Partial, the face's own condition on a failure -- and
         * `gained` is a difference rather than a presence, so a face repeating a condition the
         * figure already had cannot pass by accident.
         */
        ["and its teeth land only when it catches him", gained.join(","), wanted.join(",")]
      ];
    });
  });

  /*
   * **A trap out of a belt pouch.**  **[BUILT 2026-12-03]**
   *
   * Placing one was the Trapmaker's alone, and the engine's reason was narrower than the design's:
   * a step could carry a `ground` block and only a **card** was ever read for one. So the
   * **Caltrops** printed *the area is difficult ground for the fight* at twelve gold and did
   * nothing at all, for as long as they have existed.
   *
   * What this watches is the part no offline pin can see: that a row with no verb and no target
   * reaches `layStepGround`, that what it writes lands on the **square** rather than on the hand
   * that set it down, and that `once: false` survives the trip -- which it did not before today,
   * because the tray never passed it.
   */
  await probe("a trap out of a belt pouch", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const trig = await import("/systems/cardrpg/module/triggers.mjs");
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!beast) return { missing: "no npc in the world" };

      await g.clearGround(scene);
      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await beast.getTokenDocument({ x: 2000, y: 1000 })).toObject()]);  // on the board: the scene is 3840x1920 [2026-12-12]
      const setter = tok.actor;
      await setter.update({ "system.conditions": [] });

      /* The jar itself, equipped: `slateCounts` wants an item in a slot before it does anything. */
      const def = ITEMS.find(i => i.name === "Choke Jar");
      if (!def) return { missing: "no Choke Jar in the content" };
      const [jar] = await setter.createEmbeddedDocuments("Item", [slateData({ ...def }, "item")]);
      await jar.update({ "system.equipped": true, "system.equippedTo": "belt" });
      await new Promise(r => setTimeout(r, 300));

      const before = g.zonesOn(scene).length;
      const fired = await trig.runTriggers(setter, jar, "use");
      await new Promise(r => setTimeout(r, 400));
      const zones = g.zonesOn(scene);
      const laid = zones.length - before;
      const ground = zones.at(-1)?.region?.getFlag?.("cardrpg", "ground")
        ?? zones.at(-1)?.ground ?? null;

      /*
       * **The gas is the square's and not the setter's**, which is the whole of why the clause
       * returns rather than falling through: `landOn` defaults to the bearer, so a fall-through
       * would poison the hand that put the jar down.
       */
      const setterConditions = (setter.system.conditions ?? []).map(c => c.key).join(",") || "none";

      /*
       * **One square to tread on.**  **[CHANGED 2026-12-04]** This probe used to read a
       * three-by-three trigger, because `adjacent` was the only footprint the engine could place.
       * The jar is one square now and the gas is the nine, which is the pair the whole change was
       * for -- so what is measured here is the TRIGGER, and the burst is measured after it springs.
       */
      const rect = zones.at(-1)?.region?.shapes?.[0] ?? null;
      if (!rect) throw new Error("The Choke Jar did not arm a square");
      const triggerSquares = (rect.width / grid) * (rect.height / grid);
      const trapDeck = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent") === "trap-deck");
      const trapPile = game.cards.find(c => c.getFlag("cardrpg", "cardrpgContent")
        === "trap-discard");
      const pileBefore = trapPile?.cards.size ?? 0;
      /* One square off: inside the burst, and not on the trigger square at all. A COPY, because a
       * second token of one linked actor is one figure to the engine -- see `LIVE.copyActor`. */
      const bystander = await LIVE.copyActor(beast, "Probe Bystander");
      const [near] = await scene.createEmbeddedDocuments("Token",
        [(await bystander.getTokenDocument({ x: rect.x + grid, y: rect.y })).toObject()]);
      await bystander.update({ "system.conditions": [] });
      await new Promise(r => setTimeout(r, 250));

      /*
       * **Sprung where the gas is.**  **[FIXED 2026-12-03]** This read `tok.object.center`, which
       * is not where `layStepGround` put the zone when the actor has more than one token on the
       * board -- so the two rows below passed on a trap that never sprang. The point now comes off
       * the region the engine laid, and `armed` is the row that says so out loud.
       */
      const inGas = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      const armed = g.trapsAt(scene, inGas).length;
      const saidJar = [...game.messages].map(m => m.id);
      await LIVE.springTraps(setter, inGas);
      const jarLine = [...game.messages].reverse()
        .find(m => !saidJar.includes(m.id))?.content ?? "";
      const noFace = (trapPile?.cards.size ?? 0) === pileBefore;
      /*
       * **What the going-off left**, which is a second zone rather than the first one lingering:
       * the jar breaks once and the cloud it leaves is ground with its own clock. So the trigger
       * is gone and a nine-square zone of gas is standing where it was.
       */
      const after = g.zonesOn(scene);
      const left = after.at(-1)?.ground ?? null;
      const leftRect = after.at(-1)?.region?.shapes?.[0] ?? null;
      const burstSquares = leftRect
        ? (leftRect.width / grid) * (leftRect.height / grid) : 0;
      const gassed = (bystander.system.conditions ?? []).some(c => c.key === "poisoned");
      await near.delete();
      await bystander.delete();

      await jar.delete();
      await setter.update({ "system.conditions": [] });
      await tok.delete();
      await g.clearGround(scene);
      canvas.tokens?.releaseAll?.();
      void trapDeck;
      return [
        ["using it fires one row", fired, 1],
        ["and lays one zone", laid, 1],
        ["which is a trap", (ground?.effects ?? []).join(","), "trap"],
        ["carrying the jar's own condition", ground?.condition, "poisoned"],
        ["at the jar's own strength", ground?.intensity, 1],
        ["and the jar's damage", ground?.damage, 1],
        ["its trigger is one square", triggerSquares, 1],
        ["and nine squares of gas when it goes off", burstSquares, 9],
        ["which is ground rather than a trap", (left?.effects ?? []).includes("trap"), false],
        ["carrying the gas", left?.condition, "poisoned"],
        /* The one that the fall-through would break. */
        ["the gas is on the square and not on whoever set it", setterConditions, "none"],
        /* And it says what it does, so the deck stays shut. The line is read first, because
         * "nothing drew" is also true of a trap that never sprang -- which is how this probe
         * passed before the point was taken off the zone. */
        ["the gas is a trap the engine can find", armed, 1],
        ["and springing it says so in chat", /walks into/.test(jarLine), true],
        ["springing it draws no face, because the jar says what it is", noFace, true],
        /* And the figure standing a square away, who never touched the trigger, is in the gas. */
        ["and a figure in the burst is poisoned without treading on it", gassed, true]
      ];
    });
  });

  /*
   * **A trap that holds instead of hurting, and the save that answers it.**  **[BUILT 2026-12-03]**
   *
   * `catches` is the third thing a square can do to a figure and the one the other two could not
   * say: `condition` is what the square IS and no save avoids it, `damage` is what the save
   * answers, and this is what the trap does **when the save fails**. A snare written either other
   * way is not a snare -- as the square's condition it closes on everybody who walks past whatever
   * they drew, and as damage it holds nobody.
   *
   * So what this watches is a coincidence of two readings: the condition arrives exactly when the
   * chat line says the figure was caught, and never when it says otherwise. Offline pins can read
   * the clause; only a live fate draw can disagree with it.
   */
  await probe("a snare holds whoever it catches, and only them", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const trig = await import("/systems/cardrpg/module/triggers.mjs");
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!beast) return { missing: "no npc in the world" };

      await g.clearGround(scene);
      /* **On the board.**  **[FIXED 2026-12-12]** This was 2400,2400 on a scene 1920 tall: below
       * the bottom edge. A token can be created there and Foundry refuses to move one there, which
       * is why walking a figure into the puddle failed four ways and was left [OPEN]. */
      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await beast.getTokenDocument({ x: 2400, y: 1200 })).toObject()]);
      const victim = tok.actor;
      const wait = ms => new Promise(r => setTimeout(r, ms));

      const set = async name => {
        const def = ITEMS.find(i => i.name === name);
        const [made] = await victim.createEmbeddedDocuments("Item",
          [slateData({ ...def }, "item")]);
        await made.update({ "system.equipped": true, "system.equippedTo": def.slot });
        await wait(250);
        const fired = await trig.runTriggers(victim, made, "use");
        await wait(350);
        await made.delete();
        return fired;
      };

      /* ---- the snare: no damage, and teeth the save answers ------------------------- */
      await victim.update({ "system.conditions": [] });
      /* Facing north, so the line runs north: `runTriggers` reads the token's own rotation and
       * `squaresFor` lays three squares along it. Set explicitly, because a token the harness made
       * carries whatever rotation it was created with. */
      await tok.update({ rotation: 0 });
      await wait(200);
      const firedSnare = await set("Snare Line");
      const snareZone = g.zonesOn(scene).at(-1);
      const snare = snareZone?.ground ?? null;
      /* Three rects of one square each, in a line, none of them the square the setter stands on. */
      const snareShapes = snareZone?.region?.shapes ?? [];
      const aimed = snareShapes.length === 3
        && snareShapes.every(r => r.width === grid && r.height === grid)
        && new Set(snareShapes.map(r => r.x)).size === 1
        && !snareShapes.some(r => r.y === Math.floor((tok.y + grid / 2) / grid) * grid);
      const health = victim.system.health.value;
      /*
       * **The point comes off the zone, not off the token.**  **[FIXED 2026-12-03]**
       *
       * This probe read `tok.object.center` and sprang the trap there, and the two disagreed:
       * `traps 0 ... pt 2450,1920 rect 2300,2300 300x300`. A linked actor can have more than one
       * token on the board, `layStepGround` lays the zone around whichever `getActiveTokens()`
       * hands it, and the probe had picked a different one -- so `trapsAt` found nothing, no line
       * was printed, and the rows that cared read "no line".
       *
       * Taking the point from the region the engine actually laid makes the two agree by
       * construction. It also removes the quieter half of the fault: three rows in this file read
       * *nothing happened* as a pass, because *the deck did not draw* and *the square is still
       * there* are both true of a trap that never sprang.
       */
      const centreOfZone = zone => {
        const r = zone?.region?.shapes?.[0];
        return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
      };
      const said = [...game.messages].map(m => m.id);
      const inSnare = centreOfZone(g.zonesOn(scene).at(-1));
      const armed = g.trapsAt(scene, inSnare).length;
      await LIVE.springTraps(victim, inSnare);
      await wait(300);
      const line = [...game.messages].reverse()
        .find(m => !said.includes(m.id))?.content ?? "";
      const held = (victim.system.conditions ?? []).some(c => c.key === "grappled");
      /* The line prints one of two sentences, and the condition must agree with whichever. */
      /* **"them", not "him".** The line is written per figure now, because a burst may hold
       * several -- so the sentence the engine prints is *It does not close on them.* and this
       * probe is the thing that noticed the wording move. */
      const caught = /It closes/.test(line);
      const dodged = /It does not close on them/.test(line);
      const lostHealth = health - victim.system.health.value;

      /* ---- the puddle: a square, which no save avoids ------------------------------ */
      await victim.update({ "system.conditions": [] });
      await g.clearGround(scene);
      const firedSkin = await set("Burst Skin");
      const puddle = g.zonesOn(scene).at(-1)?.ground ?? null;
      /*
       * **It is thrown now, so the thrower is dry.**  **[CHANGED 2026-12-04]**
       *
       * This row used to impose the ground on the thrower and assert they were Wet, which was true
       * while every placement landed underfoot. A Burst Skin has a range of 2 and the whole point
       * of throwing it is that the water goes on the fire rather than on you -- so being dry here
       * is the feature, and the probe has to walk somebody into the puddle to find the other half.
       */
      await g.imposeGround(victim);
      await wait(250);
      const dryWhereHeStands = !(victim.system.conditions ?? []).some(c => c.key === "wet");

      /*
       * **Moving the token the ENGINE reads, not the one the probe made.**  **[FIXED 2026-12-04]**
       *
       * `imposeGround` asks `actor.getActiveTokens()[0]`, and a linked actor can have more than one
       * token on the board -- so moving `tok` into the puddle left the engine looking at a token
       * two rooms away and the row read *not wet*. Third fault of the same family today, and the
       * rule it keeps teaching is to ask the question the way the engine asks it.
       */
      /*
       * **A figure walked into the puddle after the fact reads as Wet now.**  **[CLOSED 2026-12-12]**
       *
       * This was [OPEN] for eight days after four attempts. It was never the ground: the probe's
       * token stood at 2400,2400 on a scene 1920 tall, below the map, and Foundry will not move a
       * token onto squares that are not there. The last row below walks the thrower in by a
       * scene update and reads the condition the arrival hook put on them.
       */

      /*
       * **And a figure that walks in is Wet, by a real move.**  **[CLOSED 2026-12-12]** The thrower
       * steps into the puddle's middle square through a scene update, so the condition arrives the
       * way it would at a table: the arrival hook reads the destination and `imposeGround` puts
       * the square's condition on whoever landed there.
       */
      const puddleRect = g.zonesOn(scene).at(-1)?.region?.shapes?.[0];
      let walkedIn = "no puddle";
      if (puddleRect) {
        const into = { x: puddleRect.x + Math.floor(puddleRect.width / grid / 2) * grid,
          y: puddleRect.y + Math.floor(puddleRect.height / grid / 2) * grid };
        const step = [{ _id: tok.id, ...into }];
        const { displacing } = await import("/systems/cardrpg/module/board.mjs");
        await scene.updateEmbeddedDocuments("Token", step, displacing(step));
        const wet = () => (tok.actor.system.conditions ?? []).some(c => c.key === "wet");
        await LIVE.until(wet, { tries: 100 });
        walkedIn = wet() ? "wet" : (tok.x === into.x && tok.y === into.y ? "dry, in the puddle" : "never moved");
      }

      await victim.update({ "system.conditions": [] });
      await tok.delete();
      await g.clearGround(scene);
      canvas.tokens?.releaseAll?.();
      return [
        ["setting a snare fires its row", firedSnare, 1],
        /* The one placement in the catalogue that is aimed rather than centred. */
        ["and lays three squares in a line, none of them his own", aimed, true],
        ["and the zone carries teeth rather than a condition",
          `${snare?.catches || "none"}/${snare?.condition || "none"}`, "grappled/none"],
        ["and no damage at all", snare?.damage, 0],
        ["springing it costs no health", lostHealth, 0],
        /* A trap the probe can find, which is what the point being right means. */
        ["the square is a trap the engine can find", armed, 1],
        ["and the line says one of its two sentences", caught || dodged, true],
        /* The row this probe exists for: the teeth and the line cannot disagree. */
        ["and the figure is held exactly when it closed on him", held, caught],
        /* And the other half of the pair: a square is not a saving throw. */
        ["the burst skin fires its row too", firedSkin, 1],
        ["and lays a square that IS something, with no teeth",
          `${puddle?.condition || "none"}/${puddle?.catches || "none"}`, "wet/none"],
        ["which is not a trap at all", (puddle?.effects ?? []).includes("trap"), false],
        /* Thrown two squares, so the water lands on the fire and not on the thrower -- which is
         * the whole benefit of a range, and the half of the old row that still means something. */
        ["and throwing it leaves the thrower dry", dryWhereHeStands, true],
        ["and walking into it makes them Wet", walkedIn, "wet"]
      ];
    });
  });

  /*
   * **A placement thrown, and the facing is what aims it.**  **[BUILT 2026-12-04]**
   *
   * Every placement landed at the thrower's feet, because the geometry knew one point: the token's
   * own square. So a pot of naphtha went on the floor you were standing on and the price of using
   * one was standing in it.
   *
   * What this watches is the half no offline pin can: that the zone appears **two squares away in
   * the direction the token is pointing**, and that turning the token turns the throw. The offset
   * is arithmetic the suite can read, but *which square a region ends up on* is the canvas's
   * answer and not the content's.
   */
  await probe("caltrops land where they are thrown", async () => {
    return page.evaluate(async () => {
      const { ITEMS } = await import("/systems/cardrpg/module/content.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const trig = await import("/systems/cardrpg/module/triggers.mjs");
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!beast) return { missing: "no npc in the world" };

      await g.clearGround(scene);
      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await beast.getTokenDocument({ x: 2800, y: 1000 })).toObject()]);  // on the board: the scene is 3840x1920 [2026-12-12]
      const thrower = tok.actor;
      const wait = ms => new Promise(r => setTimeout(r, ms));
      await wait(250);
      const feet = tok.object?.center ?? { x: tok.x + grid / 2, y: tok.y + grid / 2 };

      /* The centre of whatever zone the throw laid, which is the answer being measured. */
      const landed = () => {
        const r = g.zonesOn(scene).at(-1)?.region?.shapes?.[0];
        return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
      };
      const throwIt = async (name, rotation) => {
        await g.clearGround(scene);
        await tok.update({ rotation });
        await wait(200);
        const def = ITEMS.find(i => i.name === name);
        const [made] = await thrower.createEmbeddedDocuments("Item",
          [slateData({ ...def }, "item")]);
        await made.update({ "system.equipped": true, "system.equippedTo": def.slot });
        await wait(200);
        await trig.runTriggers(thrower, made, "use");
        await wait(350);
        await made.delete();
        return landed();
      };

      /*
       * **The Bear Trap first, because it is the ruler.**  **[FIXED 2026-12-04]**
       *
       * This probe measured against `tok.object.center` and read `0,7` for a two-square throw
       * north: a linked actor can have several tokens on the board and the placeable is not
       * reliably the one the engine threw from -- the same fault that made two earlier probes
       * spring traps that were not there. The trap that names NO range is laid on the thrower's own
       * square by definition, so it is a better ruler than any token coordinate: every other throw
       * is measured against it, and the row asserting it lands underfoot is what keeps the ruler
       * honest.
       */
      const bear = await throwIt("Bear Trap", 0);
      /* North is `[0, -1]`: screen coordinates, so two squares north is 200 less on y. */
      const north = await throwIt("Caltrops", 0);
      const east = await throwIt("Caltrops", 90);

      const away = (p, from) => p && from
        ? [Math.round((p.x - from.x) / grid), Math.round((p.y - from.y) / grid)] : null;

      /* Taken BEFORE the cleanup below, because the rows are built after it and a deleted token has
       * no active tokens -- which is how this read empty the first time it was tightened. */
      const engineFeet = thrower.getActiveTokens?.()[0]?.center ?? null;

      await g.clearGround(scene);
      await tok.delete();
      canvas.tokens?.releaseAll?.();
      return [
        /* The ruler: the one placement with no range lands on the thrower's own square, which is
         * the same geometry with the offset at zero rather than a separate path. */
        /*
         * **Measured off the token the ENGINE picks**, which is the one thing `tok.object.center`
         * could not be trusted for: `layStepGround` reads `actor.getActiveTokens()[0].center`, so
         * asking the same question of the same source is a real check that a range of 0 applies no
         * offset -- where comparing against a token coordinate of the probe's own choosing was how
         * this probe first read `0,7` for a throw of two.
         */
        ["a bear trap is set where the thrower stands",
          (away(bear, engineFeet) ?? []).join(","), "0,0"],
        ["facing north, caltrops land two squares north",
          (away(north, bear) ?? []).join(","), "0,-2"],
        ["turn east and they land two squares east", (away(east, bear) ?? []).join(","), "2,0"]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Ground phase 4: the ground a character does not feel.**
   *
   * Twenty-one Tactics name ground, and most of them want things this engine has no
   * representation of -- forced movement, cover from figures, a square that is difficult for your
   * enemies only. **Four want the same one thing**, and it is a shape this project already has:
   * *you ignore difficult ground*. The Burglar goes through the window, the Ironclad is immovable,
   * Household Magic helps indoors and The Grey closes the last square for free.
   *
   * So it is the `castsSilenced` shape again -- a node grants an exemption, the character derives
   * it, and the ONE reader applies it. The two unconditional ones are wired; the two that depend
   * on where you are standing or what you are doing stay the table's, and say so.
   *
   * And `high` joined the vocabulary, because *Roots* and *Something Is Always Listening* have
   * been naming high ground since before this vocabulary existed and it held five of the six
   * things they talk about.
   */
  /*
   * **A crosser's slots stop at the slot limit.**  **[RULED 2026-12-12]** way-cards 1.4: 3, plus one
   * for every casting title. An Elemental mage who also swore to the Eternal God holds ten slots of
   * ladder and four casting titles, so the sheet reads seven.
   */
  /*
   * **A broken Obedience is announced, never blocked.**  **[RULED 2026-12-12]** leveling.md 3. A
   * priest of the Eternal Spirit puts on Mail: it goes on, and the table hears once which vow it
   * broke. A priest of Vulpet is healed by an ally: the heal lands, and the table hears that too.
   * Healing yourself is not help.
   */
  await probe("a broken Obedience is announced and not blocked", async () => {
    return page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const { resolveHeal } = await import("/systems/cardrpg/module/resolve.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const reach = id => [graph.ROOT, ...(graph.REACH.get(id) ?? []), id];
      const made = [];
      const said = () => game.messages.contents.map(m => (m.content ?? "").replace(/<[^>]+>/g, ""));
      try {
        const spirit = await Actor.create({ name: "Probe Spirit Priest", type: "character",
          system: { nodes: reach("faith.eternalspirit") } });
        made.push(spirit);
        const before = game.messages.size;
        const [mail] = await spirit.createEmbeddedDocuments("Item", [contentDocument(
          contentEntry("item", "Mail Shirt"), { equipped: true, equippedTo: "body" })]);
        const announced = await LIVE.until(() => said().slice(before)
          .some(line => /wears Mail Shirt, heavier than Leather: that breaks the Obedience of The Eternal Spirit/.test(line)));
        const worn = !!spirit.items.get(mail.id)?.system.equipped;
        const once = before + 0;
        await spirit.update({ "system.health.value": Math.max(1, spirit.system.health.value - 1) });
        await new Promise(r => setTimeout(r, 300));
        const repeats = said().slice(once).filter(line => /wears Mail Shirt/.test(line)).length;

        const vulpet = await Actor.create({ name: "Probe Vulpet Priest", type: "character",
          system: { nodes: reach("faith.vulpet") } });
        const ally = await Actor.create({ name: "Probe Helpful Ally", type: "character" });
        made.push(vulpet, ally);
        await vulpet.update({ "system.health.value": vulpet.system.health.max - 2 });
        const mark = game.messages.size;
        await resolveHeal(vulpet, { amount: 1, target: vulpet, flat: true });
        const selfLine = said().slice(mark).some(line => /accepts a Heal/.test(line));
        const hp = vulpet.system.health.value;
        await resolveHeal(ally, { amount: 1, target: vulpet, flat: true });
        const helped = await LIVE.until(() => said().slice(mark)
          .some(line => /Probe Vulpet Priest accepts a Heal from Probe Helpful Ally: that breaks the Obedience of Vulpet/.test(line)));
        const healed = vulpet.system.health.value > hp;
        return [
          ["the Mail goes on", worn, true],
          ["and the table hears which vow it broke", announced, true],
          ["once, not on every update after", repeats, 1],
          ["healing yourself is not help", selfLine, false],
          ["an ally's heal on Vulpet's priest lands", healed, true],
          ["and the table hears it", helped, true]
        ];
      } finally {
        for (const actor of made) {
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id));
          await actor.delete();
        }
      }
    });
  });

  /*
   * **[RULED 2026-12-13] A minor god's pact: the god lends its own bonus and takes its own price.**
   * The loan is put on through the condition resolver with the pact's step, so the instance has to
   * keep the god's name through the schema; the fight ending is the real `deleteCombat` hook.
   */
  await probe("a minor god's pact is paid for", async () => {
    return page.evaluate(async () => {
      const { resolveCondition } = await import("/systems/cardrpg/module/resolve.mjs");
      const { pactStep, collectPact } = await import("/systems/cardrpg/module/pacts.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const gods = new Map(LIVE.content.MINOR_GODS.map(g => [g.name, g]));
      const bargain = LIVE.content.MIND_POOL.find(sp => sp.name === "The Great Bargain");
      const said = from => game.messages.contents.slice(from)
        .map(m => (m.content ?? "").replace(/<[^>]+>/g, ""));
      const count = (who, type) => LIVE.allStacks(who)
        .flatMap(st => st.cards?.contents ?? []).filter(c => c.type === type).length;
      const made = [];
      let combat = null;
      try {
        const hero = await Actor.create({ name: "Probe Spiritualist", type: "character",
          system: { nodes: ["root"] } });
        made.push(hero);
        await LIVE.until(() => LIVE.allStacks(hero).length >= 10);
        const [token] = await scene.createEmbeddedDocuments("Token", [
          (await hero.getTokenDocument({ x: 3 * size, y: 20 * size, actorLink: true })).toObject()]);
        combat = await Combat.create({ scene: scene.id, active: true });
        await combat.createEmbeddedDocuments("Combatant", [
          { tokenId: token.id, actorId: hero.id, sceneId: scene.id, initiative: 20 }]);
        await combat.startCombat();

        await resolveCondition(hero, { step: pactStep(bargain.effect, gods.get("The Troll King")),
          target: hero, announce: false });
        const loan = (hero.system.conditions ?? []).find(c => c.key === "imbued");
        const wounds = count(hero, "wound");
        const mark = game.messages.size;
        await combat.delete();
        combat = null;
        const paid = await LIVE.until(() => count(hero, "wound") > wounds, { tries: 100 });
        const told = said(mark).some(line => /The Troll King leaves Probe Spiritualist, and takes flesh: 1 Wound/.test(line));
        const gone = !(hero.system.conditions ?? []).some(c => c.key === "imbued");

        const late = game.messages.size;
        await collectPact(hero, "The Winter Lady", { fightOver: true });
        const lateLine = said(late).some(line => /Winter Lady[\s\S]*the fight is over/.test(line));
        const silenced = (hero.system.conditions ?? []).some(c => c.key === "silenced");

        await hero.update({ "system.health.value": hero.system.health.max });
        const hp = hero.system.health.value;
        const woundsBefore = count(hero, "wound");
        await collectPact(hero, "Fahlas");
        const lost = hp - hero.system.health.value;
        const noWound = count(hero, "wound") === woundsBefore;

        const taint = count(hero, "taint");
        await collectPact(hero, "Baal Fagor");
        const tainted = await LIVE.until(() => count(hero, "taint") === taint + 1);
        return [
          ["the loan is the Troll King's", loan?.pact ?? "none", "The Troll King"],
          ["and lends his bonus, not the card's", `${loan?.bonus?.verb} +${loan?.bonus?.value}`, "strike +4"],
          ["the fight ending ends the loan", gone, true],
          ["and he takes his Wound", paid, true],
          ["and the table hears it", told, true],
          ["a condition owed after the fight is not taken", silenced, false],
          ["and the chat says why", lateLine, true],
          ["Fahlas takes 4 Health", lost, 4],
          ["and no Wound with it", noWound, true],
          ["Baal Fagor takes 1 Taint", tainted, true]
        ];
      } finally {
        if (combat) await combat.delete();
        for (const actor of made) {
          await canvas.scene.deleteEmbeddedDocuments("Token",
            canvas.scene.tokens.filter(t => t.actorId === actor.id).map(t => t.id));
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(st => st.id));
          await actor.delete();
        }
      }
    });
  });

  /**
   * **A Duellist carries no shield, and says so.**  **[RULED 2026-12-13]**
   *
   * Through the tray's own equip path, which is the one the sheet's button calls. A Tower Shield
   * fits only the hands, so nothing asks where it goes: the Duellist is refused with the reason,
   * and a Shade who is not one takes it up.
   */
  await probe("a Duellist is refused a shield", async () => {
    return page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { contentEntry, contentDocument } = await import("/systems/cardrpg/module/catalogue.mjs");
      const reach = id => [graph.ROOT, ...(graph.REACH.get(id) ?? []), id];
      const made = [];
      const warned = [];
      const warn = ui.notifications.warn;
      const wait = foundry.applications.api.DialogV2.wait;
      ui.notifications.warn = m => { warned.push(String(m)); return warn.call(ui.notifications, m); };
      foundry.applications.api.DialogV2.wait = async () => "hands";
      try {
        const shieldFor = async actor => (await actor.createEmbeddedDocuments("Item",
          [contentDocument(contentEntry("item", "Tower Shield"), { equipped: false })]))[0];
        const duellist = await Actor.create({ name: "Probe Duellist", type: "character",
          system: { nodes: reach("shade.duellist") } });
        made.push(duellist);
        const other = await Actor.create({ name: "Probe Scout", type: "character",
          system: { nodes: reach("shade.scout") } });
        made.push(other);
        const theirs = await shieldFor(duellist);
        const mine = await shieldFor(other);

        const refused = await new CardRPGTray(duellist).stageEquipment(theirs);
        const taken = await new CardRPGTray(other).stageEquipment(mine);
        await LIVE.until(() => other.items.get(mine.id)?.system.equippedTo === "hands");
        return [
          ["the Duellist's nodes refuse a shield", duellist.system.refuses?.shield ?? "none", "Duellist"],
          ["the tray refuses it", refused, false],
          ["and says why", warned.some(w => /Tower Shield: A Duellist carries no shield/.test(w)), true],
          ["and it stays out of hand", duellist.items.get(theirs.id)?.system.equippedTo === "hands", false],
          ["a Scout takes one up", taken, true],
          ["and holds it", other.items.get(mine.id)?.system.equippedTo ?? "nowhere", "hands"]
        ];
      } finally {
        ui.notifications.warn = warn;
        foundry.applications.api.DialogV2.wait = wait;
        for (const actor of made) {
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(st => st.id));
          await actor.delete();
        }
      }
    });
  });

  /**
   * **An affliction is named by where the Taint came from.**  **[RULED 2026-12-13]**
   *
   * Three mind Taint from the Queen of the Dark: the skill deck now counts, so they make the hero
   * Afflicted -- which they did not before -- and the chat names Dark-Eyed the moment the third
   * lands. Then four from a necromancer's price, stamped with the school rather than the spell's
   * own name, and the most cards win: The Grave Cold.
   */
  await probe("a Taint source names its affliction", async () => {
    return page.evaluate(async () => {
      const { resolveTaint } = await import("/systems/cardrpg/module/resolve.mjs");
      const said = from => game.messages.contents.slice(from)
        .map(m => (m.content ?? "").replace(/<[^>]+>/g, ""));
      const made = [];
      try {
        const hero = await Actor.create({ name: "Probe Afflicted", type: "character",
          system: { nodes: ["root"] } });
        made.push(hero);
        await LIVE.until(() => LIVE.allStacks(hero).length >= 10);
        const max = hero.system.health.max;

        const mark = game.messages.size;
        for (let i = 0; i < 3; i++) {
          await resolveTaint(hero, { amount: 1, target: hero, flavour: "mind",
            source: "Queen of the Dark", quiet: true });
        }
        const afflicted = await LIVE.until(() => hero.system.afflicted === true);
        const darkName = hero.system.affliction?.name ?? "none";
        const mind = hero.system.taint.mind;
        const lowered = max - hero.system.health.max;
        const told = said(mark).some(line => /Probe Afflicted is Afflicted[\s\S]*Dark-Eyed/.test(line));

        await resolveTaint(hero, { amount: 4, target: hero, flavour: "body",
          source: "Grave Chill", school: "Necromancy", quiet: true });
        await LIVE.until(() => hero.system.taint.total === 7);
        const stamped = LIVE.allStacks(hero).flatMap(st => st.cards?.contents ?? [])
          .find(c => c.type === "taint" && c.system.source === "Grave Chill")?.system.affliction ?? "none";
        const graveName = hero.system.affliction?.name ?? "none";
        const toldOnce = said(mark).filter(line => /is Afflicted/.test(line)).length;

        await hero.sheet.render(true);
        await LIVE.drawn('[data-action="switchTab"][data-tab="deck"]', hero.sheet);
        await LIVE.clicked(hero.sheet.element?.querySelector('[data-action="switchTab"][data-tab="deck"]'),
          () => hero.sheet.element?.querySelector(".cr-affliction"));
        const sheetLine = hero.sheet.element?.querySelector(".cr-affliction")?.textContent ?? "";
        await hero.sheet.close();
        return [
          ["three mind Taint count", mind, 3],
          ["and make the hero Afflicted", afflicted, true],
          ["at three Health off the maximum", lowered, 3],
          ["the Queen's Taint is Dark-Eyed", darkName, "Dark-Eyed"],
          ["and the chat says so as it begins", told, true],
          ["a spell's Taint is stamped with its school", stamped, "grave"],
          ["the most cards name it", graveName, "The Grave Cold"],
          ["and Afflicted is announced once", toldOnce, 1],
          ["the sheet shows the tell", /cold to the touch/.test(sheetLine), true]
        ];
      } finally {
        for (const actor of made) {
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(st => st.id));
          await actor.delete();
        }
      }
    });
  });

  /*
   * **[RULED 2026-12-13] The sworn element, and the Sphere ground made of it.** The derived element
   * comes off the node the character owns, and the wall's zone carries the element's condition.
   */
  await probe("a sworn element makes the Sphere ground", async () => {
    return page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const { elementStep } = await import("/systems/cardrpg/module/resolve.mjs");
      const { layStepGround, FLAG } = await import("/systems/cardrpg/module/ground.mjs");
      const reach = id => [graph.ROOT, ...(graph.REACH.get(id) ?? []), id];
      const wall = LIVE.content.MIND_SIGNATURES.find(sp => sp.name === "Wall of the Sphere");
      const size = canvas.grid.size;
      const made = [];
      const regions = [];
      try {
        const earth = await Actor.create({ name: "Probe Earth Mage", type: "character",
          system: { nodes: reach("mind.elem.sworn-earth") } });
        const plain = await Actor.create({ name: "Probe Unsworn Mage", type: "character",
          system: { nodes: reach("mind.elemental") } });
        made.push(earth, plain);
        const shut = graph.closedIds(new Set(reach("mind.elem.sworn-earth")));
        const [token] = await canvas.scene.createEmbeddedDocuments("Token", [
          (await earth.getTokenDocument({ x: 4 * size, y: 22 * size, actorLink: true })).toObject()]);
        const step = elementStep(wall.effect, earth);
        const { region } = await layStepGround(earth, step, { facing: "e" });
        if (region) regions.push(region);
        return [
          ["the sworn mage's element", earth.system.element, "earth"],
          ["and the other four are shut", ["fire", "water", "air", "ether"]
            .filter(k => shut.has(`mind.elem.sworn-${k}`)).length, 4],
          ["an unsworn mage has none", plain.system.element || "none", "none"],
          ["the wall's ground is made of it", step.ground?.condition ?? "none", "slowed"],
          ["and an unsworn wall is plain ground", elementStep(wall.effect, plain).ground?.condition ?? "none", "none"],
          ["the zone on the board carries it", region?.getFlag("cardrpg", FLAG)?.condition ?? "no zone", "slowed"]
        ];
      } finally {
        for (const r of regions) await r.delete();
        for (const actor of made) {
          await canvas.scene.deleteEmbeddedDocuments("Token",
            canvas.scene.tokens.filter(t => t.actorId === actor.id).map(t => t.id));
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(st => st.id));
          await actor.delete();
        }
      }
    });
  });

  /*
   * **[RULED 2026-12-13] A rider and a horse**: on, carried, untrained, and thrown twice -- by the
   * horse going down and by a shove.
   */
  await probe("a rider mounts, rides and is thrown", async () => {
    return page.evaluate(async () => {
      const { mountUp } = await import("/systems/cardrpg/module/mounts.mjs");
      const { isMounted } = await import("/systems/cardrpg/module/mount-link.mjs");
      const { advantageFor, forceMove } = await import("/systems/cardrpg/module/resolve.mjs");
      const scene = canvas.scene;
      const size = canvas.grid.size;
      const made = [];
      try {
        const rider = await Actor.create({ name: "Probe Rider", type: "character",
          system: { nodes: ["root"] } });
        const horseActor = await Actor.create({ name: "Probe Warhorse", type: "npc",
          system: { health: { value: 24, base: 24 }, kind: "warhorse", armorBase: 1, speed: 6,
            carries: 2, capabilities: ["legs", "mount", "feral"] } });
        made.push(rider, horseActor);
        await LIVE.until(() => LIVE.allStacks(rider).length >= 10);
        /* By actor and not by position: a batch create does not promise to hand them back in the
         * order asked, and one full run in two mounted the rider on himself. [FIXED 2026-12-13] */
        const placed = await scene.createEmbeddedDocuments("Token", [
          (await rider.getTokenDocument({ x: 30 * size, y: 14 * size, actorLink: true })).toObject(),
          (await horseActor.getTokenDocument({ x: 31 * size, y: 14 * size, width: 2, height: 2,
            actorLink: true })).toObject()]);
        const riderToken = placed.find(t => t.actorId === rider.id);
        const horse = placed.find(t => t.actorId === horseActor.id);
        /* A token moves once its placeable is drawn, and its new square lands a moment later. */
        const drawn = await LIVE.until(() => !!riderToken.object && !!horse.object);
        /*
         * **Why it refused, when it does.**  [2026-12-13] The first full run after the horse ruling
         * failed every row from here and passed alone. `mountUp` says why in a notification, so the
         * probe keeps the words and the board's state -- which is how the swap above was found:
         * *Probe Rider cannot be ridden*, the rider's token on the horse's square.
         */
        const warned = [];
        const warn = ui.notifications.warn.bind(ui.notifications);
        ui.notifications.warn = (text, ...rest) => { warned.push(String(text)); return warn(text, ...rest); };
        let on;
        try { on = await mountUp(rider, horse); } finally { ui.notifications.warn = warn; }
        const why = on ? "" : `${warned.join(" / ") || "no warning"}; drawn ${drawn}; `
          + `rider ${!!game.actors.get(rider.id)} horse ${!!game.actors.get(horseActor.id)}; `
          + `scene ${scene.id === canvas.scene?.id}; tokens ${riderToken.x / size},${riderToken.y / size} `
          + `${horse.x / size},${horse.y / size}`;
        const sitting = await LIVE.until(() => riderToken.x === horse.x && riderToken.y === horse.y);
        const move = rider.system.moveAsPlayed(2).played;
        const unfair = advantageFor(rider, horseActor).reasons
          .some(r => /saddle without riding/.test(r));
        await horse.update({ x: 34 * size }, { animate: false });
        const carried = await LIVE.until(() => riderToken.x === 34 * size);

        await horseActor.update({ "system.health.value": 0 });
        const thrown = await LIVE.until(() => !rider.getFlag("cardrpg", "mountedOn")
          && (rider.system.activeConditions ?? []).some(c => c.key === "prone"));
        const off = await LIVE.until(() => (riderToken.x !== horse.x || riderToken.y !== horse.y)
          && riderToken.x % size === 0 && riderToken.y % size === 0);

        await horseActor.update({ "system.health.value": 24 });
        await rider.update({ "system.conditions": [] });
        const again = await mountUp(rider, horse);
        await forceMove(horseActor, rider, 1, { token: riderToken });
        const shoved = await LIVE.until(() => !isMounted(rider));
        return [
          ["the rider gets on", on || why, true],
          ["and sits on the horse", sitting, true],
          /* Ruled 2026-12-13: the horse adds to the card, so Move 2 from a Warhorse is 4. */
          ["a Move from the saddle is the card's and the horse's", move, 4],
          ["and an untrained rider fights at disadvantage", unfair, true],
          ["the rider goes where the horse goes", carried, true],
          ["a horse at 0 throws its rider Prone", thrown, true],
          ["into a square beside it", off, true],
          ["the rider gets back on", again, true],
          ["and a shove throws them", shoved, true]
        ];
      } finally {
        for (const actor of made) {
          await canvas.scene.deleteEmbeddedDocuments("Token",
            canvas.scene.tokens.filter(t => t.actorId === actor.id).map(t => t.id));
          await Cards.deleteDocuments(LIVE.allStacks(actor).map(st => st.id));
          await actor.delete();
        }
      }
    });
  });

  await probe("a crosser's slots stop at the slot limit", async () => {
    return page.evaluate(async () => {
      const graph = await import("/systems/cardrpg/module/graph.mjs");
      const reach = id => [...(graph.REACH.get(id) ?? []), id];
      const actor = await Actor.create({ name: "Probe Slot Crosser", type: "character",
        system: { nodes: [graph.ROOT, ...reach("mind.elemental")] } });
      try {
        const single = [actor.system.spellSlots.max, actor.system.spellSlots.limit];
        await actor.update({ "system.nodes": [...new Set([graph.ROOT, ...reach("mind.elemental"),
          ...reach("faith.eternalgod")])] });
        const crossed = [actor.system.spellSlots.max, actor.system.spellSlots.limit];
        return [
          ["an Elemental mage holds five slots under a limit of five", single.join("/"), "5/5"],
          ["and sworn to a god as well, seven under seven, not ten", crossed.join("/"), "7/7"]
        ];
      } finally {
        await Cards.deleteDocuments(LIVE.allStacks(actor).map(s => s.id));
        await actor.delete();
      }
    });
  });

  await probe("the ground a Burglar does not feel", async () => {
    return page.evaluate(async () => {
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const { hero } = LIVE;
      const scene = canvas.scene;
      await g.clearGround(scene);
      const was = [...(hero.system.nodes ?? [])];

      const [tok] = await scene.createEmbeddedDocuments("Token",
        [(await hero.getTokenDocument({ x: 500, y: 1100 })).toObject()]);
      const centre = tok.object?.center ?? { x: tok.x + 50, y: tok.y + 50 };
      await g.layGround(scene, {
        shape: "adjacent", effects: ["difficult", "high"], origin: centre, radius: 0, until: null
      });

      /* An ordinary character feels all of it. */
      await hero.update({ "system.nodes": ["root"] });
      const plain = [...g.groundFor(hero).effects].sort().join(",");
      const plainIgnored = [...g.groundFor(hero).ignored].join(",");

      /* A Burglar does not feel the difficulty, and still sees the hill. */
      await hero.update({ "system.nodes": ["root", "shade.burglar"] });
      const exempt = [...hero.system.ignoresGround].join(",");
      const felt = [...g.groundFor(hero).effects].sort().join(",");
      const unfelt = [...g.groundFor(hero).ignored].join(",");
      const chips = g.groundChips(hero)
        .map(c => `${c.label}${c.ignored ? "(ignored)" : ""}`).sort().join(", ");

      /* And the Ironclad says the same thing in different words. */
      await hero.update({ "system.nodes": ["root", "strength.ironclad"] });
      const ironclad = [...hero.system.ignoresGround].join(",");

      /* **[RULED 2026-12-12]** And a deeper title takes the Tactic, and its rule, away: a Burglar
       * who went on to Acrobat feels difficult ground again. */
      await hero.update({ "system.nodes": ["root", "shade.burglar", "shade.acrobat"] });
      const acrobat = [...hero.system.ignoresGround].join(",");
      const acrobatTactic = hero.system.tactic?.name ?? "";

      await hero.update({ "system.nodes": was });
      await tok.delete();
      await g.clearGround(scene);
      canvas.tokens?.releaseAll?.();
      return [
        ["an ordinary character feels both", plain, "difficult,high"],
        ["and ignores nothing", plainIgnored, ""],
        ["the Burglar's node sets the ground aside", exempt, "difficult"],
        ["so the square is only high ground to them", felt, "high"],
        ["and what they do not feel is still named", unfelt, "difficult"],
        ["their HUD says both, and which is which", chips,
          "difficult ground(ignored), high ground"],
        ["the Ironclad gets there by another road", ironclad, "difficult"],
        ["a Burglar who went on to Acrobat has the Acrobat's tactic", acrobatTactic, "Never Cornered"],
        ["and feels difficult ground again", acrobat, ""]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Sift, which has been built and unwired since 2026-11-07.**
   *
   * core-rules 8 wrote the keyword, config gave it an icon, four cards use it -- and nothing ever
   * dispatched it, so playing *Scout Ahead* printed `sift 3` in chat and did nothing at all. It
   * was the oldest built-and-unwired effect in the game.
   *
   * **There is no top of the draw pile**, which is the thing worth knowing about this engine:
   * draws pick random ids on purpose. So Sift is *n out of the pile, seen, and binned if you
   * like*, which buys exactly what the rule says -- a worse next hand for a better one after --
   * and cannot be foreknowledge of the next draw, because nothing here knows which that is.
   *
   * The dialog is not driven here; its two halves are, against live documents. What a modal would
   * add is a click, and what it would cost is a probe that fails on a frame of animation.
   */
  await probe("sift, against a real draw pile", async () => {
    return page.evaluate(async () => {
      const d = await import("/systems/cardrpg/module/decks.mjs");
      const { hero } = LIVE;
      const pile = d.deckOf(hero, "action");
      const bin = d.deckOf(hero, "actionDiscard");
      const before = d.available(pile).length;
      const binBefore = bin.cards.size;

      const seen = d.cardsToSift(hero, 3);
      const names = seen.map(c => d.cardName(c));
      const unique = new Set(seen.map(c => c.id)).size;
      /* Seeing is not taking: nothing has moved yet. */
      const afterLooking = d.available(pile).length;

      const binned = await d.binSifted(hero, [seen[0].id, seen[1].id]);
      const afterBinning = d.available(pile).length;
      const binAfter = bin.cards.size;

      /* A card already binned is not in the draw pile, so asking again moves nothing. */
      const again = await d.binSifted(hero, [seen[0].id]);
      /* And an id from nowhere is refused rather than trusted. */
      const nonsense = await d.binSifted(hero, ["notacardid"]);

      /* Put them back so the rest of the file sees the deck it expects. */
      await d.move(bin, pile, binned.map(c => c.id));
      const restored = d.available(pile).length;

      return [
        ["it takes as many as it was asked for", seen.length, 3],
        ["each of them a different card", unique, 3],
        ["and every one a real card with a name", names.filter(Boolean).length, 3],
        ["seeing them moves nothing", afterLooking, before],
        ["binning two takes two out of the pile", before - afterBinning, 2],
        ["and puts them in the discard", binAfter - binBefore, 2],
        ["binning one twice moves nothing the second time", again.length, 0],
        ["and an id from nowhere is refused", nonsense.length, 0],
        ["and the pile is whole again afterwards", restored, before]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-16] Forced movement, which core-rules 11 has described for a long time and
   * nothing could do.** `forcedMove` and `forceMove` appeared nowhere in the module, so eight
   * Tactics and a card were waiting on a primitive that did not exist.
   *
   * Every clause of section 11 is a row here: a straight line nobody chooses, no Move spent, it
   * stops in the last square it can reach rather than refusing, it ignores difficult ground, and
   * **it is movement for everything that cares** -- which is the row that also settles an open
   * question about the arrival hook, since a shove updates a token exactly as a drag does.
   */
  /*
   * **[BUILT 2026-11-16] Forced movement, which core-rules 11 has described for a long time and
   * nothing could do.** `forcedMove` and `forceMove` appeared nowhere in the module, so eight
   * Tactics and a card waited on a primitive that did not exist.
   *
   * **Every figure is placed fresh for its own case and every position is read back off the
   * scene.** Both of those cost a run. A token placeable reports `x: 0, y: 0` until the canvas
   * draws it -- measured, against a document at 500,400 in the same breath -- and chaining one
   * case onto the square the last one left is a test that reports the engine's fault as its own.
   */
  await probe("a push, a pull, and the things that stop one", async () => {
    return page.evaluate(async () => {
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      await g.clearGround(scene);
      const wasNodes = [...(hero.system.nodes ?? [])];
      const made = [];

      const put = async (actor, x, y) => {
        const [doc] = await scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc);
        return doc;
      };
      /* A lane with nothing in it, found rather than assumed: the board is shared. */
      const used = new Set(canvas.tokens.placeables.map(t => `${t.document.x},${t.document.y}`));
      let lane = null;
      for (let row = 400; row < 1700 && !lane; row += grid) {
        for (let col = 400; col < 2400; col += grid) {
          let ok = true;
          for (let i = 0; i <= 8; i++) if (used.has(`${col + i * grid},${row}`)) ok = false;
          if (ok) { lane = { x: col, y: row }; break; }
        }
      }
      if (!lane) return [["a clear lane to push along", "none on the board", "one"]];

      /* 1. A push of two, into open ground. */
      const me = await put(hero, lane.x, lane.y);
      const a = await put(npc, lane.x + grid, lane.y);
      const push = await r.forceMove(hero, a.actor, 2, { token: a, from: me });

      /*
       * 2. A pull of one, on its own row. The first draft put it in the same lane and the figure
       * pushed in case 1 was standing exactly where the pull wanted to go -- so the engine
       * correctly refused, and the test read that as a bug. A case that shares a board with
       * another case is not an isolated case.
       */
      const puller = await put(hero, lane.x, lane.y + 4 * grid);
      const b = await put(npc, lane.x + 3 * grid, lane.y + 4 * grid);
      const pull = await r.forceMove(hero, b.actor, -1, { token: b, from: puller });

      /* 3. A push of three with a figure two away: it stops in the last square it can reach. */
      const c = await put(npc, lane.x + 6 * grid, lane.y);
      const blocker = await put(npc, lane.x + 8 * grid, lane.y);
      const into = await r.forceMove(hero, c.actor, 3, { token: c, from: me });

      /* 4. An Ironclad is not moved at all. */
      await hero.update({ "system.nodes": ["root", "strength.ironclad"] });
      const rock = await put(hero, lane.x, lane.y + grid);
      const refused = await r.forceMove(npc, hero, 2, { token: rock, from: c });
      const immovable = hero.system.immovable;
      await hero.update({ "system.nodes": wasNodes });

      /*
       * **5. A shove is movement for everything that cares.**  [FIXED 2026-11-16]
       *
       * Section 11 says forced movement *can set off a Sidestep*, and the cheapest way to ask is
       * ground: push a figure onto a zone and look for the condition. This answered **true once
       * and false once** across identical runs until the cause was found -- `onArrival` compared a
       * PLACEABLE's position against the old square, and a placeable reports its old square until
       * the canvas has drawn the move, so the routine returned having done nothing whenever a
       * frame had not been drawn. Every position in it is a document's now.
       */
      const d = await put(npc, lane.x + grid, lane.y + 2 * grid);
      await g.layGround(scene, {
        shape: "adjacent", effects: ["difficult"], condition: "slowed",
        origin: { x: lane.x + 2 * grid + grid / 2, y: lane.y + 2 * grid + grid / 2 },
        radius: 0, until: null
      });
      const before = (d.actor.system.conditions ?? []).some(x => x.key === "slowed");
      const shover = await put(hero, lane.x, lane.y + 2 * grid);
      await r.forceMove(hero, d.actor, 1, { token: d, from: shover });
      await new Promise(res => setTimeout(res, 1200));
      const tookHold = (d.actor.system.conditions ?? []).some(x => x.key === "slowed");

      for (const doc of made) await doc.delete().catch(() => {});
      await g.clearGround(scene);
      canvas.tokens?.releaseAll?.();
      return [
        ["a push of two moves two squares", push.moved, 2],
        /*
         * **What it moved and what stopped it is the contract**, and it is what every caller acts
         * on. The squares themselves are asserted by case 3 rather than by reading a coordinate
         * back: a figure two away stops a push of three at one, which only works if the engine is
         * reading real positions -- including the position case 1 left behind.
         */
        ["and nothing stopped it", push.why, ""],
        ["a pull of one moves one", pull.moved, 1],

        ["a push of three into a figure two away stops short", into.moved, 1],
        ["and says what stopped it", into.why, "another figure"],
        ["an Ironclad derives the refusal", immovable, true],
        ["and a push does not move them", refused.moved, 0],
        ["saying so by name", /cannot be moved/.test(refused.why), true],
        ["the shoved figure was not slowed first", before, false],
        /* core-rules 11's *it can set off a Sidestep*, which is also the arrival hook proven. */
        /* core-rules 11's *it can set off a Sidestep*, which is the arrival hook proven. */
        ["and ground under where it landed takes hold", tookHold, true]

      ];
    });
  });

  /*
   * **[BUILT 2026-11-21] How far they can move, on the board, in Foundry.**
   *
   * core-rules 12 called unresolved movement the largest remaining engine gap and the ruling was
   * that it stays a sentence the table applies **as long as it is clear to the player how far they
   * can move**. `board.mjs` answers that with a Dijkstra over the ground costs and paints the
   * result, and validate.mjs already exercises the walk against a stubbed grid.
   *
   * What a stub cannot check is the painting, which is the half that talks to the application:
   * `canvas.interface.grid` and its named highlight layers. Two mistakes are invisible from the
   * source and would both ship looking fine -- **passing centres where Foundry wants the top-left
   * corner**, which puts every square half a square up and to the left, and a layer name that
   * collides with the ruler's or a template's, which makes clearing ours clear theirs. So the
   * positions are read back out of the layer and compared against the exact pixels they should be.
   *
   * It paints and clears. It never moves a figure, and there is nothing here that could.
   */
  await probe("how far a figure can move, painted on the board", async () => {
    return page.evaluate(async () => {
      const b = await import("/systems/cardrpg/module/board.mjs");
      const g = await import("/systems/cardrpg/module/ground.mjs");
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      await g.clearGround(scene);
      const wasNodes = [...(hero.system.nodes ?? [])];
      const made = [];
      const put = async (actor, x, y) => {
        const [doc] = await scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc);
        return doc;
      };

      /*
       * **The scene has to have squares on it, and the smoke world's has none.**
       *
       * **[FOUND 2026-11-21]** `gridType: 0` -- gridless, at 100px. Every other spatial probe
       * passes on it because forced movement, the watch arc and the ground zones are all pixel
       * arithmetic, and a gridless scene still has a pixel size. The reach walk is the first thing
       * here that asks the GRID to enumerate squares, and it correctly refuses: Foundry's
       * `highlightPosition` cannot paint a square on a scene that has none, so a walk that
       * answered would be an answer nothing could draw.
       *
       * So the probe makes its own precondition and puts it back. Said out loud rather than
       * assumed, because the next person to wonder why this probe is longer than its neighbours
       * should find the reason here.
       */
      const wasGrid = scene.grid.type;
      if (wasGrid === CONST.GRID_TYPES.GRIDLESS) {
        await scene.update({ "grid.type": CONST.GRID_TYPES.SQUARE });
        await new Promise(done => Hooks.once("canvasReady", done));
      }
      const squared = canvas.grid.type === CONST.GRID_TYPES.SQUARE;

      /* A clear patch, found rather than assumed: the board is shared with every probe above. */
      const used = new Set(canvas.tokens.placeables.map(t => `${t.document.x},${t.document.y}`));
      let spot = null;
      for (let row = 400; row < 1700 && !spot; row += grid) {
        for (let col = 400; col < 2400; col += grid) {
          let ok = true;
          for (let i = -2; i <= 2 && ok; i++) {
            for (let j = -2; j <= 2; j++) {
              if (used.has(`${col + j * grid},${row + i * grid}`)) { ok = false; break; }
            }
          }
          if (ok) { spot = { x: col, y: row }; break; }
        }
      }
      if (!spot) return [["a clear patch to walk out of", "none on the board", "one"]];

      const me = await put(hero, spot.x, spot.y);
      const token = me.object;

      /* Open ground: the square ring, because a diagonal is one square. */
      const one = b.reachFrom(hero, 1, token).size;
      const two = b.reachFrom(hero, 2, token).size;

      /* Painted, and read back off Foundry's own layer at the pixels it should have used. */
      const painted = b.showReach(hero, 1, token);
      const layer = canvas.interface.grid.getHighlightLayer("cardrpg.reach");
      const positions = layer ? layer.positions.size : -1;
      const east = `${spot.x + grid},${spot.y}`;
      const onTheCorner = layer ? layer.positions.has(east) : false;
      /* The same square's CENTRE must NOT be in there: that is the half-square mistake, named. */
      const offByHalf = layer
        ? layer.positions.has(`${spot.x + grid + grid / 2},${spot.y + grid / 2}`) : false;

      b.clearReach();
      const afterClear = layer ? layer.positions.size : -1;

      /* Difficult ground beside the figure costs 2 to enter, so Move 1 cannot step into it. */
      await g.layGround(scene, {
        shape: "adjacent", effects: ["difficult"],
        origin: { x: spot.x + grid + grid / 2, y: spot.y + grid / 2 }, radius: 0, until: null
      });
      const bogged = b.reachFrom(hero, 1, token);
      const intoTheBog = bogged.has(`${Math.floor(spot.y / grid)},`
        + `${Math.floor((spot.x + grid) / grid)}`) ? "stepped in" : "no";
      const bogCost = b.reachFrom(hero, 2, token)
        .get(`${Math.floor(spot.y / grid)},${Math.floor((spot.x + grid) / grid)}`)?.spent
        ?? "unreachable";

      /* And a Burglar walks into it for 1, which is the node reaching the walk. */
      await hero.update({ "system.nodes": ["root", "shade.burglar"] });
      const burgled = b.reachFrom(hero, 1, token).size;
      await hero.update({ "system.nodes": wasNodes });

      /* A figure in the way is neither a destination nor a route. */
      await g.clearGround(scene);
      const inTheWay = await put(npc, spot.x + grid, spot.y);
      const blocked = b.reachFrom(hero, 1, token).size;

      /* And the distance primitive, measured between two real tokens on a real grid. */
      const apart = b.squaresBetween(me, inTheWay);
      const adjacent = b.isAdjacent(me, inTheWay);

      for (const doc of made.reverse()) await doc.delete();
      await g.clearGround(scene);
      canvas.tokens?.releaseAll?.();
      if (scene.grid.type !== wasGrid) {
        await scene.update({ "grid.type": wasGrid });
        await new Promise(done => Hooks.once("canvasReady", done));
      }
      return [
        ["the scene this ran on has squares", squared, true],
        ["a Move of 1 reaches the eight around you", one, 8],
        ["and a Move of 2 the ring outside that", two, 24],
        ["painting one says how many it coloured", painted, 8],
        ["and Foundry's own layer holds that many", positions, 8],
        ["at the square's top-left corner, where it wants them", onTheCorner, true],
        ["and not at its centre, half a square out", offByHalf, false],
        ["clearing takes them off again", afterClear, 0],
        ["difficult ground costs 2, so a Move of 1 stops short", intoTheBog, "no"],
        ["and at Move 2 the first bog square has cost it all", bogCost, 2],
        ["a Burglar does not feel it and reaches the ring", burgled, 8],
        ["a figure in the way is one square fewer", blocked, 7],
        ["and the distance between two real tokens", apart, 1],
        ["which is what adjacent means", adjacent, true]
      ];
    });
  });

  await probe("Slip Past highlights a route through one Grappled enemy", async () => {
    return page.evaluate(async () => {
      const { deckOf, allStacks, until } = LIVE;
      const previous = canvas.scene;
      const scene = await Scene.create({ name: "Slip Past corridor", width: 900, height: 300, tokenVision: false,
        grid: { type: CONST.GRID_TYPES.SQUARE, size: 100 } });
      const scout = await LIVE.copyActor(LIVE.hero, "Slip Past scout");
      const guard = await Actor.create({ name: "Slip Past guard", type: "npc",
        system: { health: { value: 5, base: 5 } } });
      const { sceneX, sceneY, size } = scene.dimensions;
      const x = sceneX + size;
      const y = sceneY + size;
      let tray;
      try {
        await scene.createEmbeddedDocuments("Wall", [y, y + size].map(edge =>
          ({ c: [sceneX, edge, sceneX + scene.width, edge] })));
        const tokens = await scene.createEmbeddedDocuments("Token", await Promise.all(
          [scout, guard].map((actor, index) => actor.getTokenDocument({
            x: x + index * size, y, actorLink: true, level: scene.initialLevel.id
          }, { parent: scene }).then(token => token.toObject()))
        ));
        const mover = tokens.find(token => token.actorId === scout.id);
        const enemy = tokens.find(token => token.actorId === guard.id);
        await scene.view();
        if (!await until(() => canvas.ready && canvas.scene.id === scene.id && mover.object && enemy.object)) {
          throw new Error("The Slip Past corridor did not draw");
        }
        await guard.update({ "system.health.value": 5 });
        mover.object.control({ releaseOthers: true });

        const pack = game.packs.get("cardrpg.decks");
        const index = await pack.getIndex();
        const pool = await pack.getDocument(index.find(row => row.name === "Way of Shade — Pool")._id);
        const data = pool.cards.getName("Slip Past").toObject();
        delete data._id;
        const [card] = await deckOf(scout, "actionHand").createEmbeddedDocuments("Card", [data]);
        const lit = column => canvas.interface.grid.getHighlightLayer("cardrpg.reach")
          ?.positions.has(`${x + column * size},${y}`) ?? false;
        tray = game.cardrpg.openTray(scout);
        tray.staged = [{ cardId: card.id, half: "primary" }];
        await tray.render();
        if (!await until(() => lit(-1))) throw new Error("The staged movement did not draw");
        const blocked = !lit(2);
        await guard.update({ "system.conditions": [{ key: "grappled", duration: 2 }] });
        const through = await until(() => lit(2));
        const occupied = lit(1);
        const [wall] = await scene.createEmbeddedDocuments("Wall", [{ c: [x + 2 * size, y, x + 2 * size, y + size] }]);
        const stoppedByWall = await until(() => !lit(2));
        await wall.delete();
        const reopened = await until(() => lit(2));
        await guard.update({ "system.conditions": [] });
        const cleared = await until(() => !lit(2));
        await guard.update({ "system.conditions": [{ key: "grappled", duration: 2 }] });
        await until(() => lit(2));
        await tray.options.actions.play.call(tray);
        const chat = game.messages.contents.findLast(message => message.content.includes("may cross one"));
        return [
          ["the packaged Move reads Grappled", card.system.primary[0].passThrough, "grappled"],
          ["an ordinary guard blocks the corridor", blocked, true],
          ["Grappled opens the square beyond", through, true],
          ["the occupied square remains unavailable as an endpoint", occupied, false],
          ["a closed passage stops the route past the guard", stoppedByWall, true],
          ["the preview returns when the passage opens", reopened, true],
          ["losing Grappled closes the route again", cleared, true],
          ["play reports the manual Move 2 and its crossing rule",
            !!chat?.content.includes("move 2") && /Grappled enemy/.test(chat.content), true]
        ];
      } finally {
        await tray?.close();
        const stacks = [...allStacks(scout), ...allStacks(guard)];
        if (canvas.scene?.id !== previous.id) await previous.view();
        await scene.delete();
        await Actor.deleteDocuments([scout.id, guard.id]);
        await Cards.deleteDocuments([...new Set(stacks.map(stack => stack.id))]);
      }
    });
  });

  /*
   * **[BUILT 2026-11-21] How far the target is, and whether what is staged reaches it.**
   *
   * The other half of the Move ruling, and the same bargain: the engine measures and says so, and
   * refuses nothing. A card that reads *within 4* printed the 4 and nothing ever compared it to a
   * board, so the one question an attack turns on was asked of somebody squinting at a map.
   *
   * Driven through the DOM rather than through the context object, because the chip is the whole
   * feature: a number computed correctly and rendered nowhere is the failure this probe exists to
   * catch. And through a WEAPON's reach rather than a card's, because that is the path with
   * something to get wrong -- no card in the starter deck carries a range at all, so every Strike
   * in a real hand takes its reach from the item `#itemFor` picks, which is the same call the click
   * will make.
   */
  await probe("how far the target is, and whether the staged card reaches it", async () => {
    const prepared = await page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const scene = canvas.scene;
      const grid = canvas.grid.size;
      const made = [];
      const put = async (actor, x, y) => {
        const [doc] = await scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc.id);
        return doc;
      };
      /* A clear row, found rather than assumed. */
      const used = new Set(canvas.tokens.placeables.map(t => `${t.document.x},${t.document.y}`));
      let row = null;
      for (let y = 400; y < 1700 && !row; y += grid) {
        for (let x = 400; x < 2400; x += grid) {
          let ok = true;
          for (let i = 0; i <= 4; i++) if (used.has(`${x + i * grid},${y}`)) ok = false;
          if (ok) { row = { x, y }; break; }
        }
      }
      if (!row) return { fail: "no clear row" };

      const me = await put(hero, row.x, row.y);
      /* Three squares east, which is past a sword and well inside a bow. */
      const them = await put(npc, row.x + 3 * grid, row.y);
      them.object?.setTarget(true, { user: game.user, releaseOthers: true });

      /*
       * **Every** equipped weapon, not the first one.  [FIXED 2026-11-21] The first draft took one
       * and put the bow in beside it, and the tray correctly went on offering the better of the
       * two -- `#itemsFor` sorts by what a weapon is worth NOW, so a Longsword beats a Shortbow and
       * the chip kept reading 3/1. The probe's precondition was wrong, not the display.
       */
      const melees = hero.items.filter(i => i.type === "item" && i.system.equipped
        && (i.system.verbs?.strike?.value ?? null) !== null).map(i => i.id);
      const { GEAR } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const shortbow = GEAR.get("Shortbow");
      const [bow] = shortbow
        ? await hero.createEmbeddedDocuments("Item", [slateData({ ...shortbow }, "item")])
        : [];

      /* A Strike in hand, staged the way a click stages it. */
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const d = await import("/systems/cardrpg/module/decks.mjs");
      const hand = d.deckOf(hero, "actionHand");
      /* Through the harness's one answer, because the deal does not promise a Strike and three
       * rows below read the reach of whatever is staged. See `strikeInHand`. */
      const strike = await LIVE.strikeInHand("primary");
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.staged = [];
      await tray.render();
      return {
        made, tokenId: them.id, melees, bowId: bow?.id ?? null,
        strikeId: strike?.id ?? null, bowReach: shortbow?.verbs?.strike?.range ?? null
      };
    });
    if (prepared.fail) return [["a clear row to measure along", prepared.fail, "one"]];

    await page.waitForSelector(".cr-range__at", { timeout: 20000 });
    /** The chips, as text plus whether each is marked out of reach. */
    /*
     * **Read until it stops changing.**  **[FIXED 2026-11-24]**
     *
     * `await tray.render()` resolves when the application has handed its element over, which is
     * not the moment the browser has laid it out -- so a read on the next line can land on the
     * render before it. This one did: it reported `Goblin 3`, the chip with nothing staged, for a
     * Strike it had just staged, about one full run in three. The same shape of failure as the two
     * stack-panel reads further up, and the same answer: two equal samples is a statement about
     * the screen having settled, and it is not outcome-aware -- it agrees on the bare chip as
     * readily as on the staged one, so a chip that is genuinely wrong is still reported wrong.
     */
    const chips = () => page.evaluate(async () => {
      const read = () => [...document.querySelectorAll(".cr-range__at")]
        .map(el => ({
          text: el.textContent.replace(/\s+/g, " ").trim(),
          out: el.classList.contains("cr-range__at--out")
        }));
      let last = JSON.stringify(read());
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 150));
        const again = JSON.stringify(read());
        if (again === last) break;
        last = again;
      }
      return JSON.parse(last);
    });

    /* 1. Nothing staged: the distance alone, because it is worth knowing while you are choosing. */
    const bare = await chips();

    /* 2. A Strike with the sword in hand, which reaches 1 and does not reach three squares. */
    const melee = await page.evaluate(async ({ strikeId, bowId }) => {
      const { hero } = LIVE;
      if (bowId) await hero.items.get(bowId)?.update({ "system.equipped": false });
      const tray = game.cardrpg.openTray(hero);
      tray.staged = strikeId ? [{ cardId: strikeId, half: "primary" }] : [];
      await tray.render();
      return true;
    }, prepared);
    const withSword = await chips();

    /* 3. The same Strike with the bow in hand and every blade put away: reach 6, and in range. */
    const armed = await page.evaluate(async ({ melees, bowId }) => {
      const { hero } = LIVE;
      for (const id of melees) await hero.items.get(id)?.update({ "system.equipped": false });
      if (bowId) {
        await hero.items.get(bowId)?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      const tray = game.cardrpg.openTray(hero);
      await tray.render();
      /* What the hand is actually holding, reported so a failure here explains itself rather than
       * leaving the next person to guess which weapon won. */
      return hero.items.filter(i => i.type === "item" && i.system.equipped
        && (i.system.verbs?.strike?.value ?? null) !== null)
        .map(i => `${i.name} r${i.system.verbs.strike.range ?? 1}`).sort().join(", ") || "nothing";
    }, prepared);
    const withBow = await chips();

    /* And put the character, the board and the window back as they were. */
    await page.evaluate(async ({ made, melees, bowId }) => {
      const { hero } = LIVE;
      const scene = canvas.scene;
      const tray = game.cardrpg.openTray(hero);
      tray.staged = [];
      if (bowId) await hero.deleteEmbeddedDocuments("Item", [bowId]);
      for (const id of melees) {
        await hero.items.get(id)?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      for (const id of [...made].reverse()) {
        await scene.getEmbeddedDocument("Token", id)?.delete();
      }
      game.user.targets.forEach(t => t.setTarget(false, { user: game.user }));
      canvas.tokens?.releaseAll?.();
      await tray.render();
    }, prepared);

    return [
      ["the chip is drawn for the target", bare.length, 1],
      ["and with nothing staged it is the distance alone", bare[0]?.text ?? "", "Goblin 3"],
      ["and nothing is out of reach of nothing", bare[0]?.out ?? null, false],
      ["a Strike staged", melee, true],
      ["with a sword it reads three of one", withSword[0]?.text ?? "", "Goblin 3/1"],
      ["and is marked out of reach", withSword[0]?.out ?? null, true],
      ["the bow in the catalogue reaches", prepared.bowReach, 6],
      ["and it is the only thing in hand that strikes", armed, "Shortbow r6"],
      ["with the bow it reads three of six", withBow[0]?.text ?? "", "Goblin 3/6"],
      ["and is not marked", withBow[0]?.out ?? null, false]
    ];
  });

  /*
   * **[BUILT 2026-11-21] When a spell may be cast, which the cards had said all along.**
   *
   * `timing` was four values content wrote on twenty-three spells and the engine read one of --
   * `ritual`, and only to zero a slot cost. Nothing stopped an out-of-combat spell being cast in
   * the middle of a fight, and four spells declared `needs: []` while the only statement of their
   * moment was inert.
   *
   * Driven here because the gate's whole subject is live state: whether a fight is running and
   * whose turn it is. A stub can be told both and will agree with whatever it was told; a real
   * combat with a real initiative order can disagree. The matrix is two spells against three
   * moments, which is the smallest thing that separates the two flags from each other -- a gate
   * that refused everything during a fight would pass four of the six rows.
   */
  await probe("when a spell may be cast", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const npc = game.actors.find(a => a.type === "npc");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { SPELLS, slateFieldsOf } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");

      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();

      /* One of each kind, prepared, so the gate has something real to refuse. */
      const make = async name => {
        const def = SPELLS.get(name);
        if (!def) return null;
        const [slate] = await hero.createEmbeddedDocuments("Item",
          [slateData({ ...slateFieldsOf(def), kind: "formula", prepared: true }, "spell")]);
        return slate;
      };
      const ask = await make("Ask the Dead");          // outOfCombat
      const hour = await make("The Silent Hour");      // reaction, and no reaction key
      if (!ask || !hour) {
        return [["two spells to cast", `${ask ? "" : "Ask the Dead "}${hour ? "" : "The Silent Hour"}`, "both"]];
      }
      const timings = [ask.system.effect?.timing, hour.system.effect?.timing].join("/");

      /* 1. No fight at all. Both are castable: a Reaction out of combat is nobody's turn. */
      const quiet = [r.refusesTiming(hero, ask), r.refusesTiming(hero, hour)].join(",");

      /* A fight, with the hero first in the order so the two flags can be told apart. */
      const made = [];
      const place = async (actor, x) => {
        const [doc] = await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1500 })).toObject()]);
        made.push(doc);
        return doc;
      };
      const ph = await place(hero, 900);
      const pn = await place(npc, 1100);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      const pause = () => new Promise(done => setTimeout(done, 700));
      await pause();

      /* 2. The fight is on and it is the hero's turn: the out-of-combat spell is refused for being
       * in a fight at all, and the Reaction for it being their own turn. */
      const mine = combat.combatant?.actor?.id === hero.id;
      const ours = [r.refusesTiming(hero, ask), r.refusesTiming(hero, hour)].join(",");

      /* And what the card says while it cannot be cast, read off the tray's own spell panel. */
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.openPiles = new Set(["spells"]);
      await tray.render();
      /*
       * The note is in the card's TEXT and the reason is in its tooltip ATTRIBUTE, so both are
       * read: the first draft read `textContent` alone and reported that a reason printed right
       * there on the screen was missing. A card says two different things in two different places
       * and a probe that knows only one of them is a probe about half the card.
       */
      const shown = await (async () => {
        const card = [...document.querySelectorAll(".cr-card--spread")]
          .find(el => el.textContent.includes("Ask the Dead"));
        if (!card) return { text: "not shown", tip: "", passive: null };
        return {
          text: card.textContent.replace(/\s+/g, " ").trim(),
          tip: card.getAttribute("data-tooltip") ?? "",
          passive: card.classList.contains("cr-card--passive")
        };
      })();

      /* 3. Somebody else's turn: the Reaction is allowed and the out-of-combat one still is not. */
      await combat.nextTurn();
      await pause();
      const theirs = [r.refusesTiming(hero, ask), r.refusesTiming(hero, hour)].join(",");
      const whose = combat.combatant?.actor?.id === hero.id ? "still the hero" : "somebody else";

      /* Put the world back. */
      tray.openPiles.clear();
      await combat.delete();
      for (const doc of made.reverse()) await doc.delete();
      await hero.deleteEmbeddedDocuments("Item", [ask.id, hour.id]);
      canvas.tokens?.releaseAll?.();
      await tray.render();

      return [
        ["the two spells carry the two timings", timings, "outOfCombat/reaction"],
        ["out of combat, neither is refused", quiet, "false,false"],
        ["the fight starts on the hero's turn", mine, true],
        ["in a fight, on your own turn, both are refused", ours, "true,true"],
        ["the turn passes to somebody else", whose, "somebody else"],
        ["and then the Reaction is allowed and the other is not", theirs, "true,false"],
        ["the card says which moment it wants", shown.text.includes("Out of combat"), true],
        ["and its tooltip says why it cannot be cast now",
          shown.tip.includes("not while the fight is on"), true],
        ["and it is not clickable while that is true", shown.passive, true]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-21] A step that happens later, and the two faults on one card.**
   *
   * `delay` was a schema field nothing read. Five steps carry one; the two with a verb the engine
   * performs resolved **immediately**, and the audit called them finished because its gap map
   * tested for the field's presence rather than for a reader. *The Orchard* is *heal 4 to every
   * ally, two turns from now*. It healed **the caster**, **now** -- wrong person, wrong turn, and
   * the only clue was that the card looked like it had worked.
   *
   * Driven through the tray's own click, because the fix is that `#resolveStep` books instead of
   * resolving, and calling the engine directly would test the clock while skipping the thing that
   * was broken. The clock is then wound by real turns in a real fight: the sequence asserted is
   * `1, gone`, which is *one off at the start of the caster's next turn, fires at the start of the
   * one after* -- the field's own words, and the thing a round counter would have got wrong for
   * anybody not first in the order.
   */
  /*
   * **[BUILT 2026-11-21] A step that happens later, and the two faults on one card.**
   *
   * `delay` was a schema field nothing read. Five steps carry one; the two with a verb the engine
   * performs resolved **immediately**, and the audit called them finished because its gap map
   * tested for the field's presence rather than for a reader. *The Orchard* is *heal 4 to every
   * ally, two turns from now*. It healed **the caster**, **now** -- wrong person, wrong turn, and
   * the only clue was that the card looked like it had worked.
   *
   * What is driven here is the clock and the targets, against a real fight with a real initiative
   * order: the sequence asserted is `1, gone`, which is *one off at the start of the caster's next
   * turn, fires at the start of the one after* -- the field's own words, and the thing a round
   * counter would have got wrong for anybody not first in the order. The ally is a second
   * character because `alliesInRange` excludes the caster by the vocabulary's own distinction from
   * `selfAndAllies`, and a one-character board cannot tell *healed the right people* from *healed
   * somebody*.
   *
   * **The click is not driven, and the reason is worth recording.** Casting the card from the
   * spells pile reaches `#onPlaySlate` and the element, the handler and the document were all
   * verified correct -- the card is found, the action is wired, nothing refuses, no dialog waits --
   * and a synthetic click still did not resolve it. What a click would add here is the precedence
   * of two lines in `#resolveStep`, which validate.mjs pins directly ("a delayed step is booked
   * before the verb is looked at"), and what it would cost is a probe that fails on a frame of
   * animation. Same bargain the Sift dialog is left out under.
   */
  await probe("a step that happens two turns from now", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      /* A plain Goblin by name: the first npc in this world can be the Shaman, who carries a ward,
       * and the enemy here is only present to have a turn to pass to. */
      const npc = game.actors.find(a => a.name === "Goblin" && a.type === "npc")
        ?? game.actors.find(a => a.type === "npc");
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { SPELLS } = await import("/systems/cardrpg/module/graph.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      await hero.setFlag("cardrpg", "due", []);
      const pause = (ms = 700) => new Promise(done => setTimeout(done, ms));

      /*
       * **Linked, and the prototype token renamed with it.**  The first draft cloned the hero and
       * left the prototype token alone, so the ally's token was **unlinked** and carried the
       * hero's name: every figure on the board reported `actor.name === "Starter Warrior"`, the
       * heal landed on the token's own delta, and the probe -- reading Health off the base actor --
       * reported that nobody had been healed. The engine had been right the whole time.
       */
      const ally = await Actor.create({
        ...hero.toObject(), _id: null, name: "Probe Ally",
        prototypeToken: { ...hero.prototypeToken.toObject(), name: "Probe Ally", actorLink: true }
      }, { keepId: false });
      const made = [];
      const put = async (actor, x) => {
        const [doc] = await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1300 })).toObject()]);
        made.push(doc);
        return doc;
      };
      const ph = await put(hero, 700);
      await put(ally, 800);
      const pn = await put(npc, 1400);

      /* Wounded, so a heal is visible rather than capped away at full Health. */
      const max = ally.system.health.max;
      await ally.update({ "system.health.value": Math.max(1, max - 4) });
      const allyBefore = ally.system.health.value;
      const heroBefore = hero.system.health.value;

      const def = SPELLS.get("The Orchard");
      if (!def) return [["The Orchard is in the spell list", "no", "yes"]];

      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      await pause();

      /*
       * **The caster is the combatant's actor, which is the one the clock will tick.**
       * `onTurnStart` works on `turnOf(combat).actor`, and for an unlinked token that is the
       * token's own delta actor rather than the one in the sidebar -- so booking on the sidebar
       * actor and ticking the token's left the queue standing at 2 for ever. Asserted rather than
       * assumed, below, because if the two ever diverge in play this is where it will show.
       */
      const caster = combat.combatant?.actor ?? hero;
      const sameActor = caster.id === hero.id;

      /* The card's own step, booked the way `#resolveStep` books it. */
      await r.bookDelayed(caster, { step: def.effect, targets: [], source: { name: def.name } });
      const queue = () => caster.getFlag("cardrpg", "due") ?? [];
      const bookedCount = queue().length;
      const bookedLeft = queue()[0]?.turnsLeft ?? null;
      const allyAtCast = ally.system.health.value;
      const heroAtCast = hero.system.health.value;

      /* And who the same step would heal, which is the other half of the fix: this answered the
       * caster and ignored `targets` for both cards that name somebody. */
      const aimed = r.healTargets(caster, def.effect).map(a => a.name).sort().join(", ");

      /* Wind the fight on, recording what the queue says at the start of each of the CASTER's
       * turns. Bounded, because a probe that loops until something happens is a probe that hangs. */
      const seen = [];
      for (let i = 0; i < 10 && seen.length < 2; i++) {
        await combat.nextTurn();
        await pause();
        if (combat.combatant?.actor?.id !== hero.id) continue;
        seen.push(queue()[0]?.turnsLeft ?? "gone");
      }
      const allyAfter = ally.system.health.value;
      const heroAfter = hero.system.health.value;
      const leftOver = queue().length;
      /*
       * **The chat line, not the number.** `resolveHeal` draws fate for the amount, so *healed 4*
       * is *healed 4 plus a card* and can come out at 3 -- or at nothing, on a miss. A probe that
       * asserted the difference would be a probe that fails one run in several, which is worse
       * than no probe. What is not random is **who** was healed and **by what**, and that is the
       * half this fix is about.
       */
      const mended = game.messages.contents.slice(-8)
        .some(m => /heals Probe Ally/.test(m.content) && /The Orchard/.test(m.content));

      /* And nothing is owed across a fight. */
      await combat.delete();
      await pause();
      const afterFight = queue().length;

      for (const doc of made.reverse()) await doc.delete();
      await ally.delete();
      await hero.setFlag("cardrpg", "due", []);
      await caster.setFlag?.("cardrpg", "due", []);
      canvas.tokens?.releaseAll?.();

      return [
        ["the card is heal 4 to every ally, two turns out",
          `${def.effect?.delay}/${def.effect?.targets}`, "2/everyAlly"],
        ["the step it would heal is the ally and not the caster", aimed, "Probe Ally"],
        ["the figure taking the turn is the character itself", sameActor, true],
        ["booking it queues one step", bookedCount, 1],
        ["for two of the caster's turns", bookedLeft, 2],
        ["and heals nobody yet", `${allyAtCast - allyBefore},${heroAtCast - heroBefore}`, "0,0"],
        ["one comes off at the start of each of the caster's turns", seen.join(","), "1,gone"],
        ["and then the ally is mended by that card", mended, true],
        ["and is no worse off than before", allyAfter >= allyBefore, true],
        ["and the caster is not, because the card says allies", heroAfter - heroBefore, 0],
        ["the queue is empty afterwards", leftOver, 0],
        ["and nothing is owed across a fight", afterFight, 0]
      ];
    });
  });

  /*
   * **[FIXED 2026-11-21] A bill paid out of three purses that were never opened.**
   *
   * `cost.taint`, `cost.strain` and `cost.scale` were schema fields with content behind them and no
   * reader anywhere: four spells said they tainted their caster and did not, three said they
   * strained a deck and did not, and the five whose price scales were charged the rate rather than
   * the bill -- *The Shield Line* billed one Health for a line of four.
   *
   * What is driven here is the part a grep cannot see: **where the cards end up.** A Taint is a
   * card in a pile, and which pile depends on whether a god or a formula asked for it (core-rules
   * 8); a Strain is cards out of the hand and into the discard. Those are four documents moving
   * between six stacks, and the arithmetic in validate.mjs cannot tell a right answer from a
   * plausible one.
   *
   * **`payToCast` is called rather than clicked**, for the reason the delayed step records at
   * length: a synthetic click on a card in the spells pile never reaches `#onPlaySlate`, and the
   * precedence that a click would add is pinned in validate.mjs instead. The card's own NOTE is
   * read off the real DOM though, which is the half of a price that the player sees before paying
   * it -- and the half that stayed wrong for longest, since the spell card printed `costs N Health`
   * and nothing else while three other purses were being taken from.
   *
   * **The scene is squared for the duration.** `perAlly` has to count who is standing beside you,
   * and the smoke world's scene is gridless, so the one price that depends on the board cannot be
   * measured on it. Same precondition the reach probe makes, and put back the same way.
   */
  await probe("a bill paid out of three purses", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const { SPELLS, slateFieldsOf, spellKindOf } = await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      const { deckOf } = await import("/systems/cardrpg/module/decks.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      const scene = canvas.scene;
      const pause = (ms = 400) => new Promise(done => setTimeout(done, ms));

      /* A hand free, because a prepared spell is gestured and the Warrior holds sword and shield. */
      const held = hero.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "hands").map(i => i.id);
      for (const id of held) await hero.items.get(id)?.update({ "system.equipped": false });

      const wasGrid = scene.grid.type;
      if (wasGrid === CONST.GRID_TYPES.GRIDLESS) {
        await scene.update({ "grid.type": CONST.GRID_TYPES.SQUARE });
        await new Promise(done => Hooks.once("canvasReady", done));
      }

      /* Two allies, standing either side: `perAlly` bills per man and one man cannot tell a rate
       * from a total. A linked clone, because an unlinked one inherits the prototype's name and
       * every figure on the board then reads as the hero. */
      const ally = name => Actor.create({
        ...hero.toObject(), _id: null, name,
        prototypeToken: { ...hero.prototypeToken.toObject(), name, actorLink: true }
      }, { keepId: false });
      const mates = [await ally("Probe Left"), await ally("Probe Right")];
      const made = [];
      const put = async (actor, x, y) => {
        const [doc] = await scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc);
        return doc;
      };
      const row = 1300;
      await put(hero, 700, row);
      await put(mates[0], 600, row);
      await put(mates[1], 800, row);
      await pause();

      const give = async name => {
        const def = SPELLS.get(name);
        if (!def) return null;
        const [slate] = await hero.createEmbeddedDocuments("Item", [slateData({
          ...slateFieldsOf(def), kind: spellKindOf(def.pool ?? def.node), prepared: true
        }, "spell")]);
        return slate;
      };
      const slates = [];
      for (const name of ["The Shield Line", "The First Taste", "The Borrowed Hand",
        "Valtor's Own", "The War Drum"]) {
        const slate = await give(name);
        if (!slate) return [[`${name} is in the spell list`, "no", "yes"]];
        slates.push(slate);
      }
      const [line, firstTaste, borrowed, valtor, drum] = slates;

      const taintIn = which =>
        (deckOf(hero, which)?.cards?.contents ?? []).filter(c => c.type === "taint");
      const sizeOf = which => deckOf(hero, which)?.cards?.size ?? 0;
      const said = () => game.messages.contents.at(-1)?.content ?? "";
      const full = hero.system.health.max;

      /* ---- the scale: a Health a man, for two men ---- */
      await hero.update({ "system.health.value": full });
      const paidLine = await r.payToCast(hero, line);
      await pause();
      const afterLine = hero.system.health.value;
      const lineSaid = /2 Health \(per ally affected\)/.test(said());

      /*
       * And the same spell with the line gone: nobody covered is nothing to pay.
       *
       * **Prepared again first.**  [2026-11-24] A cast spends the preparation now, so casting the
       * same spell twice in one scene is exactly what the ruling forbids and `payToCast` refused
       * the second one -- correctly, and in all three runs. This probe is about what a **scaled
       * price** charges rather than about how often a spell may be cast, so the sleep is granted
       * rather than the rule bent: putting `drained` back is what a long rest does, and the probe
       * for the ruling itself asks `rest` to do it properly.
       */
      for (const doc of made.slice(1)) await doc.delete();
      made.length = 1;
      await pause();
      await line.update({ "system.drained": false });
      await hero.update({ "system.health.value": full });
      const paidAlone = await r.payToCast(hero, line);
      const afterAlone = hero.system.health.value;

      /* ---- the Taint, and which pile it lands in ---- */
      const bodyBefore = taintIn("actionDiscard").length;
      const mindBefore = taintIn("skillDiscard").length;
      await r.payToCast(hero, firstTaste);
      await pause();
      const bodyAfter = taintIn("actionDiscard").length;
      const tasteSaid = /1 body Taint/.test(said());
      await r.payToCast(hero, borrowed);
      await pause();
      const mindAfter = taintIn("skillDiscard").length;
      const handSaid = /1 mind Taint/.test(said());
      /* The card's own source, so a Taint in a pile can be traced to the spell that put it there. */
      const sourced = taintIn("actionDiscard").some(c => c.system.source === "The First Taste");

      /* ---- the Strain: cards out of the hand ---- */
      const hand = deckOf(hero, "actionHand");
      const handBefore = sizeOf("actionHand");
      const discardBefore = sizeOf("actionDiscard");
      /* `wholeHand` is the one bill with no choosing in it, so no dialog opens and the probe can
       * drive it. A flat Strain against a fuller hand asks which cards, and that dialog is left
       * undriven for the same reason the Sift one is. */
      const paidValtor = await r.payToCast(hero, valtor);
      await pause();
      const handAfter = sizeOf("actionHand");
      const discardAfter = sizeOf("actionDiscard");
      const valtorSaid = /Strain \d+ \(your whole hand\)/.test(said());

      /* ---- and a price that cannot be paid is refused, having taken nothing ---- */
      await hero.update({ "system.health.value": full });
      const healthBefore = hero.system.health.value;
      const refused = await r.payToCast(hero, drum);
      const healthKept = hero.system.health.value === healthBefore;
      const handKept = sizeOf("actionHand") === handAfter;

      /* ---- and the price is on the card before it is clicked ---- */
      await put(mates[0], 600, row);
      await pause();
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.openPiles = new Set(["spells"]);
      await tray.render();
      await pause(300);
      /* The note is in the card's TEXT, which is the lesson the timing probe paid for: a card says
       * things in two places and the note is the one that is not an attribute. */
      const card = [...document.querySelectorAll(".cr-card--spread")]
        .find(el => el.textContent.includes("The Shield Line"));
      const note = card ? card.textContent.replace(/\s+/g, " ").trim() : "not shown";

      /* ---- and put the world back ---- */
      tray.openPiles.clear();
      await tray.render();
      await tray.close();
      for (const slate of slates) await hero.deleteEmbeddedDocuments("Item", [slate.id]);
      for (const doc of made.reverse()) await doc.delete();
      for (const mate of mates) await mate.delete();
      for (const id of held) {
        await hero.items.get(id)?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      const taints = [...taintIn("actionDiscard"), ...taintIn("skillDiscard")].map(c => c.id);
      if (taints.length) {
        for (const which of ["actionDiscard", "skillDiscard"]) {
          const stack = deckOf(hero, which);
          const mine = (stack?.cards?.contents ?? []).filter(c => c.type === "taint").map(c => c.id);
          if (mine.length) await stack.deleteEmbeddedDocuments("Card", mine);
        }
      }
      await hero.update({ "system.health.value": full });
      if (scene.grid.type !== wasGrid) {
        await scene.update({ "grid.type": wasGrid });
        await new Promise(done => Hooks.once("canvasReady", done));
      }

      return [
        ["a Health a man, for a line of two", paidLine && full - afterLine, 2],
        ["and the chat line shows the working", lineSaid, true],
        ["the same spell with nobody beside you", paidAlone && full - afterAlone, 0],
        ["a god's Taint goes into the action discard", bodyAfter - bodyBefore, 1],
        ["and says which deck it is", tasteSaid, true],
        ["a formula's goes into the skill discard", mindAfter - mindBefore, 1],
        ["and says so too", handSaid, true],
        ["and the card knows what put it there", sourced, true],
        ["the whole hand, strained", paidValtor && handBefore > 0 && handAfter, 0],
        ["and every card of it in the discard", discardAfter - discardBefore, handBefore],
        ["and the chat line names the scale", valtorSaid, true],
        ["a Strain the hand cannot cover is refused", refused, false],
        ["and the refusal costs no Health", healthKept, true],
        ["and takes no cards", handKept, true],
        ["the card in the pile prints the whole price",
          /costs 1 Health \(per ally affected\)/.test(note), true]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-22] A state of your own, read off the real piles.**
   *
   * `whileState` was nine values on eleven steps with no reader anywhere, so *The Empty Deck*
   * promised *you cannot be harmed at all* and nothing knew when that was true. Six of the values
   * are read by `stateHolds` now and gated by `refusesState`.
   *
   * **Nothing here touches the draw pile, and two failed runs are why.** A card dealt out of a
   * deck stays in the deck flagged `drawn`, and the copy in the hand shares its id -- so a deck
   * refuses to pass one (*you may not pass a Card which has already been drawn*), and clearing the
   * flag to force it through puts a second document with that id in the discard, which is the
   * second error. The deck model is not the thing under test and the game never empties a draw
   * pile anyway: it deals from one. So this moves the hand and the discard, which is what playing
   * a turn does.
   *
   * **That restraint is what found the real bug.** Reading `cards.size` on a draw pile counts the
   * loaned-out placeholders, so *hand and draw pile both empty* could never have held in a real
   * game -- on the one card in the game built on it. `available` is the helper that knows this and
   * has since the first deal; the engine reads it now. The unit stub had handed the rule a number
   * and been believed, which is the whole argument for driving a thing in the world it runs in.
   *
   * `handAndDeckEmpty` is checked here in the half that discriminates -- an empty hand with a pile
   * behind it is NOT the state -- and the both-empty half is in validate.mjs, where a draw pile can
   * be empty without asking Foundry to do something it never does.
   */
  await probe("a state of your own, read off the real piles", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const d = await import("/systems/cardrpg/module/decks.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const { SPELLS, slateFieldsOf, spellKindOf } =
        await import("/systems/cardrpg/module/graph.mjs");
      const { slateData } = await import("/systems/cardrpg/module/setup.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      const pause = (ms = 300) => new Promise(done => setTimeout(done, ms));
      const scene = canvas.scene;

      const myHand = d.deckOf(hero, "actionHand");
      const myPile = d.deckOf(hero, "action");
      const myBin = d.deckOf(hero, "actionDiscard");
      const held = stack => stack?.cards?.size ?? 0;
      /* The hand as found, so it can be put back card for card. */
      const dealt = (myHand?.cards?.contents ?? []).map(c => c.id);
      const began = dealt.length;
      if (began < 2) return [[`the hero was dealt a hand to empty (${began})`, "no", "yes"]];

      /* ---- the hand, from three sizes of it ---- */
      await d.move(myHand, myBin, dealt);
      await pause();
      const pairFalse = r.stateHolds(hero, "handAndDeckEmpty");
      const emptied = [r.stateHolds(hero, "handEmpty"), r.stateHolds(hero, "oneCard")].join(",");

      await d.move(myBin, myHand, dealt.slice(0, 1));
      await pause();
      const exactlyOne = [r.stateHolds(hero, "oneCard"), r.stateHolds(hero, "handEmpty")].join(",");

      await d.move(myBin, myHand, dealt.slice(1, 2));
      await pause();
      const nowTwo = [held(myHand), r.stateHolds(hero, "oneCard")].join(",");

      /* And the two numbers a draw pile has, which is the bug in one row: the printed contents,
       * and what is really left to draw. No hard count -- the hand size is the world's business. */
      const pileReads = d.available(myPile).length < held(myPile)
        ? "fewer than the deck prints" : `${d.available(myPile).length} of ${held(myPile)}`;

      /* ---- the hands that hold things ---- */
      const inHand = hero.items.filter(i => i.type === "item" && i.system.equipped
        && i.system.equippedSlot === "hands").map(i => i.id);
      const armed = r.stateHolds(hero, "handsEmpty");
      for (const id of inHand) await hero.items.get(id)?.update({ "system.equipped": false });
      await pause();
      const bare = [r.stateHolds(hero, "handsEmpty"), hero.system.handsUsed].join(",");

      /* ---- the deck's own floor, which is the number the sheet shows ---- */
      const deck = hero.system.actionDeck;
      const thinNow = r.stateHolds(hero, "thinDeck");
      const floorReads = `${deck.min}`;

      /* ---- and the board, which is the one state that asks the canvas ---- */
      const wasGrid = scene.grid.type;
      if (wasGrid === CONST.GRID_TYPES.GRIDLESS) {
        await scene.update({ "grid.type": CONST.GRID_TYPES.SQUARE });
        await new Promise(done => Hooks.once("canvasReady", done));
      }
      const made = [];
      const put = async (actor, x, y) => {
        const [doc] = await scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y })).toObject()]);
        made.push(doc);
        return doc;
      };
      /* Linked, because an unlinked clone inherits the prototype's name and every figure on the
       * board then reads as the hero -- the same trap the price probe records. */
      const mate = await Actor.create({
        ...hero.toObject(), _id: null, name: "Probe Beside",
        prototypeToken: { ...hero.prototypeToken.toObject(), name: "Probe Beside", actorLink: true }
      }, { keepId: false });
      await put(hero, 700, 1300);
      await pause();
      const alone = r.stateHolds(hero, "noAllyNear");
      await put(mate, 800, 1300);
      await pause();
      const beside = r.stateHolds(hero, "noAllyNear");
      /* Four squares off is outside the 2 the card names, so the state comes back. */
      await made[1].update({ x: 1100, y: 1300 });
      await pause();
      const farOff = r.stateHolds(hero, "noAllyNear");

      /* ---- the gate, on a real prepared spell ---- */
      const def = SPELLS.get("Nothing to Carry");
      if (!def) return [["Nothing to Carry is in the spell list", "no", "yes"]];
      const [carry] = await hero.createEmbeddedDocuments("Item", [slateData({
        ...slateFieldsOf(def), kind: spellKindOf(def.pool ?? def.node), prepared: true
      }, "spell")]);
      /* Hands are empty at this point, so the state holds and the cast is not refused. */
      const letThrough = r.refusesState(hero, carry, { what: "casting it" });

      /* ---- and the card says so before it is clicked ---- */
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      tray.openPiles = new Set(["spells"]);
      await tray.render();
      await pause(400);
      const faceOf = () => [...(tray.element?.querySelectorAll(".cr-card") ?? [])]
        .find(el => el.textContent.includes("Nothing to Carry"));
      const live = faceOf();
      const printed = /While both hands are empty/.test(live?.textContent ?? "");
      const litNow = /While both hands are empty \u2014 now/.test(live?.textContent ?? "");
      const clickableNow = !(live?.classList.contains("cr-card--passive") ?? true);

      /* And a sword back in hand, which must turn the same card off. */
      for (const id of inHand) {
        await hero.items.get(id)?.update({ "system.equipped": true, "system.equippedSlot": "hands" });
      }
      await tray.render();
      await pause(400);
      const refusedArmed = r.refusesState(hero, carry, { what: "casting it" });
      const greyed = faceOf()?.classList.contains("cr-card--passive") ?? false;
      const stillPrinted = /While both hands are empty/.test(faceOf()?.textContent ?? "");

      /* ---- and put the world back ---- */
      tray.openPiles.clear();
      await tray.render();
      await tray.close();
      await hero.deleteEmbeddedDocuments("Item", [carry.id]);
      for (const doc of made.reverse()) await doc.delete();
      await mate.delete();
      if (scene.grid.type !== wasGrid) {
        await scene.update({ "grid.type": wasGrid });
        await new Promise(done => Hooks.once("canvasReady", done));
      }
      await d.move(myBin, myHand, dealt.filter(id => myBin.cards?.get(id)));
      await pause();
      const restored = held(myHand);

      return [
        ["an emptied hand is empty, and is not one card", emptied, "true,false"],
        ["and an empty hand with a pile behind it is not the pair", pairFalse, false],
        ["one card in hand is exactly one", exactlyOne, "true,false"],
        ["and two cards are not", nowTwo, "2,false"],
        ["the pile is counted without the cards on loan", pileReads, "fewer than the deck prints"],
        ["a sword and a shield are not empty hands", armed, false],
        ["and nothing held is, by the number the sheet derives", bare, "true,0"],
        ["a starter deck is not pruned to its floor", thinNow, false],
        ["and the floor it would have to reach", floorReads, "12"],
        ["nobody beside you is nobody near", alone, true],
        ["an ally one square off is near", beside, false],
        ["and four squares off is not", farOff, true],
        ["the cast is allowed while the state holds", letThrough, false],
        ["and refused once your hands are full", refusedArmed, true],
        ["the card prints the state it waits on", printed, true],
        ["and marks it while you are in it", litNow, true],
        ["and is clickable while you are", clickableNow, true],
        ["and greys once you are not", greyed, true],
        ["and still says which state, so the rule is readable either way", stillPrinted, true],
        ["and the hand went back as it was", restored, began]
      ];
    });
  });

  /*
   * **[BUILT 2026-11-22] A Read that aims a draw.**
   *
   * `readDeck` named whose fate deck a Read looks at and nothing read it, while the two formulas
   * whose Read is the whole action wrote `verb: "foresee"` beside it -- a **different keyword**,
   * which reveals an NPC type's intent card. And the field could not have been wired first, because
   * a fate deck had no order: every draw went through `moveRandom`.
   *
   * **The row this probe exists for is the fifth one.** Arranging the top of a deck and then
   * drawing from it is the only thing that proves a Read does anything at all, and it crosses three
   * routines that each have a plausible wrong version: `reorderTop` could move the block up the
   * deck, `topOf` could read the wrong end, and `moveTop` could hand its cards back in the order
   * `Cards#pass` felt like. A grep sees none of that and the unit stub sees it in a stack it made
   * up; this draws a real card off a real Cards document and checks it is the one that was put on
   * top.
   *
   * **The reorder dialog is not driven**, the same bargain the Sift dialog and the delayed step are
   * left under: it is modal, and what it decides is an order this probe arranges directly instead.
   * `resolveRead` IS driven, through the Read of 1 that core-rules 6 says opens no dialog at all --
   * so the whole path runs, deck choice included.
   */
  await probe("a Read, and the draw it aims", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const r = await import("/systems/cardrpg/module/resolve.mjs");
      const d = await import("/systems/cardrpg/module/decks.mjs");
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      const npc = game.actors.find(a => a.type === "npc");
      for (const t of CardRPGTray.openTrays) await t.close();
      for (const c of [...game.combats]) await c.delete();
      const pause = (ms = 400) => new Promise(done => setTimeout(done, ms));

      const fate = d.deckOf(hero, "fate");
      const theirs = d.deckOf(npc, "fate");
      if (!fate || !theirs) return [["both sides have a fate deck", "no", "yes"]];

      /* ---- the top of a deck is the front of its order ---- */
      const top3 = d.topOf(fate, 3).map(c => d.cardName(c));
      const sorted = d.topOf(fate, 3).map(c => c.sort);
      /*
       * **`>` and not `>=`, which is the row that hid this for a fortnight.**
       * **[FIXED 2026-12-01]**
       *
       * Three cards all holding `sort` 0 are non-decreasing, so this passed on a deck that had **no
       * order at all** -- which every deck in a freshly built world had, because `resync` rebuilt a
       * deck's cards and never shuffled them. The row said *they come back in the deck's own order*
       * and what it actually asserted was *they are not in reverse order*, which is true of a tie.
       *
       * A strict comparison is the whole fix: distinct sorts are what an order IS here, and the
       * next two rows -- an arrangement that sticks and a draw that takes it -- are the rules that
       * silently did nothing without one.
       */
      const inOrder = sorted.every((n, k) => k === 0 || n > sorted[k - 1]);
      const readsThree = d.topOf(fate, 3).length;

      /* ---- an order put back is an order kept ---- */
      const was = d.topOf(fate, 3).map(c => c.id);
      await d.reorderTop(fate, [was[2], was[0], was[1]]);
      await pause();
      const nowTop = d.topOf(fate, 3).map(c => c.id);
      const arranged = nowTop.join(",") === [was[2], was[0], was[1]].join(",");
      /* And the card BELOW what was read has not moved, because a Read arranges what it looked at
       * and may not bring a card up the deck. */
      const fourth = d.topOf(fate, 4)[3];
      const stillFourth = !!fourth && !was.includes(fourth.id);

      /* ---- and the draw takes the card that was put on top ---- */
      const wanted = d.cardName(fate.cards.get(nowTop[0]));
      const drew = await d.drawFate(hero, 0);
      await pause();
      const drewWanted = d.cardName(drew.drawn[0]) === wanted;
      /* Which is the whole mechanic in one line: the order a Read arranges is the order the cards
       * come off in. Under `moveRandom` this row would pass one time in twenty. */

      /* ---- a Read, through the routine, on somebody else's deck ---- */
      const place = async (actor, x) =>
        (await canvas.scene.createEmbeddedDocuments("Token",
          [(await actor.getTokenDocument({ x, y: 1600 })).toObject()]))[0];
      const ph = await place(hero, 1000);
      const pn = await place(npc, 1200);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant", [
        { tokenId: ph.id, sceneId: canvas.scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: pn.id, sceneId: canvas.scene.id, actorId: npc.id, initiative: 10 }
      ]);
      await combat.startCombat();
      await pause(700);

      /* `other` is every fate deck in the fight but your own, which is where *a Divinator may never
       * read their own* lives. One NPC type in this fight, so one deck and no dialog. */
      const theirTopWas = d.topOf(theirs, 1).map(c => d.cardName(c)).join("");
      const myTopWas = d.topOf(fate, 1).map(c => c.id).join("");
      const before = game.messages.size;
      const done = await r.resolveRead(hero, { step: { read: 1, readDeck: "other" }, targets: [] });
      await pause();
      const whose = done.map(x => x.whose).join(", ");
      const sawTheirs = done.some(x => x.names.join("") === theirTopWas);
      const myTopKept = d.topOf(fate, 1).map(c => c.id).join("") === myTopWas;
      /* Two messages: the cards to the player and the GM, and a line the table can see saying a
       * Read happened without saying what it found. */
      const said = game.messages.contents.slice(-2);
      const whispered = (said[0]?.whisper ?? []).length > 0;
      const open = (said[1]?.whisper ?? []).length === 0;
      const openIsQuiet = !new RegExp(theirTopWas.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .test(said[1]?.content ?? "");
      const spoke = game.messages.size - before;

      /* And a Read with nobody else in the fight finds no deck rather than reading your own. */
      for (const c of [...game.combats]) await c.delete();
      await pause();
      const alone = await r.resolveRead(hero, { step: { read: 1, readDeck: "other" }, targets: [] });

      /* ---- and put the world back ---- */
      for (const doc of [pn, ph]) await doc.delete();
      /* The drawn card back into the deck, and both decks shuffled: a probe that leaves a fate
       * deck one card short leaves the next probe's odds different from the one before it. */
      await d.reshuffleFate(hero);
      await d.reshuffleFate(npc);
      await pause();

      return [
        ["the top of a fate deck reads three", readsThree, 3],
        ["and they come back in the deck's own order", inOrder, true],
        ["and they are real cards", top3.every(n => n && n !== "?"), true],
        ["an order put back is the order kept", arranged, true],
        ["and the card below them did not move", stillFourth, true],
        ["and the draw takes the card put on top", drewWanted, true],
        ["a Read reaches somebody else's deck", whose, npc.system.kind || npc.name],
        ["and sees what is really on it", sawTheirs, true],
        ["and never touches your own", myTopKept, true],
        ["the cards are whispered", whispered, true],
        ["and the table is told a Read happened", open, true],
        ["without being told what it found", openIsQuiet, true],
        ["and that is two messages, not three", spoke, 2],
        ["and with nobody else in the fight, no deck is read", alone.length, 0]
      ];
    });
  });

  /*
   * **A deck with no order is given one, and Read did nothing without it.**
   * **[FIXED 2026-12-01]**
   *
   * A deck's order is its `sort` values: `topOf` sorts by them, `moveTop` deals off the front of
   * that order, and `reorderTop` -- a **Read** -- redeals the values the cards already hold. So a
   * deck whose cards all hold the same value has no order, and in the live world **every deck did**:
   * the hero's fate deck 1 distinct value across 20 cards, the skill deck 1 of 15, a creature's
   * intents 1 of 11.
   *
   * Two shipped rules did nothing. **Read N** arranged nothing -- redealing one value over itself.
   * And the **shuffle a new deck gets** was absent: with no order to sort by, `topOf` falls through
   * to the collection, which is creation order, so the twenty faces came off in the sequence the
   * content file writes them. `makeCards` shuffles a deck it CREATES and says why; `resync`
   * rebuilds a deck's cards and did not -- and a world is created once and **resynced on every
   * release**.
   *
   * **The dead state is planted rather than hoped for**, because by the time this probe runs the
   * engine has already repaired the deck through an earlier draw -- which is the fix working, and
   * is exactly why the state has to be rebuilt to measure it. Every sort is put back at the end.
   *
   * Four questions: that the state is reachable at all, that a Read does nothing in it, that the
   * repair fixes it and leaves an ordered deck alone, and that a fate draw repairs it unasked --
   * the last being the one that matters, because nothing else reaches a fate deck before its first
   * twenty draws.
   */
  await probe("a deck with no order is given one", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const fate = LIVE.deckOf(hero, "fate");
      const discard = LIVE.deckOf(hero, "fateDiscard");
      if (!fate || !discard || fate.cards.size < 4) return { ready: false };

      const was = [...fate.cards].map(c => ({ _id: c.id, sort: c.sort ?? 0 }));
      const flatten = () => fate.updateEmbeddedDocuments("Card",
        was.map(c => ({ _id: c._id, sort: 0 })));
      const distinct = () => new Set(LIVE.available(fate).map(c => c.sort ?? 0)).size;

      /* 1. the dead state, and what a Read does in it. */
      await flatten();
      const dead = distinct();
      const pool = LIVE.topOf(fate, 3);
      await LIVE.reorderTop(fate, [pool[2].id, pool[0].id, pool[1].id]);
      const movedWhileDead = LIVE.topOf(fate, 1)[0]?.id === pool[2].id;

      /* 2. the repair, and that it is a no-op on a deck that has an order. */
      const repaired = await LIVE.orderDeck(fate);
      const after = distinct();
      const places = LIVE.available(fate).length;
      const again = await LIVE.orderDeck(fate);

      /* 3. and a Read sticks now. */
      const pool2 = LIVE.topOf(fate, 3);
      await LIVE.reorderTop(fate, [pool2[2].id, pool2[0].id, pool2[1].id]);
      const movedNow = LIVE.topOf(fate, 1)[0]?.id === pool2[2].id;

      /* 4. and the draw repairs it without being asked, which is the fate deck's only chance. */
      await flatten();
      const beforeDraw = distinct();
      const drew = await LIVE.drawFate(hero, 0);
      const afterDraw = distinct();
      const back = (drew?.drawn ?? []).map(c => c.id).filter(id => discard.cards.get(id));
      if (back.length) await LIVE.move(discard, fate, back);

      await fate.updateEmbeddedDocuments("Card", was);
      return { ready: true, dead, movedWhileDead, repaired, after, places, again, movedNow,
        beforeDraw, afterDraw, held: fate.cards.size, wanted: was.length };
    });
    if (!out.ready) return [["the hero has a fate deck to read", false, true]];
    return [
      ["a deck can hold one sort value for all of it", out.dead, 1],
      ["and a Read arranges nothing while it does", out.movedWhileDead, false],
      ["the repair says it had to act", out.repaired, true],
      ["and every card comes out with its own place in the order", out.after, out.places],
      ["and it does nothing to a deck that already has one", out.again, false],
      ["a Read sticks once the deck has an order", out.movedNow, true],
      ["a fate draw repairs the order unasked",
        `${out.beforeDraw} then ${out.afterDraw > 1 ? "an order" : out.afterDraw}`,
        "1 then an order"],
      ["and the deck is handed back as it was found", out.held, out.wanted]
    ];
  });

  /*
   * **The round deals the hand, and the turn tops it up.**  **[BUILT 2026-11-22]**
   *
   * core-rules 3 step 1 is *refill*, and the engine did not do it: drawing was a button in the
   * HUD corner, so a fight began with five empty hands and a rule nobody could find. Both fills
   * are driven here through a REAL encounter rather than by calling `dealTurnHand`, because what
   * was missing was never the function -- it was the wiring, and a probe that calls the function
   * proves the half that was already fine. That is the same lesson *the HUD belongs to the fight*
   * is written under, in this file, forty probes up.
   */
  await probe("the round deals, and nobody presses anything", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      const size = hero.system.handSize?.max ?? 5;

      /* An empty hand, so a deal is the only thing that can fill it. */
      const discard = LIVE.deckOf(hero, "actionDiscard");
      if (hand.cards.size) await LIVE.move(hand, discard, hand.cards.map(c => c.id));
      const before = hand.cards.size;

      /*
       * **Linked, and the probe is wrong without it.** An unlinked token's actor is a synthetic
       * copy carrying its own uuid, so the figure in the fight is not the document this probe
       * reads afterwards: the hand filled (the decks are shared by id) and the turn's marker
       * went onto the copy. A player character's token is linked, which is the case being tested.
       */
      const token = (await hero.getTokenDocument({ x: 1400, y: 1400, actorLink: true }))
        .toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();

      /* The deal is a chain of awaits hanging off a hook nobody awaits, so this waits for the
       * hand to stop changing rather than betting on a number of milliseconds. */
      const held = async () => {
        let last = -1;
        let same = 0;
        for (let i = 0; i < 40 && same < 3; i++) {
          await new Promise(r => setTimeout(r, 100));
          const n = hand.cards.size;
          same = n === last ? same + 1 : 0;
          last = n;
        }
        return last;
      };
      const dealt = await held();

      /* And the corner says so, on the screen, which is the half a flag check cannot see. */
      const tray = game.cardrpg.openTray(hero);
      tray.side = "action";
      await tray.render();
      await LIVE.drawn(".cr-hud__decks--action .cr-pile");
      const corner = document.querySelector(".cr-hud__decks--action .cr-pile");
      const spent = corner?.classList.contains("cr-pile--spent") ? "dimmed" : "live";
      const says = corner?.querySelector(".cr-pile__state")?.textContent.trim();
      /*
       * **Read after the render, not after the cards.** The deal is a chain of awaits hanging off
       * a hook nobody holds, and the flag is written at the end of it -- so a hand that has
       * stopped growing is not yet a turn that has been marked. First time round this read a
       * `null` and reported a marker that was written 200ms later.
       */
      const marked = hero.getFlag("cardrpg", "dealtAt");

      /* The top-up: spend a card the way a reaction does, and start the turn again. */
      const [one] = hand.cards.contents;
      if (one) await LIVE.move(hand, discard, [one.id]);
      const thinned = hand.cards.size;
      await combat.nextRound();
      const refilled = await held();

      await combat.delete();
      await placed.delete();
      await hero.unsetFlag("cardrpg", "dealtAt");
      /*
       * **And wait for the fight to finish ending.** `deleteCombat` runs `afterCombat`, which
       * moves every card back, and nothing awaits it -- so the next probe's `settle` refilled a
       * hand that was being emptied underneath it, and the deck layer threw *Card does not
       * exist* in a probe about something else entirely.
       */
      await new Promise(r => setTimeout(r, 1500));

      return [
        ["the hand starts empty", before, 0],
        ["beginning a fight fills it", dealt, size],
        ["and the turn is marked on the actor, where every client can read it",
          typeof marked === "string" && marked.length > 0, true],
        ["the deck corner is dimmed", spent, "dimmed"],
        ["and says what it did", says ?? "nothing", "cards dealt"],
        ["a card spent between turns leaves the hand short", thinned, size - 1],
        ["and the next turn brings it back to size", refilled, size]
      ];
    });
  });

  await probe("a figure that is down", async () => {
    return page.evaluate(async () => {
      const { hero, copyActor, deckOf, available } = LIVE;
      const { buildCharacterDecks } = await import("/systems/cardrpg/module/setup.mjs");
      const { applyHarm } = await import("/systems/cardrpg/module/harm.mjs");
      const { dyingState } = await import("/systems/cardrpg/module/dying.mjs");
      const wait = async predicate => {
        for (let i = 0; i < 80; i++) {
          if (predicate()) return true;
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        return false;
      };
      const patient = await copyActor(hero, "Dying probe patient");
      await buildCharacterDecks(patient);
      await hero.update({ "system.stamina.value": hero.system.stamina.max });
      const scene = canvas.scene;
      const [rescuerToken, patientToken] = await LIVE.createInOrder("actorId", scene, "Token", await Promise.all(
        [hero, patient].map(async (actor, i) => (await actor.getTokenDocument({
          x: 1500 + i * scene.grid.size, y: 1500, actorLink: true, hidden: false
        })).toObject())
      ));
      const combat = await Combat.create({ scene: scene.id, active: true });
      const [, place] = await LIVE.createInOrder("tokenId", combat, "Combatant", [
        { tokenId: rescuerToken.id, sceneId: scene.id, actorId: hero.id, initiative: 20 },
        { tokenId: patientToken.id, sceneId: scene.id, actorId: patient.id, initiative: 10 }
      ]);
      const fate = deckOf(patient, "fate");
      const pin = async predicate => {
        const top = available(fate).find(predicate);
        if (!top) throw new Error("Expected card missing from the Fate deck");
        await top.update({ sort: Math.min(...available(fate).map(card => card.sort)) - 1000 });
        return top.system.value;
      };
      await combat.startCombat();
      await wait(() => hero.getFlag("cardrpg", "dealtAt")?.endsWith(":0"));
      try {
        await patient.update({ "system.health.value": 0 });
        const downOverlay = await wait(() => patient.statuses.has("unconscious"));
        const canAct = !patient.system.noTurn || !patient.system.noReactions;
        const downProne = patient.system.activeConditions.some(condition => condition.key === "prone");
        await pin(card => !card.system.special && card.system.value !== 0);
        const discard = deckOf(patient, "fateDiscard");
        const beforeDraw = discard.cards.size;
        await combat.nextTurn();
        await wait(() => discard.cards.size > beforeDraw);
        const drawCount = discard.cards.size - beforeDraw;
        const afterNumber = patient.system.health.value;

        await pin(card => card.system.special === "crit");
        await combat.nextRound();
        await combat.nextTurn();
        const critical = await wait(() => patient.system.health.value === 1 && !patient.statuses.has("unconscious"));
        const retained = combat.combatants.get(place.id)?.initiative;

        await patient.update({ "system.health.value": 0 });
        await wait(() => patient.statuses.has("unconscious"));
        await pin(card => card.system.special === "miss");
        await combat.nextRound();
        await combat.nextTurn();
        const killed = await wait(() => dyingState(patient) === "dead" && place.isDefeated);
        const deadHeal = await LIVE.resolveHeal(hero, { amount: 5, target: patient, flat: true });
        await patient.update({ "system.health.value": 3 });
        await wait(() => !patient.statuses.has("dead") && !patient.getFlag("cardrpg", "dyingState"));
        await patient.update({ "system.health.value": 0 });
        await wait(() => patient.statuses.has("unconscious"));
        await combat.nextRound();
        const hand = deckOf(hero, "actionHand");
        await wait(() => hand.cards.some(card => card.type === "action" && card.system.primary?.length));
        const card = hand.cards.find(card => card.type === "action" && card.system.primary?.length);
        const stamina = hero.system.stamina.value;
        patientToken.object.setTarget(true, { releaseOthers: true });
        const tray = game.cardrpg.openTray(hero);
        tray.side = "action";
        tray.staged = [{ cardId: card.id, half: "primary" }];
        await tray.render();
        const button = '[data-action="stabilize"]';
        await LIVE.drawn(button, tray);
        tray.element.querySelector(button).click();
        const rescued = await wait(() => dyingState(patient) === "stable" && hero.system.stamina.value === stamina - 1);
        const paid = !hand.cards.has(card.id);
        const stableBefore = discard.cards.size;
        await combat.nextTurn();
        await wait(() => combat.getFlag("cardrpg", "turnDone")?.endsWith(":1"));
        const stableNoDraw = discard.cards.size === stableBefore;
        await combat.delete();
        const recovered = await wait(() => patient.system.health.value === 1);

        const modifier = await pin(card => !card.system.special && card.system.value > 0);
        await patient.update({ "system.health.value": patient.system.health.max, "system.block": 10 });
        const base = patient.system.health.value;
        const result = await game.cardrpg.hazards.fall(patient, 3, { unit: "m" });
        const afterFall = patient.system.health.value;
        const prone = patient.system.activeConditions.some(condition => condition.key === "prone");
        const stillBlocked = patient.system.block;
        const beforeShortDrop = discard.cards.size;
        await game.cardrpg.hazards.fall(patient, 9);
        const shortDropDraws = discard.cards.size - beforeShortDrop;
        await pin(card => card.system.special === "crit");
        const smoke = await game.cardrpg.hazards.damage(patient, 2, { name: "Smoke" });
        await pin(card => !card.system.special && card.system.value < 0);
        const exposure = await game.cardrpg.hazards.damage(patient, 1, { name: "Exposure" });
        await patient.update({ "system.health.value": 0 });
        const { stabilize } = await import("/systems/cardrpg/module/dying.mjs");
        await stabilize(patient);
        await applyHarm(patient, 1);
        const wasDying = dyingState(patient);
        await applyHarm(patient, 1);
        return [
          ["0 Health marks Unconscious", downOverlay, true],
          ["Unconscious blocks actions and reactions", canAct, false],
          ["an unconscious character is Prone", downProne, true],
          ["a dying turn draws one Fate card", drawCount, 1],
          ["a printed number does not restore Health", afterNumber, 0],
          ["Critical wakes the character at 1 Health", critical, true],
          ["the same initiative place survives recovery", retained, 10],
          ["Miss kills and sets Foundry's defeated state", killed, true],
          ["ordinary healing cannot revive the dead", deadHeal, null],
          ["Stabilize costs one Stamina and leaves the target at 0", rescued, true],
          ["Stabilize discards the staged primary card", paid, true],
          ["a stabilized character skips the Fate draw", stableNoDraw, true],
          ["a stabilized character wakes when combat ends", recovered, true],
          ["a 3-metre fall deals 2 plus the Fate number", result.dealt, 2 + modifier],
          ["the fall writes that Health loss", afterFall, base - result.dealt],
          ["a fall bypasses Block", stillBlocked, 10],
          ["a damaging fall leaves the patient Prone", prone, true],
          ["a safe drop shorter than 10 feet uses no Fate card", shortDropDraws, 0],
          ["Critical leaves the smoke's base damage unchanged", smoke.dealt, 2],
          ["a negative Fate card can reduce exposure damage to zero", exposure.dealt, 0],
          ["damage makes a stable character dying", wasDying, "dying"],
          ["further damage kills a dying character", dyingState(patient), "dead"]
        ];
      } finally {
        if (game.combats.has(combat.id)) await combat.delete();
        await scene.deleteEmbeddedDocuments("Token", [rescuerToken.id, patientToken.id]);
        await patient.delete();
        await LIVE.afterFight();
      }
    });
  });

  await probe("a carried Lantern lights its token", async () => {
    return page.evaluate(async () => {
      const { hero } = LIVE;
      const { groundAt } = await import("/systems/cardrpg/module/ground.mjs");
      const wait = async predicate => {
        for (let i = 0; i < 80; i++) {
          if (predicate()) return true;
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        return false;
      };
      const scene = canvas.scene;
      const [token] = await scene.createEmbeddedDocuments("Token", [(await hero.getTokenDocument({
        x: 1500, y: 1500, actorLink: true, hidden: false
      })).toObject()]);
      const pack = game.packs.get("cardrpg.items");
      const entry = pack.index.find(item => item.name === "Lantern");
      const data = (await pack.getDocument(entry._id)).toObject();
      delete data._id;
      data.system.equipped = true;
      data.system.equippedTo = "hands";
      const [lantern] = await hero.createEmbeddedDocuments("Item", [data]);
      const light = () => scene.lights.get(token.id);
      const tray = game.cardrpg.openTray(hero);
      try {
        const toggle = async () => {
          const selector = `[data-action="toggleLight"][data-slate-id="${lantern.id}"]`;
          await LIVE.drawn(selector, tray);
          return tray.element.querySelector(selector);
        };
        tray.openPiles.add("items");
        await tray.render();
        const button = await toggle();
        button.click();
        const lit = await wait(() => light()?.object?.lightSource?.shape);
        const owns = light()?.getFlag("cardrpg", "carriedLight") === token.id;
        const radius = [light()?.config.bright, light()?.config.dim];
        const start = light()?.x;
        await token.update({ x: token.x + 2 * scene.grid.size });
        const destination = start + 2 * scene.grid.size;
        await wait(() => light()?.x === destination);
        const followed = light()?.x;
        const { x, y } = light();
        const [shade] = await scene.createEmbeddedDocuments("Region", [{
          name: "Ordinary shadow", shapes: [{ type: "rectangle", x: x - 10, y: y - 10, width: 20, height: 20 }],
          flags: { cardrpg: { ground: { effects: ["shadowed"] } } }
        }]);
        const cleared = await wait(() => !groundAt(scene, { x, y }, token.level).effects.has("shadowed"));
        const size = scene.grid.size;
        const point = { x: x + size, y };
        const reaches = () => light()?.object?.lightSource?.shape?.contains(point.x, point.y);
        const beforeWall = await wait(reaches);
        const [wall] = await scene.createEmbeddedDocuments("Wall", [{
          c: [x + size / 2, y - size * 4, x + size / 2, y + size * 4], levels: [token.level],
          light: CONST.EDGE_SENSE_TYPES.NORMAL
        }]);
        const blocked = await wait(() => reaches() === false);
        await wall.delete();
        await token.update({ hidden: true });
        const hidden = await wait(() => light()?.hidden);
        await token.update({ hidden: false });
        const visible = await wait(() => light()?.hidden === false);
        (await toggle()).click();
        const doused = await wait(() => !light());
        const shadowAgain = groundAt(scene, { x, y }, token.level).effects.has("shadowed");
        await shade.delete();
        return [
          ["Light creates a native scene light", lit && owns, true],
          ["the Lantern shines brightly to 2 squares and dimly to 4", radius.join(","), [2, 4].map(n => n * scene.grid.distance).join(",")],
          ["the light follows its token", followed, destination],
          ["lit squares lose ordinary shadow", cleared, true],
          ["walls clip the native light's footprint", beforeWall && blocked, true],
          ["a hidden token's light is hidden too", hidden && visible, true],
          ["Douse removes the scene light", doused, true],
          ["ordinary shadow returns after dousing", shadowAgain, true]
        ];
      } finally {
        await lantern.delete();
        await token.delete();
      }
    });
  });

  /*
   * **A caster's column still fits.**  **[FIXED 2026-11-22]**
   *
   * The probe above this file's deck-fitting one measures three piles and a deck corner, which is
   * what a Warrior has. **A caster has four piles**, because the spell book is a deck -- and the
   * card size was divided by a literal 4, so the fifth card went off the bottom of the screen and
   * the Conditions pile with it. Measured at 1366x768, the smallest window Foundry will run in.
   *
   * The spell is made and deleted here rather than left on the hero: every probe after this one
   * would otherwise be looking at a different column from the one it was written against.
   */
  await probe("the decks fit a caster's window", async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(async () => {
      await LIVE.hero.createEmbeddedDocuments("Item",
        [{ name: "Probe Formula", type: "spell", system: { prepared: true } }]);
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__decks--action", { timeout: 20000 });
    const rows = await page.evaluate(async () => {
      /*
       * **Wait until the column has stopped moving.**  [2026-11-22]
       *
       * The host styles every `button` with `transition: 0.5s` -- all properties -- and a deck
       * pile is a button, so a render that changes a card's size slid it to the new one over half
       * a second. This probe measured inside that window and reported a pile a few percent out of
       * true, by a different few percent on each of three runs, while the arithmetic it was
       * testing was right the whole time. **A measurement of something in motion is a measurement
       * of nothing.** The system turns that transition off for a pile now; this waits as well,
       * because the next thing to animate will not be a pile.
       */
      const box = sel => document.querySelector(sel)?.getBoundingClientRect();
      let was = -1;
      let still = 0;
      for (let i = 0; i < 40 && still < 3; i++) {
        await new Promise(r => requestAnimationFrame(r));
        const now = Math.round(box(".cr-hud__decks--left")?.bottom ?? 0);
        still = now === was ? still + 1 : 0;
        was = now;
      }

      const left = box(".cr-hud__decks--left");
      const action = box(".cr-hud__decks--action");
      const piles = [...document.querySelectorAll(".cr-hud__decks--left .cr-pile")]
        .map(p => p.querySelector(".cr-pile__label")?.textContent.trim());
      /*
       * Off the layer the column is actually in, not the first one in the document: two trays can
       * be open, and a monster's has a left column and no deck corner.
       */
      const layer = document.querySelector(".cr-hud__decks--left").closest(".cr-hud-layer");
      const rows = getComputedStyle(layer).getPropertyValue("--cr-rows").trim();
      const overlap = Math.round(Math.max(0, left.bottom - action.top));
      /* On failure it prints what it measured: the arithmetic has four inputs, and a bare number
       * of pixels says which of them is wrong only by luck. */
      const one = document.querySelector(".cr-hud__decks--left .cr-pile");
      const seen = getComputedStyle(one);
      const detail = `${overlap}px: left ${Math.round(left.top)}-${Math.round(left.bottom)}, `
        + `deck ${Math.round(action.top)}-${Math.round(action.bottom)}, `
        + `pile ${seen.width}x${seen.height}, rows ${rows}, piles ${piles.length}, `
        + `vh ${window.innerHeight}`;
      return [
        ["a caster has four piles down the left", piles.join(", "),
          "Items, Features, Spells, Conditions"],
        ["and the budget counts all five cards", rows, "5"],
        ["the pile column stops before the action deck starts", overlap ? detail : 0, 0],
        ["the bottom pile is on the screen", left.bottom <= window.innerHeight, true],
        ["the action deck is too", action.bottom <= window.innerHeight, true],
        ["and a pile is still big enough to read a number on", Math.round(action.height) >= 90,
          true]
      ];
    });
    await page.evaluate(async () => {
      const spell = LIVE.hero.items.find(i => i.name === "Probe Formula");
      if (spell) await spell.delete();
      await game.cardrpg.openTray(LIVE.hero).render();
    });
    await page.setViewportSize({ width: 1600, height: 900 });
    return rows;
  });

  /*
   * **The piles are decks again, under the Play button.**  **[MOVED 2026-11-22]**
   *
   * They were icon counters at the end of the vitals row and the table reported *the discard pile
   * is not visible* -- which it was, as six characters of text beside a heart and a shield. What
   * is measured here is the thing a counter could not be: a place, the size of a card, that opens.
   */
  await probe("where the discard is", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.openPiles.clear();
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__piles", { timeout: 20000 });
    const rows = await page.evaluate(() => {
      const piles = [...document.querySelectorAll(".cr-hud__piles .cr-pile")];
      const play = document.querySelector(".cr-hud__play").getBoundingClientRect();
      const first = piles[0]?.getBoundingClientRect();
      const button = document.querySelector(".cr-hud__play .cr-play")?.getBoundingClientRect();
      const named = piles.map(p => p.querySelector(".cr-pile__label")?.textContent.trim());
      /* Card-shaped and a third of the column: tiles rather than piles would be the failure. */
      const shaped = piles.every(p => {
        const r = p.getBoundingClientRect();
        return r.height > r.width && r.width > 24;
      });
      const faced = piles.filter(p => p.classList.contains("cr-pile--faced")).length;
      const glyphs = piles.filter(p => p.querySelector(".cr-pile__count .cr-icon")).length;
      return [
        ["the piles are a row under the play column", named.join(", "), "Fate, Discard"],
        ["and they are below the button that resolves the turn",
          button && first ? first.top >= button.bottom - 1 : false, true],
        ["and inside the column", first ? first.right <= play.right + 1 : false, true],
        ["each is a card back", faced, named.length],
        ["each keeps a card's shape", shaped, true],
        ["and each carries the glyph that says which pile it is", glyphs, named.length],
        ["three of them across one column", piles.length <= 3, true]
      ];
    });
    /* And it opens, which is the whole point of making it a place. */
    await page.click('.cr-hud__piles .cr-pile[data-pile="actionDiscard"]');
    await page.waitForTimeout(400);
    const opened = await page.evaluate(() => {
      const spread = document.querySelector(".cr-hud__spread");
      return [
        ["clicking the discard spreads it", spread ? "open" : "shut", "open"],
        ["and it is the discard that opened",
          spread?.getAttribute("data-group-label") ?? "nothing", "Discard"],
        /* And it says which back it belongs to, which is what places it. */
        ["and it says which back it came off",
          spread?.getAttribute("data-pile") ?? "nothing", "actionDiscard"]
      ];
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.openPiles.clear();
      await tray.render();
    });
    return [...rows, ...opened];
  });

  /*
   * **A monster's column is a character's column.**  **[FIXED 2026-11-23]**
   *
   * `#fitRows` counted the piles actually drawn, and a monster draws no deck corner -- the round
   * deals its intent for it (core-rules 3). So a goblin's column came out three rows where a
   * hero's is four, which at 2:3 is cards half again as large: the GM clicked a goblin and the
   * whole left edge of the screen changed size.
   *
   * Measured rather than reasoned about, and measured on both actors in one probe, because the
   * claim is a comparison and a number on its own could not make it.
   */
  await probe("a monster's decks are a character's size", async () => {
    /*
     * **With a spell on the hero**, which is the case that was reported second.  [2026-11-23]
     *
     * The first version of this probe compared a three-deck hero with a three-deck goblin and
     * passed, while the fault it was meant to cover was still on the screen: a CASTER draws a
     * fourth deck, so the hero in the screenshot had four and the goblin three, and the sizes
     * went on disagreeing. A parity check between two columns of the same height is not one.
     */
    await page.evaluate(async () => {
      const { hero } = LIVE;
      if (!hero.items.some(i => i.type === "spell")) {
        await hero.createEmbeddedDocuments("Item", [{
          name: "Probe Cantrip", type: "spell", system: { prepared: true, strength: 1 }
        }]);
      }
      await game.cardrpg.openTray(hero).render();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const hero = await page.evaluate(() => {
      const piles = [...document.querySelectorAll(".cr-hud__decks--left .cr-pile")];
      const layer = document.querySelector(".cr-hud-layer");
      return {
        width: Math.round(piles[0]?.getBoundingClientRect().width ?? 0),
        rows: piles.length,
        var: getComputedStyle(layer).getPropertyValue("--cr-rows").trim()
      };
    });
    await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      const beast = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      globalThis.LIVE.beast = beast;
      game.cardrpg.openTray(beast);
    });
    await page.waitForSelector(".cr-npc", { timeout: 20000 });
    await page.waitForTimeout(600);
    const beast = await page.evaluate(() => {
      const piles = [...document.querySelectorAll(".cr-hud__decks--left .cr-pile")];
      const layer = document.querySelector(".cr-hud-layer");
      return {
        width: Math.round(piles[0]?.getBoundingClientRect().width ?? 0),
        rows: piles.length,
        var: getComputedStyle(layer).getPropertyValue("--cr-rows").trim(),
        /* One layer, or the window behind this one is still on the screen. */
        layers: document.querySelectorAll(".cr-hud-layer").length,
        corner: document.querySelectorAll(".cr-hud__decks--action").length
      };
    });
    await page.evaluate(async () => {
      const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
      for (const t of CardRPGTray.openTrays) await t.close();
      game.cardrpg.openTray(LIVE.hero);
    });
    await page.waitForTimeout(400);
    await page.evaluate(async () => {
      const spell = LIVE.hero.items.find(i => i.name === "Probe Cantrip");
      if (spell) await spell.delete();
      await game.cardrpg.openTray(LIVE.hero).render();
    });
    return [
      ["a character's decks have a width", hero.width > 0, true],
      ["and the monster's are the same width", beast.width, hero.width],
      ["both columns are counted the same way", beast.var, hero.var],
      /*
       * **And the columns really were different heights**, or the two rows above are a parity
       * check between two identical things. The caster draws four decks and the goblin three:
       * that is the case the table reported, and the size has to survive it.
       */
      ["the caster's column is the taller of the two", hero.rows > beast.rows, true],
      /* The divisor is the tallest column the HUD can draw -- four kinds and the corner -- so it
       * is the same number on both, and on an actor with any number of decks. */
      ["and the size is still computed for five rows", hero.var, "5"],
      /* The thing the GM actually saw: two HUDs on the screen at once. */
      ["and only one HUD is on the screen", beast.layers, 1],
      ["and a monster still has no deck corner to press", beast.corner, 0]
    ];
  });

  /*
   * **Outside a fight there is no turn to spend.**  **[RULED 2026-11-23]**
   *
   * The two-halves budget was enforced out of combat too, where *every turn is the same turn* --
   * and the same turn never ends, so the first card played outside a fight greyed its half for
   * good. A hand of five became three dead cards and two live reaction rows, with nothing short
   * of a fight starting and ending to clear it.
   *
   * Played rather than asserted: the fault was in what the hand looked like AFTERWARDS, so the
   * probe has to play something and then look at the hand.
   */
  await probe("a card played outside a fight spends no turn", async () => {
    await page.evaluate(async () => {
      /* No combat at all, which is the state this is about -- and the hand put back in the same
       * breath, for the reason written where the spent-turn probe ends its fight. */
      for (const c of [...(game.combats ?? [])]) await c.delete();
      await new Promise(r => setTimeout(r, 1200));
      await LIVE.afterCombat(LIVE.hero);
      await LIVE.refill(LIVE.hero);
    });
    const before = await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      await tray.render();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return {
        fighting: !!game.combat?.started,
        offered: document.querySelectorAll(".cr-hud__hand [data-action=stage]").length,
        struck: document.querySelectorAll(".cr-hud__hand .cr-half--blocked").length
      };
    });
    /* Book both halves the way a Play does, and then ask the hand what it thinks. */
    const after = await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.playedAt = "no-combat";
      tray.spentHalves = { primary: true, secondary: true };
      await tray.render();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return {
        offered: document.querySelectorAll(".cr-hud__hand [data-action=stage]").length,
        struck: document.querySelectorAll(".cr-hud__hand .cr-half--blocked").length
      };
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.playedAt = null;
      tray.spentHalves = { primary: false, secondary: false };
      await tray.render();
    });
    return [
      ["there is no fight running", before.fighting, false],
      ["the hand offers halves to stage", before.offered > 0, true],
      /* The claim: a spent marker outside a fight changes nothing, because there is no turn for
       * it to be about. */
      ["and a spent turn outside one takes none of them away", after.offered, before.offered],
      /* Measured against the hand as it was, not against nought: a condition can grey a half
       * for reasons that have nothing to do with a turn, and this probe is not about those. */
      ["and greys nothing it was not already greying", after.struck, before.struck]
    ];
  });

  /*
   * **And it costs nothing either.**  **[BUILT 2026-11-23]**
   *
   * The probe above is about the BUDGET and passed all along while the deck drained anyway, which
   * is the half the table found: *the action deck gets empty even outside a fight*. Every card
   * played in a corridor went to the discard, the hand drew a replacement off the draw pile, and
   * only the end of a fight sweeps those back -- so a fight that never started never ended and the
   * deck ran down for good. Stamina went the same way, and at zero the rest of the draw pile is
   * emptied by rule.
   *
   * Asked of the two routines that charge rather than through a click, because what is being
   * checked is the gate: `retireCards` is the one place a played card is put away and
   * `spendStamina` the one place the stat is charged. The same two are then asked again with a
   * fight running, which is the half that must NOT have changed -- a gate that always says no is
   * not a rule, it is a removal.
   */
  await probe("and costs neither a card nor a point of stamina", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      for (const c of [...(game.combats ?? [])]) await c.delete();
      await new Promise(r => setTimeout(r, 1200));
      await LIVE.afterCombat(hero);
      await LIVE.refill(hero);

      const hand = LIVE.deckOf(hero, "actionHand");
      const card = hand.cards.contents[0];
      const was = {
        hand: hand.cards.size,
        deck: LIVE.deckOf(hero, "action").cards.size,
        discard: LIVE.deckOf(hero, "actionDiscard").cards.size,
        spent: LIVE.deckOf(hero, "actionSpent").cards.size,
        stamina: hero.system.stamina.value
      };
      const burned = await LIVE.retireCards(hero, [{ cardId: card.id, half: "primary" }]);
      return {
        fighting: !!game.combat?.started,
        burned: burned.length,
        held: hand.cards.contents.some(c => c.id === card.id),
        moved: [
          hand.cards.size - was.hand,
          LIVE.deckOf(hero, "action").cards.size - was.deck,
          LIVE.deckOf(hero, "actionDiscard").cards.size - was.discard,
          LIVE.deckOf(hero, "actionSpent").cards.size - was.spent
        ].join(","),
        spentStamina: was.stamina - hero.system.stamina.value
      };
    });
    /* And the same two routines inside a fight, which is where both costs are real. */
    const inFight = await page.evaluate(async () => {
      const { hero } = LIVE;
      /*
       * A real encounter, built the way the spent-turn probe builds one: a placed token and a
       * combatant that names the scene. A `Combat` without those is not `game.combat`, and the
       * first version of this probe read the gate as closed and reported the fix as a removal --
       * which is the one thing a gate's probe must not get wrong.
       */
      for (const c of [...(game.combats ?? [])]) await c.delete();
      const token = (await hero.getTokenDocument({ x: 1500, y: 1500, actorLink: true }))
        .toObject();
      const [placed] = await canvas.scene.createEmbeddedDocuments("Token", [token]);
      const combat = await Combat.create({ scene: canvas.scene.id });
      await combat.createEmbeddedDocuments("Combatant",
        [{ tokenId: placed.id, sceneId: canvas.scene.id, actorId: hero.id }]);
      await combat.startCombat();

      /*
       * **Wait for the round's own deal to finish before touching the hand.**
       *
       * Starting a fight deals every character their turn hand, and nothing here awaits that: the
       * first version read a card id out of the hand a second later and `retireCards` threw *Card
       * ... does not exist* -- the refill was still moving the card it had been handed. A known
       * state is checked rather than slept for, which is the lesson `settle` carries.
       */
      const hand = LIVE.deckOf(hero, "actionHand");
      const want = hero.system.handSize?.max ?? 5;
      for (let i = 0; i < 30 && hand.cards.size < want; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      await new Promise(r => setTimeout(r, 400));

      /* Read here rather than straight after `startCombat`, which resolves before the combat is
       * the active one: the first version asked a beat too early and reported no fight running in
       * the breath before the gate it is about opened. */
      const fighting = !!game.combat?.started;
      const card = hand.cards.contents[0];
      const was = {
        hand: hand.cards.size,
        discard: LIVE.deckOf(hero, "actionDiscard").cards.size,
        spent: LIVE.deckOf(hero, "actionSpent").cards.size,
        stamina: hero.system.stamina.value
      };
      await LIVE.retireCards(hero, [{ cardId: card.id, half: "primary" }]);
      const answer = {
        left: was.hand - hand.cards.size,
        /* The discard OR the Spent pile: which of the two a half sends its card to is the half's
         * own business (core-rules 8), and this probe is about whether it leaves at all. */
        binned: LIVE.deckOf(hero, "actionDiscard").cards.size - was.discard
          + LIVE.deckOf(hero, "actionSpent").cards.size - was.spent,
        spentStamina: was.stamina - hero.system.stamina.value
      };
      /*
       * **The fight is ended and then waited for.**
       *
       * `deleteCombat` runs `afterCombat` itself, unawaited, and it walks every pile putting the
       * hand back. Calling the same routine here as well -- which the first version did, copying
       * a line from the spent-turn probe -- means two sweeps moving the same cards, and the second
       * one throws *Card ... does not exist* over a card the first has already moved. `afterFight`
       * waits for the sweep instead of racing it, and then checks the hand rather than hoping.
       */
      await combat.delete();
      await placed.delete();
      await LIVE.afterFight();
      return { ...answer, fighting };
    });
    return [
      ["there is no fight running", out.fighting, false],
      ["a played card stays in the hand", out.held, true],
      ["and no stack moves at all", out.moved, "0,0,0,0"],
      ["and nothing reaches the Spent pile", out.burned, 0],
      ["and no stamina is charged", out.spentStamina, 0],
      /* The other side of the gate, which is what says it is a rule and not a removal. */
      ["and a fight really was running", inFight.fighting, true],
      ["but inside a fight the card leaves the hand", inFight.left, 1],
      ["and lands in the discard or the Spent pile", inFight.binned, 1],
      ["and costs its point", inFight.spentStamina, 1]
    ];
  });

  /*
   * **The fate card is shown.**  **[BUILT 2026-11-23]**
   *
   * Every action is a number and a card, and only the number used to reach the player: the draw
   * happened, a chat line said *fate +1*, and the card itself was never on the screen.
   *
   * Three things are checked and the middle one is the point. That a card appears is easy. That it
   * **lands under the pile it went into, at that pile's width** is the reason the flight exists
   * rather than the card simply vanishing -- hud-spec 3.8 made the piles a place so the answer to
   * *where did that card go* could be a place, and this is the card going there.
   */
  await probe("the fate card, dealt and parked", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.openPiles.clear();
      await tray.render();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      /* Not awaited: the reveal is what this probe watches, and awaiting the draw would let the
       * whole of it happen before the first look. */
      LIVE.drawFate(LIVE.hero, 3, 0);
    });
    await page.waitForSelector("#cr-fateshow .cr-fate", { timeout: 10000 });
    const dealt = await page.evaluate(() => {
      const card = document.querySelector("#cr-fateshow .cr-fate");
      const r = card.getBoundingClientRect();
      return {
        cards: document.querySelectorAll("#cr-fateshow .cr-fate").length,
        /* In the middle of the window, within a card's width of centre on both axes. */
        centred: Math.abs((r.left + r.right) / 2 - window.innerWidth / 2) < r.width
          && Math.abs((r.top + r.bottom) / 2 - window.innerHeight / 2) < r.height,
        /* Big enough to read, which is the whole reason it is dealt in the middle first. */
        tall: Math.round(r.height) > Math.round(window.innerHeight * 0.25),
        named: (card.querySelector(".cr-fate__name")?.textContent ?? "").trim().length > 0,
        clickable: getComputedStyle(document.getElementById("cr-fateshow")).pointerEvents
      };
    });
    /* Long enough for the hold and the flight, and well short of the five seconds parked. */
    await page.waitForTimeout(2200);
    const landed = await page.evaluate(() => {
      const card = document.querySelector("#cr-fateshow .cr-fate");
      const pile = document.querySelector(".cr-hud__piles .cr-pile");
      const piles = document.querySelector(".cr-hud__piles");
      if (!card || !pile || !piles) return { gone: !card };
      const r = card.getBoundingClientRect();
      const p = pile.getBoundingClientRect();
      const row = piles.getBoundingClientRect();
      return {
        gone: false,
        /* The pile's own width, which is what "the same size as the fate deck" means. */
        width: Math.abs(r.width - p.width) <= 2,
        under: r.top >= row.bottom - 1,
        aligned: Math.abs(r.left - row.left) <= 2
      };
    });
    /* And then it goes: five seconds parked, counted from the landing. */
    await page.waitForTimeout(5200);
    const after = await page.evaluate(
      () => document.querySelectorAll("#cr-fateshow .cr-fate").length);
    return [
      ["a draw deals one card", dealt.cards, 1],
      ["in the middle of the scene", dealt.centred, true],
      ["big enough to read", dealt.tall, true],
      ["with its name on it", dealt.named, true],
      /* A picture of a card that has already been drawn: nothing about it is a control. */
      ["and nothing about it is clickable", dealt.clickable, "none"],
      ["it is still on the screen after the flight", landed.gone, false],
      ["at the width of the pile it went under", landed.width, true],
      ["below the pile row", landed.under, true],
      ["and lined up with it", landed.aligned, true],
      ["and five seconds later it is gone", after, 0]
    ];
  });

  /*
   * **Advantage deals two and shows two**, which is the only form in which a player can check what
   * advantage bought: *you can see the card you did not get*. The one the rule passes over fades
   * where it lies rather than flying -- it is not going into the record, and those two things must
   * not look the same.
   */
  await probe("two fate cards, and the one that was not taken", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      LIVE.drawFate(LIVE.hero, 3, 1);
    });
    await page.waitForSelector("#cr-fateshow .cr-fate", { timeout: 10000 });
    await page.waitForTimeout(300);
    const both = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#cr-fateshow .cr-fate")];
      const rects = cards.map(c => c.getBoundingClientRect());
      return {
        count: cards.length,
        /* Side by side, not stacked: two cards at one place is one card as far as a player is
         * concerned. */
        apart: rects.length === 2 && Math.abs(rects[0].top - rects[1].top) < 2
          && rects[0].right <= rects[1].left + 1,
        named: cards.every(c => (c.querySelector(".cr-fate__name")?.textContent ?? "").trim())
      };
    });
    /* Past the pair's longer hold, and into the fade. */
    await page.waitForTimeout(1900);
    const chosen = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#cr-fateshow .cr-fate")];
      return {
        left: cards.length,
        spurned: cards.filter(c => c.classList.contains("cr-fate--spurned")).length,
        flying: cards.filter(c => c.classList.contains("cr-fate--flying")).length
      };
    });
    await page.waitForTimeout(6000);
    const after = await page.evaluate(
      () => document.querySelectorAll("#cr-fateshow .cr-fate").length);
    return [
      ["advantage deals two cards", both.count, 2],
      ["side by side", both.apart, true],
      ["both of them readable", both.named, true],
      /* One flies into the record and one fades out of it. Exactly one of each: two flying would
       * be two cards parked for a draw that kept one. */
      ["one of them flies to the pile", chosen.flying, 1],
      ["and the other is passed over where it lies", chosen.spurned >= 1 || chosen.left === 1,
        true],
      ["and in the end neither is left on the screen", after, 0]
    ];
  });

  /*
   * **Two decks open, each beside its own back.**  **[BUILT 2026-11-23]**
   *
   * Opening one deck shut the other, and whichever opened spread into a band pinned to the top of
   * the screen -- so a card from the third row of the column arrived level with the first. Both
   * halves are one fact: there was exactly one place to put a spread.
   *
   * The top of each row is compared against the top of the back it came off, which is the whole
   * claim. A row that merely EXISTS proves nothing: the old one existed too, in the wrong place.
   */
  await probe("two decks open, each beside its own deck", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.openPiles = new Set(["items", "conditions"]);
      await tray.render();
    });
    await page.waitForSelector(".cr-hud__spread", { timeout: 20000 });
    await page.waitForTimeout(400);
    const rows = await page.evaluate(() => {
      const spreads = [...document.querySelectorAll(".cr-hud__spread")];
      const beside = spreads.map(sp => {
        const back = document.querySelector(`.cr-pile[data-pile="${sp.dataset.pile}"]`);
        if (!back) return null;
        return Math.abs(sp.getBoundingClientRect().top - back.getBoundingClientRect().top);
      });
      const named = spreads.map(sp => sp.dataset.pile).sort().join(", ");
      /* Two rows at two different heights: one height would be the old bug wearing two labels. */
      const tops = new Set(spreads.map(sp => Math.round(sp.getBoundingClientRect().top)));
      return [
        ["two decks are open at once", spreads.length, 2],
        ["and they are the two that were opened", named, "conditions, items"],
        ["each row is level with its own back", beside.every(d => d !== null && d <= 2), true],
        ["and the two rows are not at the same height", tops.size, 2],
        /* The Conditions deck is below Items in the column, so its row must be below too. */
        ["and the lower deck's row is the lower one",
          (() => {
            const of = id => document.querySelector(`.cr-hud__spread[data-pile="${id}"]`)
              ?.getBoundingClientRect().top ?? 0;
            return of("conditions") > of("items");
          })(), true]
      ];
    });
    /* And clicking one shuts only itself, which is the half a set buys. */
    await page.click('.cr-hud__decks--left .cr-pile[data-pile="items"]');
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => {
      const spreads = [...document.querySelectorAll(".cr-hud__spread")];
      return [
        ["shutting one leaves the other open", spreads.length, 1],
        ["and it is the one that was not clicked",
          spreads[0]?.dataset.pile ?? "nothing", "conditions"]
      ];
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.openPiles.clear();
      await tray.render();
    });
    return [...rows, ...after];
  });

  /* The Items back and spread count the same gear, including the pack used to stage a Ready. */
  await probe("the Items deck says what it holds", async () => {
    return page.evaluate(async () => {
      const { hero, CARDRPG } = LIVE;
      const gear = hero.items.filter(i => i.type === "item");
      const equipped = gear.filter(i => i.system.equipped)
        .map(i => game.i18n.localize(CARDRPG.slots[i.system.equippedSlot].label)).sort();

      const tray = game.cardrpg.openTray(hero);
      const flipped = tray.flipped;
      tray.side = "action";
      tray.openPiles = new Set(["items"]);
      tray.flipped = new Set(gear.map(i => i.id));
      try {
        await tray.render();
        await LIVE.drawn('.cr-hud__spread[data-pile="items"] .cr-card__facts', tray);
        const back = tray.element?.querySelector('.cr-pile[data-pile="items"] .cr-pile__count');
        const spread = tray.element?.querySelector('.cr-hud__spread[data-pile="items"]');
        const cards = [...(spread?.querySelectorAll(".cr-card--spread") ?? [])];
        const fact = (card, label) => [...card.querySelectorAll("dt")]
          .find(term => term.textContent.trim() === label)?.nextElementSibling?.textContent.trim();
        const shownEquipped = cards.map(card => fact(card, "In")).filter(Boolean).sort();
        return [
          ["the back counts equipped and pack gear", back?.textContent.trim() ?? "?", String(gear.length)],
          ["and the spread holds the same number", cards.length, gear.length],
          ["and the heading says so", spread?.dataset.groupLabel ?? "nothing", "Items"],
          ["equipped cards report their actual slots", shownEquipped.join(", "), equipped.join(", ")],
          ["the spread offers a pack item for equipping",
            cards.some(card => !!fact(card, "Fits") && card.dataset.action === "playSlate"), true]
        ];
      } finally {
        tray.openPiles.clear();
        tray.flipped = flipped;
        await tray.render();
      }
    });
  });

  /*
   * **The skill deck deals when you click it.**  **[CHANGED 2026-11-23]**
   *
   * It was deliberately inert, on the argument that skill-rules 1 gives the GM the say. That
   * confused who decides with where you press: the action deck in the same corner on the other
   * side of the window deals when clicked, so the skill deck looked like a button and was not.
   */
  await probe("the skill deck deals a hand", async () => {
    const before = await page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "skillHand");
      const discard = LIVE.deckOf(hero, "skillDiscard");
      /* An empty hand, or the corner is right to refuse and the probe proves nothing. */
      if (hand.cards.size) {
        await LIVE.move(hand, discard, hand.cards.contents.map(c => c.id));
      }
      const tray = game.cardrpg.openTray(hero);
      tray.side = "skill";
      tray.openPiles.clear();
      await tray.render();
      await LIVE.drawn(".cr-hud__decks--action .cr-pile");
      const corner = document.querySelector(".cr-hud__decks--action .cr-pile");
      return {
        held: hand.cards.size,
        deck: LIVE.deckOf(hero, "skill").cards.size,
        action: corner?.dataset.action ?? "none",
        label: corner?.querySelector(".cr-pile__label")?.textContent.trim() ?? ""
      };
    });
    await page.click(".cr-hud__decks--action .cr-pile");
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => {
      const hand = LIVE.deckOf(LIVE.hero, "skillHand");
      const corner = document.querySelector(".cr-hud__decks--action .cr-pile");
      return {
        held: hand.cards.size,
        spent: corner?.classList.contains("cr-pile--spent") ?? false
      };
    });
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      await tray.render();
    });
    return [
      ["the corner is the skill deck", before.label, "Skill deck"],
      ["and it is wired to deal", before.action, "dealSkills"],
      ["the hand starts empty", before.held, 0],
      ["and there was something to draw", before.deck > 0, true],
      ["clicking it deals a hand", after.held > 0, true],
      /* And then says there is nothing more to come, the way the action deck does. */
      ["and the corner then says the hand is full", after.spent, true]
    ];
  });

  /*
   * **Two draws in one action show two cards, then one.**  **[FIXED 2026-11-23]**
   *
   * Each reveal computed its own centre and dealt there at once, and **an action can draw more
   * than once**: an attack draws for itself, and then again for a saving throw it forced or for
   * the injury of a target it dropped. So an attack with advantage put **three cards** in the
   * middle of the screen together -- the pair, plus a single belonging to a different draw, with
   * nothing saying which was which. Reported from the table as exactly that: *three fate cards*.
   *
   * What is measured is the thing that was wrong. Not *do the cards appear* -- they did -- but
   * **how many are in the middle at once**, sampled across the whole sequence, because the fault
   * lasted about a second and a half and a single look would have missed it.
   */
  await probe("two draws at once still show one at a time", async () => {
    await page.evaluate(async () => {
      const tray = game.cardrpg.openTray(LIVE.hero);
      tray.side = "action";
      tray.openPiles.clear();
      await tray.render();
      await LIVE.drawn(() => document.querySelector(".cr-hud__piles .cr-pile"));
      /*
       * **Back to back, and the first one awaited.** This is how the engine draws: an attack
       * draws for itself, and only once that has resolved does it draw again for the saving
       * throw it forced or the injury of a target it dropped. The DRAWS are sequential; it is the
       * REVEALS that used to overlap, because the first is still in the middle of the screen a
       * second later.
       *
       * Firing both unawaited instead was this probe's own first bug: two concurrent `moveTop`
       * calls on one deck, which is a race the game never runs and which drew one card where it
       * should have drawn two.
       */
      await LIVE.drawFate(LIVE.hero, 3, 1);
      LIVE.drawFate(LIVE.hero, 3, 0);
    });
    /*
     * Sampled rather than looked at once: a card in the middle is one with neither the flying nor
     * the spurned class on it, and the question is the WORST moment across the sequence.
     */
    const watch = await page.evaluate(async () => {
      let mostCentred = 0;
      let everParked = 0;
      /*
       * **Counted over time, not at a moment.** Three cards is what the table saw and three cards
       * is still what is dealt -- a pair and then a single -- so the total cannot be read off any
       * one sample once the reveals take turns, which is the entire fix. Each element is stamped
       * the first time it is seen and the stamps are tallied.
       */
      let stamp = 0;
      const seen = new Set();
      for (let i = 0; i < 60; i++) {
        const all = [...document.querySelectorAll("#cr-fateshow .cr-fate")];
        for (const c of all) {
          if (!c.dataset.probeSeen) c.dataset.probeSeen = String(++stamp);
          seen.add(c.dataset.probeSeen);
        }
        const centred = all.filter(c => !c.classList.contains("cr-fate--flying")
          && !c.classList.contains("cr-fate--spurned")).length;
        const flying = all.filter(c => c.classList.contains("cr-fate--flying")).length;
        mostCentred = Math.max(mostCentred, centred);
        everParked = Math.max(everParked, flying);
        await new Promise(r => setTimeout(r, 100));
      }
      return { mostCentred, everParked, everSeen: seen.size };
    });
    /* And then the screen empties, however many draws went through it. */
    await page.waitForFunction(
      () => document.querySelectorAll("#cr-fateshow .cr-fate").length === 0,
      null, { timeout: 15000 }).catch(() => {});
    const after = await page.evaluate(
      () => document.querySelectorAll("#cr-fateshow .cr-fate").length);
    return [
      /* **The row this probe exists for.** Two is the advantage pair; three was the bug. */
      ["never more than two cards in the middle at once", watch.mostCentred <= 2, true],
      ["and the pair really was dealt", watch.mostCentred, 2],
      /* The second draw is queued, not dropped: both cards reach the pile row, which is also what
       * says the primary's card is still there when the secondary's lands. */
      ["both draws reach the pile row", watch.everParked, 2],
      /* Three cards is still what a pair and a single add up to -- the fix is that they are not
       * all in the middle together, not that one of them went missing. */
      ["and three cards were dealt in all", watch.everSeen, 3],
      ["and in the end the screen is clear", after, 0]
    ];
  });

  /*
   * **And each card says who drew it and what for.**  **[BUILT 2026-11-23]**
   *
   * The other half of the same complaint the queue above answered. Three cards in the middle of
   * the screen was the symptom; the disease is that a fate card carried no statement of what it
   * was answering, so a `-2` could be your Strike, the saving throw your spell forced, or the
   * injury of the goblin you dropped, and the only way to tell was to count and guess.
   *
   * Drawn through `resolveCondition` and not through `drawFate` directly, because the reason is
   * the CALLER's to supply: five of them draw through that one door and each one is a different
   * sentence, so a probe that passed its own `why` would be checking the layer that cannot get it
   * wrong. The goblin is the case that matters -- a creature's draw looked exactly like a hero's.
   */
  await probe("a revealed card says whose draw it is", async () => {
    const seen = await page.evaluate(async () => {
      const beast = game.actors.find(a => a.type === "npc");
      await game.cardrpg.openTray(LIVE.hero);
      await LIVE.drawn(".cardrpg.cr-hud");
      LIVE.resolveCondition(LIVE.hero, {
        step: { condition: "dazed", duration: 2, resist: "might", dc: 9 }, target: beast
      });
      /* Sampled rather than read once: the card is in the middle for under a second before it
       * flies, and the caption goes with it. */
      let caption = "";
      let name = "";
      let badge = "";
      let special = false;
      for (let i = 0; i < 40 && !caption; i++) {
        const node = document.querySelector("#cr-fateshow .cr-fate");
        caption = node?.querySelector(".cr-fate__why")?.textContent ?? "";
        name = node?.querySelector(".cr-fate__name")?.textContent ?? "";
        badge = node?.querySelector(".cr-fate__double")?.textContent ?? "";
        special = /cr-fate--(miss|crit|wild)/.test(node?.className ?? "");
        if (!caption) await new Promise(r => setTimeout(r, 100));
      }
      await beast.update({ "system.conditions": [] }).catch(() => null);
      return { caption, name, beast: beast.name, badge, special };
    });
    await page.waitForFunction(
      () => document.querySelectorAll("#cr-fateshow .cr-fate").length === 0,
      null, { timeout: 15000 }).catch(() => {});
    return [
      ["the card still names its face", seen.name.length > 0, true],
      /* The drawer first, because that is the half nobody can infer: a goblin's draw and a hero's
       * are the same picture. */
      ["and it says who drew it", seen.caption.startsWith(seen.beast), true],
      ["and what the draw was for", /saving throw: /.test(seen.caption), true],
      ["and the condition it was against", /Dazed/.test(seen.caption), true],
      /* Rules review C10: a save counts the card twice and the reveal says so in its corner. A
       * Miss or a Critical decides the save outright, so it wears no badge. */
      ["and a save's card says it counts twice", seen.badge, seen.special ? "" : "\u00d72"]
    ];
  });

  /*
   * **A creature off the compendium shelf is a creature.**  **[FIXED 2026-11-23]**
   *
   * Reported from the table as *post saves from npc to the chat*, and the reason nothing was in
   * the chat is that nothing was drawn. A pack actor carries no `system.decks` -- those slots hold
   * ids of documents in a world and a compendium has no world to point at -- and until today the
   * only routines that filled them were the starter build and `buildMonster`. Drag the same goblin
   * off the shelf instead and it arrived with none, which means **three rules silently stopped
   * applying**: its saving throws drew no card, dropping it to 0 drew no injury, and neither said
   * anything at all.
   *
   * Built here the way a drag builds one: `Actor.create` with no decks in the data, which is what
   * a compendium import is once the document is on its way into the world. The `createActor` hook
   * is what has to notice.
   */
  await probe("a creature made with no decks is given them", async () => {
    const out = await page.evaluate(async () => {
      const beast = game.actors.find(a => a.type === "npc");
      /* A copy of a real creature minus the one field a pack strips, which is the whole case. */
      const data = beast.toObject();
      delete data._id;
      delete data.system.decks;
      data.name = "Probe Shelf Goblin";
      const made = await Actor.create(data);
      /* The hook is async and fires on creation, so the wiring lands a beat later. */
      for (let i = 0; i < 40 && !made.system.decks?.fate; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      const wired = ["action", "actionDiscard", "intent", "fate", "fateDiscard"]
        .filter(slot => game.cards.get(made.system.decks?.[slot]));
      /* And the fate deck is the KIND's, shared with the creature it was copied from, rather than
       * a twenty-first deck of its own: a hex on the goblins touches the goblins. */
      const shared = made.system.decks?.fate === beast.system.decks?.fate;

      const before = game.messages.size;
      await made.update({ "system.health.value": 0 });
      await LIVE.resolveWound(made, { reason: LIVE.DROPPED });
      const said = game.messages.contents.slice(before)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ")).join(" ");
      await made.delete();
      return { wired: wired.join(","), shared, said };
    });
    return [
      ["all five stacks are wired up", out.wired,
        "action,actionDiscard,intent,fate,fateDiscard"],
      ["and the fate deck is its kind's own, not a new one", out.shared, true],
      /* The three rules that silently did not apply, asked of the one that leaves a record. */
      ["and dropping it to 0 draws for an injury", /Injury draw/.test(out.said), true],
      ["and says so in chat", /fell/.test(out.said), true]
    ];
  });

  /*
   * **One goblin's death does not wound the whole kind.**  **[FIXED 2026-11-26]**
   *
   * Reported from a table as *Wound cards should only be added to individual decks, all goblins
   * should not be wounded when one dies*, and **caused by the probe above**. core-rules 8 decided
   * on 2026-11-07 that an NPC cannot be wounded, and the guard it described was this routine
   * asking for the target's own action discard and stopping if there was none. That guard leaned
   * on an accident: an NPC had no discard **because nothing had ever built one**. Nineteen days
   * later the probe above made building them the fix for something else, and from that moment a
   * dropped goblin had somewhere to put a Wound -- the pile its whole **kind** reshuffles into its
   * intent deck. core-rules 3 draws intent one card per type, so one goblin's death became a dead
   * round for every goblin of that kind.
   *
   * **Two goblins, by construction**, because one creature cannot show this. The twin is a copy of
   * a real one, so it shares every stack with the original the way five goblins on a board do --
   * which is first measured and then relied on. Then it is dropped, and the question is asked of
   * the pile the OTHER one draws from.
   *
   * **And the hero in the same breath, because the answer has to differ.** A rule that refuses
   * everybody is not this rule. The same call, the two kinds of figure, and the difference is a
   * hand: every cost a Wound has is a hand slot and the refill after it, and a creature has no
   * hand -- it has an intent pile holding one card for its whole kind.
   *
   * **[CHANGED 2026-12-01] What this still measures, now that a creature CAN be wounded.** The
   * twin above is an Actor in the sidebar and not a token, which is exactly the case that is still
   * refused: a sidebar creature's stacks are its KIND's, so the only way to wound one would be to
   * wound every goblin in the world. Every row below holds unchanged and they have stopped meaning
   * *no creature is ever wounded*; they mean **the species is never wounded by proxy**, which is
   * the half of the old ruling that survived. The probe after this one is the other half.
   *
   * **The injury draw is asked for separately**, because it used to sit behind the Wound landing
   * and refusing the Wound would have taken it with it. A figure with nowhere to hold a dead card
   * still fell over.
   */
  await probe("one goblin's death does not wound the whole kind", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const woundsIn = stack => [...(stack?.cards ?? [])].filter(c => c.type === "wound").length;

      const beast = game.actors.find(a => a.type === "npc" && a.system.decks?.actionDiscard);
      const data = beast.toObject();
      delete data._id;
      data.name = "Probe Second Goblin";
      const twin = await Actor.create(data);
      /* The premise, measured rather than assumed: the two of them draw out of one pile. */
      const shared = twin.system.decks?.actionDiscard === beast.system.decks?.actionDiscard;
      const pile = LIVE.deckOf(beast, "actionDiscard");

      const before = woundsIn(pile);
      const msgs = game.messages.size;
      await twin.update({ "system.health.value": 0 });
      const took = await LIVE.resolveWound(twin, { reason: LIVE.DROPPED });
      const after = woundsIn(pile);
      const said = game.messages.contents.slice(msgs)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim())
        .join(" || ");
      await twin.delete();

      /*
       * And the hero, who has one. Only the cards this probe put there are taken back out: a
       * Wound left in the discard is a dead card every later refill deals into a hand, and that
       * is the shape of three probe-hygiene faults this harness has already paid for.
       */
      const heroPile = LIVE.deckOf(hero, "actionDiscard");
      const was = new Set([...heroPile.cards].map(c => c.id));
      const heroBefore = woundsIn(heroPile);
      const heroTook = await LIVE.resolveWound(hero, { reason: "a probe" });
      const heroAfter = woundsIn(heroPile);
      const mine = [...heroPile.cards].filter(c => !was.has(c.id)).map(c => c.id);
      if (mine.length) await heroPile.deleteEmbeddedDocuments("Card", mine);

      return { shared, before, after, took, said, heroTook,
        gained: heroAfter - heroBefore, left: woundsIn(heroPile) };
    });
    return [
      ["the two creatures draw out of one pile", out.shared, true],
      /* The whole report, in one row: drop one and count the other's. */
      ["Wounds in the pile the kind shares", `${out.before} then ${out.after}`, "0 then 0"],
      ["and the routine says no Wound was placed", out.took, false],
      /* Silent, not apologetic: a line here would be a rules lecture on every goblin death. */
      ["and nothing in chat asks for one", /should take a Wound/.test(out.said), false],
      /* The consequence that is NOT the Wound, which used to sit behind it. */
      ["but it still drew for the injury", /Injury draw/.test(out.said), true],
      ["and said the creature fell", /fell/.test(out.said), true],
      /* The other answer, from the same call. */
      ["a figure with a hand still takes one", out.gained, 1],
      ["and the routine says so", out.heroTook, true],
      ["and this probe leaves none behind", out.left, 0]
    ];
  });

  /*
   * **A wounded creature steps onto a deck of its own.**  **[BUILT 2026-12-01]**
   *
   * The other half of the probe above, and the one the design rests on. The gate -- *can an
   * ActorDelta override `system.decks`* -- was measured earlier today on its own; this is the rule
   * built on top of it, asked end to end in the running game: wound one goblin of two and ask what
   * each of them is now holding.
   *
   * **Six questions, and every one of them is something that could silently not happen:**
   *
   *  1. the Wound lands at all, which it did not for nineteen days;
   *  2. it lands in the wounded creature's **deck**, not its discard -- a creature's deck comes
   *     back only when it runs out, so the discard would park the card behind every unplayed
   *     intent and cost it nothing;
   *  3. the shared deck its **kind** draws from is untouched, which is the whole reported bug;
   *  4. its **fate** deck is still its kind's (core-rules 6), because only the three turn stacks
   *     become private;
   *  5. wounding it twice gives it a second Wound and **not** a second set of stacks;
   *  6. the dead card refuses the turn, for this creature and not for its sibling.
   *
   * And then the token is deleted and the stacks are counted, because *does a private deck survive
   * the fight* is answered by what it is attached to: the override lives on the token, so the deck
   * lasts exactly as long as the individual does. Three orphan Cards documents per wounded creature
   * is what the absence of that hook would look like, and nothing would ever have read them.
   *
   * **The creature is not dropped**, so no injury is drawn and nothing is posted: the reason
   * passed is a plain string rather than `DROPPED`. What is being measured is the Wound.
   */
  await probe("a wounded creature steps onto a deck of its own", async () => {
    const out = await page.evaluate(async () => {
      const npc = game.actors.getName("Goblin") ?? game.actors.find(a => a.type === "npc");
      if (!npc?.system.decks?.action) return { ready: false };
      const scene = canvas.scene;
      const woundsIn = stack => [...(stack?.cards ?? [])].filter(c => c.type === "wound").length;
      const said = [...game.messages].map(m => m.id);

      const sharedDeck = npc.system.decks.action;
      const sharedFate = npc.system.decks.fate;
      const sharedHeld = game.cards.get(sharedDeck).cards.size;

      const [one, two] = await LIVE.createInOrder("xy", scene, "Token", [
        (await npc.getTokenDocument({ x: 1500, y: 1700 })).toObject(),
        (await npc.getTokenDocument({ x: 1600, y: 1700 })).toObject()
      ]);
      const startedSame = one.actor.system.decks.action === sharedDeck
        && two.actor.system.decks.action === sharedDeck;

      const took = await LIVE.resolveWound(one.actor, { reason: "a probe" });
      const own = one.actor.system.decks.action;
      const mine = LIVE.deckOf(one.actor, "action");

      /* Asked twice, because the second ask is the one that could quietly build a second set. */
      await LIVE.resolveWound(one.actor, { reason: "a probe, again" });
      const stillOne = one.actor.system.decks.action === own;

      /* The gate. The wound is put where a draw would have put it rather than waiting for the
       * deck to deal it, because what is being measured is the refusal and not the shuffle. */
      const pile = LIVE.deckOf(one.actor, "intent");
      const card = [...LIVE.deckOf(one.actor, "action").cards].find(c => c.type === "wound");
      await LIVE.move(LIVE.deckOf(one.actor, "action"), pile, [card.id]);
      const dead = LIVE.deadIntent(one.actor)?.type ?? null;
      const deadForSibling = LIVE.deadIntent(two.actor)?.type ?? null;
      const refused = LIVE.refusesAction(one.actor, { what: "a strike" });
      const siblingRefused = LIVE.refusesAction(two.actor, { what: "a strike" });

      const stacks = [one.actor.system.decks.action, one.actor.system.decks.actionDiscard,
        one.actor.system.decks.intent];
      const report = {
        ready: true, startedSame, took, stillOne, dead, deadForSibling, refused, siblingRefused,
        privateDeck: own !== sharedDeck,
        siblingShared: two.actor.system.decks.action === sharedDeck,
        fateShared: one.actor.system.decks.fate === sharedFate,
        /*
         * **Counted as two places and not as a total**, which is the correction this row cost.
         * It was `woundsIn(deck) + woundsIn(pile)` and expected 2, and the engine said 3 -- and
         * the engine was right: `Cards#pass` leaves the **home** card in the deck flagged `drawn`
         * and puts a COPY in the pile, which is the mechanism `available` exists to read and the
         * one `delete data.origin` in `privateDeck` is about. A total hides that; two numbers
         * state it, and together they say the same thing more precisely -- both Wounds belong to
         * this creature's deck, and the one it drew is out on loan to its intent pile.
         */
        inOwnDeck: woundsIn(mine),
        inOwnIntent: woundsIn(pile),
        inShared: woundsIn(game.cards.get(sharedDeck)),
        sharedHeld, sharedHeldNow: game.cards.get(sharedDeck).cards.size,
        baseLeftAlone: npc.system.decks.action === sharedDeck
      };

      await one.delete();
      await two.delete();
      /* The hook deletes documents, so it is awaited by waiting for the world to say so. */
      for (let i = 0; i < 60 && stacks.some(id => game.cards.get(id)); i++) {
        await new Promise(r => setTimeout(r, 50));
      }
      report.leftBehind = stacks.filter(id => game.cards.get(id)).length;

      const mineMsgs = [...game.messages].filter(m => !said.includes(m.id)).map(m => m.id);
      if (mineMsgs.length) await ChatMessage.deleteDocuments(mineMsgs);
      return report;
    });
    if (!out.ready) return [["the world has a creature with an intent deck", false, true]];
    return [
      ["two tokens of one creature start on the shared deck", out.startedSame, true],
      /* 1 and 2: it lands, and it lands in the deck rather than in the discard. */
      ["the wounded one takes a Wound", out.took, true],
      ["and it is holding a deck of its own", out.privateDeck, true],
      ["and both Wounds are in its own deck", out.inOwnDeck, 2],
      ["with the one it drew out on loan to its intent pile", out.inOwnIntent, 1],
      /* 3: the reported bug, from the other side. */
      ["while the deck its kind draws from has none", out.inShared, 0],
      ["and holds what it held", out.sharedHeldNow, out.sharedHeld],
      ["and its sibling is still on it", out.siblingShared, true],
      ["and the creature everything was copied from is untouched", out.baseLeftAlone, true],
      /* 4: only the three turn stacks go private. */
      ["its fate deck is still its kind's", out.fateShared, true],
      /* 5: wounding it twice does not deal it a second deck. */
      ["wounding it again adds a card, not a deck", out.stillOne, true],
      /* 6: and the dead card costs the turn -- its own, and nobody else's. */
      ["the dead card is found where its plan should be", out.dead, "wound"],
      ["and it is refused its turn", out.refused, true],
      ["while its sibling has no dead card", out.deadForSibling, null],
      ["and is refused nothing", out.siblingRefused, false],
      /* And the deck lasts exactly as long as the creature it belongs to. */
      ["and its stacks go when the creature does", out.leftBehind, 0]
    ];
  });

  /*
   * **And one that cannot be wired says what did not happen.**  **[FIXED 2026-11-23]**
   *
   * The repair above fixes creatures made from today on; a world already holding one is not
   * reached by it. Both guards returned in silence -- no Wound, no injury draw, no line -- which
   * is the worst answer this moment has, because the blow landed and the Health went down.
   *
   * **[CHANGED 2026-11-26]** Half of what this probe used to measure was the defect above: it
   * asserted that a deckless *creature* was told there was nowhere to put a Wound, and that line
   * was the engine instructing a GM to go and cause the shared-deck wound core-rules 8 forbids.
   * A creature is never wounded, so there is nothing to report about one. What is still missing
   * for a creature with no stacks is the **injury draw**, and that is what it says now.
   */
  await probe("and a creature with no stacks at all says what it could not do", async () => {
    const said = await page.evaluate(async () => {
      const beast = game.actors.find(a => a.type === "npc");
      const data = beast.toObject();
      delete data._id;
      delete data.system.decks;
      data.name = "Probe Deckless Goblin";
      const made = await Actor.create(data);
      await new Promise(r => setTimeout(r, 1500));
      /* Emptied AFTER the hook has had its turn, which is the state a world built before today
       * holds: an actor nothing will ever wire up on its own. */
      await made.update({
        "system.decks.actionDiscard": null, "system.decks.fate": null
      });
      const before = game.messages.size;
      await made.update({ "system.health.value": 0 });
      await LIVE.resolveWound(made, { reason: LIVE.DROPPED });
      const lines = game.messages.contents.slice(before)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
      await made.delete();
      return lines.join(" || ");
    });
    return [
      ["it says there was no fate deck to draw an injury from",
        /no fate deck to draw an injury from/.test(said), true],
      ["and names the cure rather than the symptom", /never wired up/.test(said), true],
      /* And not nothing, which is what it said before. */
      ["and it is not silent", said.length > 0, true],
      /* And not the line that used to be here, which asked a GM to cause the defect above. */
      ["and asks nobody to give it a pile for a Wound",
        /no discard pile to put one in/.test(said), false]
    ];
  });

  /*
   * **The figure that line IS for.**  **[BUILT 2026-11-26]**
   *
   * 2026-11-23 added it because a dropped figure silently took no Wound, and that reason still
   * holds for a character: a hand is where a Wound is a cost, so a character with no discard pile
   * has a real wiring fault and nothing else would ever say so. Narrowing the guard to figures
   * with a hand could have quietly taken this with it, and nothing offline can tell the two
   * branches apart -- both are one `if` in the same routine.
   *
   * The pile is taken away and given back in a `finally`, because a hero left without a discard
   * pile is a cascade of thirty checks in the probes downstream rather than a failure here.
   */
  await probe("and a character with no discard pile is still told", async () => {
    const out = await page.evaluate(async () => {
      const { hero } = LIVE;
      const had = hero.system.decks.actionDiscard;
      const msgs = game.messages.size;
      try {
        await hero.update({ "system.decks.actionDiscard": null });
        await LIVE.resolveWound(hero, { reason: "a probe" });
      } finally {
        await hero.update({ "system.decks.actionDiscard": had });
      }
      const said = game.messages.contents.slice(msgs)
        .map(m => String(m.content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim())
        .join(" || ");
      return { said, back: hero.system.decks.actionDiscard === had };
    });
    return [
      ["it says there is nowhere to put a Wound",
        /no discard pile to put one in/.test(out.said), true],
      ["and names the cure rather than the symptom", /never wired up/.test(out.said), true],
      ["and the pile is given back", out.back, true]
    ];
  });

  /*
   * **A Followup swings the weapon the primary already swung.**  **[BUILT 2026-11-26]**
   *
   * Asked for from a table as *a new action, followup, that reuses a main weapon for a second
   * attack*, and the thing worth measuring is not that it works but **which weapon answers**.
   * `#claimed` spends a weapon on the first Strike of a turn, so an ordinary second Strike reaches
   * for the next one down -- and for a character holding a single weapon it reaches `BARE_HANDS`
   * and strikes for 1. That is the hole: *Off-Hand Blow* is the game's own answer to double
   * attacks (core-rules 3) and for a greatsword, halberd or musket its secondary is a punch.
   *
   * **Two cards in the same position, differing in one flag**, because an absolute number here
   * would be measuring the starter Warrior's sword rather than the rule. Both carry `strike` with
   * `mod: -1` on their secondary, so every bonus and every condition applies to both and the
   * difference between the two faces is the weapon and nothing else.
   *
   * Read off the **face** rather than from the resolver, which is where this project has twice
   * found the two disagreeing: the face prints what the play will deliver, so if the face says
   * the sword then the sword is what the resolver was handed.
   */
  await probe("a Followup swings the primary's weapon again", async () => {

    const setup = await page.evaluate(async () => {
      const { hero } = LIVE;
      const hand = LIVE.deckOf(hero, "actionHand");
      /* The BEST equipped weapon, which is what `#itemsFor` orders by and `#itemFor` picks.
       * The first one found is not it: this hero also carries a bow, and an earlier version of
       * this probe measured the bow's 3 against a Longsword's 5 and called the engine wrong. */
      const armed = hero.items.filter(i => i.type === "item" && i.system.equipped
        && (i.system.availableVerbs ?? []).includes("strike"));
      const sword = armed
        .sort((a, b) => (b.system.verbs?.strike?.value ?? 0)
          - (a.system.verbs?.strike?.value ?? 0))[0];
      const made = await hand.createEmbeddedDocuments("Card", [
        { name: "Probe Followup", type: "action",
          system: { primary: [{ verb: "move", param: 1 }],
            secondary: [{ verb: "strike", mod: -1, followup: true }] } },
        { name: "Probe Plain Second", type: "action",
          system: { primary: [{ verb: "move", param: 1 }],
            secondary: [{ verb: "strike", mod: -1 }] } },
        { name: "Probe Followup Primary", type: "action",
          system: { primary: [{ verb: "strike", mod: -1, followup: true }],
            secondary: [{ verb: "move", param: 1 }] } },
        /*
         * A Followup asking for kit the reused weapon has not got, which is *Inside the Guard*
         * held by somebody who opened with a Longsword. The Longsword is `heavy`, and **bare
         * hands are `light`** -- so the first build's fall-through answered this with a fist at 0
         * rather than refusing, and a card reading *the same blade* would have swung no blade.
         */
        { name: "Probe Followup Kitless", type: "action",
          system: { primary: [{ verb: "move", param: 1 }],
            secondary: [{
              verb: "strike", mod: -2, followup: true, requires: { tag: "light" }
            }] } }
      ]);
      return {
        weapon: sword?.name ?? "none",
        strike: sword?.system.verbs?.strike?.value ?? null,
        ids: made.map(c => c.id)
      };
    });

    /* Stage a Strike primary off some OTHER card, then the card under test as the secondary. */
    const stage = async (id, name, withPrimary = true, half = "secondary") => {
      await page.evaluate(async ({ id, withPrimary, half }) => {
        const { hero } = LIVE;
        const striker = await LIVE.strikeInHand("primary",
          c => c.name.startsWith("Probe "));
        const tray = game.cardrpg.openTray(hero);
        tray.side = "action";
        tray.staged = [
          ...(withPrimary && striker ? [{ cardId: striker.id, half: "primary" }] : []),
          { cardId: id, half }
        ];
        await tray.render();
      }, { id, withPrimary, half });
      /* Two equal samples, because a read that lands mid-render has cost this suite a week. */
      const once = async () => page.evaluate(({ name, half }) => {
        /*
         * **By name, not by `data-card-id`.**  A card id only appears in the markup on a
         * STAGEABLE half -- it is an attribute of the stage button -- so a card whose halves are
         * both refused carries the id nowhere, the lookup finds nothing, and every row reads as
         * *not blocked*. Which is the answer this probe is trying to tell apart from *blocked*.
         * In the full suite the hero arrives Dazed or with a half spent often enough that this
         * failed there while passing alone.
         */
        const card = [...document.querySelectorAll(".cr-hud__hand .cr-card")].find(el =>
          el.querySelector(".cr-card__name")?.textContent.trim() === name);
        const seat = card?.querySelector(`.cr-half--${half}`);
        /*
         * **The half's own span, not the first `data-tooltip` in it.** The marker icon carries one
         * of its own -- `data-tooltip="rank-2"`, the icon's name -- and it comes first in document
         * order, so a plain descendant search reads the icon and reports the gate as missing. The
         * blocked face is the unclassed direct child; a playable one is the button.
         */
        const tipEl = seat?.querySelector(":scope > span[data-tooltip]:not([class])")
          ?? seat?.querySelector(":scope > .cr-half__play[data-tooltip]");
        return {
          text: (seat?.innerText ?? "").replace(/\s+/g, " ").trim(),
          blocked: !!seat?.classList.contains("cr-half--blocked"),
          tip: tipEl?.getAttribute("data-tooltip") ?? ""
        };
      }, { name, half });
      let a = await once();
      for (let i = 0; i < 40; i++) {
        const b = await once();
        if (JSON.stringify(a) === JSON.stringify(b)) return b;
        a = b;
      }
      return a;
    };

    const [followup, plain, asPrimary, kitless] = setup.ids;
    const withSword = await stage(followup, "Probe Followup");
    const fallback = await stage(plain, "Probe Plain Second");
    const noPrimary = await stage(followup, "Probe Followup", false);
    const onPrimary = await stage(asPrimary, "Probe Followup Primary", true, "primary");
    const wrongKit = await stage(kitless, "Probe Followup Kitless");

    await page.evaluate(async ids => {
      const { hero } = LIVE;
      const tray = game.cardrpg.openTray(hero);
      tray.staged = [];
      await tray.render();
      const hand = LIVE.deckOf(hero, "actionHand");
      const here = ids.filter(id => hand.cards.get(id));
      if (here.length) await hand.deleteEmbeddedDocuments("Card", here);
      await tray.render();
    }, setup.ids);

    const number = row => Number((/-?\d+/.exec(row.text) ?? [NaN])[0]);
    return [
      /* The premise: one weapon, and the primary Strike has already claimed it. */
      ["the hero strikes with one weapon", setup.weapon.length > 0, true],
      ["the weapon the primary will claim", setup.weapon, "Longsword"],
      /*
       * **Which weapon supplies the value, in the card's own words.** The printed number is the
       * wrong thing to pin: the face folds in bonuses that are themselves weapon-conditional, so
       * the Longsword's base 3 reads as 5 and the item's stored value answers for neither. The
       * tooltip names the weapon, which is the claim being made.
       */
      ["and a Followup keeps the weapon", /Longsword supplies the value/.test(withSword.tip),
        true],
      ["while a plain second Strike does not", /Longsword/.test(fallback.tip), false],
      /*
       * **Relative and not absolute**, because the hero's kit is not this probe's to fix. Alone,
       * the Warrior holds the Longsword and nothing else and the fallback is bare hands at 0; by
       * the time the full suite reaches here an earlier probe has equipped a second weapon and it
       * is 1. Both are correct and neither is the rule. The rule is that the Followup's face is
       * the better one, and that the tooltips above name different weapons.
       */
      ["so the Followup is the better swing", number(withSword) > number(fallback), true],
      /* And the gate, in the register a player reads rather than only in the handler. */
      ["a Followup with no Strike in front of it is blocked", noPrimary.blocked, true],
      ["and says to stage the Strike first", /Stage the Strike first/.test(noPrimary.tip), true],
      ["a Followup on a primary is blocked", onPrimary.blocked, true],
      ["and says it is a secondary only", /secondary only/.test(onPrimary.tip), true],
      /*
       * **And it reuses or it does not happen.**  The Longsword is `heavy`; this half asks for
       * `light`. The answer is a refusal naming the kit, not a different weapon -- and the trap
       * is that bare hands ARE light, so the fall-through this replaced would have answered with
       * a fist and called it the same blade.
       */
      ["a Followup needing kit the weapon lacks is refused", wrongKit.blocked, true],
      ["and says which kit", /Needs light in hand/.test(wrongKit.tip), true],
      ["rather than quietly reaching for a fist", /Strike 0/.test(wrongKit.text), false]
    ];
  });

  await probe("the system itself", async () => {
    const rows = await page.evaluate(() => {
      const errors = (globalThis.LIVE_ERRORS ?? []).filter(e => !/favicon|DevTools/.test(e));
      return [
        ["the system is the one in the repo", game.system.id, "cardrpg"],
        ["the world is ready", game.ready, true],
        ["the tray class is registered", typeof game.cardrpg.openTray, "function"],
        ["and nothing threw on the way up", errors.join(" | ") || "none", "none"]
      ];
    });
    rows.push(["and nothing it asked the server for was missing",
      [...missing].join(" | ") || "none", "none"]);
    return rows;
  });
}

/**
 * **A picture of what was just measured**, written when `--shot=<dir>` is given.
 *
 * Four of the faults this harness has caught were visual -- a 404'd back, two columns on top of
 * each other, a name clipped to four characters, a picture at 14% -- and in every case the number
 * that proved it was convincing only once a human had seen the thing. A probe says *a third of it
 * is visible*; whether a third is enough is a question for an eye, so the harness can hand one
 * over instead of describing it.
 */
async function shots(page, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const save = async (name, sel) => {
    const el = await page.$(sel);
    if (!el) return;
    await el.screenshot({ path: path.join(dir, `${name}.png`) });
    console.log(`shot    : ${path.join(dir, `${name}.png`)}`);
  };
  await page.evaluate(() => game.cardrpg.openTray(LIVE.hero));
  await page.waitForSelector(".cr-hud__hand", { timeout: 20000 });
  await save("hand", ".cr-hud__hand");
  await save("play", ".cr-hud__play");
  await save("decks", ".cr-hud__decks--left");
  /* The other side of the same window: the skill hand, the passives and the scene counts. */
  await page.evaluate(async () => {
    const tray = game.cardrpg.openTray(LIVE.hero);
    tray.side = "skill";
    await tray.render();
  });
  await page.waitForSelector(".cr-scene", { timeout: 20000 });
  await save("skillside", ".cr-scene");
  await save("skilldeck", ".cr-hud__decks--action");

  await page.evaluate(() => LIVE.hero.sheet.render(true));
  await page.waitForSelector(".cardrpg.sheet", { timeout: 20000 });
  await save("sheet", ".cardrpg.sheet");

  /* The Deck tab, which is where the deck list landed. It is not the default tab, so it has to be
   * asked for -- and a shot of a tab nobody opened is a shot of the wrong thing. */
  await page.evaluate(() => {
    document.querySelector('.cardrpg.sheet [data-action="switchTab"][data-tab="deck"]')?.click();
  });
  await page.waitForSelector(".cardrpg.sheet .cr-cardlist", { timeout: 20000 });
  await save("decklist", ".cardrpg.sheet");

  /* The level-up pane, opened on a node with a picture so the panel has something to show. */
  await page.evaluate(async () => {
    game.cardrpg.levelUp(LIVE.hero);
    await new Promise(r => setTimeout(r, 900));
    const pane = [...foundry.applications.instances.values()]
      .find(a => a.constructor.name === "LevelUpPane");
    /* No tap: the pane opens on its first choice by itself now, and that is the thing to show. */
    await new Promise(r => setTimeout(r, 200));
  });
  await page.waitForSelector(".cr-levelup__side", { timeout: 20000 });
  await save("levelup", ".cr-levelup__side");
  /* The map with both halos up: what the marked place opens, and what it bars. */
  await page.evaluate(async () => {
    const pane = [...foundry.applications.instances.values()]
      .find(a => a.constructor.name === "LevelUpPane");
    pane?.cy?.getElementById("origin.core").emit("tap");
    await new Promise(r => setTimeout(r, 200));
    const creation = pane?.cy?.nodes().filter(n => /^(origin|background)\./.test(n.id())
      || n.id() === "root");
    if (creation?.length) pane.cy.fit(creation, 40);
    await new Promise(r => setTimeout(r, 250));
  });
  await save("halos", ".cr-graph");

  /* And the map, framed on the creation layers: the places, and the trades behind them. */
  await page.evaluate(async () => {
    const pane = [...foundry.applications.instances.values()]
      .find(a => a.constructor.name === "LevelUpPane");
    const creation = pane?.cy?.nodes().filter(n => /^(root|origin|background)\./.test(n.id())
      || n.id() === "root");
    if (creation?.length) pane.cy.fit(creation, 40);
    await new Promise(r => setTimeout(r, 300));
  });
  await save("graph", ".cr-graph");

  /* And the monster's side of the same window, which has no counterpart on the hero's. */
  await page.evaluate(async () => {
    const { CardRPGTray } = await import("/systems/cardrpg/module/tray.mjs");
    for (const t of CardRPGTray.openTrays) await t.close();
    game.cardrpg.openTray(game.actors.getName("Goblin")
      ?? game.actors.find(a => a.type === "npc"));
  });
  await page.waitForSelector(".cr-npc", { timeout: 20000 });
  await save("monster", ".cr-hud__play");
}

/* -------------------------------------------- */
/*  Run                                         */
/* -------------------------------------------- */

const app = findApp();
const data = findData();
const scratch = makeScratchData(data);
makeScratchWorld(data, scratch);
console.log(`Foundry : ${app.dir}`);
console.log(`Data    : ${scratch}`);
console.log(`World   : ${SCRATCH_WORLD} (copied from ${SOURCE_WORLD} in ${data})`);

const { server, log, ready } = startServer(app.main, scratch);
let browser = null;
let failed = 0;

try {
  await ready;
  browser = await chromium.launch({
    channel: arg("channel", "msedge"),
    headless: !flag("show")
  });
  /* Foundry refuses to render below 1366x768 and says so rather than guessing. */
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  /*
   * **A piece the brief says is still to be drawn is not a wrong path.**  [2026-11-14]
   *
   * The allowance that used to sit here was a blanket one for `art/nodes/`, and it went when the
   * shelf was finished. This is the narrow version and it is read from the ledger rather than
   * typed: `art-list.md` records every piece and whether it has a file, so a 404 for one it
   * already reports as **to shoot** is the state the brief is describing, and a 404 for anything
   * else is a wrong path like every other one.
   *
   * That keeps the check honest in both directions. A piece that quietly stopped being drawn
   * fails here the moment the brief says it is drawn, and a piece nobody has got to yet does not
   * fail twice for the same reason.
   *
   * **It is empty right now, which is the resting state and the reason it is safe to leave in.**
   * The blanket allowance it replaced had to be deleted by hand once the shelf was finished, and
   * the thing about an allowance you delete by hand is that somebody has to remember. This one
   * tightens by itself: the set is whatever the ledger says is outstanding, so a finished shelf
   * tolerates nothing at all.
   */
  const brief = fs.readFileSync(path.join(SYSTEM_DIR, "../art-list.md"), "utf8");
  /* One row per piece: a tick in the first cell when the file is on the disk, blank when it is
   * not, and the path in the last cell. The blank ones are the ones still to shoot. */
  const notYet = new Set(brief.split("\n")
    .map(line => /^\|\s*(\S*)\s*\|.*`([\w/-]+\.webp)`\s*\|\s*$/.exec(line))
    .filter(row => row && row[1] === "")
    .map(row => row[2]));
  page.on("console", msg => {
    /* The engine's own warnings too: `move` says *were not in ... to move* when a card it was
     * asked to move was not really there, which is the shape of a race. Printed only under a
     * failing row, like the errors. */
    if (msg.type() === "warning" && /^cardrpg \|/i.test(msg.text())) pageErrors.push(`warn: ${msg.text().slice(0, 300)}`);
    if (msg.type() === "error") {
      const where = frameOf(msg.text());
      pageErrors.push(`${msg.text().split("\n")[0].slice(0, 300)}${where ? `  <${where}>` : ""}`);
    }
    if (msg.type() === "warning" && /deprecated/i.test(msg.text())) {
      const text = msg.text().split("\n");
      const where = text.find(line => /systems\/cardrpg\//.test(line))?.trim()
        .replace(/.*systems\/cardrpg\//, "") ?? "";
      deprecations.add(`${text[0].slice(0, 200)}${where ? `  <${where}>` : ""}`);
    }
  });
  /* With the first frame in the system's own code, which is the line a fix starts from. */
  const frameOf = text => String(text ?? "").split("\n").find(line => /systems\/cardrpg\//.test(line))
    ?.trim().replace(/.*systems\/cardrpg\//, "").replace(/\)$/, "") ?? "";
  page.on("pageerror", err => {
    const where = frameOf(err.stack);
    pageErrors.push(`uncaught: ${String(err.message ?? err).split("\n")[0].slice(0, 300)}${where ? `  <${where}>` : ""}`);
  });
  page.on("response", r => {
    if (r.status() < 400) return;
    const url = r.url().split(`:${PORT}`).pop();
    const file = url.split("/art/")[1]?.split("?")[0] ?? "";
    if (r.status() === 404 && notYet.has(file)) return;
    missing.add(`${r.status()} ${url}`);
  });
  await page.addInitScript(() => {
    globalThis.LIVE_ERRORS = [];
    globalThis.addEventListener("error", e => globalThis.LIVE_ERRORS.push(String(e.message)));
  });

  const attempt = await join(page);
  await arm(page);
  console.log(`Joined  : game.ready on attempt ${attempt}\n`);

  await probes(page);
  if (arg("shot")) await shots(page, arg("shot"));

  const width = Math.max(...results.map(r => r.name.length));
  for (const { name, got, want, errors } of results) {
    const ok = String(got) === String(want);
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"}  ${name.padEnd(width)}  ${got}${ok ? "" : `  (want ${want})`}`);
    if (!ok) for (const error of errors ?? []) console.log(`        browser: ${error}`);
  }
  if (deprecations.size) {
    console.log(`\nFoundry deprecations raised during the run (${deprecations.size}):`);
    for (const line of deprecations) console.log(`  ${line}`);
  }
  console.log(`\n${results.length - failed} of ${results.length} live checks pass.`);
} catch (err) {
  failed = 1;
  console.error(`\nThe harness could not run: ${err.message}`);
  if (log.length) console.error(log.join("").split("\n").slice(-12).join("\n"));
} finally {
  await browser?.close().catch(() => {});
  /*
   * **Wait for the server to actually be gone before deleting the world.** `kill` is a signal and
   * LevelDB holds its `LOCK` files until the process has run its handlers, so a delete sent in the
   * same tick fails with EPERM and leaves a scratch world behind for the next run to trip over.
   */
  server.kill();
  await new Promise(resolve => {
    const timer = setTimeout(resolve, 10000);
    server.on("exit", () => { clearTimeout(timer); setTimeout(resolve, 250); });
  });
  if (!flag("keep")) removeScratchData(scratch);
  else console.log(`\nLeft behind: ${scratch}`);
}

process.exit(failed ? 1 : 0);
