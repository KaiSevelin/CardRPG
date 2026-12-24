/**
 * The Table Board's links and the stack folders, outside Foundry. [BUILT 2026-12-21]
 *
 * `@Save` links are written by a macro and read by an enricher, so the two must agree: every link
 * `saveLink` writes is one `parseSave` reads back as the same save. The folder a new stack goes
 * into is read off its tag, so every tag the builders use is pinned to its folder here.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { parseSave, saveLink, stagedLink, SAVE_DEFAULTS } from "../module/enrichers.mjs";
import { placeForTag } from "../module/decks/folders.mjs";
import { shelve, placeOf, failuresLabel, EXAMPLES, approachProfile, priced } from "../module/challenges/shelves.mjs";
import { samples, opposition, COMMON_FOLDERS, COMMON_CHECKS, CHECK_FOLDERS, COMMON_SAVES, SAVE_FOLDERS } from "../module/content/challenges.mjs";

const body = link => /^@Save\[([^\]]+)\]/.exec(link)[1];

test("a save link reads back as the save it was written from", () => {
  const save = { danger: "Falling masonry", targets: { agility: 5, might: 3 },
    failure: "Take 2 damage", partial: "Drop what you carry" };
  const link = saveLink(save);
  assert.equal(link, "@Save[agility 5|might 3|failure: Take 2 damage|partial: Drop what you carry]{Falling masonry}");
  assert.deepEqual(parseSave(body(link)), { targets: save.targets, failure: save.failure, partial: save.partial });
});

test("a link cannot be broken by what is typed into it", () => {
  const link = saveLink({ danger: "The [north] stair {again}", targets: { wits: 4 },
    failure: "Lose the map | and the lamp", partial: SAVE_DEFAULTS.partial });
  assert.equal(link, "@Save[wits 4|failure: Lose the map and the lamp]{The north stair again}");
  assert.deepEqual(parseSave(body(link)).targets, { wits: 4 });
});

test("the approach parts read as a check's do, and a save names at least one", () => {
  assert.deepEqual(parseSave("agility 4|might 3").targets, { agility: 4, might: 3 });
  // [RULED 2026-12-24] Difficulties are numbers: a word is ignored, so a bare approach keeps the base.
  assert.deepEqual(parseSave("agility|might|hard").targets, { agility: 5, might: 5 });
  assert.deepEqual(parseSave("presence 4|FAILURE: Shaken").targets, { presence: 4 });
  assert.equal(parseSave("presence 4|FAILURE: Shaken").failure, "Shaken");
  assert.equal(parseSave("lore 3").failure, SAVE_DEFAULTS.failure);
  assert.equal(parseSave("hard|failure: nothing"), null);
  assert.throws(() => saveLink({ danger: "Nothing", targets: {}, failure: "x" }));
});

test("a staged link carries the uuid and a label", () => {
  assert.equal(stagedLink("Compendium.cardrpg.challenges.Item.abc", "The Third Landing • Rescue"),
    "@Staged[Compendium.cardrpg.challenges.Item.abc]{The Third Landing • Rescue}");
  assert.equal(stagedLink("Item.xyz"), "@Staged[Item.xyz]");
});

test("every stack tag files into the folder of whoever it belongs to", () => {
  assert.deepEqual(placeForTag("character.abc123.skillHand", "Mira — Skill Hand"),
    { group: "characters", key: "abc123", label: "Mira" });
  for (const tag of ["warrior.action", "warrior.fate", "warrior-skills", "warrior-skill-hand"])
    assert.deepEqual(placeForTag(tag, "x"), { group: "characters", key: "warrior", label: "Starter Warrior" });
  assert.deepEqual(placeForTag("goblin-archer.deck", "Goblin Archer — Intents"),
    { group: "creatures", key: "goblin-archer", label: "Goblin Archer" });
  assert.deepEqual(placeForTag("goblin.fateDiscard", "Goblin — Fate Discard"),
    { group: "creatures", key: "goblin", label: "Goblin" });
  for (const tag of ["twist-deck", "ritual-twist-discard", "crit-deck", "trap-discard", "wild.deck", "wild.discard"])
    assert.deepEqual(placeForTag(tag, "x"), { group: "table" });
});

/* [BUILT 2026-12-21] The challenge library's shelves. */
test("every shipped challenge lands on the shelf its flag names", () => {
  const entries = samples(name => name).map(d => ({ uuid: d.name, name: d.name, pack: true,
    ritual: !!d.system.recipe, shelf: d.flags.cardrpg.shelf }));
  const shelves = shelve(entries);
  assert.deepEqual(shelves.map(s => s.key), ["Prepared", "Common", "Rituals"]);
  const by = Object.fromEntries(shelves.map(s => [s.key, s]));
  assert.deepEqual(by.Prepared.groups.map(g => g.label), [EXAMPLES]);
  assert.ok(by.Prepared.groups[0].items.some(i => i.name === "Convince Captain Aldric"));
  assert.deepEqual(by.Common.groups.map(g => g.label), COMMON_FOLDERS);
  assert.ok(by.Common.groups[0].items.some(i => i.name === "Pick a Mechanical Lock"));
  assert.deepEqual(by.Rituals.groups.map(g => g.label), [null]);
  assert.ok(by.Rituals.groups[0].items.some(i => i.name === "Copy Recipe"));
  assert.equal(shelves.reduce((n, s) => n + s.count, 0), entries.length);
});

