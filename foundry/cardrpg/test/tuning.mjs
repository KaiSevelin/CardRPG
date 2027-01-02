/**
 * Tuning a kind (tuning.mjs, monsters.mjs `applyTunings`): stacking, what is in a kind's nature,
 * names, and the worth in goblins. Pure, so it runs under `node --test` with no Foundry.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as content from "../module/content.mjs";
import { applyTunings, applyVariant, expandRoster } from "../module/monsters.mjs";
import { tuningsFor, latentFor, outsideNature, nameProblem, kindKey, profileOf, weigh,
  worthInGoblins, impact, baseKindOf } from "../module/tuning.mjs";

const roster = expandRoster(content.ROSTER, content.VARIANTS);
const creature = name => roster.find(c => c.name === name);
const guard = creature("Town Guard");
const tuning = name => tuningsFor("town-guard").find(t => t.name === name);

test("one variant through applyTunings is that variant, recipe and all", () => {
  for (const base of content.ROSTER) {
    for (const variant of content.VARIANTS[base.system.kind] ?? []) {
      const made = applyTunings(base, [variant]);
      const shipped = roster.find(c => c.name === variant.name);
      assert.deepEqual(made.system, shipped.system, variant.name);
      assert.deepEqual(made.equipped, shipped.equipped, variant.name);
    }
  }
});

test("tunings stack: offsets add, and a later replacement wins", () => {
  const made = applyTunings(guard, [tuning("Veteran"), tuning("Night Shift")], { name: "Tired Veteran", kind: "x" });
  assert.equal(made.system.health.base, guard.system.health.base + 3 - 1);
  assert.equal(made.system.speed, guard.system.speed - 1);
  assert.ok(made.equipped.includes("Mail Shirt"));
  assert.ok(!made.system.tactics.includes("packTactics"));
  assert.deepEqual(made.system.tuned, { base: "town-guard", tunings: ["Veteran", "Night Shift"] });
  assert.equal(made.system.kind, "x");
  assert.equal(made.name, "Tired Veteran");
});

test("Weak is a share of Health taken after the offsets, and Elite and Boss are the sheet's ticks", () => {
  const weak = applyTunings(guard, [tuning("Veteran"), tuning("Weak")], { name: "W", kind: "w" });
  assert.equal(weak.system.health.base, Math.ceil((guard.system.health.base + 3) * 0.75));
  const elite = applyTunings(guard, [tuning("Elite"), tuning("Boss")], { name: "E", kind: "e" });
  assert.equal(elite.system.elite, true);
  assert.equal(elite.system.boss, true);
  assert.equal(elite.system.health.base, guard.system.health.base);
});

test("a GM's gearEdit adds and takes away without replacing the rest", () => {
  const made = applyTunings(guard, [{ name: "Crossbowman", gearEdit: ["+Crossbow", "-Wooden Shield"] }],
    { name: "C", kind: "c" });
  assert.deepEqual(made.equipped, ["Spear", "Leather Armour", "Light Helm", "Crossbow"]);
});

test("nothing ticked still makes a kind of its own", () => {
  assert.equal(applyTunings(guard, [], { name: "Plain", kind: kindKey("town-guard", "Plain") }).system.kind,
    "town-guard--plain");
});

test("a kind's nature: its list, its own variants and tunings, its base, and ordinary gear for people", () => {
  const latent = latentFor("town-guard");
  for (const cap of ["commander", "wits", "reach", "drilled"]) assert.ok(latent.caps.has(cap), cap);
  assert.ok(!latent.caps.has("flight"));
  assert.ok(latent.gear.has("Halberd") && latent.gear.has("Crossbow"));
  assert.ok(!latentFor("goblin").gear.has("Crossbow"), "a goblin is not a person");
});

test("wings on a guard are outside its nature, and allowed; taking away never is", () => {
  const out = outsideNature("town-guard", [{ name: "Winged", caps: ["+flight", "-drilled"], tactics: ["+sniper"] }]);
  assert.deepEqual(out, [{ field: "caps", key: "flight" }, { field: "tactics", key: "sniper" }]);
  assert.ok(applyTunings(guard, [{ name: "Winged", caps: ["+flight"] }], { name: "W", kind: "w" })
    .system.capabilities.includes("flight"));
});

test("every written tuning keeps to its kind's nature, and every kind has a base", () => {
  for (const [kind, list] of Object.entries(content.TUNINGS)) {
    assert.ok(content.ROSTER.some(r => r.system.kind === kind), kind);
    assert.deepEqual(outsideNature(kind, list), [], kind);
  }
});

test("tuning names are one each for a kind, the general ones included", () => {
  for (const base of content.ROSTER) {
    const names = tuningsFor(base.system.kind).map(t => t.name.toLowerCase());
    assert.equal(new Set(names).size, names.length, base.name);
  }
});

test("a name already used is refused, whatever its case, and a thing may keep its own", () => {
  assert.match(nameProblem("veteran", { taken: ["Veteran"], what: "tuning" }), /Veteran is already used/);
  assert.equal(nameProblem("Veteran", { taken: ["Veteran"], keep: "veteran" }), null);
  assert.match(nameProblem("  ", { taken: [] }), /Give the name a name|Give the/);
  assert.equal(nameProblem("Night Watch", { taken: ["Veteran"] }), null);
});

test("a variant's kind leads back to its base", () => {
  assert.deepEqual(baseKindOf("goblin-archer").base, "goblin");
  assert.equal(baseKindOf("town-guard").variant, null);
});

test("the goblin is one goblin, and the measured bow fight comes out near what was measured", () => {
  const worth = name => worthInGoblins(profileOf(creature(name)));
  assert.equal(Math.round(worth("Goblin") * 100) / 100, 1);
  /* 2 spears and 2 bows at 64.6% read as about 5.6 goblins on the 3, 4 and 5 spearmen curve. */
  const fight = 2 * worth("Goblin") + 2 * worth("Goblin Archer");
  assert.ok(fight > 5 && fight < 6, String(fight));
});

test("armour and Health make a creature last longer; Elite is worth more; Weak less", () => {
  const base = profileOf(guard);
  const vet = profileOf(applyTunings(guard, [tuning("Veteran")], { name: "V", kind: "v" }));
  assert.ok(weigh(vet).hits > weigh(base).hits);
  const elite = impact(base, profileOf(applyTunings(guard, [tuning("Elite")], { name: "E", kind: "e" })));
  assert.ok(elite.percent > 0);
  assert.ok(elite.reasons.includes("one more reaction"));
  const weak = impact(base, profileOf(applyTunings(guard, [tuning("Weak")], { name: "W", kind: "w" })));
  assert.ok(weak.percent < 0);
  assert.match(weak.text, /^≈ \S+ → \S+ goblins \(-\d+%\)/);
});

test("what the reading cannot price is named, once", () => {
  const sergeant = impact(profileOf(guard), profileOf(creature("Watch Sergeant")));
  assert.deepEqual(sergeant.unpriced, ["commander", "shieldWall"]);
  assert.match(sergeant.text, /not priced: commander, shieldWall$/);
});

test("applyVariant is untouched: a variant is still its own delta", () => {
  const goblin = content.ROSTER.find(r => r.system.kind === "goblin");
  const archer = content.VARIANTS.goblin.find(v => v.name === "Goblin Archer");
  assert.equal(applyVariant(goblin, archer).system.kind, "goblin-archer");
});
