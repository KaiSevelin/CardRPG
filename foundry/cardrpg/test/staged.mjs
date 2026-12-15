import test from "node:test";
import assert from "node:assert/strict";
import { stageSkills, beginRun, canAct, drawOpposition, resistance, resultFor, sameTurn, settle, spendActions }
  from "../module/challenges/rules.mjs";
import { toxicity, takeDose, doseRisk } from "../module/challenges/toxicity.mjs";
import { CARDRPG } from "../module/config.mjs";
import { RITUAL_TWISTS } from "../module/content/harm.mjs";
import { opposition, samples } from "../module/content/challenges.mjs";

import { arrival, dues, reserveMaterials, ritualBonus, spendWard, treasure } from "../module/challenges/recipe-rules.mjs";
import { fitsVessel, permitsControl, concentrationDC, lostControl, expired } from "../module/challenges/bonds.mjs";

const recipes=samples(name=>name).filter(d=>d.system.ritual);
const recipe=name=>recipes.find(d=>d.name===name).system.recipe;

test("ritual variants have distinct costs and share recovery by effect",()=>{
  assert.equal(recipes.length,37);
  for (const {system} of recipes) {
    const r=system.recipe;
    assert.ok(r.effect && r.book && r.language);
    assert.equal(r.stageCosts.length,system.stages.length);
    assert.ok(Number.isInteger(r.recharge) && r.recharge>=0);
  }
  for(const name of treasure) assert.ok(recipe(name).recharge>0);
  const a=recipe("The Long Calling"), b=recipe("The Trial of the Empty Chair");
  assert.notEqual(a.book,b.book);
  assert.equal(a.effect,b.effect);
  assert.equal(a.recharge,b.recharge);
  assert.deepEqual([a,b].map(r=>r.stageCosts.reduce((n,c)=>n+c.sleep,0)),[3,1]);
});

test("sleep charges all participants, strain follows the lead, retries never double-pay",()=>{
  const work={recipe:recipe("Regrowth"),paid:[]};
  const party=["smith","reader"];
  assert.deepEqual(dues(work,1,party,"smith"),[{id:"smith",amount:2},{id:"reader",amount:1}]);
  work.paid.push(1);
  assert.deepEqual(dues(work,1,party,"reader"),[]);
  assert.deepEqual(reserveMaterials(["Wax/Clay","Clay"],[{uuid:"a",name:"Clay"}]).map(i=>i.uuid),["a",null]);
  const actor={items:[{type:"feature",name:"Ritual Magic",system:{}}],system:{nodes:["mind.ritual"]}};
  assert.equal(ritualBonus(actor,{ritual:true}),1);
  assert.equal(ritualBonus(actor,{ritual:false}),0);
});

test("a ward cancels one matching mishap and failed calls have two possible arrivals",()=>{
  const list=[{name:"The Hushed Bell"},{name:"The Silver Sieve"}];
  const twist=RITUAL_TWISTS.find(t=>t.name==="It Answers");
  const spent=spendWard(list,twist);
  assert.ok(spent.blocked && !spendWard(spent.remaining,twist).blocked);
  assert.deepEqual(spent.remaining,[list[1]]);
  assert.deepEqual(RITUAL_TWISTS.map(t=>arrival(t.name)).filter(Boolean),["intended","uninvited"]);
});

test("grade and form are independent constraints, control is fragile and excludes familiars",()=>{
  const djinn={kind:"djinn",binding:3,vesselRequirement:"Lamp"};
  assert.ok(fitsVessel(djinn,{vessel:3,vesselForm:"lamp"}));
  assert.ok(!fitsVessel(djinn,{vessel:2,vesselForm:"Lamp"}));
  assert.ok(!fitsVessel(djinn,{vessel:3,vesselForm:"Mirror"}));
  assert.ok(!fitsVessel({},{vessel:3}));
  assert.ok(permitsControl(djinn,"demon") && !permitsControl({kind:"familiar"},"npc"));
  assert.deepEqual([-1,0,1,4,5].map(n=>concentrationDC(n)),[0,0,5,5,7]);
  const held=[{key:"controlling"}];
  assert.ok(!lostControl(held,1) && lostControl(held,0) && lostControl([],1));
  assert.ok(!expired({until:4},3) && expired({until:4},4));
});

const prison = samples(name => name)[0].system;
const start = extra => beginRun({ ...prison, ...extra }, "id", ["a","b","c"]);

test("Borrowed Dawn increments one persistent condition, keeping other conditions", () => {
  const other = {key:"poisoned",value:1,duration:1};
  let list = [other];
  for (const n of [1,2,3,3]) {
    list = takeDose(list);
    assert.deepEqual(list,[other,{key:"toxicity",duration:null,value:n}]);
    assert.equal(toxicity(list),n);
  }
  assert.ok(CARDRPG.conditions.toxicity.noDuration && CARDRPG.conditions.toxicity.clearsOnLongRest);
});

test("dose risk uses the printed face including Miss, Critical and Wild", () => {
  const deck = CARDRPG.fateDeck.flatMap(card => Array(card.count).fill(card));
  assert.deepEqual([1,2,3].map(n => deck.filter(c => doseRisk(n,c).taint).length), [6,14,19]);
  for (const n of [1,2,3]) {
    assert.deepEqual(doseRisk(n,{special:"miss"}),{taint:true,wound:true});
    assert.deepEqual(doseRisk(n,{special:"crit"}),{taint:false,wound:false});
    assert.equal(doseRisk(n,{special:"wild"}).taint,n===3);
  }
});

