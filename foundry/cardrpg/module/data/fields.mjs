/**
 * **The field vocabulary the three data models share.**  [BUILT 2026-12-01]
 *
 * Three files declare Foundry schemas -- actors, cards, items -- and each of them had its own copy
 * of the same four or five idioms. The copies were cheap to write and they are what this module
 * exists to stop, because one of them has already been paid for twice.
 *
 * **`bonus` was one field in four shapes.** A condition instance carried `{verb, value,
 * requiresTag}` with nothing validating any of them; a card step carried the same three validated;
 * an item carried seven fields; a feature carried five. `collectBonuses` reads all four through one
 * code path. The bill came in at `bonus.approach`: the field was on the item copy and not on the
 * feature copy, so **step 3 of every skill check returned 0** -- once because the reader did not
 * exist, and again, after that was repaired, because the reader had been pointed at the right field
 * name on the wrong model. The note still standing over the feature's copy puts it best: *both
 * passed every check because a dropped key reads as absent rather than as wrong.*
 *
 * So `bonusField` is the shape, once, and the three widenings are **arguments** rather than
 * editions. What a site passes is now a sentence about that site -- a tool has a skill line, a
 * condition does not -- and the four shapes are a table you can read in one function instead of a
 * diff across two files.
 *
 * **The narrow pair is one wire and not two look-alikes.** A card step's `bonus` is the payload a
 * step hands a condition (`resolveCondition`), so the step is the source and the instance is the
 * destination of the same three fields. They are the same call here, and `carriedBonus` is the
 * copy between them -- which was a third hand-written triple, and therefore a third place a new
 * field would have failed to arrive.
 *
 * **And `pick` is the choice list.** `required: false, blank: true, initial: "", choices: [...]`
 * was written out 27 times and `choices: Object.keys(...)` 13 more. Nothing was wrong with any of
 * them; what is wrong is that the next one is a coin toss, and three of the existing ones had
 * already landed differently (a `required: true` that the initial makes moot, two literal lists of
 * the same two area kinds).
 *
 * Tables come in as either a plain object keyed by its values or an array of them, for the reason
 * `squareOf` takes four kinds of position: every caller has a different one in hand, and converting
 * at the call site is a chance per site to convert it wrongly.
 */

import { CARDRPG } from "../config.mjs";

/**
 * Foundry's own field classes, named once.
 *
 * It was `const fields = foundry.data.fields` at the top of all three models. Re-exported rather
 * than left to each file because a schema module that cannot say `new fields.NumberField` is a
 * schema module nobody will use, and the import is the same work the declaration was.
 *
 * **Guarded, because this module is on the resolver's import path.** `carriedBonus` lives here, so
 * `resolve.mjs` imports this file, so `graph.mjs` does, so the offline suite does -- and there is
 * no `foundry` global in node. The bare read threw on load and took the suite with it. A schema is
 * only ever BUILT inside Foundry (`defineSchema` is called by the document class), so the empty
 * fallback is never the thing a field is made from; it is only what the name is bound to in a
 * process that will never make one. The three models used to throw here too, which is simply why
 * nothing had tried to import them.
 */
export const fields = globalThis.foundry?.data?.fields ?? {};

/** A table's values, whether it is keyed by them or a list of them. */
function valuesOf(table) {
  return Array.isArray(table) ? [...table] : Object.keys(table);
}

/**
 * **One of these, or nothing at all** -- the common case, and the reason blank is spelled out.
 *
 * `""` is in the choices as well as being the initial, because a choice list that does not contain
 * the initial is a field that fails validation the moment a document is created without it.
 *
 * Variadic over tables, because two fields draw on two: a step's verb is a verb or an effect, and
 * a recipe names an injury category or a lesser ritual.
 */
export function pick(...tables) {
  return new fields.StringField({
    required: false, blank: true, initial: "",
    choices: [...tables.flatMap(valuesOf), ""]
  });
}

