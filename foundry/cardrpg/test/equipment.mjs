import assert from "node:assert/strict";
import test from "node:test";
import { equipmentOptions, equipmentSlots, previewEquipment, usableEquipment } from "../module/equipment.mjs";

class Collection extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  filter(predicate) { return this.contents.filter(predicate); }
  find(predicate) { return this.contents.find(predicate); }
  map(project) { return this.contents.map(project); }
}

function updateFields(target, patch) {
  for (const [path, value] of Object.entries(patch)) {
    const keys = path.split(".");
    const leaf = keys.pop();
    const parent = keys.reduce((entry, key) => entry[key] ??= {}, target);
    if (value && typeof value === "object" && !Array.isArray(value)) updateFields(parent[leaf] ??= {}, value);
    else parent[leaf] = value;
  }
}

function fixture(t) {
  const saved = new Map(
    ["canvas", "ChatMessage", "Combat", "foundry", "game", "Hooks", "ui"]
      .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  );
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const responses = [];
  const prompts = [];
  const messages = [];
  const warnings = [];
  const batches = [];
  const updates = [];
  globalThis.canvas = { ready: false };
  globalThis.Combat = class {};
  globalThis.foundry = { applications: { api: {
    ApplicationV2: class { render() {} }, HandlebarsApplicationMixin: base => base,
    DialogV2: { async wait(dialog) {
      prompts.push(dialog);
      const answer = responses.shift();
      return typeof answer === "function" ? answer(dialog) : answer ?? null;
    } }
  } }, utils: { escapeHTML: value => String(value) } };
  globalThis.ui = { notifications: { info() {}, warn: note => warnings.push(note) } };
  globalThis.Hooks = { on() {}, callAll() {} };
  globalThis.ChatMessage = {
    getSpeaker: () => ({}), async create({ content }) { messages.push(content); }
  };

  function stack(id, type) {
    return { id, name: id, type, cards: new Collection(), async pass(destination, ids) {
      return ids.map(id => {
        const card = this.cards.get(id);
        this.cards.delete(id);
        destination.cards.set(id, card);
        return card;
      });
    } };
  }

  const actions = stack("deck", "deck");
  const hand = stack("hand", "hand");
  const discard = stack("discard", "pile");
  const spent = stack("spent", "pile");
  const combat = { id: "fight", started: true, round: 1, turn: 0 };
  globalThis.game = { combat, user: { id: "player", isGM: false, targets: new Set() },
    cards: new Collection([actions, hand, discard, spent].map(deck => [deck.id, deck])),
    i18n: { localize: key => key, format: key => key } };

  let hands = 2;
  const actor = {
    id: "scout", name: "Scout", type: "character", isOwner: true, items: new Collection(),
    system: { stamina: { value: 4, max: 4 }, conditions: [], activeConditions: [], block: 0,
      decks: { action: actions.id, actionHand: hand.id, actionDiscard: discard.id, actionSpent: spent.id },
      slotCapacity: slot => ({ hands, belt: 2, back: 1, head: 1 }[slot] ?? null) },
    async update(changes) {
      updates.push(Object.keys(changes));
      updateFields(this, changes);
    },
    async updateEmbeddedDocuments(type, updates) {
      assert.equal(type, "Item");
      const docs = updates.map(({ _id }) => this.items.get(_id));
      assert.ok(docs.every(Boolean));
      batches.push({ itemIds: docs.map(doc => doc.id), discarded: [...discard.cards.keys()],
        stamina: this.system.stamina.value });
      updates.forEach(({ _id, ...patch }, index) => updateFields(docs[index], patch));
      return docs;
    }
  };
  globalThis.game.actors = new Collection([[actor.id, actor]]);

  function item(id, { slot = "hands", inSlot = null, size = 1, fits = [], verbs = {} } = {}) {
    const doc = { id, name: id, type: "item", parent: actor, actor, isOwner: true, flags: {},
      getFlag(namespace, key) { return this.flags[namespace]?.[key]; },
      system: { slot, fits, hands: size, equipped: !!inSlot, equippedTo: inSlot ?? "", verbs,
        tableName: id, tags: [], triggers: [],
        get allowedSlots() { return [this.slot, ...this.fits]; },
        get equippedSlot() { return this.equipped ? this.equippedTo || this.slot : null; },
        get isTwoHanded() { return this.equippedSlot === "hands" && this.hands === 2; },
        get availableVerbs() { return Object.keys(this.verbs); } },
      async update(changes) {
        await actor.updateEmbeddedDocuments("Item", [{ _id: id, ...changes }]);
        return this;
      }
    };
    actor.items.set(id, doc);
    return doc;
  }

  function card(id, { primary, secondary, strain = 0 } = {}) {
    const flags = {};
    const data = { id, name: id, type: "action", getFlag: (_namespace, key) => flags[key],
      async delete() { hand.cards.delete(id); },
      async setFlag(_namespace, key, value) { flags[key] = value; },
      system: { primary: primary ? [{ verb: primary }] : [], secondary: secondary ? [{ verb: secondary }] : [],
        costFor: half => ({ strain: half === "secondary" ? strain : 0 }) } };
    hand.cards.set(id, data);
    return data;
  }

  return { actor, item, card, hand, discard, responses, prompts, messages, warnings, batches, updates,
    setHands: capacity => { hands = capacity; } };
}

