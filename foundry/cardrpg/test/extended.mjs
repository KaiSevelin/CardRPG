import assert from "node:assert/strict";
import test from "node:test";
import { admits, describeExtendedGroup, extensionFor, lineGroupOf } from "../module/extended-group.mjs";
import { collectBonuses, lineExtra } from "../module/resolve.mjs";
import { contribute, suggestedItems, withItem } from "../module/challenges/selection.mjs";
import { FEATURES } from "../module/content/characters.mjs";

/*
 * **Extended group: one more from a bonus group, in one action.**  [BUILT 2026-12-27]
 * The rule is five fields and nothing in it knows what a weapon is, so these tests write it the
 * way a GM would and ask the engine what each action reads.
 */

const weapon = (id, strike, tags, extra = {}) => ({
  id, name: id, type: "item",
  system: { equippedSlot: "hands", tags: new Set(tags), verbs: { strike: { value: strike, range: 1 }, ...extra }, group: "" }
});
const TWO_BLADES = { enabled: true, group: "tool", uses: ["strike", "parry"], requiredTags: ["light"], prohibitedTags: ["heavy"] };
const feature = (extendedGroup, name = "Two Blades") => ({ id: name, name, type: "feature", system: { extendedGroup, drained: false } });
const actorWith = (...items) => ({ items, system: {} });

test("Two Blades: a Medium and a Light weapon strike as one, whichever the player swings", () => {
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const dagger = weapon("Dagger", 2, ["light", "melee"]);
  const actor = actorWith(sword, dagger, feature(TWO_BLADES));
  assert.deepEqual([lineExtra(actor, "strike", sword)?.item.name, lineExtra(actor, "strike", sword)?.value], ["Dagger", 2]);
  assert.deepEqual([lineExtra(actor, "strike", dagger)?.item.name, lineExtra(actor, "strike", dagger)?.value], ["Arming Sword", 3]);
});

test("and never with a Heavy weapon, and never without the feature", () => {
  const hammer = weapon("Warhammer", 4, ["heavy", "melee"]);
  const dagger = weapon("Dagger", 2, ["light", "melee"]);
  assert.equal(lineExtra(actorWith(hammer, dagger, feature(TWO_BLADES)), "strike", hammer), null);
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  assert.equal(lineExtra(actorWith(sword, dagger), "strike", sword), null);
});

test("two Medium weapons need a Light one between them", () => {
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const spear = weapon("Spear", 3, ["medium", "melee"]);
  assert.equal(lineExtra(actorWith(sword, spear, feature(TWO_BLADES)), "strike", sword), null);
});

test("prohibiting Medium too leaves two Light weapons only", () => {
  const lightOnly = { ...TWO_BLADES, prohibitedTags: ["heavy", "medium"] };
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const dagger = weapon("Dagger", 2, ["light", "melee"]);
  const knife = weapon("Knife", 1, ["light", "melee"]);
  assert.equal(lineExtra(actorWith(sword, dagger, feature(lightOnly)), "strike", sword), null);
  assert.equal(lineExtra(actorWith(knife, dagger, feature(lightOnly)), "strike", knife)?.item.name, "Dagger");
});

test("a disabled rule, a Drained feature and a stowed item give nothing", () => {
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const dagger = weapon("Dagger", 2, ["light", "melee"]);
  assert.equal(lineExtra(actorWith(sword, dagger, feature({ ...TWO_BLADES, enabled: false })), "strike", sword), null);
  const drained = feature(TWO_BLADES);
  drained.system.drained = true;
  assert.equal(lineExtra(actorWith(sword, dagger, drained), "strike", sword), null);
  const packed = { ...dagger, system: { ...dagger.system, equippedSlot: "pack" } };
  assert.equal(lineExtra(actorWith(sword, packed, feature(TWO_BLADES)), "strike", sword), null);
});

test("For says which actions: Two Blades is not two shields in a Defend", () => {
  const shield = (id, d) => ({ id, name: id, type: "item",
    system: { equippedSlot: "hands", tags: new Set(["shield"]), verbs: { defend: { value: d } }, group: "" } });
  const tower = shield("Tower Shield", 3);
  const wood = shield("Wooden Shield", 2);
  assert.equal(lineExtra(actorWith(tower, wood, feature(TWO_BLADES)), "defend", tower), null);
  const twoShields = { enabled: true, group: "tool", uses: ["defend", "block"], requiredTags: ["shield"], prohibitedTags: [] };
  assert.deepEqual([lineExtra(actorWith(tower, wood, feature(twoShields, "Shield Wall")), "defend", tower)?.value], [2]);
});

