import assert from "node:assert/strict";
import test from "node:test";
import { needsGM } from "../module/relay.mjs";

/*
 * **When the relay sends a write to the GM, and when it leaves it alone.**  [2026-12-12]
 *
 * The live suite drives the relay end to end from a player's tab. These pin the decision itself,
 * against stubs: a write goes to the GM only when a player is making it, a GM is there to take it,
 * the document is a kind the relay carries, and at least one document in it is one the player may
 * not write. Everything else goes to Foundry unchanged.
 */

function world(t, { gmHere = true } = {}) {
  const saved = new Map(["game", "foundry"]
    .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const player = { isGM: false, name: "Player" };
  globalThis.game = {
    user: player,
    users: { activeGM: gmHere ? { isSelf: false } : null }
  };
  globalThis.foundry = { abstract: { DataModel: class {} } };
  return player;
}

/* A document class whose instances the player may write when `mine` is true. */
function kind(name, docs = {}) {
  class Doc {
    constructor(data) { this.mine = !!data?.mine; }
    canUserModify() { return this.mine; }
  }
  Doc.documentName = name;
  Doc.collection = new Map(Object.entries(docs).map(([id, mine]) => {
    const doc = new Doc({ mine });
    return [id, doc];
  }));
  return Doc;
}

test("a player's write to their own document stays on their client", t => {
  world(t);
  const Actor = kind("Actor", { mine: true });
  assert.equal(needsGM(Actor, "update", { updates: [{ _id: "mine" }] }), false);
});

test("a player's write to the GM's document goes to the GM", t => {
  world(t);
  const Actor = kind("Actor", { mine: true, goblin: false });
  assert.equal(needsGM(Actor, "update", { updates: [{ _id: "goblin" }] }), true);
  assert.equal(needsGM(Actor, "update", { updates: [{ _id: "mine" }, { _id: "goblin" }] }), true);
  assert.equal(needsGM(Actor, "delete", { ids: ["goblin"] }), true);
  assert.equal(needsGM(Actor, "create", { data: [{ mine: false }] }), true);
  assert.equal(needsGM(Actor, "create", { data: [{ mine: true }] }), false);
});

test("nothing is relayed without a player, a GM, or a kind the relay carries", t => {
  const player = world(t);
  const Actor = kind("Actor", { goblin: false });
  const User = kind("User", { someone: false });
  const theirs = { updates: [{ _id: "goblin" }] };
  assert.equal(needsGM(User, "update", { updates: [{ _id: "someone" }] }), false, "users are never relayed");
  assert.equal(needsGM(Actor, "update", { ...theirs, pack: "world.creatures" }), false, "compendium writes");
  assert.equal(needsGM(Actor, "update", { ...theirs, cardrpgRelayed: "x" }), false, "already relayed");
  assert.equal(needsGM(Actor, "update", theirs, { isGM: false }), false, "a user other than this client");
  player.isGM = true;
  assert.equal(needsGM(Actor, "update", theirs), false, "the GM writes for themselves");
});

test("with no GM connected, Foundry answers as before", t => {
  world(t, { gmHere: false });
  const Actor = kind("Actor", { goblin: false });
  assert.equal(needsGM(Actor, "update", { updates: [{ _id: "goblin" }] }), false);
});

test("a document the client cannot find is left to Foundry", t => {
  world(t);
  const Actor = kind("Actor", {});
  assert.equal(needsGM(Actor, "update", { updates: [{ _id: "nowhere" }] }), false);
});