async function trayFixture(t) {
  const scene = fixture(t);
  const { CardRPGTray } = await import("../module/tray.mjs");
  const tray = new CardRPGTray(scene.actor);
  const action = name => CardRPGTray.DEFAULT_OPTIONS.actions[name].call(tray);
  const stageTurn = ({ strain = 1 } = {}) => {
    scene.card("ready", { primary: "ready" });
    scene.card("defend", { secondary: "defend", strain });
    tray.staged = [{ cardId: "ready", half: "primary" }, { cardId: "defend", half: "secondary" }];
  };
  return { ...scene, tray, action, stageTurn };
}

function assertUnpaid(scene, item) {
  assert.equal(item.system.equipped, false);
  assert.equal(scene.actor.system.stamina.value, 4);
  assert.equal(scene.actor.system.block, 0);
  assert.equal(scene.discard.cards.size, 0);
  assert.equal(scene.batches.length, 0);
  assert.deepEqual(scene.tray.pendingEquips.map(plan => plan.itemId), [item.id]);
  assert.equal(scene.tray.staged.length, 2);
  assert.equal(scene.messages.length, 0);
}

test("declining Strain preserves Ready, and the paid retry arms the item before Defend", async t => {
  const scene = await trayFixture(t);
  scene.setHands(1);
  const sword = scene.item("Sword", { inSlot: "hands", verbs: { strike: { value: 3 } } });
  const shield = scene.item("Shield", { verbs: { defend: { value: 3 } } });
  shield.system.triggers = [{ at: "equip", step: { condition: "steadfast", duration: 1 } }];
  scene.stageTurn();
  scene.tray.staged.reverse();
  scene.card("spare");
  scene.responses.push(sword.id);
  await scene.tray.stageEquipment(shield);
  scene.responses.length = 0;
  const beforePlay = scene.prompts.length;
  assertUnpaid(scene, shield);
  assert.equal(sword.system.equippedSlot, "hands");

  scene.responses.push(null);
  await scene.action("play");
  assert.equal(scene.prompts.length, beforePlay + 1);
  assertUnpaid(scene, shield);
  assert.equal(sword.system.equippedSlot, "hands");

  const ready = scene.hand.cards.get("ready");
  ready.system.primary = [{ verb: "move", param: 1 }];
  await scene.action("play");
  assert.equal(scene.prompts.length, beforePlay + 1);
  assert.match(scene.warnings.join("\n"), /ready/i);
  assertUnpaid(scene, shield);
  ready.system.primary = [{ verb: "ready" }];

  scene.responses.push("spare");
  await scene.action("play");
  assert.equal(scene.prompts.length, beforePlay + 2);
  assert.equal(shield.system.equippedSlot, "hands");
  assert.equal(sword.system.equippedSlot, null);
  assert.equal(scene.batches.length, 1);
  assert.deepEqual(new Set(scene.batches[0].itemIds), new Set([sword.id, shield.id]));
  assert.ok(scene.batches[0].discarded.includes("ready"));
  assert.ok(scene.batches[0].discarded.includes("spare"));
  assert.ok(scene.batches[0].stamina < 4);
  assert.deepEqual(scene.actor.system.conditions.map(condition => condition.key), ["steadfast"]);
  const triggerWrite = scene.updates.findIndex(keys => keys.includes("system.conditions"));
  const defendWrite = scene.updates.findIndex(keys => keys.includes("system.block"));
  assert.ok(triggerWrite >= 0 && defendWrite > triggerWrite);
  assert.equal(scene.actor.system.block, 3);
  assert.equal(scene.actor.system.stamina.value, 2);
  assert.deepEqual([...scene.discard.cards.keys()].sort(), ["defend", "ready", "spare"]);
  assert.deepEqual(scene.tray.spentHalves, { primary: true, secondary: true });
  assert.equal(scene.tray.pendingEquips.length, 0);
  assert.equal(scene.tray.staged.length, 0);
});

test("Halted refuses a staged Ready before asking for or spending Strain", async t => {
  const scene = await trayFixture(t);
  const shield = scene.item("Shield", { verbs: { defend: { value: 3 } } });
  scene.stageTurn();
  scene.card("spare");
  await scene.tray.stageEquipment(shield);
  scene.actor.system.noTurn = true;
  scene.actor.system.activeConditions = [{ key: "halted" }];

  await scene.action("play");

  assert.equal(scene.prompts.length, 0);
  assert.match(scene.warnings.join("\n"), /cannot be played/i);
  assertUnpaid(scene, shield);
});

