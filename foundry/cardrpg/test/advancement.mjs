import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";
import test from "node:test";
import { clearAdvancementLock } from "../module/advancement-lock.mjs";
import { contentEntry, contentEntryById, contentEntryFor } from "../module/catalogue.mjs";
import * as advancement from "../module/graph.mjs";
import { lendableDef, lendOne } from "../module/triggers.mjs";

const { repairCharacter, takeNode } = advancement;

class Collection extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  filter(predicate) { return this.contents.filter(predicate); }
  find(predicate) { return this.contents.find(predicate); }
  some(predicate) { return this.contents.some(predicate); }
  map(project) { return this.contents.map(project); }
}

function updateFields(target, changes) {
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split(".");
    const leaf = keys.pop();
    const parent = keys.reduce((object, key) => object[key] ??= {}, target);
    if (leaf.startsWith("-=")) {
      delete parent[leaf.slice(2)];
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      updateFields(parent[leaf] ??= {}, value);
    } else {
      parent[leaf] = structuredClone(value);
    }
  }
}

function fixture(t, nodes, { beforeActorUpdate = () => {} } = {}) {
  const saved = new Map(
    ["game", "foundry", "ui", "ChatMessage"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  );
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });

  const decks = new Collection();
  const effects = new Collection();
  const prompts = [];
  const responses = [];
  let nextId = 0;
  globalThis.game = { cards: decks, user: { isGM: true },
    i18n: { localize: key => key, format: key => key } };
  globalThis.ui = { notifications: { info() {}, warn() {} } };
  /* [RULED 2027-01-01] A title taken is announced in chat; the fixture keeps what was said. */
  const said = [];
  globalThis.ChatMessage = { create: async data => { said.push(data); return data; }, getSpeaker: () => ({}) };
  globalThis.foundry = {
    utils: {
      deepClone: structuredClone,
      escapeHTML: value => String(value),
      randomID: () => `id-${++nextId}`
    },
    applications: { api: { DialogV2: {
      async prompt(request) {
        prompts.push(request);
        const answer = responses.shift();
        return typeof answer === "function" ? answer(request) : answer ?? null;
      }
    } } }
  };

  function document(data, collection, parent) {
    const doc = {
      flags: {}, ...structuredClone(data), id: data._id ?? `doc-${++nextId}`, parent,
      getFlag(namespace, key) { return structuredClone(this.flags[namespace]?.[key]); },
      async setFlag(namespace, key, value) {
        await this.update({ [`flags.${namespace}.${key}`]: value });
      },
      async update(changes) { updateFields(this, changes); return this; },
      async delete() { collection.delete(this.id); }
    };
    collection.set(doc.id, doc);
    return doc;
  }

  const actor = {
    id: "actor", type: "character", name: "Scout", isOwner: true,
    items: new Collection(), effects, flags: {},
    system: { nodes: ["root", ...nodes], decks: {}, actionDeck: { min: 0 } },
    getFlag(namespace, key) { return structuredClone(this.flags[namespace]?.[key]); },
    async setFlag(namespace, key, value) {
      await this.update({ [`flags.${namespace}.${key}`]: value });
    },
    async update(changes) {
      // The write becomes visible after the server round-trip, not when a client submits it.
      await beforeActorUpdate(changes, this);
      updateFields(actor, changes);
      if (this !== actor) updateFields(this, changes);
      return this;
    },
    async createEmbeddedDocuments(type, entries, options) {
      if (type === "ActiveEffect") {
        assert.equal(options?.keepId, true);
        // The server serializes creates for one embedded id, even from different clients.
        await Promise.resolve();
        const duplicate = entries.find(data => effects.has(data._id));
        if (duplicate) throw new Error(`The _id [${duplicate._id}] already exists within the parent collection`);
        return entries.map(data => {
          const created = document(data, effects, this);
          this.effects.set(created.id, created);
          return created;
        });
      }
      assert.equal(type, "Item");
      return entries.map(data => document(data, this.items, this));
    },
    async deleteEmbeddedDocuments(type, ids) {
      assert.equal(type, "ActiveEffect");
      return ids.map(id => {
        const effect = effects.get(id);
        effects.delete(id);
        this.effects.delete(id);
        return effect;
      });
    }
  };
  for (const [slot, type] of [
    ["action", "deck"], ["actionHand", "hand"], ["actionDiscard", "pile"],
    ["actionSpent", "pile"], ["quarantine", "pile"], ["fate", "deck"],
    ["fateDiscard", "pile"], ["skill", "deck"], ["skillHand", "hand"], ["skillDiscard", "pile"]
  ]) {
    const stack = {
      id: slot, name: slot, type, cards: new Collection(),
      async createEmbeddedDocuments(kind, entries) {
        assert.equal(kind, "Card");
        return entries.map(data => document(data, this.cards, this));
      }
    };
    decks.set(slot, stack);
    actor.system.decks[slot] = stack.id;
  }

  const items = (name, type) => actor.items.filter(doc => doc.name === name && (!type || doc.type === type));
  const cards = (name, slot = "action") => decks.get(slot).cards.filter(card => card.name === name);
  const seedItem = (name, type = "item", system = {}) => document({ name, type, system }, actor.items, actor);
  const seedCard = (name, slot = "action", system = {}) => {
    const stack = decks.get(slot);
    return document({ name, type: slot === "skill" ? "skill" : "action", system }, stack.cards, stack);
  };
  return { actor, cards, items, seedCard, seedItem, prompts, responses, said };
}

