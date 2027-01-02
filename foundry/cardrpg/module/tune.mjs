/**
 * **Tune a creature: the GM's dialog, the world's own tunings, and the tuned kind they make.**
 * **[RULED 2027-01-02]**
 *
 * Everything that is a question is asked of `tuning.mjs`, which is pure; this file is what the
 * table touches. A tuning is a named change kept for a kind; ticking some and naming the result
 * makes a **tuned kind** -- its own actor, its own intent deck and intent card, its base's Fate
 * deck -- and the recipe rides on it, so opening it again opens what it was made of.
 *
 * - **Names are the GM's, and new.** A tuning's name is new for its kind, the general three
 *   included; a tuned kind's name is new among every creature. A clash is refused with the reason.
 * - **Nothing is refused for being outside its nature.** The editor offers what fits first, and
 *   what does not in a second group; the sheet marks the choice for the GM alone.
 * - **The hint is a reading, not a simulation**: worth in goblins, the change in percent, and what
 *   it did not price (tuning.mjs).
 */
import { CARDRPG } from "./config.mjs";
import { ROSTER, VARIANTS } from "./content.mjs";
import { applyTunings, expandRoster } from "./monsters.mjs";
import { tuningsFor, latentFor, outsideNature, nameProblem, kindKey, profileOf, impact,
  gearFromCatalogue, baseKindOf, rosterBase, ordinaryGear, lostVerbs } from "./tuning.mjs";
import { contentEntry, contentDocument, CATALOGUE } from "./catalogue.mjs";
import { creatureDecks } from "./setup.mjs";
import { esc } from "./chat-result.mjs";

const NS = "cardrpg";
const SETTING = "tunings";

/** The world setting the GM's own tunings live in, keyed by the base kind. */
export function registerTuningSettings() {
  game.settings.register(NS, SETTING, { scope: "world", config: false, type: Object, default: {} });
}

export const worldTunings = () => foundry.utils.deepClone(game.settings.get(NS, SETTING) ?? {});

/* -------------------------------------------- */
/*  Reading a creature                          */
/* -------------------------------------------- */

const label = key => game.i18n.localize(CARDRPG.capabilities[key] ?? CARDRPG.tactics[key]
  ?? CARDRPG.conditions[key]?.label ?? key);

/** An item on an actor, as the reading needs it: what a catalogue definition would say. */
function itemDefinition(item) {
  const s = item.system;
  return { name: item.name, slot: s.equippedSlot ?? s.slot, armor: s.armor ?? 0,
    armorBlock: s.armorBlock ?? 0, verbs: s.verbs?.toObject?.() ?? s.verbs ?? {} };
}

/** A creature's data from an actor, in the roster's shape: `system` and gear names. */
function creatureOf(actor) {
  const system = actor.system.toObject();
  delete system.decks; delete system.conditions;
  return { name: actor.name, system,
    equipped: actor.items.filter(i => i.type === "item" && i.system.equipped).map(i => i.name) };
}

/** Gear by name: the catalogue's first, then the world's, then what the base itself carries. */
function lookupWith(actor) {
  return name => gearFromCatalogue(name)
    ?? (game.items.find(i => i.name === name && i.type === "item") && itemDefinition(game.items.find(i => i.name === name && i.type === "item")))
    ?? (actor?.items.find(i => i.name === name) && itemDefinition(actor.items.find(i => i.name === name)))
    ?? null;
}

/**
 * **What this actor is tuned from**: the base kind, the base creature's data, and the tunings it
 * already carries. A roster kind is read off the roster, so a release that corrects the base
 * reaches the tuned kind when it is rebuilt; a GM's own kind is read off the world actor of that
 * kind nobody tuned.
 */
