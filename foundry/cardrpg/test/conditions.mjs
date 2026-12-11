import assert from "node:assert/strict";
import test from "node:test";
import { imposeGround } from "../module/ground.mjs";
import { imposeAuras, resolveCondition } from "../module/resolve.mjs";

const marked = { key: "marked", duration: 2, creatorId: "hunter", round: 3 };

function fixture(t) {
  const saved = new Map(
    ["game", "canvas", "Hooks", "ChatMessage"].map(key =>
      [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  );
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });

  const scene = { grid: { size: 100 }, regions: [] };
  const messages = [];
  globalThis.game = { combat: { round: 8 }, i18n: { localize: key => key } };
  globalThis.canvas = { ready: true, scene, tokens: { placeables: [] } };
  globalThis.Hooks = { callAll() {} };
  globalThis.ChatMessage = {
    getSpeaker: ({ actor }) => ({ actor: actor.id }),
    async create(data) { messages.push(data); }
  };

  function actor(id, conditions = [], { x = 0, items = [] } = {}) {
    const updates = [];
    const document = { x, y: 0, width: 1, height: 1, parent: scene };
    const data = {
      id, name: id, type: "character", items, updates,
      system: { conditions: structuredClone(conditions), health: { value: 10 } },
      getActiveTokens: (_linked, documents) => documents ? [document] : [{ document }],
      async update(changes) {
        updates.push(structuredClone(changes));
        this.system.conditions = structuredClone(changes["system.conditions"]);
      }
    };
    canvas.tokens.placeables.push({ actor: data, document });
    return data;
  }

  function zone(condition, intensity) {
    const flags = { condition, intensity, effects: [] };
    scene.regions.push({
      getFlag: (_system, key) => key === "ground" ? flags : undefined,
      shapes: [{ type: "rectangle", x: 0, y: 0, width: 100, height: 100 }]
    });
  }

  return { actor, zone, messages };
}

for (const [before, incoming] of [
  [["burning"], "wet"],
  [["wet", "frozen"], "burning"]
]) {
  test(`a direct ${incoming} cancels ${before.join(" and ")} and preserves other conditions`, async t => {
    const { actor, messages } = fixture(t);
    const source = actor("caster");
    const target = actor("scout", [marked, ...before.map(key => ({ key, duration: 3 }))]);
    const landed = await resolveCondition(source, {
      target, step: { condition: incoming, duration: 2 }
    });

    assert.equal(landed, null);
    assert.deepEqual(target.system.conditions, [marked]);
    assert.equal(target.updates.length, 1);
    assert.match(messages[0].content, /cancel/);
  });
}

test("a successful save against Wet leaves the existing Burning untouched", async t => {
  t.mock.method(console, "warn", () => {});
  const { actor } = fixture(t);
  const source = actor("caster");
  const burning = { key: "burning", duration: 3, value: 2, creatorId: "previous", round: 6 };
  const target = actor("scout", [burning]);
  target.system.passive = 5;

  const landed = await resolveCondition(source, {
    target, step: { condition: "wet", duration: 2, resist: "agility", dc: 5 }
  });
  assert.equal(landed, null);
  assert.deepEqual(target.system.conditions, [burning]);
  assert.equal(target.updates.length, 0);
});

for (const [existing, incoming] of [
  ["burning", "wet"],
  ["wet", "burning"]
]) {
  test(`a ${incoming} zone cancels existing ${existing} until its next imposition`, async t => {
    const { actor, zone } = fixture(t);
    zone(incoming, 3);
    const target = actor("scout", [marked, { key: existing, duration: 3 }]);
    const companion = actor("companion", [{ key: existing, duration: 3 }], { x: 100 });

    await imposeGround(target);
    await imposeGround(companion);
    assert.deepEqual(target.system.conditions, [marked]);
    assert.equal(target.updates.length, 1);
    assert.deepEqual(companion.system.conditions, [{ key: existing, duration: 3 }]);
    assert.equal(companion.updates.length, 0);

    game.combat.round += 1;
    await imposeGround(target);
    const active = target.system.conditions.find(condition => condition.key === incoming);
    assert.equal(active.duration, 1);
    assert.equal(active.creatorId, "");
    assert.equal(active.round, 9);
    if (incoming === "burning") assert.equal(active.value, 3);
    assert.deepEqual(target.system.conditions.find(condition => condition.key === "marked"), marked);
  });
}