function networkFixture(t, nodes, { serverWatchdog = true, autoDiscover = true } = {}) {
  const world = fixture(t, nodes);
  const { actor } = world;
  const settings = game;
  const current = new AsyncLocalStorage();
  const queued = [];
  const waiters = [];
  const users = new Collection();
  const contexts = new Map();
  const warnings = [];
  const attemptedWrites = [];
  const promptOwners = [];

  actor.uuid = `Actor.${actor.id}`;
  actor.testUserPermission = (user, level) => level === "OWNER" && (user.isGM || user.owner);
  actor.constructor = { database: { async get(_documentClass, { query }) {
    return query._id === actor.id ? [actor] : [];
  } } };
  for (const key of ["CONFIG", "fromUuid"]) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (saved) Object.defineProperty(globalThis, key, saved);
      else delete globalThis[key];
    });
  }
  globalThis.CONFIG = { queries: {} };
  globalThis.fromUuid = async uuid => uuid === actor.uuid ? current.getStore().actor : null;
  foundry.utils.fromUuid = fromUuid;
  ui.notifications.warn = warning => warnings.push(warning);
  const dialog = foundry.applications.api.DialogV2;
  const prompt = dialog.prompt;
  dialog.prompt = options => {
    promptOwners.push(game.user.id);
    return prompt(options);
  };

  function client(id, { isGM = false, owner = false } = {}) {
    const user = {
      id, isGM, owner, active: true,
      get isSelf() { return game.user.id === id; },
      query(name, data, { timeout } = {}) {
        const sender = game.user;
        return new Promise((resolve, reject) => {
          const wireData = structuredClone(data);
          const timer = serverWatchdog && Number.isFinite(timeout)
            ? setTimeout(() => reject(new Error("Foundry user query timed out")), timeout)
            : null;
          timer?.unref?.();
          const request = {
            sender, recipient: user, name, data: wireData, timeout,
            resolve(response) { clearTimeout(timer); resolve(response); },
            reject(error) { clearTimeout(timer); reject(error); }
          };
          if (autoDiscover && name === "cardrpg.advancementGM") {
            void deliver(request).catch(() => {});
            return;
          }
          queued.push(request);
          for (const wake of waiters.splice(0)) wake();
        });
      }
    };
    users.set(id, user);
    // Each player retains a separate pre-purchase snapshot. Only the GM has the writable document.
    const localActor = isGM ? actor : {
      ...actor, system: structuredClone(actor.system), flags: structuredClone(actor.flags),
      items: new Collection(), effects: new Collection(), isOwner: owner,
      async update(changes) { attemptedWrites.push({ id, changes }); },
      async createEmbeddedDocuments(type, entries) { attemptedWrites.push({ id, type, entries }); return []; }
    };
    const context = { user, actor: localActor, game: { ...settings, user, users, socket: { id: `${id}-socket` },
      actors: new Collection([[actor.id, localActor]]) } };
    contexts.set(id, context);
    return { user, actor: localActor, run: work => current.run(context, work) };
  }

  const gm = client("gm", { isGM: true });
  const first = client("first", { owner: true });
  const second = client("second", { owner: true });
  const guest = client("guest");
  Object.defineProperty(users, "activeGM", { get: () => gm.user.active ? gm.user : undefined });
  Object.defineProperty(globalThis, "game", {
    configurable: true, get: () => (current.getStore() ?? contexts.get(gm.user.id)).game
  });
  // Keep the registered handler's normal permission checks and mutation queue in use.
  gm.run(() => advancement.registerAdvancementQueries());

  async function waitFor(count) {
    while (queued.length < count) await new Promise(resolve => waiters.push(resolve));
    return queued.splice(0, count);
  }

  async function deliver(request, { queries = CONFIG.queries, client = contexts.get(request.recipient.id) } = {}) {
    const { sender, name, data, timeout, resolve, reject } = request;
    const handle = queries[name];
    assert.equal(typeof handle, "function", name);
    try {
      const result = await current.run(client, () => handle(data, { user: sender, timeout }));
      resolve(result);
      return result;
    } catch (error) {
      reject(error);
      throw error;
    }
  }

  function gmReplica() {
    const replicatedActor = { ...actor };
    function sync() {
      replicatedActor.system = structuredClone(actor.system);
      replicatedActor.flags = structuredClone(actor.flags);
      replicatedActor.effects = new Collection(actor.effects);
    }
    sync();
    const gmContext = contexts.get(gm.user.id);
    const context = { ...gmContext, actor: replicatedActor, game: { ...gmContext.game, socket: { id: "gm-second-socket" },
      actors: new Collection([[actor.id, replicatedActor]]) } };
    return { actor: replicatedActor, run: work => current.run(context, work), context, sync };
  }

  return { ...world, gm, first, second, guest, waitFor, deliver, gmReplica, warnings, attemptedWrites, promptOwners };
}

function registerPageQueries(register) {
  const previous = CONFIG.queries;
  CONFIG.queries = {};
  try {
    register();
    return CONFIG.queries;
  } finally {
    CONFIG.queries = previous;
  }
}

async function requestsWhileWaiting(network, requests) {
  return Promise.race([
    network.waitFor(requests.length),
    ...requests.map(request => request.then(() => assert.fail("Completed before reaching the active GM")))
  ]);
}

