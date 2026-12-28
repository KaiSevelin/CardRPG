import assert from "node:assert/strict";
import test from "node:test";
import { COMMON_POOL, FORMULAS } from "../module/content.mjs";
import { advantageFor, resolveCondition, resolveFateCheck, springTraps } from "../module/resolve.mjs";
import { settleCheck } from "../module/challenges/settle.mjs";
import { answerSave } from "../module/challenges/saves.mjs";

class Cards extends Map {
  get contents() { return [...this.values()]; }
  [Symbol.iterator]() { return this.values(); }
  filter(predicate) { return this.contents.filter(predicate); }
  map(project) { return this.contents.map(project); }
}

function stack(id, type, entries = []) {
  return {
    id, name: id, type, cards: new Cards(entries.map(card => [card.id, card])),
    async shuffle() {},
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
}

function fixture(t, faces, { softens = [], rating = 3, tokens=0, conditions = [], wired = true } = {}) {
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

  const cards = faces.map((face, sort) => {
    const special = typeof face === "string" ? face : "";
    const value = typeof face === "number" ? face : 0;
    return {
      id: String(sort), name: String(face), sort, drawn: false, isHome: true,
      faces: [{ name: String(face) }], system: { value, special },
      getFlag() {}
    };
  });
  const deck = stack("fate", "deck", cards);
  const discard = stack("fateDiscard", "pile");
  const draws = [];
  const messages = [];
  globalThis.game = {
    users:Object.assign([],{activeGM:{isSelf:true}}), user:{isGM:true}, cards: new Cards([[deck.id, deck], [discard.id, discard]]),
    scenes: {}, i18n: { localize: key => key }, actors: { find: () => undefined }
  };
  const skills=stack("skillHand","hand",Array.from({length:4},(_,i)=>({
    id:"a"+i,name:"Skill "+i,type:"skill",system:{worth:()=>rating,approach:"agility",wild:true,value:rating},getFlag(){}
  })));
  game.cards.set("skillHand",skills);
  game.cards.set("skillDiscard",stack("skillDiscard","pile"));
  game.cards.set("skill",stack("skill","deck"));
  globalThis.canvas = { ready: false };
  globalThis.foundry = { applications:{api:{DialogV2:{prompt:async ({render,ok,content})=>{
    const f={first:{value:"0"},second:{value:""},tool:{},worn:{},circumstance:{},override:{}};
    const label=content.match(/<p>([a-z]+) \d/i)?.[1];
    f.first.value=String(Math.max(0,["might","agility","shadow","wits","lore","presence"].indexOf(label)));
    const root={elements:f,addEventListener(){},querySelector(){return {};}};
    render?.(null,{element:{querySelector:()=>root}});
    return {has:()=>false,get:()=>ok.label==="Resolve"?"pay":skills.cards.contents[0]?.id};
  }}}}, utils: { randomID:()=>String(Math.random()), escapeHTML: value => String(value) }, data: { operators: { ForcedDeletion: class ForcedDeletion {} } } };
  globalThis.ui = { notifications: { info() {}, warn() {} } };
  globalThis.Hooks = {
    callAll(name, data) {
      if (name === "cardrpgFateDrawn") draws.push(data);
    }
  };
  globalThis.ChatMessage = {
    getSpeaker: () => ({}),
    async create(data) { messages.push(data); }
  };

  /*
   * A save waits on the actor's flag and is answered on the tray [2026-12-23]. This stands in for
   * the tray: the first card, played for the first approach the save allows, and a token when one
   * is offered -- what the dialog this replaced was answered with.
   */
  const flags = {};
  // The tray itself cannot load outside Foundry; bringing it up is all that fails here.
  t.mock.method(console, "warn", () => {});
  const answer = data => setTimeout(() => answerSave(actor, data.phase === "token" ? "pay"
    : { picks: [{ card: skills.cards.contents[0].id, side: 0, approach: Object.keys(data.targets)[0] }], tool: "", worn: "" }));
  const actor = {
    async setFlag(_scope, key, value) { flags[key] = value; if (key === "pendingSave" && value?.phase) answer(value); },
    async unsetFlag(_scope, key) { delete flags[key]; },
    getFlag(_scope, key) { return flags[key]; }, isOwner: true, testUserPermission(){return true;},
    id: "actor", type: "character", name: "Scout", items: [],
    system: {
      decks: wired ? { fate: deck.id, fateDiscard: discard.id,skill:"skill",skillHand:"skillHand",skillDiscard:"skillDiscard" } : {},
      fateSoftened: new Set(softens), rest:{tokens},focus:{value:12}, health: { value: 10 },
      activeConditions: conditions.map(key => ({ key })), conditions: []
    },
    async update(changes) {
      if (changes["system.rest.tokens"] !== undefined) this.system.rest.tokens=changes["system.rest.tokens"];
      if (changes["system.health.value"] !== undefined) this.system.health.value = changes["system.health.value"];
      if (changes["system.conditions"]) this.system.conditions = changes["system.conditions"];
    }
  };

  return { actor, draws, messages };
}

function numbers({ swing, result, margin, outcome }) {
  return { swing, result, margin, outcome };
}

test("Follow the Verdict can Strike any target and gains advantage against Judged", t => {
  const { actor } = fixture(t, [0]);
  const card = COMMON_POOL.find(({ name }) => name === "Follow the Verdict");
  assert.ok(card, "Follow the Verdict is in the common pool");
  const [strike] = card.primary;
  assert.deepEqual(strike, { verb: "strike", when: { needs: "judged", advantage: true } });
  assert.deepEqual(card.secondary, [{ verb: "move", param: 1 }]);
  /* Every action card prints a reaction now (rules review E), and this one stands in front. */
  assert.equal(card.reaction, "bodyguard");

  const target = { system: { activeConditions: [] } };
  const attackMode = () => advantageFor(actor, target, { when: strike.when }).mode;
  assert.equal(attackMode(), 0);
  target.system.activeConditions = [{ key: "marked" }];
  assert.equal(attackMode(), 0);
  target.system.activeConditions = [{ key: "judged" }];
  assert.equal(attackMode(), 1);
  actor.system.activeConditions = [{ key: "heckled" }];
  assert.equal(attackMode(), 0);
});

test("the shared check keeps the right card for each fate mode and doubles its value", async t => {
  for (const [mode, drawn, kept, expected] of [
    [0, [1], 1, { swing: 2, result: 5, margin: 0, outcome: "success" }],
    [1, [1, -2], 1, { swing: 2, result: 5, margin: 0, outcome: "success" }],
    [-1, [1, -2], -2, { swing: -4, result: -1, margin: -6, outcome: "fail" }]
  ]) {
    await t.test(`mode ${mode}`, async child => {
      const { actor, draws } = fixture(child, [1, -2]);
      const result = await resolveFateCheck(actor, { score: 3, dc: 5, mode, why: "test check" });
      assert.deepEqual(numbers(result), expected);
      assert.equal(result.used.system.value, kept);
      assert.equal(draws.length, 1);
      assert.equal(draws[0].why, "test check");
      assert.deepEqual(draws[0].drawn.map(card => card.system.value), drawn);
    });
  }
});

test("the shared check softens printed fate before choosing and before measuring the swing", async t => {
  await t.test("a softened -2 ranks above -1", async child => {
    const { actor } = fixture(child, [-2, -1], { softens: [-2] });
    const chosen = await resolveFateCheck(actor, { score: 5, dc: 5, mode: 1 });
    assert.equal(chosen.used.system.value, -2);
    assert.equal(chosen.softened, true);
    assert.deepEqual(numbers(chosen), { swing: 0, result: 5, margin: 0, outcome: "success" });
  });
  await t.test("disadvantage keeps the unsoftened -1", async child => {
    const { actor } = fixture(child, [-2, -1], { softens: [-2] });
    const chosen = await resolveFateCheck(actor, { score: 5, dc: 5, mode: -1 });
    assert.equal(chosen.used.system.value, -1);
    assert.equal(chosen.softened, false);
    assert.deepEqual(numbers(chosen), { swing: -2, result: 3, margin: -2, outcome: "fail" });
  });
});

test("raw results have no automatic Partial band", async t => {
  for (const [face, score, dc, outcome] of [
    ["miss", 20, 1, "fail"],
    ["crit", 0, 9, "critical"],
    [0, 1, 5, "fail"],
    [0, 0, 5, "fail"]
  ]) {
    await t.test(`${face} with margin ${score - dc}`, async child => {
      const { actor } = fixture(child, [face]);
      const result = await resolveFateCheck(actor, { score, dc });
      assert.deepEqual(numbers(result), { swing: 0, result: score, margin: score - dc, outcome });
      assert.equal(result.special, typeof face === "string" ? face : "");
    });
  }
});

test("an unwired actor evaluates the score without a fate card", async t => {
  t.mock.method(console, "warn", () => {});
  const { actor, draws } = fixture(t, [], { wired: false });
  const result = await resolveFateCheck(actor, { score: 5, dc: 5 });
  assert.deepEqual(numbers(result), { swing: 0, result: 5, margin: 0, outcome: "success" });
  assert.equal(result.used, null);
  assert.deepEqual(draws, []);
});

/* [BUILT 2026-12-27] Every check is settled in one place (challenges/settle.mjs). */
test("a check refuses a figure whose turn is gone before it draws", async t => {
  const { actor, draws } = fixture(t, [0]);
  actor.system.noTurn = true;
  await assert.rejects(settleCheck(actor, { play: { scores: { might: 3 } }, targets: { might: 5 }, score: 3, dc: 5 }),
    /Cannot make a check/);
  assert.deepEqual(draws, []);
});

test("a save is not an action, so nothing refuses it", async t => {
  const { actor, draws } = fixture(t, [0]);
  actor.system.noTurn = true;
  const { result } = await settleCheck(actor, { play: { scores: { might: 5 } }, targets: { might: 5 },
    score: 5, dc: 5, action: false });
  assert.equal(result, "victory");
  assert.equal(draws.length, 1);
});

test("a token is offered when its +2 reaches, and not when it falls short", async t => {
  for (const [dc, offered] of [[5, 2], [6, 0]]) {
    await t.test(`against ${dc}`, async child => {
      const { actor } = fixture(child, [0], { tokens: 1 });
      const { result, held, token } = await settleCheck(actor, { play: { scores: { might: 3 } },
        targets: { might: dc }, score: 3, dc });
      assert.equal(result, "fail");
      assert.equal(held, null);
      assert.equal(token, offered);
    });
  }
});

test("no token is offered to a Miss, or without one in hand", async t => {
  const missed = fixture(t, ["miss"], { tokens: 1 });
  const miss = await settleCheck(missed.actor, { play: { scores: { might: 4 } }, targets: { might: 5 }, score: 4, dc: 5 });
  assert.deepEqual([miss.result, miss.token], ["miss", 0]);
});

test("a check with nothing judged neither fails nor offers a token", async t => {
  const { actor } = fixture(t, [0], { tokens: 1 });
  const said = [];
  const { result, token } = await settleCheck(actor, { score: 3, judged: false, tokenable: false,
    announce: async roll => said.push(roll.result) });
  assert.deepEqual([result, token, said], [null, 0, [3]]);
});

test("a successful save against Wet leaves the existing Burning untouched",async t=>{
  const {actor}=fixture(t,[0]);
  const burning={key:"burning",duration:3,value:2,creatorId:"previous",round:6};
  actor.system.conditions=[burning];
  assert.equal(await resolveCondition(actor,{target:actor,step:{condition:"wet",duration:2,saves:{agility:3,shadow:4}}}),null);
  assert.deepEqual(actor.system.conditions,[burning]);
});
test("a condition save reads Heckled and leaves the full condition on failure", async t => {
  const { actor, draws } = fixture(t, [0, -2], { conditions: ["heckled"] });
  const landed = await resolveCondition(actor, {
    target: actor, step: { condition: "dazed", duration: 4, saves: { agility: 3, shadow: 4 } }
  });
  assert.equal(draws[0].mode, -1);
  assert.equal(draws[0].used.system.value, -2);
  assert.equal(landed.key, "dazed");
  assert.equal(landed.duration, 4);
});

test("Frost doubles the printed intensity against Frozen and refreshes at 2", async t => {
  const { actor } = fixture(t, [0, 0, 0], { rating: 0 });
  const { effect } = FORMULAS.find(formula => formula.name === "Frost");
  for (const intensity of [1, 2, 2]) {
    const landed = await resolveCondition(actor, { target: actor, step: effect });
    assert.equal(landed.key, "frozen");
    assert.equal(landed.value, intensity);
    assert.deepEqual(actor.system.conditions.map(({ key, value }) => [key, value]), [["frozen", intensity]]);
    actor.system.activeConditions = actor.system.conditions;
  }
});

test("Scorch applies Burning 1, then refreshes at Burning 2 without compounding", async t => {
  /* Scorch has an Agility save 5 now (rules review C1), so the target fails it three times. */
  const { actor } = fixture(t, [0, 0, 0], { rating: 0 });
  const { effect } = FORMULAS.find(formula => formula.name === "Scorch");
  for (const intensity of [1, 2, 2]) {
    const burning = await resolveCondition(actor, { target: actor, step: effect });
    assert.equal(burning.value, intensity);
    assert.deepEqual(actor.system.conditions.map(({ key, value }) => [key, value]), [["burning", intensity]]);
    actor.system.activeConditions = actor.system.conditions;
  }
});

test("Steam Veil leaves Wet on an ordinary target and quenching is mutually exclusive", async t => {
  const { actor, messages } = fixture(t, []);
  const { effect } = FORMULAS.find(formula => formula.name === "Steam Veil");
  const steam = () => resolveCondition(actor, { target: actor, step: effect });

  assert.equal((await steam()).key, "wet");
  assert.doesNotMatch(messages.at(-1).content, /Place|provides cover/);

  actor.system.conditions = [{ key: "burning", duration: 1, value: 2 }];
  assert.equal(await steam(), null);
  assert.deepEqual(actor.system.conditions, []);
  assert.match(messages.at(-1).content, /Place <strong>CARDRPG.Ground.Cover/);
});

test("Smoke in the Lungs turns a Partial into Dazed against Burning", async t => {
  const { actor } = fixture(t, [0, 0], { rating: 2,tokens:1 });
  const { effect } = FORMULAS.find(formula => formula.name === "Smoke in the Lungs");
  const smoke = () => resolveCondition(actor, { target: actor, step: effect });
  assert.equal(await smoke(), null);
  const burning = { key: "burning", value: 1, duration: 1 };
  actor.system.conditions = [burning];
  actor.system.activeConditions = actor.system.conditions;
  const dazed = await smoke();
  assert.equal(dazed?.key, "dazed");
  assert.equal(dazed.duration, 1);
  assert.ok(actor.system.conditions.some(({ key }) => key === "burning"));
});

test("Wet raises Frost's save DC and a Partial leaves Wet with no intensity", async t => {
  // Agility 5 against Wet's Agility 7: two short, so the token's +2 reaches a Partial.
  const { actor } = fixture(t, [0, 0, 0], { rating: 5,tokens:1 });
  const { effect } = FORMULAS.find(formula => formula.name === "Frost");
  const frost = () => resolveCondition(actor, { target: actor, step: effect });

  assert.equal(await frost(), null);
  actor.system.activeConditions = [{ key: "wet" }, { key: "frozen", value: 1 }];
  const partial = await frost();
  assert.equal(partial.key, "wet");
  assert.equal(partial.value, undefined);

  assert.equal(actor.system.rest.tokens,0);
  const failed = await frost();
  assert.equal(failed.key, "frozen");
  assert.equal(failed.value, 2);
});

test("a trap save uses disadvantage, halves damage with a token, and skips its rider", async t => {
  // A -1 kept under disadvantage leaves Agility 3 at 1: two short, so the token's +2 reaches.
  const { actor, draws } = fixture(t, [0, -1], { conditions: ["heckled"],tokens:1 });
  const trap = { effects: ["trap"], damage: 4, catches: "grappled", once: false };
  canvas.scene = { regions: [{
    id: "trap", getFlag: (_namespace, key) => key === "ground" ? trap : undefined,
    object: { testPoint: () => true }
  }] };
  assert.deepEqual(await springTraps(actor, { x: 1, y: 1 }), ["trap"]);
  assert.equal(draws[0].mode, -1);
  assert.equal(draws[0].drawn.length, 2);
  assert.equal(actor.system.rest.tokens,0);
  assert.equal(actor.system.health.value, 8);
  assert.deepEqual(actor.system.conditions, []);
});

test("only the kept Wild triggers a surge, including ties against effective zero",async t=>{
  for (const other of [0,-2,-1,1,"wild"]) for (const first of [true,false]) for (const mode of [-1,1]) {
    const faces=first?["wild",other]:[other,"wild"];
    await t.test(faces.join(" / ")+" mode "+mode,async child=>{
      const {actor,messages}=fixture(child,faces,{softens:[-2]});
      const result=await resolveFateCheck(actor,{score:2,dc:4,mode});
      const wild=other==="wild" || (other===-1 ? mode>0 : mode<0);
      assert.equal(result.special==="wild",wild);
      assert.equal(messages.filter(m=>m.content.includes("Wild Magic")).length,Number(wild));
      if (wild || other===-2) assert.equal(result.swing,0);
    });
  }
});

test("drawing two temporary specials removes both and reshuffles once",async t=>{
  const {actor}=fixture(t,["miss","crit","miss","crit"]);
  const deck=game.cards.get("fate"),discard=game.cards.get("fateDiscard");
  let shuffles=0;
  deck.shuffle=async()=>shuffles++;
  deck.deleteEmbeddedDocuments=async(_type,ids)=>ids.forEach(id=>deck.cards.delete(id));
  for (const card of deck.cards.contents.slice(0,2)) {
    card.system.temporary=true;
    card.delete=async()=>discard.cards.delete(card.id);
  }
  const fate=await resolveFateCheck(actor,{score:1,dc:4,mode:1});
  assert.equal(fate.special,"crit");
  assert.equal(shuffles,1);
  assert.equal(discard.cards.size,0);
  assert.deepEqual(deck.cards.map(c=>c.id),["2","3"]);
});
