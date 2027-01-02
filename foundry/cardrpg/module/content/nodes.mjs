/**
 * The levelling graph, as data. Every node, what it costs, what it needs and what it
 * hands over -- `graph.mjs` is what reads it.
 *
 * Part of the content set: see content.mjs, which is the one door onto all of it.
 */

/* -------------------------------------------- */
/*  The levelling graph                         */
/* -------------------------------------------- */

/**
 * Nodes (rules/leveling.md 9). Content, not code: the engine in graph.mjs reads this, and nothing
 * here knows how eligibility works.
 *
 *   id         stable and namespaced; an add-on depends on it, so it is renamed about as freely
 *              as a database column (leveling 8)
 *   after[]    the nodes this may follow. ANY ONE of them being owned is enough, unless `all`
 *   all        true when every prerequisite is required -- how depth takes commitment, and what
 *              keeps a cross edge from laundering an exclusive choice (leveling 1)
 *   title      the title this confers, if it is a major node
 *   exclusive  the exclusion family, and `creed` the religion within it (leveling 3)
 *   grants     the reward, fixed. Numbers flow into prepareDerivedData beside the ones features
 *              and worn items grant; nothing is copied onto the sheet, so a corrected node fixes
 *              every character who took it (leveling 9)
 *   bespoke    content written for this node and nowhere else. Two minor nodes in three are NOT
 *              bespoke: they draw on a pool, which is the content budget leveling 1 sets
 *   free       taken at character creation and NOT a level. Origin and Background only: a
 *              background is who you were *before* you walked a Way (backgrounds.md), so counting
 *              it would make a new character level 2 before they had chosen anything. Narrow on
 *              purpose -- it marks a node nobody spends on, never one that is cheap
 *   lore       what this node MEANS, for the player reading it before they spend a level. The
 *              numbers answer *what do I get*; nothing answered *what am I becoming*, and on a
 *              Way node that is the only question being asked. Where it LEADS is not written
 *              here -- the pane derives the titles downstream from the edges, because a list of
 *              destinations typed beside the edges that produce them is a second fact that drifts
 *
 * All four Ways are built. `exclusive` and `creed` were written for Way of Faith and sat unused
 * until it existed; the twelve gods are their first content, and the religion is the group.
 *
 * The cross edges are the part worth reading twice. A cross edge is an edge like any other, so it
 * carries its own minor nodes. Attach one straight to the far title and a Cutpurse reaches Gambler
 * two levels sooner than a Duellist does, which is the shortcut leveling 1 forbids; attach it to
 * the far title's own lead-in minors and you have handed out Gambler's run without Gambler. So each
 * crossing is a short chain of its own: the Dream Guild teaches you, and being taught takes levels.
 */