test("two co-owners buying the same node receive the starter card and item copies once", { timeout: 5000 }, async t => {
  const network = networkFixture(t, ["origin.core"]);
  const { actor, cards, items, seedCard, first, second } = network;
  seedCard("Soldier's Learning", "skill");
  seedCard("Set Your Feet", "skill");
  const requests = [first, second].map(client => client.run(() => takeNode(client.actor, "background.soldier")));
  const deliveries = await requestsWhileWaiting(network, requests);

  assert.notEqual(first.actor, second.actor);
  assert.deepEqual(actor.system.nodes, ["root", "origin.core"]);
  assert.deepEqual(first.actor.system.nodes, second.actor.system.nodes);
  assert.deepEqual(deliveries.map(request => request.sender.id).sort(), ["first", "second"]);
  await Promise.all(deliveries.map(network.deliver));
  assert.equal((await Promise.all(requests)).filter(Boolean).length, 1);
  assert.deepEqual(actor.system.nodes, ["root", "origin.core", "background.soldier"]);
  assert.equal(cards("Soldier's Learning", "skill").length, 2);
  assert.equal(cards("Set Your Feet", "skill").length, 2);
  for (const name of ["Steady", "Repair Kit", "Spear", "Leather Armour"]) {
    assert.equal(items(name).length, 1, name);
  }
  assert.deepEqual(network.attemptedWrites, []);
});

test("the active GM prevents purchases of competing exclusive origins", { timeout: 5000 }, async t => {
  const network = networkFixture(t, []);
  const { actor, items, first, second } = network;
  const requests = [
    first.run(() => takeNode(first.actor, "origin.core")),
    second.run(() => takeNode(second.actor, "origin.fiord"))
  ];
  const deliveries = await requestsWhileWaiting(network, requests);
  assert.deepEqual(actor.system.nodes, ["root"]);
  await Promise.all(deliveries.map(network.deliver));
  const accepted = await Promise.all(requests);
  assert.equal(accepted.filter(Boolean).length, 1);
  const winner = accepted[0] ? "origin.core" : "origin.fiord";
  assert.deepEqual(actor.system.nodes, ["root", winner]);
  assert.deepEqual(items("Fine Clothes").map(item => item.name), accepted[0] ? ["Fine Clothes"] : []);
  assert.deepEqual(items("Lantern").map(item => item.name), accepted[1] ? ["Lantern"] : []);
  assert.deepEqual(network.attemptedWrites, []);
});

test("two tabs signed in as the GM share one actor lock for competing origins", { timeout: 5000 }, async t => {
  const otherGraph = await import("../module/graph.mjs?second-gm");
  const { actor, gm, gmReplica, items, warnings } = networkFixture(t, []);
  const other = gmReplica();
  assert.notEqual(actor, other.actor);
  const writingNodes = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const update = actor.update;
  actor.update = async function(changes) {
    if (changes["system.nodes"]?.includes("origin.core")) {
      writingNodes.resolve();
      await resume.promise;
    }
    return update.call(this, changes);
  };

  const first = gm.run(() => takeNode(actor, "origin.core"));
  try {
    await Promise.race([writingNodes.promise, first.then(() => assert.fail("Purchase never attempted its write"))]);
    assert.deepEqual(other.actor.system.nodes, ["root"]);
    assert.equal(other.actor.effects.size, 0);
    assert.equal(await other.run(() => otherGraph.takeNode(other.actor, "origin.fiord")), false);
    assert.equal(warnings.at(-1), "CARDRPG.Level.AdvancementBusy");
    assert.equal(actor.effects.size, 1);
  } finally {
    resume.resolve();
  }

  assert.equal(await first, true);
  assert.deepEqual(actor.system.nodes, ["root", "origin.core"]);
  assert.equal(items("Fine Clothes").length, 1);
  assert.equal(items("Lantern").length, 0);
  assert.equal(actor.effects.size, 0);
  assert.equal(await other.run(() => otherGraph.takeNode(other.actor, "origin.fiord")), false);
  assert.equal(warnings.at(-1), "CARDRPG.Level.AdvancementOutOfDate");
  assert.equal(actor.effects.size, 0);
  other.sync();
  assert.equal(await other.run(() => otherGraph.takeNode(other.actor, "origin.fiord")), false);
  assert.deepEqual(actor.system.nodes, ["root", "origin.core"]);
  assert.equal(items("Lantern").length, 0);
  assert.equal(actor.effects.size, 0);
});

test("A Just Cause grants Follow the Verdict through normal advancement", async t => {
  const { actor, cards } = fixture(t, ["strength"]);
  assert.equal(await takeNode(actor, "strength.just-cause"), true);
  const [card] = cards("Follow the Verdict");
  assert.ok(actor.system.nodes.includes("strength.just-cause"));
  assert.deepEqual(card.system.primary[0].when, { needs: "judged", advantage: true });
  await takeNode(actor, "strength.just-cause");
  assert.equal(cards("Follow the Verdict").length, 1);
});

test("the purchasing player answers the choice and the GM delivers it", { timeout: 5000 }, async t => {
  const network = networkFixture(t, ["shade", "shade.archer"]);
  const { actor, cards, first, gm, responses, promptOwners } = network;
  responses.push("Between the Plates");
  const request = first.run(() => takeNode(first.actor, "shade.repertoire"));
  const [delivery] = await requestsWhileWaiting(network, [request]);
  await Promise.all([
    network.deliver(delivery),
    requestsWhileWaiting(network, [request]).then(async ([choice]) => {
      assert.equal(choice.name, "cardrpg.advancementChoice");
      assert.equal(choice.sender.id, gm.user.id);
      assert.equal(choice.recipient.id, first.user.id);
      await network.deliver(choice);
    })
  ]);
  assert.equal(await request, true);
  assert.deepEqual(promptOwners, [first.user.id]);
  assert.ok(actor.system.nodes.includes("shade.repertoire"));
  assert.equal(cards("Between the Plates").length, 1);
  assert.deepEqual(network.attemptedWrites, []);
});

