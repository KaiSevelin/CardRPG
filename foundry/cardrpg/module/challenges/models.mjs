import { fields } from "../data/fields.mjs";
import { APPROACHES } from "./rules.mjs";

const text = () => new fields.StringField({ initial: "", blank: true });
const integer = initial => new fields.NumberField({ integer: true, initial, required: true, nullable: false });
export function ratingsField(skill = false) {
  return new fields.SchemaField(Object.fromEntries(APPROACHES.map(key => [
    key, new fields.NumberField({ integer: true, nullable: true, initial: null, ...(skill ? { min: 1, max: 3 } : {}) })
  ])));
}

export class ChallengeCardData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { hint: text(), allowed: new fields.ArrayField(new fields.StringField({choices:APPROACHES})), overrides: ratingsField(), trouble: text(), tags: text() };
  }
}

export class ChallengeData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      objective: text(), consequence: text(), notes: text(), allowed: integer(2),
      recipe: new fields.ObjectField({initial:{}}),
      ritual: new fields.BooleanField({ initial: false }),
      unlimited: new fields.BooleanField({ initial: false }),
      /* [RULED 2026-12-28] Mends one damaged item, which the GM names when it starts. */
      repair: new fields.BooleanField({ initial: false }),
      stages: new fields.ArrayField(new fields.SchemaField({
        goal: text(), deck: text(), modifier: integer(0)
      }))
    };
  }
}
