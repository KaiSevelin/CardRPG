import { recipeData } from "../challenges/recipe-rules.mjs";
import { ritualRecipes } from "./ritual-recipes.mjs";

/** The deck definitions double as the GM's searchable card library. */
function deck(name, icon, tags, entries) {
  const img = "systems/cardrpg/icons/" + icon + ".svg";
  const list = entries.map(([name, hint, overrides, trouble, extra]) => ({
    name, type: "challenge", face: 0, faces: [{ name, img }],
    back: { img: "systems/cardrpg/icons/challenge.svg" },
    system: { hint, allowed:Object.keys(overrides), overrides, trouble, tags: [tags, extra].filter(Boolean).join(", ") }
  }));
  return { name, list, build: card => card };
}

export const opposition = [
  deck("Delicacy", "lock-spy", "Mechanical, Precision", [
    ["Worn catch","The catch drags along a polished groove.",{"agility":2,wits:3},"A small part snaps with an audible crack."],
    ["Concealed spring","A fine click sounds inside the lock.",{"wits":2,"might":6,agility:4},"A hidden part shifts out of reach."],
    ["Familiar pattern","Three identical cuts mark the rim.",{"lore":1,wits:3},"The obvious method leaves a telltale mark."],
    ["Telltale seal","The wax shows every touch.",{"shadow":2,agility:4},"Someone will know the object was disturbed."],
    ["Slipping grip","The handle is slick with oil.",{"might":3,"agility":3},"You need a brace or a second pair of hands."],
    ["Last adjustment","The last pin bends easily.",{"agility":3,"lore":4},"Your tool jams and must be freed."]
  ]),
  deck("Hazard", "falling", "Physical, Environment", [
    ["Rising water","The water pulls at your boots.",{"might":3,agility:4},"Leave gear behind or lose the return route."],
    ["Narrow footing","Small stones slide from the ledge.",{"agility":2,wits:4},"The group is separated by a gap."],
    ["Warning signs","Fresh dust falls from a crack.",{"wits":1,lore:3},"The safe route is closing."],
    ["Sudden panic","The crowd surges towards the gate.",{"presence":2,wits:4},"Someone freezes in an exposed place."],
    ["Unstable ground","The ground rings hollow.",{"lore":3,"wits":3},"The path behind you collapses."],
    ["Brief opening","The opening is already closing.",{"agility":2,"might":2},"You reach cover but drop something useful."]
  ]),
  deck("Vigilance", "spy", "Stealth, Observation", [
    ["Changing watch","Two patrols cross paths here.",{"agility":2,"wits":2},"A fresh patrol blocks the way back."],
    ["Distracted guard","The guard is watching the dice.",{"shadow":1,agility:3},"The guard looks up and starts listening."],
    ["Familiar faces","The guards greet each regular by name.",{"presence":2,"shadow":6},"Someone asks who invited you."],
    ["Inspection","A clerk is checking the seals.",{"lore":2,presence:4},"The watch wants to examine your pack."],
    ["Bright light","The lamps leave hardly any shade.",{"wits":3,"shadow":6},"A witness sees something out of place."],
    ["Crowded passage","The crowd moves in tight groups.",{"shadow":2,"presence":3},"A bystander starts following you."]
  ]),
  deck("Distrust", "scales", "Social, Suspicion", [
    ["Missing detail","They pause over a missing detail.",{"wits":2,presence:3},"They ask for a name you did not expect to give."],
    ["Formal objection","The clerk taps the charter.",{"lore":2,presence:4},"They insist on a written record."],
    ["Bad reputation","They recognise your colours.",{"presence":3,shadow:5},"They name a rival who has warned them."],
    ["A private doubt","They keep glancing at the door.",{"shadow":2,"wits":3},"They want to speak to one of you alone."],
    ["Contradiction","Two accounts disagree.",{"wits":2,"shadow":5},"They want a witness to confirm the story."],
    ["A little goodwill","They offer you a seat.",{"presence":1,lore:3},"They ask for a small favour in return."]
  ]),
  deck("Workshop", "lock-spy", "Mechanical", [
    ["Corroded pins","Rust fills the pinholes.",{"might":2,"lore":3},"A pin breaks off inside the lock.","Decay, Obstruction"],
    ["Hair trigger","A taut wire leads to a bell.",{"wits":3,"agility":3},"A warning bell sounds nearby.","Trap, Precision"]
  ]),
  deck("Manuscript", "lock-spy", "Writing, Precision", [
    ["Faded ink","Water has lifted the ink.",{wits:2,lore:3},"Comparing the faint letters costs another hour."],
    ["Interlocking lines","The strokes overlap.",{agility:2,wits:4},"A second sheet is spoiled."],
    ["Old notation","The date uses an older calendar.",{lore:2,wits:4},"A conspicuous correction betrays the scribe."],
    ["Repeated refrain","A line appears twice.",{wits:2,lore:2},"The work runs an hour late."],
    ["Mirror script","The letters look reversed.",{agility:3,lore:3},"A discarded draft reveals a passage."],
    ["Broken margin","The final column is torn.",{wits:3,agility:3},"The owner recognises traces of the copying."]
  ]),
  deck("Captain Aldric", "scales", "Social, Authority", [
    ["Orders from above","He points to the seal on his orders.",{"lore":2,presence:5},"He sends for confirmation."],
    ["A father's worry","He keeps a small portrait beside the register.",{"presence":2,wits:3},"He demands your personal guarantee."],
    ["Duty to the watch","He watches the clock.",{"wits":3,presence:4},"He assigns an escort."],
    ["A written record","He pushes a pen towards you.",{"lore":3,agility:4},"Your names go into the register."]
  ]),
  deck("Craftsmanship","challenge","Craftsmanship",[
    ["Warped frame","The frame bows when the clamps close.",{"might":3,"agility":2},"A brace splits."],
    ["Brittle seam","A thin crack glitters in the seam.",{"lore":2,"wits":3},"The joint needs regular tending."],
    ["Fading heat","The metal is already losing colour.",{"agility":3,"might":4},"The tool warps."],
    ["Uneven grain","The grain changes direction at the knot.",{"wits":2,"agility":3},"A distinctive scar remains."],
    ["Missing tooth","A gear skips every third turn.",{"lore":3,"wits":2,"might":5},"A spare cog is spent."],
    ["Fine filigree","Even a breath moves the wire.",{"agility":4,"lore":3},"The pattern reveals its maker."]
  ]),
  deck("Healing","challenge","Healing",[
    ["Shallow breaths","The chest barely rises.",{"lore":2,"wits":3},"The patient needs warmth."],
    ["Shaking hands","The patient recoils from the needle.",{"presence":2,"agility":3},"The patient cries out."],
    ["Swelling","The skin tightens under the bandage.",{"wits":2,"lore":3},"Use a fresh dressing."],
    ["Spasm","The patient arches off the table.",{"might":3,"presence":3},"The table cracks."],
    ["Faint pulse","The pulse fades at each exhalation.",{"lore":4,"wits":3},"The patient must be carried."],
    ["Closing wound","The edges meet before you can finish.",{"agility":3,"lore":4},"An unmistakable scar forms."]
  ]),
  deck("Invocation","challenge","Invocation",[
    ["False echo","An echo adds a syllable.",{"lore":2,"presence":3},"Someone outside hears the name."],
    ["Broken metre","The refrain ends a beat early.",{"wits":2,"presence":3},"The chorus loses its voice."],
    ["Old dialect","The final sign has two readings.",{"lore":3,"wits":4},"The words betray your origin."],
    ["Faltering voice","The air tastes of ash.",{"might":3,"presence":2},"A cough alerts a guard."],
    ["Listening dark","A second voice waits for a pause.",{"shadow":3,"presence":4},"The voice learns your name."],
    ["Unwritten ending","The last line is blank.",{"lore":4,"presence":5,"wits":3},"A witness remembers the words."]
  ]),
  deck("Containment","challenge","Containment",[
    ["Running water","A trickle cuts across the boundary.",{"agility":2,"wits":3},"The room floods slowly."],
    ["Gap in the line","A hairline gap opens where two signs meet.",{"wits":2,"lore":3},"Use the last of the chalk."],
    ["Buckling seal","The door strains against its bolts.",{"might":3,"lore":4},"The lock is ruined."],
    ["Moving shadow","The shadow slips across the circle.",{"shadow":3,"agility":4},"It leaves a footprint outside."],
    ["Loose stopper","The stopper jumps with each breath.",{"might":2,"agility":3},"The vessel rattles from now on."],
    ["Reversed rune","A line reflects the wrong way.",{"lore":3,"wits":4},"The mark burns into the floor."]
  ]),
  deck("Performance","challenge","Performance",[
    ["Missed beat","A drum skips a beat.",{"agility":2,"wits":3},"The audience sees the stumble."],
    ["Hostile crowd","A heckler calls for an encore.",{"presence":3,"shadow":4},"A rival takes offence."],
    ["Broken string","A string frays beneath your fingers.",{"agility":3,"wits":2},"The instrument needs repair."],
    ["Forgotten verse","The singer looks to you for a line.",{"presence":2,"lore":3},"The improvisation becomes gossip."],
    ["Narrow stage","A floorboard bends beneath your heel.",{"agility":3,"shadow":4},"A board snaps."],
    ["Final note","The last note must carry down the tunnel.",{"presence":4,"might":3},"Something distant answers."]
  ]),
  deck("Communion","challenge","Communion",[
    ["Twin memories","Two voices claim the same memory.",{"wits":2,"lore":3},"You remember a stranger's grief."],
    ["Withdrawn spirit","The visitor turns away at every question.",{"presence":3,"shadow":4},"It asks for a favour."],
    ["Buried name","A familiar name hides beneath the whispers.",{"lore":2,"wits":3},"Someone else hears it."],
    ["Borrowed face","Your reflection mouths unfamiliar words.",{"presence":3,"wits":4},"A mirror clouds over."],
    ["Open channel","Other voices gather just out of sight.",{"shadow":3,"lore":4},"A listener learns the meeting place."],
    ["Last farewell","The visitor asks you to stay.",{"presence":4,"lore":3},"You carry a message for the dead."]
  ]),
  deck("Endurance","challenge","Endurance",[
    ["Heavy eyelids","Every pause feels longer.",{"might":2,"wits":3},"You miss a distant signal."],
    ["Cold stone","Your fingertips are turning white.",{"might":3,"agility":4},"A glove tears."],
    ["Long silence","A companion starts to nod.",{"presence":2,"wits":3},"Your voice carries down the hall."],
    ["Failing light","The wick sputters.",{"wits":2,"agility":3},"The oil runs out."],
    ["Punishing rhythm","Every beat jars your shoulders.",{"might":4,"agility":3},"Your hands blister."],
    ["Last watch","The last hour seems to repeat.",{"lore":4,"might":3,"presence":5},"Dawn catches you in plain sight."]
  ]),
  /* [BUILT 2026-12-21] Three decks for the common challenges: the road, a chase and a deal. */
  deck("Wilderness","boot-prints","Survival, Navigation",[
    ["Washed-out trail","Rain has turned the tracks to mud.",{"wits":2,"lore":3},"You double back and lose an hour."],
    ["Thick undergrowth","Thorns close over the path.",{"might":2,"agility":3},"Packs and cloaks are torn."],
    ["Bad water","The stream smells faintly of rot.",{"lore":2,"wits":3},"Someone drinks before anyone notices."],
    ["Early dusk","The light fails early under the trees.",{"wits":3,"might":4},"You make camp in a poor place."],
    ["Fresh sign","Broken branches and fresh droppings.",{"lore":1,"shadow":3},"Something large follows you."],
    ["Turning weather","The wind swings round and the air chills.",{"lore":2,"might":4},"Everyone is soaked and cold."]
  ]),
  deck("Pursuit","run","Chase, Speed",[
    ["Crowded lane","A cart blocks half the lane.",{"agility":2,"presence":4},"You knock over a stall."],
    ["Sudden turn","They dart into an alley.",{"wits":2,"agility":3},"You lose sight of them for a moment."],
    ["Rooftop gap","The next roof is further than it looked.",{"agility":3,"might":4},"You land hard and limp."],
    ["Doubling back","The footsteps ahead stop.",{"wits":3,"shadow":3},"They see who is following."],
    ["Open ground","There is nowhere to hide and nothing to slow them.",{"might":2,"agility":3},"You are winded."],
    ["Shut gate","A gate swings shut behind them.",{"lore":2,"might":4},"You take the long way round."]
  ]),
  deck("Bargaining","hand","Social, Trade",[
    ["Opening price","The first price is an insult.",{"presence":2,"wits":3},"You pay more than you meant to."],
    ["Close inspection","They turn your offer over in their hands.",{"lore":2,"wits":4},"They find a flaw in what you offered."],
    ["Rival buyer","Someone else is interested.",{"presence":3,"shadow":4},"The rival will remember you."],
    ["Hard terms","They want payment in advance.",{"wits":2,"lore":3},"You accept a condition you will regret."],
    ["Old debt","They mention what your people still owe.",{"presence":3,"lore":4},"The debt must be settled first."],
    ["Handshake","They spit in their palm and hold it out.",{"presence":1,"might":3},"Witnesses hear the price."]
  ]),
  /*
   * [BUILT 2026-12-23] **One deck for each kind of check, so a challenge says what it tests.** A
   * mechanical lock wants hands and an eye, forcing one wants strength, and a code lock wants a
   * head for patterns: the same door, three different skills. How hard it is belongs to the GM's
   * modifier on the challenge card, not to a second, harder copy of the challenge.
   */
  deck("Tumblers","lock-spy","Mechanical, Lock",[
    ["Stiff pins","The pins only rise under steady pressure.",{"agility":2,"wits":3},"A pick snaps inside the lock."],
    ["False set","The cylinder turns a hair, then stops.",{"wits":2,"agility":3},"The lock resets and an hour is gone."],
    ["Tight keyway","There is barely room for one tool.",{"agility":3,"wits":4},"The pick scratches the face of the lock."],
    ["Grit in the works","Something grinds when the pins move.",{"agility":2,"lore":3},"The lock jams until it is cleaned."],
    ["Familiar maker","The maker's mark belongs to a guild you know.",{"lore":2,"agility":3},"The guild will hear that the lock was opened."],
    ["Creaking door","The door beyond creaks at every touch.",{"agility":2,"shadow":3,"wits":5},"Someone inside hears the lock give."]
  ]),
  deck("Brute Force","breaking-chain","Physical, Force",[
    ["Heavy hasp","The hasp is as thick as a thumb.",{"might":2,"lore":4},"The noise carries through the building."],
    ["Rusted bolt","Rust has welded the bolt in place.",{"might":3,"lore":3},"The tool bends beyond use."],
    ["Weak hinge","The hinge pins are older than the lock.",{"lore":2,"might":4},"The door comes down with a crash."],
    ["Iron bands","The box is bound in iron.",{"might":3,"agility":4},"Something inside breaks."],
    ["Leverage","A crowbar would do it, if it held.",{"might":2,"agility":3},"Your hands are cut and bleeding."],
    ["Set in stone","The frame is mortared into the wall.",{"might":4,"wits":3},"You are winded, and someone is coming."]
  ]),
  deck("Cipher","lock-spy","Puzzle, Code",[
    ["Worn numbers","Three of the dials are worn smooth.",{"wits":2,"lore":3},"A wrong guess locks the dials for an hour."],
    ["Old calendar","The symbols are the months of an older calendar.",{"lore":2,"wits":3},"The lock seals until dawn."],
    ["Feel of the dial","Each dial clicks faintly at one point.",{"agility":2,"wits":4},"A dial sticks halfway."],
    ["Riddle plate","A verse is engraved above the dials.",{"lore":2,"wits":3,"presence":5},"The verse meant something else entirely."],
    ["Decoy sequence","An obvious pattern is scratched beside the lock.",{"wits":3,"lore":4},"The decoy sets off an alarm."],
    ["Counterweight","Something heavy shifts inside at each turn.",{"wits":2,"agility":3},"The mechanism drops and must be reset."]
  ]),
  deck("Trap","lock-spy","Trap, Precision",[
    ["Pressure plate","One flagstone sits a finger lower than the rest.",{"wits":2,"agility":3},"The plate clicks under someone's foot."],
    ["Tripwire","A thread glints at ankle height.",{"wits":2,"agility":4},"The wire snaps."],
    ["Poisoned needle","A needle hides in the latch.",{"agility":2,"lore":3},"Someone is pricked."],
    ["Known design","It is a soldier's trap from the old wars.",{"lore":2,"wits":3},"A second trap was laid under the first."],
    ["Spring blade","A slot runs along the wall.",{"agility":3,"might":4},"The blade fires into the corridor."],
    ["Counterweight","The trap hangs on a balance.",{"wits":3,"agility":3},"The mechanism resets, armed."]
  ]),
  deck("Climb","falling","Physical, Climbing",[
    ["Loose stone","A hold crumbles in your hand.",{"agility":2,"might":4},"A stone falls on whoever is below."],
    ["Sheer face","There is nothing to hold for an arm's length.",{"might":2,"agility":3},"Someone has to be hauled up."],
    ["Overhang","The wall leans out above you.",{"might":3,"agility":3},"Your arms give out and you slide back."],
    ["Wet rock","Spray has slicked every hold.",{"agility":3,"wits":3},"A pack slips loose and falls."],
    ["Hidden route","A crack runs up the wall, if you can see it.",{"wits":2,"might":4},"The route ends in a dead end."],
    ["High wind","The wind tugs at cloaks and ropes.",{"might":2,"presence":4},"Someone freezes and will not move."]
  ]),
  deck("Current","falling","Physical, Water",[
    ["Strong current","The water drags at your legs.",{"might":2,"agility":4},"Someone is swept downstream."],
    ["Hidden snag","Branches lurk under the surface.",{"wits":2,"agility":3},"Clothing tears and gear is lost."],
    ["Cold water","The cold steals your breath.",{"might":3,"presence":4},"Everyone is numb and shaking."],
    ["Ford stones","Old stones mark a ford, half sunk.",{"lore":2,"wits":3},"The ford is deeper than it looked."],
    ["Slippery bed","The stones underfoot are slick with weed.",{"agility":2,"might":3},"Someone goes under."],
    ["Rising flood","The water rises as you watch.",{"might":3,"wits":3},"The far bank is out of reach for now."]
  ])
];