export function baseOf(actor) {
  const system = actor.system;
  let kind = system.tuned?.base || "";
  let preset = [...(system.tuned?.tunings ?? [])];
  if (!kind) {
    const { base, variant } = baseKindOf(system.kind);
    kind = base;
    preset = variant ? [variant.name] : [];
  }
  if (!kind) return null;
  const roster = rosterBase(kind);
  const worldBase = roster ? null : game.actors.find(a => a.type === "npc" && a.system.kind === kind
    && !a.system.tuned?.base) ?? (actor.system.kind === kind ? actor : null);
  const creature = roster ?? (worldBase ? creatureOf(worldBase) : null);
  if (!creature) return null;
  return { kind, creature, preset, lookup: lookupWith(worldBase ?? actor),
    name: roster?.name ?? worldBase?.name ?? actor.name, sourceActor: worldBase };
}

/** The tuning objects for these names, in the order given; a name with no tuning is left out. */
function pickTunings(kind, names) {
  const all = tuningsFor(kind, worldTunings());
  return names.map(n => all.find(t => t.name === n)).filter(Boolean);
}

/** Every creature name there is: the roster's and the world's. */
function creatureNames() {
  return [...expandRoster(ROSTER, VARIANTS).map(c => c.name), ...game.actors.map(a => a.name)];
}

/**
 * **The worth hint for these tunings on this base**, the same line the dialog prints. Also for a
 * macro, and for the live suite.
 */
export function impactFor(base, names) {
  const tunings = pickTunings(base.kind, names);
  const after = applyTunings(base.creature, tunings, { name: "tuned", kind: "tuned" });
  return impact(profileOf(base.creature, base.lookup), profileOf(after, base.lookup), { label });
}

/**
 * **The warning when a tuning leaves cards with nothing to play them**, or "" when it does not.
 * [RULED 2027-01-02] Said, not refused: a GM may want a disarmed guard.
 */
export function unplayableFor(base, tunings) {
  const after = applyTunings(base.creature, tunings, { name: "tuned", kind: "tuned" });
  const lost = lostVerbs(profileOf(base.creature, base.lookup), profileOf(after, base.lookup));
  const say = { strike: "Nothing left to strike with: its Strike cards will do nothing.",
    cast: "Nothing left to cast through: its Cast cards will do nothing." };
  return lost.map(verb => say[verb]).join(" ");
}

/** What the sheet says to the GM about a tuned creature: base, tunings, and what is outside it. */
export function tunedSummary(actor) {
  if (!actor.system.tuned?.base) return null;
  const base = baseOf(actor);
  if (!base) return null;
  const tunings = pickTunings(base.kind, actor.system.tuned.tunings);
  const outside = outsideNature(base.kind, tunings, base.creature)
    .map(o => o.field === "gear" ? o.key : label(o.key));
  return { base: base.name, tunings: actor.system.tuned.tunings.join(", "), outside: outside.join(", ") };
}

/* -------------------------------------------- */
/*  The world's own tunings                     */
/* -------------------------------------------- */

/**
 * **Keep a tuning for a kind.** Refused, with the reason, if its name is already one of the kind's
 * tunings, the general three included. `replacing` is the name of the one being edited.
 */
export async function saveTuning(kind, tuning, { replacing = "" } = {}) {
  if (!game.user.isGM) throw new Error("Only the GM keeps tunings.");
  const taken = tuningsFor(kind, worldTunings()).map(t => t.name);
  const problem = nameProblem(tuning.name, { taken, keep: replacing, what: "tuning" });
  if (problem) throw new Error(problem);
  const all = worldTunings();
  const own = (all[kind] ?? []).filter(t => t.name !== replacing);
  all[kind] = [...own, clean(tuning)];
  await game.settings.set(NS, SETTING, all);
  return all[kind].at(-1);
}

/** Forget one of the world's own tunings. The shipped ones cannot be forgotten. */
export async function forgetTuning(kind, name) {
  const all = worldTunings();
  all[kind] = (all[kind] ?? []).filter(t => t.name !== name);
  await game.settings.set(NS, SETTING, all);
}

