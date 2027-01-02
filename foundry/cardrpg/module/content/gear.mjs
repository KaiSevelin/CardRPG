/**
 * What anybody carries: player gear, the forged counterfeits of it, what an NPC is
 * issued, and the weapons a creature is born with.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

import { verb } from "./helpers.mjs";

/** Player gear. Weight in whole kilograms, value in gold. */
export const ITEMS = [
  { name: "Lesser Vessel", slot: "pack", weight: 1, value: 100, kind: "Vessel", vessel: 1,
    blurb: "A small bronze casket with a single seal." },
  { name: "Greater Vessel", slot: "pack", weight: 1, value: 350, kind: "Vessel", vessel: 2,
    blurb: "A silvered mirror bound by a double braid." },
  { name: "Exalted Vessel", slot: "pack", weight: 1, value: 1000, kind: "Vessel", vessel: 3,
    blurb: "An ornate brass lamp closed with three wax seals." },
  {
    name: "Longsword", ammo: "blade", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 15, kind: "Weapon",
    blurb: "A plain cruciform blade, kept sharp.",
    verbs: { strike: verb(3), defend: verb(1) }
  },
  {
    /* [RULED 2026-12-27] A brace: one of several, so a throw leaves the rest in hand. */
    name: "Dagger", ammo: "blade", slot: "hands", fits: ["belt"], hands: 1, tags: ["light", "melee", "thrown", "brace"],
    weight: 0, value: 2, kind: "Weapon",
    blurb: "Short, quick, and easy to hide.",
    verbs: { strike: verb(2, { range: 3, text: "adjacent, or range 3 thrown" }) }
  },
  {
    name: "Shortbow", ammo: "bow", slot: "hands", fits: ["back"], hands: 2, tags: ["ranged", "medium"],
    weight: 1, value: 25, kind: "Weapon",
    blurb: "Horn and sinew, strung short for close country.",
    verbs: { strike: verb(2, { range: 6 }) }
  },
  {
    name: "Staff of Healing", slot: "hands", fits: ["back"], hands: 2, tags: ["arcane", "melee", "medium"],
    /* [RULED 2026-12-29] Priced: a Heal 3 as often as you draw a Cast half was free. */
    weight: 2, value: 350, kind: "Implement", group: "make",
    blurb: "Pale wood, warm to the touch.",
    verbs: { strike: verb(1), cast: verb(3, { range: 2, text: "Heal 3" }), defend: verb(1) }
  },
  {
    name: "Fire Wand", slot: "hands", fits: ["belt"], hands: 1, tags: ["arcane"],
    weight: 0, value: 300, kind: "Implement", group: "make",
    blurb: "Blackened at the tip, and warm even unused.",
    // Blast hits everyone in the area, allies included. It is the default and the cheap one.
    verbs: { cast: verb(2, { range: 4, area: 1, areaKind: "blast" }) }
  },
  {
    name: "Wooden Shield", slot: "hands", fits: ["back"], hands: 1, tags: ["shield", "medium"],
    weight: 3, value: 10, kind: "Shield",
    blurb: "Banded oak, scarred across the face.",
    verbs: { strike: verb(1), defend: verb(2) }
  },
  {
    /* [RULED 2026-12-28] Body armour has a class, as a weapon does: light, medium or heavy, the
     * same three tags. Heavy is the class that blocks Sidestep; light is what the Eternal Spirit
     * allows. A helm has no class: the class is the body's. */
    name: "Leather Armour", slot: "body", tags: ["armor", "light"],
    weight: 5, value: 20, armor: 1, kind: "Armour",
    blurb: "Boiled and riveted, and it still smells of the tannery."
  },
  {
    name: "Healing Potion", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 50, consumed: true, kind: "Consumable",
    blurb: "Thick, red, and tastes of iron.",
    verbs: { use: verb(4, { text: "Heal 4, then discard the item" }) }
  },
  {
    name: "Smoke Bomb", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 40, consumed: true, kind: "Consumable",
    blurb: "A waxed clay ball, heavier than it looks.",
    verbs: { use: verb(null, { text: "You become Invisible (1)" }) },
    /* **`targets: "self"` and not the default**, because the default is whoever the player had
     * selected -- and a smoke bomb thrown at your feet is the only thing this item is. */
    triggers: [{ at: "use",
      step: { condition: "invisible", duration: 1, targets: "self" } }]
  },
  /* ---- melee, one per speciality the world document names ------------------
   * worldinfo/Firma.md's "Specialization -- Way of Strength" chapter lists fifteen weapon
   * specialities as empty headings. The list is derived from that rather than invented, which is
   * the same discipline the magic schools' prices got (rules/equipment.md 2).
   */
  {
    name: "Arming Sword", ammo: "blade", slot: "hands", fits: ["back"], hands: 1, tags: ["melee", "medium"],
    weight: 1, value: 12, kind: "Weapon",
    blurb: "A plain single-handed blade. Every town has a smith who makes them.",
    verbs: { strike: verb(3), defend: verb(1) }
  },
  {
    name: "Greatsword", ammo: "blade", slot: "hands", hands: 2, tags: ["heavy", "melee"],
    weight: 3, value: 40, kind: "Weapon",
    blurb: "Four feet of edge. Both hands, and nothing held back.",
    verbs: { strike: verb(5) }
  },
  {
    name: "Great Axe", ammo: "blade", slot: "hands", hands: 2, tags: ["heavy", "melee"],
    weight: 4, value: 30, kind: "Weapon",
    blurb: "Cheaper than a greatsword and it does not care.",
    verbs: { strike: verb(5) }
  },
  {
    name: "Mace", slot: "hands", fits: ["belt"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 10, kind: "Weapon",
    blurb: "Flanged. It does not cut, which is the point against a man in mail.",
    verbs: { strike: verb(3, { ignores: 1, text: "ignores 1 armour" }) }
  },
  {
    name: "Warhammer", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 3, value: 25, kind: "Weapon",
    blurb: "A beak on one side for the plate and a hammer on the other for the man in it.",
    /* [RULED 2026-12-29] Strike 3 that goes through 2: a pick for plate, not a one-handed
     * Strike 4 for 25 g that outclassed the Fine Longsword. */
    verbs: { strike: verb(3, { ignores: 2, text: "ignores 2 armour" }) }
  },
  {
    name: "Spear", ammo: "blade", slot: "hands", fits: ["back"], hands: 1, tags: ["melee", "thrown", "medium"],
    weight: 2, value: 8, kind: "Weapon",
    blurb: "The cheapest thing that keeps a man at arm's length.",
    verbs: { strike: verb(3, { range: 3, text: "adjacent, or range 3 thrown" }) }
  },
  {
    name: "Halberd", ammo: "blade", slot: "hands", hands: 2, tags: ["heavy", "melee"],
    weight: 3, value: 35, kind: "Weapon",
    blurb: "Axe, spike and hook on a six-foot shaft. Reaches over the man in front of you.",
    verbs: { strike: verb(4, { reach: 2, text: "reach 2" }) }
  },
  {
    name: "Pike", ammo: "blade", slot: "hands", hands: 2, tags: ["heavy", "melee"],
    weight: 4, value: 20, kind: "Weapon",
    // Useless adjacent is the price of reach 3: a pikeman wants somebody in front of them, which
    // is the whole of a formation.
    blurb: "Eighteen feet. Magnificent in a line and worthless on your own.",
    verbs: { strike: verb(3, { reach: 3, reachMin: 2, text: "reach 3; useless adjacent" }) }
  },
  {
    /* **[RULED 2026-12-13]** `mounted`: from the saddle or not at all (mounts.mjs). */
    name: "Lance", ammo: "blade", slot: "hands", hands: 1, tags: ["heavy", "melee", "mounted"],
    weight: 3, value: 30, kind: "Weapon",
    blurb: "A couched lance is a horse's weight arriving at one point. Needs the horse.",
    verbs: { strike: verb(5, { text: "needs a mount" }) }
  },
  {
    /* [RULED 2026-12-27] Medium, as the Spear is: one hand, 2 kg, Strike 3. It was Heavy here and
     * untagged in equipment.md, and a weight tag is what an extended group reads. */
    name: "Trident", ammo: "blade", slot: "hands", fits: ["back"], hands: 1, tags: ["melee", "medium"],
    weight: 2, value: 18, kind: "Weapon",
    blurb: "Arena work. The crowd likes the shape of it.",
    verbs: { strike: verb(3, { reach: 2, text: "reach 2" }) }
  },
  {
    name: "Net", slot: "hands", fits: ["belt"], hands: 1, tags: ["light", "thrown"],
    weight: 1, value: 5, kind: "Weapon",
    blurb: "Weighted at the edges. The other half of a trident.",
    /* [RULED 2026-12-27] What it prints is what it does: the hit grapples, as a Net Bolt's does. */
    triggers: [{ at: "hit",
      step: { condition: "grappled", duration: 1, saves: { might: 3, agility: 4 } } }],
    verbs: { strike: verb(0, { range: 3, text: "Grappled (1) (save with Might 3 or Agility 4)" }) }
  },
  {
    /* [RULED 2026-12-27] The Light weapon with a Defend line, so *Two Blades* has a Parry to read:
     * a sword and this parry with both. Weaker than a Dagger in the Strike, and not thrown. */
    name: "Parrying Dagger", ammo: "blade", slot: "hands", fits: ["belt"], hands: 1, tags: ["light", "melee"],
    weight: 0, value: 8, kind: "Weapon",
    blurb: "A long guard and a notched spine, made to catch a blade rather than find a gap.",
    verbs: { strike: verb(1), defend: verb(1) }
  },

  /* ---- bows and crossbows ---- */
  {
    name: "Longbow", ammo: "bow", slot: "hands", fits: ["back"], hands: 2, tags: ["heavy", "ranged"],
    weight: 2, value: 50, kind: "Weapon",
    // The longbow's whole argument against a crossbow that hits harder: it fires every turn.
    blurb: "A yew stave taller than the archer. No reload -- that is what you are buying.",
    verbs: { strike: verb(3, { range: 10 }) }
  },
  {
    name: "Crossbow", reload: true, ammo: "crossbow", slot: "hands", fits: ["back"], hands: 2, tags: ["ranged", "medium"],
    weight: 3, value: 60, kind: "Weapon",
    blurb: "Anyone can be taught one in a week, which is why lords dislike them.",
    verbs: { strike: verb(4, { ignores: 1, range: 8, text: "ignores 1 armour; Ready to reload" }) }
  },
  {
    name: "Heavy Crossbow", reload: true, ammo: "crossbow", slot: "hands", hands: 2, tags: ["heavy", "ranged"],
    weight: 5, value: 120, kind: "Weapon",
    blurb: "Cranked with a windlass. It goes through mail and the man inside it.",
    verbs: { strike: verb(5, { ignores: 1, range: 10, text: "ignores 1 armour; Ready to reload" }) }
  },

  /* ---- firearms: matchlocks, and the reason plate stopped being worth its weight ---- */
  {
    name: "Matchlock Pistol", reload: true, ammo: "firearm", slot: "hands", fits: ["belt"], hands: 1, tags: ["ranged", "medium", "firearm"],
    weight: 1, value: 70, kind: "Weapon",
    blurb: "One hand, so it goes beside a sword. A brace of them is two shots before a reload.",
    verbs: { strike: verb(3, { ignores: 2, range: 4, text: "ignores 2 armour; Ready to reload" }) }
  },
  {
    name: "Arquebus", reload: true, ammo: "firearm", slot: "hands", fits: ["back"], hands: 2, tags: ["heavy", "ranged", "firearm"],
    weight: 4, value: 90, kind: "Weapon",
    blurb: "Loud, slow, and it does not care what you are wearing.",
    verbs: { strike: verb(5, { ignores: 2, range: 8, text: "ignores 2 armour; Ready to reload" }) }
  },
  {
    name: "Matchlock Musket", reload: true, ammo: "firearm", slot: "hands", hands: 2, tags: ["heavy", "ranged", "firearm"],
    weight: 5, value: 150, kind: "Weapon",
    blurb: "A rest to fire it from and a minute to load it. Worth both.",
    verbs: { strike: verb(6, { ignores: 2, range: 12, text: "ignores 2 armour; Ready to reload" }) }
  },
  /*
   * **The Culverin: a position you take, not a thing you carry.**  **[BUILT 2026-12-29]**
   * equipment.md 4 priced it and nothing built it. `emplaced` keeps its 180 kg off your carry,
   * because it stands on the field rather than on you, and holds your Move at 0 while it is in
   * your hands. Two Readies to reload (`reloadReadies`), and its Blast does not care whose side
   * you are on.
   */
  {
    name: "Culverin", reload: true, reloadReadies: 2, emplaced: true, ammo: "firearm",
    slot: "hands", hands: 2, tags: ["heavy", "ranged", "firearm"],
    weight: 180, value: 900, kind: "Weapon",
    blurb: "A long bronze gun on a wheeled carriage, set where it can see the whole field.",
    text: "Emplaced: it does not count toward your carry, and your Move is 0 while it is in your hands. "
      + "Two Readies to reload.",
    verbs: { strike: verb(6, { ignores: 2, range: 16, area: 2, areaKind: "blast",
      text: "Blast 2, ignores 2 armour; two Readies to reload" }) }
  },

  /* ---- armour: four rungs, bought with kilograms, because armour is a cliff edge ----
   * [RULED 2026-12-29] Split into armour, always on, and Block against the first attack of each
   * round (`armorBlock`), so the first blow meets all of the plate and the rest meet less. */
  {
    name: "Mail Shirt", slot: "body", tags: ["armor", "medium"],
    weight: 9, value: 70, kind: "Armour", armor: 1, armorBlock: 1,
    blurb: "Riveted rings to the hip. The soldier's compromise for eight hundred years."
  },
  {
    name: "Brigandine", slot: "body", tags: ["armor", "heavy"],
    weight: 12, value: 140, kind: "Armour", armor: 2, armorBlock: 1,
    blurb: "Plates riveted between canvas. Heavy enough that you stop dodging.",
    blocksReactions: ["sidestep"],
    text: "Blocks Sidestep reactions."
  },
  {
    name: "Plate", slot: "body", tags: ["armor", "heavy"],
    weight: 20, value: 400, kind: "Armour", armor: 2, armorBlock: 2,
    // Half a 40 kg allowance: Plate is a bet that nothing will out-range you. [2026-12-28] The
    // blurb says it without the number, which Packhorse or a world's carry limit makes false.
    blurb: "Steel from the neck to the knee, and nothing short of a ball goes through it.",
    blocksReactions: ["sidestep"],
    text: "Blocks Sidestep reactions."
  },
  {
    name: "Buckler", slot: "hands", fits: ["belt"], hands: 1, tags: ["shield", "light"],
    weight: 1, value: 6, kind: "Shield",
    blurb: "A fist-sized iron plate. Better than the hand behind it.",
    verbs: { defend: verb(1) }
  },
  {
    name: "Kite Shield", slot: "hands", fits: ["back"], hands: 1, tags: ["shield", "medium"],
    weight: 4, value: 24, kind: "Shield",
    blurb: "Long enough to cover the leg a horseman cannot move.",
    verbs: { defend: verb(2, { text: "Defend 3 against Ranged" }) }
  },
  {
    name: "Tower Shield", slot: "hands", hands: 1, tags: ["shield", "heavy"],
    weight: 8, value: 45, kind: "Shield",
    blurb: "A wall for a man who has decided not to go anywhere.",
    verbs: { defend: verb(3, { text: "your Move is halved while it is in hand" }) }
  },
  {
    name: "Light Helm", slot: "head", tags: ["armor"],
    weight: 1, value: 15, kind: "Armour", armor: 1,
    blurb: "An open kettle. You can still hear and still see."
  },
  {
    name: "Great Helm", slot: "head", tags: ["armor", "heavy"],
    /* [RULED 2026-12-29] Armour 2, so the weight and the deaf ear buy something over a Light Helm. */
    weight: 3, value: 40, kind: "Armour", armor: 2,
    blurb: "Safe, and you cannot hear a thing through it.",
    approachDrawback: "wits", text: "Disadvantage on Wits checks and saves while worn."
  },

  /* ---- the five worn slots that had no item in them at all ---- */
  {
    name: "Travelling Cloak", slot: "cloak", weight: 2, value: 8, kind: "Tool", group: "tool",
    blurb: "Oiled wool. The difference between a wet night and an unbearable one.",
    bonus: { approach: "shadow", value: 1, situation: "outdoors, and you stay dry" }
  },
  {
    name: "Fine Clothes", slot: "body", weight: 2, value: 30, kind: "Station", group: "station",
    blurb: "Cut well enough that nobody asks who you are.",
    bonus: { approach: "presence", value: 1, situation: "nobles and merchants" }
  },
  {
    name: "Signet Ring", slot: "fingers", weight: 0, value: 60, kind: "Station", group: "station",
    blurb: "A house, a seal, and somebody who will answer for you.",
    bonus: { approach: "presence", value: 1, situation: "where your house is known" }
  },
  {
    name: "Pilgrim's Token", slot: "neck", weight: 0, value: 3, kind: "Power", group: "power",
    blurb: "Tin, stamped at a shrine. Worth nothing and proof of everything.",
    bonus: { approach: "lore", value: 1, situation: "matters of one named faith" }
  },
  {
    name: "Marching Boots", slot: "feet", weight: 1, value: 12, kind: "Make", group: "make",
    blurb: "Nailed soles. Rubble and mud stop being a decision.",
    text: "Difficult ground costs you no more than open ground."
  },

  /* ---- tools: the eight documented since the first draft, plus two ----------
   * None of these existed in the system, and the reason was the schema rather than neglect: the
   * item bonus field was combat-verb shaped only, so "Shadow +2 on locks" could not be written
   * down. They carry the only examples of the Tool, Station and Power bonus groups (core-rules 5).
   */
  {
    name: "Lockpicks", slot: "belt", weight: 0, value: 25, kind: "Tool", group: "tool",
    blurb: "A roll of picks and a torsion wrench, in oiled cloth.",
    /* [RULED 2026-12-27] Agility, the approach the lock challenges ask for; Shadow almost never was. */
    bonus: { approach: "agility", value: 1,
      situation: "locks and mechanisms" }
  },
  /* **[RULED 2026-12-13] The two crafts' tools**, handed over with the training by *The Forge*
   * and *The Setting* (nodes.mjs), because a training that reaches no tool changes no number. */
  {
    name: "Smith's Tools", slot: "pack", weight: 8, value: 30, kind: "Tool", group: "tool",
    blurb: "Hammers, tongs, files and a travelling anvil block. The forge is wherever you find one.",
    bonus: { approach: "might", value: 1, situation: "smith-work" }
  },
  {
    name: "Jeweller's Loupe", slot: "belt", weight: 0, value: 40, kind: "Tool", group: "tool",
    blurb: "A glass, a set of fine pliers and a burnisher, in a case the size of a hand.",
    bonus: { approach: "wits", value: 1, situation: "jewellery and settings" }
  },
  {
    name: "Climbing Rope", slot: "pack", weight: 3, value: 5, kind: "Tool", group: "tool",
    blurb: "Fifty feet of hemp. Nobody falls alone.",
    bonus: { approach: "might", value: 1, situation: "climbing" }
  },
  {
    name: "Healer's Kit", slot: "pack", weight: 2, value: 20, kind: "Tool", group: "tool",
    blurb: "Needle, gut, lint and spirit.",
    bonus: { approach: "lore", value: 1,
      situation: "treat one Wound with Lore 4 or Agility 4, once per patient between long rests; adds one to either while treating" }
  },
  {
    name: "Repair Kit", slot: "pack", weight: 3, value: 30, kind: "Tool", group: "tool",
    blurb: "Files, rivets, pitch and wire. What acid leaves behind is work, not loss.",
    /* The flat *overnight it clears 1 Corrode* went with downtime (core-rules 8, 2026-11-09).
     * A repair is an action and a check now, so what this kit is for is the check: `situation` is
     * what the item list prints beside it. [RULED 2026-12-25] A repair widens it to Wits (REPAIR). */
    bonus: { approach: "lore", value: 1,
      situation: "repairs; adds one to Lore or Wits while repairing" }
  },
  {
    name: "Hunting Traps", slot: "pack", weight: 4, value: 15, kind: "Tool", group: "tool",
    blurb: "Jaws and a stake. Patience, mostly.",
    bonus: { approach: "wits", value: 1,
      situation: "tracking and trapping animals" }
  },
  {
    name: "Lantern", slot: "hands", hands: 1, weight: 2, value: 5, kind: "Tool", group: "tool",
    lightRadius: 4,
    // Shadowed squares are now defined (core-rules 11) and a whole school reads them, so a lantern
    // is an answer to a Shadow mage -- which a 5-gold item should not be by accident.
    blurb: "Horn panes and a tallow dip. The squares it lights are not shadowed.",
    bonus: { approach: "wits", value: 1, situation: "anything you need to see in the dark" }
  },
  {
    name: "The Kit", slot: "pack", weight: 3, value: 0, kind: "Tool", group: "tool",
    blurb: "A burglar's whole trade in a roll of canvas, and they never put it down.",
    bonus: { approach: "shadow", value: 2,
      situation: "overcoming physical obstacles" }
  },
  {
    name: "Holy Symbol", slot: "hands", hands: 1, weight: 0, value: 10, kind: "Power", group: "power",
    blurb: "Whose, and how openly, is the only question that matters in Firma.",
    bonus: { approach: "lore", value: 1, situation: "religion and undead" }
  },
  {
    name: "Gaming Set", slot: "pack", weight: 1, value: 5, kind: "Station", group: "station",
    blurb: "Dice, a board and a cup. Soldiers will tell a stranger anything over it.",
    bonus: { approach: "presence", value: 1,
      situation: "soldiers, taverns, gamblers" }
  },
  {
    name: "Smith's Hammer", slot: "pack", weight: 2, value: 18, kind: "Tool", group: "tool",
    blurb: "A cross-pein and a sense of what metal wants.",
    bonus: { approach: "lore", value: 1,
      situation: "metalwork" }
  },

  /* ---- two things that lend you something while you wear them --------------
   * The first items in the catalogue that hand over a **document** rather than a number, which is
   * the whole of why `triggers.mjs` exists: `grants` is five integers summed on every read with
   * nothing to create, and a feature is an Item embedded in the Actor that has to be made once and
   * given back.
   *
   * **Two entries because there are two shapes**, and the second is the awkward one. A ring lends a
   * feature, which has no slot and cannot collide with anything. A sword lends an **item** and puts
   * it on, which has to argue with a slot that may already be full -- so `onFull` is the entry's
   * own, and this is the one piece of content that says `displace`: a crown that calls itself onto
   * your head should take the hat off, and the hat goes back to being carried rather than being
   * destroyed.
   *
   * **Both are priced as wonders and both carry a bonus group for one reason only**: equipment.md
   * 10 counts a findable item as one with a group, and a magic ring belongs in the loot tiers. The
   * ring's own bonus is nothing -- what it lends carries the +1, in *Strong*'s own `body` group,
   * which is also what stops a ring and a level-up stacking.
   */
  {
    name: "Ring of the Ox", slot: "fingers", weight: 0, value: 900,
    kind: "Wonder", group: "wonder",
    blurb: "Black iron, far too heavy for its size, and warm.",
    text: "While worn, you are Strong. If you are already Strong it lends nothing, and takes "
      + "nothing when it comes off.",
    triggers: [{ at: "equip", give: { name: "Strong", kind: "feature" } }]
  },
  {
    name: "Sword of the Crowned", slot: "hands", hands: 1, weight: 3, value: 2000,
    kind: "Wonder", group: "wonder", tags: ["melee", "medium"],
    blurb: "A plain soldier's sword. Somebody has filed a notch into the pommel for a stone that "
      + "is not there.",
    verbs: { strike: { value: 4 } },
    text: "Equip it and the Crown of the Quiet Mind is on your head, displacing whatever was "
      + "there. Sheathe the sword and the crown goes with it.",
    triggers: [{
      at: "equip",
      give: { name: "Crown of the Quiet Mind", kind: "item", equip: true, onFull: "displace" }
    }]
  },

  /* ---- one artifact with things asleep in it -------------------------------
   * **The first item in the catalogue that is written to be revealed in pieces.** A relic, because
   * that is the tier equipment.md 10 keeps for the things that are not loot: it arrives once, the
   * table remembers it, and its price is an obligation rather than a number.
   *
   * **Both powers arrive asleep and both are prose**, which is the division this feature is built
   * on: what a power *does* is the GM's to adjudicate, the same way a ward's protection and a
   * relic's obligation are, and what the engine owns is **who can see it and when**. A player
   * reading this sheet sees a sword, a printed rule and an obligation; the two named things under
   * it are the GM's until the GM says otherwise, and saying so posts to chat.
   *
   * Written as two rather than one because *one hidden power* is a surprise and **two is a
   * mechanism**: the second tells the table that the first was not the end of it, which is the
   * whole reason an artifact is more interesting than a wonder.
   */
  {
    name: "The Sword of Saag et Haar", slot: "hands", hands: 1, weight: 3, value: 4200,
    kind: "Relic", group: "wonder", tags: ["melee", "medium"],
    identified: false, unidentifiedName: "a sword with four hundred years of notches",
    blurb: "The notches are not kills. Somebody has been counting something else.",
    verbs: { strike: verb(4) },
    text: "Strike 4. Obligation: the necromancer king knows where it is, and has always known.",
    triggers: [
      { at: "equip", hidden: true, name: "The Second Name",
        text: "It answers to a name nobody living has said aloud." },
      { at: "equip", hidden: true, name: "What the Notches Count",
        text: "Four hundred years of them, and the count is not finished." }
    ]
  },

  {
    /*
     * **A relic with one secret that is prose and one that is a rule**, which is the whole point
     * of folding powers onto the trigger list: *The Second Name* on the Saag sword is a sentence
     * because a sentence was all a power could be. This one has both kinds, so the difference is
     * visible in the content rather than argued in a comment.
     *
     * **Asleep, and the mechanical one is the second to wake.** Cursed has no duration and is
     * lifted rather than waited out (conditions.md), so a blade handing it out is a serious thing
     * -- which is why it is a relic with an obligation rather than a wonder with a price, and why
     * the row is once a fight. A party that wakes it has been given something to be careful with.
     */
    name: "The Mourning Blade", slot: "hands", hands: 1, weight: 2, value: 3600,
    kind: "Relic", group: "wonder", tags: ["melee", "medium"], ammo: "blade",
    identified: false, unidentifiedName: "a black-hilted sword, very plain",
    blurb: "Somebody carried this at a funeral and did not put it down afterwards.",
    verbs: { strike: verb(3), defend: verb(1) },
    text: "Strike 3, Defend 1. Obligation: it is owed a death it has not had, and it is patient.",
    triggers: [
      { at: "equip", hidden: true, name: "Who It Was For",
        text: "It was made for one funeral and attends every other. The GM knows whose." },
      { at: "hit", hidden: true, name: "The Second Mourning",
        text: "It asks for the death it is owed. Whoever it cuts is Cursed until somebody lifts "
          + "it. Once a fight -- it is patient, not greedy.",
        step: { condition: "cursed" }, charges: { max: 1, per: "combat" } }
    ]
  },

  {
    /*
     * **Wolf Peak is a monastery blasted into a live volcano**, held against the Horde partly by
     * *plumes of smoke that keep them from coming at it out of the air* (worldinfo). Its
     * priesthood of The Fire are tattooed, speak Perga, and are rarely met outside the enclave --
     * so a censer of theirs in somebody else's hands is already a story.
     *
     * **It is the first aura in the game that faces the other way.** The *Company Standard*
     * rallies the people standing with you; this one slows the people standing next to you, and
     * the engine had no far side to that branch until this asked for one.
     *
     * **A hand and a square, which is the whole price.** It costs a hand like the standard does,
     * and its reach is **1** -- so wearing it means being adjacent to the people it is working
     * on, which is the most dangerous place on the board. Slowed halves Move and does no damage
     * (conditions.md): this is control, and an aura that dealt damage every round to everything
     * beside you would be a different and much larger item.
     */
    name: "Wolf Peak Censer", slot: "hands", hands: 1, weight: 2, value: 800,
    kind: "Wonder", group: "wonder",
    blurb: "Pierced iron on a short chain, and the coals in it have never gone out.",
    text: "Every enemy within 1 is Slowed while you hold it.",
    /*
     * **The one aura that is a property of the object**, and the reason the field is still on the
     * item slate. Both standards lend a feature instead, because a standard makes its bearer a
     * rallying point and that is a fact about the man; the coals in this do not care who is holding
     * the chain. Putting it down stops the smoke through `slateCounts` -- *an item has to be
     * equipped* -- which is one clause rather than the two a lent feature needs.
     */
    aura: { condition: "slowed", targets: "enemiesInRange", range: 1 }
  },

  {
    /*
     * **The Soot Club try to summon Baal Fagor** (worldinfo), and this is what a failed attempt
     * leaves behind: something was in the mould that should not have been.
     *
     * **The first row at `turnStart`, and the last moment the step vocabulary can reach.** Nine
     * moments were wired and unwritten a week ago; `fightEnd` and `shortRest` are still empty and
     * will stay empty until a step can **heal** or **damage**, because that is what an item
     * answering either one always wants. `turnStart` had no such excuse.
     *
     * **It is the first cursed item whose curse the engine collects.** The six in equipment.md
     * 11.4 are prose a GM holds -- *you must Strike the nearest living creature*, *you may never
     * end your turn where you began it* -- and that is the right shape for most of them. This one
     * is a number taken out of your deck, so the engine can take it.
     *
     * **Once a fight and not once a turn**, which is the whole of the balance. One Taint per turn
     * is five in a long fight and nothing in the catalogue charges anything like it: *The Rotted
     * Edge* takes one a fight and *The Hungry Blade* one in the round it fails to kill. A counter
     * on the row makes *the first turn of each fight* sayable, which is where this belongs.
     */
    name: "Token of the Soot Club", slot: "neck", weight: 0, value: 0,
    kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "a lump of slag on a leather thong",
    blurb: "Cooled in a hurry. Whatever was in the mould left the shape of a hand in it.",
    text: "Might +1.",
    curse: "Baal Fagor takes his due: 1 Taint into your deck on your first turn of every fight. "
      + "Lifted by a Cleansing.",
    bonus: { approach: "might", value: 1 },
    triggers: [{ at: "turnStart", step: { verb: "tainting", param: 1 },
      charges: { max: 1, per: "combat" } }]
  },

  /* ---- six places in the lore that had no object ---------------------------
   * **The catalogue named two proper nouns out of some seventy.** *Saag et Haar* had a sword and
   * *Sessyfyn* had a tear, and every other enclave, god and cult in `worldinfo/Firma.md` was
   * furniture. These six are the ones whose own fiction already describes a mechanism, and between
   * them they fill **six of the nine moments** that were wired and unwritten.
   *
   * **Three of them charge a price with charges**, which is the use of that field nothing had
   * tried: a count can limit a cost as well as a benefit. *One Taint per cast* is unplayable and
   * *one Taint for the first cast of the fight* is a tax, and the difference is `max: 1`.
   */
  {
    /*
     * **Hyrlock pays for everyone's wards and had nothing to show for it.** The blood tax is the
     * island's only income (worldinfo), the Red Tower is where the power sits, and a seal issued
     * to those who have paid is the obvious object. What it costs is what blood magic costs.
     *
     * The tax is collected **once a fight** rather than once a cast, and that is the whole of the
     * design: a Taint on every cast is a thing nobody carries, and a Taint on the first cast of
     * the fight is a price a caster weighs. It is cheaper than the *Warden's Seal* two tiers up
     * for the same reason -- that one asks nothing back.
     */
    name: "Blood-Tax Seal", slot: "fingers", weight: 0, value: 450,
    kind: "Wonder", group: "wonder",
    blurb: "Red wax over a thumbprint that is not yours, set in a ring of plain iron.",
    text: "Cast +1. The first Cast of each fight puts 1 Taint in your deck.",
    bonus: { verb: "cast", value: 1 },
    triggers: [{ at: "cast", step: { verb: "tainting", param: 1 },
      charges: { max: 1, per: "combat" } }]
  },
  {
    /*
     * **Echterhof's Guest Law both protects a guest and kills one who breaks a clause**
     * (worldinfo), and the token is the only thing in this catalogue whose entire rule is *keep
     * wearing me*. It is the first row at `unequip`: everything else in the game happens when you
     * put something on.
     *
     * Twenty-five gold, printed plainly, and identified from the start -- a trap the buyer cannot
     * read would be a cursed item, and this is not one. The Strigoi do not need to trick anybody.
     */
    name: "Guest Token of Echterhof", slot: "neck", weight: 0, value: 25,
    kind: "Station", group: "station",
    blurb: "A sun cross in cheap tin, stamped with a number and a date.",
    text: "Take it off and you are Cursed: the Law stops knowing you.",
    bonus: { approach: "presence", value: 1, situation: "inside Echterhof" },
    triggers: [{ at: "unequip", give: { name: "cursed", kind: "condition" } }]
  },
  {
    /*
     * **Marke's whole economy is dreamwort** -- high bogs, dried seeds, and the Dream Guild with
     * branches in every district (worldinfo) -- and the drug had no object. The first row at
     * `check`, because what a dream drug does is happen *while you are working something out*.
     *
     * The price is a Taint on the first check after each rest, which is also the first content
     * anywhere to wait on `shortRest`: two of the three recharge boundaries had users and this is
     * the third.
     */
    name: "Dreamwort Tin", slot: "belt", weight: 0, value: 90,
    kind: "Wonder", group: "wonder",
    blurb: "A flat tin of brown seeds that smell of wet peat and something sweeter.",
    text: "Wits +1 on what the dream showed you. The first check after each rest puts 1 Taint in "
      + "your deck.",
    bonus: { approach: "wits", value: 1, situation: "what the dream showed you" },
    triggers: [{ at: "check", step: { verb: "tainting", param: 1 },
      charges: { max: 1, per: "shortRest" } }]
  },
  {
    /*
     * **Aecht is the death goddess of Saag et Haar** and an obol is what you pay the ferryman.
     * The first row at `down`, which is the moment the engine has fired since the trigger list was
     * built and no item has ever answered: the goddess takes an interest at the moment you fall.
     *
     * Blessed carries no duration (conditions.md) -- it is lifted rather than waited out -- so
     * this is one good draw and not a state you live in. Once a day, because a goddess who
     * attended every fall would be a healer.
     */
    name: "Aecht's Obol", slot: "belt", weight: 0, value: 500,
    kind: "Power", group: "power",
    blurb: "A silver coin worn smooth, with a skull on both faces and no denomination.",
    text: "When you go down, you are Blessed. Once per long rest.",
    triggers: [{ at: "down", step: { condition: "blessed" },
      charges: { max: 1, per: "longRest" } }]
  },
  {
    /*
     * **The Purple are the Grey's poison-brewing siblings** and *The Purple Book* is their holy
     * work (worldinfo). The kit is the first thing in the game that **makes an item**: a row at
     * `longRest` that hands over a vial, which is `give` pointed at a piece of gear rather than a
     * feature or a card.
     *
     * **No charges, because the dedupe is the limiter.** A `give` of an item refuses while you
     * already hold one, so the kit brews a dose and then brews nothing until that dose is spent --
     * which is exactly what one alembic and one night ought to produce, and it needs no counter to
     * say so.
     */
    /*
     * **On the belt and not in the pack**, which is not a flavour choice: `slateCounts` says an
     * item has to be **equipped** to count, the `pack` slot has no capacity and is not worn, so a
     * thing in your pack is carried rather than equipped and `runMoment` passes it over. A kit in
     * a pack would have brewed nothing for ever. Two kilograms of glass on a belt loop is what a
     * travelling poisoner carries anyway.
     */
    name: "The Purple's Alembic", slot: "belt", weight: 2, value: 400,
    kind: "Tool", group: "tool",
    blurb: "Glass, lead and a very small fire. The residue at the bottom is not for sale.",
    text: "Every long rest it brews one dose of Blade Venom, if you are not already carrying one.",
    triggers: [{ at: "longRest", give: { name: "Blade Venom", kind: "item" } }]
  },
  {
    /*
     * **Vax is the war god of the Amber District** with more followers than any other local god
     * (worldinfo), a spiked club for a symbol, and no object anywhere in the catalogue. The first
     * row at `attack`, which is the moment that fires **hit or miss** -- and a club that marks
     * what you swung at whether or not it connected is the only thing in the game that gets
     * anything out of a miss.
     *
     * Marked does nothing by itself: it is an **opening** that everybody's cards read
     * (core-rules 7), so this is access to a mechanic rather than a number. The *Marked
     * Arrowhead* sells one a fight at 350 gold from range; this asks you to be in melee and gives
     * two.
     *
     * No `ammo: "blade"`, for the reason the Mace has none: there is no edge on it.
     */
    name: "The Club of Vax", slot: "hands", hands: 1, weight: 3, value: 700,
    kind: "Wonder", group: "wonder", tags: ["melee", "heavy"],
    blurb: "Oak and iron, and the spikes are set in the pattern of his sign.",
    text: "Strike 3. Each swing Marks what you swung at, hit or miss. Twice a fight.",
    verbs: { strike: verb(3) },
    triggers: [{ at: "attack", step: { condition: "marked", duration: 1 },
      charges: { max: 2, per: "combat" } }]
  },

  /* ---- the two verbs the critical deck had to itself -----------------------
   * **`corrode` and `blunt` existed on two faces and nothing else in the game.** *The Armour Gives* eats
   * a point of armour and *The Weapon Gives* takes a point off a weapon, and for as long as they have
   * existed the only way to meet either was to be critically hit. These two put them on gear, and
   * the ladder between them and the deck is the whole of the pricing argument:
   *
   *   - *Reaver's Edge*, 1300 g, does it **on a critical** -- the deck's own frequency.
   *   - *The Bog-Iron Edge* does it on **every landed Strike**, which is relic-tier by the
   *     precedent *The Rotted Edge* set: 1 Taint per hit was judged too large to price in gold, so
   *     it was priced as an **obligation** instead. Corroding every hit is the same size of thing.
   *   - *The Chitin Gorget*, 650 g, blunts **the figure who swung at you**, twice a fight, which
   *     is the cheapest of the three because it is the only one that spends nothing of your turn
   *     and the only one that cannot be aimed.
   */
  {
    /*
     * **Weder, and the bog that ate it.** The Furnace District's pine forest turned to bog after
     * the invasion and the city is ruins (worldinfo); bog iron is what you dig out of a bog, and
     * a blade forged from it carries the rot that made it. Nothing in the catalogue has named the
     * Furnace District before, which is most of why this is the one to write: the district that
     * built the trains and the sea defences left no object behind.
     */
    name: "The Bog-Iron Edge", slot: "hands", hands: 1, weight: 2, value: 3400,
    kind: "Relic", group: "wonder", tags: ["melee", "medium"], ammo: "blade",
    blurb: "Dug out of the bog that used to be a pine forest, and smelted by somebody in a hurry.",
    text: "Strike 3. Every Strike that lands eats 1 armour off what it hit. Obligation: it is "
      + "rusting too, and it will not be mended \u2014 the GM lowers its Strike by 1 at the end of "
      + "every third fight you draw it in.",
    verbs: { strike: verb(3) },
    triggers: [{ at: "hit", step: { verb: "corrode", param: 1 } }]
  },
  {
    /*
     * **Chguuth is reinforced with chitin from dead critters** (worldinfo), and a Smash Beetle is
     * the thickest of those critters. A plate cut from one and worn at the throat is the first
     * piece of gear in the game made out of the Horde.
     *
     * **It answers at `defend`, which is the moment nothing but the Cloak of Nettles uses.** Two a
     * fight for the reason the cloak gives: every blow is a different thing, and a figure the
     * party surrounds would otherwise blunt six weapons in a round.
     */
    name: "Chitin Gorget", slot: "neck", weight: 2, value: 650,
    kind: "Wonder", group: "wonder",
    blurb: "A beetle's shoulder plate, cut down and lined. It still smells faintly of the hive.",
    text: "When somebody attacks you, their weapon strikes for 1 less until it is repaired. Twice a fight.",
    triggers: [{ at: "defend", step: { verb: "blunt", param: 1 },
      charges: { max: 2, per: "combat" } }]
  },

  /* ---- the one weapon that carries something on the hit --------------------
   * **A relic, and the tier is the argument.** 1 Taint per landed Strike is worth about what a
   * strength-3 miracle is -- *The Washing of the Dead* is `param: 2`, *The Unnamed Grave* is 3 --
   * and a weapon does it every turn, against whatever it hits, for as long as the fight runs.
   * Nothing in this project has simulated that, and pricing it as a greater wonder would be
   * pretending otherwise.
   *
   * So it goes where equipment.md 10 puts the things that are not loot: **a relic is a story**, it
   * arrives once and the table remembers it, and its price is an **obligation** the GM holds rather
   * than a number anybody balanced. *The Hungry Blade* is the neighbour that makes the case -- a
   * blade whose Taint goes into its own wielder, already written, already prose.
   *
   * What is new here is only that the rot reaches the **target**, which is the first thing on the
   * hit path that is neither damage nor a condition.
   */
  {
    name: "The Rotted Edge", slot: "hands", hands: 1, weight: 2, value: 3800,
    kind: "Relic", group: "wonder", tags: ["melee", "medium"],
    blurb: "The steel is sound. Everything the steel has touched is not.",
    verbs: { strike: { value: 3 } },
    triggers: [{ at: "hit", step: { verb: "tainting", param: 1 } }],
    text: "Every Strike that lands puts 1 Taint into what it hit. Obligation: the rot does not "
      + "tell friend from foe \u2014 1 Taint into your own deck at the end of every fight you drew "
      + "it in."
  },

  /* ---- and three that lend a card ------------------------------------------
   * The other half of lending, and the half with the awkward mechanics. A feature is a child of
   * the Actor; a card is a child of one of **ten stacks the actor merely points at**, it moves
   * between them every turn, and a dealt card is a **copy** sharing its id with a home card the
   * deck has flagged `drawn`. `triggers.mjs` sweeps every stack and hands what it finds to
   * `removeCard`, which is the function that already knew all of that.
   *
   * **What each one lends was chosen to be something a character does not already have.** Rule 2
   * skips a name you hold, so a staff lending a card out of the common pool would lend nothing to
   * anybody -- *Say the Words* is in every caster's deck already. These three name a Mind card, a
   * Shade card and a Mind skill, which no starter deck holds.
   *
   * The staff is the one with two entries, because the user's case was two: **a spell and the card
   * that casts it.** The spell arrives **unprepared**, which is `grantSpell`'s rule and for its
   * reason -- a staff that lent a prepared spell would spend your slot budget for you.
   */
  {
    name: "Staff of the Spoken Word", slot: "hands", hands: 2, weight: 4, value: 1800,
    kind: "Wonder", group: "wonder", tags: ["arcane"],
    blurb: "Ash, iron-shod, and worn smooth in two places by somebody else's hands.",
    text: "While held: Scorch is in your book, unprepared, and The Long Formula is in your deck. "
      + "Put the staff down and both go.",
    /* Two things on equip is two triggers, which is also what makes them separately hideable and
     * separately chargeable later. */
    triggers: [
      { at: "equip", give: { name: "Scorch", kind: "spell" } },
      { at: "equip", give: { name: "The Long Formula", kind: "card" } }
    ]
  },
  {
    name: "Courier's Boots", slot: "feet", weight: 1, value: 650,
    kind: "Wonder", group: "wonder",
    blurb: "Thin soles, and no dust on them however far you have come.",
    text: "While worn, Light Feet is in your deck.",
    triggers: [{ at: "equip", give: { name: "Light Feet", kind: "card" } }]
  },
  {
    name: "The Questioning Sword", slot: "hands", hands: 1, weight: 3, value: 1500,
    kind: "Wonder", group: "wonder", tags: ["melee", "medium"],
    blurb: "It has a name etched the length of the fuller, in a language you do not read yet.",
    verbs: { strike: { value: 3 } },
    text: "While held, The Long Study is in your approach deck. It asks, and you find you knew.",
    triggers: [{ at: "equip", give: { name: "The Long Study", kind: "skill" } }]
  },

  /* ---- wards: what you lay down before a ritual ----------------------------
   * Ritual Magic's price is *"Time, and a recipe that can go wrong"*, and the second half of that
   * is the ritual twist deck: eight kinds, 24 cards, drawn on a Partial or a Fail. These are the
   * four things a ritualist can lay down beforehand so that one of those kinds does not land.
   *
   * **The protection is prose and stays prose.** skill-rules 4 already gives the GM the standing
   * answer -- *the GM can always choose a cost directly... never force a twist that makes no
   * sense: put it back and draw again* -- so a ward is not a new rule, it is a written reason to
   * use the one the GM already has. Nothing in the engine reads these: `drawTwist` takes no
   * argument, the deck is not filtered, and the ward is not consumed by a button. **A GM who lays
   * one and then draws its kind sets the card aside, and the ward is spent.** That is the whole
   * mechanism and it is deliberately at the table rather than in the code.
   *
   * **What each one answers is checked even though it is not enforced.** The validator joins each
   * ward's text to a real `RITUAL_TWISTS` name, so a card renamed in `harm.mjs` leaves a ward
   * pointing at nothing and the suite says so. Prose that cannot go stale silently is prose worth
   * writing.
   *
   * **Four, and the four that are missing are missing for a reason each.** *Deeper* is the injury
   * speaking for itself and there is nothing to put between you and it; *The Long Way* is the
   * recipe having been wrong about the order, which no object fixes; *Not Alone* is the working
   * reaching somebody who chose to be in the room; and **It Sets has no ward at all**, which is
   * the same decision Graven is -- the worst card in the deck is the one nothing answers, and
   * saying so is better than pricing a way out of it.
   */
  {
    name: "Iron Stake", slot: "pack", weight: 2, value: 30, kind: "Ward",
    blurb: "Cold-forged, a foot long, and driven through whatever floor you are working on.",
    text: "Spend during The Ashen Skin to guard one attempt against Backlash or Deeper."
  },
  {
    name: "Ring of Salt", slot: "pack", weight: 1, value: 20, kind: "Ward",
    blurb: "A sack of grey sea salt. Poured, not scattered: the line has to close.",
    text: "Spend during The Hushed Bell to guard one attempt against It Answers or Not Alone."
  },
  {
    name: "Clay Sump", slot: "pack", weight: 2, value: 45, kind: "Ward",
    blurb: "An unglazed bowl, thrown badly on purpose. Good clay does not drink.",
    text: "Spend during The Silver Sieve to guard one attempt against Residue or Spoiled."
  },
  {
    name: "Doubled Components", slot: "pack", weight: 1, value: 120, kind: "Ward",
    blurb: "Everything the recipe asks for, twice, in two bundles that never travel together.",
    /* [RULED 2026-12-27] It did what a Clay Sump does at more than twice the price. Now it guards
     * the whole attempt: every Residue or Spoiled, not the first. */
    text: "Spend in place of a Clay Sump during The Silver Sieve to guard the whole attempt against "
      + "Residue or Spoiled, not only one card."
  },
  {
    /* [RULED 2026-12-25] The Last Knot's supply, which was the one ward supply with nothing to buy. */
    name: "Knotted Thread", slot: "pack", weight: 0, value: 25, kind: "Ward",
    blurb: "Red thread, knotted every finger's width, wound on a peg. Every knot is a word said backwards.",
    text: "Spend during The Last Knot to guard one attempt against The Long Way or It Sets."
  },
  /*
   * **What a ritual asks for, in one bag.**  **[RULED 2026-12-29]** The recipes name some thirty
   * supplies and none of them was an item, so every working began on the GM's off-sheet tick.
   * One of these is spent when a working begins and stands in for every implement and ingredient
   * the group lacks for the whole of it. Never for a ward: those answer one twist each.
   */
  {
    name: "Ritual Supplies", slot: "pack", weight: 1, value: 25, kind: "Supplies",
    blurb: "Chalk, salt, wax, candle ends, thread and a folio, rolled in an oilcloth.",
    text: "Spent when a ritual or working begins. It stands in for every implement and ingredient "
      + "the group lacks for that working, except a ward."
  },

  /* ---- one thing you carry for other people --------------------------------
   * **The first item in the catalogue whose whole effect lands on somebody else.** Eighteen items
   * carry a bonus and every one of them is a bonus to whoever is holding the thing; this one does
   * nothing at all for its bearer, which is why it took a field (`auraField`, data/fields.mjs)
   * rather than a number.
   *
   * **It is not magic and it is deliberately cheap**, because leadership is not a school. What it
   * costs is a **hand** -- the scarcest slot in the game, two deep, and a standard means no
   * two-handed weapon and no shield beside a sword. That is the whole price and it is a real one.
   *
   * **Defend +1, and both halves of that are provisional.** The verb is the least swingy one on
   * the list: a standard that added to Strike would be a damage multiplier across a whole party
   * for 40 gold, and nothing here has been through the simulator. +1 is the smallest step the
   * ladder has. Two standards do not stack -- the bonus is grouped by the condition's own key, so
   * core-rules 5 caps them without this entry saying anything.
   */
  {
    /*
     * **Regensburg is a fort wedged into a pass, three walls deep, with a Marshal of the Realm at
     * the top** (worldinfo) -- and its only export is companies of cavalry hired out to other
     * districts. A set of its field colours in somebody else's fight is that export.
     *
     * **It is the first aura that includes the man holding it**, which is the ruling this was
     * written for. The trade against the *Company Standard* is the whole design: that one reaches
     * **2** and leaves the bearer out, these reach **1** and take him in. A Marshal stands in the
     * line.
     *
     * **The two cannot stack**, and nothing here has to say so: both impose `rallied`, and an
     * aura caps by the condition's own key. Carrying both is one hand wasted.
     *
     * No bonus group, for the Company Standard's reason: the cap is the condition's key, and this
     * is shop gear rather than treasure.
     */
    name: "Marshal's Field Colours", slot: "hands", hands: 1, weight: 4, value: 120,
    kind: "Standard",
    blurb: "Regensburg's three walls in silver on black, on a shaft with a spike in the butt.",
    /*
     * **The one aura in the game that lends a feature, and the shape is why.** It takes in the man
     * holding it -- a Marshal stands in the line -- so the thing reaching the people around him is
     * a fact about him, and it belongs on his sheet where the table can read it. The *Company
     * Standard* leaves its bearer out and carries its aura on the object instead.
     */
    text: "While held, you have The Marshal's Line: you and every ally within 1 are Rallied.",
    triggers: [{ at: "equip", give: { name: "The Marshal's Line", kind: "feature" } }]
  },

  {
    /* [RULED 2026-12-29] The Colours' price: reach 2 without you against reach 1 with you is a
     * choice, and at a third of the price it was not one. */
    name: "Company Standard", slot: "hands", hands: 1, weight: 4, value: 120, kind: "Standard",
    blurb: "A pole, a crossbar, and somebody's colours. It has never hurt anybody.",
    /*
     * **The aura is on the object because it leaves its bearer out**, which is this catalogue's
     * rule for which slate carries one: *a standard is worth nothing to the man holding it*, so
     * what reaches the people around him is the pole's doing and not his. Regensburg's colours
     * (below) take him in and therefore lend a feature instead.
     *
     * No `text`, for the reason it never had one: the handbook derives the sentence from the aura,
     * and an item that printed it as well said it twice in the catalogue.
     */
    aura: { condition: "rallied", targets: "alliesInRange", range: 2,
      bonus: { verb: "defend", value: 1 } }
  },

  /* ---- consumables: the Brewer's craft, and the cheap answer to a condition ---- */
  {
    name: "Antidote", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 35, kind: "Consumable", consumed: true,
    blurb: "Charcoal, milk thistle and something the brewer will not name.",
    verbs: { use: verb(0, { text: "Shake Off 2, Poisoned only" }) }
  },
  {
    name: "Flask of Ink", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable", "thrown"],
    weight: 0, value: 20, kind: "Consumable", consumed: true,
    blurb: "Cuttlefish black. It finds what is not there to be seen.",
    verbs: { use: verb(0, { range: 3, area: 1, areaKind: "blast", text: "ends Invisible in the area" }) }
  },
  {
    name: "Flask of Oil", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable", "thrown"],
    weight: 0, value: 10, kind: "Consumable", consumed: true,
    blurb: "Lamp oil, thrown low.",
    verbs: { use: verb(0, { range: 3, text: "Off-Balance (1), no save" }) },
    /*
     * **The printed line, kept rather than read out.** `resolveUse` takes **one** target and
     * defaults it to the user, which is exactly what this flask is: *one target at range 3*. The
     * two neighbours that cannot follow it are worth naming -- a **Firepot** is a Blast 1, and the
     * use path has no area resolution, so landing its Burning on the aimed figure alone would
     * under-deliver a printed rule; and a **Smoke Bomb** says *you* become Invisible, while a
     * player with a target selected would hand the enemy the smoke. Both stay prose until there is
     * a way to say *self* and *the area* on a row.
     */
    triggers: [{ at: "use", step: { condition: "offBalance", duration: 1 } }]
  },
  {
    name: "Firepot", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable", "thrown"],
    weight: 1, value: 45, kind: "Consumable", consumed: true,
    blurb: "Pitch and naphtha in a clay shell. It keeps burning.",
    verbs: { use: verb(0, { range: 3, area: 1, areaKind: "blast", text: "Burning 1 (2)" }) },
    /* The area is on the use line above and `resolveUse` expands it, so this row says what the
     * pot does and the line says how far it goes. A blast spares nobody, allies included. */
    triggers: [{ at: "use", step: { condition: "burning", intensity: 1, duration: 2 } }]
  },
  {
    name: "Cleansing Draught", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 150, kind: "Consumable", consumed: true,
    // 150 gold on purpose: a cheap cure would make gold the counter to half the content.
    blurb: "A temple brews it and does not sell it gladly.",
    /* [RULED 2026-12-26] Use 0: it heals nothing, and a Use value is what a heal reads. */
    verbs: { use: verb(0, { text: "remove 1 Taint that is not bound" }) }
  },
  {
    name: "Caltrops", slot: "pack", tags: ["consumable"],
    weight: 2, value: 12, kind: "Consumable", consumed: true,
    blurb: "A handful of iron, however it lands.",
    verbs: { use: verb(0, { range: 2, area: 1,
      text: "a 3×3 block up to 2 squares ahead: difficult ground for the fight, and anyone moving in it takes 1 (save Agility 3 or Shadow 4)" }) },
    /*
     * **Twelve gold for a sentence nothing performed.**  **[FIXED 2026-12-03]** The use line has
     * printed *the area is difficult ground for the fight* since this was written, and scattering
     * them did nothing at all: a step's `ground` block was read by the tray and by nothing else,
     * so only a card could change a square. A trigger row can now, and this is the row.
     *
     * No `duration`, which `layStepGround` turns into *all fight* -- the item's own words.
     * **[FIXED 2026-12-25]** The use line said `area: 2` and this comment a five-square block while
     * the trigger below lays a three-by-three: the use line follows the trigger now, `area: 1`, so
     * the item, the table and the ground all name the same block.
     */
    /*
     * **The trigger is three by three and it never stops being one.**  **[RULED 2026-12-04]**
     *
     * Caltrops are the one thing on this shelf that is not a mechanism: there is nothing to spring,
     * so what the iron does is bite whoever walks on it, every time anyone does -- `once: false`,
     * which no other trap in the catalogue wants. The burst is `0`, because a caltrop reaches one
     * boot and not the square next to it.
     *
     * Difficult ground over the same squares is the half that was already here, and it lasts the
     * fight: the iron does not go anywhere.
     */
    triggers: [{ at: "use", step: {
      /* **Scattered rather than laid**, which is what a handful of iron *however it lands* has
       * always been: two squares along the facing, so the block falls in front of you and not
       * around your own boots. Throw them at your feet by facing nothing in particular -- the
       * range is a maximum the item sets, not a distance the thrower has to use. */
      ground: { shape: "adjacent", effects: ["difficult", "trap"], damage: 1, once: false,
        burst: 0, range: 2 },
      area: 1,
      text: "A three-by-three block, scattered up to two squares ahead of you: difficult ground "
        + "for the fight, and anyone moving in it takes 1, save Agility 3 or Shadow 4."
    } }]
  },

  /* ---- two traps out of a belt pouch ------------------------------------------
   * **A trap you can buy.** Placing one was the Trapmaker's alone -- *Set*, one card, one Way --
   * and the engine's reason was that only a card could make ground. It is not any more, and these
   * two are what the shelf was missing between a thrown Firepot and a Shade's whole career.
   *
   * **Both are SET where you stand rather than thrown.** The geometry is honest about what the
   * engine knows: *Set* says *an adjacent square* and has to ask a person which one, because a
   * square is a judgement about the map. A pot you put on the floor is laid where your feet are,
   * so it needs nobody -- and the price is that you are standing in it until you move.
   *
   * **Neither draws from the trap deck, and that is the deck's own rule.** A trap draws a face
   * when nothing else says what it does; these say what they do on their own slates, and two
   * things speaking for one trap is how a gas cloud ends up taking somebody's sword.
   */
  {
    name: "Striker Pot", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 1, value: 55, kind: "Consumable", consumed: true,
    blurb: "Naphtha, a flint wheel and a spring. Furnace work, and some of the last of it.",
    verbs: { use: verb(0, { range: 2, area: 1,
      text: "set or thrown up to 2 squares; the first one in sets it off" }) },
    /*
     * **One bang, which is what `once: true` means and what a pot of naphtha is.** The *Choke Jar*
     * below is the other half of that field: gas lingers, fire goes off. Three damage against the
     * save, and the oil burns whoever is standing in it either way -- *Burning* is the square's,
     * and you cannot dodge the floor you are on.
     */
    /* One square under the pot, and the fire goes up over three by three: the damage is to
     * everyone the flame reaches, and the ground it leaves is Burning for two rounds. */
    triggers: [{ at: "use", step: {
      /* Two squares and not three: naphtha, a flint wheel and a spring weigh what they weigh,
       * and a pot you heave rather than lob does not go as far. */
      ground: { shape: "underfoot", effects: ["trap"], damage: 3, once: true, burst: 1,
        range: 2 },
      condition: "burning", intensity: 1, duration: 2,
      text: "Tread on it and it goes up: 3 to everyone in the three-by-three block around it, "
        + "save Agility 3 or Shadow 4, and those squares burn for two rounds."
    } }]
  },
  {
    /*
     * **The one trap in the catalogue that sends you to the deck.** A board of nails says nothing
     * about what it does beyond the number, which is the condition under which a sprung trap draws
     * a face -- so this is the item side of the rule that keeps the *Choke Jar* and the *Striker
     * Pot* out of the deck, and the cheapest thing in the game that can take four off somebody.
     */
    name: "Spike Board", slot: "pack", tags: ["consumable"],
    weight: 3, value: 30, kind: "Consumable", consumed: true,
    blurb: "A plank, and the nails driven through it from the other side.",
    verbs: { use: verb(0, { range: 1, area: 1,
      text: "set or shoved 1 square; the first one in takes 4" }) },
    /* One square, because it is a plank: `underfoot` is the footprint a thing you PUT DOWN has,
     * and the burst is 0 because nails do not reach the next square. */
    triggers: [{ at: "use", step: {
      /* One square, because it is a plank of nails: you can shove it into a doorway from where you
       * stand and you cannot throw it anywhere. */
      ground: { shape: "underfoot", effects: ["trap"], damage: 4, once: true, burst: 0,
        range: 1 },
      text: "Laid, or shoved one square ahead. It takes 4 off the first figure into it, save "
        + "Agility 3 or Shadow 4, and the trap deck says what it did."
    } }]
  },
  {
    /*
     * **One square, one ankle, and the shape nothing in this catalogue could say until today.**
     * **[BUILT 2026-12-04]**
     *
     * Trigger `underfoot` and burst `0`: the jaws are where the jaws are. Every trap written before
     * the trigger and the effect could differ was a three-by-three of both, because `adjacent` was
     * the only footprint the engine could place -- which made a bear trap either nine squares of
     * jaws or nothing, and so it was nothing.
     *
     * **It hurts AND holds**, which is why it costs more than the snare: 2 against the save, and
     * Grappled on a failure. The *Snare Line* is 25 gold for the holding alone over three squares
     * you aim; this is 40 for both in one square you have to guess right.
     */
    name: "Bear Trap", slot: "pack", tags: ["consumable"],
    weight: 4, value: 40, kind: "Consumable", consumed: true,
    blurb: "Sprung steel, two rows of teeth and a plate between them. It weighs what it does for "
      + "a reason.",
    /* **And no range here for the plainest reason in the catalogue:** four kilos of sprung steel
     * with the jaws open goes off when it lands. It is set, carefully, where you are standing. */
    verbs: { use: verb(0, { text: "set where you stand; it takes the first ankle into the square" }) },
    triggers: [{ at: "use", step: {
      saves: { might: 3, agility: 4 },
      ground: { shape: "underfoot", effects: ["trap"], damage: 2, once: true,
        catches: "grappled", burst: 0 },
      text: "The square takes 2 off the first figure into it and holds them, save "
        + "Might 3 or Agility 4."
    } }]
  },
  {
    /*
     * **A trap that holds instead of hurting**, which `catches` is what made possible: written as
     * the square's `condition` a snare would close on everybody who walked past, whatever they
     * drew, because no save avoids what a square IS. This is the other field -- what the trap does
     * when the save fails -- so a nimble figure steps out of the loop and a heavy one does not.
     */
    name: "Snare Line", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 1, value: 25, kind: "Consumable", consumed: true,
    blurb: "Waxed cord, a bent sapling and a toggle. Hunters set a dozen before breakfast.",
    /* **No range, and that is the item rather than an omission.** A snare is a bent sapling, a
     * toggle and a loop pegged flat: it is rigged where it lies, which is why the thing it aims
     * with is the facing and not a throw. */
    verbs: { use: verb(0, { area: 1, text: "rigged where you stand; it holds the first one in" }) },
    /*
     * **A line of three, laid the way you are facing.** Turn the token and the line turns with it,
     * which is what makes it the one trap in the catalogue a player aims: `area` is its length and
     * `facingOf` is its direction. It starts one square ahead, because you do not stand in your
     * own snare.
     */
    triggers: [{ at: "use", step: {
      ground: { shape: "line", effects: ["trap"], damage: 0, once: true, catches: "grappled",
        burst: 0 },
      area: 3,
      text: "Three squares in front of you. The first figure into any of them is Grappled unless "
        + "they save with Agility 3 or Shadow 4. Turn to aim it."
    } }]
  },
  {
    /*
     * **The first thing in the game that silences anybody.**  **[FOUND 2026-12-03]**
     *
     * `silenced` has had a reader since it was written -- it blocks the Cast icon in the tray --
     * and no card, intent, item or face in the entire catalogue applied it. Which also means
     * Tattoo Magic's own Tactic has never once mattered: *Nothing to Prepare* says *you may Cast
     * with both hands full, and Silenced does not stop you*, `castsSilenced` was built for the
     * second half of that sentence, and nothing in the world could test it. A stone on the floor
     * of a temple can.
     *
     * Ninety gold, which is what a counter to a caster is worth, and the reason it is a **trap**
     * rather than an aura: it does nothing at all until somebody walks onto it.
     */
    name: "Hush Stone", slot: "pack", tags: ["consumable"],
    weight: 2, value: 90, kind: "Consumable", consumed: true,
    /* **Not "slate"**, which is this project's internal word for a kept card and banned from the
     * handbook -- so a rock made of the stuff trips the pin that keeps the jargon out of a
     * player's book. The stone is grey either way. */
    blurb: "A palm of grey stone with a prayer cut into the underside, face down.",
    verbs: { use: verb(0, { range: 2, area: 1,
      text: "set or slid up to 2 squares; it takes the words out of the first one in" }) },
    /* One square to tread on, and the quiet comes off it over three by three: the prayer is cut
     * into the stone and the stone is what somebody steps on. */
    triggers: [{ at: "use", step: {
      /* Slid rather than thrown: it is a palm of stone and it has to land face down, so two
       * squares along the floor is the whole of its reach. */
      saves: { lore: 3, wits: 2 },
      ground: { shape: "underfoot", effects: ["trap"], damage: 0, once: true,
        catches: "silenced", burst: 1, range: 2 },
      text: "No damage. Tread on it and everyone in the three-by-three block around it is "
        + "Silenced unless they save with Lore 3 or Wits 2."
    } }]
  },
  {
    /*
     * **Not a trap, and the only one of these four that is not.** It is the answer to one: `wet`
     * cancels `burning`, so a skin burst over a square puts out a *Striker Pot* and anybody
     * standing in it -- and like `silenced`, nothing in the catalogue had ever applied it.
     *
     * The square is wet rather than catching anybody, which is the right half of the pair for a
     * puddle: you cannot dodge a floor. Slippery enough to be difficult ground, which is the one
     * effect it shares with the Caltrops and the reason it is not simply a condition.
     */
    name: "Burst Skin", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 1, value: 15, kind: "Consumable", consumed: true,
    blurb: "A seam-split waterskin, kept full. Cheap, heavy, and worth a great deal once.",
    verbs: { use: verb(0, { range: 2, area: 1,
      text: "thrown up to 2 squares: that ground is Wet and difficult" }) },
    triggers: [{ at: "use", step: {
      /* The one here that is MEANT to break on landing, which is why it is not a trap: a skin
       * burst over a burning square is thrown at the fire rather than left for somebody. */
      ground: { shape: "adjacent", effects: ["difficult"], range: 2 },
      area: 1, condition: "wet", duration: 2,
      text: "The ground around you is Wet for two rounds, which puts out Burning."
    } }]
  },
  {
    name: "Choke Jar", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 1, value: 70, kind: "Consumable", consumed: true,
    blurb: "Sealed with wax, with a pin on a thread. The Purple's recipe, three copies down.",
    verbs: { use: verb(0, { range: 3, area: 1,
      text: "set or thrown up to 3 squares; the gas stays where it falls" }) },
    /*
     * **`once: false`, because gas does not go off -- it sits.** So the square keeps biting for
     * the three rounds the wax holds, which is the one thing in the catalogue that uses the *stays
     * a trap* half of the field on purpose. One damage rather than three: what hurts here is
     * *Poisoned*, which ticks on its own and shuts the secondary half of a turn.
     */
    /*
     * **One square to tread on and nine squares of gas**, which is the pair this whole change was
     * for. `once: true` now: the jar breaks once, and what lingers is the cloud it leaves rather
     * than a trigger that keeps re-breaking a jar that is already in pieces.
     */
    triggers: [{ at: "use", step: {
      /* Three squares, which is the furthest anything here is thrown: the jar is light, sealed
       * with wax, and the pin is on a thread rather than on impact -- so it lands whole and waits
       * to be trodden on, which is the difference between this and a Firepot. */
      ground: { shape: "underfoot", effects: ["trap"], damage: 1, once: true, burst: 1,
        range: 3 },
      condition: "poisoned", intensity: 1, duration: 3,
      text: "Tread on it and the wax breaks: 1 to everyone in the three-by-three block around it, "
        + "save Agility 3 or Shadow 4, and those squares are Poisoned 1 for three rounds."
    } }]
  },

  /* ---- magic items: three crafts, three groups --------------------------------
   * worldinfo/Firma.md names the makers -- smiths make exceptional weapons and armour, jewellers
   * make magical jewellery, brewers make potions -- and they land on three bonus groups, two of
   * which had nothing in them at all (rules/equipment.md 9).
   */
  {
    name: "Fine Longsword", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 90, kind: "Make", group: "make",
    blurb: "A smith's mark near the hilt, and worth asking after.",
    /* [RULED 2026-12-27] Strike 4 printed on the blade. It was Strike 3 and a +1 Strike bonus,
     * and a bonus is the bearer's: it sharpened the dagger in the other hand too. */
    verbs: { strike: verb(4), defend: verb(1) }
  },
  {
    name: "Masterwork Crossbow", ammo: "crossbow", slot: "hands", fits: ["back"], hands: 2, tags: ["ranged", "medium"],
    weight: 3, value: 300, kind: "Make", group: "make",
    // The best thing in the catalogue and not magic: it buys back the Ready.
    blurb: "A steel prod and a goat's-foot lever. It reloads in the hand.",
    verbs: { strike: verb(4, { ignores: 1, range: 8, text: "ignores 1 armour; reloads on a free hand, not a Ready" }) }
  },
  {
    name: "Focus Pendant", slot: "neck", weight: 0, value: 400, kind: "Power", group: "power",
    blurb: "Jeweller's work. The stone is not the point; the setting is.",
    bonus: { verb: "cast", value: 1 }
  },
  {
    name: "Ring of the Open Hand", slot: "fingers", weight: 0, value: 600,
    kind: "Power", group: "power",
    // Answers a rule rather than a number: core-rules 4 says a spell needs a free hand.
    blurb: "Plain silver, worn thin. The gesture is already in it.",
    freehandCast: true,
    text: "You may Cast without a free hand."
  },
  {
    name: "Reliquary Band", slot: "fingers", weight: 0, value: 350, kind: "Power", group: "power",
    blurb: "A splinter of someone's finger under glass.",
    grants: { spellSlots: 1 }
  },
  {
    name: "Cloak of the Grey", slot: "cloak", weight: 1, value: 500, kind: "Wonder", group: "wonder",
    blurb: "It is the colour of whatever is behind it.",
    active: { text: "Become Invisible (1).", boundary: "combat" }
  },
  {
    name: "Amulet of the Mended Thread", slot: "neck", weight: 0, value: 800,
    kind: "Wonder", group: "wonder",
    // The First's miracle for sale: a god asks for a spell slot for ever, a jeweller for a rest.
    blurb: "A knotted thread in amber. The knot is tied, not drawn.",
    active: { text: "When you would drop to 0 Health, drop to 1 instead.", boundary: "longRest" }
  },
  {
    name: "Boots of the Long Step", slot: "feet", weight: 1, value: 450,
    kind: "Wonder", group: "wonder",
    blurb: "The soles are never quite worn in the same places twice.",
    active: { text: "Teleport to any square you can see within 6.", boundary: "combat" }
  },
  {
    name: "Helm of the Watchful", slot: "head", tags: ["armor"],
    weight: 2, value: 1500, kind: "Wonder", group: "wonder", armor: 1, immune: ["dazed"],
    // Passive is dearer than active (core-rules 4), and this is the proof: no Drain, no recharge,
    // nothing to remember, and it deletes a condition worth 4.0 points of win rate.
    blurb: "Nothing comes at you from a side you were not already watching.",
    text: "You are never surprised, and you are Immune to Dazed while you wear it: Poisoned does not Daze you either."
  },
  {
    name: "The Quenched Blade", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 2000, kind: "Wonder", group: "wonder",
    blurb: "Quenched in something that is still angry about it.",
    verbs: { strike: verb(3, { text: "on a hit, Burning 1 (1)" }), defend: verb(1) },
    triggers: [{ at: "hit", step: { condition: "burning", intensity: 1, duration: 1 } }]
  },
  /* ---- smith and jeweller, two more each ---- */
  {
    name: "Balanced Dagger", slot: "hands", fits: ["belt"], hands: 1,
    tags: ["light", "melee", "thrown", "brace"],
    weight: 0, value: 70, kind: "Make", group: "make",
    blurb: "Weighted at the tang. It goes where you looked.",
    verbs: { strike: verb(3, { range: 5, text: "adjacent, or range 5 thrown" }) }
  },
  {
    name: "Proofed Mail", slot: "body", tags: ["armor", "medium"],
    weight: 9, value: 320, kind: "Make", group: "make", armor: 2, armorBlock: 1,
    // Brigandine's armour at mail's weight, and no Sidestep penalty: that is the whole craft.
    blurb: "Tested against a bodkin at ten paces and dented, not pierced."
  },
  {
    /* [BUILT 2026-12-29] equipment.md 9.1 priced it and nothing built it: plate, 2 kg lighter. */
    name: "Smith-forged Plate", slot: "body", tags: ["armor", "heavy"],
    weight: 18, value: 1200, kind: "Make", group: "make", armor: 2, armorBlock: 2,
    blurb: "Plate fitted to one body, and every plate a little thinner where the body never needed it.",
    blocksReactions: ["sidestep"],
    text: "Blocks Sidestep reactions."
  },
  {
    name: "Warden's Seal", slot: "fingers", weight: 0, value: 500,
    kind: "Power", group: "power",
    blurb: "A tower in relief, worn smooth by thumbs that are not yours.",
    bonus: { verb: "defend", value: 1 }
  },

  /* ---- minor wonders: 50 to 150 gold ---------------------------------------
   * One mechanic each, and none of them changes a fight -- each changes one turn in it. The list
   * was generated from a coverage audit: fourteen mechanics in the rules had no item touching them
   * (rules/equipment.md 9.4).
   */
  {
    name: "Whetstone of the Last Edge", slot: "pack", weight: 1, value: 60,
    kind: "Wonder", group: "wonder",
    blurb: "It takes something back out of a blade that has given everything.",
    active: { text: "One Spent card returns to your discard.", boundary: "longRest" }
  },
  {
    name: "Tinker's Thimble", slot: "fingers", weight: 0, value: 80,
    kind: "Wonder", group: "wonder",
    blurb: "Brass, and far too small for whoever made it.",
    /* [RULED 2026-12-27] Read by once.mjs at every Burn: a card half, a spell's price, a twist. */
    text: "Once a fight or scene, a Burn costs you one card fewer, so a Burn 1 costs nothing."
  },
  {
    name: "Pilgrim's Shoes", slot: "feet", weight: 1, value: 900,
    kind: "Wonder", group: "wonder",
    blurb: "Worn by somebody who got where they were going.",
    text: "While you wear them, you hold one more rest token, and a long rest restores it with the others."
  },
  {
    name: "Cracked Spyglass", slot: "pack", weight: 1, value: 150,
    kind: "Wonder", group: "wonder",
    blurb: "The crack does not matter. What you see through it has not happened yet.",
    text: "At the start of a fight, you Foresee the enemy type nearest you: its intent card for the first round."
  },

  /* ---- lesser wonders: 300 to 700 gold ---- */
  {
    name: "Quartermaster's Belt", slot: "belt", weight: 1, value: 300,
    kind: "Wonder", group: "wonder",
    blurb: "Everything hangs lighter on it. Nobody knows why and nobody asks twice.",
    grants: { carry: 15 }
  },
  {
    name: "Hollow Boots", slot: "feet", weight: 1, value: 350,
    kind: "Wonder", group: "wonder",
    blurb: "They sound like a far larger man coming.",
    active: { text: "Shove an adjacent enemy 2 squares.", boundary: "combat" }
  },
  {
    name: "Marked Arrowhead", slot: "belt", weight: 0, value: 350,
    kind: "Wonder", group: "wonder",
    // An opening is read by EVERYBODY's cards, so a party with no Shade can now set one.
    blurb: "It has not been fired. It does not need to be.",
    active: { text: "One enemy you can see is Marked (1).", boundary: "combat", opening: "marked" }
  },
  {
    name: "Deep Pockets", slot: "cloak", weight: 1, value: 150,
    kind: "Wonder", group: "wonder",
    blurb: "More in them than went in, and never what you wanted.",
    /*
     * **[2026-11-12] It granted `deckMax` and now grants what its name says.** A deck cap was the
     * only kind of capacity the game had when this was written, so a cloak with deep pockets said
     * *more cards* because it could not say *more room*. Since stamina stopped meaning deck, a
     * bigger deck is a drawback, so the old grant made this Wonder worse to wear.
     *
     * Carry and not stamina: a point of stamina is worth about two of Health and does not flatten,
     * and analysis-2026-11-01 calls it "a dangerous thing to hand out on an item".
     */
    grants: { carry: 8 }
  },
  {
    name: "Cairn Stone", slot: "belt", fits: ["hands"], hands: 1, weight: 4, value: 450,
    kind: "Wonder", group: "wonder",
    blurb: "Set it down and the ground agrees to be taller.",
    /* [RULED 2026-12-27] Set down is a Use, once a fight: the square stays high when you move on. */
    verbs: { use: verb(0, { text: "set it down: your square is high ground for the rest of the fight, and you pick it up again as the fight ends" }) },
    triggers: [{ at: "use", charges: { max: 1, per: "combat" }, step: {
      ground: { shape: "underfoot", effects: ["high"], once: false, burst: 0 },
      text: "Your square is high ground for the rest of the fight, and you pick the stone up again as the fight ends."
    } }]
  },
  {
    name: "Gorget of the Turned Blade", slot: "neck", weight: 1, value: 450,
    kind: "Wonder", group: "wonder",
    blurb: "Three old cuts in it, none of them deep.",
    /* [RULED 2026-12-27] A reaction is an action card, here as everywhere: the Gorget lends one. */
    text: "While worn, The Turned Blade, a Block 3 reaction card, is in your deck.",
    triggers: [{ at: "equip", give: { name: "The Turned Blade", kind: "card" } }]
  },
  {
    name: "Accuser's Ring", slot: "fingers", weight: 0, value: 500,
    kind: "Wonder", group: "wonder",
    blurb: "It is cold on the finger that points.",
    /*
     * **It said Judged and applied nothing.**  **[FIXED 2026-12-11]** The text was prose the table
     * had to remember, while the Marked Arrowhead beside it drained into a real Mark. The same
     * field now, and a range, because the ring's whole difference from the arrow is that it has
     * to be close: three squares, where the arrowhead reaches anything you can see.
     */
    active: { text: "One enemy within 3 is Judged (1).", boundary: "combat", opening: "judged", range: 3 }
  },
  {
    name: "Beggar's Bowl", slot: "pack", weight: 1, value: 500,
    kind: "Wonder", group: "wonder",
    blurb: "Whatever is dropped in it stops being anybody's.",
    active: { text: "Lift Blessed or Cursed from anyone adjacent.", boundary: "longRest" }
  },
  {
    name: "Hourglass Charm", slot: "neck", weight: 0, value: 550,
    kind: "Wonder", group: "wonder",
    blurb: "The sand has not moved since you found it.",
    active: { text: "Swap your place in the initiative order with a willing ally.", boundary: "combat" }
  },
  {
    name: "Gambler's Coin", slot: "fingers", weight: 0, value: 600,
    kind: "Wonder", group: "wonder",
    blurb: "It lands how you need it to, which is not the same as how you want it to.",
    /* The one thing in the game that reads its holder's OWN fate deck, and it says so in prose on
     * purpose: `readDeck` is a Card field and this is an Item, and the enum dropped `own` when
     * Divination lost it (*the seer is blind to themselves*). A coin is not a prophecy. */
    active: { text: "Read 3 on your own Fate deck.", boundary: "combat" }
  },

  /* ---- greater wonders: 800 to 2000 gold ---- */
  {
    name: "Surgeon's Pin", slot: "neck", weight: 0, value: 900,
    kind: "Wonder", group: "wonder",
    blurb: "Silver, and it has closed worse than this.",
    active: { text: "Remove one Wound from an ally.", boundary: "longRest" }
  },
  {
    name: "Mantle of the Unburdened", slot: "cloak", weight: 1, value: 900,
    kind: "Wonder", group: "wonder",
    // The counterpart to Plate -- and the one item that would ruin an Ironclad, whose Signature
    // wants to be Overloaded. Loot that is wrong for a build is as good a find as loot that is right.
    blurb: "Everything you carry belongs to the cloak while you wear it.",
    text: "You are never Burdened or Overloaded, whatever you carry.",
    immune: ["burdened", "overloaded"]
  },
  {
    name: "Reaver's Edge", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 1300, kind: "Wonder", group: "wonder",
    blurb: "It eats what it meets, slowly, and starts with the armour.",
    verbs: { strike: verb(4, { text: "on a Critical, Corrode 1" }) },
    /*
     * **The line above has been printed since this sword was written and nothing did it.** The
     * `crit` moment is new; the promise is not, and this is the row it was always describing.
     */
    triggers: [{ at: "crit", step: { verb: "corrode", param: 1 } }]
  },
  {
    name: "Crown of the Quiet Mind", slot: "head", weight: 1, value: 1400,
    kind: "Wonder", group: "wonder",
    blurb: "Thin gold. Nothing in your head hurries while it is on.",
    /*
     * **[OPEN 2026-11-12] This grants for free what a node charges a point of stamina for.**
     *
     * leveling 4 prices a card of hand size at **-1 stamina**, because unpriced it measures
     * +0.8 / +4.0 / +7.4 / +9.6 across the published encounters -- rung-3 money, and the reason
     * the reward had no row at all until it got a price. *Fury* pays that price. This pays 1400
     * gold once and nothing thereafter.
     *
     * It is also half of why the cap is **7** rather than 6: base 5 plus *Quick* plus this is
     * already 7 and already written, so a cap of 6 would have cancelled one of them. So the cap
     * stands on this item's existence while the item sidesteps the cap's own pricing.
     *
     * Two ways out and this file should not pick one: charge it a point of stamina like the node,
     * or leave it as the one piece of loot that buys the dearest stat in the game and let 1400
     * gold be the price. The second is defensible -- a wonder is *supposed* to be better than a
     * level -- and 2026-11-01's rule cuts the other way: stamina is *a dangerous thing to hand out
     * on an item*, and this hands out the thing stamina now buys.
     *
     * Measured, it is **+21.5** on the Deadly encounter as part of the live hand-7 stack
     * ([../../../sim/analysis-2026-11-12.md](../../../sim/analysis-2026-11-12.md) 8).
     */
    grants: { handSize: 1 }
  },
  {
    name: "Pact Iron", slot: "fingers", weight: 0, value: 1600,
    kind: "Wonder", group: "wonder",
    blurb: "Cold iron takes a debt and holds it for a while.",
    active: { text: "One Taint card is set aside for the rest of the fight.", boundary: "longRest" }
  },

  /* ---- relics: and what they take ------------------------------------------
   * Not much better than a greater wonder -- DIFFERENT, because each carries an obligation the GM
   * writes down and holds (leveling.md 4). An obligation in TEXT is the loosest rung and the right
   * one here: a sentence everyone can read is enough when the item is why they can read it.
   */
  {
    name: "Sessyfyn's Tear", slot: "neck", weight: 0, value: 3000,
    kind: "Relic", group: "wonder",
    // Charges the goddess's own obedience, which way-cards 3.5 asks of her priests.
    blurb: "Seawater that has not dried in four hundred years.",
    active: { text: "Any one Fate draw on the field is drawn again.", boundary: "combat" },
    text: "Obligation: a permanent Miss AND a permanent Critical in your Fate deck."
  },
  {
    name: "The Black Lantern", slot: "hands", hands: 1, weight: 2, value: 3500,
    kind: "Relic", group: "wonder",
    // The only item that makes the battlefield worse for everyone, which a Shadow mage wants and
    // nobody else does.
    blurb: "It is lit. You can tell because of how much less you can see.",
    text: "Every square within 3 is shadowed, your enemies' included. "
      + "Obligation: you may never carry any other light."
  },
  {
    name: "The Hungry Blade", slot: "hands", fits: ["back"], hands: 1, tags: ["heavy", "melee"],
    weight: 2, value: 4000, kind: "Relic", group: "wonder",
    // Punishes you for carrying it BADLY rather than for carrying it: free in the fights it is for.
    blurb: "It is not sharp. It does not need to be sharp.",
    verbs: { strike: verb(5, { text: "when it kills, heal 2" }) },
    /* [RULED 2026-12-26] The kill moment heals the bearer; a fight it went hungry costs a bound Taint
     * (combat.mjs, at the fight's end). */
    triggers: [{ at: "kill", step: { verb: "heal", param: 2, targets: "self" } }],
    text: "Obligation: a bound Body Taint at the end of every fight in which it killed nothing."
  },
  {
    name: "The Pale Crown", slot: "head", weight: 1, value: 5000,
    kind: "Relic", group: "wonder",
    blurb: "Bone, and lighter than bone should be.",
    grants: { spellSlots: 2 },
    text: "Obligation: you may never wear armour, and nobody but you may heal you."
  },
  /* ---- potions: the Brewer's craft ---- */
  {
    name: "Tincture of the Clear Eye", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 30, kind: "Potion", consumed: true,
    blurb: "Cloudy, and it stings going down.",
    verbs: { use: verb(0, { text: "Shake Off 1 on anything" }) }
  },
  {
    name: "Potion of Stone", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 40, kind: "Potion", consumed: true,
    blurb: "Grit in the bottom of the flask, and it settles in you the same way.",
    verbs: { use: verb(0, { text: "for the fight you cannot be moved -- and your Move is 0" }) }
  },
  {
    name: "Brewer's Reserve", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 45, kind: "Potion", consumed: true,
    blurb: "The brewer keeps a cask of it back and will not say what is in it.",
    verbs: { use: verb(0, { text: "your next Cast is +2" }) }
  },
  {
    name: "Greater Healing Potion", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 150, kind: "Potion", consumed: true,
    blurb: "Twice the price of the ordinary sort and rather more than twice the work.",
    verbs: { use: verb(8, { text: "Heal 8, then discard the item" }) }
  },
  {
    name: "Potion of the Hare", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 55, kind: "Potion", consumed: true,
    blurb: "It tastes of running, which is not a taste anyone can describe.",
    verbs: { use: verb(0, { text: "for the fight your Move values are +2" }) }
  },
  {
    name: "Potion of the Bear", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 60, kind: "Potion", consumed: true,
    blurb: "Thick as honey. You will want both hands to lift the bottle.",
    verbs: { use: verb(0, { text: "for the scene, carry +20 kg and Might +2" }) }
  },
  {
    name: "Philtre of Borrowed Courage", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 65, kind: "Potion", consumed: true,
    blurb: "Somebody else's nerve, and they are not getting it back.",
    verbs: { use: verb(0, { text: "for the fight you cannot be Compelled" }) }
  },
  {
    name: "Potion of the Owl", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 70, kind: "Potion", consumed: true,
    blurb: "Your eyes do not change. What they are willing to see does.",
    verbs: { use: verb(0, { text: "for the fight no square is shadowed for you" }) }
  },
  {
    name: "Draught of Borrowed Dawn", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 120, kind: "Potion", consumed: true, borrowedDawn: true,
    blurb: "For a moment you remember how it felt to wake up rested.",
    verbs: { use: verb(0, { text: "Restore 1 token. Raise Toxicity by 1 (max 3) until a long rest. "
      + "Draw Fate. Mind Taint on a negative at 1, also zero or Wild at 2, any face except Critical at 3. "
      + "Miss always adds Mind Taint and a Wound." }) }
  },
  {
    name: "Draught of Second Breath", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 90, kind: "Potion", consumed: true,
    blurb: "One swallow and your lungs believe the fight has just started.",
    verbs: { use: verb(0, { text: "Catch Breath without spending your turn" }) }
  },
  {
    name: "Potion of the Quick Hand", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 110, kind: "Potion", consumed: true, quickHand: true,
    blurb: "You will have put the bottle down before you remember drinking it.",
    verbs: { use: verb(0, { text: "every reaction you take for the rest of this round costs no stamina" }) }
  },
  {
    name: "Potion of Iron Skin", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 120, kind: "Potion", consumed: true,
    blurb: "It goes down like filings and sits there like a breastplate.",
    verbs: { use: verb(0, { text: "for the fight, armour +1" }) }
  },
  {
    name: "Elixir of the Long Night", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 200, kind: "Potion", consumed: true,
    blurb: "It lends. It is very clear about lending.",
    verbs: { use: verb(0, { text: "+6 temporary Health; it fades at your next rest" }) }
  },

  /* ---- magical ammunition (core-rules 4) ---- */
  {
    name: "Blunt Head", slot: "belt", tags: ["consumable"],
    weight: 0, value: 20, kind: "Ammunition", consumed: true,
    ammoFor: ["bow", "crossbow"],
    triggers: [{ at: "hit", step: { condition: "offBalance", duration: 1 } }],
    blurb: "No point at all, which is the point.",
    text: "Bow or crossbow. The target is Off-Balance (1). No save."
  },
  {
    name: "Bodkin Points", slot: "belt", tags: ["consumable"],
    weight: 0, value: 25, kind: "Ammunition", consumed: true,
    ammoFor: ["bow", "crossbow"],
    // The only piece that is a number rather than a condition, and it adds to the
    // weapon's own: a bodkin on a crossbow ignores 3 between them.
    shot: { ignores: 2 },
    blurb: "A square spike, hardened. It is looking for a gap and will make one.",
    text: "Bow or crossbow. Ignores 2 armour."
  },
  {
    name: "Hollow Bolt", slot: "belt", tags: ["consumable"],
    weight: 0, value: 30, kind: "Ammunition", consumed: true,
    ammoFor: ["crossbow"],
    shotEffect: "carriesPotion",
    blurb: "The shaft unscrews. A fiddly, brilliant, disreputable idea.",
    text: "Crossbow. Carries one potion; whatever you hit drinks it. An enemy spits it out "
      + "with Might 3 or Agility 4."
  },
  {
    name: "Screaming Shaft", slot: "belt", tags: ["consumable"],
    weight: 0, value: 35, kind: "Ammunition", consumed: true,
    ammoFor: ["bow"],
    triggers: [{ at: "hit",
      step: { condition: "dazed", duration: 1, saves: { presence: 3, wits: 4 } } }],
    blurb: "Bored through so the air goes through it wrong.",
    text: "Bow. Dazed (1), save with Presence 3 or Wits 4."
  },
  {
    name: "Chalked Shaft", slot: "belt", tags: ["consumable"],
    weight: 0, value: 40, kind: "Ammunition", consumed: true,
    ammoFor: ["bow", "crossbow"],
    triggers: [{ at: "hit", step: { condition: "marked", duration: 1 } }],
    blurb: "It leaves a smear that everyone can see and nobody can wipe off.",
    text: "Bow or crossbow. The target is Marked (1). No save."
  },
  {
    name: "Moth-wing Fletching", slot: "belt", tags: ["consumable"],
    weight: 0, value: 40, kind: "Ammunition", consumed: true,
    ammoFor: ["bow"],
    shotEffect: "ignoresCover",
    blurb: "It does not fly straight. It arrives anyway.",
    text: "Bow. This shot ignores cover entirely."
  },
  {
    name: "Oil-wrapped Shaft", slot: "belt", tags: ["consumable"],
    weight: 0, value: 45, kind: "Ammunition", consumed: true,
    ammoFor: ["bow", "crossbow"],
    triggers: [{ at: "hit", step: { condition: "burning", duration: 2, intensity: 1 } }],
    blurb: "Tow and pitch below the head. Lit from the match in your teeth.",
    text: "Bow or crossbow. Burning 1 (2)."
  },
  {
    name: "Net Bolt", slot: "belt", tags: ["consumable"],
    weight: 0, value: 50, kind: "Ammunition", consumed: true,
    ammoFor: ["crossbow"],
    triggers: [{ at: "hit",
      step: { condition: "grappled", duration: 1, saves: { might: 3, agility: 4 } } }],
    blurb: "A folded net on a blunt head. It opens in the air.",
    text: "Crossbow. Grappled (1), save with Might 3 or Agility 4."
  },
  {
    name: "Whistling Shaft", slot: "belt", tags: ["consumable"],
    weight: 0, value: 55, kind: "Ammunition", consumed: true,
    ammoFor: ["bow"],
    triggers: [{ at: "hit", step: { condition: "compelled", duration: 1 } }],
    blurb: "Whoever it passes becomes very interested in who sent it.",
    text: "Bow. The target is Compelled (1) -- at you."
  },
  {
    name: "Frost-dipped Bolt", slot: "belt", tags: ["consumable"],
    weight: 0, value: 60, kind: "Ammunition", consumed: true,
    ammoFor: ["crossbow"],
    triggers: [{ at: "hit", step: { condition: "frozen", duration: 1, intensity: 1,
      doubleWhen: "frozen" } }],
    blurb: "Cold enough that the quiver frosts around it.",
    text: "Crossbow. Frozen 1 (1) on a hit, or Frozen 2 (1) if the target is already Frozen."
  },
  {
    name: "Grapnel Bolt", slot: "belt", tags: ["consumable"],
    weight: 0, value: 70, kind: "Ammunition", consumed: true,
    ammoFor: ["crossbow"],
    shotEffect: "pullsShooter",
    blurb: "Barbed, with fifty feet of silk line. A bolt for closing.",
    text: "Crossbow. YOU are pulled to a square adjacent to the target."
  },
  {
    name: "Thunder-shot", slot: "belt", tags: ["consumable"],
    weight: 0, value: 80, kind: "Ammunition", consumed: true,
    ammoFor: ["firearm"],
    // The one area a non-caster can buy, so it is the step fields rather than a hook.
    shot: { area: 1, areaKind: "blast" },
    blurb: "A paper cartridge of scrap. Nothing else gives a non-caster an area.",
    text: "Firearm only. The shot is Blast 1 on the target's square."
  },
  {
    name: "Silvered Head", slot: "belt", tags: ["consumable"],
    weight: 0, value: 90, kind: "Ammunition", consumed: true,
    ammoFor: ["bow", "crossbow"],
    shotEffect: "seesInvisible",
    blurb: "Silver remembers what it was aimed at.",
    text: "Bow or crossbow. You may target an Invisible enemy you have seen this fight."
  },

  /* ---- the conditions no item could inflict ---- */
  {
    name: "Loose Cobble", slot: "pack", weight: 4, value: 300,
    kind: "Wonder", group: "wonder",
    // Not a Drain, and the cheapest here, because it is a trap: set it down and that is the item.
    // The Trapmaker's Set without the Trapmaker -- a mechanic, not a Signature.
    blurb: "It was part of a street once and has not forgiven anyone.",
    text: "Set it down. The first enemy to enter its square is Off-Balance (1)."
  },
  {
    name: "Drowned Bell", slot: "belt", weight: 2, value: 400,
    kind: "Wonder", group: "wonder",
    blurb: "It rings wet. There is no water in it.",
    active: { text: "Everything within 2 is Wet (1).", boundary: "combat" }
  },
  {
    name: "Hooked Gauntlet", slot: "hands", hands: 1, weight: 2, value: 600,
    kind: "Wonder", group: "wonder",
    blurb: "Three hooks along the knuckle, set the wrong way round.",
    active: { text: "An adjacent enemy is Disarmed (1), save with Might 3 or Agility 4.", boundary: "combat" }
  },
  {
    name: "Thunderstone", slot: "pack", weight: 1, value: 650,
    kind: "Wonder", group: "wonder",
    blurb: "Throw it down hard. Do not be holding it.",
    active: { text: "One enemy within 3 is Stunned (1), save with Might 5 or Agility 6.", boundary: "combat" }
  },
  {
    name: "Gag of the Nine", slot: "neck", weight: 0, value: 700,
    kind: "Wonder", group: "wonder",
    // Silenced is the only condition that can empty a turn, and only a caster's. A Drain at range 3
    // is a specific answer to enemy magic; two of these should not silence everybody.
    blurb: "Nine knots in a cord. Somebody counted them out loud, once.",
    active: { text: "One enemy within 3 is Silenced (1), save with Lore 3 or Presence 4.", boundary: "combat" }
  },
  {
    name: "Winter Cloak", slot: "cloak", weight: 2, value: 250,
    kind: "Wonder", group: "wonder",
    blurb: "The hem is always a little frozen, in any season.",
    active: { text: "Everything adjacent to you is Slowed (1).", boundary: "combat" }
  },
  {
    name: "Serpent's Tooth Ring", slot: "fingers", weight: 0, value: 850,
    kind: "Wonder", group: "wonder",
    blurb: "A fang set as a stone, still wet at the root.",
    active: { text: "One adjacent enemy is Poisoned 1 (2).", boundary: "combat" }
  },

  /* ---- the first two items with charges on them ---------------------------
   * **The ring above is the neighbour that prices both of these.** It is the shape charges
   * generalise: an active ability is *one* use and a boundary gives it back, which is `drained`
   * doing the whole job. A row with charges is the same bargain counted -- `{ max: 3, per:
   * "longRest" }` is *three times a day* and nothing in the catalogue could say that before.
   */
  {
    /*
     * **A reusable Flask of Oil, and that comparison is the price.** The flask is 10 gold and
     * gone; this is 500 and never gone, three times a day. The ring above asks 850 for once a
     * fight at arm's length with a worse condition, so this sits where it should: cheaper than the
     * ring, further away than the ring, and limited by the day rather than the fight -- which is
     * the trade a party notices on the third fight before a night's sleep.
     */
    name: "Wand of the Open Guard", slot: "hands", fits: ["belt"], hands: 1,
    weight: 1, value: 500, kind: "Wonder", group: "wonder",
    blurb: "Hazel, and worn where a thumb has rubbed it going out of a door.",
    text: "Use: one target at range 3 is Off-Balance (1), no save. Three charges, back on a long "
      + "rest.",
    verbs: { use: verb(0, { range: 3, text: "Off-Balance (1), no save" }) },
    triggers: [{ at: "use", step: { condition: "offBalance", duration: 1 },
      charges: { max: 3, per: "longRest" } }]
  },
  {
    /*
     * **The first item that answers being attacked.** `defend` is the one moment that fires on the
     * gear of whoever was swung at, and a cloak that catches at a hand is what it was built for:
     * it cannot be written as a `hit` on the cloak, because the cloak hits nobody.
     *
     * Twice a fight and not every blow, because every blow is a different item: a figure the party
     * surrounds would hand out six of these a round. Per fight rather than per day for the same
     * reason the standard's aura is per fight -- a defensive answer that runs out for the day is
     * an answer you spend the day avoiding using.
     */
    name: "Cloak of Nettles", slot: "cloak", weight: 1, value: 600,
    kind: "Wonder", group: "wonder",
    blurb: "Green-grey and perfectly ordinary until somebody reaches through it.",
    text: "When somebody attacks you, they are Off-Balance (1), no save. Twice a fight.",
    triggers: [{ at: "defend", step: { condition: "offBalance", duration: 1 },
      charges: { max: 2, per: "combat" } }]
  },

  /* ---- the systems still untouched ---- */
  {
    name: "Locked Casket", slot: "pack", weight: 3, value: 500,
    kind: "Wonder", group: "wonder",
    blurb: "No hinge, no seam, and a keyhole that is not for a key.",
    text: "Holds one secret. Nobody but you may learn it, by any means."
  },
  {
    name: "Surveyor's Chain", slot: "pack", weight: 2, value: 600,
    kind: "Wonder", group: "wonder",
    blurb: "Sixty-six feet of brass links that measure what matters rather than what is there.",
    /* [RULED 2026-12-26] It added Progress, which staged challenges do not have. It shows the
     * difficulties now (challenges/runtime.mjs, `survey`). */
    text: "In a challenge, once a scene, you may reveal a stage's difficulties before anyone commits."
  },
  {
    name: "Far-sight Monocle", slot: "head", weight: 0, value: 700,
    kind: "Wonder", group: "wonder",
    blurb: "Ground by somebody who had opinions about distance.",
    text: "Your Ranged items' range is doubled."
  },
  {
    name: "Mnemonic Stone", slot: "fingers", weight: 0, value: 800,
    kind: "Wonder", group: "wonder",
    blurb: "Worn smooth by a thumb that was trying to remember something.",
    text: "While you wear it, your approach deck holds a copy of one approach card you choose as you put it on.",
    /* [RULED 2026-12-26] A lend that names no card: the chooser asks which (triggers.mjs). */
    triggers: [{ at: "equip", give: { name: "", kind: "skill" } }]
  },
  {
    name: "Vagrant's Charm", slot: "neck", weight: 0, value: 950,
    kind: "Wonder", group: "wonder",
    // [RULED 2026-12-28] Exhausted is gone, so the Charm answers running out instead.
    blurb: "A knot of road-dust and hair. Its owner never sat down.",
    text: "Catching your breath gives you one more Stamina."
  },
  {
    name: "Discriminating Wand", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 0, value: 1100, kind: "Wonder", group: "wonder",
    // Section 11: Aimed belongs on precise or discriminating magic. It turns every Blast Aimed, the
    // wide ones included, and from area 2 up that is what a party pays for (ruled 2026-12-14).
    blurb: "It knows whose side everyone is on, which is more than most people do.",
    text: "Your Blasts count as Aimed."
  },
  {
    name: "The Scrivener's Knife", slot: "pack", weight: 0, value: 1200,
    kind: "Wonder", group: "wonder",
    // The only item that touches deck-building mid-campaign, and a rope to hang yourself with: a
    // 12-card deck pruned well matches a full 16 and pruned badly collapses to 45%.
    blurb: "For cutting out what should not have been written.",
    active: { text: "Prune one card from your action deck for the rest of the day.", boundary: "longRest" }
  },
  {
    name: "The Unquiet Quiver", slot: "back", weight: 2, value: 4500,
    kind: "Relic", group: "wonder", quiver: true,
    // Worth exactly as much as the ammunition you own: a bare quiver is 4500 gold of nothing.
    blurb: "It rattles when there is nothing in it.",
    text: "Every arrow and bolt of magical ammunition you carry is within reach, and every "
      + "one you fire returns to it when the fight ends. "
      + "Obligation: it will not hold ordinary arrows, and you may carry no other quiver."
  },
  /* ---- cursed items (rules/equipment.md 11.4) ---- */
  {
    /*
     * **The seventh cursed item, and the first whose curse the engine applies.**
     * **[BUILT 2026-12-02]**
     *
     * The other six carry their curses in prose and that is right for them: *you may never hold
     * anything in your other hand again* and *you may never end your turn in the square you began
     * it in* are rules a table keeps, not fields. This one is the shape that was missing, because
     * all three of its halves are mechanisms the game already had and could not connect:
     *
     *  - **Cursed** is a real condition with a real bite -- a temporary **Miss** shuffled into your
     *    fate deck -- applied by `lends` and lifted by `liftCondition`, which takes the Miss back
     *    out with it. Rule 2 means a blade that finds you already Cursed lends nothing and so
     *    clears nothing on the way off.
     *  - **`noUnequip`** is the thing eleven lines of prose in equipment.md 11.4 could not say.
     *  - **`noDiscard`** too, because a curse you can delete off your own sheet is not a curse.
     *
     * Both settings and not one, with the GM exempt from both: every cursed item in 11.4 has a
     * *Lifted by* line -- a cure, an Unbinding, a dead jeweller -- and those are the GM's to
     * adjudicate, so the GM has to be able to act on them.
     *
     * Strike 4 in one hand and no price, like every curse here: nobody sells one.
     */
    name: "Sword of the Closed Hand", slot: "hands", hands: 1,
    tags: ["melee", "medium"],
    weight: 3, value: 0, kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "a well-kept sword with a wrapped grip",
    blurb: "The wrapping is somebody else's hand, and it has been there a long time.",
    verbs: { strike: verb(4) },
    noUnequip: true, noDiscard: true,
    triggers: [{ at: "equip", give: { name: "cursed", kind: "condition" } }],
    curse: "Cursed while it is held, and it is always held: it will not come off and it will not "
      + "leave you. Lifted by an Unbinding, which opens the hand."
  },
  {
    name: "Blade of the Eager Hand", slot: "hands", fits: ["back"], hands: 1,
    tags: ["heavy", "melee"],
    weight: 2, value: 0, kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "an old sword, very sharp",
    // Loud rather than hidden: a greatsword in one hand, and you cannot choose your target. Nearly
    // free for somebody fighting alone, which is the most interesting thing a curse can be.
    blurb: "It wants to be swung and it is not fussy about at what.",
    verbs: { strike: verb(5) },
    curse: "You must Strike the nearest living creature every turn, ally or not. Lifted by a Cleansing."
  },
  {
    name: "Ring of Open Hands", slot: "fingers", weight: 0, value: 0,
    kind: "Power", group: "power",
    identified: false, unidentifiedName: "a plain silver ring",
    blurb: "Almost the ring you were hoping for.",
    freehandCast: true,
    text: "You may Cast without a free hand.",
    curse: "You may never hold anything in your other hand again. Lifted by the jeweller who made it, who is dead."
  },
  {
    name: "Cloak of the Grey Road", slot: "cloak", weight: 1, value: 0,
    kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "a grey travelling cloak",
    blurb: "The road is grey. So is everything you are now to your friends.",
    active: { text: "Become Invisible (1).", boundary: "combat" },
    curse: "Allies may not target you with anything beneficial either. Lifted by a cure."
  },
  {
    name: "Boots of the Longer Step", slot: "feet", weight: 1, value: 0,
    kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "good boots, barely worn",
    // A curse should punish a BUILD, not a player: these are a disaster for a Trapmaker or an
    // Artillerist, whose whole tactic is standing still.
    blurb: "They were barely worn because their owner could not stop.",
    text: "Your Move values are +2.",
    curse: "You may never end your turn in the square you began it in. Lifted by walking a pilgrimage barefoot."
  },
  {
    name: "Amulet of the Fed Thread", slot: "neck", weight: 0, value: 0,
    kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "a knotted thread in amber",
    blurb: "The thread is mended. Something had to pay out the length.",
    active: { text: "When you would drop to 0 Health, drop to 1 instead.", boundary: "longRest" },
    curse: "Each time it saves you, one ally takes 3 damage. Lifted by dying anyway."
  },
  {
    name: "Gauntlet of the Open Palm", slot: "hands", hands: 1, tags: ["armor"],
    weight: 2, value: 0, kind: "Wonder", group: "wonder",
    identified: false, unidentifiedName: "a fine plated gauntlet",
    blurb: "Beautifully made, and it will not close.",
    bonus: { verb: "defend", value: 1 },
    curse: "You may not hold a weapon in that hand. Lifted by a Cleansing."
  },

  /* ---- bad potions: what an unidentified bottle might be ---- */
  {
    name: "Grey Water", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 5, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "Somebody corked it carefully, which is the cruellest part.",
    verbs: { use: verb(0, { text: "Nothing at all. It is water." }) }
  },
  {
    name: "Philtre of the Loose Tongue", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 15, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "You will mean to stop talking.",
    verbs: { use: verb(0, { text: "you must say what you intend before each of your turns" }) }
  },
  {
    name: "Draught of Lead", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 20, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "Heavier than it looks, and so are you now.",
    verbs: { use: verb(0, { text: "for the fight your Move is 0" }) }
  },
  {
    name: "Oil of Mislaid Courage", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 20, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "Whatever was going to make you flinch has been taken out.",
    verbs: { use: verb(0, { text: "for the fight you may play no reactions" }) }
  },
  {
    name: "Draught of the Hollow", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 25, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "It empties something you were not keeping track of.",
    verbs: { use: verb(0, { text: "for the fight your action hand size is 1 lower" }) }
  },
  {
    name: "Bottle of Borrowed Pain", slot: "belt", fits: ["hands"], hands: 1, tags: ["consumable"],
    weight: 0, value: 30, kind: "Potion", consumed: true,
    identified: false, unidentifiedName: "a dark bottle",
    blurb: "It does not heal you. It postpones you.",
    verbs: { use: verb(0, { text: "Heal 4 -- and take 4 when the fight ends" }) }
  },

  /* ---- poisons, applied with a Ready ---- */
  {
    name: "Blade Venom", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 40, kind: "Poison", consumed: true,
    blurb: "Brewed from something that was already unpleasant.",
    text: "Apply with a Ready. Next Strike that hits: Poisoned 1 (2), save with Might 3 or Agility 4.",
    triggers: [{ at: "hit",
      step: { condition: "poisoned", intensity: 1, duration: 2, saves: { might: 3, agility: 4 } } }]
  },
  {
    name: "Drowsing Oil", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 50, kind: "Poison", consumed: true,
    blurb: "It does not kill. It makes a man slow about objecting.",
    text: "Apply with a Ready. Next Strike that hits: Dazed (2), save with Might 3 or Agility 4.",
    triggers: [{ at: "hit", step: { condition: "dazed", duration: 2, saves: { might: 3, agility: 4 } } }]
  },
  {
    name: "Weeping Resin", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 60, kind: "Poison", consumed: true,
    blurb: "The wound will not close while it is in there.",
    text: "Apply with a Ready. Next Strike that hits: the target cannot be healed for 2 rounds. No save."
  },
  {
    name: "Serpent's Milk", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 70, kind: "Poison", consumed: true,
    blurb: "Milked, strained and kept cold. No damage in it at all.",
    /* [RULED 2026-12-29] Two rounds, as Drowsing Oil: the twenty gold more buys the missing save. */
    text: "Apply with a Ready. Next Strike that hits: Poisoned 0 (2) -- no damage, two rounds without a secondary.",
    triggers: [{ at: "hit", step: { condition: "poisoned", intensity: 0, duration: 2 } }]
  },
  {
    name: "Grave-cap Extract", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 90, kind: "Poison", consumed: true,
    blurb: "The cap grows on what is under the cairn, not on the cairn.",
    text: "Apply with a Ready. Next Strike that hits: Poisoned 2 (2), save with Might 5 or Agility 6.",
    triggers: [{ at: "hit",
      step: { condition: "poisoned", intensity: 2, duration: 2, saves: { might: 5, agility: 6 } } }]
  },
  {
    name: "Assassin's Tincture", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 120, kind: "Poison", consumed: true,
    blurb: "They finish the sentence they were saying.",
    text: "Apply with a Ready. Next Strike that hits: Poisoned 1 (2), beginning at the start of their next turn. No save.",
    triggers: [{ at: "hit", step: { condition: "poisoned", intensity: 1, duration: 2, delay: 1 } }]
  },
  {
    name: "Black Lotus", ammoFor: ["blade"], slot: "belt", tags: ["consumable"],
    weight: 0, value: 250, kind: "Poison", consumed: true,
    blurb: "Illegal in every district, which is how you know the price is right.",
    text: "Apply with a Ready. Next Strike that hits: Poisoned 3 (2), save with Might 7 or Agility 8.",
    triggers: [{ at: "hit",
      step: { condition: "poisoned", intensity: 3, duration: 2, saves: { might: 7, agility: 8 } } }]
  }
];

/**
 * **Which honest item each counterfeit is pretending to be.**
 *
 * Four of the six cursed items are built as forgeries of a specific thing on the same shelf, and
 * the pairing is the joke: *Ring of Open Hands* grants exactly what *Ring of the Open Hand*
 * grants, and is found as `a plain silver ring`, which is what the real one is -- *plain silver,
 * worn thin*. The only tell is a plural, and you cannot read it until the ring is on.
 *
 * **So they share one picture, and this is where that is said rather than in the art layer.** A
 * forgery that looked cheaper than the thing it forges would give itself away in the one place a
 * player looks before deciding, and the art pipeline derives material from `value` -- which is
 * `0` on all six, meaning *not for sale* and read as *tin, bone or fired clay*. A 600gp silver
 * ring beside the same ring in tin is a solved mystery. One file for both, and the item that owns
 * the file is the honest one.
 *
 * `Gauntlet of the Open Palm` and `Blade of the Eager Hand` are deliberately absent: they are
 * cursed and unidentified without forging anything in particular (`a fine plated gauntlet`, `an
 * old sword, very sharp`), so there is no counterpart to borrow and each keeps its own picture.
 * Pairing them would make a Hooked Gauntlet and a Longsword ambiguous for no design reason.
 */
export const COUNTERFEIT = {
  "Ring of Open Hands": "Ring of the Open Hand",
  "Cloak of the Grey Road": "Cloak of the Grey",
  "Boots of the Longer Step": "Boots of the Long Step",
  "Amulet of the Fed Thread": "Amulet of the Mended Thread"
};

/**
 * The honest item a counterfeit wears the picture of, or nothing.
 *
 * One spelling, because the art list, the prompt book and the shoot all have to agree about which
 * pieces exist, and three readings of one object literal is two chances to drift.
 */
export function forges(name) {
  return COUNTERFEIT[name] ?? "";
}

/**
 * NPC gear, tuned separately from player gear (core-rules 9). A Goblin Spear and a player's spear
 * can share a name and differ in value: an NPC's weapon is the knob that sets how dangerous it is.
 *
 * Both are Strike 3, which is the rule in practice -- keep a weak enemy at least 2 above the
 * heroes' armour, or flat armour cancels its hits rather than reducing them.
 */
export const NPC_GEAR = [
  /* A demon casts through the mark it was bound or banished with, which is the only part of the
   * Third Side it brings across with it. */
  {
    name: "Demon's Sigil", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 0, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(5, { range: 5 }) }
  },
  /* What a cultist of a local god casts through. The districts are full of small gods and every
   * one of them has a figure somebody carved badly. */
  {
    name: "Carved Idol", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 1, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(3, { range: 4 }) }
  },
  /* A trollkin's stick is gear rather than natural: it was picked up, and it can be taken away. */
  {
    name: "Troll Club", slot: "hands", fits: ["back"], hands: 1, tags: ["melee", "heavy"],
    weight: 3, value: 0, npcGear: true, kind: "Weapon",
    verbs: { strike: verb(4) }
  },
  /*
   * **The Tarnkappe is gear on purpose, because the folklore is a mechanic.**
   *
   * The German Alp wears a small grey cap and the stories agree on what follows: take the cap and
   * you take the Alp's power, and it will beg for it back. That is a lootable item with an active
   * on it, not a line of description -- so it is one here, and it is the only piece of NPC gear in
   * the game whose loss matters more to the creature than to the party.
   */
  {
    name: "Tarnkappe", slot: "head", weight: 0, value: 0, npcGear: true, kind: "Wonder",
    group: "wonder",
    blurb: "A small grey cap, greasy with age. The Alp will want it back.",
    active: { text: "Become Invisible (1).", boundary: "combat" }
  },
  /* A shade has no hands to speak of; what it casts through is the light at a grave. */
  {
    name: "Grave Candle", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 0, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(4, { range: 4 }) }
  },
  {
    name: "Goblin Spear", slot: "hands", fits: ["back"], hands: 1, tags: ["melee", "medium"],
    weight: 2, value: 0, npcGear: true, kind: "Weapon",
    verbs: { strike: verb(3) }
  },
  {
    name: "Goblin Shortbow", ammo: "bow", slot: "hands", fits: ["back"], hands: 2, tags: ["ranged", "medium"],
    weight: 1, value: 0, npcGear: true, kind: "Weapon",
    verbs: { strike: verb(3, { range: 6 }) }
  },
  {
    /* A shield is the one piece of NPC gear that changes how a fight feels rather than how much it
     * hurts: it is what makes a Goblin Warrior worth killing before the spearmen. */
    /* `hands`, like every other shield in the book: there is no `offhand` slot and never was, so
     * the schema refused this one and fell back -- a shield in a slot the game does not have. */
    /* [RULED 2026-12-27] Every shield carries a class, as every weapon does: this one is medium. */
    name: "Goblin Shield", slot: "hands", hands: 1, tags: ["shield", "medium"],
    weight: 2, value: 0, npcGear: true, kind: "Shield",
    armor: 1, verbs: { defend: verb(2) }
  },
  {
    name: "Goblin Fetish", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 0, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(3, { range: 4 }) }
  },
  {
    name: "Mole Pick", slot: "hands", hands: 1, tags: ["melee", "heavy"],
    weight: 2, value: 0, npcGear: true, kind: "Weapon",
    verbs: { strike: verb(4, { ignores: 1 }) }
  },
  {
    name: "Dark Lantern", slot: "hands", hands: 1, tags: ["arcane"],
    weight: 1, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(4, { range: 3 }) }
  }
];