test("an item can carry its own, and only while it is in use", () => {
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const gauche = weapon("Main Gauche", 1, ["light", "melee"], { defend: { value: 1 } });
  gauche.system.extendedGroup = { enabled: true, group: "tool", uses: ["parry"], requiredTags: ["light"], prohibitedTags: [] };
  const swordD = { ...sword, system: { ...sword.system, verbs: { ...sword.system.verbs, defend: { value: 1 } } } };
  assert.equal(lineExtra(actorWith(swordD, gauche), "parry", swordD)?.item.name, "Main Gauche");
  assert.equal(lineExtra(actorWith(swordD, gauche), "strike", swordD), null, "For names Parry only");
  gauche.system.equippedSlot = "pack";
  assert.equal(lineExtra(actorWith(swordD, gauche), "parry", swordD), null);
});

test("the same rule widens any group's bonuses: two Make bonuses on one Strike", () => {
  const ring = (id, v) => ({ id, name: id, type: "item",
    system: { equippedSlot: "fingers", tags: new Set(), group: "make", bonus: { verb: "strike", value: v } } });
  const items = [ring("Ring A", 1), ring("Ring B", 1)];
  const actor = { items, system: { activeConditions: [] } };
  assert.equal(collectBonuses(actor, "strike", null).total, 1);
  const wide = feature({ enabled: true, group: "make", uses: ["strike"], requiredTags: [], prohibitedTags: [] }, "Twice-Made");
  const widened = { items: [...items, wide], system: { activeConditions: [] } };
  const got = collectBonuses(widened, "strike", null);
  assert.deepEqual([got.total, got.applied.map(b => b.extended ?? "").join("|")], [2, "|Twice-Made"]);
  assert.ok(got.applied.every(b => !("source" in b)), "the slate never leaves in what is printed or stored");
});

test("and two Tools on one check, for the approach it names", () => {
  const tool = (id, approach, v) => ({ id, name: id, type: "item",
    system: { equippedSlot: "belt", slot: "belt", tags: new Set(), group: "tool", bonus: { approach, value: v, situation: "" } } });
  const kit = tool("Repair Kit", "lore", 1);
  const hammer = tool("Smith's Hammer", "lore", 1);
  const rope = tool("Climbing Rope", "might", 1);
  const make = (...items) => {
    const list = [...items];
    const actor = { uuid: "a", items: Object.assign(list, { get: id => list.find(i => i.id === id) }),
      system: { activeConditions: [], focus: { value: 3 } } };
    for (const i of list) i.parent = actor;
    return actor;
  };
  const plain = make(kit, hammer);
  assert.equal(suggestedItems(plain, ["lore"]).length, 1);
  assert.throws(() => contribute(plain, [{ approach: "lore" }], { items: [kit.id, hammer.id] }), /One item per group/);
  const master = make(kit, hammer, rope, feature({ enabled: true, group: "tool", uses: ["lore"], requiredTags: [], prohibitedTags: [] }, "Master's Bench"));
  assert.equal(suggestedItems(master, ["lore"]).length, 2);
  assert.equal(contribute(master, [{ approach: "lore" }], { items: [kit.id, hammer.id] })[0].bonus, 2);
  assert.deepEqual(withItem(master, [kit.id], hammer.id), [kit.id, hammer.id], "a second is kept, not swapped in");
  assert.deepEqual(withItem(plain, [kit.id], hammer.id), [hammer.id], "without it the second displaces the first");
});

test("required tags: one of the two must carry them all; prohibited: neither may carry any", () => {
  const it = tags => ({ system: { tags: new Set(tags) } });
  const rule = { requiredTags: ["light", "melee"], prohibitedTags: ["heavy"] };
  assert.equal(admits(rule, [it(["medium"]), it(["light", "melee"])]), true);
  assert.equal(admits(rule, [it(["light"]), it(["melee"])]), false, "split across the two is not one carrying both");
  assert.equal(admits(rule, [it(["heavy"]), it(["light", "melee"])]), false);
  assert.equal(admits({ requiredTags: [], prohibitedTags: [] }, [null, null]), true);
});

test("the sheet's sentence says what the fields say", () => {
  const say = describeExtendedGroup(TWO_BLADES, { localize: key => ({
    "CARDRPG.Group.Tool": "Tool", "CARDRPG.Verb.Strike": "Strike" }[key] ?? key) });
  assert.equal(say, "One action may take one more from the Tool group, for Strike or Parry. "
    + "One of the two must be Light. Nothing used may be Heavy.");
  assert.match(describeExtendedGroup({ ...TWO_BLADES, enabled: false }, { localize: k => k }), /\(Disabled\.\)$/);
  assert.equal(describeExtendedGroup({}, { localize: k => k }), "Pick a group to extend.");
});

