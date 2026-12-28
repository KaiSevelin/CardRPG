import assert from "node:assert/strict";
import test from "node:test";
import { CARDRPG } from "../module/config.mjs";
import { MIND_POOL, SHADE_POOL, STRENGTH_POOL } from "../module/content.mjs";
import { available, dealSkillHand, harmCardData, refill } from "../module/decks.mjs";
import { registerDownTrigger } from "../module/harm.mjs";
import { addBlock, blockAtOwnTurn, blockGivenEnds, throwAway, leavesTheHand, bestDefender, counter, overwatchShot, raiseOwnBlock, resolveAttack, resolveDefend, resolveTaint, resolveUse,
  spentBlock, worthAnswering } from "../module/resolve.mjs";

class Collection extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  filter(predicate) { return this.contents.filter(predicate); }
  map(project) { return this.contents.map(project); }
}

function fixture(t) {
  const saved = new Map(
    ["game", "canvas", "foundry", "ui", "Hooks", "ChatMessage"]
      .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  );
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  t.mock.method(Math, "random", () => 0);

  let nextCard = 0;
  const cards = new Collection();
  const messages = [];
  const draws = [];
  globalThis.game = { cards, combat: { started: true }, i18n: { localize: key => key, format: key => key } };
  globalThis.canvas = { ready: false };
  globalThis.foundry = { utils: { escapeHTML: value => String(value) }, data: { operators: { ForcedDeletion: class ForcedDeletion {} } } };
  globalThis.ui = { notifications: { info() {}, warn() {} } };
  globalThis.ChatMessage = {
    getSpeaker: ({ actor }) => ({ actor: actor.id }),
    async create(data) { messages.push(data); }
  };
  globalThis.Hooks = {
    callAll(name, data) { if (name === "cardrpgFateDrawn") draws.push(data); }
  };

  function stack(id, type) {
    const data = {
      id, name: id, type, cards: new Collection(),
      add(entry) {
        const card = { id: String(nextCard), sort: nextCard++, drawn: false, isHome: true,
          faces: [{ name: entry.name }], system: {}, getFlag() {}, ...entry };
        this.cards.set(card.id, card);
        return card;
      },
      async shuffle() {},
      async createEmbeddedDocuments(_type, entries) { return entries.map(entry => this.add(entry)); },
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
    cards.set(id, data);
    return data;
  }

  function figure(id, {
    health = 10, armor = 0, block = 0, blockOnce = 0, unbowed = false, handSize = 2
  } = {}) {
    const slots = {};
    for (const [name, type] of [
      ["action", "deck"], ["actionHand", "hand"], ["actionDiscard", "pile"],
      ["skill", "deck"], ["skillHand", "hand"], ["skillDiscard", "pile"],
      ["fate", "deck"], ["fateDiscard", "pile"]
    ]) slots[name] = stack(`${id}-${name}`, type);
    slots.fate.add({ name: "Neutral", type: "fate", system: { value: 0, special: "" } });
    const actor = {
      id, name: id, type: "character", items: [],
      system: { health: { value: health, max: 10 }, armor, block, blockOnce,
        activeConditions: unbowed ? [{ key: "unbowed" }] : [], handSize: { max: handSize },
        stamina: { value: 3 }, decks: Object.fromEntries(Object.entries(slots).map(([name, value]) => [name, value.id])) },
      async update(changes) {
        for (const [path, value] of Object.entries(changes)) {
          const keys = path.split(".");
          const key = keys.pop();
          const parent = keys.reduce((entry, field) => (entry[field] ??= {}), this);
          parent[key] = value;
        }
      }
    };
    return { actor, slots };
  }

  return { figure, messages, draws };
}

function injuries(draws) {
  return draws.map(({ actor, why }) => [actor.id, why]);
}

function wounds(slots) {
  return slots.actionDiscard.cards.filter(card => card.type === "wound");
}

test("Shatter spends Frozen only when it lands, and deals ordinary damage without it", async t => {
  const { figure } = fixture(t);
  const { actor: attacker, slots } = figure("attacker");
  const { actor: defender } = figure("defender");
  const { primary: [step] } = STRENGTH_POOL.find(({ name }) => name === "Shatter");
  const item = { name: "Maul", system: { tags: ["heavy"], verbs: { strike: { value: 3 } } } };
  defender.system.conditions = [{ key: "frozen", value: 2, duration: 2 }];
  Object.defineProperty(defender.system, "activeConditions", { get() { return this.conditions; } });
  defender.system.toObject = () => ({ conditions: defender.system.conditions });
  const [miss] = slots.fate.cards.contents;
  miss.system.special = "miss";
  for (let i = 0; i < 2; i++) slots.fate.add({ name: "Neutral", type: "fate", system: { value: 0, special: "" } });
  const attack = () => resolveAttack(attacker, { item, step, targets: [defender] });

  assert.equal((await attack()).rows[0].dealt, 0);
  assert.equal(defender.system.conditions[0].key, "frozen");
  slots.fate.cards.get(miss.id).sort = Math.max(...slots.fate.cards.map(card => card.sort)) + 1;
  assert.equal((await attack()).rows[0].dealt, 7);                 // Maul 3, +4 against Frozen
  assert.deepEqual(defender.system.conditions, []);
  assert.equal((await attack()).rows[0].dealt, 3);
});

test("Rupture counts every active condition before Fate, armour and Block", async t => {
  const { figure } = fixture(t);
  const { actor: caster, slots } = figure("caster");
  const { actor: target } = figure("target", { armor: 1, block: 1 });
  const { actor: untouched } = figure("untouched");
  const { name, effect } = MIND_POOL.find(spell => spell.name === "Rupture");
  const item = { name, system: { verbs: { cast: { value: 0 } } } };
  const conditions = [
    { key: "marked", duration: 1 }, { key: "wet", duration: 2 },
    { key: "frozen", value: 2, duration: 1 }, { key: "imbued", duration: 1 }
  ];
  target.system.activeConditions = structuredClone(conditions);
  slots.fate.cards.contents[0].system.value = 1;
  slots.fate.add({ name: "Neutral", type: "fate", system: { value: 0, special: "" } });
  const cast = targets => resolveAttack(caster, { verb: "cast", item, step: effect, targets });

  assert.equal(await cast([target, untouched]), null);
  const result = await cast([target]);
  assert.equal(result.fate.result, 5);
  assert.equal(result.rows[0].dealt, 3);
  assert.equal(target.system.health.value, 7);
  assert.deepEqual(target.system.activeConditions, conditions);
  assert.equal((await cast([untouched])).rows[0].dealt, 0);
});

for (const [label, { marked = true, miss = false, allyX = 400, grappled = false } = {}, moves] of [
  ["a hit on a Marked enemy", {}, true],
  ["a hit on an ordinary enemy", { marked: false }, false],
  ["a Miss against a Marked enemy", { miss: true }, false],
  ["an ally outside adjacency", { allyX: 500 }, false],
  ["a Grappled ally", { grappled: true }, false]
]) {
  test(`Covering Shot grants the step only when eligible: ${label}`, async t => {
    const { figure, messages } = fixture(t);
    const { actor: shooter, slots } = figure("Shade");
    const { actor: enemy } = figure("Watcher", { armor: 9 });
    const { actor: ally } = figure("Mind");
    enemy.type = "npc";
    if (marked) enemy.system.activeConditions = [{ key: "marked" }];
    if (grappled) ally.system.activeConditions = [{ key: "grappled" }];
    if (miss) slots.fate.cards.contents[0].system.special = "miss";
    const positioned = [[shooter, 0], [enemy, 300], [ally, allyX]];
    canvas.ready = true;
    canvas.tokens = { placeables: positioned.map(([actor, x]) => ({ actor: Object.assign(actor, { x, y: 0 }) })) };
    const { primary: [step] } = SHADE_POOL.find(card => card.name === "Covering Shot");
    const item = { name: "Bow", system: { tags: ["ranged"], verbs: { strike: { value: 3, range: 8 } } } };

    await resolveAttack(shooter, { item, step, targets: [enemy] });

    const offers = messages.filter(message => message.content.includes("may immediately"));
    assert.equal(offers.length, moves ? 1 : 0);
    if (moves) assert.match(offers[0].content, /Mind<\/strong> may immediately <strong>Move 1/);
    assert.equal(enemy.system.health.value, 10);
    assert.equal(ally.system.stamina.value, 3);
    assert.equal(ally.x, allyX);
  });
}

for (const judged of [false, true]) {
  test(`Take the Blow redirects a lethal hit from ${judged ? "a Judged" : "an ordinary"} attacker`, async t => {
    const { figure } = fixture(t);
    const { actor: attacker } = figure("attacker");
    const { actor: ally, slots: allySlots } = figure("ally", { health: 2 });
    const { actor: guard, slots } = figure("guard", { armor: 1, block: 1, blockOnce: 1 });
    const card = STRENGTH_POOL.find(({ name }) => name === "Take the Blow");
    attacker.type = "npc";
    attacker.system.activeConditions = judged ? [{ key: "judged" }] : [];
    canvas.ready = true;
    canvas.tokens = { placeables: [attacker, ally, guard].map((actor, index) => {
      Object.assign(actor, { x: index * 100, y: 0 });
      return { actor };
    }) };
    if (judged) slots.actionHand.add({ name: "Interpose", type: "action", system: { reaction: "bodyguard" } });
    const payment = slots.actionHand.add({ name: card.name, type: "action", system: {
      reaction: card.reaction, reactionWhen: card.reactionWhen
    } });
    const brace = slots.actionHand.add({ name: "Brace", type: "action" });
    const allyBrace = allySlots.actionHand.add({ name: "Ally's Brace", type: "action" });
    const item = { name: "Heavy weapon", system: { verbs: { strike: { value: 7 } } } };

    const result = await resolveAttack(attacker, { item, targets: [ally] });

    assert.equal(result.rows[0].guard.card, "Take the Blow");
    assert.equal(result.rows[0].guard.reduce, judged ? 1 : 0);
    assert.equal(ally.system.health.value, 2);
    assert.equal(guard.system.health.value, judged ? 6 : 5);
    assert.equal(guard.system.block, 0);
    assert.equal(wounds(slots).length, judged ? 0 : 1);
    assert.equal(guard.system.stamina.value, 2);
    assert.ok(slots.actionDiscard.cards.has(payment.id));
    assert.ok(slots.actionHand.cards.has(brace.id));
    assert.ok(allySlots.actionHand.cards.has(allyBrace.id));
  });
}

for (const [flavour, slot, draw, handSize] of [
  ["body", "action", refill, 2],
  ["mind", "skill", dealSkillHand, CARDRPG.defaults.skillHandSize]
]) {
  test(`drawn ${flavour} Taint causes a drop, one Wound, and a free replacement`, async t => {
    const { figure, draws } = fixture(t);
    const { actor, slots } = figure("scout", { health: 1, armor: 9, block: 4, handSize });
    const taint = slots[slot].add(harmCardData("taint", { flavour }));
    for (let n = 0; n < handSize; n++) slots[slot].add({ name: `Plain ${n}`, type: slot });
    const drops = [];
    registerDownTrigger(target => {
      drops.push({ target, health: target.system.health.value, wounds: wounds(slots).length, draws: draws.length });
    });
    t.after(() => registerDownTrigger(undefined));

    await draw(actor);

    assert.equal(actor.system.health.value, 0);
    assert.equal(actor.system.block, 4);
    assert.ok(slots[`${slot}Discard`].cards.has(taint.id));
    assert.equal(slots[`${slot}Hand`].cards.size, handSize);
    assert.equal(available(slots[slot]).length, 0);
    assert.equal(wounds(slots).length, 1);
    assert.deepEqual(injuries(draws), [[actor.id, "injury draw"]]);
    assert.deepEqual(drops, [{ target: actor, health: 0, wounds: 0, draws: 0 }]);
  });
}

test("Unbowed stops drawn Taint damage and still draws a replacement", async t => {
  const { figure, messages, draws } = fixture(t);
  const { actor, slots } = figure("guardian", { health: 1, unbowed: true, handSize: 1 });
  const taint = slots.action.add(harmCardData("taint", { flavour: "body" }));
  slots.action.add({ name: "Strike", type: "action" });

  await refill(actor);

  assert.equal(actor.system.health.value, 1);
  assert.equal(slots.actionHand.cards.size, 1);
  assert.ok(slots.actionDiscard.cards.has(taint.id));
  assert.equal(wounds(slots).length, 0);
  assert.deepEqual(draws, []);
  const taintLog = messages.find(message => /[Tt]aint/.test(message.content))?.content ?? "";
  assert.match(taintLog, /no damage|0(?:<\/strong>)? damage|held at|unbowed/i);
  assert.doesNotMatch(taintLog, /\b1(?:<\/strong>)? damage/i);
});

/* [RULED 2026-12-27] A Block's one-shot part goes with the attack, its lasting part stays. */
for (const [reaction, fire, health, hit, blockOnce, left] of [
  ["Counter", counter, 5, 8, 1, 0],
  ["Overwatch", overwatchShot, 7, 7, 0, 2]
]) {
  test(`${reaction} applies one Wound after armor and Block without offering a reply`, async t => {
    const { figure, draws } = fixture(t);
    const { actor, slots } = figure("striker");
    const { actor: target, slots: targetSlots } = figure("target", { health, armor: 1, block: 1, blockOnce });
    const payment = slots.actionHand.add({ name: reaction, type: "action" });
    const reply = targetSlots.actionHand.add({ name: "Ready to Brace", type: "action" });

    const option = { card: payment, hits: hit, item: { name: "Reach weapon" } };
    const result = await fire(actor, target, option);

    assert.equal(result.dealt, 5);
    assert.equal(target.system.health.value, left);
    assert.equal(target.system.block, blockOnce ? 0 : 1);
    assert.ok(slots.actionDiscard.cards.has(payment.id));
    assert.equal(actor.system.stamina.value, 2);
    assert.ok(targetSlots.actionHand.cards.has(reply.id));
    assert.equal(target.system.stamina.value, 3);
    assert.equal(wounds(targetSlots).length, 1);
    assert.deepEqual(injuries(draws), left ? [] : [[target.id, "injury draw"]]);

    assert.equal(await fire(actor, target, option), null);
    assert.equal(actor.system.stamina.value, 2);
    assert.equal(target.system.health.value, left);
    assert.equal(wounds(targetSlots).length, 1);
  });
}

/* Five or more at once is a Wound from any source (2026-12-11), Taint included. */
test("even a heavy dose adds only cards and a persistent sign", async t => {
  const { figure, draws } = fixture(t);
  const { actor, slots } = figure("scout", { health: 9 });

  actor.system.conditions=[];
  actor.system.toObject=()=>({conditions:actor.system.conditions});
  const result = await resolveTaint(actor, { target: actor, amount: 6, fast: true });
  assert.equal(result.dealt, 0);
  assert.equal(actor.system.health.value, 9);
  assert.equal(wounds(slots).length, 0);
  assert.equal(slots.actionDiscard.cards.contents.filter(c=>c.type==="taint").length,6);
  assert.deepEqual(actor.system.conditions,[{key:"signsOfCorruption"}]);
  assert.deepEqual(draws, []);
});

test("reaction eligibility uses actual Health loss through Unbowed", () => {
  assert.equal(worthAnswering({ incoming: 7, health: 1, floor: 1, reduce: 7 }), "");
  assert.equal(worthAnswering({ incoming: 6, health: 6, floor: 1, reduce: 2 }), "stops a Wound");
  /* Not only a hit any more: six from anything is a Wound, and taking two off stops it. */
  assert.equal(worthAnswering({ incoming: 6, health: 8, reduce: 2, hit: false }), "stops a Wound");
});

test("a healing item used as a reaction uses its printed heal", async t => {
  const { figure, draws } = fixture(t);
  const { actor } = figure("scout", { health: 2 });
  let spent = false;
  const item = {
    name: "Stopper",
    system: { verbs: { use: { value: 3 } }, consumed: true },
    async delete() { spent = true; }
  };

  const result = await resolveUse(actor, { item, flat: true });

  assert.equal(result.healed, 3);
  assert.equal(actor.system.health.value, 5);
  assert.deepEqual(draws, []);
  assert.ok(spent);
});

/*
 * **Blocks add, and each part keeps its own duration.**  **[RULED 2026-12-27]** Only a bonus group
 * caps stacking (core-rules 5) and Block is in none, so a second Defend, a second shield and a card
 * that prints Block all add to what is held. `blockOnce` is the part that goes after one attack.
 */
test("Blocks add, a primary's part lasting and a secondary's going after one attack", async t => {
  const { figure } = fixture(t);
  const { actor } = figure("guard");
  const tower = { name: "Tower Shield", system: { tableName: "Tower Shield", verbs: { defend: { value: 3 } } } };
  const wood = { name: "Wooden Shield", system: { tableName: "Wooden Shield", verbs: { defend: { value: 2 } } } };
  await resolveDefend(actor, { item: tower, half: "primary" });
  await resolveDefend(actor, { item: wood, half: "secondary" });
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [5, 2], "two shields, two Defends, their sum");
  await actor.update(spentBlock(actor));
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [3, 0], "the stance outlasts the next attack");
  assert.deepEqual(spentBlock(actor), {}, "and a Block with no one-shot part is not touched");
  await raiseOwnBlock(actor, 2);
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [5, 2], "a printed Block adds too, for one attack");
});