/* -------------------------------------------- */
/*  Natural weapons                             */
/* -------------------------------------------- */

/**
 * What a creature with no hands fights with.
 *
 * core-rules 9 settles this already: *NPCs still use items for their Strike and Cast values, so
 * the same goblin deck works for a spear goblin and a bow goblin.* A mandible is therefore an item,
 * which costs no new mechanism and makes the one knob that sets how dangerous a monster is the same
 * knob for every monster.
 *
 * The **`natural` tag** is what separates these from a goblin's spear: a thing grown rather than
 * carried cannot be disarmed, broken or looted. Nothing in the engine disarms anybody yet, so the
 * tag is a label the table reads and a thing the validator can insist on -- but it is on the item
 * from the start rather than added once somebody writes a disarm rule and finds a dragon dropping
 * its teeth.
 */
export const NATURAL_WEAPONS = [
  /*
   * **The two a troll is born with.** Both are `natural` for the same reason the mandibles are:
   * nothing disarms a troll of its hands, and a thrown rock is not loot. `Thrown Stone` is the
   * roster's only ranged natural that is not a spray -- it is what `siege` looks like when the
   * creature holding it is big enough to pick the wall up.
   */
  {
    name: "Troll Fists", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(6) }
  },
  /*
   * **Elf-shot, which the whole hidden-folk family shares.**
   *
   * Across Scandinavia and the British Isles the same object is blamed for the same thing: a
   * neolithic flint arrowhead turned up in a field, held to be the dart the hidden folk shoot
   * cattle and sleepers with, and a sudden pain with no wound is *elfshot*. One piece of content
   * for all four, because the folklore does not distinguish between them either.
   */
  {
    name: "Elf-Bolt", slot: "hands", hands: 1, tags: ["arcane", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Focus",
    verbs: { cast: verb(4, { range: 5 }) }
  },
  /* The two the undead are born with -- or rather the two they get back. */
  {
    name: "Draining Bite", slot: "hands", hands: 0, tags: ["melee", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(4) }
  },
  {
    name: "Grave-Cold Hands", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(5) }
  },
  /* The Winter Lady's, and the only cold thing in a catalogue of fire and acid. */
  {
    name: "Killing Frost", slot: "hands", hands: 0, tags: ["ranged", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(7, { range: 5, area: 2, ignores: 3 }) }
  },
  /* What a demon has instead of a weapon. The Third Side is lava flows and black mountains, and
   * the things that live there do not pick anything up. */
  {
    name: "Burning Grasp", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(6, { ignores: 1 }) }
  },
  /* The worm-kin. `Dragon Jaws` is the hardest single strike in the game, and `Crushing Coils`
   * is the only natural weapon that grapples -- a serpent has no hands to do it with. */
  {
    name: "Dragon Jaws", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(8, { ignores: 2 }) }
  },
  {
    name: "Crushing Coils", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(6, { reach: 2 }) }
  },
  {
    name: "Thrown Stone", slot: "hands", hands: 0, tags: ["ranged", "natural", "light"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(5, { range: 5, ignores: 1 }) }
  },
  {
    name: "Mandibles", slot: "hands", hands: 0, tags: ["melee", "natural", "light"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(3) }
  },
  {
    name: "Heavy Mandibles", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(5) }
  },
  {
    name: "Claws", slot: "hands", hands: 0, tags: ["melee", "natural", "light"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(4) }
  },
  {
    name: "Sting", slot: "hands", hands: 0, tags: ["melee", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(2) }
  },
  {
    name: "Tusks", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(6, { reach: 2 }) }
  },
  {
    /* A club on a long tail (Firma.md), which is what reach IS: it hits at two and not at one. */
    name: "Tail Club", slot: "hands", hands: 0, tags: ["melee", "heavy", "natural"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(7, { reach: 2, ignores: 2 }) }
  },
  {
    name: "Grasping Claws", slot: "hands", hands: 0, tags: ["melee", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(5, { reach: 2 }) }
  },
  {
    name: "Acid Spray", slot: "hands", hands: 0, tags: ["ranged", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(4, { range: 3, area: 1, ignores: 2 }) }
  },
  {
    name: "Fire Spray", slot: "hands", hands: 0, tags: ["ranged", "natural", "medium"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(5, { range: 4, area: 2, ignores: 1 }) }
  },
  {
    /* Harmless means harmless: the world says so of Scrips and Processors, and a creature the
     * party can ignore is a creature the party has to decide to ignore. */
    name: "Nip", slot: "hands", hands: 0, tags: ["melee", "natural", "light"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(1) }
  },
  /*
   * **What a caster strikes with when it is not casting.**  [RULED 2027-01-02]
   *
   * The common pool's Strike cards are in every deck, and a Shade or an Elf held six of them with
   * nothing to strike with: each one stopped at *has no strike line* and the turn was lost. A weak
   * blow keeps the magic the reason to fear it, and keeps the deck playable.
   */
  {
    name: "Uncanny Touch", slot: "hands", hands: 0, tags: ["melee", "natural", "light"],
    weight: 0, value: 0, npcGear: true, kind: "Natural",
    verbs: { strike: verb(2) }
  }
];
