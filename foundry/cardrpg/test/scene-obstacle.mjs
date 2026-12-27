import assert from "node:assert/strict";
import test from "node:test";
import * as checks from "../module/checks.mjs";

class Collection extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  find(predicate) { return this.contents.find(predicate); }
  filter(predicate) { return this.contents.filter(predicate); }
  map(project) { return this.contents.map(project); }
}

function fixture() {
  let nextId = 0;
  const callbacks = [];
  const messages = [];
  const cards = new Collection();
  const actors = new Collection();
  const users = new Collection();
  const scenes = new Collection();
  const chat = new Collection();
  const makeUser = (id, isGM = false) => {
    const user = { id, isGM, get isSelf() { return game.user.id === this.id; } };
    users.set(id, user);
    return user;
  };
  const GM = makeUser("gm", true);
  users.activeGM = GM;

  function makeScene(id) {
    const flags = new Map();
    const scene = {
      id,
      getFlag(namespace, key) { return structuredClone(flags.get(`${namespace}.${key}`)); },
      async setFlag(namespace, key, value) { flags.set(`${namespace}.${key}`, structuredClone(value)); },
      async unsetFlag(namespace, key) { flags.delete(`${namespace}.${key}`); }
    };
    scenes.set(id, scene);
    return scene;
  }

  const scene = makeScene("third-landing");
  scenes.active = scene;
  globalThis.game = { user: GM, users, actors, cards, scenes, messages: chat,
    i18n: { localize: key => key, format: key => key } };
  globalThis.canvas = { ready: false, scene };
  globalThis.ui = { notifications: { info() {}, warn() {} } };
  globalThis.foundry = { utils: {
    randomID: () => `id-${++nextId}`,
    escapeHTML: value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  }, data: { operators: { ForcedDeletion: class ForcedDeletion {} } } };

  async function asUser(user, work) {
    const before = game.user;
    game.user = user;
    try { return await work(); }
    finally { game.user = before; }
  }

  globalThis.Hooks = {
    on(name, callback) { if (name === "createChatMessage") callbacks.push(callback); },
    callAll() {}
  };
  globalThis.ChatMessage = {
    getSpeaker: ({ actor }) => ({ actor: actor.id }),
    getWhisperRecipients: () => [GM.id],
    async create(data) {
      const author = game.user;
      const message = { ...data, id: `message-${++nextId}`, author,
        getFlag: (namespace, key) => data.flags?.[namespace]?.[key] };
      messages.push(message);
      chat.set(message.id, message);
      await asUser(GM, async () => {
        for (const callback of callbacks) await callback(message, {}, author.id);
      });
      return message;
    }
  };
  checks.registerCheckHooks();

  function makeStack(id, type, content = [], tag = "") {
    const stack = {
      id, type, name: id, cards: new Collection(),
      getFlag: (_namespace, key) => key === "cardrpgContent" ? tag : undefined,
      async shuffle() {},
      async updateEmbeddedDocuments(_type, updates) {
        for (const { _id, ...patch } of updates) Object.assign(this.cards.get(_id), patch);
      },
      async pass(destination, ids) {
        return ids.map(id => {
          const card = this.cards.get(id);
          if (this.type === "deck") card.drawn = true;
          else this.cards.delete(id);
          const copy = { ...card, drawn: false, isHome: destination.type === "deck",
            async delete() { destination.cards.delete(id); } };
          destination.cards.set(id, copy);
          return copy;
        });
      }
    };
    for (const [sort, card] of content.entries()) {
      stack.cards.set(card.id, { drawn: false, faces: [{ name: card.name }],
        getFlag() {}, ...card, sort });
    }
    cards.set(id, stack);
    return stack;
  }

  function makePlayer(id, name, { fate = [], skill = [], discard = [], hand = [] } = {}) {
    const user = makeUser(`${id}-player`);
    const system = { activeConditions: [], decks: {} };
    const actor = { id, name, system, items: [], type: "character", isOwner: true,
      testUserPermission: candidate => candidate.id === user.id || candidate.isGM };
    for (const [slot, type, entries] of [
      ["fate", "deck", fate], ["fateDiscard", "pile", []], ["skill", "deck", skill],
      ["skillDiscard", "pile", discard], ["skillHand", "hand", hand], ["actionSpent", "pile", []]
    ]) {
      system.decks[slot] = makeStack(`${id}-${slot}`, type, entries).id;
    }
    actors.set(id, actor);
    return { actor, user, stack: slot => cards.get(system.decks[slot]) };
  }

  return { scene, makePlayer, makeStack, asUser, messages };
}