test("another tab for the same player cannot acknowledge a pending choice before the purchasing tab", { timeout: 5000 }, async t => {
  const { registerAdvancementHandlers } = await import("../module/advancement.mjs?other-tab");
  const network = networkFixture(t, ["shade", "shade.archer"]);
  const { cards, first, responses, promptOwners } = network;
  const otherQueries = registerPageQueries(() => registerAdvancementHandlers(() =>
    assert.fail("A choice does not mutate the actor in the player's tab")));
  const choiceInOtherTab = otherQueries["cardrpg.advancementChoice"];

  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.now() });
  responses.push("Between the Plates");
  const request = first.run(() => takeNode(first.actor, "shade.repertoire"));
  const [delivery] = await requestsWhileWaiting(network, [request]);
  await Promise.all([
    network.deliver(delivery),
    requestsWhileWaiting(network, [request]).then(async ([choice]) => {
      let otherTabReplied = false;
      const otherTab = first.run(() => choiceInOtherTab(choice.data, { user: choice.sender, timeout: choice.timeout }));
      // Foundry uses the first acknowledgement from either tab for this User.
      void otherTab.then(answer => {
        otherTabReplied = true;
        choice.resolve(answer);
      }, choice.reject);
      t.mock.timers.tick(choice.timeout - 1);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(otherTabReplied, false);
      assert.deepEqual(promptOwners, []);
      await network.deliver(choice);
    })
  ]);
  assert.equal(await request, true);
  assert.deepEqual(promptOwners, [first.user.id]);
  assert.equal(cards("Between the Plates").length, 1);
  t.mock.timers.tick(1);
});

test("a GM query broadcast to both tabs keeps the chosen host's single reward prompt", { timeout: 5000 }, async t => {
  const { registerAdvancementHandlers } = await import("../module/advancement.mjs?second-gm");
  const network = networkFixture(t, ["shade", "shade.archer"], { autoDiscover: false });
  const { actor, cards, first, gmReplica, responses, promptOwners } = network;
  const other = gmReplica();
  const queries = registerPageQueries(() => registerAdvancementHandlers(() =>
    assert.fail("An unelected GM tab cannot execute the operation")));

  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.now() });
  responses.push("Between the Plates");
  const request = first.run(() => takeNode(first.actor, "shade.repertoire"));
  const [discovery] = await requestsWhileWaiting(network, [request]);
  assert.equal(discovery.name, "cardrpg.advancementGM");
  const elected = await network.deliver(discovery);
  const standby = await network.deliver(discovery, { queries, client: other.context });
  assert.notDeepEqual(elected, standby);

  const [operation] = await requestsWhileWaiting(network, [request]);
  assert.equal(operation.name, "cardrpg.advancement");
  let standbyReplied = false;
  const standbyRequest = network.deliver(operation, { queries, client: other.context }).then(() => {
    standbyReplied = true;
  });
  await Promise.all([
    network.deliver(operation),
    requestsWhileWaiting(network, [request]).then(async ([choice]) => {
      assert.equal(choice.name, "cardrpg.advancementChoice");
      t.mock.timers.tick(choice.timeout - 1);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(standbyReplied, false);
      assert.deepEqual(promptOwners, []);
      await network.deliver(choice);
    })
  ]);
  assert.equal(await request, true);
  assert.deepEqual(promptOwners, [first.user.id]);
  assert.equal(cards("Between the Plates").length, 1);
  assert.equal(actor.effects.size, 0);
  t.mock.timers.tick(operation.timeout);
  await standbyRequest;
});

test("a peer cannot use the GM query to buy a node on an actor it does not own", { timeout: 5000 }, async t => {
  const network = networkFixture(t, []);
  const { actor, first, gm, guest, items } = network;
  const ownerRequest = first.run(() => takeNode(first.actor, "origin.core"));
  const [legitimate] = await requestsWhileWaiting(network, [ownerRequest]);
  // Bypass the player's UI and claim an owner's identity in the request payload.
  const request = guest.run(() => gm.user.query(legitimate.name, { ...legitimate.data, userId: first.user.id }));
  const [delivery] = await requestsWhileWaiting(network, [request]);
  await network.deliver(delivery);
  await request.catch(() => {});
  assert.deepEqual(actor.system.nodes, ["root"]);
  assert.equal(items("Fine Clothes").length, 0);
  assert.deepEqual(network.attemptedWrites, []);
  await network.deliver(legitimate);
  assert.equal(await ownerRequest, true);
});

test("player purchases cannot change the actor without an active GM", { timeout: 5000 }, async t => {
  const network = networkFixture(t, []);
  const { actor, first, gm, items } = network;
  gm.user.active = false;
  assert.equal(await first.run(() => takeNode(first.actor, "origin.core")), false);
  assert.deepEqual(actor.system.nodes, ["root"]);
  assert.deepEqual(first.actor.system.nodes, ["root"]);
  assert.equal(items("Fine Clothes").length, 0);
  assert.deepEqual(network.attemptedWrites, []);
  assert.equal(network.warnings.length, 1);
});

test("a timed-out purchase does not fall back to player writes or run when delivered after expiry", { timeout: 5000 }, async t => {
  const network = networkFixture(t, [], { serverWatchdog: false });
  const { actor, first, items } = network;
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.now() });
  const request = first.run(() => takeNode(first.actor, "origin.core"));
  const [delivery] = await requestsWhileWaiting(network, [request]);
  assert.ok(Number.isFinite(delivery.timeout) && delivery.timeout > 0);
  assert.ok(delivery.data.expires > Date.now());
  t.mock.timers.tick(delivery.timeout + 1);
  assert.equal(await request, false);
  await network.deliver(delivery);
  assert.deepEqual(actor.system.nodes, ["root"]);
  assert.deepEqual(first.actor.system.nodes, ["root"]);
  assert.equal(items("Fine Clothes").length, 0);
  assert.deepEqual(network.attemptedWrites, []);
});

