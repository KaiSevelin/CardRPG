/**
 * Formulas, the shadow price, rituals, transformations and the small gods.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

import { ritualRecipes } from "./ritual-recipes.mjs";

/* -------------------------------------------- */
/*  Transformations                             */
/* -------------------------------------------- */

/**
 * **A transformation is a set of cards added and a set of your own taken away.**
 *
 * Two halves, and the second is the one that makes it a transformation rather than a bonus. A form
 * that only ADDS is a costume: you become a bird and keep your sword. So each one names what it
 * gives and what it takes, and a `shape` step names the transformation.
 *
 * **`grants`** is content by name -- items and features become slates on the actor, cards are dealt
 * into the action deck -- and every name is checked against the tables, because a form that grants
 * a card nobody wrote is a form that silently gives nothing.
 *
 * **What it COSTS is on the card**, in the `shape` step's own `quarantine` -- a filter of the
 * player's items, features and cards that go out of play while the form is worn. It lives there
 * rather than here because that is where it can be edited: `content.mjs` is a source file and
 * nothing in Foundry writes to it.
 *
 * What is quarantined is **taken off the actor and kept**, not flagged. More than ten places read a
 * slate, and a flag would have to be respected by all of them.
 */
export const TRANSFORMATIONS = [
  {
    /**
     * **[PLACEHOLDER]** One transformation, so the mechanism is exercised by content as well as
     * declared. The Doomfly is in the roster and it flies, which is the clearest thing a borrowed
     * body can be worth; replace it freely.
     *
     * `Nip` is what you have instead of hands. **What it costs is on the card**, not here: the
     * quarantine is a field on the `shape` step so that a GM can tick it, and so that a greater
     * version of the same borrowed body can be gentler about what you drop.
     */
    name: "Doomfly",
    blurb: "Four wings and a mouth.",
    grants: { items: ["Nip"], features: [], cards: [] }
  }
];

/* -------------------------------------------- */
/*  Minor gods                                  */
/* -------------------------------------------- */

/**
 * **The eight minor gods the world names.**
 *
 * **[CHANGED 2026-11-21] Nothing in the content conjures one any more.** This said *what a
 * conjuration may call by name*, and it was true while Spiritualism's two bargains put a god
 * on the board. They do not: the greater one imbues its caster and the lesser one has a god
 * act from wherever it is, because *all summoning of demons and the like is done through
 * rituals* and calling one of the hundred is that kind of work. These stay because they are
 * the roster's top end and a GM places them the way they place a dragon -- and because the
 * resolver's by-name path is still what a creature's `summon` capability reaches.
 *
 * Firma.md is unusually specific about these and the specificity is the point: *unlike the other
 * gods, the minor gods demonstrably exist* -- a hundred or so nature spirits and beings forced into
 * isolated places and underground by Athor's conquest. They *grant no miracles, but they are the
 * basis of the Spiritualism school*, so a spell that calls one is not a prayer. It is a
 * negotiation with somebody who is actually there.
 *
 * Eight of a hundred or so, which is what the document gives. The rest are absent because the
 * document does not name them, and `name: ""` on a conjuration already means *the GM decides*.
 *
 * Fahlas appears twice in the world and deliberately so: he is the necromancer king of Saag et
 * Haar who *has lived 400 years and become a minor god*, which makes him the one entry here that
 * a party might also meet as a ruler.
 */
/*
 * **Each god's pact: what it lends and what it takes.**  **[RULED 2026-12-13]**
 *
 * *The Great Bargain* names one of these, and the god lends its own bonus for the three rounds of
 * Imbued; when the loan ends, the god takes its price and the engine collects it (`collectPact`,
 * resolve.mjs). The two +4s pay with a card that stays in your deck; the +3s pay with a few bad
 * rounds. Fahlas takes 4 Health rather than 5 because five at once is a Wound (core-rules 8), and
 * a Wound is the Troll King's price, not his.
 *
 * `takes` is one of: `{ condition, duration }`, `{ taint: "body" | "mind" }`, `{ wound: true }`
 * or `{ health }`, which is lost ignoring armour. `price` is the same thing in words.
 */