function skill(id, approach, value = 3) {
  const serves = key => key === approach;
  return { id, name: id, type: "skill", system: { approach, value, serves,
    worth: key => serves(key) ? value : null } };
}

function fate(id, special = "") {
  return { id, name: id, type: "fate", system: { value: 0, special } };
}

function twist(id, name, pressure, gives = false) {
  return { id, name, type: "twist", system: { cost: name, pressure, gives } };
}

function tracks() {
  const { progress, pressure, won, lost } = checks.readChallenge();
  return { progress, pressure, won, lost };
}

test("The Third Landing resolves a two-player Challenge without losing its final twist", async () => {
  const { scene, makePlayer, makeStack, asUser, messages } = fixture();
  foundry.applications={api:{DialogV2:{confirm:async()=>true}}};
  const climb = skill("Climb to the ledge", "might");
  const lift = skill("Lift Iven", "might");
  const brace = skill("Brace the sluice", "lore");
  const exhausted = skill("Read the flood marks", "lore");
  const mira = makePlayer("mira", "Mira", { fate: [fate("mira-plain"), fate("mira-crit", "crit")],
    hand: [climb, lift] });
  const tavi = makePlayer("tavi", "Tavi", { fate: [fate("tavi-plain")],
    skill: [skill("Rig a line", "might"), skill("Watch the water", "wits")],
    discard: [exhausted, brace, skill("Ready the ferry", "agility")] });
  makeStack("twists", "deck", [twist("time", "Time", 1), twist("opening", "Opening", 0, true)], "twist-deck");
  makeStack("twist-discard", "pile", [], "twist-discard");

  for (const {actor} of [mira,tavi]) {
    actor.system.rest={tokens:1};
    actor.update=async changes=>{actor.system.rest.tokens=changes["system.rest.tokens"];};
  }
  await checks.startChallenge({ note: "Rescue Iven and Nella", progressMax: 4, pressureMax: 3,
    who: [mira.actor.id, tavi.actor.id], check: { approaches: ["might", "lore"], dc: 5 } });
  assert.deepEqual(checks.readCall().approaches, ["might", "lore"]);
  /* [CHANGED 2026-12-27] The result a check stamps, posted as the message the GM's hook reads. The
   * first check engine posted it and went on 2026-12-27; the track and the debts are what this
   * test is about, and the sibling test below already posts it the same way. */
  const attempt = (player, outcome) => asUser(player.user, () => ChatMessage.create({ flags: { cardrpg: {
    outcome, checkScope: checks.checkScope(), who: player.actor.id, whoName: player.actor.name } } }));

  await attempt(mira, "partial");
  assert.deepEqual(tracks(), { progress: 1, pressure: 1, won: false, lost: false });
  const debt = checks.twistQueue()[0];
  assert.deepEqual(debt.ids, [mira.actor.id]);
  assert.equal(checks.twistCounts().deck, 2);
  const drawn = await checks.drawTwist({ two: true, debt: debt.id, pay: debt.ids, label: debt.label });
  assert.deepEqual(drawn.map(card => card.name), ["Time", "Opening"]);
  assert.deepEqual(checks.readDebts().map(({ actor }) => actor), [mira.actor.id]);
  assert.deepEqual(tracks(), { progress: 1, pressure: 1, won: false, lost: false });
  const [choice] = checks.twistCounts().choices;
  assert.doesNotMatch(JSON.stringify(scene.getFlag("cardrpg", "obstacle")), /"(Time|Opening)"/);
  assert.ok(messages.some(message => message.whisper?.includes("gm")
    && /Time/.test(message.content) && /Opening/.test(message.content)));
  await asUser(tavi.user, () => checks.chooseTwist(choice.id, 0));
  assert.equal(checks.readChallenge().pressure, 1);
  assert.equal(checks.twistCounts().choices.length, 1);
  await checks.chooseTwist(choice.id, 1);
  assert.deepEqual(checks.readDebts(), []);
  assert.equal(checks.readChallenge().pressure, 1);
  assert.equal(checks.twistCounts().choices.length, 0);

  await asUser(tavi.user, () => checks.catchBreathInChallenge(tavi.actor, exhausted.id));
  assert.deepEqual(tracks(), { progress: 1, pressure: 2, won: false, lost: false });
  assert.equal(tavi.stack("actionSpent").cards.has(exhausted.id), true);
  assert.equal(tavi.stack("skillDiscard").cards.size, 0);
  assert.equal(tavi.stack("skillHand").cards.size, 4);
  await asUser(tavi.user, () => checks.catchBreathInChallenge(tavi.actor, exhausted.id));
  assert.equal(checks.readChallenge().pressure, 2);

  await attempt(mira, "critical");
  assert.deepEqual(tracks(), { progress: 3, pressure: 2, won: false, lost: false });
  await attempt(tavi, "partial");
  assert.deepEqual(tracks(), { progress: 4, pressure: 3, won: true, lost: false });
  assert.deepEqual(checks.readDebts().map(({ actor }) => actor), [tavi.actor.id]);
  assert.equal(checks.canAnswerCheck(tavi.actor), false);
  assert.equal(await checks.advanceChallenge("fail"), null);
  assert.deepEqual(tracks(), { progress: 4, pressure: 3, won: true, lost: false });

  const lastDebt = checks.twistQueue()[0];
  const lastDraw = await checks.drawTwist({ two: true, debt: lastDebt.id });
  const [lastChoice] = checks.twistCounts().choices;
  assert.equal((await checks.chooseTwist(lastChoice.id, lastDraw.findIndex(card => card.name === "Time"))).name,
    "Time");
  assert.deepEqual(tracks(), { progress: 4, pressure: 4, won: true, lost: false });
  assert.deepEqual(checks.readDebts(), []);
});

