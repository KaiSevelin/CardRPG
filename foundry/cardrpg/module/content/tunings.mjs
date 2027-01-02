/*
 * **Every kind's tunings and latent traits.**  [RULED 2027-01-02]
 *
 * One entry a kind: what it could plausibly gain (`latent`) and the tunings written for it. The
 * general three (Elite, Boss, Weak) fit every kind and live beside the roster in bestiary.mjs.
 *
 * A tuning's fields are a variant's: `health`, `armour` and `speed` are offsets; `caps` and
 * `tactics` are `+`/`-` edits; `gear` replaces the kit and `gearEdit` edits it; `signature`
 * replaces the base's, and `signature: null` drops it. `direction` says which way the GM is
 * turning it. Notes say what happened to the creature, never by how much.
 *
 * **The latent list is the nature, and the tunings keep to it.** A kind's latent traits are what
 * this list names, what its variants add, and what its base already has; a written tuning adds
 * nothing outside those, and the suite checks it against them without counting the tunings
 * themselves. A capability that needs a tool to mean anything comes with the tool: a shot with a
 * bow, a Cast with something to cast through, venom with the poison it delivers.
 */
const poisoned = (intensity, duration) => ({ condition: "poisoned", intensity, duration });
const burning = (intensity, duration) => ({ condition: "burning", intensity, duration });
const frozen = (intensity, duration) => ({ condition: "frozen", intensity, duration });