test("a weapon or a shield wears the Tool rim, unless its bonus has a group of its own", () => {
  assert.equal(lineGroupOf(weapon("Longsword", 3, ["heavy"])), "tool");
  assert.equal(lineGroupOf({ system: { group: "make", verbs: { strike: { value: 3 } } } }), "make");
  assert.equal(lineGroupOf({ system: { group: "", verbs: { use: { value: 2 } } } }), "");
  assert.equal(extensionFor(actorWith(), "tool", "strike", []), null);
});

/* -------------------------------------------- */
/*  [RULED 2026-12-27] The thirty-seventh sweep  */
/* -------------------------------------------- */

const rule = name => FEATURES.find(f => f.name === name).extendedGroup;
const defender = (id, d, tags, strike = null) => ({ id, name: id, type: "item",
  system: { equippedSlot: "hands", tags: new Set(tags), group: "",
    verbs: { ...(strike === null ? {} : { strike: { value: strike, range: 1 } }), defend: { value: d } } } });

test("Bulwark takes a second shield, and never a sword beside a shield", () => {
  const sword = defender("Arming Sword", 1, ["medium", "melee"], 3);
  const kite = defender("Kite Shield", 2, ["shield"]);
  const wood = defender("Wooden Shield", 2, ["shield", "medium"], 1);
  const bulwark = feature(rule("Bulwark"), "Bulwark");
  assert.equal(lineExtra(actorWith(sword, kite, bulwark), "defend", kite), null);
  assert.equal(lineExtra(actorWith(sword, kite, bulwark), "defend", sword), null);
  assert.equal(lineExtra(actorWith(wood, kite, bulwark), "defend", kite)?.item.name, "Wooden Shield");
});

test("Two Blades parries with a Parrying Dagger beside a sword, and a shield never joins its Strike", () => {
  const sword = defender("Arming Sword", 1, ["medium", "melee"], 3);
  const parrying = defender("Parrying Dagger", 1, ["light", "melee"], 1);
  const wood = defender("Wooden Shield", 2, ["shield", "medium"], 1);
  const dagger = weapon("Dagger", 2, ["light", "melee", "thrown"]);
  const blades = feature(rule("Two Blades"));
  assert.deepEqual([lineExtra(actorWith(sword, parrying, blades), "parry", sword)?.item.name,
    lineExtra(actorWith(sword, parrying, blades), "parry", sword)?.value], ["Parrying Dagger", 1]);
  assert.equal(lineExtra(actorWith(dagger, wood, blades), "strike", dagger), null);
});

test("A Knife in Each Hand takes two Light weapons and nothing else", () => {
  const knife = feature(rule("A Knife in Each Hand"), "A Knife in Each Hand");
  const dagger = weapon("Dagger", 2, ["light", "melee", "thrown"]);
  const parrying = weapon("Parrying Dagger", 1, ["light", "melee"]);
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  assert.equal(lineExtra(actorWith(dagger, parrying, knife), "strike", dagger)?.item.name, "Parrying Dagger");
  assert.equal(lineExtra(actorWith(dagger, sword, knife), "strike", dagger), null);
  assert.equal(lineExtra(actorWith(sword, dagger, knife), "strike", sword), null);
});

test("For left blank extends nothing, and the sentence says so", () => {
  const blank = { enabled: true, group: "tool", uses: [], requiredTags: [], prohibitedTags: [] };
  const sword = weapon("Arming Sword", 3, ["medium", "melee"]);
  const hammer = weapon("Warhammer", 4, ["heavy", "melee"]);
  assert.equal(lineExtra(actorWith(sword, hammer, feature(blank, "Blank")), "strike", sword), null);
  assert.equal(extensionFor(actorWith(feature(blank, "Blank")), "tool", "lore", []), null);
  assert.match(describeExtendedGroup(blank, { localize: k => k }), /with nothing ticked it does nothing\.$/);
});

test("a Training rule for an approach is said to do nothing", () => {
  const say = describeExtendedGroup({ enabled: true, group: "training", uses: ["strike", "lore"] },
    { localize: k => ({ "CARDRPG.Group.Training": "Training", "CARDRPG.Verb.Strike": "Strike", "CARDRPG.Approach.Lore": "Lore" }[k] ?? k) });
  assert.match(say, /Training adds nothing on a check, so it does nothing for /);
});
