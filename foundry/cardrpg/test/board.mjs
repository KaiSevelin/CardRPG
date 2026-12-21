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
  assert.deepEqual(parseSave("agility|might|hard").targets, { agility: 7, might: 7 });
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