const BY_KIND = {
  /* --- goblins ----------------------------------------------------------------------------- */
  goblin: {
    latent: { caps: ["stealth"], tactics: ["ambusher"] },
    tunings: [
      { name: "Blooded", direction: "boost", health: 2, tactics: ["-cowardly"],
        note: "it has won a fight before, and thinks it will win this one" },
      { name: "Cave Sneak", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it knows every crack in the rock, and it is waiting in one" },
      { name: "Runt", direction: "weaken", health: -2,
        note: "the smallest of the litter, and it knows it" }
    ]
  },

  /* --- the Horde --------------------------------------------------------------------------- */
  "flat-bug": {
    latent: { caps: ["grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Thick Shell", direction: "boost", armour: 1, speed: -1,
        note: "a later moult: heavier plate, and slower for it" },
      { name: "Gripper", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "jaws that close and stay closed" },
      { name: "Moulting", direction: "weaken", armour: -1,
        note: "between shells, and soft under the new one" }
    ]
  },
  scrip: {
    latent: { caps: ["wits"], tactics: ["cowardly", "packTactics"] },
    tunings: [
      { name: "Swarm-Bred", direction: "boost", health: 1, tactics: ["+packTactics"],
        note: "hatched among hundreds, and used to getting in the way together" },
      { name: "Sharp-Eyed", direction: "boost", caps: ["+wits"], priority: "caster",
        note: "it picks out whoever is doing something that matters" },
      { name: "Skittish", direction: "weaken", tactics: ["+cowardly"],
        note: "it breaks off at the first swing and goes to report what it saw" }
    ]
  },
  sweeper: {
    latent: { caps: ["grapple", "pack"], tactics: ["grappler", "packTactics"] },
    tunings: [
      { name: "Snatcher", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it dives to carry someone off, not to cut them" },
      { name: "Wingmate", direction: "boost", caps: ["+pack"], tactics: ["+packTactics"],
        note: "one of a wing that dives in turn at the same target" },
      { name: "Torn Wings", direction: "weaken", speed: -2,
        note: "ragged wings, and a dive that comes in late" }
    ]
  },
  mantiss: {
    latent: { caps: ["stealth"], tactics: ["ambusher", "bodyguard"] },
    tunings: [
      { name: "Stalker", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it gives its orders from the long grass" },
      { name: "Fresh Moult", direction: "weaken", health: -2, armour: -1,
        note: "promoted this season, and its plate still soft" }
    ]
  },
  "smash-beetle": {
    latent: { caps: ["drilled"], tactics: ["bodyguard"] },
    tunings: [
      { name: "Old Horn", direction: "boost", health: 4, armour: 1,
        note: "many walls behind it, and every one of them left a scar" },
      { name: "Harnessed", direction: "boost", caps: ["+drilled"], tactics: ["+bodyguard"],
        note: "broken to the Horde's pace: it walks where it is pointed and covers what walks behind it" },
      { name: "Half-Grown", direction: "weaken", health: -5, armour: -1,
        note: "young, and the plate has not thickened yet" }
    ]
  },
  "rush-spider": {
    latent: { caps: ["venom"], tactics: ["ambusher"], signatures: ["poisoned"] },
    tunings: [
      { name: "Venomous", direction: "boost", caps: ["+venom"], signature: poisoned(1, 2),
        note: "a bite that keeps working after the spider has gone" },
      { name: "Lamed", direction: "weaken", speed: -3,
        note: "a leg short, and it arrives only when you expected it to" }
    ]
  },
  "mega-beetle": {
    latent: { caps: ["brute", "siege"], tactics: ["brute"] },
    tunings: [
      { name: "Rammer", direction: "boost", caps: ["+brute", "+siege"], tactics: ["+brute"],
        note: "taught to walk through what it used to stand in front of" },
      { name: "Great Shell", direction: "boost", health: 6,
        note: "the biggest of its brood, and the Scrips crowd under it" },
      { name: "Cracked Shell", direction: "weaken", armour: -1,
        note: "a shell split across, and the split is where to aim" }
    ]
  },
  slitherer: {
    latent: { caps: ["grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Old Venom", direction: "boost", signature: poisoned(3, 2),
        note: "a long life of killing, and more venom in each bite for it" },
      { name: "Coiler", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it wraps the long body round whatever it bit" },
      { name: "Dry Glands", direction: "weaken", caps: ["-venom"], signature: null,
        note: "it has bitten recently, and the glands are empty" }
    ]
  },
  stinger: {
    latent: { caps: ["pack", "stealth"], tactics: ["packTactics", "ambusher"] },
    tunings: [
      { name: "Hive-Sister", direction: "boost", caps: ["+pack"], tactics: ["+packTactics"],
        note: "one of many, and the many go for the same neck" },
      { name: "Silent Wings", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "a hum you hear only after it has stung" },
      { name: "Spent", direction: "weaken", caps: ["-venom"], signature: null,
        note: "it has stung already, and there is nothing left in the sting" }
    ]
  },
  "blind-worm": {
    latent: { caps: ["siege"], tactics: ["brute"] },
    tunings: [
      { name: "Well-Fed", direction: "boost", health: 4,
        note: "fed well on what walks overhead" },
      { name: "Tunneller", direction: "boost", caps: ["+siege"],
        note: "it comes up through a floor as easily as through a field" },
      { name: "Cold Ground", direction: "weaken", health: -3, speed: -1,
        note: "frozen earth, and slow to wake" }
    ]
  },
  "armoured-slug": {
    latent: { caps: ["shelter"], tactics: [] },
    tunings: [
      { name: "Layered Shell", direction: "boost", armour: 1,
        note: "an old shell, grown over and over itself" },
      { name: "Thin Acid", direction: "weaken", health: -4, signature: null,
        note: "it has spat all day, and the acid comes thin and the body tired" }
    ]
  },
  "five-legs": {
    latent: { caps: ["grapple"], tactics: ["grappler", "bodyguard"] },
    tunings: [
      { name: "Seizer", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "five arms, and no reason not to use all of them on one person" },
      { name: "Lost Limb", direction: "weaken", health: -3, speed: -1,
        note: "a limb gone, and the gait wrong for it" }
    ]
  },
  "terror-fly": {
    latent: { caps: ["fast"], tactics: ["skirmisher"] },
    tunings: [
      { name: "Blazing", direction: "boost", signature: burning(3, 2),
        note: "it burns hotter, and the ground stays lit for it" },
      { name: "Outrider", direction: "boost", caps: ["+fast"], tactics: ["+skirmisher"],
        note: "it flies ahead of the captains it serves with" },
      { name: "Sputtering", direction: "weaken", signature: burning(1, 2),
        note: "the fire gland is failing, and the spray comes in coughs" }
    ]
  },
  pincer: {
    latent: { caps: ["brute"], tactics: ["brute", "bodyguard"] },
    tunings: [
      { name: "Crusher", direction: "boost", caps: ["+brute"], tactics: ["+brute"],
        note: "a claw grown for breaking, not for holding" },
      { name: "Scarred", direction: "weaken", health: -5, armour: -1,
        note: "it has lost a war already, and the plate still shows where" }
    ]
  },
  queen: {
    latent: { caps: ["shelter", "terrify"], tactics: [] },
    tunings: [
      { name: "Walled In", direction: "boost", caps: ["+shelter"], health: 10,
        note: "walled in by her own brood's chitin" },
      { name: "Dread", direction: "boost", caps: ["+terrify"],
        note: "the whole hive screams when she does" },
      { name: "Newly Crowned", direction: "weaken", health: -15, armour: -1,
        note: "a young queen, rooted a season, and the plate still thin" }
    ]
  },
  processor: {
    latent: { caps: ["pack"], tactics: ["packTactics", "cowardly"] },
    tunings: [
      { name: "Work Gang", direction: "boost", caps: ["+pack"], tactics: ["+packTactics"],
        note: "a crew that lifts together, and hits together" },
      { name: "Dropped Load", direction: "weaken", tactics: ["+cowardly"],
        note: "it drops what it carries and runs, which is what workers do" }
    ]
  },
  doomfly: {
    latent: { caps: ["fast"], tactics: ["skirmisher"] },
    tunings: [
      { name: "Heavy Lifter", direction: "boost", health: 4, speed: -1,
        note: "built to carry more, and slower with it" },
      { name: "Skimmer", direction: "boost", caps: ["+fast"], tactics: ["+skirmisher"],
        note: "empty, and quick for it" },
      { name: "Stripped", direction: "weaken", health: -3,
        note: "it has flown too many loads, and the wings are fraying" }
    ]
  },
  skaah: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Over-Filled", direction: "boost", health: 8, speed: -1,
        note: "swollen past its size, and everything inside it pressing to get out" },
      { name: "Punctured", direction: "weaken", health: -10, speed: -1,
        note: "holed, losing lift, and dropping lower every turn" }
    ]
  },

  /* --- under the hill ---------------------------------------------------------------------- */
  "mole-beast": {
    latent: { caps: ["grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Dragger", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it comes up, and it takes you back down with it" },
      { name: "Daylight-Dazed", direction: "weaken", speed: -1, tactics: ["-ambusher"],
        note: "dug out into the daylight, blinking, and slow" }
    ]
  },
  "mole-man": {
    latent: { caps: ["drilled"], tactics: ["shieldWall", "cowardly"] },
    tunings: [
      { name: "Tunnel Guard", direction: "boost", health: 2, caps: ["+drilled"], tactics: ["+shieldWall"],
        note: "it has stood in the same passage for years, and knows exactly how wide it is" },
      { name: "Sun-Blind", direction: "weaken", tactics: ["+cowardly"],
        note: "above ground, half blind, and wanting very badly to be below it" }
    ]
  },
  burrower: {
    latent: { caps: ["grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Swallower", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "the mouth is the width of a person, and it uses it" },
      { name: "Pale Young", direction: "weaken", health: -5,
        note: "half-grown, and still pale from the egg" }
    ]
  },

  /* --- mounts ------------------------------------------------------------------------------ */
  "riding-horse": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Courser", direction: "boost", speed: 2,
        note: "bred for distance, and it eats it" },
      { name: "Well-Kept", direction: "boost", health: 4,
        note: "fed and shod and rested, and it shows" },
      { name: "Nag", direction: "weaken", health: -4, speed: -2,
        note: "an old hack, ridden too far already" }
    ]
  },
  warhorse: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Barded", direction: "boost", armour: 2, speed: -1,
        note: "in a mail trapper: heavier, and harder still to bring down" },
      { name: "Remount", direction: "weaken", health: -6,
        note: "the spare: lighter and greener than the one it replaces" }
    ]
  },

  /* --- trolls and the hidden folk ---------------------------------------------------------- */
  "mountain-troll": {
    latent: { caps: ["enrage", "terrify"], tactics: [] },
    tunings: [
      { name: "Old Stone", direction: "boost", health: 6, armour: 1, speed: -1,
        note: "more boulder than troll, and no quicker for it" },
      { name: "Woken Early", direction: "boost", caps: ["+enrage"],
        note: "roused before dark, and in the mood of something roused before dark" },
      { name: "Sun-Cracked", direction: "weaken", health: -4, armour: -1,
        note: "caught by a dawn once, and never quite closed again" }
    ]
  },
  "forest-troll": {
    latent: { caps: ["wits", "grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Crafty", direction: "boost", caps: ["+wits"],
        note: "old enough to have learned which travellers carry iron" },
      { name: "Taker", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it carries off whoever it catches into the trees" },
      { name: "Mossy Young", direction: "weaken", health: -4,
        note: "a young one, and the bark on it still green" }
    ]
  },
  changeling: {
    latent: { caps: ["caster"], tactics: ["cowardly"], gear: ["Elf-Bolt"] },
    tunings: [
      { name: "Fae-Taught", direction: "boost", caps: ["+caster"], gear: ["Nip", "Elf-Bolt"],
        note: "its real parents taught it one thing before they left it" },
      { name: "Found Out", direction: "weaken", caps: ["-stealth"], tactics: ["+cowardly"],
        note: "recognised for what it is, and nowhere in the house left to hide" }
    ]
  },
  trollkin: {
    latent: { caps: ["stealth", "brute"], tactics: ["ambusher"] },
    tunings: [
      { name: "Hill-Runner", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it knows every path under the hill, and comes out of one behind you" },
      { name: "Burly", direction: "boost", health: 2, caps: ["+brute"],
        note: "broad even for the small folk, and it swings the stick like it means it" },
      { name: "Stripling", direction: "weaken", health: -3,
        note: "young, and still learning the ground" }
    ]
  },
  elf: {
    latent: { caps: ["commander"], tactics: ["commander"] },
    tunings: [
      { name: "Dance Leader", direction: "boost", caps: ["+commander"], tactics: ["+commander"],
        note: "the one the others were dancing around" },
      { name: "Far From the Ring", direction: "weaken", health: -4,
        note: "far from the flat grass, and weaker for every step away" }
    ]
  },
  gnome: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Farm-Strong", direction: "boost", health: 3,
        note: "it has kept this farm through every hard winter, and it is hard to shift" },
      { name: "Placated", direction: "weaken", health: -3, tactics: ["-ambusher"],
        note: "somebody left the porridge after all, and its heart is not in this" }
    ]
  },
  "little-folk": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Old Family", direction: "boost", health: 3,
        note: "the oldest household under the floor, and the least willing to move" },
      { name: "Stray", direction: "weaken", health: -3,
        note: "one that came up alone, and is not sure it should have" }
    ]
  },
  "nature-spirit": {
    latent: { caps: ["swim", "grapple"], tactics: ["grappler"], gear: ["Grasping Claws"] },
    tunings: [
      { name: "Lake Warden", direction: "boost", caps: ["+swim", "+grapple"], tactics: ["+grappler"],
        gear: ["Elf-Bolt", "Grasping Claws"],
        note: "the lake's owner rather than the forest's, and it pulls people under" },
      { name: "Old Growth", direction: "boost", health: 5, armour: 1,
        note: "a wood that was old when the village was cleared" },
      { name: "Hollow-Backed", direction: "weaken", health: -5,
        note: "seen from behind, and less for having been seen" }
    ]
  },

  /* --- the dead ---------------------------------------------------------------------------- */
  draugr: {
    latent: { caps: ["terrify", "grapple"], tactics: ["grappler"] },
    tunings: [
      { name: "Barrow-Lord", direction: "boost", health: 6, caps: ["+terrify"],
        note: "the first buried and the last to lie still" },
      { name: "Grave-Grip", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it takes hold, and the barrow's cold goes in through the grip" },
      { name: "Crumbling", direction: "weaken", health: -6, armour: -1,
        note: "more bone than body now, and the barrow air holding it together" }
    ]
  },
  revenant: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Unresting", direction: "boost", health: 4, speed: 1,
        note: "it has walked a long way, and it has not slowed once" },
      { name: "Fading", direction: "weaken", health: -5,
        note: "its purpose is going out of it, and the body with it" }
    ]
  },
  "risen-rank": {
    latent: { caps: ["drilled"], tactics: ["shieldWall"] },
    tunings: [
      { name: "Close Order", direction: "boost", caps: ["+drilled"], tactics: ["+shieldWall"],
        note: "the rank closes up as it marches, shoulder to shoulder" },
      { name: "Thinning", direction: "weaken", health: -4,
        note: "the fog is lifting, and there are fewer of them in it" }
    ]
  },
  "animated-object": {
    latent: { caps: ["brute"], tactics: [] },
    tunings: [
      { name: "Heavy Furniture", direction: "boost", health: 4, speed: -1, caps: ["+brute"],
        note: "a dresser rather than a stool: more to it, and slower" },
      { name: "Brittle", direction: "weaken", health: -3,
        note: "old wood, dry and splitting" }
    ]
  },
  "elemental-servant": {
    latent: { caps: ["reach"], tactics: [] },
    tunings: [
      { name: "Flood", direction: "boost", health: 3, caps: ["+reach"],
        note: "more water in it, and it reaches further" },
      { name: "Trickle", direction: "weaken", health: -4,
        note: "little water, and fewer stones" }
    ]
  },
  "illusory-servant": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Vivid", direction: "boost", health: 1,
        note: "drawn so clearly it takes a second blow to stop believing in it" },
      { name: "Faint", direction: "weaken", caps: ["-fast"],
        note: "barely held, and it drifts" }
    ]
  },
  risen: {
    latent: { caps: ["brute"], tactics: [] },
    tunings: [
      { name: "Fresh Dead", direction: "boost", health: 2, caps: ["+brute"],
        note: "it fell this morning, and it is still strong" },
      { name: "Long Dead", direction: "weaken", health: -2, speed: -1,
        note: "it has lain a long time, and gets up in pieces" }
    ]
  },
  strigoi: {
    latent: { caps: ["summon"], tactics: ["commander"] },
    tunings: [
      { name: "Village Master", direction: "boost", caps: ["+summon"], tactics: ["+commander"],
        note: "the ones it raised follow it out, and more get up behind them" },
      { name: "Newly Risen", direction: "weaken", health: -6, caps: ["-commander"],
        note: "a week in the ground, and nobody following it yet" }
    ]
  },
  lugat: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Gorged", direction: "boost", health: 5, speed: -1,
        note: "fed well this week, and slower and harder to stop for it" },
      { name: "Starving", direction: "weaken", health: -5, speed: 1,
        note: "lean with hunger, and quicker for it" }
    ]
  },
  alp: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Nightmare-Rider", direction: "boost", caps: ["+terrify"],
        note: "its sleepers wake screaming, and the fear follows them into the day" },
      { name: "Capless", direction: "weaken", caps: ["-stealth"], gear: ["Draining Bite"],
        note: "the cap lost, and the whole of its power with it" }
    ]
  },
  dhampir: {
    latent: { caps: ["ranged"], tactics: ["sniper"] },
    tunings: [
      { name: "Crossbow Hunter", direction: "boost", caps: ["+ranged"], tactics: ["+sniper"],
        gear: ["Draining Bite", "Crossbow", "Leather Armour"],
        note: "it hunts its father's kind for money, and came equipped for the work" },
      { name: "Half-Starved", direction: "weaken", health: -3,
        note: "it has not fed the other half in weeks, and both halves feel it" }
    ]
  },
  keres: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Carrion-Fed", direction: "boost", health: 3,
        note: "they have eaten on this field already, and it shows" },
      { name: "Thin", direction: "weaken", health: -2,
        note: "the last of the flock, worn thin with waiting" }
    ]
  },
  chupacabra: {
    latent: { caps: ["stealth"], tactics: ["ambusher"] },
    tunings: [
      { name: "Night Stalker", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it is in the pen before the dogs wake" },
      { name: "Lone Hunter", direction: "weaken", caps: ["-pack"], tactics: ["-packTactics"],
        note: "driven from its pack, and hunting alone" }
    ]
  },
  shade: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Strong Memory", direction: "boost", health: 3,
        note: "the evening it repeats was a terrible one, and it holds on hard" },
      { name: "Guttering", direction: "weaken", health: -3,
        note: "the candle nearly out, and the shape going with it" }
    ]
  },

  /* --- dragons and serpents ---------------------------------------------------------------- */
  dragon: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Ancient", direction: "boost", health: 10, caps: ["+terrify"],
        note: "older than the kingdom, and its presence alone empties a field" },
      { name: "Young", direction: "weaken", health: -15, armour: -1,
        note: "young for a dragon, and the scales still soft at the edges" }
    ]
  },
  lindworm: {
    latent: { caps: ["venom"], tactics: [], signatures: ["poisoned"] },
    tunings: [
      { name: "Churchyard", direction: "boost", health: 6,
        note: "under the church for years, and fed on what was buried there" },
      { name: "Rotting Spit", direction: "boost", caps: ["+venom"], signature: poisoned(2, 2),
        note: "its spit rots rather than burns, and keeps rotting" },
      { name: "Well-Worm", direction: "weaken", health: -8,
        note: "a worm that stopped growing, and never left the well" }
    ]
  },
  "sea-serpent": {
    latent: { caps: ["stealth"], tactics: ["ambusher"] },
    tunings: [
      { name: "Deep-Lurker", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it is never seen until the water round the boat goes flat" },
      { name: "Shoaled", direction: "weaken", health: -6, speed: -2,
        note: "trapped in a dry summer's shallows, thin and sluggish" }
    ]
  },
  wyvern: {
    latent: { caps: ["stealth", "grapple"], tactics: ["ambusher", "grappler"] },
    tunings: [
      { name: "Out of the Sun", direction: "boost", caps: ["+stealth"], tactics: ["+ambusher"],
        note: "it drops out of the sun, and nobody looked up" },
      { name: "Taloned", direction: "boost", caps: ["+grapple"], tactics: ["+grappler"],
        note: "it lifts what it catches" },
      { name: "Fledgling", direction: "weaken", health: -6, speed: -2,
        note: "this year's hatch, and not yet sure of the stoop" }
    ]
  },

  /* --- people ------------------------------------------------------------------------------ */
  townsfolk: {
    latent: { caps: ["zealot"], tactics: [] },
    tunings: [
      { name: "Labourer", direction: "boost", health: 2, caps: ["+brute"],
        note: "a day's hauling behind it, and the arms to show for it" },
      { name: "True Believer", direction: "boost", caps: ["+zealot"], tactics: ["-cowardly"],
        note: "the preacher was in the square this morning, and it listened" },
      { name: "Elder", direction: "weaken", health: -2, speed: -1,
        note: "old, slow, and in nobody's way on purpose" }
    ]
  },
  "town-guard": {
    latent: { caps: ["commander", "ranged", "wits"], tactics: ["bodyguard", "commander", "cowardly"] },
    tunings: [
      { name: "Veteran", direction: "boost",
        health: 3, caps: ["+wits"], gear: ["Spear", "Wooden Shield", "Mail Shirt", "Light Helm"],
        note: "years on the same gate, and a mail shirt bought out of them" },
      { name: "Green Recruit", direction: "weaken",
        health: -2, caps: ["-drilled"], tactics: ["+cowardly"],
        note: "a month in a borrowed coat, and never yet asked to stand" },
      { name: "Night Shift", direction: "weaken",
        health: -1, speed: -1, tactics: ["-packTactics"],
        note: "the end of a long watch, and nobody looking out for anybody" }
    ]
  },
  bandit: {
    latent: { caps: ["drilled"], tactics: ["sniper", "cowardly"] },
    tunings: [
      { name: "Deserter", direction: "boost", caps: ["+drilled"], gear: ["Spear", "Mail Shirt", "Light Helm"],
        note: "an army's training and an army's kit, and it took both when it left" },
      { name: "Hedge Archer", direction: "boost", caps: ["+ranged"], tactics: ["+sniper"],
        gear: ["Shortbow", "Leather Armour"],
        note: "it shoots from the ditch and never comes up onto the road" },
      { name: "Footpad", direction: "weaken", tactics: ["+cowardly"], gear: ["Dagger"],
        note: "a knife and an empty belly, and no wish to die for either" }
    ]
  },
  cultist: {
    latent: { caps: ["zealot"], tactics: ["tainting", "cowardly"] },
    tunings: [
      { name: "Devoted", direction: "boost", health: 2, caps: ["+zealot"],
        note: "the god answered once, and now it will not be argued with" },
      { name: "Idol-Marked", direction: "boost", tactics: ["+tainting"],
        note: "the idol's blessing rubs off on whatever it touches" },
      { name: "Doubter", direction: "weaken", tactics: ["+cowardly"],
        note: "it came for the company, and is starting to see what it has joined" }
    ]
  },
  mercenary: {
    latent: { caps: ["ranged"], tactics: ["sniper", "shieldWall"] },
    tunings: [
      { name: "Company Shot", direction: "boost", caps: ["+ranged", "-reach"], tactics: ["+sniper", "-brute"],
        gear: ["Crossbow", "Arming Sword", "Brigandine"],
        note: "paid a little more, and standing a little further back" },
      { name: "Front Rank", direction: "boost", health: 3, speed: -1, tactics: ["+shieldWall"],
        gear: ["Halberd", "Plate", "Great Helm"],
        note: "the front of the company, in plate the company paid for" },
      { name: "Unpaid", direction: "weaken", caps: ["-drilled"], tactics: ["-bodyguard"],
        note: "months behind on its wages, and guarding exactly as hard as it is paid" }
    ]
  },
  flagellant: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Martyr-Seeker", direction: "boost", health: 3, caps: ["+terrify"],
        note: "it wants to die for this, and it lets you see that it does" },
      { name: "Newly Sworn", direction: "weaken", health: -2, caps: ["-zealot"],
        note: "its first week under the scourge, and not yet past the pain" }
    ]
  },
  "holy-shield": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Tower-Bearer", direction: "boost", speed: -1, gear: ["Longsword", "Tower Shield", "Plate", "Great Helm"],
        note: "a tower shield, and a wall where it stands" },
      { name: "Squire", direction: "weaken", health: -4, gear: ["Arming Sword", "Kite Shield", "Mail Shirt", "Light Helm"],
        note: "not yet knighted, and in the armour the order could spare" }
    ]
  },
  "black-circle": {
    latent: { caps: ["zealot"], tactics: ["commander"] },
    tunings: [
      { name: "Inquisitor", direction: "boost", caps: ["+zealot"], tactics: ["+commander"],
        note: "a warrant with your name on it, and the faith behind the warrant" },
      { name: "Clerk", direction: "weaken", health: -3, gear: ["Dagger", "Leather Armour"],
        note: "a junior examiner: more papers than weapons" }
    ]
  },
  "grey-assassin": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Rote Master", direction: "boost", health: 4, signature: poisoned(2, 2),
        note: "a lifetime in the Rote, and a venom of its own brewing" },
      { name: "Novice", direction: "weaken", health: -3, caps: ["-fast"],
        note: "out of its first year, and still learning to move without a sound" }
    ]
  },
  mummer: {
    latent: { caps: ["zealot", "terrify"], tactics: ["packTactics"] },
    tunings: [
      { name: "Masked Priest", direction: "boost", caps: ["+zealot", "+terrify"], tactics: ["+packTactics"],
        note: "the mask is a god's face today, and the wearer believes it" },
      { name: "Drunk", direction: "weaken", speed: -2,
        note: "the procession has been drinking since dawn, and this one more than most" }
    ]
  },
  berserker: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Bear-Shirt", direction: "boost", health: 4, caps: ["+terrify"],
        note: "a bear's pelt and a bear's roar, and the drums behind both" },
      { name: "Come Down", direction: "weaken", speed: -1, caps: ["-enrage"],
        note: "the drums have stopped, and the fury is leaving faster than the axe" }
    ]
  },
  smuggler: {
    latent: { caps: ["swim"], tactics: ["cowardly"] },
    tunings: [
      { name: "Old Salt", direction: "boost", health: 2, caps: ["+swim"],
        note: "a lifetime on the north coast, as at home in the water as on deck" },
      { name: "Lookout", direction: "weaken", tactics: ["+cowardly"], gear: ["Shortbow", "Leather Armour"],
        note: "the one paid to watch, and to run and say so" }
    ]
  },
  "guild-engineer": {
    latent: { caps: ["shelter"], tactics: ["shieldWall"] },
    tunings: [
      { name: "Mantlet Crew", direction: "boost", caps: ["+shelter"], tactics: ["+shieldWall"],
        note: "it works behind a wheeled shield, and it brought the shield" },
      { name: "Apprentice", direction: "weaken", health: -3, gear: ["Crossbow", "Leather Armour"],
        note: "a crossbow, because the guild will not trust it with powder yet" }
    ]
  },

  /* --- the Third Side ---------------------------------------------------------------------- */
  watcher: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Long Watch", direction: "boost", health: 6,
        note: "it has watched this place for an age, and it has grown into it" },
      { name: "Half-Blind", direction: "weaken", health: -6,
        note: "half its eyes closed by something that fought it before" }
    ]
  },
  wanderer: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Far-Traveller", direction: "boost", health: 3, speed: 1,
        note: "it has come further than anyone, and it is still going" },
      { name: "Lost", direction: "weaken", caps: ["-transport"],
        note: "it has forgotten where it was going, and cannot take you there" }
    ]
  },
  tempter: {
    latent: { caps: ["commander"], tactics: ["commander"] },
    tunings: [
      { name: "Patron", direction: "boost", caps: ["+commander"], tactics: ["+commander"],
        note: "several people already in its debt, and some of them are here" },
      { name: "Refused", direction: "weaken", caps: ["-summon"],
        note: "somebody said no, and its hold on the others slipped with it" }
    ]
  },
  djinn: {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Unbound", direction: "boost", health: 5, caps: ["+terrify"],
        note: "the terms lapsed at last, and it answers to nobody" },
      { name: "Bottle-Stiff", direction: "weaken", health: -6, speed: -2,
        note: "long in the bottle, and not yet used to the room" }
    ]
  },
  gheul: {
    latent: { caps: ["burrow"], tactics: [] },
    tunings: [
      { name: "Grave-Digger", direction: "boost", caps: ["+burrow"],
        note: "it comes up out of the grave it was eating in" },
      { name: "Outcast", direction: "weaken", caps: ["-pack"], tactics: ["-packTactics"],
        note: "driven off from its graveyard, and alone" }
    ]
  },
  naga: {
    latent: { caps: ["venom"], tactics: [], signatures: ["poisoned"] },
    tunings: [
      { name: "Hooded", direction: "boost", caps: ["+venom"], signature: poisoned(2, 2),
        note: "the hood flares, and the bite carries what the hood warns of" },
      { name: "Robbed", direction: "weaken", health: -6, tactics: ["-ambusher"],
        note: "its hoard was taken, and its patience with it" }
    ]
  },
  div: {
    latent: { caps: [], tactics: [], gear: ["Thrown Stone"] },
    tunings: [
      { name: "Rock-Thrower", direction: "boost", gear: ["Burning Grasp", "Thrown Stone"],
        note: "it throws what it is standing next to, and it is standing next to a cliff" },
      { name: "Shackled", direction: "weaken", health: -6, speed: -1,
        note: "it still wears the chains a hero put on it, and they slow it" }
    ]
  },
  estrie: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Often Let In", direction: "boost", health: 4,
        note: "many years of being invited, and fed each time" },
      { name: "Uninvited", direction: "weaken", caps: ["-stealth"], tactics: ["-ambusher"],
        note: "nobody let it in, and it has to come the hard way" }
    ]
  },
  familiar: {
    latent: { caps: [], tactics: ["cowardly"] },
    tunings: [
      { name: "Long-Served", direction: "boost", health: 3,
        note: "its owner has kept it a long time, and kept it fed" },
      { name: "Masterless", direction: "weaken", tactics: ["+cowardly"],
        note: "its owner is dead, and it is only a hare that knows too much" }
    ]
  },
  incubus: {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Old Visitor", direction: "boost", health: 4,
        note: "it has come back for years, and taken a little more each time" },
      { name: "Seen by Day", direction: "weaken", caps: ["-stealth"],
        note: "seen in daylight, and nothing left to hide behind" }
    ]
  },
  imp: {
    latent: { caps: ["pack"], tactics: ["packTactics", "cowardly"] },
    tunings: [
      { name: "Gang", direction: "boost", caps: ["+pack"], tactics: ["+packTactics"],
        note: "never only one, and the others egg it on" },
      { name: "Sulking", direction: "weaken", tactics: ["+cowardly"],
        note: "told off by its master, and in no mood for this" }
    ]
  },

  /* --- legends ----------------------------------------------------------------------------- */
  "winter-lady": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Deep Winter", direction: "boost", health: 10, signature: frozen(3, 2),
        note: "midwinter, and the cold at its full" },
      { name: "Thaw", direction: "weaken", health: -10, signature: frozen(1, 2),
        note: "the spring is close, and she is thinning with the snow" }
    ]
  },
  "dark-queen": {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "At the Deepest", direction: "boost", health: 10, caps: ["+terrify"],
        note: "met at the bottom of the deepest pit, where she is strongest" },
      { name: "Half-Roused", direction: "weaken", caps: ["-summon"],
        note: "barely woken, and none of her folk called yet" }
    ]
  },
  "troll-king": {
    latent: { caps: ["summon"], tactics: ["commander"] },
    tunings: [
      { name: "Hill-Court", direction: "boost", caps: ["+summon"], tactics: ["+commander"],
        note: "his trolls come out of the ground when he calls" },
      { name: "Half a Hill", direction: "weaken", speed: -2,
        note: "still half asleep and half a hill, and moving like one" }
    ]
  },
  "baal-fagor": {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Fully Summoned", direction: "boost", health: 12, caps: ["+terrify"],
        note: "the Soot Club got it right, and all of him came through" },
      { name: "Half-Summoned", direction: "weaken", health: -20, caps: ["-summon"],
        note: "only part of him made it through the circle, and the rest is still pulling" }
    ]
  },
  "land-jelly": {
    latent: { caps: [], tactics: [] },
    tunings: [
      { name: "Awake", direction: "boost", caps: ["-dormant"],
        note: "it is awake, which nobody alive has seen" },
      { name: "Dry Shore", direction: "weaken", health: -20,
        note: "spread thin across a dry shore, and shrinking" }
    ]
  },
  "cat-god": {
    latent: { caps: ["terrify"], tactics: [] },
    tunings: [
      { name: "Interested", direction: "boost", caps: ["+terrify"],
        note: "for once it is paying attention, and that is worse" },
      { name: "Bored", direction: "weaken", speed: -3, tactics: ["-ambusher"],
        note: "it would rather be asleep in the sun, and it shows" }
    ]
  },
  fahlas: {
    latent: { caps: ["terrify"], tactics: ["commander"] },
    tunings: [
      { name: "Full Court", direction: "boost", caps: ["+terrify"], tactics: ["+commander"],
        note: "holding court, with every courtier he ever raised at his shoulder" },
      { name: "Far From Court", direction: "weaken", health: -10, caps: ["-summon"],
        note: "away from his court and its dead" }
    ]
  },
  "mother-longhand": {
    latent: { caps: ["summon"], tactics: [] },
    tunings: [
      { name: "Deep Forest", direction: "boost", health: 8, caps: ["+summon"],
        note: "deep in her own forest, where every tree answers her" },
      { name: "Edge of the Wood", direction: "weaken", health: -8, caps: ["-stealth"],
        note: "at the edge of her wood, where the trees are thin and she can be seen coming" }
    ]
  }
};

/** The tunings written for each kind. */
export const TUNINGS = Object.fromEntries(Object.entries(BY_KIND).map(([kind, k]) => [kind, k.tunings]));

/**
 * **What a kind could plausibly gain: its latent traits.**  **[RULED 2027-01-02]**
 *
 * A tuning may take anything away, and it adds from this list first: what the tuning editor offers
 * under **Fits**. Anything else is still allowed and offered under **Outside its nature**, and the
 * creature carries a GM-only mark saying so -- a guard with wings is a choice, not a slip.
 *
 * A kind's latent traits are the ones listed here, plus whatever its own variants and tunings add,
 * plus what its base already has. People can also pick up any ordinary weapon, shield or armour
 * (tuning.mjs).
 */
export const LATENT = Object.fromEntries(Object.entries(BY_KIND).map(([kind, k]) =>
  [kind, { caps: k.latent.caps ?? [], tactics: k.latent.tactics ?? [], gear: k.latent.gear ?? [],
    signatures: k.latent.signatures ?? [] }]));
