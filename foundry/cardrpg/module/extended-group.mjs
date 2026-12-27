import { CARDRPG } from "./config.mjs";
import { usableEquipment } from "./equipment.mjs";

/*
 * **Extended group: one more from a bonus group, in one action.**  **[BUILT 2026-12-27]**
 *
 * A bonus group lets one action, or one check, take **one** thing from it (core-rules 5): one Tool
 * on a lock, one weapon in a Strike, one shield in a Block. An *extended group* is a slate saying
 * *here, two*. It is written in five fields a GM can read without knowing the code:
 *
 * - **Enabled** -- the whole rule is off until this is ticked.
 * - **Group** -- which group gets the second place: any but Wonder, which is singular.
 * - **For** -- which actions or checks: Strike, Defend, Parry, Block, or an approach. **[RULED
 *   2026-12-27]** None ticked means it does nothing, so a rule meant for a check never widens a
 *   Strike by being left blank.
 * - **Required tags** -- one of the two things used must carry every one of them.
 * - **Prohibited tags** -- nothing used may carry any of them.
 *
 * **Tags, because every item already has them and they mean the same in every group.** Two-weapon
 * fighting is *Tool, for Strike and Parry, required Light, prohibited Heavy*, which reads a Medium
 * sword with a Light dagger, or two Light blades, and never a Heavy one. Two shields is *Tool, for
 * Defend and Block, required Shield, prohibited Melee*, so a weapon never joins it. A craftsman
 * with two tools on one check is *Tool, for Lore*.
 * Nothing here knows what a weapon is.
 *
 * **One more, never two more.** The second place is the whole of it, so there is no number to set.
 *
 * Who carries one: a feature (not Drained) or an item **in use**, so a parrying dagger can carry its
 * own. Read by `capBonusGroups` and `lineExtra` in resolve.mjs and by the check's item selection.
 */

/** [RULED 2026-12-27] An item's own Strike and Defend lines are in this group. */
export const LINE_GROUP = "tool";

/** The group an item's own lines are in, for the rim: its bonus group if it has one, else Tool. */
export function lineGroupOf(item) {
  const verbs = item?.system?.verbs ?? {};
  const lined = ["strike", "defend"].some(v => (verbs[v]?.value ?? null) !== null);
  return item?.system?.group || (lined ? LINE_GROUP : "");
}

/** Where an item is committed: the slot it is equipped to, or nothing. */
const slotOf = item => item?.system?.equippedSlot !== undefined ? item.system.equippedSlot
  : item?.system?.equipped ? (item.system.equippedTo || item.system.slot || "pack") : null;
/** In use: equipped where it works, and not merely carried in the pack. */
export const inUse = item => usableEquipment(item) && slotOf(item) !== "pack";
/** In hand: where a weapon's or a shield's line is read from. */
export const inHand = item => usableEquipment(item) && slotOf(item) === "hands";

const listOf = value => value instanceof Set ? [...value] : Array.isArray(value) ? value : [];
const tagsOf = slate => {
  const tags = slate?.system?.tags ?? slate?.tags;
  return tags instanceof Set ? tags : new Set(listOf(tags));
};

/** The rule as plain data, whatever the document held it as. */
export function readExtension(ext) {
  return {
    enabled: !!ext?.enabled, group: ext?.group ?? "",
    uses: listOf(ext?.uses), requiredTags: listOf(ext?.requiredTags), prohibitedTags: listOf(ext?.prohibitedTags)
  };
}

/** Every enabled extended group an actor has in play, each with the slate that carries it. */
export function extendedGroupsOf(actor) {
  const out = [];
  for (const slate of actor?.items ?? []) {
    if (slate.type !== "feature" && slate.type !== "item") continue;
    const ext = readExtension(slate.system?.extendedGroup);
    if (!ext.enabled || !ext.group || slate.system.drained) continue;
    if (slate.type === "item" && !inUse(slate)) continue;
    out.push({ ...ext, slate });
  }
  return out;
}

/**
 * **Whether two things used together pass the rule's tags.** Required: one of them carries every
 * required tag, so it does not matter which hand the player struck with. Prohibited: neither carries
 * any. A feature or a condition has no tags, so a required tag is never met by one.
 */
export function admits(ext, used = []) {
  const required = listOf(ext.requiredTags);
  const prohibited = listOf(ext.prohibitedTags);
  if (required.length && !used.some(u => required.every(t => tagsOf(u).has(t)))) return false;
  return !used.some(u => prohibited.some(t => tagsOf(u).has(t)));
}

/** The extended group that lets `used` (two things) share `group` in this use, or null. */
export function extensionFor(actor, group, use, used = []) {
  if (!actor || !group) return null;
  for (const ext of extendedGroupsOf(actor)) {
    if (ext.group !== group) continue;
    if (!ext.uses.includes(use)) continue;
    if (admits(ext, used)) return ext;
  }
  return null;
}

/**
 * **The one extra thing an action may add**: the best of `candidates` that an extended group
 * admits beside `main`, by `worth`. Nothing worth nothing is ever chosen.
 *
 * @returns {{item: object, value: number, ext: object}|null}
 */
export function extraFor(actor, { group, use, main, candidates = [], worth }) {
  let best = null;
  for (const candidate of candidates) {
    if (!candidate || candidate === main || (main?.id && candidate.id === main.id)) continue;
    const value = worth(candidate) ?? 0;
    if (!(value > 0)) continue;
    const ext = extensionFor(actor, group, use, [main, candidate]);
    if (ext && (!best || value > best.value)) best = { item: candidate, value, ext };
  }
  return best;
}

/** The uses that read an item's line in a fight; every other use is an approach. */
const LINE_USES = ["strike", "defend", "parry", "block"];

/** The labels a sentence names things by. */
function labelOf(table, key, localize) {
  const label = table?.[key]?.label ?? key;
  const said = localize(label);
  return said === label && /^CARDRPG\./.test(label) ? key : said;
}
const tagLabel = tag => tag.charAt(0).toUpperCase() + tag.slice(1);
const either = words => words.length < 2 ? words.join("")
  : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;

/**
 * **The rule written out, from its fields**, so a GM sees what they made: the sheet shows it under
 * the fields, and the chat says it when it applies.
 */
export function describeExtendedGroup(raw, { localize = key => globalThis.game?.i18n?.localize?.(key) ?? key } = {}) {
  const ext = readExtension(raw);
  if (!ext.group) return "Pick a group to extend.";
  const group = labelOf(CARDRPG.bonusGroups, ext.group, localize);
  const uses = ext.uses.map(u => labelOf(CARDRPG.extendedUses, u, localize));
  const words = [`One action may take one more from the ${group} group`
    + (uses.length ? `, for ${either(uses)}.` : ".")];
  /* [RULED 2026-12-27] Nothing ticked is nothing extended, and the sentence says so. */
  if (!uses.length) words.push("Pick what it is for: with nothing ticked it does nothing.");
  /* Training groups a bonus in a fight only (core-rules 5), so an approach gains nothing from it. */
  const checks = ext.uses.filter(u => !LINE_USES.includes(u));
  if (ext.group === "training" && checks.length) words.push("Training adds nothing on a check, so it does "
    + `nothing for ${either(checks.map(u => labelOf(CARDRPG.extendedUses, u, localize)))}.`);
  if (ext.requiredTags.length) words.push(`One of the two must be ${ext.requiredTags.map(tagLabel).join(" and ")}.`);
  if (ext.prohibitedTags.length) words.push(`Nothing used may be ${either(ext.prohibitedTags.map(tagLabel))}.`);
  if (!ext.enabled) words.push("(Disabled.)");
  return words.join(" ");
}