/**
 * **The shelves of the challenge library.**  **[BUILT 2026-12-21]**
 *
 * Every challenge the system ships says where it belongs: *Prepared* for the worked examples tied
 * to a place and a person, *Common/<folder>* for the generic ones a GM reaches for mid-session,
 * and *Rituals* for recipes. The builder turns these into compendium folders, and the Table Board
 * reads the same flag, so the two cannot disagree about where a challenge lives.
 */
export const SHELVES = ["Prepared", "Common", "Rituals"];
export const COMMON_FOLDERS = ["Locks and Traps", "Persuasion", "Stealth", "Chases", "Wilderness",
  "Hazards", "Knowledge and Craft", "Endurance"];

/**
 * Generic challenges: [folder, name, allowed, consequence, [goal, deck]...].
 *
 * **[CHANGED 2026-12-23] Each one is a kind of check, and none is a difficulty.** *Pick a Simple
 * Lock* and *Open a Strongbox* were the same check twice, the second with a +1 on a stage. They are
 * now *Pick a Mechanical Lock*, *Force a Lock* and *Crack a Code Lock*, which ask for different
 * skills, and no stage carries a modifier: the GM raises or lowers a challenge on its card.
 */
const COMMON = [
  ["Locks and Traps", "Pick a Mechanical Lock", 1, "The lock jams. Force it, leave it or find the key.",
    ["Work the tumblers", "Tumblers"]],
  ["Locks and Traps", "Force a Lock", 1, "The lock is ruined, and the noise brings someone.",
    ["Break it open", "Brute Force"]],
  ["Locks and Traps", "Crack a Code Lock", 1, "The lock seals itself, or an alarm sounds.",
    ["Find the pattern", "Cipher"], ["Set the sequence", "Cipher"]],
  ["Locks and Traps", "Disarm a Trap", 0, "The trap goes off.",
    ["Find the trigger", "Trap"], ["Make it safe", "Trap"]],
  ["Persuasion", "Convince a Guard", 1, "The guard calls for the sergeant.",
    ["Explain who you are", "Distrust"], ["Give a reason to let you pass", "Distrust"]],
  ["Persuasion", "Bluff Past a Checkpoint", 1, "You are held for questioning.",
    ["Blend into the queue", "Vigilance"], ["Answer the clerk", "Distrust"]],
  ["Persuasion", "Strike a Bargain", 1, "No deal, or a price that hurts.",
    ["Open the haggling", "Bargaining"], ["Settle the terms", "Bargaining"]],
  ["Persuasion", "Calm a Crowd", 1, "The crowd turns on someone.",
    ["Get their attention", "Performance"], ["Turn the mood", "Performance"]],
  ["Stealth", "Sneak Past a Sentry", 0, "The sentry raises the alarm.",
    ["Slip past", "Vigilance"]],
  ["Stealth", "Slip Into a Guarded Building", 1, "The alarm is raised inside.",
    ["Cross the yard", "Vigilance"], ["Open a side door", "Delicacy"], ["Find the way inside", "Vigilance"]],
  ["Stealth", "Tail Someone Through a Crowd", 1, "They notice you, or vanish.",
    ["Keep them in sight", "Pursuit"], ["Stay unseen", "Vigilance"]],
  ["Chases", "Chase Down a Fugitive", 1, "They get away.",
    ["Close the distance", "Pursuit"], ["Cut them off", "Pursuit"], ["Bring them down", "Pursuit"]],
  ["Chases", "Shake Off Pursuers", 1, "They corner you.",
    ["Break line of sight", "Pursuit"], ["Go to ground", "Vigilance"]],
  ["Wilderness", "Find the Way", 1, "You are lost. A day is gone, and the supplies with it.",
    ["Pick a route", "Wilderness"], ["Hold the course", "Wilderness"]],
  ["Wilderness", "Track a Quarry", 1, "The trail goes cold.",
    ["Find the trail", "Wilderness"], ["Follow it to the end", "Wilderness"]],
  ["Wilderness", "Endure Foul Weather", 1, "Everyone wakes exhausted.",
    ["Find shelter", "Wilderness"], ["Last the night", "Endurance"]],
  ["Hazards", "Climb a Wall or Cliff", 1, "Someone falls.",
    ["Find holds", "Climb"], ["Reach the top", "Climb"]],
  ["Hazards", "Cross Dangerous Water", 1, "Someone is swept away, and gear is lost.",
    ["Cross", "Current"]],
  ["Hazards", "Escape a Collapsing Building", 1, "Someone is trapped under the rubble.",
    ["Find a way out", "Hazard"], ["Get through the dust", "Hazard"], ["Get everyone clear", "Hazard"]],
  ["Knowledge and Craft", "Decipher an Old Text", 1, "You read it wrong, and do not know it.",
    ["Make out the letters", "Manuscript"], ["Work out what it means", "Manuscript"]],
  ["Knowledge and Craft", "Treat a Serious Wound", 1, "The patient gets worse.",
    ["Stop the bleeding", "Healing"], ["Close the wound", "Healing"]],
  ["Knowledge and Craft", "Repair Damaged Gear", 1, "It is beyond repair here.",
    ["Repair it", "Craftsmanship"]],
  ["Endurance", "Keep Watch Through the Night", 1, "Something reaches the camp unseen.",
    ["Stay awake", "Endurance"], ["Notice what comes", "Vigilance"]],
  ["Endurance", "Forced March", 1, "You arrive late, or spent.",
    ["Set the pace", "Endurance"], ["Keep going", "Endurance"], ["Arrive in time", "Endurance"]]
];

