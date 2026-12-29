import test from "node:test";
import assert from "node:assert/strict";
import { beginRun, canAct, drawOpposition, resistance, resultFor, sameTurn, settle }
  from "../module/challenges/rules.mjs";
import { toxicity, takeDose, doseRisk } from "../module/challenges/toxicity.mjs";
import { CARDRPG } from "../module/config.mjs";
import { RITUAL_TWISTS } from "../module/content/harm.mjs";
import { opposition, samples } from "../module/content/challenges.mjs";

const splitInk = text => text.split(",");
import { arrival, dues, reserveMaterials, ritualBonus, spendWard, treasure, suppliesCover, wardSupplies, materials } from "../module/challenges/recipe-rules.mjs";
import { fitsVessel, permitsControl, concentrationSaves, lostControl, expired } from "../module/challenges/bonds.mjs";

const recipes=samples(name=>name).filter(d=>d.system.ritual);
const recipe=name=>recipes.find(d=>d.name===name).system.recipe;

test("ritual variants have distinct costs and share recovery by effect",()=>{
  assert.equal(recipes.length,37);
  assert.equal(recipes.flatMap(d=>d.system.stages).length,55);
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
  /* [RULED 2026-12-29] Ritual Supplies cover anything a working lacks but a ward, and ink is ink. */
  assert.deepEqual(wardSupplies,["Iron Stake","Ring of Salt","Clay Sump","Doubled Components","Knotted Thread"]);
  assert.equal(suppliesCover([{line:"Chalk"},{line:"Writing tools"}]),true);
  assert.equal(suppliesCover([{line:"Chalk"},{line:"Iron Stake"}]),false);
  assert.equal(suppliesCover([{line:"Clay Sump/Doubled Components"}]),false);
  assert.deepEqual(reserveMaterials(splitInk(materials["Copy Recipe"][1]),[{uuid:"i",name:"Flask of Ink"}]).map(i=>i.uuid),[null,"i"]);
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
  assert.deepEqual([-1,0,1,4,5].map(n=>concentrationSaves(n)),
    [null,null,{presence:3,wits:4},{presence:3,wits:4},{presence:5,wits:6}]);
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
    assert.equal(doseRisk(n,{special:"wild"}).taint,n>=2);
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

import { ALL_SKILLS, WARRIOR_SKILLS } from "../module/content/cards.mjs";
import { LIVE_NODES, grantsOf } from "../module/graph.mjs";
import { combine, optionsFor, selectHalf, routes, verdict, chooseMonster, totals, modeLine, halvesOf, versatileApproach } from "../module/challenges/play.mjs";
import { saveTargets } from "../module/challenges/approaches.mjs";

const printed=optionsFor(ALL_SKILLS.map(c=>({...c,id:c.name})));
const half=(name,side=0,owner="lead",bonus=0)=>({...printed.find(h=>h.card===name && h.side===side),owner,bonus});

test("each of 48 starting decks contains 16 physical cards and one occupation tag",()=>{
  assert.equal(ALL_SKILLS.length,28);
  assert.equal(printed.length,66);
  // 14 to 17 on 2026-12-21: Wilderness, Pursuit and Bargaining, for the common challenges.
  assert.equal(opposition.length,23);
  assert.equal(opposition.flatMap(d=>d.list).length,132);
  const jobs=LIVE_NODES.filter(n=>n.exclusive==="background");
  assert.equal(jobs.length,12);
  for (const job of jobs) for (const way of ["strength","shade","mind","faith"]) {
    const node=LIVE_NODES.find(n=>n.id===way);
    const titles=[...WARRIOR_SKILLS.map(c=>c.name),...job.grants.skill,...node.grants.skill];
    assert.equal(titles.length,16);
    for (const title of titles) for (const side of [0,1]) assert.ok(half(title,side).value,title);
    const grants=grantsOf([job.id,way]);
    assert.deepEqual(grants.skillTags,[job.grants.skillTag]);
    assert.deepEqual(grants.trainings,[]);
  }
});

test("a lone secondary works, two halves of one copy and two primaries do not",()=>{
  assert.deepEqual(combine([half("Heave",1)]).scores,{agility:2});
  assert.throws(()=>combine([half("Heave"),half("Heave",1)]),/different cards/);
  assert.throws(()=>combine([half("Heave"),half("Break It")]),/primary/);
  assert.throws(()=>selectHalf(printed,{card:"Heave",side:0,approach:"lore"}),/available/);
  assert.equal(selectHalf(printed,{...half("Heave"),value:10}).value,1);
});

test("Hedge Healer scores Lore 5 and ignores the unplayed Advantage",()=>{
  const primary=half("The Mender's Hand",0,"lead",1);
  const second=half("Read the Signs",1,"lead",1);
  const solo=combine([primary,second]);
  assert.deepEqual(solo.scores,{lore:5});
  assert.equal(solo.mode,0);
  assert.deepEqual(combine([primary,{...second,owner:"helper"}],{ritual:1}).scores,{lore:7});
});

test("the suggested draw names its reasons and chat marks a player override",()=>{
  const helm={...half("Sharp Eyes"),disadvantage:true,reasons:["Great Helm"]};
  const plain=combine([helm]);
  assert.equal(plain.mode,-1);
  assert.deepEqual(plain.reasons,["Great Helm"]);
  assert.equal(modeLine(-1,plain),"Disadvantage (Great Helm)");
  assert.equal(modeLine(1,plain),"Advantage · player override of suggested Disadvantage (Great Helm)");
  const steady=combine([helm,{...half("Keep Your Footing",1),benefit:"steadfast"}],{mode:1});
  assert.equal(steady.mode,1);
  assert.deepEqual(steady.reasons,["circumstances","Great Helm","Steadfast"]);
  assert.equal(modeLine(0,{mode:0,reasons:[]}),"Normal");
});

test("the tray's claim moves the draw the way any other source does",()=>{
  const helm={...half("Sharp Eyes"),disadvantage:true,reasons:["Great Helm"]};
  const claimed=combine([half("Sharp Eyes")],{edge:1,edgeWhy:"advantage claimed: high ground"});
  assert.equal(claimed.mode,1);
  assert.deepEqual(claimed.reasons,["advantage claimed: high ground"]);
  // One of each cancels, and a second advantage is still one.
  assert.equal(combine([helm],{edge:1}).mode,0);
  assert.equal(combine([half("Sharp Eyes")],{mode:1,edge:1}).mode,1);
  assert.equal(combine([half("Sharp Eyes")],{edge:-1}).mode,-1);
});

test("an approach card is played for two halves, and a Versatile half follows its partner",()=>{
  const card=ALL_SKILLS.find(c=>c.name==="Inspiration");
  const halves=halvesOf(card);
  assert.deepEqual(halves.map(h=>h.side),[0,1]);
  assert.ok(halves.some(h=>h.wild && h.approach==="any"));
  for (const c of ALL_SKILLS) assert.equal(halvesOf(c).length,c.support?.value ? 2 : 1,c.name);
  assert.equal(versatileApproach([{approach:"lore"}]),"lore");
  assert.equal(versatileApproach([],{shadow:6,wits:3}),"wits");
  assert.equal(versatileApproach([]),"might");
});

test("one numerical Fate applies to both routes and no match can still draw a Critical",()=>{
  const pair=combine([half("The Mender's Hand"),half("Read the Room",1)]);
  assert.deepEqual(routes(pair,{lore:5,wits:4},2).map(r=>r.total),[4,4]);
  assert.equal(verdict(pair,{lore:5,wits:4},{swing:2}),"victory");
  assert.equal(verdict(pair,{might:1},{swing:6}),"fail");
  assert.equal(verdict(pair,{might:1},{special:"crit"}),"critical");
  assert.equal(verdict(pair,{wits:1},{special:"miss"}),"miss");
  assert.equal(totals({might:null,wits:4}),"wits 4");
});

test("Versatile copies choose independently and benefits apply to the whole attempt",()=>{
  const options=printed.filter(h=>h.card==="Inspiration");
  assert.equal(options.length,12);
  assert.deepEqual(combine([options[0],{...options[7],card:"other"}]).scores,{might:1,agility:1});
  assert.equal(combine([half("Keep Your Footing"),half("Read the Room",1)],{mode:-1}).mode,1);
  assert.equal(combine([half("Read the Signs"),half("Read the Room",1)],{mode:-1}).mode,0);
  assert.equal(combine([half("Heave"),half("Break It",1,"helper")]).decisive,true);
});

test("creatures conserve Focus when one half is enough and concentration uses the control targets",()=>{
  const hand=[half("The Mender's Hand"),half("Read the Signs",1)];
  assert.deepEqual([0,1,2].map(n=>chooseMonster(hand,{lore:4},n).length),[0,1,2]);
  assert.equal(chooseMonster(hand,{lore:2},2).length,1);
  for (const loss of [1,4,5,10]) assert.deepEqual(concentrationSaves(loss),
    loss<5?{presence:3,wits:4}:{presence:5,wits:6});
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
      for (const card of cards) {
        const keys=Object.keys(card.system.overrides);
        assert.ok([2,3].includes(keys.length) && card.system.hint);
        for (const key of keys) assert.ok(Number.isInteger(resistance(card.system,key)));
      }
    }
  }
  assert.throws(() => start({stages:[]}));
  assert.throws(() => start({allowed:-1}));
  assert.throws(() => start({stages:[{goal:"Go", deck:"", modifier:0}]}));
});