test("direct refresh keeps the fiercer intensity, extends duration, and restarts the caster's clock", async t => {
  const { actor } = fixture(t);
  const source = actor("caster");
  const target = actor("scout", [
    { key: "burning", duration: 2, value: 5, creatorId: "previous", round: 6 },
    marked
  ]);
  await resolveCondition(source, {
    target, step: { condition: "burning", duration: 4, intensity: 1 },
    creatorId: "actual-source"
  });
  assert.deepEqual(target.system.conditions, [
    { key: "burning", duration: 4, value: 5, creatorId: "actual-source", round: 8 },
    marked
  ]);
});

test("a more intense zone refresh keeps the longer duration and renews the victim's clock", async t => {
  const { actor, zone } = fixture(t);
  const target = actor("scout", [
    marked,
    { key: "burning", duration: 4, value: 2, creatorId: "previous", round: 6 }
  ]);
  zone("burning", 5);
  await imposeGround(target);

  assert.deepEqual(target.system.conditions, [
    marked,
    { key: "burning", duration: 4, value: 5, creatorId: "", round: 8 }
  ]);
});

test("a condition refresh replaces its typed bonus without shortening its duration", async t => {
  const { actor } = fixture(t);
  const source = actor("caster");
  const target = actor("scout", [
    { key: "imbued", duration: 3, bonus: { verb: "cast", value: 3, requiresTag: "" },
      creatorId: "previous", round: 7 }
  ]);
  const bonus = { verb: "strike", value: 1, requiresTag: "heavy" };
  await resolveCondition(source, { target, step: { condition: "imbued", duration: 1, bonus } });

  assert.deepEqual(target.system.conditions, [
    { key: "imbued", duration: 3, bonus, creatorId: "caster", round: 8 }
  ]);
});

test("an allied Wet aura cancels a recipient's Burning without erasing other conditions", async t => {
  const { actor } = fixture(t);
  actor("bearer", [], { x: 100, items: [
    { type: "feature", system: { aura: { condition: "wet", targets: "adjacentAllies" } } }
  ] });
  const target = actor("scout", [
    { key: "burning", duration: 2, value: 3, creatorId: "previous", round: 7 },
    marked
  ]);

  await imposeAuras(target);

  assert.deepEqual(target.system.conditions, [marked]);
  assert.equal(target.updates.length, 1);
});

/*
 * **A condition applied again adds its duration, to a ceiling of 3.**  **[RULED 2026-12-11]**
 * Intensity takes the higher and does not add; ground and auras renew rather than add.
 */
test("a second application adds its duration, to a ceiling of three", async () => {
  const { applyCondition, DURATION_CEILING } = await import("../module/conditions.mjs");
  const one = [{ key: "dazed", duration: 1 }];
  assert.equal(applyCondition(one, { key: "dazed", duration: 1 }).conditions[0].duration, 2);
  const two = [{ key: "dazed", duration: 2 }];
  assert.equal(applyCondition(two, { key: "dazed", duration: 2 }).conditions[0].duration, DURATION_CEILING);
  assert.equal(DURATION_CEILING, 3);
});

test("a fresh application is never cut short by the ceiling", async () => {
  const { applyCondition } = await import("../module/conditions.mjs");
  const left = [{ key: "compelled", duration: 3 }];
  assert.equal(applyCondition(left, { key: "compelled", duration: 3 }).conditions[0].duration, 3);
});

test("intensity takes the higher and does not add", async () => {
  const { applyCondition } = await import("../module/conditions.mjs");
  const burning = [{ key: "burning", duration: 1, value: 2 }];
  const after = applyCondition(burning, { key: "burning", duration: 1, value: 1 }).conditions[0];
  assert.equal(after.value, 2);
  assert.equal(after.duration, 2);
});

test("ground and auras renew rather than add", async () => {
  const { applyCondition } = await import("../module/conditions.mjs");
  const standing = [{ key: "rallied", duration: 1 }];
  assert.equal(applyCondition(standing, { key: "rallied", duration: 1 }, { renew: true })
    .conditions[0].duration, 1);
});