export function samples(reference) {
  const stage = (goal, deck, modifier = 0) => ({ goal, deck: reference(deck), modifier });
  return [
    { name: "Escape the Flooded Prison", allowed: 1, consequence: "The watch closes the gate.",
      stages: [stage("Open the cell", "Delicacy"), stage("Pass the watch", "Vigilance"),
        stage("Cross the spillway", "Hazard")] },
    { name: "Convince Captain Aldric", allowed: 2, consequence: "Aldric summons his superior.",
      notes: "His duty and his family pull him in different directions. His daughter needs treatment. He will never sacrifice his soldiers.",
      stages: [stage("Establish your identity", "Distrust"), stage("Justify entry before curfew", "Captain Aldric", 1),
        stage("Settle responsibility for the risk", "Captain Aldric")] },
    { name: "The Third Landing • Rescue", allowed: 2, consequence: "The rising water cuts off the inspection stair.",
      stages: [stage("Locate the inspection stair", "Hazard"), stage("Rig the line", "Delicacy"),
        stage("Persuade Iven to open the service hatch", "Distrust"), stage("Bring both survivors across", "Hazard")] },
    { name: "Copy Recipe", allowed: 0, recipe:recipeData("Copy Recipe",[{}]),
      notes: "One complete recipe per copy, including learned texts and translations. Understand the source and output languages. Spend a folio and ink. One hour per original stage. Discuss Copy Recipe with the GM for advantage. A Partial produces a reliable copy. Use an ordinary Twist.",
      consequence: "The copy is unusable. Lose the time, ink and folio. The source survives.",
      stages: [stage("Reproduce one complete recipe and verify every line", "Manuscript")] },
    ...ritualRecipes(stage),
    ...COMMON.map(([folder, name, allowed, consequence, ...stages]) => ({ name, allowed, consequence,
      shelf: "Common/" + folder, stages: stages.map(([goal, deck]) => stage(goal, deck)) }))
  ].map(({ name, shelf, ...def }) => ({ name, type: "challenge", img: "systems/cardrpg/icons/challenge.svg",
    flags: { cardrpg: { shelf: shelf ?? (def.recipe ? "Rituals" : "Prepared") } },
    system: { objective: name, unlimited: false, notes: "", ...def } }));
}