test("only listed approaches accept signed modifiers", () => {
  const face = { base: 6, overrides: {wits: 0, lore: null} };
  assert.equal(resistance(face,"wits",2),2);
  assert.throws(()=>resistance(face,"lore",-1));
  assert.throws(()=>resistance(face,"might",1));
  assert.throws(() => resistance(face,"invalid"));
});

test("a token is offered only when its +2 closes the shortfall", () => {
  for (const tokens of [0,1,3,100]) {
    const test = {tokens, dc:5};
    assert.equal(resultFor({...test, total:5}),"victory");
    assert.equal(resultFor({...test, total:4}),tokens ? "choice" : "miss");
    assert.equal(resultFor({...test, total:3}),tokens ? "choice" : "miss");
    assert.equal(resultFor({...test, total:2}),"miss");
    assert.equal(resultFor({...test, total:2, boost:3}),tokens ? "choice" : "miss");
    assert.equal(resultFor({...test, total:-80}),"miss");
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
  assert.equal(run.failures,12);
});

test("players can lead consecutive stages without waiting for a round",()=>{
  const next=settle(start(),{actor:"a",helper:"b"},"victory");
  assert.ok(canAct(next,"a") && canAct(next,"b"));
  assert.ok(!canAct({...next,pending:{actor:"a"}},"b"));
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

import {tickDraughts,draughtRefunds,applyCondition} from "../module/conditions.mjs";
import { scoreLine } from "../module/challenges/play.mjs";

test("a result line compares only the approaches the target takes",()=>{
  assert.equal(scoreLine({scores:{agility:2}},{agility:3}),"agility 2 vs 3");
  assert.equal(scoreLine({scores:{agility:2}},{agility:3},1),"agility 2 + 1 = 3 vs 3");
  assert.equal(scoreLine({scores:{agility:2}},{agility:3},-2),"agility 2 − 2 = 0 vs 3");
  assert.equal(scoreLine({scores:{might:1}},{agility:3}),"Played might 1, which does not count against agility 3");
  assert.equal(scoreLine({scores:{might:1,agility:2}},{agility:3}),"agility 2 vs 3 (might 1 does not count)");
});

test("Kingmaker keeps its own expiry across unrelated poisons and pays once per casting",()=>{
  const casts=[{id:"first",caster:"A",creatorId:"a",duration:1,round:1},
    {id:"second",caster:"B",creatorId:"b",duration:2,round:2}];
  const stored=[{key:"poisoned",duration:2,poisonCasts:casts}];
  const poison=applyCondition(stored,{key:"poisoned",duration:3},{creatorId:"other",round:3}).conditions[0];
  assert.equal(poison.duration,3);
  assert.deepEqual(tickDraughts(poison.poisonCasts,2,id=>id==="b"),casts);
  assert.deepEqual(tickDraughts(poison.poisonCasts,2,id=>id==="a"),[casts[1]]);
  assert.deepEqual([...draughtRefunds([...casts,casts[1],{...casts[0],id:"third"}])],[["A",10],["B",5]]);
  assert.equal(draughtRefunds([]).size,0);
});
