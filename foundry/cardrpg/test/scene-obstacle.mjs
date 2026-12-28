import assert from "node:assert/strict";
import test from "node:test";
import * as obs from "../module/challenges/obstacle.mjs";
import * as twists from "../module/challenges/twists.mjs";

/*
 * **The scene's obstacle and the twist decks** (challenges/obstacle.mjs, challenges/twists.mjs).
 * What the staged challenge stands on: the obstacle flag, the queue the active GM settles in, and
 * the scene deck's Twist.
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
  const obstacle = { version: 1, id: "run", cast: ["mira"], challenge: { mode: "staged", id: "run" } };
  await obs.writeObstacle(scene, obstacle);
  assert.deepEqual(obs.readObstacle(scene), obstacle);
});

test("a scene with no obstacle reads as an empty one", async () => {
  const { scene } = fixture();
  assert.deepEqual(obs.readObstacle(scene), { version: 1, id: null, cast: [], challenge: null });
});

test("only a staged challenge reads as one", async () => {
  const { scene } = fixture();
  assert.equal(obs.readChallenge(), null);
  await obs.writeObstacle(scene, { version: 1, id: "run", cast: [],
    challenge: { mode: "staged", id: "run", note: "Force a Lock" } });
  assert.equal(obs.readChallenge()?.note, "Force a Lock");
});

test("the queue settles one at a time, and a failure does not stop it", async () => {
  const order = [];
  const slow = obs.inTurn(async () => { await new Promise(done => setTimeout(done, 20)); order.push("first"); });
  const broken = obs.inTurn(async () => { order.push("second"); throw new Error("refused"); });
  const after = obs.inTurn(async () => { order.push("third"); return "done"; });
  await slow;
  await assert.rejects(broken, /refused/);
  assert.equal(await after, "done");
  assert.deepEqual(order, ["first", "second", "third"]);
});

test("a staged Twist is whispered to the GM, and an empty deck is reshuffled first", async () => {
  const { makeStack, messages } = fixture();
  const deck = makeStack("twists", "deck", [], "twist-deck");
  const discard = makeStack("twist-discard", "pile", [twist("time", "Time", 1)], "twist-discard");
  const drawn = await twists.stageTwist("Force a Lock");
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
  await twists.stageTwist("Force a Lock", { lead: "a", who: ["a"] });
  const offered = messages.at(-1);
  assert.deepEqual(offered.flags.cardrpg.twist.costs.map(c => c.kind + ":" + c.actor), ["hurt:a"]);
  assert.match(offered.content, /class="cr-twist-apply" data-cost="0">Apply · Somebody loses 2 Health</);
  assert.match(offered.content, /<\/div>$/);
  await twists.stageTwist("Force a Lock");
  assert.equal(messages.at(-1).flags, undefined);
  assert.doesNotMatch(messages.at(-1).content, /cr-twist-apply/);
});

test("a Doubt Twist offers the lead a Doubt", async () => {
  const { makeStack, messages } = fixture();
  makeStack("twists", "deck", [twist("doubt", "Doubt")], "twist-deck");
  makeStack("twist-discard", "pile", [], "twist-discard");
  await twists.stageTwist("Force a Lock", { lead: "a", who: ["a", "b"] });
  assert.deepEqual(messages.at(-1).flags.cardrpg.twist.costs.map(c => c.kind + ":" + c.actor), ["doubt:a"]);
});

test("with no twist deck in the world, nothing is drawn", async () => {
  fixture();
  assert.equal(await twists.stageTwist("Force a Lock"), null);
});