/**
 * **One of these, and it must be one of these.**
 *
 * The element of an ArrayField or a SetField, where there is no blank to allow: a list of slots is
 * a list of slots, and an empty string in it is not a slot. With an `initial` it is a standing
 * field with a default instead -- `slot` is `pack` until something says otherwise, and naming a
 * default is what makes it required, since a field that always has a value cannot be absent.
 *
 * **`required` is separate from `initial` because one field needs it without one.** A condition
 * instance must name a condition and has no default to fall back on: there is no such thing as a
 * generic condition, so an instance with no key is a row the game cannot read. The first draft of
 * this function tied the two together and quietly dropped that `required`, which is the kind of
 * thing a schema diff catches and a reading does not.
 */
export function oneOf(table, { initial = null, blank = null, required = null } = {}) {
  const must = required ?? initial !== null;
  return new fields.StringField({
    ...(must ? { required: true } : {}),
    ...(initial === null ? {} : { initial }),
    ...(blank === null ? {} : { blank }),
    choices: valuesOf(table)
  });
}

/**
 * **A numeric bonus to one action, capped by its group** (core-rules 5), in the one shape all four
 * of its homes now share.
 *
 * The core three are what `collectBonuses` reads and what a condition can be handed, and every
 * widening past them has a reader named in its own line. Nothing here is optional for the sake of
 * symmetry: a field with no reader is the thing this project retires (`oncePer`), not the thing it
 * adds for tidiness.
 *
 * **`skill` is `bonus.approach`**, and it is the one whose absence cost twice.
 * `collectSkillBonuses` reads it on **features**, where it was not declared; the fourteen entries
 * that set it are **items**, where it was -- so step 3 of every check returned 0 after the repair
 * written to stop it doing that, because the reader had been pointed at a real field on the wrong
 * model. Six features in `FEATURES` exist for nothing else. It goes on both slates and on neither
 * of the narrow pair: a condition's bonus and a step's are never a check's.
 *
 * **`ranged` is `bonus.range`**, read by `rangeOnLine` off any slate the actor owns, floored at 1.
 * It is what *Lost Eye* is written in -- `range: -2` with `requiresTag: "ranged"` -- and what
 * *Good Aim* grants. A range modifier changes the number printed on the line, which is where the
 * player reads it; the engine never enforces range.
 *
 * **`tool` is the two fields only a tool has.** `training` names the skill that lifts skill-rules
 * 2's untrained cap, *named by the tool rather than guessed from its own name*: the first
 * implementation matched the tool's last word against the character's trainings, so eleven of the
 * fourteen tools could never be trained and four could never reach their printed bonus at all.
 * Blank means there is nothing to be trained in, which is honest for a tool whose bonus is +1 --
 * the cap exists because the training does. `situation` is prose, because the table adjudicates it.
 */
export function bonusField({ skill = false, ranged = false, tool = false } = {}) {
  return new fields.SchemaField({
    ...(skill ? { approach: pick(CARDRPG.approaches) } : {}),
    verb: pick(CARDRPG.verbs),
    value: new fields.NumberField({ integer: true, nullable: true, initial: null }),
    ...(ranged
      ? { range: new fields.NumberField({ integer: true, nullable: true, initial: null }) }
      : {}),
    requiresTag: pick(CARDRPG.itemTags),
    ...(tool
      ? {
        training: new fields.StringField({ required: false, blank: true, initial: "" }),
        situation: new fields.StringField({ required: false, blank: true, initial: "" })
      }
      : {})
  });
}

/**
 * **The bonus a step hands a condition**, which is the narrow shape travelling between its two
 * homes.
 *
 * It is here rather than in the resolver because what it has to agree with is the schema: the three
 * fields copied are the three fields `bonusField()` declares, and a fourth added there has to
 * arrive here or it does not arrive at all. That is the whole reason this is a function.
 *
 * `null` for a bonus with no value, because a bonus of nothing is not a bonus -- `collectBonuses`
 * skips it at the other end, and writing it onto the instance would show an empty row on the token.
 */
export function carriedBonus(bonus) {
  if (!bonus?.value) return null;
  return {
    verb: bonus.verb ?? "",
    value: bonus.value,
    requiresTag: bonus.requiresTag ?? ""
  };
}