test("an uncertain lock release blocks advancement until the GM confirms recovery after expiry", async t => {
  const { actor, gm, items } = networkFixture(t, []);
  const release = actor.deleteEmbeddedDocuments;
  actor.deleteEmbeddedDocuments = async function() {
    this.deleteEmbeddedDocuments = release;
    throw new Error("The database did not acknowledge the release");
  };
  let confirmations = 0;
  foundry.applications.api.DialogV2.confirm = async () => {
    confirmations++;
    return true;
  };
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });

  await assert.rejects(gm.run(() => takeNode(actor, "origin.core")), /AdvancementReleaseFailed/);
  const [effect] = actor.effects.contents;
  const { expires } = effect.getFlag("cardrpg", "advancementLock");
  const previousRevision = actor.getFlag("cardrpg", "advancementRevision");
  assert.equal(items("Fine Clothes").length, 1);
  assert.equal(await gm.run(() => repairCharacter(actor)), null);
  assert.equal(await gm.run(() => clearAdvancementLock(actor)), false);
  assert.equal(confirmations, 0);

  t.mock.timers.setTime(expires + 1);
  assert.equal(await gm.run(() => repairCharacter(actor)), null);
  assert.equal(actor.effects.size, 1);
  assert.equal(await gm.run(() => clearAdvancementLock(actor)), true);
  assert.equal(confirmations, 1);
  assert.notEqual(actor.getFlag("cardrpg", "advancementRevision"), previousRevision);
  assert.equal(actor.effects.size, 0);
  assert.equal(await gm.run(() => takeNode(actor, "background.soldier")), true);
  assert.equal(items("Fine Clothes").length, 1);
  assert.equal(items("Spear").length, 1);
});

test("concurrent occupation purchases deliver the named starter skill copies once", async t => {
  const { actor, cards, items, seedCard, seedItem } = fixture(t, ["origin.core"]);
  actor.uuid = "Actor.advancement";
  seedItem("Fine Clothes");
  seedCard("Soldier's Learning", "skill");
  seedCard("Set Your Feet", "skill");

  const [bought] = await Promise.all([
    takeNode(actor, "background.soldier"),
    takeNode({ ...actor }, "background.soldier")
  ]);
  assert.equal(bought, true);
  assert.equal(cards("Soldier's Learning", "skill").length, 2);
  assert.equal(cards("Set Your Feet", "skill").length, 2);
  assert.equal(items("Steady", "feature").length, 1);
  for (const name of ["Repair Kit", "Spear", "Leather Armour"]) {
    assert.equal(items(name, "item").length, 1);
  }

  assert.equal((await repairCharacter(actor)).changed, 0);
  assert.equal(cards("Soldier's Learning", "skill").length, 2);
  assert.equal(actor.system.nodes.filter(id => id === "background.soldier").length, 1);

  const [spear] = items("Spear", "item");
  await spear.delete();
  assert.equal((await repairCharacter(actor)).changed, 0);
  assert.equal(items("Spear", "item").length, 0);
});

test("an origin and an occupation pay their starting gold once, and a repair only names it", async t => {
  const { actor } = fixture(t, []);
  assert.equal(await takeNode(actor, "origin.core"), true);
  assert.equal(await takeNode(actor, "background.vintner"), true);
  /* The Core prints 15 and the Vintner 12 (rules review B17). */
  assert.equal(actor.system.cash?.gold, 27);
  await takeNode(actor, "background.vintner");
  assert.equal(actor.system.cash.gold, 27);
  const repair = await repairCharacter(actor);
  assert.equal(actor.system.cash.gold, 27);
  assert.equal(repair.changed, 0);
});