export const MINOR_GODS = [
  { name: "The Winter Lady", note: "the Silent are her cult",
    lends: { verb: "cast", value: 3 }, takes: { condition: "silenced", duration: 2 },
    price: "your voice: Silenced for 2 rounds" },
  { name: "Queen of the Dark", note: "",
    lends: { verb: "strike", value: 3 }, takes: { taint: "mind" },
    price: "a little of the dark: 1 mind Taint" },
  { name: "The Troll King", note: "essentially all trolls follow him",
    lends: { verb: "strike", value: 4 }, takes: { wound: true },
    price: "flesh: 1 Wound" },
  { name: "Baal Fagor", note: "the Soot Club try to summon him",
    lends: { verb: "cast", value: 4 }, takes: { taint: "body" },
    price: "his due: 1 body Taint" },
  { name: "The Land Jelly", note: "the Dancers use drugs to speak with it",
    lends: { verb: "cast", value: 3 }, takes: { condition: "dazed", duration: 2 },
    price: "your wits for a while: Dazed for 2 rounds" },
  { name: "The Cat God", note: "",
    lends: { verb: "strike", value: 3 }, takes: { condition: "slowed", duration: 2 },
    price: "its own time: Slowed for 2 rounds" },
  { name: "Fahlas", note: "the necromancer king of Saag et Haar, 400 years old",
    lends: { verb: "cast", value: 3 }, takes: { health: 4 },
    price: "some of your life: 4 Health, ignoring armour" },
  { name: "Mother Longhand", note: "",
    lends: { verb: "strike", value: 3 }, takes: { condition: "grappled", duration: 1 },
    price: "her hands do not let go at once: Grappled for 1 round" }
];

/* -------------------------------------------- */
/*  Slates                                      */
/* -------------------------------------------- */



// The physical recipe and the prepared challenge use the same edition.
// Inventory value and injury category belong to the item.
const printedRecipes = ritualRecipes((goal, deck, modifier=0)=>({goal, deck, modifier}));
export const RITUALS = [
  ["Regrowth", "maiming", 900],
  ["Quieting", "breaking", 450],
  ["Unbinding", "curse", 1200],
  ["Mending", "wounds", 120],
  ["Quiet Night", "lasting", 200],
  ["Unknotting", "held", 250],
  ["Cleansing", "corruption", 300]
].map(([name,ritual,value])=>{
  const {stages,allowed,notes,consequence}=printedRecipes.find(r=>r.name===name);
  const steps=stages.map(s=>"<li>"+s.goal+" · "+s.deck+(s.modifier ? " +"+s.modifier : "")+"</li>").join("");
  return {name:"Recipe: "+name,ritual,slot:"pack",weight:1,value,kind:"Recipe",
    text:notes+" "+stages.length+" "+(stages.length===1?"stage":"stages")+" · Failures allowed "+allowed+".",
    description:"<ol>"+steps+"</ol><p>"+consequence+"</p>"};
});

/* -------------------------------------------- */
/*  Formulas                                    */
/* -------------------------------------------- */

/**
 * The Elemental formulas share their setups with ammunition, consumables, and allies.
 */