test("Ready reclaims an outgoing item's lent card before that card can resolve", async t => {
  const scene = await trayFixture(t);
  scene.setHands(1);
  const staff = scene.item("Staff", { inSlot: "hands" });
  staff.system.triggers = [{ at: "equip", give: { kind: "card", name: "Defend" } }];
  const shield = scene.item("Shield", { verbs: { defend: { value: 3 } } });
  scene.stageTurn({ strain: 0 });
  scene.hand.cards.get("defend").system.lentBy = staff.id;
  scene.responses.push(staff.id);
  await scene.tray.stageEquipment(shield);

  await scene.action("play");

  assert.equal(shield.system.equippedSlot, "hands");
  assert.equal(scene.hand.cards.has("defend"), false);
  assert.equal(scene.actor.system.block, 0);
  assert.equal(scene.actor.system.stamina.value, 3);
  assert.deepEqual([...scene.discard.cards.keys()], ["ready"]);
  assert.deepEqual(scene.tray.spentHalves, { primary: true, secondary: false });
  assert.match(scene.warnings.join("\n"), /left your hand/);

  scene.card("second-defend", { secondary: "defend" });
  await scene.tray.constructor.DEFAULT_OPTIONS.actions.stage.call(scene.tray, null,
    { dataset: { cardId: "second-defend", half: "secondary" } });
  await scene.action("play");

  assert.equal(scene.actor.system.block, 3);
  assert.equal(scene.actor.system.stamina.value, 2);
  assert.deepEqual(scene.tray.spentHalves, { primary: true, secondary: true });
});

for (const [change, invalidate] of [
  ["a lost hand slot", scene => scene.setHands(0)],
  ["a missing Ready card", scene => scene.hand.cards.delete("ready")]
]) {
  test(`${change} during the Strain dialog refuses the stale Ready plan`, async t => {
    const scene = await trayFixture(t);
    const shield = scene.item("Shield", { verbs: { defend: { value: 3 } } });
    scene.stageTurn();
    scene.card("spare");
    await scene.tray.stageEquipment(shield);
    scene.responses.push(() => {
      invalidate(scene);
      return "spare";
    });

    await scene.action("play");

    assert.equal(scene.prompts.length, 1);
    assert.ok(scene.warnings.length);
    assert.ok(scene.hand.cards.has("spare"));
    assertUnpaid(scene, shield);
  });
}

test("clearing a staged swap does not disturb the equipment it would replace", async t => {
  const scene = await trayFixture(t);
  scene.setHands(1);
  const sword = scene.item("Sword", { inSlot: "hands", verbs: { strike: { value: 3 } } });
  const shield = scene.item("Shield", { verbs: { defend: { value: 3 } } });
  scene.responses.push(sword.id);
  await scene.tray.stageEquipment(shield);
  assert.deepEqual(scene.tray.pendingEquips.map(plan => plan.itemId), [shield.id]);
  assert.equal(sword.system.equippedSlot, "hands");
  assert.equal(shield.system.equipped, false);

  await scene.action("clear");

  assert.equal(scene.tray.pendingEquips.length, 0);
  assert.equal(sword.system.equippedSlot, "hands");
  assert.equal(shield.system.equipped, false);
  assert.equal(scene.batches.length, 0);
});

test("the planner applies a single replacement to the preview and leaves the actor unchanged", t => {
  const scene = fixture(t);
  const sword = scene.item("Sword", { inSlot: "hands" });
  const buckler = scene.item("Buckler", { inSlot: "hands" });
  const axe = scene.item("Axe");
  const pike = scene.item("Pike", { size: 2 });
  const slots = equipmentSlots(scene.actor);

  assert.deepEqual(equipmentOptions(scene.actor, pike, "hands", { slots, combat: true }), { error: "full" });
  const options = equipmentOptions(scene.actor, axe, "hands", { slots, combat: true });
  assert.equal(options.ready, 1);
  assert.deepEqual(new Set(options.replacements), new Set([sword.id, buckler.id]));

  const plan = { itemId: axe.id, slot: "hands", from: options.from, replaceId: sword.id };
  const preview = previewEquipment(scene.actor, [plan], { combat: true });
  assert.equal(preview.ready, 1);
  assert.equal(preview.slots.get(axe.id), "hands");
  assert.equal(preview.slots.get(sword.id), null);
  assert.equal(preview.slots.get(buckler.id), "hands");
  assert.deepEqual(equipmentSlots(scene.actor), slots);
});

test("a prepaid Back draw and a Belt placement commit immediately without Ready", async t => {
  const scene = await trayFixture(t);
  const sword = scene.item("Sword", { inSlot: "back", fits: ["back"], verbs: { strike: { value: 3 } } });
  const potion = scene.item("Potion", { slot: "belt", verbs: { use: { value: 2 } } });

  assert.equal(usableEquipment(sword), false);
  await scene.tray.stageEquipment(sword);
  await scene.tray.stageEquipment(potion);

  assert.equal(sword.system.equippedSlot, "hands");
  assert.equal(usableEquipment(sword), true);
  assert.equal(potion.system.equippedSlot, "belt");
  assert.equal(scene.tray.pendingEquips.length, 0);
  assert.equal(scene.actor.system.stamina.value, 4);
  assert.deepEqual(scene.batches.map(batch => batch.itemIds), [[sword.id], [potion.id]]);
});
