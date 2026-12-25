import {
  ALL_SKILLS, COMMON_POOL, FAITH_CARDS, FAITH_POOL, FAITH_SIGNATURES, FEATURES, FORMULAS,
  INJURIES, ITEM_CARDS, ITEMS, MIND_CARDS, MIND_POOL, MIND_SIGNATURES, NATURAL_WEAPONS, NPC_GEAR, RITUALS,
  SHADE_POOL, SHADE_SIGNATURES, SHADOW_FORMULAS, STRENGTH_POOL, STRENGTH_SIGNATURES, WAY_CARDS
} from "./content.mjs";
import { artIn } from "./decks/art.mjs";
import { actionCardData, own, skillCardData } from "./decks/carddata.mjs";

export const SIGNATURES = [...SHADE_SIGNATURES, ...STRENGTH_SIGNATURES, ...MIND_SIGNATURES,
  ...FAITH_SIGNATURES];

const lessons = [...MIND_POOL, ...FAITH_POOL, ...FORMULAS, ...SHADOW_FORMULAS];
export const TEACHINGS = [...lessons, ...SIGNATURES.filter(def => def.kind !== "card" && def.source)];
export const SLATE_KINDS = ["feature", "item"];
export const teachingKind = def => SLATE_KINDS.includes(def.kind) ? def.kind : "spell";

const groups = [
  ["gear", "item", ITEMS],
  ["npcGear", "item", NPC_GEAR],
  ["naturalWeapon", "item", NATURAL_WEAPONS],
  ["ritual", "item", RITUALS],
  ["plainFeature", "feature", FEATURES],
  ["teaching", teachingKind, lessons],
  ["injury", "injury", INJURIES],
  ["action", "card", [...COMMON_POOL, ...WAY_CARDS, ...ITEM_CARDS, ...SHADE_POOL, ...STRENGTH_POOL,
    ...MIND_CARDS, ...FAITH_CARDS]],
  ["skill", "skill", ALL_SKILLS],
  ["signature", def => def.kind, SIGNATURES]
];

/** Identity includes the authored source so a Signature can share a kind and a name with gear. */
export const CATALOGUE = groups.flatMap(([source, classify, definitions]) => definitions.map(definition => {
  const kind = typeof classify === "function" ? classify(definition) : classify;
  return { id: `${source}:${kind}:${definition.name}`, kind, source, definition };
}));

const byId = new Map();
const byDefinition = new Map();
const byKindAndName = new Map();
for (const entry of CATALOGUE) {
  if (byId.has(entry.id)) throw new Error(`Duplicate catalogue entry ${entry.id}`);
  byId.set(entry.id, entry);
  byDefinition.set(entry.definition, entry);
  const key = `${entry.kind}:${entry.definition.name}`;
  // Named rewards and lends have historically preferred a Signature with the same name.
  if (!byKindAndName.has(key) || entry.source === "signature") byKindAndName.set(key, entry);
}

export function contentEntry(kind, name, { source } = {}) {
  const key = `${kind}:${name}`;
  return (source ? byId.get(`${source}:${key}`) : byKindAndName.get(key)) ?? null;
}

export const contentEntryById = id => byId.get(id) ?? null;
export const contentEntryFor = definition => byDefinition.get(definition) ?? null;

/** Use a document's known source to distinguish authored records that share a name. */
export function contentEntryForDocument(kind, document) {
  const saved = contentEntryById(document.getFlag?.("cardrpg", "catalogueId"));
  if (saved?.kind === kind) return saved;

  const name = document.name;
  const pack = document.pack ?? document.parent?.pack
    ?? /^Compendium\.(cardrpg\.[^.]+)\./.exec(document._stats?.compendiumSource ?? "")?.[1];
  if (pack === "cardrpg.signatures" || (pack === "cardrpg.decks" && document.parent?.name === "Signature Cards")) {
    return contentEntry(kind, name, { source: "signature" });
  }

  const fromSetup = document.getFlag?.("cardrpg", "cardrpgContent") === `${kind}.${name}`;
  if (kind === "item" && (pack === "cardrpg.items" || fromSetup)) {
    return contentEntry(kind, name, { source: "gear" }) ?? contentEntry(kind, name, { source: "npcGear" })
      ?? contentEntry(kind, name, { source: "naturalWeapon" }) ?? contentEntry(kind, name, { source: "ritual" });
  }
  return null;
}

/** Resolve the art from the authored object before copying its document fields. */
export function slateFieldsOf(definition, keepKind = false) {
  const { node, needs, pool, ...fields } = definition;
  if (!keepKind) delete fields.kind;
  const art = artIn(definition);
  return art ? { ...fields, art } : fields;
}

export function spellKindOf(source) {
  return String(source).startsWith("faith") ? "miracle" : "formula";
}

/** Build a detached Item. This also accepts existing ad hoc slate definitions. */
export function slateData(entry, type) {
  const { name, group, active, grants, bonus, text, copies, art, ...rest } = entry;
  const img = artIn(entry);
  return own({
    name, type, ...(img ? { img } : {}),
    system: {
      ...rest,
      ...(group ? { group } : {}),
      ...(active ? { active } : {}),
      ...(grants ? { grants } : {}),
      ...(bonus ? { bonus } : {}),
      ...(text !== undefined ? { text } : {})
    }
  });
}

function itemData({ definition, kind, source }) {
  const keepKind = kind === "item" && source !== "teaching" && source !== "signature";
  const fields = slateFieldsOf(definition, keepKind);
  if (kind === "spell") {
    const declared = definition.kind;
    fields.kind = declared === "formula" || declared === "miracle" ? declared
      : spellKindOf(definition.pool ?? definition.node);
    fields.prepared = false;
  }
  return slateData(fields, kind);
}

/** Make the Card or Item described by this entry. Placement and pack IDs belong to the caller. */
export function contentDocument(entry, systemOverrides = {}, { identify = false } = {}) {
  const { kind, definition } = entry;
  const data = kind === "card" ? actionCardData(definition)
    : kind === "skill" ? skillCardData(definition) : itemData(entry);
  Object.assign(data.system, own(systemOverrides));
  if (identify) data.flags = { ...data.flags,
    cardrpg: { ...data.flags?.cardrpg, catalogueId: entry.id } };
  return data;
}