test("an obsolete check result cannot change a newly called step", async () => {
  const { scene, makePlayer, asUser } = fixture();
  const mira = makePlayer("mira", "Mira");
  const tavi = makePlayer("tavi", "Tavi");
  const cast = [mira.actor.id, tavi.actor.id];
  await checks.setCall({ note: "Read the flood marks", approaches: ["wits"], who: cast });
  await checks.oweTwist({ actor: mira.actor.id, name: mira.actor.name, kind: "fail" });
  const standalone = checks.checkScope();
  const standaloneDebt = checks.readDebts()[0];

  await checks.startChallenge({ note: "The Third Landing", progressMax: 4, pressureMax: 3,
    who: cast, check: { note: "Reach the inspection ledge", approaches: ["might"], dc: 5 } });
  assert.equal(checks.sameScope(standalone), false);
  assert.equal(checks.readCall().note, "Reach the inspection ledge");
  assert.deepEqual(checks.readDebts(), [standaloneDebt]);
  await checks.advanceChallenge("success");
  const obsolete = checks.checkScope();

  await checks.setCall({ note: "Open the sluice", approaches: ["lore"], dc: 7, who: cast });
  assert.equal(checks.sameScope(obsolete), false);
  assert.deepEqual(tracks(), { progress: 1, pressure: 0, won: false, lost: false });
  assert.equal(checks.readCall().dc, 7);

  await asUser(tavi.user, () => ChatMessage.create({ flags: { cardrpg: {
    outcome: "partial", checkScope: obsolete, who: tavi.actor.id, whoName: tavi.actor.name
  } } }));
  assert.deepEqual(tracks(), { progress: 1, pressure: 0, won: false, lost: false });
  assert.deepEqual(checks.readDebts(), [standaloneDebt]);
  assert.ok(scene.getFlag("cardrpg", "obstacle"));
  assert.equal(scene.getFlag("cardrpg", "call"), undefined);
  assert.equal(scene.getFlag("cardrpg", "challenge"), undefined);
});

