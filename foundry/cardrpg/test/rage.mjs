import assert from "node:assert/strict";
import test from "node:test";
import { CARDRPG } from "../module/config.mjs";
import { INTRUDERS } from "../module/decks/intruders.mjs";
import { itemMeets, rageSwing } from "../module/resolve.mjs";

/* A Rage strikes for the card's own number (core-rules 8, ruled 2026-12-13): `rageStrike`, with no
 * weapon of the holder's and no bonus. */
test("a Rage swings Strike rageStrike, in melee, whatever the holder carries", () => {
  const swing = rageSwing();
  assert.equal(CARDRPG.defaults.rageStrike, 4);
  assert.equal(swing.system.verbs.strike.value, CARDRPG.defaults.rageStrike);
  assert.equal(swing.system.verbs.strike.range, 1);
  assert.deepEqual([...swing.system.tags], ["melee"]);
});

test("no tag a bonus could ask for: not heavy, so Strong cannot find it either", () => {
  const swing = rageSwing();
  for (const tag of ["heavy", "light", "bare", "ranged", "mounted"]) {
    assert.equal(itemMeets(swing, { tag }), false, tag);
  }
});

test("the card prints the number the swing uses", () => {
  assert.match(INTRUDERS.rage.line, new RegExp(`Strike ${CARDRPG.defaults.rageStrike} the nearest ally within reach`));
});