/** A tuning with its empty parts left off, so an absent signature does not read as "drop it". */
function clean(tuning) {
  const out = { name: String(tuning.name).trim(), direction: tuning.direction === "weaken" ? "weaken" : "boost" };
  for (const key of ["health", "armour", "speed"]) if (Number(tuning[key])) out[key] = Number(tuning[key]);
  for (const key of ["caps", "tactics", "gearEdit"]) if (tuning[key]?.length) out[key] = [...tuning[key]];
  if (tuning.signature === null) out.signature = null;
  else if (tuning.signature?.condition) out.signature = { condition: tuning.signature.condition,
    ...(tuning.signature.duration ? { duration: Number(tuning.signature.duration) } : {}) };
  if (tuning.note) out.note = String(tuning.note);
  return out;
}

/* -------------------------------------------- */
/*  Making the tuned kind                       */
/* -------------------------------------------- */

/** The gear a tuned kind carries, as embedded documents, equipped. */
function gearDocuments(names, sourceActor) {
  const out = [];
  for (const name of names) {
    const entry = contentEntry("item", name, { source: "npcGear" })
      ?? contentEntry("item", name, { source: "naturalWeapon" })
      ?? contentEntry("item", name, { source: "gear" });
    if (entry) { out.push(contentDocument(entry, { equipped: true })); continue; }
    const own = sourceActor?.items.find(i => i.name === name) ?? game.items.find(i => i.name === name && i.type === "item");
    if (own) {
      const data = own.toObject();
      delete data._id;
      data.system.equipped = true;
      out.push(data);
    }
  }
  return out;
}

/** The system fields a tuned kind writes, signature included when it has none. */
function tunedSystem(creature) {
  const system = foundry.utils.deepClone(creature.system);
  if (!system.signature?.condition) system.signature = { condition: "", intensity: null, duration: null };
  system.elite = !!system.elite;
  system.boss = !!system.boss;
  return system;
}

/**
 * **Make a tuned kind**, a new actor beside the base, with its own intent deck and the base's Fate
 * deck. Refused if the name is already a creature's.
 */
export async function createTuned(actor, names, name) {
  if (!game.user.isGM) throw new Error("Only the GM tunes creatures.");
  const base = baseOf(actor);
  if (!base) throw new Error("Give this creature a type first: a tuned kind hangs off its base's type.");
  const problem = nameProblem(name, { taken: creatureNames(), what: "creature" });
  if (problem) throw new Error(problem);
  const tunings = pickTunings(base.kind, names);
  const kind = kindKey(base.kind, name);
  const creature = applyTunings(base.creature, tunings, { name: name.trim(), kind });
  const system = tunedSystem(creature);
  const { decks } = await creatureDecks(creature.name, system);
  const size = creature.size ?? 1;
  return Actor.create({
    name: creature.name, type: "npc", folder: actor.folder?.id ?? null,
    img: actor.img,
    system: { ...system, decks },
    items: gearDocuments(creature.equipped ?? [], base.sourceActor ?? actor),
    prototypeToken: { actorLink: false, name: creature.name, texture: { src: actor.prototypeToken?.texture?.src ?? actor.img },
      ...(size > 1 ? { width: size, height: size } : {}) },
    flags: { cardrpg: { tunedKind: true } }
  });
}

/**
 * **Tune a tuned kind again, in place**: the same kind and the same stacks, rebuilt from its base
 * and these tunings. Its Health is filled to the new maximum, and its gear replaced.
 */