test("each ritual mishap has one named ward and no Pressure", () => {
  const totals = {};
  for (const card of RITUAL_TWISTS) {
    totals[card.ward] = (totals[card.ward] ?? 0) + card.copies;
    assert.ok(!card.pressure);
  }
  assert.deepEqual(totals,{"The Ashen Skin":7,"The Hushed Bell":7,"The Silver Sieve":6,"The Last Knot":4});
  assert.equal(start({ritual:true}).ritual,true);
  assert.equal(start().ritual,false);
});

test("legacy trades collapse to broad tags and ritual training becomes a feature", () => {
  const learned = { trainings:["ritual magic","smith-work","jewellery","reading and writing","Dance"],
    knowHow:["Demonic Lore","Copy Recipe","Singing"] };
  assert.deepEqual(stageSkills(learned), {
    trainings:[], tags:["Demonic Lore","Copy Recipe","Performance","Craftsmanship","Artistry"]
  });
});

test("copies, hostile bindings and commands use distinct bounded challenges", () => {
  const defs = samples(name => name);
  const challenge = name => defs.find(d => d.name === name).system;
  const copy = start(challenge("Copy Recipe"));
  assert.equal(copy.ritual,false);
  assert.equal(copy.allowed,0);
  assert.equal(copy.stages.length,1);
  assert.equal(challenge("Copy Recipe").stages[0].deck,"Manuscript");
  for (const [name,mods] of [["The Seal of Mutual Terms",[1]],["Binding of the Name",[0,1]],["One Command",[2]]]) {
    const run = start(challenge(name));
    assert.equal(run.ritual,true);
    assert.equal(run.allowed,0);
    assert.deepEqual(run.stages.map(s => s.modifier),mods);
  }
});

test("each sample references a real, non-empty deck with valid resistances", () => {
  for (const {system} of samples(name => name)) {
    const run = start(system);
    assert.equal(run.stage, 0);
    for (const { deck } of system.stages) {
      const cards = opposition.find(d => d.name === deck).list;
      assert.ok(cards.length);
      for (const card of cards) assert.ok(Number.isInteger(resistance(card.system,"wits")));
    }
  }
  assert.throws(() => start({stages:[]}));
  assert.throws(() => start({allowed:-1}));
  assert.throws(() => start({stages:[{goal:"Go", deck:"", modifier:0}]}));
});

test("an approach replaces the base before applying signed modifiers", () => {
  const face = { base: 6, overrides: {wits: 0, lore: null} };
  assert.equal(resistance(face,"wits",2),2);
  assert.equal(resistance(face,"lore",-1),5);
  assert.equal(resistance(face,"might",1),7);
  assert.throws(() => resistance(face,"invalid"));
});

test("only numerical shortfalls with a token offer payment", () => {
  for (const tokens of [0,1,3,100]) {
    const test = {tokens, dc:5};
    assert.equal(resultFor({...test, total:5}),"victory");
    assert.equal(resultFor({...test, total:4}),tokens ? "choice" : "miss");
    assert.equal(resultFor({...test, total:-80}),tokens ? "choice" : "miss");
    assert.equal(resultFor({...test, total:100, special:"miss"}),"miss");
    assert.equal(resultFor({...test, total:0, special:"crit"}),"critical");
  }
  assert.throws(() => settle(start(),{special:"miss"},"partial"));
});

test("successive Partials win at the limit, including on the last stage", () => {
  let run = settle(start(),{},"miss");
  assert.equal(run.stage,0);
  assert.equal(run.lost,false);
  for (let i=0;i<3;i++) run = settle(run,{},"partial");
  assert.equal(run.failures,1);
  assert.ok(run.won);
  assert.throws(() => settle(run,{},"miss"));
});

test("zero and unlimited allowances are distinct", () => {
  assert.ok(settle(start({allowed:0}),{},"miss").lost);
  let run = start({unlimited:true,allowed:0});
  for (let i=0;i<12;i++) run = settle(run,{},"miss");
  assert.equal(run.lost,false);
  assert.equal(run.allowed,null);
  assert.equal(run.failures,0);
});

test("Assist consumes both actions and stages do not start a new round", () => {
  let run = settle(spendActions(start(),["a","b"]),{},"critical");
  assert.equal(run.round,1);
  assert.ok(!canAct(run,"b") && canAct(run,"c"));
  assert.throws(() => spendActions(run,["a"]));
  assert.throws(() => spendActions(run,["c","c"]));
  run = spendActions(run,["c"]);
  assert.equal(run.round,2);
  assert.ok(canAct(run,"b"));
  assert.ok(!canAct({...run,pending:{actor:"a"}},"b"));
});

test("risky preparation shares the allowance but cannot complete the main stage", () => {
  for (const outcome of ["critical","victory","partial","miss"]) {
    const run = settle(start(),{prepare:true},outcome);
    assert.equal(run.stage,0);
    assert.equal(run.failures,Number(outcome === "miss"));
  }
});

test("a run draws each copy once per cycle and can use a one-card deck", () => {
  const cards = ["a","a","b"];
  const bag = { cards, remaining:[] };
  assert.deepEqual([1,2,3,4].map(() => drawOpposition(bag,() => 0)),["a","a","b","a"]);
  assert.deepEqual(cards,["a","a","b"]);
  const one = { cards:["a"],remaining:[] };
  assert.equal(drawOpposition(one),drawOpposition(one));
  assert.throws(() => drawOpposition({cards:[],remaining:[]}));
});

test("a revision pins a reply to the current run and action", () => {
  const run = start();
  assert.ok(sameTurn(run,{run:"id",revision:0}));
  assert.ok(!sameTurn(run,{run:"id",revision:1}));
  assert.ok(!sameTurn(run,{run:"old",revision:0}));
  assert.ok(!sameTurn(null,{run:"id",revision:0}));
});