/**
 * **The Table Board's ready-made checks and saves.**  [BUILT 2026-12-23]
 *
 * Each names what it tests, the natural approach first, and none prints a number: the board prices
 * the first approach at the normal difficulty less two, the second at less one and a third at the
 * normal difficulty -- the shape `saveTargets` gives a printed save -- and the GM moves all of them
 * on the card. [folder, name, approaches, on failure, with one token (saves only)].
 */
export const CHECK_FOLDERS = ["Body", "Senses", "Mind", "People", "Stealth"];
export const COMMON_CHECKS = [
  ["Body", "Force a door", ["might", "lore"], "The door holds, and everyone heard."],
  ["Body", "Climb", ["might", "agility"], "You fall, or are stuck halfway."],
  ["Body", "Jump a gap", ["agility", "might"], "You fall short."],
  ["Body", "Keep your balance", ["agility", "wits"], "You fall."],
  ["Body", "Swim", ["might", "agility"], "The water carries you off."],
  ["Body", "Lift something heavy", ["might", "lore"], "It will not move, or it falls."],
  ["Senses", "Spot something hidden", ["wits", "lore"], "You miss it."],
  ["Senses", "Listen at a door", ["wits", "shadow"], "You hear nothing, or they hear you."],
  ["Senses", "Search a room", ["wits", "lore", "agility"], "It takes an hour, or you miss it."],
  ["Senses", "Follow tracks", ["wits", "lore"], "The trail is lost."],
  ["Mind", "Recall what you know", ["lore", "wits"], "You remember it wrongly."],
  ["Mind", "Find the way", ["lore", "wits"], "You lose time, or the way."],
  ["Mind", "Work out a mechanism", ["wits", "lore", "agility"], "It jams."],
  ["Mind", "Patch up a wound", ["lore", "agility"], "The bleeding does not stop."],
  ["People", "Persuade", ["presence", "wits"], "They refuse, and will not be asked twice."],
  ["People", "Deceive", ["shadow", "presence"], "They see through it."],
  ["People", "Intimidate", ["presence", "might"], "They call your bluff."],
  ["People", "Read a person", ["wits", "presence"], "You read them wrongly."],
  ["People", "Calm an animal", ["presence", "lore"], "It bolts or bites."],
  ["Stealth", "Sneak", ["shadow", "agility"], "You are seen."],
  ["Stealth", "Hide", ["shadow", "wits"], "You are found."],
  ["Stealth", "Sleight of hand", ["agility", "shadow"], "You are caught in the act."],
  ["Stealth", "Pick a lock quickly", ["agility", "wits"], "The lock holds, and time is lost."]
];
export const SAVE_FOLDERS = ["Harm", "Body", "Mind", "Footing"];
export const COMMON_SAVES = [
  ["Harm", "Falling rocks", ["agility", "might"], "Take 2 damage", "Take 1 damage"],
  ["Harm", "Fire or blast", ["agility", "might"], "Take 3 damage and become Burning", "Take 1 damage"],
  ["Harm", "Pit or fall", ["agility", "wits"], "Fall and take 2 damage", "Catch the edge"],
  ["Harm", "Drowning", ["might", "agility"], "Take 2 damage and drop what you carry", "Drop what you carry"],
  ["Body", "Poison", ["might", "agility"], "Poisoned (2)", "Poisoned (1)"],
  ["Body", "Disease", ["might", "lore"], "Fall ill until a long rest", "Feel it coming on"],
  ["Body", "Cold and exposure", ["might", "lore"], "Take 1 damage and become Slowed", "Become Slowed"],
  ["Body", "Gas or smoke", ["might", "wits"], "Dazed (2)", "Dazed (1)"],
  ["Mind", "Fear", ["presence", "wits"], "Flee, or freeze in place", "Hesitate: Marked"],
  ["Mind", "Compulsion", ["presence", "wits"], "Compelled (1)", "Marked"],
  ["Mind", "Illusion", ["wits", "lore"], "Believe it", "Doubt it, but act as if it were real"],
  ["Footing", "Grabbed", ["might", "agility"], "Grappled (2)", "Slowed (1)"],
  ["Footing", "Knocked down", ["might", "agility"], "Prone", "Off Balance"],
  ["Footing", "Swept off your feet", ["agility", "might"], "Prone and carried a square", "Off Balance"]
];