test("The Wall makes every Block its holder raises last until their next turn", async t => {
  const { figure } = fixture(t);
  const { actor } = figure("guardian");
  actor.items = [{ type: "feature", name: "The Wall", system: {} }];
  const wood = { name: "Wooden Shield", system: { tableName: "Wooden Shield", verbs: { defend: { value: 2 } } } };
  await resolveDefend(actor, { item: wood, half: "secondary" });
  await addBlock(actor, 1, { action: true });
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [3, 0]);
  assert.deepEqual(spentBlock(actor), {});
  /* [RULED 2026-12-27] Only an action's Block: anything else keeps its own duration. */
  await addBlock(actor, 2);
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [5, 2], "a Block no action raised is not The Wall's");
});

/* [RULED 2026-12-27] Block an ally gives lasts until the start of the giver's next turn. */
test("Block an ally gave survives the holder's turn and ends at the giver's", async t => {
  const { figure } = fixture(t);
  const { actor } = figure("holder");
  actor.uuid = "Actor.holder";
  const wood = { name: "Wooden Shield", system: { tableName: "Wooden Shield", verbs: { defend: { value: 2 } } } };
  await resolveDefend(actor, { item: wood, half: "primary" });
  await addBlock(actor, 1, { lasting: true, from: "Actor.cleric" });
  assert.deepEqual([actor.system.block, actor.system.blockOnce, actor.system.blockGiven.length], [3, 0, 1]);
  await actor.update(blockAtOwnTurn(actor));
  assert.deepEqual([actor.system.block, actor.system.blockOnce], [1, 0], "their own goes, the cleric's stays");
  assert.deepEqual(blockGivenEnds(actor, "Actor.other"), {}, "somebody else's turn takes nothing");
  await actor.update(blockGivenEnds(actor, "Actor.cleric"));
  assert.deepEqual([actor.system.block, actor.system.blockGiven.length], [0, 0], "the cleric's turn takes it back");
  await addBlock(actor, 2, { lasting: true, from: "Actor.holder" });
  assert.deepEqual([actor.system.block, (actor.system.blockGiven ?? []).length], [2, 0], "cover you give yourself is your own");
});