export const FORMULAS = [
  {
    name: "Rain", strength: 2, kind: "formula", source: "Elemental Magic", element: "water",
    description: "<p>A squall out of nothing, over three squares, and the water does not care who "
      + "it lands on. It is not an attack and nothing resists it.</p>",
    // No verb: a step with a condition and no verb IS the condition, and an opening never saves.
    effect: {
      range: 4, area: 3, areaKind: "blast",
      condition: "wet", duration: 1,
      text: "no damage"
    }
  },
  {
    name: "Steam Veil", strength: 1, kind: "formula", source: "Elemental Magic", element: "water",
    description: "<p>Choose one figure within 3 squares. Apply Wet for one round. If it cancels "
      + "Burning, the target's square provides cover to anyone standing there until the start "
      + "of your next turn.</p>",
    effect: {
      range: 3, condition: "wet", duration: 1,
      ground: { shape: "underfoot", effects: ["cover"], onCancel: "burning" }
    }
  },
  {
    name: "Lightning", strength: 2, kind: "formula", source: "Elemental Magic", element: "air",
    description: "<p>Reads a Wet target two ways at once: harder to shrug off, and it hurts more. "
      + "Against a dry one it is still a Cast that tries to stun, which is the point &mdash; the "
      + "opening sharpens the card, it does not switch it on.</p>",
    effect: {
      verb: "cast", range: 4,
      condition: "stunned", duration: 1, resist: "lore", dc: 7, saves: { lore: 5, presence: 6 },
      /* The jolt that rocked them without locking them. Off Balance rather than Wet -- the card
       * READS Wet, and a bolt of lightning does not leave water behind. See Taunt for why a
       * Partial pays an opening at all. */
      lesser: "offBalance",
      when: { needs: "wet", mod: 4, dc: 9 }
    }
  },
  {
    name: "Frost", strength: 1, kind: "formula", source: "Elemental Magic", element: "water",
    description: "<p>Freeze one target for a round. Apply Frozen 1, or Frozen 2 if the target is "
      + "already Frozen. Save with Agility 3 or Shadow 4. If Wet, use Agility 7 or Shadow 8. A Partial leaves them Wet.</p>",
    effect: {
      range: 3,
      condition: "frozen", intensity: 1, duration: 1, resist: "agility", dc: 5, saves: { agility: 3, shadow: 4 },
      lesser: "wet",
      when: { needs: "wet", dc: 9 },
      doubleWhen: "frozen"
    }
  },
  {
    name: "Gust", strength: 1, kind: "formula", source: "Elemental Magic", element: "air",
    description: "<p>On a hit, push the target one square. A Frozen target slides two squares. "
      + "The cast deals no damage.</p>",
    effect: { verb: "cast", range: 3, noDamage: true, shove: 1, doubleWhen: "frozen" }
  },
  {
    name: "Scorch", strength: 1, kind: "formula", source: "Elemental Magic", element: "fire",
    description: "<p>Apply Burning 1 for one round, or Burning 2 if the target is "
      + "already Burning. Wet and Frozen cancel the new Burning.</p>",
    effect: { verb: "cast", range: 4, condition: "burning", intensity: 1, duration: 1, doubleWhen: "burning",
      resist: "agility", dc: 5, saves: { agility: 3, shadow: 4 } }
  },
  {
    name: "Smoke in the Lungs", strength: 1, kind: "formula", source: "Elemental Magic", element: "fire",
    description: "<p>One target within 3 squares makes a save with Might 3 or Agility 4, rising to Might 5 or Agility 6 if already Burning. "
      + "On a failure, it is Dazed for one round and loses its secondary.</p>",
    effect: {
      range: 3, condition: "dazed", duration: 1, resist: "might", dc: 5, saves: { might: 3, agility: 4 },
      when: { needs: "burning", dc: 7 }
    }
  }
];

/* -------------------------------------------- */
/*  Encounters                                  */
/* -------------------------------------------- */

/**
 * Measured against one starter Warrior, so these are a tuning yardstick rather than a party
 * difficulty table. A mixed group is a tier harder than a uniform one of the same size.
 */
/**
 * Shadow Magic puts a Wild in the caster's Fate deck for each cast.
 * Step Through leaves the choice of a shadowed square to the table.
 */
export const SHADOW_FORMULAS = [
  {
    name: "Step Through", strength: 2, kind: "formula", source: "Shadow Magic",
    wilds: 1,
    needs: [],
    description: "<p>You are in the shadow, and then you are in another one. Every reach into the "
      + "dark leaves something of the dark in you: a <strong>Wild</strong> card joins your fate "
      + "deck, and it does not leave until you have slept.</p>",
    effect: { text: "teleport to any shadowed square you can see" }
  },
  {
    name: "Trade Places", strength: 2, kind: "formula", source: "Shadow Magic", wilds: 1,
    needs: [],
    description: "<p>Choose one visible figure within 4 squares on your level. Swap positions "
      + "with a willing ally. An enemy swaps only on a failed save with Might 3 or Agility 4, raised to Might 5 or Agility 6 while "
      + "Marked. Both figures must fit and either figure's Immovable prevents the swap. Each "
      + "arrival can spring a trap. Casting adds one Wild to your Fate deck until you sleep.</p>",
    effect: { verb: "swapPlaces", range: 4, resist: "might", dc: 5, saves: { might: 3, agility: 4 }, when: { needs: "marked", dc: 7 } }
  }
];