test("a world challenge goes by its folder, before the shipped examples", () => {
  const shelves = shelve([
    { uuid: "a", name: "Aldric", pack: true, shelf: "Prepared" },
    { uuid: "w1", name: "Bribe the Harbourmaster", pack: false, path: ["Act 1", "Harbour"] },
    { uuid: "w2", name: "Loose", pack: false, path: [] },
    { uuid: "w3", name: "My Ward", pack: false, ritual: true, path: [] }
  ]);
  const prepared = shelves.find(s => s.key === "Prepared");
  assert.deepEqual(prepared.groups.map(g => g.label), [null, "Act 1 › Harbour", EXAMPLES]);
  assert.equal(prepared.own, 2);
  assert.deepEqual(shelves.find(s => s.key === "Rituals").groups[0].items.map(i => i.uuid), ["w3"]);
});

test("folders start closed, open when toggled, and always open on the focus", () => {
  const entries = [{ uuid: "x", name: "Pick", pack: true, shelf: "Common/Locks and Traps" },
    { uuid: "r", name: "Rite", pack: true, shelf: "Rituals" }];
  let [common, rituals] = shelve(entries);
  assert.equal(common.open, true);
  assert.equal(common.groups[0].open, false);
  assert.equal(rituals.open, false);
  [common, rituals] = shelve(entries, { open: { Common: false, "Common/Locks and Traps": true, Rituals: true } });
  assert.deepEqual([common.open, common.groups[0].open, rituals.open], [false, true, true]);
  [common] = shelve(entries, { open: { Common: false }, focus: "x" });
  assert.deepEqual([common.open, common.groups[0].open], [true, true]);
});

test("a pack challenge without a shelf still finds one", () => {
  assert.deepEqual(placeOf({ pack: true, ritual: true }), { shelf: "Rituals", folder: null });
  assert.deepEqual(placeOf({ pack: true }), { shelf: "Prepared", folder: EXAMPLES });
  assert.deepEqual(placeOf({ pack: true, shelf: "Nonsense/Deep" }), { shelf: "Prepared", folder: "Deep" });
});

test("the failure allowance reads as English", () => {
  assert.deepEqual([0, 1, 2].map(n => failuresLabel(n)), ["no failures allowed", "1 failure allowed", "2 failures allowed"]);
  assert.equal(failuresLabel(3, true), "failures uncounted");
});

/* [BUILT 2026-12-23] What a challenge tests, and the ready-made checks and saves. */
test("a challenge's profile is what its opposition is easiest by", () => {
  const order = ["might", "agility", "shadow", "wits", "lore", "presence"];
  const decks = new Map(opposition.map(d => [d.name, d.list.map(c => c.system.overrides)]));
  const tests = name => approachProfile(samples(n => n).find(s => s.name === name).system.stages
    .map(stage => decks.get(stage.deck)), order);
  /* Three locks, three different skills: the reason they are three challenges and not one. */
  assert.deepEqual(tests("Pick a Mechanical Lock"), ["agility", "wits"]);
  assert.deepEqual(tests("Force a Lock"), ["might", "lore"]);
  assert.deepEqual(tests("Crack a Code Lock"), ["wits", "lore"]);
  assert.deepEqual(approachProfile([[{ might: 4, wits: 3 }]], order), ["wits", "might"]);
  assert.deepEqual(approachProfile([], order), []);
});

test("no common challenge carries a difficulty of its own", () => {
  const common = samples(n => n).filter(s => s.flags.cardrpg.shelf.startsWith("Common/"));
  assert.ok(common.length >= 20);
  assert.deepEqual(common.flatMap(s => s.system.stages).filter(st => st.modifier).map(st => st.goal), []);
  assert.ok(!common.some(s => /simple|hard|easy|strongbox/i.test(s.name)));
});

test("the ready-made checks and saves are priced from the normal difficulty", () => {
  assert.deepEqual(priced(["might", "lore"], 5), { might: 3, lore: 4 });
  assert.deepEqual(priced(["wits", "lore", "agility"], 5), { wits: 3, lore: 4, agility: 5 });
  assert.deepEqual(priced(["might", "lore"], 2), { might: 1, lore: 1 });
  const approaches = new Set(["might", "agility", "shadow", "wits", "lore", "presence"]);
  for (const [list, folders, size] of [[COMMON_CHECKS, CHECK_FOLDERS, 4], [COMMON_SAVES, SAVE_FOLDERS, 5]]) {
    for (const row of list) {
      assert.equal(row.length, size, row[1]);
      assert.ok(folders.includes(row[0]), row[1]);
      assert.ok([2, 3].includes(row[2].length) && new Set(row[2]).size === row[2].length, row[1]);
      assert.ok(row[2].every(a => approaches.has(a)), row[1]);
      assert.ok(row.slice(3).every(text => typeof text === "string" && text.trim()), row[1]);
    }
    assert.ok(folders.every(f => list.some(row => row[0] === f)));
    assert.equal(new Set(list.map(row => row[1])).size, list.length);
  }
});