export const NODES = [
  /*
   * **Birth, which was called Root.**  [RENAMED 2026-11-13] The id is unchanged -- leveling 8 says
   * an id is renamed about as freely as a database column, and an add-on depends on this one --
   * but `Root` was the graph describing its own data structure to the player. The node means the
   * start of a life, and now it says so; it is also what Origin and Background hang off.
   */
  {
    id: "root", name: "Birth", after: [],
    lore: "Where every character starts, and the one thing here nobody chooses.\n\nTwo things hang off "
      + "it for nothing: **where you are from** and **what you did before**. Neither costs a level, "
      + "because both are true of you before the first one is spent. Everything else here is a "
      + "level, and all four Ways stay open to you for the whole of a life -- this is not a class "
      + "picked once, and nothing stops you walking into a second Way at level nine."
  },


  /* -------------------------------------------- */
  /*  Where you are from                          */
  /* -------------------------------------------- */

  /**
   * **Origin: one place, taken at creation and never a level.**  [BUILT 2026-11-13]
   *
   * `free` because this is true of you before the first level is spent, and `exclusive` because
   * you were born once. Taking one shuts the other nine for good, which is the same mechanism Way
   * of Faith's twelve gods use and the same confirmation dialog -- the pane names what it closes
   * before it closes it.
   *
   * **Where, not what.** An origin is the place; a background is the trade, and the trade follows
   * the place: an origin hangs off Birth, and every occupation hangs off the origins it could
   * plausibly have come out of. See the Occupation section below for why that is a rule and not a
   * flourish.
   *
   * Every one of them grants a **know-how** -- advantage on skill checks in a situation
   * (backgrounds.md) -- and the four from places that have a tongue of their own grant that too.
   * That asymmetry is the content rather than an oversight: five districts share Imperial and a
   * language nobody lacks is not a gift, while coming from Wolf Peak or Saag et Haar is strange
   * enough to be worth a second line on the sheet.
   *
   * Every place named here is in the world file. Nothing was invented for this list.
   *
   * **[RULED 2026-12-29] Balanced in two bands.** An origin that also puts a tongue or a body on
   * the sheet hands over gear and gold worth about 13; one that puts neither hands over about 45,
   * which is what the second line is taken to be worth. Echterhof teaches Reversed, the tongue its
   * princes write the Guest Law in, and Xtchaargh, the hive that trains spies, makes you Alert.
   */
  /*
   * **[BUILT 2026-12-05] Three origins put a body on the sheet as well as a know-how.**
   *
   * The six features that bonus an approach were all `training` -- *your practice* -- and the
   * `body` group held one slate in the whole game (skill-rules 2 has the table). The other half of
   * each of those is a thing you were **born** with, and this is the only list in the graph that is
   * about where a character came from before they decided anything. An occupation teaches; a place
   * is in your bones.
   *
   * **Three and not fifteen, by the argument the languages on this list already make**: *a language
   * nobody lacks is not a gift, while coming from Wolf Peak or Saag et Haar is strange enough to be
   * worth a second line on the sheet.* Most places do not shape the people who grow up in them.
   * These three are named in the world file as places that do, and the know-how each one already
   * grants is what picked it:
   *
   *  - **The Iron** -- *deserts, caravans and what water is worth*, and the mineral mountains over
   *    the Hyena Desert with the mining camps in them. A childhood of hauling, and *you know what a
   *    day's march costs* was already on the node.
   *  - **The Amber** -- *forests, tracking and living rough*: dense wet conifer broken by lakes and
   *    bog, never entirely tamed. You grew up crossing ground that does not hold.
   *  - **Solemn** -- *witches, the Primal Mother and **ground that is thin***. The island's borders
   *    to the Second and Third Sides are thin, and what a child on that rock learns is to hear what
   *    is on the other side of them.
   *  - **Kelp Bay** -- *docks, cartels and who is worth trusting on a bad night*  **[2026-12-05]**,
   *    and the fourth body half once Shade turned out to have one: the fine motor work this game
   *    keeps under Shadow is a pocket and a lock, and a port childhood is where those hands are
   *    made. The know-how was already half of it.
   *
   * Each goes from a reward of 4 to 7 and none of them is on the levelling curve at all -- an
   * origin is `free`, and leveling 5b measures the mean at levels 8 through 11.
   */
  {
    id: "origin.core", name: "The Core", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 15, knowHow: "courts, clerks and who outranks whom", item: "Fine Clothes" },
    lore:
      "You were born on the mesa, or in one of the satellite cities under it: Geistburg, a dozen "
      + "corrupt noble houses and a powerless man still titled emperor. You grew up knowing which of "
      + "them to be careful of.\n\nThe rich live inside the walls, the slums cover the rest of the "
      + "rock, and ordinary people are out on the plain where the food is grown. Whichever of those "
      + "was yours, you learned the shape of the whole thing, and you still read a room by who "
      + "outranks whom."
  },
  {
    id: "origin.fiord", name: "The Fiord", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 27, knowHow: "boats, tides and harbour business", item: "Trident" },
    lore:
      "You grew up in Black Harbour, in a fishing village, or on one of the islands close enough "
      + "in to count. The sea cuts so deep inland that the ring runs through water, and six enormous "
      + "lighthouses mark where.\n\nThe Salt Barons are gone and their habits are not: where you come "
      + "from, fishing, smuggling and piracy were one trade with three names. You were raised on the "
      + "old faith of the Five, and you know the Church of the Eternal God is blasphemy at home, "
      + "which is worth remembering before you say grace anywhere else."
  },
  {
    id: "origin.ruby", name: "The Ruby", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 15, knowHow: "wine, trade and a good table", item: "Fine Clothes" },
    lore:
      "You were born in the warm hills of the south-east, among wine, fruit and winter palaces the "
      + "rich no longer visit. A voted council governs from Tanto, and nobody there much minded what "
      + "you believed or who you were.\n\nIt was the easiest place on the continent to be a child, and "
      + "it makes you the hardest to take seriously. Sol, the underground city where everything is "
      + "permitted, is down the road, and half the continent assumes you have been."
  },
  {
    id: "origin.iron", name: "The Iron", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 5, knowHow: "deserts, caravans and what water is worth", item: "Travelling Cloak",
      feature: "Heavy Bones" },
    lore:
      "You grew up in the northern half of the Hyena Desert, or in the mineral mountains above it. "
      + "Sammel is the only real city, and the emirs have cut it into sealed quarters called Rote; "
      + "the old assassin state holds the central one, around the Ziggurat.\n\nOut past the oases "
      + "there is nothing but a caravan camp wherever there is water. You know what a day's march "
      + "costs, you carry more than people expect, and you know the embassies in the Rote sell "
      + "things under the table in every district but the Amber."
  },
  {
    id: "origin.amber", name: "The Amber", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 5, knowHow: "forests, tracking and living rough", item: "Travelling Cloak",
      feature: "Loose Joints" },
    lore:
      "You were born in the far east, in the second largest district and the one that was never "
      + "entirely tamed. Dragons turn up. Trolls live in the forests. You grew up in dense wet "
      + "conifer, broken by lakes and bog, crossing ground that does not hold.\n\nKarmat is in decline "
      + "and mercenaries are the only thing it still sells; every town runs itself, and the mayor's "
      + "chair changes hands bloodily and often. Vax has the most followers, and nobody minded what "
      + "you believed, because there was too much else to mind."
  },
  {
    id: "origin.furnace", name: "Furnace Stock", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 8, knowHow: "machinery, guilds and how a thing was made", item: "Lantern", language: "Valgar" },
    lore:
      "You were not born in the Furnace District: nobody has been for a generation. You were born "
      + "into what came out of it, the engineering guilds its refugees founded in every surviving "
      + "district, which kept the trade, the manners and the language.\n\nYour people built the Iron's "
      + "trains, the Fiord's sea defences and the Core's cable cars, and then the Horde came in and "
      + "Weder went to ruins and bog. Everyone in your guild hall speaks **Valgar**, and nobody "
      + "outside it does."
  },
  {
    id: "origin.wolfpeak", name: "Wolf Peak", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 3, knowHow: "fire, powder and the discipline of a closed order", item: "Flask of Oil", language: "Perga" },
    lore:
      "You were raised in a monastery cut into the steep flank of a dormant volcano north of the "
      + "Amber: terraces, stairs and bell towers stepped up the black scree, never once taken. The "
      + "roads to the summit are easy to hold, and the mountain feeds itself.\n\nIt also makes the "
      + "best gunpowder and firearms on the continent, because every ingredient is in the mountain. "
      + "You know the priesthood's dress, its tattoos over every inch of skin and its own tongue, "
      + "**Perga**. Its people are rarely seen outside, which is the first thing anyone will notice "
      + "about you."
  },
  {
    id: "origin.saag", name: "Saag et Haar", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 8, knowHow: "the dead, tyranny and keeping very quiet", item: "Lantern", language: "Veche" },
    lore:
      "You come from what is left of Seetch, the realm of the necromancer kings, south of the "
      + "Hyena Desert. The greatest of them, Fahlas, still rules it after four hundred years and has "
      + "become a minor god.\n\nRaising the dead keeps the number of sacrifices lower than elsewhere, "
      + "which was the closest thing to a mercy you grew up with. You were raised under the death "
      + "goddess Aecht and a tyranny that rewards keeping very quiet, you speak **Veche**, and you "
      + "have seen the city buy slaves in Sammel and pay in stones out of its own mines."
  },
  {
    /* **-born, because `faith.first.echterhof` already carries the bare name.** Four pairs of
     * minor nodes share a name across Ways and that is tolerated -- the ids differ and the art
     * layer has `AMBIGUOUS` for it -- but an ORIGIN is one of ten things a player reads side by
     * side at creation, and reading the same word as a node on The First's branch is a worse
     * cost than a slightly longer label. */
    id: "origin.echterhof", name: "Echterhof-born", after: ["root"], free: true,
    exclusive: "origin",
    grants: { gold: 8, knowHow: "vampires, guest law and whose turn it is", item: "Lantern",
      language: "Reversed" },
    lore:
      "You were born in a city in the middle of Horde territory, held by Strigoi princes. At dusk "
      + "the shutters went up street by street, lamps were left burning in the windows so that "
      + "whatever walked could see who was at home, and the long cold hall on the hill opened its "
      + "doors.\n\nThe Horde leaves the farmland around it alone, and the Strigoi live off humans, so "
      + "a large human population lives there between the vampires and the Horde. A human mayor "
      + "chooses who is eaten: criminals, usually, and when criminals run short, by lot or by "
      + "grudge. The Guest Law guarantees a guest will not be killed, and guarantees that a guest "
      + "who breaks any of its many clauses will be. The clauses are written in **Reversed**, the "
      + "princes' own tongue, and you learned it young. You grew up counting the population, because "
      + "the more people there are, the less likely you are the one chosen."
  },
  {
    /*
     * **The one hive that lets humans in, which makes it the one hive somebody can be from.**
     * Everything else about the Horde is a thing that happens to you; this is a childhood.
     */
    id: "origin.xtchaargh", name: "Xtchaargh", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 5, knowHow: "the Horde: its hives, its castes and what it will bargain for", item: "Travelling Cloak",
      feature: "Alert" },
    lore:
      "You grew up in the Summer Village: a quarter of ordinary houses and a square, walled into "
      + "the middle of a hive's chaotic tunnels and chambers of chewed earth.\n\nXtchaargh is the only "
      + "hive that receives envoys, and the people of the Summer Village are the Horde's own "
      + "subjects. You were raised there, trusted there, and trained there to go out and unsettle "
      + "the enclaves, which starts with never being the last in a room to move. Nobody you meet will be able to decide what that makes you, and you have had "
      + "longer to think about it than they have."
  },
  {
    id: "origin.triple", name: "The Triple Enclave", after: ["root"], free: true,
    exclusive: "origin",
    grants: { gold: 25, knowHow: "dreamwort, the Dream Guild and which duke is owed what", item: "Flask of Ink" },
    lore:
      "You were born in one of three walled towns on the western slopes of the Spear Mountains, "
      + "each ringed around its own castle, with a waterfall falling over the wall of the highest of "
      + "them.\n\nFarsight is run by a duchess who is also a cardinal, and religion stands behind "
      + "every law; Marke's duke is powerless and the Dream Guild is not; Highfall keeps up "
      + "appearances and pays for it in troops. The Steel Road, a safe tunnel, runs from them to "
      + "Gradenbosch in the Core. You grew up knowing "
      + "which duke is owed what, and that all three still call the emperor in Denaria their ruler, "
      + "which he hears about roughly never."
  },
  {
    id: "origin.regensburg", name: "Regensburg", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 30, knowHow: "drill, rank and the business of holding a wall", item: "Light Helm" },
    lore:
      "You grew up behind three concentric walls ten metres high, in a valley of the Spear "
      + "Mountains, each ring cut again into sections by more walls: a city built to be lost one "
      + "street at a time.\n\nIt could hold for years without an enchantment, and everyone there knows "
      + "it. The government is military, the hierarchy is strict and the Marshal of the Realm is at "
      + "the top of it. You learned drill and rank before you learned your letters, and you watched "
      + "the cavalry ride out to districts that pay in the food the valley cannot grow."
  },
  {
    id: "origin.solemn", name: "Solemn", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 0, knowHow: "witches, the Primal Mother and ground that is thin", item: "Ring of Salt",
      feature: "Sharp Ears" },
    lore:
      "You were born on a white limestone island south-east of the Ruby, under a walled city of "
      + "towers and spires at the top of it: Sonebra, where the sisterhood keeps its own "
      + "counsel.\n\nSolemn is one of the few places that does not buy its protection from blood "
      + "mages; the witches have an enchantment of their own and will not say how it works. The "
      + "island's borders to the Second and Third Sides are thin, and growing up on that rock taught "
      + "you to hear what is on the other side of them."
  },
  {
    id: "origin.kelpbay", name: "Kelp Bay", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 8, knowHow: "docks, cartels and who is worth trusting on a bad night", item: "Lantern",
      feature: "Small Hands" },
    lore:
      "You grew up in cobbled alleys under standing fog, hung with blue lanterns for the bars, red "
      + "for the brothels and green for the business nobody names, over the smell of fermenting "
      + "kelp.\n\nIt was an insignificant port until it became the only one left on the west coast and "
      + "the only way to Hyrlock. Three shipping companies run the voyages and do not like each "
      + "other. People arrive to get rich on the blood tax run, and a good many of them do not come "
      + "back. You learned quick hands and who is worth trusting on a bad night."
  },
  {
    id: "origin.hyrlock", name: "Hyrlock", after: ["root"], free: true, exclusive: "origin",
    grants: { gold: 20, knowHow: "blood magic, castes and what the tax is really for", item: "Ritual Supplies" },
    lore:
      "You were born under the Red Tower, fifty metres of it at the top of Mander Cliff, over a "
      + "terraced city on an island a week's sailing from anywhere.\n\nEvery district and enclave on "
      + "Firma pays Hyrlock an annual tax in goods and thralls to keep the enchantments up, and all "
      + "the power on the island sits in that tower. Under the mages are the administrators and the "
      + "merchants, under them the workers, and under them the thralls, who are bred. Wherever you "
      + "stood in that, you grew up knowing exactly where it was."
  },


  /* -------------------------------------------- */
  /*  What you did before                         */
  /* -------------------------------------------- */

  /**
   * **Background: one trade, taken at creation and never a level.**  [BUILT 2026-11-13]
   *
   * Written to backgrounds.md's own template, which was three placeholder examples and a promise
   * that every background gives the same five parts. Four of the five are nodes' work already --
   * two skill cards, a feature, a training, a know-how -- and the fifth is the **trained tool**,
   * which the template says gear always includes.
   *
   * **That last one was missed and the suite caught it.** A training uncaps a tool's bonus, so a
   * training on a tool nobody owns changes no number until somebody goes shopping: the graph
   * already held *a node that teaches a tool training must issue the tool*, with crossings as the
   * only exception, and twelve backgrounds walked straight into it. The rest of the starting gear
   * is still a conversation at the table, because what else you own at creation is what the GM has
   * let you buy.
   *
   * `free` and `exclusive` for the same reasons Origin is: it is true of you before the first
   * level is spent, and you had one childhood. Taking one shuts the other eleven for good.
   *
   * **Where first, then what.**  [CHANGED 2026-11-14]
   *
   * It was: *an origin is the place and a background is the trade, and nothing couples them* --
   * every occupation hung off Birth beside every origin, so the two sat on one layer of the map
   * and a player met twenty-two doors at once with no order to take them in. Both are things that
   * were true of you before the first level is spent, but they are not simultaneous: you were
   * somewhere before you were something.
   *
   * So an occupation now follows **the origins it could plausibly have come out of**, and
   * `after[]` is any-one-of, which is exactly the sentence wanted: *you can have come to this
   * trade from any of these places.* The pane gets the ordering for free -- origins on one layer,
   * occupations on the next -- and choosing a place narrows what you can have done there, which
   * is the part that makes the first choice mean something.
   *
   * **Every pairing is argued from worldinfo/Firma.md and nothing was invented for it.** A Miner
   * comes from the Iron's mining camps, the Furnace's workings, Saag et Haar's gem mines or Wolf
   * Peak's sulphur; a Vintner from the Ruby, where wine is the export, or from the two districts
   * that trade it. The ones that look thin are thin in the world: Velderon is a closed elven
   * embassy you do not enter without invitation, and four trades is generous for it.
   *
   * **Every origin keeps at least four occupations**, which is checked rather than eyeballed. An
   * origin that led to one would be a trap: a player picks the interesting place and finds their
   * character already decided.
   *
   * The two know-hows still never name the same situation, which is checked: an occupation that
   * handed back the know-how one of its own origins already granted would be a free part that is
   * free twice, and the coupling makes that sharper rather than looser.
   *
   * The skill cards come from the one skill pool that exists (`WARRIOR_SKILLS`), the features and
   * trainings from the item and feature catalogues. Nothing new was invented to make these work,
   * which is the test of whether the template was real.
   */
  {
    id: "background.soldier", name: "Soldier", after: ["origin.core", "origin.fiord", "origin.iron", "origin.amber",
      "origin.wolfpeak", "origin.echterhof", "origin.regensburg", "origin.triple"], free: true, exclusive: "background",
    grants: {
      gold: 4,
      skill: ["Soldier's Learning", "Set Your Feet"], skillTag: "Soldiering",
      feature: "Steady", item: ["Repair Kit", "Spear", "Leather Armour"],
      knowHow: "military matters, soldiers and camps"
    },
    lore:
      "Somebody drilled you until it stopped being a decision. Every district hires soldiers and "
      + "the Amber sells nothing else, so where you served says as much about you as that you "
      + "did.\n\nWhat it left you is not courage, which nobody can train. It is the habit of standing "
      + "in the place you were told to stand while something is coming at it."
  },
  {
    id: "background.urchin", name: "Street Urchin", after: ["origin.core", "origin.fiord", "origin.iron", "origin.saag",
      "origin.echterhof", "origin.kelpbay", "origin.xtchaargh"], free: true, exclusive: "background",
    grants: {
      gold: 0,
      skill: ["Out of the Light", "Nimble Fingers"], skillTag: "Streetwise",
      /* [RULED 2026-12-27] Two knives: earlier than Two Blades, and on another path. */
      feature: ["Agility Mastery", "A Knife in Each Hand"], item: ["Lockpicks", "Dagger"],
      knowHow: "streets, alleys and the poor of big cities"
    },
    lore:
      "You grew up in the parts of a city that are on no map the city admits to: the slums over "
      + "the rock under Geistburg, the back of Black Harbour, the Rote nobody collects rubbish "
      + "from.\n\nBeing small and fast was not a tactic, it was the whole of it. You know which doors "
      + "are never locked, and which of them it is worth being caught behind."
  },
  {
    id: "background.acolyte", name: "Acolyte", after: ["origin.core", "origin.fiord", "origin.amber", "origin.wolfpeak",
      "origin.saag", "origin.solemn", "origin.triple", "origin.hyrlock"], free: true, exclusive: "background",
    grants: {
      gold: 3,
      skill: ["The Loud Voice", "Read the Signs"], skillTag: "Religion",
      feature: "Lore Mastery", item: ["Healer's Kit", "Mace"],
      knowHow: "temples, rituals and clergy"
    },
    lore:
      "You were raised in a temple, or given to one: the Eternal God in the Core, the Five in the "
      + "Fiord, the Fire on Wolf Peak, Aecht in Saag et Haar. Which god you served then is a "
      + "different question from which one you serve now.\n\nYou can read, which most of Firma cannot, "
      + "and you were taught to say words in the right order in front of frightened people. Both "
      + "turn out to be useful well outside a temple."
  },
  {
    id: "background.sailor", name: "Sailor", after: ["origin.fiord", "origin.ruby", "origin.amber", "origin.kelpbay",
      "origin.hyrlock", "origin.solemn"], free: true, exclusive: "background",
    grants: {
      gold: 8,
      skill: ["Keep Your Footing", "Heave"], skillTag: "Seamanship",
      feature: "Quick", item: ["Climbing Rope", "Dagger"],
      knowHow: "ships, harbours and the sea"
    },
    lore:
      "You worked the water. The Fiord lands most of the continent's fish and the Ruby's coast "
      + "feeds its cities, so there is work for anybody who can keep their feet on a wet deck.\n\nThe "
      + "Salt Barons are gone and their arrangements are not. Whether you were crew, smuggler or "
      + "both depended mostly on who was asking at the time."
  },
  {
    id: "background.miner", name: "Miner", after: ["origin.iron", "origin.furnace", "origin.saag", "origin.wolfpeak"], free: true, exclusive: "background",
    grants: {
      gold: 5,
      skill: ["Break It", "Set Your Feet"], skillTag: "Mining",
      feature: "Might Mastery", item: ["Hunting Traps", "Mace"],
      knowHow: "stone, tunnels and what is under the ground"
    },
    lore:
      "You dug: in the Mouse Mountains above the Hyena Desert, in the Spear Mountains, or on one "
      + "of the roads being cut between districts. The Iron's mining is also why the East Road is "
      + "the least safe road: dig far enough and something comes through.\n\nYou know how a tunnel is "
      + "held up, how it sounds before it stops being held up, and what to do in the dark when it "
      + "does."
  },
  {
    id: "background.caravan", name: "Caravan Guard", after: ["origin.core", "origin.ruby", "origin.iron", "origin.amber",
      "origin.regensburg", "origin.triple"], free: true, exclusive: "background",
    grants: {
      gold: 4,
      skill: ["Sharp Eyes", "Keep Your Footing"], skillTag: "Caravan Travel",
      feature: "Alert", item: ["Repair Kit", "Shortbow", "Leather Armour"],
      knowHow: "roads, caravans and the country between towns"
    },
    lore:
      "You guarded caravans. Everything between the districts moves by road or does not move: the "
      + "West Road is a tunnel with cities in it, the Cracked Road is limestone and not safe, and "
      + "the East Road has the Night Express running through its own coal smoke because nothing else "
      + "will.\n\nYou slept badly for money. What you learned was not fighting; it was noticing, which "
      + "is the half that keeps a caravan whole."
  },
  {
    id: "background.vintner", name: "Vintner", after: ["origin.core", "origin.fiord", "origin.ruby", "origin.kelpbay"], free: true, exclusive: "background",
    grants: {
      gold: 12,
      skill: ["The Loud Voice", "Inspiration"], skillTag: "Trade",
      feature: ["Good Name", "Dressed for It"], item: ["Gaming Set", "Dagger"],
      knowHow: "merchants, prices and a bad bargain"
    },
    lore:
      "You sold wine. The Ruby's hills are warm and its wine is what the district is known for, "
      + "and selling it meant a season on the roads with something fragile and valuable.\n\nYou can "
      + "judge what a thing is worth and what the person in front of you thinks it is worth. Those "
      + "are two numbers, and the gap between them is the trade."
  },
  {
    id: "background.forester", name: "Forester", after: ["origin.amber", "origin.furnace", "origin.wolfpeak", "origin.xtchaargh"], free: true, exclusive: "background",
    grants: {
      gold: 3,
      skill: ["Out of the Light", "Sharp Eyes"], skillTag: "Woodcraft",
      feature: "Good Aim", item: ["Hunting Traps", "Shortbow"],
      knowHow: "game, snares and what has passed this way"
    },
    lore:
      "You worked the woods. The Amber is wet conifer forest broken by lakes and bog, and most of "
      + "it is nobody's. Timber was the export until the Furnace fell and took the routes with it; "
      + "what is left is hunting, and the forest barons who are broken but not gone.\n\nTrolls live in "
      + "those woods. Reading the ground was never a hobby for you: it is how you find out what is "
      + "ahead of you before it finds out about you."
  },
  {
    id: "background.guild", name: "Guild Apprentice", after: ["origin.core", "origin.ruby", "origin.iron", "origin.furnace",
      "origin.regensburg", "origin.hyrlock", "origin.solemn"], free: true, exclusive: "background",
    grants: {
      gold: 4,
      skill: ["Break It", "The Mender's Hand"], skillTag: "Crafting",
      feature: "Wits Mastery", item: ["Lockpicks", "Dagger"],
      knowHow: "workshops, apprentices and a master's temper"
    },
    lore:
      "You were apprenticed to a guild. The Furnace's refugees founded engineering guilds in every "
      + "surviving district, and a guild takes children: seven years of fetching, grinding and being "
      + "shouted at, and somewhere in it you learned how things come apart.\n\nYou did not finish, or "
      + "you would not be here. What you have is the hands, the eye, and an unfinished indenture "
      + "somebody may still remember."
  },
  {
    id: "background.healer", name: "Hedge Healer", after: ["origin.fiord", "origin.ruby", "origin.iron", "origin.amber",
      "origin.echterhof", "origin.solemn", "origin.triple"], free: true, exclusive: "background",
    grants: {
      gold: 2,
      skill: ["The Mender's Hand", "Read the Signs"], skillTag: "Medicine",
      feature: "Lore Mastery", item: ["Healer's Kit", "Dagger"],
      knowHow: "sickness, herbs and a village with no physician"
    },
    lore:
      "Most of Firma has no physician and never will. What it has is somebody in the village who "
      + "knows which leaf, who has set bones before, and who is sent for at night.\n\nThat was you, or "
      + "the person who raised you and taught you. It is not magic and it is not respected, and it "
      + "is the only thing between a farming village and whatever is going around."
  },
  {
    id: "background.sharp", name: "Card Sharp", after: ["origin.core", "origin.ruby", "origin.iron", "origin.echterhof",
      "origin.kelpbay", "origin.xtchaargh"], free: true, exclusive: "background",
    grants: {
      gold: 12,
      skill: ["Nimble Fingers", "A Borrowed Name"], skillTag: "Gambling",
      feature: "Tough", item: ["Gaming Set", "Dagger"],
      knowHow: "gambling houses, marks and a crooked table"
    },
    lore:
      "You played cards for a living: in Sol, where everything is permitted, or at the back of any "
      + "inn on any road. A deck is honest; the hands holding it are the variable.\n\nWhat it left you "
      + "is not dexterity. It is that you have been found out before, in a room with no other door, "
      + "and you walked out of it."
  },
  {
    id: "background.porter", name: "Porter", after: ["origin.core", "origin.fiord", "origin.ruby", "origin.iron",
      "origin.furnace", "origin.saag", "origin.kelpbay", "origin.hyrlock",
      "origin.xtchaargh", "origin.regensburg"], free: true, exclusive: "background",
    grants: {
      gold: 5,
      skill: ["Heave", "Set Your Feet"], skillTag: "Hauling",
      feature: "Packhorse", item: ["Climbing Rope", "Mace"],
      knowHow: "loads, markets and what a thing weighs"
    },
    lore:
      "You carried things. Somebody has to: on the mesa it goes up by cable car and at both ends "
      + "of that it goes on a back; in Sammel it crosses between sealed quarters; in the Amber it "
      + "goes where no cart will.\n\nIt is the least regarded trade there is, and it taught you more "
      + "about weight than anyone you will meet, which this game happens to measure."
  },

  /* --- the four Ways, all of them on your frontier for life (leveling 6) --- */
  {
    id: "shade", name: "Way of Shade", after: [
      "background.soldier", "background.urchin", "background.acolyte", "background.sailor",
      "background.miner", "background.caravan", "background.vintner", "background.forester",
      "background.guild", "background.healer", "background.sharp", "background.porter"
    ],
    grants: { skill: ["The Quiet Way"] }, title: "Shade",
    axis: "Position", resource: "halves",
    lore:
      "Shade chooses the ground before anybody swings. Its cards spend **halves**, the second "
      + "action in a turn, and buy back **position**: reach, cover, and the step that was not there "
      + "a moment ago.\n\n**Shade** is also what you are called once you walk in: a name, not a power. "
      + "What the Way does comes with its cards and with the titles further in. It is the narrow, "
      + "deep Way: a few titles stand close to the start and the rest wait far behind them, so your first "
      + "step commits you to very little, and your depth is a long walk rather than a wide choice."
  },
  {
    id: "strength", name: "Way of Strength", after: [
      "background.soldier", "background.urchin", "background.acolyte", "background.sailor",
      "background.miner", "background.caravan", "background.vintner", "background.forester",
      "background.guild", "background.healer", "background.sharp", "background.porter"
    ],
    grants: { skill: ["Set Against It"] }, title: "Warrior",
    axis: "Position", resource: "weight",
    lore:
      "Strength takes mass that is already moving and makes it somebody else's problem. Its cards "
      + "spend **weight**, what you carry and what carrying it costs you, and turn it into "
      + "**position** the other side does not get to choose: ground held, a line that does not move, "
      + "a blow that arrives whether it was answered or not.\n\n**Warrior** is what you are called "
      + "once you walk in: a name, not a power. What the Way does comes with its cards and with the "
      + "titles further in. It is the broad Way: most of its titles are reachable from more than "
      + "one direction, so an early step here shuts almost nothing. It raises what your deck "
      + "may hold rather than cutting it down: you take more and get heavier, and you do not get "
      + "neater."
  },
  /*
   * **Both of these grant two slots, and neither did.** way-cards 1.4 says it in one line -- *a
   * first Way of Mind or Way of Faith node grants 2 spell slots* -- and `spellSlots.base` starts
   * at 0 for everyone, so a character who had walked into Way of Mind could prepare nothing at
   * all. Two is the smallest number that is a decision: one strength-2 formula, or two 1s.
   *
   * **[RULED 2026-12-13] And both hold one more skill card.** The two Ways whose trade is knowing
   * things -- the scholar's study and the priest's rite -- are where a skill check first gets a
   * better choice of card, so a skill hand of five arrives with the first step and a character in
   * both reaches the cap of six (leveling 4, *Skill hand size*).
   */
  {
    id: "mind", name: "Way of Mind", after: [
      "background.soldier", "background.urchin", "background.acolyte", "background.sailor",
      "background.miner", "background.caravan", "background.vintner", "background.forester",
      "background.guild", "background.healer", "background.sharp", "background.porter"
    ], title: "Scholar",
    axis: "Preparation", resource: "spell slots",
    grants: { slotLimit: 1, skill: ["The Long Study"], spellSlots: 2, skillHandSize: 1 },
    lore:
      "Mind wins by what was decided before it mattered. It spends **preparation**, the spell "
      + "slots and the formulae you set before the fight, and this first step hands you slots your "
      + "sheet had none of.\n\n**Scholar** is what you are called once you walk in. Like every casting "
      + "title, the name raises your spell slot limit; the rest of what the Way does comes with its "
      + "formulae and the schools further in. The schools wait for you, and a school is a "
      + "vocabulary rather than a rank: your depth here is in combining them, not in climbing one. "
      + "Each also asks a price written in something other than slots."
  },
  {
    id: "faith", name: "Way of Faith", after: [
      "background.soldier", "background.urchin", "background.acolyte", "background.sailor",
      "background.miner", "background.caravan", "background.vintner", "background.forester",
      "background.guild", "background.healer", "background.sharp", "background.porter"
    ], title: "Sworn",
    axis: "Support", resource: "an obligation",
    grants: { slotLimit: 1, skill: ["The Words"], spellSlots: 2, skillHandSize: 1 },
    lore:
      "Faith stands for something that is not you. It spends an **obligation**: somebody is owed, "
      + "and the Way is what they ask. It answers in **support**, what you do for the people beside "
      + "you rather than to the people in front of you.\n\n**Sworn** is what you are called once you "
      + "walk in. Like every casting title, the name raises your spell slot limit; the rest of what "
      + "the Way does comes with the god or order you swear to. It is the one Way whose next step "
      + "cannot be taken back: the gods all wait at once, and swearing to one shuts every god of "
      + "another religion for good, because here the choice of god IS the Way."
  },
  /*
   * **Way of Oblivion: twenty prunes and nothing else.**  **[BUILT 2026-12-11]**
   *
   * The graph handed out forty-eight action cards and four prunes, and a 20-card ceiling was the
   * only thing holding a deck's shape -- a ceiling nothing raised and the engine never enforced.
   * The ceiling is gone (core-rules 8), so taking cards OUT needed a home, and it is a Way rather
   * than a scattering of swaps: a level spent here is a level not spent getting stronger, which is
   * exactly the price a trim should cost, and a player who never wants one never meets it.
   *
   * **Two lines of ten, and they do not mix.** `oblivion.forget` prunes a card; `oblivion.mend`
   * lifts a permanent injury. A prune used to offer either from one list, which made the rarest
   * reward in the game a choice between shaping a deck and healing a Maiming (leveling 4).
   *
   * **The Way node grants nothing.** It is a level like any node, and walking into a Way is a
   * decision. No title anywhere on it: Oblivion takes things away, so it never says who you are,
   * and `titleOf` keeps reading your real Way.
   *
   * **`needs` is the one field only this Way uses.** A node that would remove something is refused
   * while there is nothing to remove -- a card prune on a deck at its floor, an injury prune with
   * no injury -- because otherwise the pane offers a level spent on a notification
   * (`nothingToRemove`, graph.mjs).
   */
  {
    id: "oblivion", name: "Way of Oblivion", after: [
      "background.soldier", "background.urchin", "background.acolyte", "background.sailor",
      "background.miner", "background.caravan", "background.vintner", "background.forester",
      "background.guild", "background.healer", "background.sharp", "background.porter"
    ],
    lore:
      "You forget on purpose. Oblivion gives you nothing new: every step down it takes something "
      + "away, and that is the whole of what it is for.\n\nTwo roads leave it. One forgets the "
      + "**cards** you no longer play, one at a time, so the deck you hold is the deck you meant. "
      + "The other sets down a **permanent injury**, the limp or the hand that will not close, for "
      + "good. Walk either as far as you like and leave whenever you want; each step is a level you "
      + "did not spend getting stronger, and that is the price."
  },

  /* --- the Shade trunk: three ordinary nodes before the first title --- */
  /*
   * A card AND a prune, which section 4 says is how a branch keeps a deck from drifting upward
   * every level without spending a whole level on pruning. It sits on the trunk rather than on the
   * Cutpurse run on purpose: Cutpurse paid in deck size when this was placed, and handing its own
   * branch a prune would have refunded the price. It pays in a slot kept free since 2026-12-27,
   * and the trunk is still the right place: every Shade character gets the one chance.
   */
  {
    id: "shade.footwork", name: "Footwork", after: ["shade"],
    grants: { card: "Measure", prune: 1 }
  },
  /*
   * **A node that teaches a tool training issues the tool.**  **[BUILT 2026-11-08]**
   *
   * leveling.md 4 describes a training as *a tool type, at the full bonus* -- and an uncapped
   * bonus on a tool nobody owns is a reward worth nothing until somebody goes shopping. The suite
   * already counts the trainings that **change no number anywhere**; for the six that do reach a
   * tool, the number only existed if the character happened to have bought it.
   *
   * So: one sentence applied seven times rather than seven gifts. **Trained and issued.** Every
   * one is a tool between 5 and 30 gold -- the cheap end of the catalogue -- because what is being
   * fixed is a reward that read as empty, not a reward that was too small.
   *
   * **It stops at tools, deliberately.** A service weapon or a suit of armour is the obvious next
   * thought, and the answer is no: a weapon and armour are **measured** numbers -- Plate wins
   * 100.0% of the published fights -- so issuing one moves the fight this whole game is balanced
   * against, and would want measuring before it wanted writing. A tool changes a check nobody has
   * simulated and caps at +2. The line is between a number this project has pinned and one it has
   * not, which is the only line worth drawing here.
   *
   * **And not on a crossing**, which is where this first went wrong. leveling.md 1 prices a crossing
   * in *access, not in grants* -- the cards are behind the title it opens -- and two of the seven
   * nodes that teach a tool training are crossings. Issuing there put the reward curve flat between
   * levels 9 and 10, which is how the rule got found: the suite asserts the back half does not
   * taper, and an item is worth as much as a card.
   */
  { id: "shade.quiet", name: "Quiet Hands", after: ["shade.footwork"],
    grants: { item: "Lockpicks", knowHow: "locks, and the picks that open them", expertise: "shadow" } },
  { id: "shade.patience", name: "Patience", after: ["shade.quiet"], grants: { health: 1 } },

  /* --- the three titles off the trunk --- */
  {
    id: "shade.thief", name: "Thief", after: ["shade.patience"], title: "Thief",
    axis: "Control", resource: "a slot kept free",
    signature: "The Opening", tactic: "Never Where You Looked",
    grants: { skill: ["Pockets"], feature: ["The Opening", "Light Fingers"] },
    /* [RULED 2026-12-29] A miss on you leaves the attacker Off-Balance. */
    tacticGrants: { missOpens: true },
    lore:
      "Not a burglar and not a cutpurse -- the one who is in the room and should not be, and whose "
      + "whole art is that nobody looks where the thing actually is.\n\nYou pay for it in a **slot "
      + "kept free**. An empty hand is the price of being able to take the opening when it appears "
      + "rather than the turn after, and a Thief who has filled every slot has stopped being one."
  },
  {
    id: "shade.scout", name: "Scout", after: ["shade.patience"], title: "Scout",
    axis: "Support", resource: "being alone",
    signature: "Point Man", tactic: "Furthest Forward",
    tacticGrants: { rules: ["furthestForward"] },
    grants: { skill: ["Dead Ground"], card: "Point Man" },
    lore:
      "The one who is already a mile ahead and has been since dawn. A scout is not a sneak: the job "
      + "is to see and come back, and most of it happens before anybody draws anything.\n\nThe "
      + "resource is **being alone**, which is the strangest price on this Way and the most honest. "
      + "What you can do no one else can reach, and what reaches you comes to one person with nobody "
      + "beside them."
  },
  {
    id: "shade.duellist", name: "Duellist", after: ["shade.patience"], title: "Duellist",
    axis: "Reactions", resource: "halves",
    signature: "Named", tactic: "One at a Time",
    tacticGrants: { rules: ["oneAtATime"] },
    /*
     * **The price, measured and built.**  **[RULED 2026-12-13]** *No shield, ever*, and one card
     * whose weak half is still a weapon. Re-measured once shields started stacking with parries
     * (sim/analysis-2026-12-13.md): the shield is worth 3-5 points, and *Off-Hand Blow* buys it
     * back -- +1.6 / +5.3 / -0.1 against Leather and a shield. Two such cards were +12.3.
     */
    refuses: ["shield"],
    grants: { skill: ["Read the Room"], card: ["Named", "Off-Hand Blow"], feature: "Two Blades" },
    lore:
      "A formal fighter in a Way full of informal ones. The Duellist names an opponent and fights "
      + "that opponent, and the courtesy is not politeness -- it is a narrowing.\n\nYou spend "
      + "**halves**: the second action of a turn goes on watching rather than on doing, which is what "
      + "buys the reaction. One at a time is a tactic and also a limitation, and against three people "
      + "it is the latter."
  },

  /* --- Thief's three --- */
  { id: "shade.thief.wait", name: "The Wait", after: ["shade.thief"], grants: { card: "Cut and Run" } },
  {
    id: "shade.thief.shadowing", name: "Shadowing", after: ["shade.thief.wait"], bespoke: true,
    grants: { knowHow: "following someone through a city without being seen",
      feature: "Shadow Mastery" }
  },
  {
    /*
     * The one node in the graph that requires ALL of its prerequisites, which is leveling 5a's
     * "depth takes commitment" made real: specializations.md says a dabbler reaches the first node
     * of anything and only an investment reaches Assassin, so Assassin wants two of Thief's three
     * runs walked rather than one. It is also the only content that exercises the `all` flag, and
     * an untested flag is a flag that does not work.
     */
    id: "shade.assassin.held", name: "The Held Knife", after: ["shade.assassin"],
    grants: { card: "The Held Knife" }
  },
  {
    id: "shade.assassin", name: "Assassin", all: true,
    after: ["shade.thief.shadowing", "shade.thief.crowds"], title: "Assassin",
    axis: "Tempo", resource: "Spent",
    signature: "One Opening", tactic: "From Behind",
    tacticGrants: { rules: ["fromBehind"] },
    grants: { card: "One Opening" },
    lore:
      "The last thing learned on this road, and the trade with the shortest working day. An "
      + "assassin's "
      + "fight is already decided before the first card; what follows it is tidying.\n\nThe price is "
      + "**Spent** -- cards that do not come back until a rest. You buy one certainty and pay for it "
      + "across the rest of the day, which is why an assassin who has to fight twice is in trouble."
  },

  { id: "shade.thief.crowds", name: "Crowds", after: ["shade.thief"], grants: { card: "Second Knife" } },
  {
    /* specializations.md demotes Fence to a cluster of minor nodes on the way to Cutpurse. */
    id: "shade.thief.fence", name: "Fence", after: ["shade.thief.crowds"], bespoke: true,
    grants: { knowHow: "valuing stolen goods, and the contact who buys them" }
  },
  {
    id: "shade.cutpurse", name: "Cutpurse", after: ["shade.thief.fence"], title: "Cutpurse",
    /* [RULED 2026-12-27] It paid in deck size while Up the Sleeve took a card into your deck. It
     * takes an item now, so the price is the room to put it in -- Thief's own price, deepened,
     * which keeps Assassin, Cutpurse and Burglar apart on both halves (specializations.md). */
    /* [RULED 2026-12-27] Position, not Deck shape: nothing it does touches a deck. Its crossing
     * goes to Acrobat now (specializations). [RULED 2026-12-31] No Tactic: *Light Fingers* stole
     * what *Up the Sleeve* already steals. */
    axis: "Position", resource: "a slot kept free",
    signature: "Up the Sleeve",
    /* [RULED 2027-01-01] And Empty Hands, the title's second piece in place of a Tactic. */
    grants: { card: "Up the Sleeve", feature: "Empty Hands" },
    lore:
      "A crowd specialist. The Cutpurse works in markets, processions and the press at a "
      + "city gate, and the whole trade is to be the least interesting person "
      + "present.\n\n**A slot kept free** is the resource: what you lift has to go somewhere, so "
      + "the hand or the belt you leave empty is the pocket you steal into. The cost is that an "
      + "empty slot is a weapon or a tool you are not carrying, and a Cutpurse meets that "
      + "eventually."
  },

  { id: "shade.thief.ropework", name: "Ropework", after: ["shade.thief"], grants: { item: "Climbing Rope", knowHow: "rope, knots and a climb in the dark" } },
  { id: "shade.thief.night", name: "Night Work", after: ["shade.thief.ropework"],
    /* [RULED 2026-12-27] Carry is kilograms against a 40 kg base: +1 was a slot's worth of number. */
    grants: { carry: 5, mastery: "shadow" } },
  {
    id: "shade.burglar", name: "Burglar", after: ["shade.thief.night"], title: "Burglar",
    axis: "Preparation", resource: "weight",
    signature: "The Kit", tactic: "Through the Window",
    /* [RULED 2026-12-30] Both halves: difficult ground is free, and the reach walk lets the
     * Burglar through an enemy whose square holds an obstacle (cover ground). */
    grants: { item: "The Kit" },
    /* The Tactic's own rule, which goes when a deeper title replaces the Tactic (graph.mjs). */
    tacticGrants: { ignoresGround: ["difficult"], rules: ["throughWindow"] },
    lore:
      "Doors, locks, windows, roofs and the half-hour before any of it that nobody sees. A "
      + "burglar's skill is logistics; the climbing is the easy part.\n\nYou spend **weight**, "
      + "because the kit is the trade and the kit is heavy. Everything that gets you through a window "
      + "is something you are carrying when it goes wrong."
  },

  /* --- Scout's two --- */
  { id: "shade.scout.ranges", name: "Ranges", after: ["shade.scout"], grants: { card: "Call the Shot" } },
  { id: "shade.scout.breathing", name: "Breathing", after: ["shade.scout.ranges"], grants: { health: 1 } },
  {
    id: "shade.archer", name: "Archer", after: ["shade.scout.breathing"], title: "Archer",
    axis: "Position", resource: "range",
    signature: "Loose and Step", tactic: "Overwatch",
    grants: { card: "Loose and Step" },
    /* **[RULED 2026-12-13] Overwatch is a reaction like any other**: the Tactic gives the Archer the
     * reaction, and it is paid the way every reaction is -- one upright card from the hand and a
     * point of stamina. It was promised *without spending a card* and nothing built that; the
     * ruling is that it should not be built, because a reaction that costs nothing is a reaction
     * no other one is. A Tactic's rule goes with the Tactic (graph.mjs). */
    tacticGrants: { reaction: "overwatch" },
    lore:
      "A Shade title that wants open ground. An archer's problem is never the shot -- it is "
      + "being the thing on the hill that everybody can see.\n\n**Range** is what you spend and what "
      + "you buy: step, loose, step again, and never let the distance close. An archer in a corridor "
      + "is a person holding an awkward stick."
  },
  /*
   * **[BUILT 2026-11-09] The held shot, one node past each of the three ranged titles.**
   *
   * All three of Archer, Musketeer and Artillerist were graph LEAVES, which is the honest place
   * for this: a card whose whole value is a reaction nobody else in the game can make should be
   * the last thing a specialist reaches, not something a generalist picks up on the way past.
   *
   * The Archer's own Tactic has been called **Overwatch** since the title was written, and said
   * *once a round, when an enemy ends its movement in your line of sight and within range, Strike
   * it as a reaction* -- with no trigger in the engine that could ever raise it. The mechanism
   * exists now, and these are the cards that hold it.
   */
  { id: "shade.archer.held", name: "At Full Draw", after: ["shade.archer"],
    grants: { card: "At Full Draw" } },

  /* The other half of the ruling above: Shade's second approach gets its deep step too. */
  { id: "shade.scout.groundwork", name: "Groundwork", after: ["shade.scout"],
    grants: { restTokens: 1, focus: 1, expertise: "wits" } },
  {
    /* And Spy, the second of the three demoted professions. */
    id: "shade.scout.spy", name: "Spy", after: ["shade.scout.groundwork"], bespoke: true,
    /* The same tongue from the other side: a scholar reads Imperial and a spy speaks it. Two
     * nodes may teach one language, and `learned` dedupes them (data/actors.mjs). */
    grants: { knowHow: "courts and crowded cities", language: "Imperial" }
  },
  {
    id: "shade.trapmaker", name: "Trapmaker", after: ["shade.scout.spy", "shade.cross.wire"],
    title: "Trapmaker",
    axis: "Preparation", resource: "a turn spent early",
    /* [RULED 2026-12-31] No Tactic: a trail behind you was a fugitive's, not a trapmaker's. The
     * craft is a skill tag instead, so finding, making safe and lifting a trap earns advantage. */
    signature: "Set",
    /* [RULED 2027-01-01] And Two Rooms Ago, the title's second piece in place of a Tactic. */
    grants: { card: "Set", skillTag: "Trapcraft", feature: "Two Rooms Ago" },
    lore:
      "Patience as a weapon. A trapmaker does not win the fight they are in; they win the one they "
      + "arranged two rooms ago.\n\nThe price is **a turn spent early** -- a turn that does nothing "
      + "while it is happening, which is the hardest thing in this game to spend. Set on the wrong "
      + "ground and you have simply skipped a turn."
  },

  /* --- Duellist's four --- */
  { id: "shade.duellist.balance", name: "Balance", after: ["shade.duellist"], grants: { card: "Light Feet" } },
  { id: "shade.duellist.tumbling", name: "Tumbling", after: ["shade.duellist.balance"],
    grants: { knowHow: "falling", feature: "Agility Mastery" } },
  {
    id: "shade.acrobat", name: "Acrobat", after: ["shade.duellist.tumbling", "shade.cross.ledges", "shade.cross.crowd"],
    title: "Acrobat", axis: "Position", resource: "weight",
    signature: "Over and Past", tactic: "Never Cornered",
    tacticGrants: { rules: ["neverCornered"] },
    grants: { card: "Over and Past" },
    lore:
      "Vertical. Over a table, off a wall, through the gap two people left between them -- an "
      + "acrobat treats a room as a surface rather than a floor.\n\n**Weight** again, and for the "
      + "opposite reason to the Burglar's: you spend it by not carrying it. Nothing an acrobat owns "
      + "is heavy, and nothing an acrobat does works in armour."
  },

  { id: "shade.duellist.timing", name: "Timing", after: ["shade.duellist"], grants: { card: "Mock" } },
  {
    /* Politician, the third. It sits on the way to Bard, which is where the room already was. */
    id: "shade.duellist.politician", name: "Politician", after: ["shade.duellist.timing"], bespoke: true,
    /*
     * **This node paid twice for one idea and one of the payments was nought.** It granted a
     * know-how about a room that has made up its mind AND a training in `oratory`, and no tool in
     * the catalogue names oratory -- so skill-rules 2's cap could never bite and the training
     * changed no number. Dropping it would have left the node paying once; what replaced it is the
     * reward the situation was already asking for.
     *
     * **A mastery was the obvious replacement and a declared rule said no.** A politician's edge is
     * that they read a room without being asked, which is a mastery exactly -- but masteries were
     * **one per Way** and expertises **two per Way**, on purpose: *every Way scales its own
     * approaches, and nobody scales all six.* Shade had both of each already, so the fitting reward
     * was the unavailable one, and an invariant that only holds until it is inconvenient is not an
     * invariant.
     *
     * **[STILL NO, 2026-12-05]** The mastery rule moved -- a Way may now go deep on **both of its
     * own** approaches, because a trap deck arrived that could only be resisted with approaches
     * levelling could not touch (see the ruling over the origins). It did not move far enough to
     * help here: Shade's two are **shadow** and **wits**, and both now have their mastery. A
     * politician's room is **presence**, which belongs to Mind and Faith, and *nobody scales an
     * approach that is not theirs* is the half of the old rule that did not change.
     *
     * **A language is the rung-1 reward the node can have, and it is the right one anyway.**
     * leveling 4 places a language *where its speakers are studied* and calls Imperial *the
     * diplomatic lingua franca*; a politician speaking it needs no further argument. Two nodes
     * already teach it -- a scholar's *Letters* and a spy's *Spy* -- and a language granted twice is
     * one language, because `learned` dedupes, so a third teacher costs nothing. The Duellist run
     * is the only route to this node and it passes neither of the other two.
     */
    grants: { knowHow: "a council chamber that has already decided", language: "Imperial" }
  },
  {
    id: "shade.bard", name: "Bard", after: ["shade.duellist.politician"], title: "Bard",
    axis: "Reactions", resource: "someone else's turn",
    signature: "Needle", tactic: "The Running Commentary",
    tacticGrants: { rules: ["commentary"] },
    grants: { card: "Needle" },
    lore:
      "A fighter who talks. The Bard is the one title here that works on the other side's "
      + "attention, and the heckling is the mechanism rather than the flavour.\n\nYou spend "
      + "**somebody else's turn**, which is unique in the game: the Bard is at their most dangerous "
      + "when it is not their go, and at their most useless the moment a fight becomes a straight "
      + "exchange."
  },

  { id: "shade.duellist.nerve", name: "Nerve", after: ["shade.duellist"], grants: { card: "Roll With It", health: 1 } },
  {
    /*
     * **Luck belongs to Way of Shade, and this is the node it belongs to.**  **[BUILT 2026-12-05]**
     *
     * *No Worse Than That* makes your **-2** fate card read as **±0** (core-rules 6), and it is
     * the first thing in the game that varies the twenty cards every character owns identically.
     * Where it goes was the one question the measurement could not answer
     * (../../../../sim/analysis-2026-12-05.md prices it at +0.3 / +2.8 / +4.5 / +3.1, a point of
     * stamina almost row for row).
     *
     * This node already knows *games of chance, and who is cheating at them*, and the title it
     * opens is the **Gambler**, whose axis is **deck shape** and whose declared resource is **the
     * fate deck**. A character walking this run is the one the swap was written for, and no other
     * node in the graph is about the fate deck at all.
     *
     * **Level 7**, which is outside the levels 5b pins the reward curve over, so the taper is
     * untouched. It is a **crossing** as well as a grant, and that is allowed: leveling 4's rule is
     * that a crossing issues no **tool**, not that it hands over nothing -- this node has always
     * paid a know-how.
     *
     * **One swap per character, ever** (leveling 4's Luck row). The Miss is the deck's other weak
     * card and nothing grants it, for the reason that row gives.
     */
    id: "shade.duellist.cards", name: "Card Sense", after: ["shade.duellist.nerve"], bespoke: true,
    grants: { knowHow: "games of chance, and who is cheating at them",
      feature: "No Worse Than That" }
  },
  {
    id: "shade.gambler", name: "Gambler", after: ["shade.duellist.cards"],
    title: "Gambler", axis: "Deck shape", resource: "the Fate deck",
    signature: "Double or Nothing", tactic: "The Long Odds",
    tacticGrants: { rules: ["longOdds"] },
    grants: { card: "Double or Nothing" },
    lore:
      "The player who has read the Fate deck and knows what is left in it. A gambler is not "
      + "reckless -- reckless is what it looks like from outside.\n\n**The Fate deck** is the "
      + "resource, and this title treats the game's own randomiser as something to be "
      + "spent. Double or nothing is an honest name: the losses are real and they are supposed to be."
  },

  { id: "shade.duellist.letters", name: "The Primer", after: ["shade.duellist"],
    grants: { knowHow: "reading and writing", spell: "The Shut Mouth" } },
  {
    id: "shade.duellist.formula", name: "The First Formula", after: ["shade.duellist.letters"],
    /* [RULED 2026-12-25] A Half-mage's formulas are a mix of schools, one picked up per node. */
    bespoke: true, grants: { card: "Blade and Word", spellSlots: 1, spell: "The Long Step" }
  },
  {
    id: "shade.half-mage", name: "Half-mage", after: ["shade.duellist.formula"], title: "Half-mage",
    axis: "Preparation", resource: "spell slots",
    signature: "One Trick", tactic: "One Hand Free",
    /*
     * *One Hand Free* says **casting never needs a hand free**, which is the same flag Vax's gift
     * sets and was not set here. A Half-mage is the one caster in the game whose whole shape is a
     * blade in one hand and a formula in the other, and the rule that shape exists to beat was
     * still applying to them.
     */
    grants: { slotLimit: 1, spellSlots: 2, feature: "One Trick", spell: "Slippery" },
    /* The Tactic's own rule, which goes when a deeper title replaces the Tactic (graph.mjs). */
    tacticGrants: { freehandCast: true },
    lore:
      "One trick, learned properly, in a Way that has no magic. The Half-mage is what "
      + "happens when a Shade goes and asks.\n\n**Spell slots** on a sheet that was not built "
      + "for them, which is why there is one and not three. The hand stays free, because a "
      + "Half-mage who needs both hands has stopped being a Shade and has not become a mage."
  },

  /*
   * --- the three cross edges, each a short chain of its own
   *
   * None of them grants a card. A crossing teaches you about the other trade; the cards are behind
   * the title, which is the whole of leveling 1's "a cross edge to a title is cheap, past one is
   * the leak".
   */
  /* [RULED 2026-12-27] The Cutpurse's crossing goes to Acrobat on Position; it went to Gambler on
   * Deck shape while the Cutpurse still took cards into its deck. */
  { id: "shade.cross.crowd1", name: "The Crush", after: ["shade.cutpurse"], grants: { knowHow: "a borrowed face that holds up in a crowd" } },
  {
    id: "shade.cross.crowd", name: "Fairground", after: ["shade.cross.crowd1"], bespoke: true,
    grants: { knowHow: "the fairground tumblers, and how they cross a crowd that wants to touch them" }
  },

  { id: "shade.cross.wire1", name: "Tripwire", after: ["shade.burglar"], grants: { knowHow: "traps, and finding one before it finds you" } },
  {
    id: "shade.cross.wire", name: "The Second Door", after: ["shade.cross.wire1"], bespoke: true,
    grants: { knowHow: "where a house is weakest from the inside" }
  },

  { id: "shade.cross.ledges1", name: "Ledges", after: ["shade.burglar"], grants: { carry: 5 } },
  {
    id: "shade.cross.ledges", name: "Rooftops", after: ["shade.cross.ledges1"], bespoke: true,
    grants: { knowHow: "rooftops, and what carries weight up there" }
  }