test("the first write preserves an in-progress legacy obstacle", async () => {
  const { scene, makePlayer } = fixture();
  const mira = makePlayer("mira", "Mira");
  const cast = [mira.actor.id];
  await scene.setFlag("cardrpg", "call", {
    id: "old-call", note: "Cross the loose plates", approach: "agility", dc: 5, who: cast
  });
  await scene.setFlag("cardrpg", "challenge", {
    id: "old-challenge", note: "The Third Landing", progress: 1, pressure: 1,
    progressMax: 4, pressureMax: 3, who: cast
  });
  await scene.setFlag("cardrpg", "twistDebts", [
    { actor: mira.actor.id, name: mira.actor.name, kind: "partial" }
  ]);

  assert.deepEqual(checks.readCall().approaches, ["agility"]);
  assert.deepEqual(tracks(), { progress: 1, pressure: 1, won: false, lost: false });
  await checks.advanceChallenge("success");
  assert.ok(scene.getFlag("cardrpg", "obstacle"));
  assert.deepEqual(tracks(), { progress: 2, pressure: 1, won: false, lost: false });
  assert.equal(checks.readCall().note, "Cross the loose plates");
  assert.deepEqual(checks.twistQueue()[0].ids, cast);
});

test("twists group into two rows per step with the worst result first", async () => {
  const { makePlayer } = fixture();
  const cast = [makePlayer("mira", "Mira"), makePlayer("tavi", "Tavi"),
    makePlayer("iona", "Iona"), makePlayer("vera", "Vera")].map(player => player.actor);
  await checks.setCall({ note: "Cross the loose plates", approaches: ["agility"],
    who: cast.map(actor => actor.id) });
  for (const [index, actor] of cast.entries()) {
    await checks.oweTwist({ actor: actor.id, name: actor.name, kind: index === 1 ? "fail" : "partial" });
  }

  const queue = checks.twistQueue();
  assert.equal(queue.length, 2);
  assert.deepEqual(queue[0].ids, ["tavi"]);
  assert.equal(queue[0].kind, "fail");
  assert.deepEqual(new Set(queue[1].ids), new Set(["mira", "iona", "vera"]));
  assert.equal(queue[1].kind, "partial");
  assert.equal(queue[1].shared, true);

  await checks.forgiveTwist(queue[0].id);
  const remaining = checks.twistQueue();
  assert.equal(remaining.length, 1);
  assert.deepEqual(new Set(remaining[0].ids), new Set(["mira", "iona", "vera"]));
  assert.equal(remaining[0].shared, true);
});

test("Time advances Pressure only when the GM picks that twist", async () => {
  const { makePlayer, makeStack } = fixture();
  const mira = makePlayer("mira", "Mira");
  makeStack("twists", "deck", [twist("time", "Time", 1), twist("opening", "Opening", 0, true)], "twist-deck");
  makeStack("twist-discard", "pile", [], "twist-discard");
  await checks.startChallenge({ progressMax: 4, pressureMax: 3, who: [mira.actor.id], check: { dc: 5 } });
  await checks.oweTwist({ actor: mira.actor.id, name: mira.actor.name, kind: "partial" });
  const debt = checks.twistQueue()[0];
  await checks.drawTwist({ two: true, debt: debt.id, pay: debt.ids, label: debt.label });
  const [choice] = checks.twistCounts().choices;
  assert.equal(checks.readChallenge().pressure, 0);
  await checks.chooseTwist(choice.id, 0);
  assert.equal(checks.readChallenge().pressure, 1);
  assert.deepEqual(checks.readDebts(), []);
  await checks.chooseTwist(choice.id, 0);
  assert.equal(checks.readChallenge().pressure, 1);

  await checks.oweTwist({ actor: mira.actor.id, name: mira.actor.name, kind: "fail" });
  const oldDebt = checks.twistQueue()[0];
  const oldDraw = await checks.drawTwist({ two: true, debt: oldDebt.id });
  const [oldChoice] = checks.twistCounts().choices;
  await checks.endChallenge();
  await checks.startChallenge({ progressMax: 4, pressureMax: 3, who: [mira.actor.id], check: { dc: 5 } });
  await checks.chooseTwist(oldChoice.id, oldDraw.findIndex(card => card.name === "Time"));
  assert.equal(checks.readChallenge().pressure, 0);
  assert.deepEqual(checks.readDebts(), []);
});