test("repair leaves ambiguous legacy starter skill copies alone", async t => {
  const { actor, cards, seedCard, seedItem } = fixture(t, ["origin.core", "background.soldier"]);
  for (const name of ["Fine Clothes", "Repair Kit", "Spear", "Leather Armour"]) seedItem(name);
  seedItem("Steady", "feature");
  seedCard("Soldier's Learning", "skill");
  seedCard("Set Your Feet", "skill");

  const repair = await repairCharacter(actor);
  assert.equal(repair.changed, 0);
  assert.equal(cards("Soldier's Learning", "skill").length, 1);
  assert.equal(cards("Set Your Feet", "skill").length, 1);
  assert.ok(repair.owed.some(label => /review.*Soldier's Learning/.test(label)));
});

test("a same-name reward received from another node leaves a legacy grant for review", async t => {
  const { actor, items } = fixture(t, ["background.soldier", "strength.infantry.load"]);
  assert.equal(await takeNode(actor, "strength.infantry.armoury"), true);
  assert.equal(items("Repair Kit", "item").length, 1);

  const repair = await repairCharacter(actor);
  assert.equal(items("Repair Kit", "item").length, 1);
  assert.ok(repair.owed.some(label => /review.*Repair Kit/.test(label)));
});

test("retry recovers an interrupted delivery even when a reward document already exists", async t => {
  const error = new Error("the Actor reward receipt could not be written");
  let interrupted = false;
  const { actor, cards, items, seedCard, seedItem } = fixture(t, ["origin.core"], {
    beforeActorUpdate(_changes, target) {
      if (!interrupted && target.items.find(doc => doc.name === "Spear")) {
        interrupted = true;
        throw error;
      }
    }
  });
  seedItem("Fine Clothes");
  seedCard("Set Your Feet", "skill");

  try {
    await takeNode(actor, "background.soldier");
  } catch (caught) {
    assert.equal(caught, error);
  }
  assert.equal(interrupted, true);
  assert.equal(actor.effects.size, 0);
  assert.equal(items("Spear", "item").length, 1);
  assert.ok(actor.system.nodes.includes("background.soldier"));

  await takeNode(actor, "background.soldier");
  assert.equal(items("Spear", "item").length, 1);
  assert.equal(items("Repair Kit", "item").length, 1);
  assert.equal(items("Leather Armour", "item").length, 1);
  assert.equal(items("Steady", "feature").length, 1);
  assert.equal(cards("Set Your Feet", "skill").length, 2);
  assert.equal(cards("Soldier's Learning", "skill").length, 1);
  assert.equal(actor.system.nodes.filter(id => id === "background.soldier").length, 1);
  assert.equal((await repairCharacter(actor)).changed, 0);
  assert.equal(actor.effects.size, 0);
});

test("repair reopens a cancelled pool choice even when another node gave a card from that pool", async t => {
  const { actor, cards, seedCard, prompts, responses } = fixture(t, ["shade", "shade.archer"]);
  seedCard("The Quiet Way", "skill");
  assert.equal(await takeNode(actor, "shade.archer.held"), true);
  assert.equal(cards("At Full Draw").length, 1);

  responses.push(null);
  await takeNode(actor, "shade.repertoire");
  assert.ok(actor.system.nodes.includes("shade.repertoire"));
  assert.equal(prompts.length, 1);
  assert.doesNotMatch(prompts[0].content, /At Full Draw/);
  assert.equal(cards("Between the Plates").length, 0);

  responses.push("Between the Plates");
  await repairCharacter(actor);
  assert.equal(prompts.length, 2);
  assert.equal(cards("At Full Draw").length, 1);
  assert.equal(cards("Between the Plates").length, 1);
  await repairCharacter(actor);
  assert.equal(prompts.length, 2);
  assert.equal(cards("Between the Plates").length, 1);
});

for (const [first, second, learned, next] of [
  ["shade.repertoire", "shade.practice", "Pin the Shadow", "Take the Shot"],
  ["shade.practice", "shade.repertoire", "Take the Shot", "Pin the Shadow"]
]) {
  test(`Shade keeps both shots when taking ${first} first`, async t => {
    const { actor, cards, prompts, responses, seedCard } = fixture(t, ["shade"]);
    seedCard("The Quiet Way", "skill");
    assert.ok(advancement.frontier(advancement.ownedIds(actor)).includes(first));
    responses.push(learned, next);
    assert.equal(await takeNode(actor, first), true);
    assert.equal(cards(learned).length, 1);
    assert.ok(advancement.frontier(advancement.ownedIds(actor)).includes(second));
    assert.equal(await takeNode(actor, second), true);
    assert.ok(prompts[1].content.includes(next));
    assert.ok(!prompts[1].content.includes(learned));
    assert.equal(cards(learned).length, 1);
    assert.equal(cards(next).length, 1);
    assert.equal(advancement.levelOf(advancement.ownedIds(actor)), 3);
    assert.equal((await repairCharacter(actor)).changed, 0);
    assert.equal(prompts.length, 2);
  });
}

test("an existing Shade can learn the other shot while their first is in hand", async t => {
  const { actor, cards, prompts, responses, seedCard } = fixture(t, ["shade", "shade.repertoire"]);
  const pin = seedCard("Pin the Shadow", "actionHand");
  responses.push("Take the Shot");
  assert.equal(await takeNode(actor, "shade.practice"), true);
  assert.ok(!prompts[0].content.includes(pin.name));
  assert.deepEqual(cards(pin.name, "actionHand"), [pin]);
  assert.equal(cards("Take the Shot").length, 1);
});

test("a remembered miracle choice keeps its type and remains unprepared", async t => {
  const { actor, items, seedItem, prompts, responses } = fixture(t, ["faith.eternalgod"]);
  seedItem("The Clean Hand", "spell", { kind: "miracle", prepared: false });
  responses.push("Steady the Hand");

  assert.equal(await takeNode(actor, "faith.eg.recited"), true);
  const [selected] = items("Steady the Hand", "spell");
  assert.equal(selected.system.kind, "miracle");
  assert.equal(selected.system.prepared, false);
  assert.equal((await repairCharacter(actor)).changed, 0);
  assert.equal(items("Steady the Hand", "spell").length, 1);
  assert.equal(prompts.length, 1);
});

test("advancement gives a Mastery feature and repair never duplicates it", async t => {
  const { actor, cards, seedCard, prompts } = fixture(t, ["strength"]);
  seedCard("Set Against It","skill");
  const card = seedCard("Heave","skill",{approach:"might",value:2});
  assert.equal(await takeNode(actor, "strength.drill"), true);
  assert.equal(cards("Hold the Line").length, 1);
  const copies = ()=>[...actor.items].filter(i=>i.name==="Might Mastery").length;
  assert.equal(copies(),1);
  await repairCharacter(actor);
  assert.equal(copies(),1);
  assert.equal(card.system.value,2);
  assert.equal(prompts.length,0);
});

test("repair reports an unused prune without asking a second time or removing a card", async t => {
  const { actor, cards, seedCard, prompts, responses } = fixture(t, ["shade"]);
  seedCard("The Quiet Way", "skill");
  seedCard("Strike");
  responses.push(null);

  await takeNode(actor, "shade.footwork");
  assert.equal(prompts.length, 1);
  assert.equal(cards("Measure").length, 1);
  assert.equal(cards("Strike").length, 1);

  const report = await repairCharacter(actor);
  assert.ok(report.owed.some(label => /prune/i.test(label)));
  assert.equal(prompts.length, 1);
  assert.equal(cards("Measure").length, 1);
  assert.equal(cards("Strike").length, 1);
});

test("repair does not restore a newly granted card deliberately pruned on purchase", async t => {
  const { actor, cards, seedCard, prompts, responses } = fixture(t, ["shade"]);
  seedCard("The Quiet Way", "skill");
  seedCard("Strike");
  responses.push(({ content }) => content.match(/<option value="([^"]+)">Measure<\/option>/)?.[1]);

  assert.equal(await takeNode(actor, "shade.footwork"), true);
  assert.equal(cards("Measure").length, 0);
  assert.equal(cards("Strike").length, 1);
  assert.equal(prompts.length, 1);

  assert.equal((await repairCharacter(actor)).changed, 0);
  assert.equal(cards("Measure").length, 0);
  assert.equal(prompts.length, 1);
});

test("repair finishes an interrupted prune on the confirmed card", async t => {
  const { actor, cards, seedCard, prompts, responses } = fixture(t, ["shade"]);
  seedCard("The Quiet Way", "skill");
  const strike = seedCard("Strike");
  const remove = strike.delete.bind(strike);
  strike.delete = async () => { throw new Error("interrupted removal"); };
  responses.push(({ content }) => content.match(/<option value="([^"]+)">Strike<\/option>/)?.[1]);

  await assert.rejects(takeNode(actor, "shade.footwork"), /interrupted removal/);
  assert.equal(cards("Strike").length, 1);

  strike.delete = remove;
  const repaired = await repairCharacter(actor);
  assert.equal(cards("Strike").length, 0);
  assert.equal(cards("Measure").length, 1);
  assert.equal(prompts.length, 1);
  assert.ok(repaired.cards.some(label => /pruned Strike/.test(label)));
  assert.ok(!(await repairCharacter(actor)).owed.some(label => /prune/i.test(label)));
});

/*
 * **Way of Oblivion** (leveling 6a). A step with nothing to remove is refused rather than offered,
 * and only when the engine is asked with the character: without one the graph stays a pure function
 * of the owned ids, which every shape check relies on.
 */
test("an Oblivion card step waits until the deck has a card above its floor", async t => {
  const { actor, cards, seedCard, prompts, responses } = fixture(t, ["oblivion"]);
  const { canTake, frontier, nothingToRemove, ownedIds, stateOf } = advancement;
  actor.system.actionDeck.min = 1;
  seedCard("Strike");
  const owned = ownedIds(actor);

  assert.equal(nothingToRemove("oblivion.forget.1", actor), true);
  assert.equal(canTake("oblivion.forget.1", owned), true);
  assert.equal(canTake("oblivion.forget.1", owned, undefined, actor), false);
  assert.equal(frontier(owned, undefined, actor).includes("oblivion.forget.1"), false);
  assert.equal(stateOf("oblivion.forget.1", owned, undefined, null, actor), "later");
  assert.equal(await takeNode(actor, "oblivion.forget.1"), false);
  assert.equal(prompts.length, 0);
  assert.ok(!actor.system.nodes.includes("oblivion.forget.1"));

  seedCard("Strike");
  assert.equal(stateOf("oblivion.forget.1", ownedIds(actor), undefined, null, actor), "available");
  responses.push(({ content }) => content.match(/<option value="([^"]+)">Strike \(2\)<\/option>/)?.[1]);
  assert.equal(await takeNode(actor, "oblivion.forget.1"), true);
  assert.equal(cards("Strike").length, 1);
  assert.equal(frontier(ownedIds(actor), undefined, actor).includes("oblivion.forget.2"), false);
});

test("a card prune never offers an injury, and an injury prune offers nothing else", async t => {
  const { actor, items, seedCard, seedItem, prompts, responses } = fixture(t, ["oblivion"]);
  const savedChat = Object.getOwnPropertyDescriptor(globalThis, "ChatMessage");
  t.after(() => {
    if (savedChat) Object.defineProperty(globalThis, "ChatMessage", savedChat);
    else delete globalThis.ChatMessage;
  });
  globalThis.ChatMessage = { create: async () => null, getSpeaker: () => ({}) };
  seedCard("Strike");
  seedCard("Strike");
  seedItem("Bad Leg", "injury", { permanent: true, liftedBy: "Regrowth" });

  responses.push(null);
  await takeNode(actor, "oblivion.forget.1");
  assert.match(prompts[0].content, />Strike \(2\)</);
  assert.doesNotMatch(prompts[0].content, /Bad Leg/);

  responses.push(({ content }) => content.match(/<option value="([^"]+)">Bad Leg<\/option>/)?.[1]);
  assert.equal(await takeNode(actor, "oblivion.mend.1"), true);
  assert.doesNotMatch(prompts[1].content, /Strike/);
  assert.equal(items("Bad Leg").length, 0);
  assert.equal(advancement.nothingToRemove("oblivion.mend.2", actor), true);
});

test("a card prune leaves a bound Taint and an injury's own cards to their owners", async t => {
  const { actor, seedCard, seedItem, prompts, responses } = fixture(t, ["oblivion"]);
  seedCard("Strike");
  seedCard("Strike");
  const intruder = (name, type, system) => Object.assign(seedCard(name, "action", system), { type });
  intruder("Blood Price", "taint", { bound: true });
  intruder("Creeping Rot", "taint", {});
  intruder("Night Terror", "fear", { source: "Night Fears" });
  intruder("Old Dread", "fear", { source: "an injury long gone" });
  seedItem("Night Fears", "injury", { permanent: true, liftedBy: "Quieting" });

  responses.push(null);
  await takeNode(actor, "oblivion.forget.1");
  const offered = prompts[0].content;
  assert.match(offered, /Creeping Rot/);
  assert.match(offered, /Old Dread/);
  assert.doesNotMatch(offered, /Blood Price/);
  assert.doesNotMatch(offered, /Night Terror/);
});

const packed = (pack, slug) => JSON.parse(readFileSync(
  new URL(`../packs/_source/${pack}/${slug}.json`, import.meta.url), "utf8"
));

test("the tool and Signature called The Kit keep distinct identities and art", async t => {
  const { actor, items, seedItem } = fixture(t, ["shade.thief.night"]);
  const toolEntry = contentEntry("item", "The Kit", { source: "gear" });
  const sigEntry = contentEntry("item", "The Kit", { source: "signature" });
  assert.notEqual(toolEntry.id, sigEntry.id);
  assert.equal(contentEntryFor(toolEntry.definition), toolEntry);
  assert.equal(contentEntryById(sigEntry.id), sigEntry);

  const packedTool = packed("items", "the-kit");
  const packedSignature = packed("signatures", "the-kit");
  assert.equal(packedTool._id, "MSgERwrVzxUt2Ap4");
  assert.equal(packedSignature._id, "aiQuBHBrkGcx2FPE");
  assert.notEqual(packedTool.img, packedSignature.img);

  const lender = seedItem("Lender");
  const tool = await lendOne(actor, lender, { kind: "item", name: "The Kit", catalogueId: toolEntry.id });
  assert.equal(tool.img, packedTool.img);
  assert.deepEqual(tool.system.bonus, packedTool.system.bonus);
  assert.equal(tool.getFlag("cardrpg", "catalogueId"), toolEntry.id);
  assert.equal(tool.system.lentBy, lender.id);

  assert.equal(await takeNode(actor, "shade.burglar"), true);
  const signature = items("The Kit", "item").find(item => item.id !== tool.id);
  assert.equal(signature.img, packedSignature.img);
  assert.equal(signature.system.text, packedSignature.system.text);
  assert.equal(signature.getFlag("cardrpg", "catalogueId"), sigEntry.id);
});

/* [2026-12-27] The Strength card *Heave* is *Shoulder the Load* now, so no card and skill share a
 * name any more; each kind is lent by its own and lands in its own deck. */
test("lending resolves the named kind and puts each card into the right deck", async t => {
  const { actor, cards, seedItem } = fixture(t, []);
  const lender = seedItem("Lender");
  const itemEntry = contentEntry("item", "The Kit");
  assert.equal(lendableDef({ kind: "feature", name: "The Kit" }), null);
  assert.equal(lendableDef({ kind: "feature", name: "The Kit", catalogueId: itemEntry.id }), null);
  assert.equal(await lendOne(actor, lender, { kind: "feature", name: "The Kit" }), null);

  assert.equal(contentEntry("card", "Heave"), null);
  assert.equal(await lendOne(actor, lender, { kind: "card", name: "Heave" }), null);
  const action = await lendOne(actor, lender, { kind: "card", name: "Shoulder the Load" });
  const skill = await lendOne(actor, lender, { kind: "skill", name: "Heave" });
  assert.equal(action.type, "action");
  assert.equal(skill.type, "skill");
  assert.equal(action.getFlag("cardrpg", "catalogueId"), contentEntry("card", "Shoulder the Load").id);
  assert.equal(skill.getFlag("cardrpg", "catalogueId"), contentEntry("skill", "Heave").id);
  assert.deepEqual(cards("Shoulder the Load", "action").map(card => card.id), [action.id]);
  assert.deepEqual(cards("Heave", "skill").map(card => card.id), [skill.id]);
});

test("a node-only Faith Signature remains an unprepared miracle in a pack, grant, and lend", async t => {
  const { actor, items, seedItem } = fixture(t, ["faith.calling"]);
  const name = "Breath of the Spirit";
  const entry = contentEntry("spell", name);
  assert.equal(entry.definition.node, "faith.eternalspirit");
  assert.equal(entry.definition.pool, undefined);

  const lender = seedItem("Lender");
  const loan = await lendOne(actor, lender, { kind: "spell", name });
  await loan.delete();
  assert.equal(await takeNode(actor, "faith.eternalspirit"), true);
  const [grant] = items(name, "spell");
  const pack = packed("signatures", "breath-of-the-spirit");
  assert.equal(loan.getFlag("cardrpg", "catalogueId"), entry.id);
  assert.equal(grant.getFlag("cardrpg", "catalogueId"), entry.id);
  assert.equal(loan.system.lentBy, lender.id);
  for (const spell of [grant, loan, pack]) {
    assert.equal(spell.type, "spell");
    assert.equal(spell.system.kind, "miracle");
    assert.equal(spell.system.prepared, false);
    assert.equal(spell.img, pack.img);
    assert.deepEqual(spell.system.effect, pack.system.effect);
  }
});

/* [RULED 2027-01-01] A title is announced once: a second take of the node says nothing more. */
test("taking a title announces it once, and a minor node says nothing", async t => {
  const { actor, said } = fixture(t, ["shade.thief.crowds"]);
  assert.equal(await takeNode(actor, "shade.thief.fence"), true);
  assert.equal(said.length, 0);
  assert.equal(await takeNode(actor, "shade.cutpurse"), true);
  assert.deepEqual(said.map(data => data.flags.cardrpg.title), ["shade.cutpurse"]);
  assert.match(said[0].content, /takes the title <strong>Cutpurse<\/strong>/);
  await takeNode(actor, "shade.cutpurse");
  assert.equal(said.length, 1);
});