test("a Parry or Block reaction reads the best item in hand, not the first", () => {
  const item = (name, value, tags = []) => ({ name, system: { verbs: { defend: { value } }, tags: new Set(tags) } });
  const buckler = item("Buckler", 1, ["shield"]);
  const tower = item("Tower Shield", 3, ["shield"]);
  const kite = item("Kite Shield", 2, ["shield"]);
  const wood = item("Wooden Shield", 2, ["shield"]);
  const dagger = item("Dagger", 1);
  assert.equal(bestDefender([buckler, tower]), tower);
  assert.equal(bestDefender([wood, kite], {}, true)?.name, "Kite Shield", "a Kite Shield is worth one more against a shot");
  assert.equal(bestDefender([wood, kite], {}, false)?.name, "Wooden Shield", "and a tie keeps the first");
  assert.equal(bestDefender([tower, dagger], { needsTag: "parry" }), null, "a tag the rule needs still decides");
  assert.equal(bestDefender([]), null);
});

/* [RULED 2026-12-27] A thrown weapon leaves the hand, unless it is a Brace. */
test("a thrown Spear leaves the hand, a Dagger is a brace, and a flask is not this rule's", async t => {
  const { figure, messages } = fixture(t);
  const { actor } = figure("thrower");
  const item = (id, tags) => ({ id, name: id, type: "item", system: { tags: new Set(tags), equipped: true } });
  const spear = item("Spear", ["medium", "melee", "thrown"]);
  const dagger = item("Dagger", ["light", "melee", "thrown", "brace"]);
  const flask = item("Flask of Oil", ["thrown", "consumable"]);
  const list = [spear, dagger, flask];
  actor.items = Object.assign(list, { get: id => list.find(i => i.id === id) });
  actor.updateEmbeddedDocuments = async (type, rows) => {
    for (const row of rows) actor.items.get(row._id).system.equipped = row["system.equipped"];
  };
  assert.deepEqual([spear, dagger, flask].map(leavesTheHand), [true, false, false]);
  const gone = await throwAway(actor, [spear, dagger, flask, spear]);
  assert.deepEqual(gone.map(i => i.name), ["Spear"], "once each, and only what leaves");
  assert.deepEqual([spear.system.equipped, dagger.system.equipped, flask.system.equipped], [false, true, true]);
  assert.ok(messages.some(m => /Spear is thrown and out of thrower's hand/.test(m.content ?? "")));
  assert.deepEqual(await throwAway(actor, [dagger]), [], "a brace throws and stays");
});

/* [RULED 2026-12-27] A Shake Off reaches past a boon to the hindrance under it. */
test("a boon is not shaken off, and a Shake Off finds the Daze under a Rally", async () => {
  const { lastShakeable } = await import("../module/resolve.mjs");
  const boons = Object.entries(CARDRPG.conditions).filter(([, c]) => c.boon).map(([k]) => k);
  assert.deepEqual(boons, ["invisible", "imbued", "rallied", "unbowed", "anchored"]);
  assert.ok(boons.every(k => !CARDRPG.shakeable(k)));
  assert.ok(CARDRPG.shakeable("dazed"));
  const target = { system: { conditions: [{ key: "dazed", duration: 2 }, { key: "rallied", duration: 1 }] } };
  assert.equal(lastShakeable(target)?.key, "dazed");
  assert.equal(lastShakeable({ system: { conditions: [{ key: "rallied", duration: 1 }] } }), null);
});

/* [BUILT 2026-12-27] One death refused, only when the world has adopted it, once per character. */
test("a death is refused only by a character, only with the setting on, and only once", async t => {
  const { canRefuseDeath } = await import("../module/dying.mjs");
  const saved = Object.getOwnPropertyDescriptor(globalThis, "game");
  t.after(() => { if (saved) Object.defineProperty(globalThis, "game", saved); else delete globalThis.game; });
  let on = false;
  globalThis.game = { settings: { get: (scope, key) => scope === "cardrpg" && key === "deathRefused" && on } };
  const hero = (spent = false) => ({ type: "character", getFlag: (s, k) => k === "deathRefused" ? spent : undefined });
  assert.equal(canRefuseDeath(hero()), false, "off by default");
  on = true;
  assert.equal(canRefuseDeath(hero()), true);
  assert.equal(canRefuseDeath(hero(true)), false, "spent is spent");
  assert.equal(canRefuseDeath({ type: "npc", getFlag: () => undefined }), false, "a creature dies");
});

/* [RULED 2026-12-27] A Disarm passes a natural weapon over. */
test("a Disarm takes a carried weapon and never a natural one", async () => {
  const { disarmable } = await import("../module/resolve.mjs");
  const weapon = (name, tags) => ({ id: name, name, type: "item",
    system: { equipped: true, equippedSlot: "hands", tags: new Set(tags), verbs: { strike: { value: 3 } } } });
  const jaws = weapon("Dragon Jaws", ["melee", "heavy", "natural"]);
  const pick = weapon("Mole Pick", ["melee", "heavy"]);
  assert.equal(disarmable({ items: [jaws] }), null, "a dragon does not drop its teeth");
  assert.equal(disarmable({ items: [jaws, pick] })?.name, "Mole Pick");
});

/* [BUILT 2026-12-27] A broken Cowardly creature flees for the fight it broke in, and no other. */
test("fleeing is marked by the fight, and lapses with it", async t => {
  const { fleeing } = await import("../module/creature-tactics.mjs");
  const saved = Object.getOwnPropertyDescriptor(globalThis, "game");
  t.after(() => { if (saved) Object.defineProperty(globalThis, "game", saved); else delete globalThis.game; });
  const goblin = mark => ({ getFlag: (s, k) => k === "fleeing" ? mark : undefined });
  globalThis.game = { combat: { id: "fight-1" } };
  assert.equal(fleeing(goblin("fight-1")), true);
  assert.equal(fleeing(goblin("fight-0")), false, "an old rout is over");
  assert.equal(fleeing(goblin(undefined)), false);
});