,
/* --- the Strength trunk: three ordinary nodes before the first title --- */
  /* Expertise sits where a Way already teaches that kind of work, two per Way, in the
   * approaches skill-rules 1 says the Way is thick in. */
  /*
   * **A menu on the martial side, for the reason 4a built one on the caster side.**
   * **[BUILT 2026-11-07]**
   *
   * leveling 4a opens on *a pool larger than the nodes that draw on it is a menu nobody can order
   * from*, and it measured that against the spell lists: 147 formulas, three nodes a branch, 95 of
   * them on no node at all. The same section then calls a named grant *the right shape for a card
   * pool, where a Way's thirteen cards meet about twenty pool nodes* -- and **that sentence has
   * expired.** The martial pools hold **35** cards and **21 are on no node at all**: four of the
   * six common, nine of the fourteen Shade, eight of the fifteen Strength. Six in ten.
   *
   * So the condition is the one 4a was written for, and the answer it gives is a menu rather than
   * a card-placement pass -- its own words: *a menu node is one more node on each branch, not a
   * rewrite of the ones there.* Twenty-one named grants would have been that rewrite, and 5b's
   * curve would have had to be re-tilted around them.
   *
   * **Directly behind the Way's own title, because that is the checked rule and the first draft
   * broke it twice.** These were written hanging off all three tier-1 titles of each Way, to land
   * at level 6 in the middle band rather than on the trunk 5b records as the richest. Two rules
   * said no: a menu *sits directly behind the title whose list it offers* -- 4a's reasoning from a
   * caster's **first day** with a school -- and an edge arriving at a **minor** node from three
   * branches is a crossing arriving past a title, which 1 refuses. `faith.ordination` gets away
   * with twelve predecessors because it is a door into one room that every god opens; a menu is not
   * that shape.
   *
   * So level **2**, which is a fighter's first day with their Way, and one predecessor each.
   *
   * **The common pool keeps named grants only**: a menu sits behind the title whose list it offers
   * and the common pool is nobody's title. Its four unplaced cards stay a smaller, separate gap.
   */
  { id: "shade.repertoire", name: "What You Favour", after: ["shade"],
    grants: { choose: { from: "Shade" } } },
  { id: "shade.practice", name: "What You Practise", after: ["shade"],
    grants: { choose: { from: "Shade" } } },
  /* The Strength half of the pair above: same shape, same level, its own list. */
  { id: "strength.repertoire", name: "What You Lean On", after: ["strength"],
    grants: { choose: { from: "Warrior" } } },
  { id: "strength.just-cause", name: "A Just Cause", after: ["strength"],
    grants: { card: "Follow the Verdict" } },
  /*
   * **And the two the magical Ways could not have.**  **[BUILT 2026-11-26]**
   *
   * The paragraph above says *the martial side*, and it had to: Mind and Faith delivered the
   * thirteen schools and the twelve gods as **spells**, so neither had a card list for a menu to
   * offer. A scholar's action deck was the starter Warrior's sixteen.
   *
   * It had to change the day a prepared spell began costing a \u2726 Cast half (core-rules 4). The
   * two pools exist now, the two Way-level titles are `Scholar` and `Sworn`, and these are the
   * same node at the same level behind the same kind of title -- which is the whole argument for
   * them: the asymmetry was never a design, only a consequence of two Ways having no cards.
   */
  { id: "mind.repertoire", name: "What You Prepared For", after: ["mind"],
    grants: { choose: { from: "Scholar" } } },
  { id: "faith.repertoire", name: "What You Were Taught", after: ["faith"],
    grants: { choose: { from: "Sworn" } } },

  { id: "strength.drill", name: "Drill", after: ["strength"],
    grants: { card: "Hold the Line", expertise: "might" } },
  /*
   * **The deck cap had never been granted by anything, and this is the Way it belongs to.**
   *
   * `deckMax` is on leveling.md 4's reward list, it is named in 1 among the generic pool, the
   * accumulator has carried it since the data model was written, and **no node in the graph used
   * it** -- one wonder did (*Deep Pockets*) and that was all. Way of Shade's `footwork` puts a
   * prune on its trunk so every Shade gets one chance to drop a dead card; Strength had the mirror
   * of that reward available and empty. Shade refines its deck, Strength adds to it.
   *
   * **It goes on the March because a soldier who has marched can keep going longer**, so this node
   * grants the two things a march gives you: weight and stamina.
   *
   * > **[2026-11-12]** This paragraph used to reach that conclusion through *your action deck is
   * > your stamina*, quoting the sentence core-rules 8 no longer contains. The grant was corrected
   * > the day the rule changed and the reasoning above it was not, which is the drift this project
   * > keeps finding: a fact written in two places is a second fact. The measurement below prices a
   * > **deck cap**, which this node has not granted since that day -- it is kept as the record of
   * > why the grant moved, and reads as history rather than as a price.
   *
   * > **[MEASURED 2026-11-07] A deck cap is worth +1.5 to +4.3 in a brawl, nothing if you fill it
   * > badly, and it is NEGATIVE in a chase.** Against the published encounters (3000 fights, seed
   * > 1), filling the extra slots with the deck's best card: **+1.5** at 18 cards, **+3.3** at 20,
   * > **+4.3** at 22. Filling them with a card that does nothing in that fight: **+0.6**, **+0.1**,
   * > **-1.8** -- so the cap is permission rather than power, which is exactly what 8's grow/prune
   * > tension says it should be.
   * >
   * > **And against two spears and two bows it loses money even filled well**: 40.5 at sixteen
   * > cards, 37.6 at eighteen, 36.5 at twenty-two. The reason is the published one -- *mobility is
   * > the most valuable thing in a starter deck* -- and a bigger deck draws your one Move card less
   * > often. A cap is therefore worth most to the Way that stands and fights and worth less than
   * > nothing to the Way that has to close a gap, which is the strongest argument available for
   * > putting it here and not on the Shade trunk.
   * >
   * > **2 rather than 1** because one card measures at about +0.75, which is thin for a rung-2
   * > reward; two lands it level with the prune it mirrors.
   */
  { id: "strength.march", name: "The March", after: ["strength.drill"],
    grants: { carry: 5, stamina: 1, focus: 1, restTokens: 1 } },
  { id: "strength.scars", name: "Old Scars", after: ["strength.march"], grants: { card: "Press", health: 1 } },

  /* --- the three titles off the trunk: how you stand, how you strike, who you stand in front of --- */
  {
    id: "strength.infantry", name: "Infantry", after: ["strength.scars"], title: "Infantry",
    axis: "Position", resource: "an ally",
    signature: "Shoulder to Shoulder", tactic: "The Line",
    tacticGrants: { rules: ["theLine"] },
    grants: { skill: ["Shoulder to It"], card: "Shoulder to Shoulder" },
    lore:
      "The line. Not a hero -- a person standing next to another person, which is the whole of what "
      + "makes infantry work and the reason it is the first title on this Way.\n\nThe resource is "
      + "**an ally**: almost everything here is worth nothing alone and a great deal shoulder to "
      + "shoulder. Infantry on their own is just a tired person in heavy clothing."
  },
  {
    id: "strength.executioner", name: "Executioner", after: ["strength.scars"],
    title: "Executioner", axis: "Tempo", resource: "halves",
    signature: "Cleave to the Bone", tactic: "No Second Thought",
    grants: { skill: ["The Reputation"], feature: "Cleave to the Bone" },
    tacticGrants: { rules: ["secondThought"] },
    lore:
      "One blow, delivered correctly, to something that is already finished. The "
      + "Executioner is the most unpleasant title on offer here and it is deliberately not a "
      + "murderer's.\n\nYou spend **halves**: the whole turn goes into one action, which "
      + "means no step, no guard and no second thought. If it survives, you are standing in "
      + "front of it with nothing left."
  },
  {
    id: "strength.gladiator", name: "Gladiator", after: ["strength.scars"], title: "Gladiator",
    axis: "Reactions", resource: "Health",
    signature: "Play to the Crowd", tactic: "The Crowd Wants Blood",
    grants: { skill: ["Feet Under You"], card: "Play to the Crowd" },
    /* [RULED 2026-12-29] Parry and Block answer every hit from an adjacent enemy. */
    tacticGrants: { anyHitReacts: true },
    lore:
      "A fighter whose job is to be watched. The Gladiator plays to a crowd that may be an actual "
      + "crowd or may be two people in a tavern, and the showmanship is load-bearing.\n\n**Health** "
      + "is the resource -- you take the hit in order to be seen taking it. The crowd wants blood and "
      + "does not especially mind whose."
  },

  /* --- Infantry's four --- */
  { id: "strength.infantry.shields", name: "Shieldwork", after: ["strength.infantry"], grants: { card: "Shoulder Check" } },
  {
    /*
     * **Morale belongs to Way of Strength, and a watch is where it is learned.**
     * **[BUILT 2026-12-05]**
     *
     * *Seen Worse* takes one card off a dose of **Fear** (core-rules 8) -- which is what being hard
     * to frighten is in a game where being frightened means a card in your deck rather than a
     * number on a sheet. Strength is the Way that stands in the line, and this node already knows
     * *standing a watch, and what the night sounds like*: the feature's own text is *whatever this
     * is, you have stood in front of worse*, which is the same sentence from the other end.
     *
     * It opens the **Guardian**, whose subject is holding a place, and a figure who holds a
     * doorway is the one a fright costs most -- Fear moves you one square away from the nearest
     * enemy, and the Guardian's whole claim is that they do not move.
     *
     * **Level 7**, so outside the levels 5b measures, and a crossing that has always paid a
     * know-how (see the note over *Card Sense*).
     */
    id: "strength.infantry.watch", name: "The Watch", after: ["strength.infantry.shields"],
    bespoke: true, grants: { knowHow: "standing a watch, and what the night sounds like",
      feature: "Seen Worse" }
  },
  {
    id: "strength.guardian", name: "Guardian", after: ["strength.infantry.watch"],
    title: "Guardian", axis: "Reactions", resource: "a slot kept free",
    signature: "The Wall", tactic: "The Door",
    grants: { feature: ["The Wall", "Bulwark"] },
    tacticGrants: { rules: ["theDoor"] },
    lore:
      "Standing in a doorway. The Guardian is not a defender of people but of a *place*, and the "
      + "difference is the whole title.\n\nYou pay in **a slot kept free**, the same price as the "
      + "Thief and for the opposite reason: theirs is for taking, yours is for refusing. The door "
      + "only holds while you are not busy."
  },

  /* Mastery is the deeper step and raises what you notice rather than what you can push, so
   * one per Way, behind a title rather than on a trunk. */
  { id: "strength.infantry.load", name: "Load-Bearing", after: ["strength.infantry"],
    grants: { carry: 10 } },
  {
    id: "strength.infantry.armoury", name: "Armoury", after: ["strength.infantry.load"],
    bespoke: true, grants: { item: "Repair Kit", knowHow: "what a dent means" }
  },
  {
    id: "strength.ironclad", name: "Ironclad", after: ["strength.infantry.armoury"],
    title: "Ironclad", axis: "Deck shape", resource: "weight",
    signature: "Nothing Gets Through", tactic: "Immovable",
    /*
     * **[2026-11-16] Both halves of *Immovable*, at last.** *Forced movement never moves you, and
     * difficult ground costs you nothing* -- the second was built in ground phase 4 and the first
     * waited on forced movement existing at all, which it now does (resolve.mjs `forceMove`).
     */
    grants: { feature: "Nothing Gets Through" },
    /* The Tactic's own rule, kept with the title (graph.mjs). [RULED 2026-12-31] Armour does not
     * wade mud: the difficult-ground half went, and the Burglar keeps the climbing. */
    tacticGrants: { immovable: true },
    lore:
      "Armour as an identity. The Ironclad is slower than everything else on the board and "
      + "does not care, because the plan was never to be anywhere else.\n\n**Weight** is the "
      + "price and the point: an Ironclad raises what the deck may hold rather than cutting "
      + "it down, and gets heavier rather than neater. Immovable is a promise and a "
      + "confession."
  },

  { id: "strength.infantry.crews", name: "Crews", after: ["strength.infantry"], grants: { card: "Shoulder the Load" } },
  {
    id: "strength.infantry.siege", name: "Siegework", after: ["strength.infantry.crews"],
    bespoke: true, grants: { card: "Set Spear", knowHow: "siege engines, and the crews that work them" }
  },
  {
    id: "strength.artillerist", name: "Artillerist", after: ["strength.infantry.siege"],
    title: "Artillerist", axis: "Position", resource: "ground",
    signature: "Ranging Shot", tactic: "Ranging",
    tacticGrants: { rules: ["ranging"] },
    grants: { card: "Ranging Shot" },
    lore:
      "Engines. Bombards, swivel guns and the Furnace's leftovers -- an artillerist thinks in arcs "
      + "and in the ground the arc lands on.\n\n**Ground** is what you spend: the gun has to be "
      + "somewhere, it takes time to be somewhere, and once it is there that is where it is. The "
      + "first shot is for measuring and everybody knows it."
  },

  { id: "strength.infantry.orders", name: "Orders", after: ["strength.infantry"], grants: { card: "Lock Shields" } },
  {
    id: "strength.infantry.maps", name: "Maps", after: ["strength.infantry.orders"],
    bespoke: true, grants: { knowHow: "ground you have not walked, from a map of it" }
  },
  {
    id: "strength.tactician", name: "Tactician", after: ["strength.infantry.maps"],
    title: "Tactician", axis: "Support", resource: "halves",
    signature: "On My Call", tactic: "The Call",
    tacticGrants: { rules: ["theCall"] },
    grants: { card: "On My Call" },
    lore:
      "The one giving orders, which in this game means spending your own turn on someone else's. A "
      + "tactician's contribution is invisible on their own sheet.\n\nYou spend **halves** to do it, "
      + "and the call is only worth making if there is somebody there to answer it. The deepest "
      + "tactician alone on a board is the weakest thing on this Way."
  },

  /* --- Executioner's three --- */
  /*
   * **`riding` has a number now.**  **[RULED 2026-12-13]** It waited on mounts, and mounts are
   * built (mounts.mjs): without it, attacks from the saddle draw fate with disadvantage.
   * **[RULED 2026-12-29] Riding is a feature**, since training was removed without replacement
   * (2026-12-25) and the Seat had taught it to nobody since. The know-how is still what a rider
   * knows that no saddle gives them.
   */
  { id: "strength.exec.seat", name: "The Seat", after: ["strength.executioner"],
    grants: { feature: "Riding", knowHow: "a long ride, and what it costs the animal" } },
  {
    id: "strength.exec.stable", name: "Stablework", after: ["strength.exec.seat"],
    /* Reading an animal that has decided something is Wits, and this node already says so. */
    bespoke: true, grants: { knowHow: "a horse that is about to refuse", feature: "Wits Mastery" }
  },
  {
    id: "strength.knight", name: "Knight", after: ["strength.exec.stable"], title: "Knight",
    axis: "Position", resource: "gear you can lose",
    signature: "The Lance", tactic: "The Charge",
    tacticGrants: { rules: ["charge"] },
    grants: { card: "The Lance" },
    lore:
      "A charge, a lance and about four hundred pounds of trained animal. The Knight is the Core "
      + "District's own idea of a fighter and the Amber's idea of a joke.\n\nThe resource is **gear "
      + "you can lose** -- the lance breaks, the horse is a target, and the title is built around the "
      + "moment after the charge as much as the charge itself."
  },

  { id: "strength.exec.temper", name: "Temper", after: ["strength.executioner"], grants: { card: "Hammerblow" } },
  /*
   * **The first reward in the graph that takes something away, and the name said it first.**
   * **[BUILT 2026-11-12]**
   *
   * leveling 4 had no row for hand size at all, and the validator pinned the absence shut as a
   * decision rather than an oversight: *a key with no reward row is the correct state for a reward
   * too expensive to print.* It was too expensive because it is the dearest stat measured anywhere
   * here -- a card of it is **+0.8 / +4.0 / +7.4 / +9.6** across the four published encounters,
   * which is above every member of rung 2 and most of rung 3.
   *
   * **Priced, it fits a node.** At **-1 stamina** -- a card more in your hand, a card fewer you
   * may play -- it measures **+0.3 / +2.1 / +2.6 / +4.5**, which is about one point of Health:
   * below both of its rung-2 neighbours on three encounters and level with them on the fourth. The
   * two halves simply add (predicted +0.1/+1.7/+2.5/+4.9), so the price does what it says and
   * nothing else. At **-2** it goes negative or flat on all four and becomes a trap row, which is
   * the measurement that matters most here: the intuitive price was the wrong one.
   *
   * **And the price is paid in tempo, not in defence.** Reactions do not move (4.60 -> 4.62);
   * breaths do (1.53 -> 1.81 on the Deadly encounter). So the node reads as *a better hand, bought
   * with a third of a turn spent standing still* -- which is why it sits on the **Executioner**
   * run, whose axis is Tempo and whose resource is halves. The axis is stated in the grants.
   *
   * **Fury, which used to grant a point of Health.** The name was doing nothing mechanical and now
   * carries the whole trade: you hold more and you last less. It keeps its place on the curve and
   * loses half a rung, which the scorer reads honestly and the measurement says is about right.
   */
  { id: "strength.exec.fury", name: "Fury", after: ["strength.exec.temper"],
    grants: { handSize: 1, stamina: -1 } },
  {
    id: "strength.berserker", name: "Berserker",
    after: ["strength.exec.fury", "strength.cross.rage"], title: "Berserker",
    axis: "Deck shape", resource: "Spent",
    signature: "Red Mist", tactic: "Forward Only",
    tacticGrants: { rules: ["forwardOnly"] },
    grants: { card: "Red Mist" },
    lore:
      "Forward only. The Berserker is not angry for effect; the anger is the mechanism and it does "
      + "not have a reverse gear.\n\n**Spent** is the price -- cards gone until a rest, spent in the "
      + "first two rounds of a fight that may have five. What a berserker buys is the shape of the "
      + "fight; what it costs is everything after it."
  },

  { id: "strength.exec.powder", name: "Powder", after: ["strength.executioner"], grants: { card: "Two-Hand It" } },
  {
    id: "strength.exec.drillshot", name: "The Volley", after: ["strength.exec.powder"],
    bespoke: true, grants: { knowHow: "firearms, and keeping one clean enough to fire" }
  },
  {
    id: "strength.musketeer.held", name: "On the Rest", after: ["strength.musketeer"],
    grants: { card: "On the Rest" }
  },
  {
    id: "strength.musketeer", name: "Musketeer", after: ["strength.exec.drillshot"],
    title: "Musketeer", axis: "Preparation", resource: "range",
    signature: "Loaded Before the Bell", tactic: "The Firing Step",
    grants: { feature: "Loaded Before the Bell" },
    /* [RULED 2026-12-27] The half of the Tactic the engine has a rule for. [RULED 2026-12-31] The
     * other half, never Striking an adjacent enemy, went: a drilled shot fires calmly beside one. */
    tacticGrants: { pointBlank: true },
    lore:
      "Powder and a long reload. The best firearms on the continent come off Wolf Peak, and a "
      + "musketeer's whole discipline is the thirty seconds before anybody needs them.\n\nYou spend "
      + "**range** and buy it back: loaded before the bell is the title in four words, because a "
      + "musketeer who has to load during the fight has already lost the round that mattered."
  },

  /* --- Gladiator's two --- */
  /*
   * **[RULED 2026-12-05] A second mastery for each Way that scales two approaches of its own.**
   *
   * The rule was **one mastery per Way**, on the argument that *every Way scales its own
   * approaches, and nobody scales all six* -- and it was already used once to refuse a reward (the
   * Politician). What it meant in practice was that each Way went **deep on one of its two
   * approaches and shallow on the other**: Strength an expertise in agility and a mastery in might,
   * Shade an expertise in wits and a mastery in shadow.
   *
   * **The trap deck broke it three weeks later.** `TRAP_RESISTS` is `["agility", "shadow"]`, and a
   * mastery is the only thing in the game that raises a passive -- which is to say the only thing
   * that improves a **saving throw** (skill-rules 2). So since 2026-12-03 every trap in the game has
   * been resisted with an approach **no amount of levelling could improve**, and the same was true
   * of Wits. An expertise raises a card you choose to play and does nothing whatever when something
   * happens to you, which is the half of skill-rules 2 these two approaches had no answer for.
   *
   * The rule is now **one mastery per approach a Way already scales**: two each for Strength and
   * Shade, who have two of their own, and one each for Mind and Faith, who share lore and presence.
   * *Nobody scales all six* still holds, which was the point of the original -- each Way reaches
   * two of the six and no more.
   *
   * **Both sit on the node that already carries that approach's expertise**, which the four older
   * masteries do not: those sit a branch over and deeper. The alternative here was the only node
   * that follows each of these, and both of those **open a title** -- which leveling 4 says is paid
   * in access rather than in grants. One node that scales an approach shallowly and deeply at once
   * is the honest shape for *this is where this Way gets good at that*.
   */
  { id: "strength.glad.hands", name: "Bare Hands", after: ["strength.gladiator"],
    grants: { card: "Pull Them Down", expertise: "agility" } },
  {
    id: "strength.glad.alley", name: "Alley Work", after: ["strength.glad.hands"],
    bespoke: true, grants: { knowHow: "a crowd that is about to turn", feature: "Good Name" }
  },
  {
    id: "strength.street-fighter", name: "Street Fighter", after: ["strength.glad.alley"],
    title: "Street Fighter", axis: "Control", resource: "a weapon's value",
    signature: "Get a Grip", tactic: "The Alley",
    grants: { card: "Get a Grip", feature: "Bare-Knuckle" },
    tacticGrants: { rules: ["theAlley"] },
    lore:
      "No lance, no line, no crowd. The Street Fighter wins in an alley against somebody better "
      + "equipped, which is a different skill from winning a battle.\n\nThe resource is **a weapon's "
      + "value** -- what you are holding matters less than how close you are, and the title is built "
      + "to make a bad weapon in the right place beat a good one in the wrong one."
  },

  { id: "strength.glad.ward", name: "Warding", after: ["strength.gladiator"], grants: { card: "Beat the Blade" } },
  { id: "strength.glad.shadow", name: "The Shadow", after: ["strength.glad.ward"], grants: { health: 1 } },
  {
    id: "strength.bodyguard", name: "Bodyguard",
    after: ["strength.glad.shadow", "strength.cross.door"], title: "Bodyguard",
    axis: "Reactions", resource: "ground",
    signature: "Interpose", tactic: "Never Leave Them",
    tacticGrants: { rules: ["neverLeave"] },
    grants: { card: "Interpose" },
    lore:
      "A person, not a door. The Bodyguard's entire subject is somebody else's body being between "
      + "them and the thing coming at it.\n\n**Ground** is the price: you do not get to choose where "
      + "you stand, because where you stand is wherever they are. Never leave them is a tactic and "
      + "also the reason a bodyguard dies first."
  },

  /*
   * --- the two crossings, each its own short chain
   *
   * Guardian to Bodyguard on the axis, Ironclad to Berserker on the axis
   * (specializations.md, Way of Strength). Neither grants a card: a crossing teaches you about the
   * other trade and the cards stay behind the title.
   */
  /* `close protection` was a practice, not a tool type, so it uncapped nothing. What a bodyguard
   * actually has is a situation, and the node after this one already reads a room -- this one reads
   * the people outside it. */
  { id: "strength.cross.door1", name: "One Charge", after: ["strength.guardian"],
    grants: { knowHow: "a crowd at a gate, and who in it is waiting" } },
  {
    id: "strength.cross.door", name: "The One You Keep", after: ["strength.cross.door1"],
    bespoke: true, grants: { knowHow: "a room, and which door in it matters" }
  },

  { id: "strength.cross.rage1", name: "Weight of It", after: ["strength.ironclad"], grants: { carry: 5 } },
  {
    id: "strength.cross.rage", name: "Let It Out", after: ["strength.cross.rage1"],
    bespoke: true, grants: { knowHow: "when armour stops being protection" }
  },

  /*
   * --- Way of Mind: the twelve schools
   *
   * Grouped by **what the price takes**, which is way-cards 3.4's own principle -- *what makes a
   * formula belong to its school is not what it does, it is what it costs* -- read one level up. The
   * three trunk schools are the three kinds of creditor:
   *
   *   BLOOD MAGIC   your own substance pays: Health, a bound Taint, an empty hand, your competence
   *   ELEMENTAL     the table pays: coin, a card gone for the fight, a Wild in your luck, a place
   *   SPIRITUALISM  a person pays, and remembers: a debt, a secret, a pact, a prophecy
   *
   * **This Way has no cross edges, and that is a decision rather than an omission**
   * (leveling.md 1): the only ones worth wanting would arrive at a school's deeper nodes, which is
   * formulas without the school's cost -- the forbidden kind. Shade and Strength cross because
   * their content is cards and a card is a card; Mind's content IS its price.
   */

  /* --- the Mind trunk: three ordinary nodes before the first school ---
   *
   * **The trunk carries the slot ladder, and the two casting Ways carry the same one.** Strength
   * is the slot cost (way-cards 1.4), so the trunk is the only place a slot can be granted and be
   * certain to arrive: on a school node it reaches one school, on a god's branch one god. Two at
   * the root and one on each of the three trunk nodes is five by the time a caster holds a list
   * written to five -- which is 3.4's thesis formula prepared alone and nothing beside it, exactly
   * the way 1.4 says a 5 should read.
   */
  {
    id: "mind.letters", name: "Letters", after: ["mind"],
    /* **Imperial** is *the old language and the diplomatic lingua franca* (worldinfo/Firma.md), so
     * it belongs where reading does: the first node of the scholar's trunk teaches the alphabet
     * that everything else in this Way is written in. */
    grants: { knowHow: "Copy Recipe", spellSlots: 1, language: "Imperial",
      focus: 1, expertise: "lore" }
  },
  /*
   * --- ritual magic and specialist knowledge off Letters ---
   *
   * Letters gives the Copy Recipe tag. Familiarity with a text and
   * a language are separate from advantage when making a copy.
   *
   * **Ordinary nodes and not a title**, which is the same finding specializations.md records for
   * the crafts: a major node is a fighting identity, and ritual magic is explicitly not one -- it
   * sits outside the Way's count of twelve for that reason. What it is instead is a thing to be
   * between fights, and skill-rules puts those on minor nodes.
   *
   * Three grant a recipe Item. Ritual Ascetism raises the token maximum. The gate on a ritual
   * is the recipe rather than the caster, so handing one over is how a graph rewards this at all.
   * A spell slot would have been the wrong currency -- a ritual is never prepared and never cast.
   */
  { id: "mind.demon.language", name: "Demonic Language", after: ["mind.letters"],
    grants: { language: "Demonic" } },
  { id: "mind.demon.lore", name: "Demonic Lore", after: ["mind.letters"],
    grants: { knowHow: "Demonic Lore" } },
  {
    id: "mind.ritual", name: "The Recipe Book", after: ["mind.letters"],
    grants: { item: "Recipe: Mending", feature: "Ritual Magic" }
  },
  { id: "mind.ritual.ash", name: "The Ashen Skin", after: ["mind.ritual"],
    grants: { recipe: "The Ashen Skin" } },
  { id: "mind.ritual.bell", name: "The Hushed Bell", after: ["mind.ritual"],
    grants: { recipe: "The Hushed Bell" } },
  { id: "mind.ritual.sieve", name: "The Silver Sieve", after: ["mind.ritual"],
    grants: { recipe: "The Silver Sieve" } },
  { id: "mind.ritual.knot", name: "The Last Knot", after: ["mind.ritual"],
    grants: { recipe: "The Last Knot" } },
  {
    id: "mind.ritual.nights", name: "Quiet Nights", after: ["mind.ritual"],
    grants: { item: "Recipe: Quiet Night" }
  },
  {
    id: "mind.ritual.ascetism", name: "Ritual Ascetism", after: ["mind.ritual.nights"],
    grants: { restTokens: 1 }
  },
  {
    id: "mind.ritual.knots", name: "Knots and Bindings", after: ["mind.ritual.nights"],
    grants: { item: "Recipe: Unknotting" }
  },

  /*
   * --- the Engineer, and the first of Way of Mind's four crafts to be built ---
   *
   * **Off `mind.letters` and not off `mind.vigil`**, which is the whole point of putting it in this
   * Way at all. Letters grants Copy Recipe and access to the crafts.
   * A Furnace engineer studies as hard as a necromancer and casts nothing, so the branch takes the
   * trunk's literacy and then leaves -- and nothing on it grants a slot, which is what makes the
   * claim true rather than decorative.
   *
   * **It is a title and ritual magic is not**, and the difference is the one specializations.md
   * draws: a major node is a fighting identity. Ritual magic is a thing to be between fights, and
   * an engineer in a fight is doing something -- keeping the party's gear standing, which is the
   * one piece of machinery in the rules nothing owned.
   *
   * **Max two crafts**, which is the brief, so Smith stays unbuilt and Brewer and Orator stay
   * where they already effectively live: the Poison school and the Bard.
   */
  {
    id: "mind.guild", name: "The Guild Floor", after: ["mind.letters"],
    /* The kit before the theory, because the Furnace guilds taught it that way round: a drawing is
     * what you are given after you have already filed something true. */
    grants: { item: "Repair Kit", knowHow: "armour, and how it is mended" }
  },
  /*
   * --- the two crafts that were left: Smith and Jeweller ---  **[RULED 2026-12-13]**
   *
   * Ordinary nodes off the Guild Floor, shaped as ritual magic is: a craft is a thing to be between
   * fights, so it gets no title and no axis cell. What each hands over is the **training** that
   * lets you run the commission challenge yourself (equipment.md 10.6), paying materials rather
   * than a craftsman's fee; the second node is the expertise the challenge is checked with.
   */
  {
    id: "mind.guild.forge", name: "The Forge", after: ["mind.guild"],
    grants: { item: "Smith's Tools",
      knowHow: "who in a town can work steel, and how well" }
  },
  {
    id: "mind.guild.proofing", name: "Proofing", after: ["mind.guild.forge"],
    grants: { expertise: "might", knowHow: "when a blade is true and when it only looks it" }
  },
  {
    id: "mind.guild.setting", name: "The Setting", after: ["mind.guild"],
    grants: { item: "Jeweller's Loupe",
      knowHow: "which stones will hold a working, and who sells them" }
  },
  {
    id: "mind.guild.steady", name: "A Steady Hand", after: ["mind.guild.setting"],
    grants: { expertise: "wits", knowHow: "what a setting is worth, and whether it is paste", feature: "Master's Bench" }
  },
  {
    id: "mind.guild.tolerances", name: "Tolerances", after: ["mind.guild"],
    grants: { knowHow: "what the Furnace guilds will and will not sell" }
  },
  {
    id: "mind.engineer", name: "Engineer", after: ["mind.guild.tolerances"], title: "Engineer",
    axis: "Support", resource: "weight",
    signature: "Shim and Wedge", tactic: "Nothing Is Scrap",
    tacticGrants: { rules: ["nothingIsScrap"] },
    /*
     * **No `spellSlots` here and none anywhere on the branch.** Every other title in this Way
     * hands over a formula; this one hands over a card, and the Signature is a card for the same
     * reason. See `MIND_SIGNATURES` for why it is not an item.
     *
     * What it SPENDS is not a field, and the gap is the same shape the other crafts will have.
     * **Weight** is already a number the engine keeps -- `carry`, against the 40 kg limit -- but
     * what this title spends is not a quantity of it, it is the fact that the shop travels with
     * you: an engineer carrying what an engineer needs has no room for loot, and that is a
     * pressure on the party's whole march rather than a cost on a card. A negative `carry` on this
     * node would have said something cruder and wronger.
     */
    grants: { slotLimit: 1, card: "Shim and Wedge", knowHow: "what is holding a structure up" },
    lore:
      "The Furnace burned and its engineers walked out carrying what they knew. There is a guild "
      + "in every surviving district now, and they keep the trains, the cable cars and the sea "
      + "defences standing.\n\nAn engineer is not a magician, whatever the odd mage working "
      + "beside them suggests, and nothing on the way here teaches a spell. What you spend is "
      + "**weight** -- the shop travels with you, and there is no version of this where somebody "
      + "else carries it. Nothing is scrap: what acid and hammers leave behind is work, not loss."
  },
  /* A capstone grants something a fight would notice (way-cards 3.4), and `carry` alone is not
   * that -- so the card comes first and the bigger pack is what it travels in. *Both Hands* is the
   * common pool's one Ready-and-swing, which is what a person with a tool in each hand does. */
  { id: "mind.engineer.spares", name: "Spares and Patterns", after: ["mind.engineer"],
    grants: { card: "Both Hands", carry: 5 } },

  {
    /* The common card a caster gets is the one about spacing, because where to stand is the hard
     * problem this whole Way's Tactics are written about (way-cards 2.5). */
    /*
     * **The card here was *Measure*, a Strike +1, handed to a scholar.** **[CHANGED 2026-11-26]**
     *
     * Which was the whole of the old arrangement in one grant: the two magical Ways had no cards,
     * so their trunks reached into the common pool and took a fighter's. Harmless while a cast
     * cost nothing and a card half was only ever a Strike you were not going to make.
     *
     * A prepared spell is cast off a \u2726 Cast half now, so the one card a caster is **guaranteed**
     * on the way in should be one they can cast with. *Say the Words* is the common pool's Cast
     * backbone and deliberately the plainest card in the game -- what makes it good is the formula
     * behind it, which is the decision this Way is built out of.
     */
    id: "mind.candle", name: "The Candle", after: ["mind.letters"],
    grants: { card: "Say the Words", spellSlots: 1 }
  },
  {
    /*
     * A prune, and the reasoning is the exact mirror of Shade's. Cutpurse paid in deck size, so a
     * prune on its branch would have refunded the price; thinning a caster's deck costs this Way little
     * and is close to pure gain. The same reward reads as a refund in one Way and as a gift in
     * another, which is what it means for a price to be real.
     *
     * **[CHANGED 2026-11-26] It used to say *a caster's power is not in their action deck at
     * all*, and that sentence has expired.** A prepared spell is cast off a \u2726 Cast half now
     * (core-rules 4), so a scholar's deck is where their casting comes from and a prune takes
     * something real: a thinner deck is a better hand, but it is also fewer Cast halves between
     * here and the next refill. The grant is unchanged -- it is still a good node -- but it is a
     * decision now rather than a free one, which is the better version of the same reward.
     */
    id: "mind.vigil", name: "The Long Vigil", after: ["mind.candle"],
    grants: { spellSlots: 1, prune: 1 }
  },

  /* --- the three schools off the trunk --- */
  {
    id: "mind.blood", name: "Blood Magic", after: ["mind.vigil"], title: "Blood Magic",
    axis: "Tempo", resource: "your own Health",
    signature: "Blood Price", tactic: "Your Own Blood Is Nearest",
    tacticGrants: { rules: ["bloodNearest"] },
    /* **Demonic**, because blood is the currency it is spoken in: the demons hold the Third Side
     * and let the necromancers use it *in exchange for human sacrifices* (Firma.md). The school
     * whose price is its own Health is the school that can afford the conversation. */
    grants: { slotLimit: 1, skill: ["What a Body Is"], spell: "Blood Price", language: "Demonic" },
    lore:
      "The oldest arrangement on the continent and the one the rings run on. A blood mage pays in "
      + "the only currency magic has ever reliably accepted.\n\nThe resource is **your own Health**, "
      + "which is what separates this school from every alternative to it: the price is immediate, "
      + "visible and yours. Your own blood is nearest, and that is not a metaphor."
  },
  {
    id: "mind.elemental", name: "Elemental Magic", after: ["mind.vigil"], title: "Elemental Magic",
    axis: "Position", resource: "reagents",
    signature: "Wall of the Sphere", tactic: "The Sphere Holds",
    tacticGrants: { rules: ["sphereHolds"] },
    grants: { slotLimit: 1, skill: ["The Shape of It"], spell: "Wall of the Sphere" },
    lore:
      "The physical school. Fire, water, stone and air, worked by formula rather than by bargain, "
      + "and the most reliable magic in the game.\n\nYou spend **reagents** -- things that run out "
      + "and have to be bought, which makes an elementalist the one caster with a shopping list. The "
      + "sphere holds while you have the materials and not one moment after."
  },
  {
    id: "mind.spiritualism", name: "Spiritualism", after: ["mind.vigil"], title: "Spiritualism",
    axis: "Preparation", resource: "a pact",
    signature: "The Bargain", tactic: "Something Is Always Listening",
    grants: { slotLimit: 1, skill: ["Owed and Owing"], spell: "The Bargain" },
    /* [RULED 2026-12-27] The listening is what finds the Invisible: within 6, never hidden from you. */
    tacticGrants: { seesInvisible: 6 },
    lore:
      "Asking something. Spiritualism is not a technique but a negotiation, and the thing on the "
      + "other end has its own reasons.\n\n**A pact** is the resource: you are spending an agreement, "
      + "and agreements have terms you did not write. Something is always listening is the school's "
      + "own warning to its students and it is meant literally."
  },

  /* --- Blood's three --- */
  {
    id: "mind.blood.vein", name: "The Vein", after: ["mind.blood"],
    grants: { spell: "Open the Vein" }
  },
  {
    id: "mind.blood.anatomy", name: "Anatomy", after: ["mind.blood.vein"], bespoke: true,
    /* The other half of "treating wounds": a mage who knows what a body is made of can use a
     * Healer's Kit to its printed value, and a training granted twice is one training (actors.mjs
     * dedupes `learned`). */
    grants: { item: "Healer's Kit", knowHow: "what a body is made of, living or dead",
      feature: "Lore Mastery" }
  },
  {
    id: "mind.necromancy", name: "Necromancy", after: ["mind.blood.anatomy"], title: "Necromancy",
    axis: "Preparation", resource: "a bound Taint",
    /* [RULED 2026-12-31] No Tactic: corpses are not to be the battlefield's furniture. */
    signature: "Call the Unquiet",
    /* **Reversed** is *reversed elvish used by undead* (Firma.md), so it is the one language in
     * the world that is a derivation rather than a tongue -- and the school that calls the unquiet
     * is the only one with anybody to practise it on. */
    /* [RULED 2027-01-01] And The Cold Is Kept, the title's second piece in place of a Tactic. */
    grants: { slotLimit: 1, spell: "Call the Unquiet", language: "Reversed", feature: "The Cold Is Kept" },
    lore:
      "Saag et Haar's export. Raising the dead is cheaper than the alternative in sacrifices, which "
      + "is the nearest thing to an argument for it anybody makes.\n\nYou spend **a bound Taint** -- "
      + "the intruder card held rather than resolved, carried in your own deck as the price of what "
      + "it does. The dead are furniture: useful, heavy, and not company."
  },

  {
    id: "mind.blood.fasting", name: "Fasting", after: ["mind.blood"],
    grants: { spell: "Boil" }
  },
  { id: "mind.blood.silence", name: "Silence", after: ["mind.blood.fasting"],
    grants: { health: 1 } },
  {
    id: "mind.asceticism", name: "Asceticism", after: ["mind.blood.silence"], title: "Asceticism",
    axis: "Deck shape", resource: "an empty hand",
    signature: "Nothing Left to Take", tactic: "The Still Point",
    tacticGrants: { rules: ["stillPoint"] },
    grants: { slotLimit: 1, spell: "Nothing Left to Take" },
    lore:
      "The school that gives things up. An ascetic's power is in what they are not "
      + "carrying, not holding and not preparing.\n\nThe resource is **an empty hand**, and "
      + "this discipline gets stronger as the deck gets thinner. "
      + "Nothing left to take is a boast when it is true and a eulogy when it is not quite."
  },

  /*
   * --- Demonology, a fourth school off the trunk ---
   *
   * **Off `mind.vigil`, beside Blood Magic rather than under it, and the sibling rule is what
   * decided that.** Blood Magic was the obvious parent: it is the node that grants **Demonic**, and
   * Firma.md puts the arrangement there -- the demons hold the Third Side and let the necromancers
   * use it *in exchange for human sacrifices*. But Blood Magic's children are Necromancy
   * (Preparation), Asceticism (Deck shape) and **Poison (Control)**, and siblings must differ on
   * both halves of the cell. Demonology is Control, and bending the axis to fit the slot would
   * have been the tail wagging the dog: Control is what this school IS -- see way-mind.mjs.
   *
   * So it is a fourth root, which on reflection is the better reading anyway. The three roots are
   * the body, the world and the spirits; the Third Side is its own subject and not a corner of the
   * blood. Demonic Language and Demonic Lore are separate options off Letters.
   *
   * **And it is taken straight off the Vigil, with nothing in front of it**, which is how all four
   * roots work and is a rule rather than a convenience: a minor node hands over its TRUNK school's
   * formula and never the school it leads to, because a school's list without the school's price is
   * the forbidden shape. A run of two nodes in front of this title would have had to teach
   * Demonology's formulas before anybody had agreed to owe anything, which is the whole school
   * given away for nothing. The other six formulas are reached the way every root school's are:
   * through the menu node behind the title.
   *
   * A calling requires a discovered recipe. The title alone grants no summoning.
   */
  {
    id: "mind.demonology", name: "Demonology", after: ["mind.vigil"], title: "Demonology",
    axis: "Control", resource: "a compounding debt",
    signature: "The True Name", tactic: "The Terms Are Binding",
    tacticGrants: { rules: ["bindingTerms"] },
    grants: { slotLimit: 1, spell: "The True Name", expertise: "presence" },
    lore:
      "The Third Side had no school, which is the strangest gap in the Way: Glamour answers the "
      + "Second and Spiritualism and Necromancy the Fourth, while the side the founding war was "
      + "fought over had nobody studying it.\n\nA demonologist calls a visitor in downtime. A vessel can "
      + "carry it into battle. Bargains leave **a compounding debt** and the GM keeps the "
      + "ledger. The terms are binding, and they bind in both directions."
  },
  { id: "mind.demon.ledger", name: "The Standing Debt", after: ["mind.demonology"],
    grants: { choose: { from: "Demonology" } } },

  {
    id: "mind.blood.doses", name: "Doses", after: ["mind.blood"],
    grants: { spell: "The Second Heartbeat" }
  },
  {
    id: "mind.blood.measures", name: "Measures", after: ["mind.blood.doses"],
    grants: { spell: "The Red Hour" }
  },
  {
    id: "mind.poison", name: "Poison", after: ["mind.blood.measures"], title: "Poison",
    axis: "Control", resource: "Focus",
    /* [RULED 2026-12-31] No Tactic: a poisoner is not in the fight, so none rewards standing in it. */
    signature: "Wither",
    /* [RULED 2027-01-01] And The Slow Measure, the title's second piece in place of a Tactic. */
    grants: { slotLimit: 1, spell: "Wither", feature: "The Slow Measure" },
    lore:
      "Patience, chemistry and somebody else's timetable. A poisoner is not in the fight; a "
      + "poisoner arranged the fight three days ago.\n\nEach preparation costs **Focus** equal to the spell’s strength. A long rest frees used slots and keeps unused preparations."
  },

  /* --- Elemental's three ---
   *
   * These four nodes are why the combo pair is finally reachable. Rain and Lightning have been
   * content since the `when` clause was written, and nothing in the game handed either of them
   * over: they were on the actor because the setup routine put them there. Now they are two nodes
   * on one branch, six slots between them, which is the price way-cards 1.4 says a combo costs.
   */
  /*
   * **The five sworn elements.**  **[RULED 2026-12-13]** The `element` exclusive family's nodes:
   * the first one taken is your element and closes the other four (leveling.md 3). Minor nodes
   * off the title, so the Signs stay open to everyone and the Rain-and-Lightning combo survives.
   * What the element does is ride your Sphere ground (`elementStep`, resolve.mjs).
   */
  {
    id: "mind.elem.sworn-fire", name: "Sworn to Fire", after: ["mind.elemental"],
    exclusive: "element", creed: "fire",
    grants: { knowHow: "the fire sphere: where it gathers and what it is doing" },
    lore:
      "Fire is the sphere that spreads, and it is the one a city fears. Your Sphere ground is made of it, and whoever enters it or starts a turn in it is "
      + "**Burning**. Swearing to one element closes every other element for good."
  },
  {
    id: "mind.elem.sworn-water", name: "Sworn to Water", after: ["mind.elemental"],
    exclusive: "element", creed: "water",
    grants: { knowHow: "the water sphere: where it gathers and what it is doing" },
    lore:
      "Water is the patient sphere: rain, flood and frost are all of it. Your Sphere ground is made of it, and whoever enters it or starts a turn in it is "
      + "**Wet**. Swearing to one element closes every other element for good."
  },
  {
    id: "mind.elem.sworn-air", name: "Sworn to Air", after: ["mind.elemental"],
    exclusive: "element", creed: "air",
    grants: { knowHow: "the air sphere: where it gathers and what it is doing" },
    lore:
      "Air is the storm's sphere, wind and lightning both. Your Sphere ground is made of it, and whoever enters it or starts a turn in it is "
      + "**Stunned**. Swearing to one element closes every other element for good."
  },
  {
    id: "mind.elem.sworn-earth", name: "Sworn to Earth", after: ["mind.elemental"],
    exclusive: "element", creed: "earth",
    grants: { knowHow: "the earth sphere: where it gathers and what it is doing" },
    lore:
      "Earth is stone, mud and the acid under them, and it holds on. Your Sphere ground is made of it, and whoever enters it or starts a turn in it is "
      + "**Slowed**. Swearing to one element closes every other element for good."
  },
  {
    id: "mind.elem.sworn-ether", name: "Sworn to Ether", after: ["mind.elemental"],
    exclusive: "element", creed: "ether",
    grants: { knowHow: "the ether sphere: where it gathers and what it is doing" },
    lore:
      "Ether is what fills space and flows through the three Sides, and the sphere nobody quite understands. Your Sphere ground is made of it, and whoever enters it or starts a turn in it is "
      + "**Dazed**. Swearing to one element closes every other element for good."
  },
  { id: "mind.elem.rain", name: "The Rain Sign", after: ["mind.elemental"], grants: { spell: "Rain" } },
  {
    id: "mind.elem.dark", name: "The Dark Sphere", after: ["mind.elem.rain"], bespoke: true,
    grants: { knowHow: "which places hold shadow, and at what hour" }
  },
  {
    id: "mind.shadow", name: "Shadow Magic", after: ["mind.elem.dark"], title: "Shadow Magic",
    axis: "Position", resource: "a Wild until you sleep",
    signature: "Step Through", tactic: "At Home in the Dark",
    tacticGrants: { rules: ["homeInDark"] },
    grants: { slotLimit: 1, spell: "Step Through" },
    lore:
      "Stepping through. Shadow magic is the school that moves you, and it pays in your own "
      + "luck.\n\n**A Wild** joins your Fate deck every time you cast, and stays until you have "
      + "slept. The more you reach in a day the stranger your luck gets, and a night puts it "
      + "back -- all but *Become the Shadow*, whose five Wilds are for good, which is the "
      + "costliest promise anyone makes in this game."
  },

  {
    id: "mind.elem.storm", name: "The Storm Sign", after: ["mind.elemental"],
    grants: { spell: "Lightning" }
  },
  { id: "mind.elem.circles", name: "Circles", after: ["mind.elem.storm"], grants: { feature: "Arcane Focus", spellSlots: 1 } },
  {
    id: "mind.ward", name: "Ward Magic", after: ["mind.elem.circles"], title: "Ward Magic",
    axis: "Reactions", resource: "Spent",
    signature: "Unmake", tactic: "The Standing Guard",
    grants: { slotLimit: 1, spell: "Unmake" },
    lore:
      "Unmaking. A warder's craft is the opposite of every other school's: not doing a thing, but "
      + "ensuring a thing does not happen.\n\nYou spend **Spent** -- cards gone until a rest, because "
      + "standing guard is not free and nobody notices it working. The standing guard is thankless by "
      + "construction, which is the joke the school makes about itself."
  },

  {
    id: "mind.elem.frost", name: "The Frost Sign", after: ["mind.elemental"],
    grants: { spell: "Frost" }
  },
  {
    id: "mind.elem.hearth", name: "The Hearth", after: ["mind.elem.frost"],
    grants: { spell: "Scorch" }
  },
  {
    id: "mind.household", name: "Household Magic", after: ["mind.elem.hearth"],
    title: "Household Magic",
    /*
     * specializations.md leaves this one [OPEN]: the out-of-combat schools do not fit a six-axis
     * template built for a fight. It is given **Support / a place you know** rather than left
     * cell-less, because a node with no cell cannot be checked against its siblings at all -- and
     * the honest reading is that a household mage supports a party between fights, which is the
     * same axis the Tactician and the Divinator sit on for different reasons.
     */
    axis: "Support", resource: "a place you know",
    signature: "Hearth and Home", tactic: "The House Helps",
    tacticGrants: { rules: ["houseHelps"] },
    grants: { slotLimit: 1, spell: "Hearth and Home" },
    lore:
      "Small magic, done where you live. Bread, locks, hinges, the fire catching first time -- the "
      + "least respected school and the only one most of Firma has ever actually seen.\n\nThe "
      + "resource is **a place you know**, which cannot be bought or "
      + "carried. The house helps, and away from it you are a person who is good at bread."
  },

  /* --- Spiritualism's three --- */
  {
    /* The node is not called "The Small Pact": the spell is, and two pieces of content may not
     * share a name (the check that found Infantry's Signature wearing its Tactic's). */
    id: "mind.spirit.pact", name: "The First Pact", after: ["mind.spiritualism"],
    /* A pact is a negotiation before it is a formula, which is why Presence is what it teaches. */
    grants: { spell: "The Small Pact" }
  },
  {
    id: "mind.spirit.debts", name: "Debts", after: ["mind.spirit.pact"], bespoke: true,
    /* **Elvish** is the elves' lingua franca *and most of the lesser gods'* (Firma.md), which is
     * this school's whole subject -- and this node already knows who owes whom among them. */
    grants: { knowHow: "who owes whom among the elf-kin", language: "Elvish" }
  },
  {
    id: "mind.glamour", name: "Glamour", after: ["mind.spirit.debts"], title: "Glamour",
    axis: "Control", resource: "an elven debt",
    signature: "Not Here", tactic: "Never Quite There",
    tacticGrants: { rules: ["neverQuiteThere"] },
    grants: { slotLimit: 1, spell: "Not Here" },
    lore:
      "Elven work, done by somebody who is not one. Glamour is not illusion exactly -- it is the "
      + "question of whether you were ever quite there.\n\nYou spend **an elven debt**, which is the "
      + "only resource in the game owed to a third party who is still alive and still counting. "
      + "Velderon does not forget, and the embassy does not explain its terms."
  },

  {
    id: "mind.spirit.names", name: "Nine Names", after: ["mind.spiritualism"],
    /* **Troll**, because the Troll King is a minor god and *essentially all trolls follow* him
     * (Firma.md): the node that learns the names of spirits learns the tongue of the largest
     * following any of them has. */
    grants: { spell: "The Nine Names", language: "Troll" }
  },
  {
    id: "mind.spirit.skin", name: "Skin and Ink", after: ["mind.spirit.names"],
    grants: { knowHow: "tattooing, and what ink does in living skin" }
  },
  {
    id: "mind.tattoo", name: "Tattoo Magic", after: ["mind.spirit.skin"], title: "Tattoo Magic",
    axis: "Deck shape", resource: "a secret",
    signature: "Graven Strength", tactic: "Nothing to Prepare",
    /*
     * A feature, not a spell: a tattoo is never prepared. `grantSlate` has created features since
     * Signatures were written and `SLATES` has always held this one, so the key is the only change.
     *
     * What it SPENDS is not here, and that is a gap rather than an omission. way-cards 3.4 prices
     * this school in capacity -- *a tattoo spends its slots permanently* -- and the obvious shape
     * for it, a negative `spellSlots` on this node, drops Way of Mind's ceiling from six slots to
     * five and leaves one school's list unaffordable to the caster it was written for. That is the
     * Way ladder's arithmetic, not this school's, so all seven cards name the gap and wait.
     */
    /*
     * **And the Tactic, which was prose until today.** *Nothing to Prepare* has said *you may Cast
     * with both hands full, and Silenced does not stop you* for as long as this school has existed,
     * and the school granted a feature and nothing else -- so the thing its own lore calls *the
     * whole advantage* happened only when a table remembered it. Both halves are flags now:
     * `freehandCast` is the one Vax has carried since the gods were built and resolve.mjs already
     * refuses a cast without, and `castsSilenced` is new, because no condition in this game had
     * ever had an exemption from it.
     */
    grants: { slotLimit: 1, feature: "Graven Strength" },
    /* The Tactic's own rule, kept with the title (graph.mjs). [RULED 2026-12-31] Silenced only: the
     * free hand is the Half-mage's Tactic and Vax's gift, and no Tactic may hold another whole. */
    tacticGrants: { castsSilenced: true },
    lore:
      "Magic worked into skin. Wolf Peak's priesthood is covered in it and will not discuss it, and "
      + "what a tattoo mage has is permanent, visible and already paid for.\n\nThe resource is **a "
      + "secret** -- the design means something and the meaning is the power. Nothing to prepare is "
      + "the whole advantage: a tattoo mage walks into a fight already cast."
  },

  {
    id: "mind.spirit.omens", name: "Omens", after: ["mind.spiritualism"],
    grants: { spell: "Hold to the Bargain" }
  },
  {
    id: "mind.spirit.gathered", name: "The Gathered", after: ["mind.spirit.omens"],
    grants: { spell: "The Gathered Pact" }
  },
  {
    id: "mind.divination", name: "Divination", after: ["mind.spirit.gathered"], title: "Divination",
    axis: "Support", resource: "someone else's turn",
    signature: "The Reading", tactic: "Already Seen",
    tacticGrants: { rules: ["alreadySeen"] },
    /* **Valgar** is a *lost* language from the Furnace District (Firma.md), and a lost language is
     * not learned from a speaker. It is read, which is what this school is for. */
    grants: { slotLimit: 1, spell: "The Reading", language: "Valgar" },
    lore:
      "Reading. A diviner's work is other people's turns -- what is about to happen, said just "
      + "early enough to matter.\n\nYou spend **somebody else's turn**, which is the Bard's resource "
      + "approached from the opposite end: the Bard spoils it, the diviner spends it. Already seen is "
      + "comforting exactly once and unsettling every time after."
  },

  /*
   * --- Way of Faith: twelve gods, and the only Way whose first step closes the others
   *
   * The inverse of every other Way. Shade, Strength and Mind are narrow and deep -- three titles
   * off a trunk and nine behind them. Faith is **wide and shallow**: twelve doors at the top,
   * because here *the choice is the content* (specializations.md).
   *
   * **The religion is the exclusive group**, nested inside the `faith` family: taking a god closes
   * every god of every other religion for good, and leaves your own religion's open. Nothing new
   * was needed for that -- `exclusive` with a `creed` was written for exactly this and has been
   * built and unused since the day it was written. This is its first content.
   *
   * **A religion's size is its price.** Serve a pantheon and you may add its other gods later, a
   * level each, going wider; serve a lone god and you never will -- so a lone god's branch runs
   * **four nodes deeper**, which is how many spare doors The Five has. That is leveling.md 7's
   * depth consistency applied to a Way that spends its depth sideways.
   *
   * Twelve siblings cannot lean on seven axes without repeating, and the pigeonhole principle says
   * so before anyone writes a word. So this Way is distinguished by what it TAKES: twelve
   * different resources, so all twelve cells are distinct on the resource alone.
   */

  /* --- the Faith trunk: three ordinary nodes before the first vow ---
   *
   * The same slot ladder as the Mind trunk above, for the same reason: twelve gods are siblings,
   * so a slot on any one branch is a slot eleven priests never see. The First is untouched by it --
   * its Obedience caps slots at 3 and its list stops at 3, which is the one place in the content
   * where a list and a ceiling were written to each other on purpose.
   *
   * No prune here, and the reason is a god. The Eternal God's Obedience is *your action deck may
   * hold no more than 12 cards*; a prune on the shared trunk would pre-pay that price for a
   * character who has not sworn to him yet, and hand every other priest a reward he has to earn.
   */
  /* `liturgy` is the rite itself, which no tool holds. What vows actually teach is when a rite has
   * gone wrong -- and, the harder half, whether that mattered. */
  { id: "faith.vows", name: "Vows", after: ["faith"],
    grants: { skill: ["Kept Faith"], knowHow: "a rite done wrong, and whether it mattered", spellSlots: 1 } },
  {
    /* *Hold the Line* -- Defend, then Strike \u22121 -- was the card a priest was guaranteed, and
     * the note on `mind.candle` is the whole reason it is a Cast now. Same change, same day, and
     * for the Way whose own Signature cards are four and cast on none of them. */
    id: "faith.pilgrimage", name: "Pilgrimage", after: ["faith.vows"],
    grants: { card: "Say the Words", spellSlots: 1, focus: 1, expertise: "presence", feature: "Pilgrim's Bundle" }
  },
  { id: "faith.calling", name: "The Calling", after: ["faith.pilgrimage"],
    grants: { skill: ["The Petition"], restTokens: 1, spellSlots: 1 } },

  /* --- the four lone gods: one door, no second god ever, and a branch four nodes deeper --- */
  {
    id: "faith.eternalgod", name: "The Eternal God", after: ["faith.calling"],
    title: "The Eternal God", exclusive: "faith", creed: "eternal-god",
    axis: "Control", resource: "deck size",
    signature: "The Clean Hand", tactic: "No Shelter for the Guilty",
    tacticGrants: { rules: ["noShelter"] },
    /* [RULED 2026-12-25] The vow forgets action cards down to twelve as it is sworn (`pruneTo`),
     * since every starter deck holds more and twelve is also the floor. */
    obedience: "Your action deck holds no more than 12 cards. Swearing forgets action cards until "
      + "12 remain, and each new action card afterwards replaces one.",
    /* [RULED 2026-12-27] The vow and the gift are slates the engine reads (`projectedSlatesOf`). */
    obedienceRule: "deckVow",
    giftName: "Solidarity",
    giftRule: "solidarity",
    gift: "His miracles cast on a brother or sister in faith, another who holds Solidarity, keep "
      + "their preparation: the miracle is not spent.",
    grants: { slotLimit: 1, spell: "The Clean Hand", pruneTo: 12 },
    lore:
      "The Church of the Eternal God: the Core's official faith, a cathedral grown into a town of "
      + "its own, and the hypocrisy that walks beside the mages' academy on the same plain.\n\nYou "
      + "spend **deck size**, which is this god's whole theology in a mechanic: the clean hand is a "
      + "smaller hand, and no shelter for the guilty applies to the holder as much as the target."
  },
  { id: "faith.eg.rule", name: "The Rule", after: ["faith.eternalgod"], grants: { spell: "Name the Guilty" } },
  { id: "faith.eg.fast", name: "The Fast", after: ["faith.eg.rule"], grants: { health: 1 } },
  {
    id: "faith.eg.office", name: "The Night Office", after: ["faith.eg.fast"],
    grants: { spell: "Steady the Hand" }
  },
  { id: "faith.eg.scripture", name: "Scripture", after: ["faith.eg.office"],
    grants: { knowHow: "the holy books", expertise: "lore" } },
  /*
   * --- the top of a god's ladder sits at the bottom of its branch  [BUILT 2026-11-07]
   *
   * **Strength is the slot cost** (way-cards 1.4), so a god's 4 and its 5 are the two miracles only
   * a caster deep enough to hold five slots can cast at all. They were written and placed on no
   * node, which made the end of every creed branch the weakest part of it: slots, Health, and a
   * know-how. Putting the **4 on the second-deepest node and the 5 on the capstone** fixes both
   * halves at once -- it is the only depth where the slots exist, and it is what leveling 5b means
   * by *the reward climbs with the branch*.
   *
   * Two miracles per god stay unplaced on purpose: the god's menu node (4a) sits at depth 6 and has
   * to have something left to offer.
   */
  { id: "faith.eg.clean", name: "The Clean Body", after: ["faith.eg.scripture"],
    grants: { spellSlots: 1, spell: "The Clean Field" } },
  {
    id: "faith.eg.alms", name: "Alms", after: ["faith.eg.clean"], bespoke: true,
    grants: { knowHow: "which houses of the faith will take you in", spell: "The Body Made Clean" }
  },

  {
    id: "faith.eternalspirit", name: "The Eternal Spirit", after: ["faith.calling"],
    title: "The Eternal Spirit", exclusive: "faith", creed: "eternal-spirit",
    axis: "Reactions", resource: "weight",
    signature: "Breath of the Spirit", tactic: "Where the Air Goes",
    tacticGrants: { rules: ["airGoes"] },
    /* [RULED 2026-12-28] Light body armour only, by the class body armour carries now; a helm is
     * not body armour. */
    obedience: "You must stay Unburdened, and wear only light body armour.",
    obedienceRule: "unburdenedVow",
    gift: "The spirit drifts through all the air: his miracles ignore range and cover.",
    grants: { slotLimit: 1, spell: "Breath of the Spirit" },
    lore:
      "The same god from the other side, and the half the Fiord calls blasphemy. The Spirit is "
      + "breath, movement and the air going where it was not.\n\n**Weight** is the price -- the "
      + "Spirit does not work through armour, and a priest of it who has put plate on has "
      + "misunderstood the arrangement."
  },
  { id: "faith.es.breath", name: "Breath", after: ["faith.eternalspirit"], grants: { spell: "Lay On" } },
  { id: "faith.es.word", name: "The Given Word", after: ["faith.es.breath"], grants: { spell: "A Word for You" } },
  { id: "faith.es.air", name: "The Open Air", after: ["faith.es.word"], grants: { carry: 5 } },
  { id: "faith.es.unseen", name: "The Unseen", after: ["faith.es.air"], grants: { card: "Dig In", restTokens: 1 } },
  { id: "faith.es.hand", name: "The Open Hand", after: ["faith.es.unseen"],
    grants: { spellSlots: 1, spell: "The Air Between" } },
  {
    id: "faith.es.distance", name: "Distance", after: ["faith.es.hand"], bespoke: true,
    grants: {
      knowHow: "how far a voice carries, and where it will not",
      spell: "Breath for the Dying"
    }
  },

  {
    id: "faith.vax", name: "Vax", after: ["faith.calling"], title: "Vax",
    exclusive: "faith", creed: "vax",
    axis: "Position", resource: "Health",
    signature: "The Club and the Line", tactic: "The Line of Vax",
    tacticGrants: { rules: ["lineOfVax"] },
    obedience: "Every miracle costs at least 1 Health, and the card may ask more.",
    /* [RULED 2026-12-27] Paid by the engine: a miracle's Health cost is at least 1 (`spellPrice`). */
    obedienceRule: "miracleHealth",
    /* The second sentence used to carry the design argument for this gift, which the sheet and
     * the handbook both print to a player: nothing else in the game sets aside the free-hand
     * rule, and that is what makes a cleric-fighter possible. True, and not a player's business. */
    gift: "His miracles need no free hand: the spiked club is the holy symbol.",
    grants: { slotLimit: 1, spell: "The Club and the Line", freehandCast: true },
    lore:
      "A war god with followers in every town in the Amber, where nobody minds what you "
      + "believe because there is too much else to mind.\n\nYou spend **Health**, every "
      + "miracle, and in exchange the spiked club IS the holy symbol -- the one rule set "
      + "aside anywhere in the game. Vax's bargain is the plainest in the book: no free hand "
      + "required, and it costs you blood."
  },
  { id: "faith.vax.club", name: "The Club", after: ["faith.vax"], grants: { spell: "Stand Where I Stand" } },
  { id: "faith.vax.shield", name: "The Shield", after: ["faith.vax.club"], grants: { spell: "The Shield Line" } },
  { id: "faith.vax.ranks", name: "The Ranks", after: ["faith.vax.shield"], grants: { health: 1 } },
  /* Vax is war plainly, and `shield and club` named two weapons rather than a tool type. A soldier
   * of Vax knows the fight nobody chose: close, crowded, and no room to swing. */
  { id: "faith.vax.drill", name: "Close Quarters", after: ["faith.vax.ranks"],
    grants: { knowHow: "a brawl in a confined space", feature: "Might Mastery" } },
  { id: "faith.vax.blood", name: "Blood Paid", after: ["faith.vax.drill"], grants: { health: 1 } },
  {
    /*
     * Vax takes its **5 only**, and the 4 stays off the graph. Vax has the shortest full litany of
     * the eleven uncapped gods, so granting both would make it the second source a character can be
     * handed entire -- and *The First is the one* is an invariant with a reason (its ladder stops
     * at 3), not a number with room in it. The miracle and the node were already named the same
     * thing, which is how the gap was found.
     */
    id: "faith.vax.sixth", name: "The Sixth", after: ["faith.vax.blood"], bespoke: true,
    grants: { knowHow: "the Amber District, and who owes the temple", spell: "The Amber District" }
  },

  {
    /*
     * The one node in the game that CAPS a derived maximum rather than raising it. Every other
     * grant adds; this says *your spell slots are capped at 3, for ever*, which is why The First
     * has no strength-4 and no strength-5 miracle -- the obedience bites at the top of the ladder
     * as well as the bottom (way-cards 3.5).
     */
    id: "faith.first", name: "The First", after: ["faith.calling"], title: "The First",
    exclusive: "faith", creed: "first",
    axis: "Deck shape", resource: "spell slots",
    signature: "The Long Night", tactic: "What Is Left",
    obedience: "Your spell slots are capped at 3, for ever.",
    gift: "His miracles return what they take: Health drained from a living target comes back "
      + "to you, Health you take rather than buy.",
    giftRule: "drainReturns",
    grants: { slotLimit: 1, spell: "The Long Night", caps: { spellSlots: 3 } },
    lore:
      "The first vampire, worshipped in Echterhof where the Strigoi princes rule and the mayor "
      + "chooses who is eaten.\n\n**Spell slots** are the resource, and they are what the long night "
      + "takes: the preparation is spent being what you have become. What is left is the tactic's "
      + "name and it is not a metaphor either."
  },
  { id: "faith.first.debt", name: "The Debt", after: ["faith.first"], grants: { spell: "Measure of the Debt" } },
  {
    id: "faith.first.watch", name: "The Long Watch", after: ["faith.first.debt"],
    grants: { spell: "What Does Not Die" }
  },
  {
    /*
     * Way of Faith's only prune, and it is on the god who wants a narrow deck anyway -- *few
     * slots, and a deck narrow enough to hold them* (way-cards 3.5), which is one node.
     */
    id: "faith.first.narrow", name: "The Narrow Deck", after: ["faith.first.watch"],
    grants: { spellSlots: 1, prune: 1 }
  },
  { id: "faith.first.blood", name: "The Blood", after: ["faith.first.narrow"], grants: { health: 1 } },
  {
    /*
     * The fourth slot, which the cap eats. That is deliberate and it is the only way an obedience
     * can be a price rather than a decoration: the god offers more than you may hold, and what
     * stops you is the vow. A priest of The First who walks the whole branch is granted four slots
     * and keeps three, for ever.
     */
    id: "faith.first.rest", name: "The Long Sleep", after: ["faith.first.blood"],
    grants: { spellSlots: 1 }
  },
  {
    /*
     * The one capstone with no miracle to hand over: The First's Obedience caps its slots at 3 and
     * therefore caps its ladder there (way-cards 3.5), so there is no 4 and no 5 to place. It pays
     * in a **prune** instead, which is not a consolation -- The First's axis IS deck shape, and a
     * second prune is the deepest version of the thing the whole branch is about. It is also the
     * reward leveling 4 calls *the one that asks the player a question*.
     */
    id: "faith.first.echterhof", name: "Echterhof", after: ["faith.first.rest"], bespoke: true,
    grants: { knowHow: "Echterhof, and what is buried under it", prune: 1 }
  },

  /* --- The Five: five doors, four of them re-openable, so each branch runs two nodes --- */
  {
    id: "faith.sessyfyn", name: "Sessyfyn", after: ["faith.calling"], title: "Sessyfyn",
    exclusive: "faith", creed: "five",
    axis: "Support", resource: "the Fate deck",
    signature: "The Tide Knows", tactic: "The Tide Comes In",
    tacticGrants: { rules: ["tide"] },
    obedience: "A permanent Miss AND a permanent Critical in your Fate deck. Not one or the other.",
    /* [RULED 2026-12-26] Put in the deck as the vow is sworn (graph.mjs, `fate`). */
    grants: { slotLimit: 1, spell: "The Tide Knows", fate: ["miss", "crit"] },
    lore:
      "One of the Five, strongest in the Fiord where the old faith never gave way. Sessyfyn is "
      + "tide, catch and the sea's own arithmetic.\n\nYou spend **the Fate deck** -- a god who "
      + "touches the randomiser, which is a fisher's theology exactly: the tide knows, you do not, "
      + "and the tide comes in whatever anybody has decided."
  },
  { id: "faith.sess.tides", name: "The Tides", after: ["faith.sessyfyn"], grants: { spell: "Undertow" } },
  /*
   * --- a minor god's branch ends on its 5  [BUILT 2026-11-07]
   *
   * The eight minor gods' branches all ended on a know-how, a training or a rest token -- the
   * smallest rewards on leveling 4's list -- while each god's **5 sat on no node at all**. The
   * reason to put it here is the one already written down for the schools: *the 5 is what makes the
   * branch worth walking to the end*. A minor god's branch is three nodes, so the 5 goes on the
   * third and the **4 stays off the graph** for the god's menu node (4a) to offer.
   *
   * Nothing already on these nodes moved. The 5 is added beside it, which is why Driven Out still
   * teaches Burrowing and Battle Joy still grants its Health.
   */
  {
    id: "faith.sess.salt", name: "Salt Wisdom", after: ["faith.sess.tides"], bespoke: true,
    grants: { knowHow: "the sea, and what it does not forgive", spell: "The Sea Decides" }
  },

  {
    id: "faith.valtor", name: "Valtor", after: ["faith.calling"], title: "Valtor",
    exclusive: "faith", creed: "five",
    axis: "Tempo", resource: "Burn",
    signature: "The Drum", tactic: "The Drum Does Not Stop",
    /* [RULED 2026-12-27] Paid by the engine: one more Burn than the miracle prints (`spellPrice`). */
    obedience: "Every miracle you cast costs Burn 1 more than it prints.",
    obedienceRule: "miracleBurn",
    grants: { slotLimit: 1, spell: "The Drum" },
    /* [RULED 2026-12-29] No Defend half, no Block, no Parry. */
    tacticGrants: { rules: ["drum"] },
    lore:
      "The drum. Valtor is the Five's war god and the only one whose worship is audible from the "
      + "next valley.\n\nThe resource is **Burn**, spent in a rhythm rather than a burst, and the "
      + "drum does not stop is the whole of the doctrine. A priest of Valtor who stops is not "
      + "resting; they have lost the thread."
  },
  { id: "faith.valtor.drums", name: "The Drums", after: ["faith.valtor"], grants: { spell: "No Step Back" } },
  { id: "faith.valtor.fury", name: "Battle Joy", after: ["faith.valtor.drums"],
    grants: { health: 1, spell: "Valtor's Own" } },

  {
    id: "faith.fagar", name: "Fagar", after: ["faith.calling"], title: "Fagar",
    exclusive: "faith", creed: "five",
    axis: "Control", resource: "Spent",
    signature: "The Borrowed Face", tactic: "Nobody Remembers Your Face",
    tacticGrants: { rules: ["firstAttacker"] },
    obedience: "Each miracle may be cast once per fight. A trick works once.",
    /* [RULED 2026-12-27] Warned of, never blocked: a second cast in one fight is announced. */
    obedienceRule: "oneCastPerFight",
    grants: { slotLimit: 1, spell: "The Borrowed Face" },
    lore:
      "The borrowed face. Fagar is the Five's god of the ones who are not noticed, and the "
      + "priesthood is deliberately difficult to identify.\n\nYou spend **Spent** -- cards gone until "
      + "a rest, which is what a face costs. Nobody remembers your face is the gift and the "
      + "complaint: the miracles work and nobody can say who performed them."
  },
  { id: "faith.fagar.masks", name: "Masks", after: ["faith.fagar"], grants: { spell: "The Second Thought" } },
  /* Fagar's thesis is *the trick that works once*, so the know-how is the other side of it: the
   * trick you have already been shown, which is the one that will not work on you. */
  { id: "faith.fagar.trick", name: "The Trick", after: ["faith.fagar.masks"],
    grants: { knowHow: "a trick you have already seen done", spell: "Everyone Wears His Face" } },

  {
    id: "faith.vulpet", name: "Vulpet", after: ["faith.calling"], title: "Vulpet",
    exclusive: "faith", creed: "five",
    axis: "Preparation", resource: "an ally",
    signature: "The Outcast's Due", tactic: "Alone and Unafraid",
    tacticGrants: { rules: ["aloneUnafraid"] },
    obedience: "You may not accept help: no ally may Heal you, take a hit for you, or Shake a "
      + "condition off you.",
    /* [RULED 2026-12-27] An ally's automatic Bodyguard or Mend passes you over. */
    obedienceRule: "refusesHelp",
    grants: { slotLimit: 1, spell: "The Outcast's Due" },
    lore:
      "The outcast's god. Vulpet is owed by the people nobody else is obliged to, and the "
      + "priesthood goes where the rest of the Five will not.\n\nThe resource is **an ally** -- which "
      + "for this god means the opposite of Infantry's: you spend the fact of having one, and the "
      + "miracles are strongest for someone who is alone and unafraid."
  },
  { id: "faith.vulpet.road", name: "The Road", after: ["faith.vulpet"], grants: { spell: "Alone on the Road" } },
  {
    id: "faith.vulpet.driven", name: "Driven Out", after: ["faith.vulpet.road"], bespoke: true,
    /* **Burrowing**, the lingua franca of the burrower group (Firma.md). Vulpet was driven out by
     * everyone and became ruler of the land beneath, and the mole men down there follow the Queen
     * of the Dark: this node already knows where the unwanted go, and this is what they speak. */
    grants: {
      knowHow: "where the unwanted go, and who feeds them", language: "Burrowing",
      spell: "The Land Beneath"
    }
  },

  {
    id: "faith.brendan", name: "Brendan", after: ["faith.calling"], title: "Brendan",
    exclusive: "faith", creed: "five",
    axis: "Support", resource: "a turn spent early",
    signature: "Out of Barren Ground", tactic: "Roots",
    tacticGrants: { rules: ["roots"] },
    obedience: "Nothing he gives arrives on the turn you ask for it: every miracle resolves at "
      + "the start of your next turn at the earliest.",
    grants: { slotLimit: 1, spell: "Out of Barren Ground" },
    lore:
      "Growing things, in the least promising ground available. Brendan is the Five's quiet one and "
      + "the only god on this Way whose miracles are mostly agricultural.\n\nYou spend **a turn spent "
      + "early** -- the Trapmaker's price in a cassock, because roots take time and nothing Brendan "
      + "does pays off in the round it is cast."
  },
  { id: "faith.brendan.seed", name: "The Seed", after: ["faith.brendan"], grants: { spell: "Full Belly" } },
  { id: "faith.brendan.ground", name: "Slow Ground", after: ["faith.brendan.seed"],
    grants: { restTokens: 1, spell: "What Grows Out of Us" } },

  /* --- The Grey: three doors, matching its three holy books and three sects --- */
  {
    id: "faith.grey", name: "The Grey", after: ["faith.calling"], title: "The Grey",
    exclusive: "faith", creed: "grey",
    axis: "Reactions", resource: "range",
    signature: "The Silent Hour", tactic: "Close Enough to Touch",
    tacticGrants: { rules: ["closeTouch"] },
    obedience: "Adjacent only. Every miracle of The Grey reaches one square and no further.",
    grants: { slotLimit: 1, spell: "The Silent Hour" },
    lore:
      "Worshipped across the Iron District, where the emirs rule and the old assassin state holds "
      + "the central Rote. The Grey is the silent hour and the thing that happens in it.\n\nYou spend "
      + "**range** -- the Grey's miracles do not reach, which is the entire theology: close enough to "
      + "touch, or not at all."
  },
  { id: "faith.grey.quiet", name: "The Quiet Step", after: ["faith.grey"], grants: { spell: "Grey Judgement" } },
  /* The Grey is the silent approach, and `the knife` was a weapon wearing a training's clothes.
   * The knowledge is the approach rather than the blade: distance, and how much noise it costs. */
  { id: "faith.grey.arm", name: "Arm's Length", after: ["faith.grey.quiet"],
    grants: { knowHow: "how close you have to be, and how quiet", spell: "The Silent Knife" } },

  {
    id: "faith.purple", name: "The Purple", after: ["faith.calling"], title: "The Purple",
    exclusive: "faith", creed: "grey",
    axis: "Control", resource: "Taint",
    signature: "The First Taste", tactic: "The Cup Passes",
    tacticGrants: { rules: ["cupPasses"] },
    /* [RULED 2026-12-26] Paid by the engine on the first miracle of each fight (`purpleTaste`). */
    obedience: "The first miracle you cast each fight gives you 1 Body Taint. You are the first to "
      + "taste it, always.",
    obedienceRule: "firstMiracleTaints",
    grants: { slotLimit: 1, spell: "The First Taste" },
    lore:
      "The Grey's sibling, and the one that drinks first. The Purple takes what is in the "
      + "cup so that somebody else does not have to.\n\nThe resource is **Taint** -- the "
      + "intruder in your own deck, accepted on purpose. The cup passes is the kindest "
      + "promise on this Way and the most expensive: what it passes from is you."
  },
  { id: "faith.purple.dose", name: "The Dose", after: ["faith.purple"], grants: { spell: "Taste of the Rot" } },
  {
    id: "faith.purple.cup", name: "The Cup", after: ["faith.purple.dose"], bespoke: true,
    grants: { knowHow: "what is in the water, and who put it there", spell: "The Slow Failure" }
  },

  {
    id: "faith.yellow", name: "The Yellow", after: ["faith.calling"], title: "The Yellow",
    exclusive: "faith", creed: "grey",
    axis: "Preparation", resource: "halves",
    signature: "The Rumour", tactic: "Nobody Knows Where You Are",
    tacticGrants: { rules: ["nobodyKnows"] },
    /* [RULED 2026-12-27] Every miracle that outlasts your turn, whichever of the three gave it:
     * four of his own already print the upkeep, so the vow is what reaches the Grey's and the
     * Purple's. */
    /* [RULED 2026-12-28] When the upkeep is paid and what it costs: your secondary half, on each
     * of your turns after the casting, no card and no Stamina. The table collects it. */
    obedience: "A lie must be kept up: every miracle you cast that lasts past your turn, whichever "
      + "of the three gods gave it, takes your secondary half on each of your turns after the one "
      + "you cast it, at no card and no Stamina. Play that secondary instead and the miracle ends.",
    grants: { slotLimit: 1, spell: "The Rumour" },
    lore:
      "Rumour as a sacrament. The Yellow is the third of the Grey's siblings and the one the other "
      + "two do not discuss.\n\nYou spend **halves** -- the second action of a turn, given to being "
      + "somewhere other than where you are understood to be. Nobody knows where you are, which is a "
      + "protection and a loneliness."
  },
  { id: "faith.yellow.whispers", name: "Whispers", after: ["faith.yellow"], grants: { spell: "The Planted Word" } },
  {
    id: "faith.yellow.network", name: "The Network", after: ["faith.yellow.whispers"], bespoke: true,
    grants: { knowHow: "who carries a rumour, and how fast", spell: "The Lie That Held" }
  },

  /* --- the twenty-four menu nodes ---
   *
   * One behind every school and every god: **one formula or miracle of your choice from that
   * source's list**.
   *
   * Ninety-five of the hundred and forty-seven spells were on no node at all, and these are what
   * reach them. Nothing above changed to make room: every named grant on every branch is still
   * exactly the formula the branch was written around -- Rain and Lightning are still two nodes six
   * slots apart, which is the price way-cards 1.4 says a combo costs -- and this is one more node
   * on each branch rather than a rewrite of the ones there.
   *
   * They sit immediately behind the title, which is the earliest the choice can honestly be
   * offered: way-cards 3.4 argues the bottom of the ladder from a caster's FIRST day with the
   * school, and a node three steps further in would be arguing about their fourth.
   *
   * **Nine of these are the first thing behind their title.** The deep schools -- Necromancy,
   * Poison, Glamour, Tattoo, Asceticism, Shadow, Household, Ward, Divination -- are the level-8
   * ones a character crosses two branches to reach, and until now they were leaves: you arrived,
   * took the Signature, and the school had nothing else in it. A branch has to be worth walking to
   * the end (way-cards 3.4), and six formulas you could not be taught is not an end.
   */
  { id: "mind.blood.book", name: "The Opened Book", after: ["mind.blood"],
    grants: { choose: { from: "Blood Magic" } } },
  { id: "mind.elem.pages", name: "The Sphere's Pages", after: ["mind.elemental"],
    grants: { choose: { from: "Elemental Magic" } } },
  { id: "mind.spirit.written", name: "Another Pact Written", after: ["mind.spiritualism"],
    grants: { choose: { from: "Spiritualism" } } },
  { id: "mind.necro.ledger", name: "The Grave Ledger", after: ["mind.necromancy"],
    grants: { choose: { from: "Necromancy" } } },
  { id: "mind.poison.shelf", name: "The Apothecary's Shelf", after: ["mind.poison"],
    grants: { choose: { from: "Poison" } } },
  { id: "mind.glamour.face", name: "A Borrowed Face", after: ["mind.glamour"],
    grants: { choose: { from: "Glamour" } } },
  { id: "mind.tattoo.clean", name: "Skin Still Clean", after: ["mind.tattoo"],
    grants: { choose: { from: "Tattoo Magic" } } },
  { id: "mind.ascetic.given", name: "One More Thing Given", after: ["mind.asceticism"],
    grants: { choose: { from: "Asceticism" } } },
  { id: "mind.shadow.deeper", name: "A Deeper Dark", after: ["mind.shadow"],
    grants: { choose: { from: "Shadow Magic" } } },
  { id: "mind.house.book", name: "The Household Book", after: ["mind.household"],
    grants: { choose: { from: "Household Magic" } } },
  { id: "mind.ward.record", name: "The Warder's Record", after: ["mind.ward"],
    grants: { choose: { from: "Ward Magic" } } },
  { id: "mind.div.thread", name: "Another Thread", after: ["mind.divination"],
    grants: { choose: { from: "Divination" } } },

  /* And the twelve gods. A miracle costs nothing to learn -- a god grants it (way-cards 1.4) -- so
   * what a priest is choosing here is which part of the litany they know, not what it cost them. */
  { id: "faith.eg.recited", name: "The Rule Recited", after: ["faith.eternalgod"],
    grants: { choose: { from: "The Eternal God" } } },
  { id: "faith.es.another", name: "Another Word", after: ["faith.eternalspirit"],
    grants: { choose: { from: "The Eternal Spirit" } } },
  { id: "faith.vax.order", name: "The Next Order", after: ["faith.vax"],
    grants: { choose: { from: "Vax" } } },
  { id: "faith.first.else", name: "What Else Does Not Die", after: ["faith.first"],
    grants: { choose: { from: "The First" } } },
  { id: "faith.sess.next", name: "The Next Tide", after: ["faith.sessyfyn"],
    grants: { choose: { from: "Sessyfyn" } } },
  { id: "faith.valtor.again", name: "The Drum Again", after: ["faith.valtor"],
    grants: { choose: { from: "Valtor" } } },
  { id: "faith.fagar.another", name: "Another Mask", after: ["faith.fagar"],
    grants: { choose: { from: "Fagar" } } },
  { id: "faith.vulpet.further", name: "Further Out", after: ["faith.vulpet"],
    grants: { choose: { from: "Vulpet" } } },
  { id: "faith.brendan.season", name: "Another Season", after: ["faith.brendan"],
    grants: { choose: { from: "Brendan" } } },
  { id: "faith.grey.quieter", name: "Quieter Still", after: ["faith.grey"],
    grants: { choose: { from: "The Grey" } } },
  { id: "faith.purple.stronger", name: "A Stronger Dose", after: ["faith.purple"],
    grants: { choose: { from: "The Purple" } } },
  { id: "faith.yellow.longer", name: "A Longer Lie", after: ["faith.yellow"],
    grants: { choose: { from: "The Yellow" } } },

  /* --- the four holy orders: Way of Faith's second tier ---
   *
   * **A god is a choice between twelve. An order is what you do about it**, and until now this Way
   * had the first and not the second: twelve doors at the top and nothing behind any of them, where
   * the other three Ways put three titles at tier 1 and nine or ten behind them. A priest reached
   * level 5 and had nothing left in their own Way to walk toward.
   *
   * **The world wrote these before the rules did.** Every religion's *Groupings* section in
   * Firma.md lists the same kinds of institution under different names -- a religious secret police
   * (the Black Circle, God's Spirit), an order of knights (the Holy Shield, the Holy Sword), a
   * monastic order (the White Brothers, the Black Sisters, the Devoted) and the extreme (the
   * Flagellants, the Berserkers, the Mummers) -- and specializations.md listed all of it as content
   * that was reaching the rules through nothing at all.
   *
   * **So the order is the tier and the religion only names it**, which is what keeps this from
   * being twelve times four: an order is open to a priest of any god, so four titles serve twelve
   * where forty-eight would be needed to give each god its own. `faith.ordination` is `after` all
   * twelve, and `after` is OR (graph.mjs `satisfied`), so one god is enough and no god is special.
   *
   * **`exclusive: "order"` is the second family the group rule has ever had**, and it is the proof
   * that the rule was written general rather than for the gods: one order, for good, the same way
   * one religion is for good. A priest pays BOTH vows, because `termsOf` accumulates every
   * obedience owned -- and since 2026-12-31 holds both Tactics too, the god's and the order's.
   */
  { id: "faith.ordination", name: "Ordination",
    after: ["faith.eternalgod", "faith.eternalspirit", "faith.vax", "faith.first",
      "faith.sessyfyn", "faith.valtor", "faith.fagar", "faith.vulpet", "faith.brendan",
      "faith.grey", "faith.purple", "faith.yellow"],
    /* The hub of the four orders, and `the rule of an order` is a text, not a tool. What an
     * ordinand learns is the rule AND who is quietly outside it, which is the same shape as the
     * Black Circle's know-how one node along. */
    /* **[RULED 2026-12-13] And one miracle from your own god.** An order's lead-in could grant
     * none, being open to all twelve, so an order-route priest reached level 8 with one miracle
     * against a god-route priest's two or three (way-cards 2). `sworn` resolves against the
     * character's vows, so one node serves every god. */
    grants: { knowHow: "an order's rule, and the brother breaking it", choose: { from: "sworn" } } },

  /* One path node each, so the order arrives at level 8 like every other tier-2 title, and so the
   * level spent getting there is a level spent on the order rather than on the god. */
  { id: "faith.order.circle", name: "The Black Circle", after: ["faith.ordination"],
    grants: { knowHow: "who in a congregation is lying, and to whom" } },
  /* `shield and formation` was drill, and drill is not a tool either. The Holy Shield's knowledge
   * is the formation's failure point, which is what standing in one all day teaches. */
  { id: "faith.order.shield", name: "The Holy Shield", after: ["faith.ordination"],
    grants: { knowHow: "a shield wall, and where it is about to give" } },
  { id: "faith.order.cloister", name: "The Cloister", after: ["faith.ordination"],
    /* The infirmary is monastic in this world as in ours, and the training was the one a tool
     * named and no node taught: a Healer's Kit is Lore +2 and was capped at +1 for ever. */
    grants: { item: "Healer's Kit", restTokens: 1, knowHow: "treating wounds" } },
  /*
   * **And the door to Presence's practice column.**  **[BUILT 2026-12-06]**
   *
   * Every other approach's practised feature hangs off a level-7 node whose other grant is a
   * `knowHow` -- *Shadowing* and Quiet Worker, *Tumbling* and Light Step, *Stablework* and Quick
   * Eye, *The Watch* and Seen Worse, *Alley Work* and Good Name. This node already had the subject
   * and the shape: *working a crowd into a state* is a trained mouth described from the audience's
   * side, and its whole grant was that one line, which made it the thinnest rung at this level.
   *
   * Chosen over the Duellist's *Politician*, which is the more obvious trained speaker, because
   * that run already hands over `Light Step`: a second approach feature there would put two of the
   * six on one branch. The order is the only thing about this that is a compromise -- a generic
   * Presence feature now has a node door inside a religious order -- and `Vintner` is the secular
   * half of the same pair, so no character is obliged to take orders to learn to talk.
   */
  { id: "faith.order.drums", name: "The Pulpit", after: ["faith.ordination"],
    grants: { knowHow: "working a crowd into a state", feature: "Presence Mastery" } },

  {
    id: "faith.inquisitor", name: "Inquisitor", after: ["faith.order.circle"],
    title: "Inquisitor", exclusive: "order", creed: "circle",
    axis: "Control", resource: "a secret",
    signature: "The Writ", tactic: "Nobody Lies Twice",
    tacticGrants: { rules: ["nobodyLies"] },
    obedience: "You hold one thing about every ally that the others do not know, and the order "
      + "may ask you for it.",
    grants: { slotLimit: 1, card: "The Writ" },
    lore:
      "An order rather than a god: the Circle's writ, carried by somebody with the authority to ask "
      + "and the standing to be answered.\n\nYou spend **a secret** -- yours, held against theirs, "
      + "which is how a writ is actually enforced. Nobody lies twice is a promise about the second "
      + "lie, not the first."
  },
  {
    id: "faith.shieldsworn", name: "Shieldsworn", after: ["faith.order.shield"],
    title: "Shieldsworn", exclusive: "order", creed: "shield",
    /*
     * **This order wrote itself as taking a kept-free spell slot first, and that is the one thing
     * it must not take.** way-cards 1.4's invariant is that no list runs past the caster it is
     * handed to, and the whole trunk ladder exists to make a priest's five arrive with their god's
     * list -- a vow that empties one slot puts every god's strength-5 back out of reach, for a
     * quarter of the tier, in prose that no code path reads. It takes ground instead, which is
     * what a shield wall actually costs.
     */
    /*
     * **Support, not Position, and the cell test is what asked the question.** Position/ground is
     * the Artillerist's cell (way-cards 2.1) and two titles in one cell are the same
     * specialization written twice. Support is also the truer half: this order's Signature gives
     * its Block away and its Tactic guards the figure beside it, neither of which is about where
     * the holder stands.
     */
    axis: "Support", resource: "ground",
    signature: "The Order's Shield", tactic: "Nobody Falls Beside You",
    tacticGrants: { rules: ["nobodyFalls"] },
    /* [RULED 2026-12-28] *Forward* and *the enemy*, said: the Scout's own measure. */
    obedience: "You may not give ground: while an ally is nearer the nearest enemy than you are, "
      + "you may not end a move farther from that enemy.",
    grants: { slotLimit: 1, card: "The Order's Shield" },
    lore:
      "The order that stands in front. The Shieldsworn are hired by districts that cannot field "
      + "soldiers and trusted by people who have no reason to trust anybody.\n\n**Ground** is the "
      + "price, the Bodyguard's resource under vows: you stand where the person you are sworn to is "
      + "standing. Nobody falls beside you is the oath and the epitaph."
  },
  {
    id: "faith.anchorite", name: "Anchorite", after: ["faith.order.cloister"],
    title: "Anchorite", exclusive: "order", creed: "cloister",
    axis: "Deck shape", resource: "approach cards",
    signature: "The Long Silence", tactic: "The Empty Cell",
    /* [RULED 2026-12-26] Kept by the engine at every long rest (`cloister`, decks/play.mjs). */
    obedience: "At each long rest, three approach cards chosen at random are set aside until the "
      + "next one. The cloister keeps them.",
    obedienceRule: "cloister",
    grants: { slotLimit: 1, card: "The Long Silence" },
    /* [RULED 2026-12-31] The Empty Cell is a strong mind: Heckled and Compelled kept off through the
     * Immune machinery, and a smaller dose of every intruder that works on the mind. */
    tacticGrants: { immune: ["heckled", "compelled"], rules: ["emptyCell"] },
    lore:
      "Walled in, on purpose. An anchorite's cell is a room with a window onto a church and no "
      + "door, and the practice is old enough that nobody questions it.\n\nYou spend **approach cards** "
      + "-- the whole out-of-combat deck, given up in exchange for what silence buys. The empty cell "
      + "is not deprivation to an anchorite; it is the equipment."
  },
  {
    id: "faith.flagellant", name: "Flagellant", after: ["faith.order.drums"],
    title: "Flagellant", exclusive: "order", creed: "drums",
    axis: "Tempo", resource: "a permanent Wild",
    signature: "The Scourge", tactic: "Past Caring",
    tacticGrants: { rules: ["pastCaring"] },
    obedience: "One Wild stays in your Fate deck for good. An ecstasy is not a thing you put "
      + "down.",
    /* [RULED 2026-12-26] Put in the deck as the vow is sworn (graph.mjs, `fate`). */
    grants: { slotLimit: 1, card: "The Scourge", fate: "wild" },
    lore:
      "Past caring. The Flagellant is the order the others are embarrassed by and the one that "
      + "arrives when a town is already lost.\n\nThe resource is **a permanent Wild** -- Shadow "
      + "Magic's price kept for good, paid for the opposite reason: not to step through anything, but because what "
      + "you are doing to yourself does not come back. Nothing here is temporary."
  },

  /*
   * **Way of Oblivion's two lines** (the Way node is beside the other four, above). Each step
   * follows the last, so the road is one you walk, and you may stop and come back at any level.
   * Ten each because the deepest deck the other Ways can build at level 14 is about 26 cards, ten
   * over the starter's sixteen; the injury line matches it rather than guessing how many Maimings
   * a long career collects.
   */
  { id: "oblivion.forget.1", name: "Unlearned", after: ["oblivion"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.2", name: "Out of the Habit", after: ["oblivion.forget.1"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.3", name: "Rust", after: ["oblivion.forget.2"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.4", name: "Clean Hands", after: ["oblivion.forget.3"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.5", name: "Less to Carry", after: ["oblivion.forget.4"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.6", name: "Nothing Wasted", after: ["oblivion.forget.5"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.7", name: "Spare", after: ["oblivion.forget.6"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.8", name: "Pared Down", after: ["oblivion.forget.7"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.9", name: "To the Bone", after: ["oblivion.forget.8"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.forget.10", name: "Only What Matters", after: ["oblivion.forget.9"], needs: "card",
    grants: { prune: 1 } },
  { id: "oblivion.mend.1", name: "Set It Down", after: ["oblivion"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.2", name: "Scar Tissue", after: ["oblivion.mend.1"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.3", name: "Walk It Off", after: ["oblivion.mend.2"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.4", name: "Old News", after: ["oblivion.mend.3"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.5", name: "The Limp Goes", after: ["oblivion.mend.4"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.6", name: "Healed Wrong, Healed Anyway", after: ["oblivion.mend.5"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.7", name: "What the Body Forgets", after: ["oblivion.mend.6"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.8", name: "Mended", after: ["oblivion.mend.7"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.9", name: "Whole Again", after: ["oblivion.mend.8"], needs: "injury",
    grants: { pruneInjury: 1 } },
  { id: "oblivion.mend.10", name: "As If It Never Was", after: ["oblivion.mend.9"], needs: "injury",
    grants: { pruneInjury: 1 } },
];
