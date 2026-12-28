import assert from "node:assert/strict";
import test from "node:test";
import * as checks from "../module/checks.mjs";

/*
 * **The scene's obstacle and the twist decks** (checks.mjs).  [CHANGED 2026-12-27]
 *
 * This file drove the first skill-check system end to end: a call, a challenge's two tracks, twist
 * debts, help and a Catch Breath. That system went with its engine, so what is tested here is what
 * the staged challenge stands on: the obstacle flag, read back from an older world's flags too, the
 * queue the active GM settles in, and the scene deck's Twist.
 */

class Collection extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  find(predicate) { return this.contents.find(predicate); }
  filter(predicate) { return this.contents.filter(predicate); }
  map(project) { return this.contents.map(project); }
}

function fixture() {
  const flags = new Map();
  const scene = {
    id: "third-landing",
    getFlag(namespace, key) { return structuredClone(flags.get(`${namespace}.${key}`)); },
    async setFlag(namespace, key, value) { flags.set(`${namespace}.${key}`, structuredClone(value)); },
    async unsetFlag(namespace, key) { flags.delete(`${namespace}.${key}`); }
  };
  const cards = new Collection();
  const messages = [];
  globalThis.game = { scenes: { active: scene }, cards, user: { isGM: true }, i18n: { localize: key => key } };
  globalThis.foundry = { utils: { escapeHTML: value => String(value) },
    data: { operators: { ForcedDeletion: class ForcedDeletion {} } } };
  globalThis.ChatMessage = {
    getWhisperRecipients: () => ["gm"],
    async create(data) { messages.push(data); return data; }
  };

  function makeStack(id, type, content = [], tag = "") {
    const stack = {
      id, type, name: id, cards: new Collection(), shuffled: 0,
      getFlag: (_namespace, key) => key === "cardrpgContent" ? tag : undefined,
      async shuffle() { this.shuffled++; },
      async updateEmbeddedDocuments(_type, updates) {
        for (const { _id, ...patch } of updates) Object.assign(this.cards.get(_id), patch);
      },
      async pass(destination, ids) {
        return ids.map(id => {
          const card = this.cards.get(id);
          if (this.type === "deck") card.drawn = true;
          else this.cards.delete(id);
          const copy = { ...card, drawn: false, isHome: destination.type === "deck" };
          destination.cards.set(id, copy);
          return copy;
        });
      }
    };
    for (const [sort, card] of content.entries()) {
      stack.cards.set(card.id, { drawn: false, faces: [{ name: card.name }], getFlag() {}, ...card, sort });
    }
    cards.set(id, stack);
    return stack;
  }
  return { scene, makeStack, messages };
}

function twist(id, name, pressure = 0) {
  return { id, name, type: "twist", system: { cost: `${name} costs`, pressure } };
}

test("a written obstacle is read as written", async () => {
  const { scene } = fixture();
  const obstacle = { version: 1, id: "run", cast: ["mira"], call: null, challenge: { mode: "staged", id: "run" } };
  await checks.writeObstacle(scene, obstacle);
  assert.deepEqual(checks.readObstacle(scene), obstacle);
});

test("an older world's call and challenge flags are read back as one obstacle", async () => {
  const { scene } = fixture();
  await scene.setFlag("cardrpg", "challenge", { id: "old-challenge", who: ["mira", 7] });
  const read = checks.readObstacle(scene);
  assert.equal(read.version, 1);
  assert.equal(read.id, "old-challenge");
  assert.deepEqual(read.cast, ["mira"]);
  assert.equal(Object.hasOwn(read, "debts"), false);
});

test("only a staged challenge reads as one", async () => {
  const { scene } = fixture();
  await scene.setFlag("cardrpg", "challenge", { id: "old-challenge", progress: 1, who: [] });
  assert.equal(checks.readChallenge(), null);
  await checks.writeObstacle(scene, { version: 1, id: "run", cast: [], call: null,
    challenge: { mode: "staged", id: "run", note: "Force a Lock" } });
  assert.equal(checks.readChallenge()?.note, "Force a Lock");
});

test("the queue settles one at a time, and a failure does not stop it", async () => {
  const order = [];
  const slow = checks.inTurn(async () => { await new Promise(done => setTimeout(done, 20)); order.push("first"); });
  const broken = checks.inTurn(async () => { order.push("second"); throw new Error("refused"); });
  const after = checks.inTurn(async () => { order.push("third"); return "done"; });
  await slow;
  await assert.rejects(broken, /refused/);
  assert.equal(await after, "done");
  assert.deepEqual(order, ["first", "second", "third"]);
});

test("a staged Twist is whispered to the GM, and an empty deck is reshuffled first", async () => {
  const { makeStack, messages } = fixture();
  const deck = makeStack("twists", "deck", [], "twist-deck");
  const discard = makeStack("twist-discard", "pile", [twist("time", "Time", 1)], "twist-discard");
  const drawn = await checks.stageTwist("Force a Lock");
  assert.equal(drawn.name, "Time");
  assert.equal(drawn.pressure, 1);
  assert.equal(deck.shuffled, 1);
  assert.equal(discard.cards.has("time"), true);
  assert.deepEqual(messages.at(-1).whisper, ["gm"]);
  assert.match(messages.at(-1).content, /Force a Lock/);
});

test("a Twist with a cost offers it to the GM as a button, and only when asked who it lands on", async () => {
  const { makeStack, messages } = fixture();
  makeStack("twists", "deck", [twist("hurt", "Hurt"), twist("hurt2", "Hurt")], "twist-deck");
  makeStack("twist-discard", "pile", [], "twist-discard");
  await checks.stageTwist("Force a Lock", { lead: "a", who: ["a"] });
  const offered = messages.at(-1);
  assert.deepEqual(offered.flags.cardrpg.twist.costs.map(c => c.kind + ":" + c.actor), ["hurt:a"]);
  assert.match(offered.content, /class="cr-twist-apply" data-cost="0">Apply · Somebody loses 2 Health</);
  assert.match(offered.content, /<\/div>$/);
  await checks.stageTwist("Force a Lock");
  assert.equal(messages.at(-1).flags, undefined);
  assert.doesNotMatch(messages.at(-1).content, /cr-twist-apply/);
});

test("with no twist deck in the world, nothing is drawn", async () => {
  fixture();
  assert.equal(await checks.stageTwist("Force a Lock"), null);
});