export async function retune(actor, names, name = actor.name) {
  if (!game.user.isGM) throw new Error("Only the GM tunes creatures.");
  const base = baseOf(actor);
  if (!base) throw new Error("This creature's base can no longer be found.");
  const problem = nameProblem(name, { taken: creatureNames(), keep: actor.name, what: "creature" });
  if (problem) throw new Error(problem);
  const tunings = pickTunings(base.kind, names);
  const creature = applyTunings(base.creature, tunings, { name: name.trim(), kind: actor.system.kind });
  const system = tunedSystem(creature);
  delete system.decks;
  const stale = actor.items.filter(i => i.type === "item").map(i => i.id);
  if (stale.length) await actor.deleteEmbeddedDocuments("Item", stale);
  await actor.createEmbeddedDocuments("Item", gearDocuments(creature.equipped ?? [], base.sourceActor));
  await actor.update({ name: creature.name, "prototypeToken.name": creature.name, system });
  /* The intent deck follows what it can now do: the stack is found by its kind and brought in line. */
  await creatureDecks(creature.name, { ...system, kind: actor.system.kind });
  return actor;
}

/**
 * **Rebuild every tuned kind from its base and its tunings**, which is how a correction to a base
 * reaches the kinds tuned from it. Run by *Rebuild world content*; a tuning that no longer exists is
 * named and the kind left as it is.
 */
export async function refreshTuned() {
  const missing = [];
  let rebuilt = 0;
  for (const actor of game.actors.filter(a => a.type === "npc" && a.getFlag(NS, "tunedKind"))) {
    const base = baseOf(actor);
    const names = actor.system.tuned?.tunings ?? [];
    const found = base ? pickTunings(base.kind, names).map(t => t.name) : [];
    if (!base || found.length !== names.length) { missing.push(actor.name); continue; }
    await retune(actor, names, actor.name);
    rebuilt++;
  }
  return { rebuilt, missing };
}

/* -------------------------------------------- */
/*  The dialog                                  */
/* -------------------------------------------- */

const DIRECTION = { boost: "Boost", weaken: "Weakening" };

/**
 * **Tune…**: tick tunings, read the hint, name the result. On a tuned kind it tunes that kind in
 * place; on anything else it makes a new one beside it.
 */
export async function openTuner(actor) {
  if (!game.user.isGM) return null;
  const base = baseOf(actor);
  if (!base) {
    ui.notifications.warn("Give this creature a type first: a tuned kind hangs off its base's type.");
    return null;
  }
  const inPlace = !!actor.getFlag(NS, "tunedKind");
  const all = tuningsFor(base.kind, worldTunings());
  const row = t => `<li class="cr-tune__row">
      <label><input type="checkbox" name="tuning" value="${esc(t.name)}"${base.preset.includes(t.name) ? " checked" : ""}>
        <strong>${esc(t.name)}</strong> <span class="cr-tune__dir cr-tune__dir--${t.direction ?? "boost"}">${DIRECTION[t.direction ?? "boost"]}</span></label>
      ${t.note ? `<span class="cr-note">${esc(t.note)}</span>` : ""}
      ${t.source === "world" ? `<button type="button" class="cr-tune__forget" data-forget="${esc(t.name)}">Forget</button>` : ""}
    </li>`;
  const suggest = names => names.length ? `${base.name} (${names.join(", ")})` : base.name;
  const content = `<div class="cr-tune">
      <p class="cr-note">Tuning <strong>${esc(base.name)}</strong>. Tunings stack in the order listed.</p>
      <ul class="cr-tune__list">${all.map(row).join("")}</ul>
      <button type="button" class="cr-tune__new">New tuning…</button>
      <p class="cr-tune__impact" data-impact></p>
      <p class="cr-tune__outside cr-warn" data-outside></p>
      <p class="cr-tune__unplayable cr-warn" data-unplayable></p>
      <label>Name <input type="text" name="name" value="${esc(inPlace ? actor.name : suggest(base.preset))}"></label>
    </div>`;
  let again = false;
  const data = await foundry.applications.api.DialogV2.prompt({
    window: { title: `Tune ${actor.name}` }, position: { width: 560 }, rejectClose: false, content,
    ok: { label: inPlace ? "Retune" : "Create tuned kind", callback: (_, button) => new FormData(button.form) },
    render: (_, app) => {
      /* DialogV2 wraps the content in its own form, so the fields are read off that. */
      const form = app.element.querySelector(".cr-tune");
      const chosen = () => [...form.querySelectorAll("input[name=tuning]:checked")].map(i => i.value);
      let named = inPlace;
      const update = () => {
        const names = chosen();
        form.querySelector("[data-impact]").textContent = impactFor(base, names).text;
        const outside = outsideNature(base.kind, pickTunings(base.kind, names), base.creature)
          .map(o => o.field === "gear" ? o.key : label(o.key));
        form.querySelector("[data-outside]").textContent = outside.length
          ? `Outside its nature: ${outside.join(", ")}` : "";
        form.querySelector("[data-unplayable]").textContent = unplayableFor(base, pickTunings(base.kind, names));
        if (!named) form.querySelector("input[name=name]").value = suggest(names);
      };
      form.querySelector("input[name=name]").addEventListener("input", () => { named = true; });
      form.addEventListener("change", update);
      form.querySelector(".cr-tune__new").addEventListener("click", () => { again = "new"; app.close(); });
      for (const button of form.querySelectorAll("[data-forget]")) {
        button.addEventListener("click", async () => {
          await forgetTuning(base.kind, button.dataset.forget);
          again = true;
          app.close();
        });
      }
      update();
    }
  });
  if (again === "new") {
    await editTuning(actor, base);
    return openTuner(actor);
  }
  if (again) return openTuner(actor);
  if (!data) return null;
  const names = all.map(t => t.name).filter(n => data.getAll("tuning").includes(n));
  const name = String(data.get("name") ?? "").trim();
  try {
    const made = inPlace ? await retune(actor, names, name) : await createTuned(actor, names, name);
    ui.notifications.info(`${made.name}: ${impactFor(base, names).text}`);
    made.sheet?.render({ force: true });
    return made;
  } catch (error) {
    ui.notifications.warn(error.message);
    return openTuner(actor);
  }
}

/** Options for a `<select multiple>`: what fits first, then what is outside its nature. */
function grouped(all, fits, labelOf) {
  const sorted = list => list.sort((a, b) => labelOf(a).localeCompare(labelOf(b)));
  const inside = sorted(all.filter(k => fits.has(k)));
  const outside = sorted(all.filter(k => !fits.has(k)));
  const opt = k => `<option value="${esc(k)}">${esc(labelOf(k))}</option>`;
  return `<optgroup label="Fits">${inside.map(opt).join("")}</optgroup>`
    + `<optgroup label="Outside its nature">${outside.map(opt).join("")}</optgroup>`;
}

/** Every piece of gear a tuning may add: the roster's own, and every ordinary weapon and armour. */
function allGear() {
  const npc = CATALOGUE.filter(e => e.kind === "item" && ["npcGear", "naturalWeapon"].includes(e.source))
    .map(e => e.definition.name);
  return [...new Set([...npc, ...ordinaryGear()])];
}

/**
 * **New tuning…**: the editor. Numbers are offsets, lists add or take away, and every picker offers
 * what fits first. Saved to the world for this kind, under a name the kind does not already have.
 */
export async function editTuning(actor, base = baseOf(actor)) {
  if (!base) return null;
  const latent = latentFor(base.kind, base.creature);
  const have = base.creature.system ?? {};
  const caps = Object.keys(CARDRPG.capabilities);
  const tactics = Object.keys(CARDRPG.tactics);
  const conditions = Object.keys(CARDRPG.conditions).filter(k => !CARDRPG.conditions[k].noDuration);
  const removeList = (name, keys, labelOf) => keys.length
    ? keys.map(k => `<label class="cr-tune__off"><input type="checkbox" name="${name}" value="${esc(k)}"> ${esc(labelOf(k))}</label>`).join("")
    : `<span class="cr-note">Nothing to take away.</span>`;
  const number = (name, text) => `<label>${text} <input type="number" name="${name}" value="0" step="1"></label>`;
  const content = `<div class="cr-tune cr-tune--edit">
      <label>Name <input type="text" name="name" placeholder="Veteran"></label>
      <label>It is a <select name="direction"><option value="boost">Boost</option><option value="weaken">Weakening</option></select></label>
      <div class="cr-tune__numbers">${number("health", "Health ±")}${number("armour", "Armour ±")}${number("speed", "Speed ±")}</div>
      <label>Add capabilities <select name="addCaps" multiple size="6">${grouped(caps, latent.caps, label)}</select></label>
      <div class="cr-tune__remove">Take away: ${removeList("removeCaps", have.capabilities ?? [], label)}</div>
      <label>Add tactics <select name="addTactics" multiple size="5">${grouped(tactics, latent.tactics, label)}</select></label>
      <div class="cr-tune__remove">Take away: ${removeList("removeTactics", have.tactics ?? [], label)}</div>
      <label>Add gear <select name="addGear" multiple size="6">${grouped(allGear(), latent.gear, g => g)}</select></label>
      <div class="cr-tune__remove">Take away: ${removeList("removeGear", base.creature.equipped ?? [], g => g)}</div>
      <label>Its condition <select name="signature">
        <option value="">Keep its own</option><option value="-">None</option>
        ${grouped(conditions, latent.signatures, label)}</select></label>
      <label>Lasting <input type="number" name="duration" min="0" step="1" placeholder="as it is"></label>
      <label>Note <input type="text" name="note" placeholder="what has changed about it"></label>
      <p class="cr-tune__impact" data-impact></p>
      <p class="cr-tune__outside cr-warn" data-outside></p>
      <p class="cr-tune__unplayable cr-warn" data-unplayable></p>
    </div>`;
  const read = form => {
    const f = new FormData(form);
    const list = key => f.getAll(key).map(String);
    const sig = String(f.get("signature") ?? "");
    return {
      name: String(f.get("name") ?? ""), direction: String(f.get("direction") ?? "boost"),
      health: Number(f.get("health")) || 0, armour: Number(f.get("armour")) || 0, speed: Number(f.get("speed")) || 0,
      caps: [...list("addCaps").map(k => `+${k}`), ...list("removeCaps").map(k => `-${k}`)],
      tactics: [...list("addTactics").map(k => `+${k}`), ...list("removeTactics").map(k => `-${k}`)],
      gearEdit: [...list("addGear").map(k => `+${k}`), ...list("removeGear").map(k => `-${k}`)],
      signature: sig === "-" ? null : sig ? { condition: sig, duration: Number(f.get("duration")) || undefined } : undefined,
      note: String(f.get("note") ?? "")
    };
  };
  const data = await foundry.applications.api.DialogV2.prompt({
    window: { title: `New tuning for ${base.name}` }, position: { width: 560 }, rejectClose: false, content,
    ok: { label: "Keep tuning", callback: (_, button) => read(button.form) },
    render: (_, app) => {
      const form = app.element.querySelector("form");
      const update = () => {
        const tuning = clean(read(form));
        const after = applyTunings(base.creature, [tuning], { name: "tuned", kind: "tuned" });
        form.querySelector("[data-impact]").textContent =
          impact(profileOf(base.creature, base.lookup), profileOf(after, base.lookup), { label }).text;
        const outside = outsideNature(base.kind, [tuning], base.creature).map(o => o.field === "gear" ? o.key : label(o.key));
        form.querySelector("[data-outside]").textContent = outside.length ? `Outside its nature: ${outside.join(", ")}` : "";
        form.querySelector("[data-unplayable]").textContent = unplayableFor(base, [tuning]);
      };
      form.addEventListener("change", update);
      form.addEventListener("input", update);
      update();
    }
  });
  if (!data) return null;
  try {
    return await saveTuning(base.kind, data);
  } catch (error) {
    ui.notifications.warn(error.message);
    return null;
  }
}
