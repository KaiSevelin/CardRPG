import { recipeData } from "../challenges/recipe-rules.mjs";
import { ritualRecipes } from "./ritual-recipes.mjs";

/** The deck definitions double as the GM's searchable card library. */
function deck(name, icon, tags, entries) {
  const img = "systems/cardrpg/icons/" + icon + ".svg";
  const list = entries.map(([name, base, overrides, trouble, extra]) => ({
    name, type: "challenge", face: 0, faces: [{ name, img }],
    back: { img: "systems/cardrpg/icons/challenge.svg" },
    system: { base, overrides, trouble, tags: [tags, extra].filter(Boolean).join(", ") }
  }));
  return { name, list, build: card => card };
}

export const opposition = [
  deck("Delicacy", "lock-spy", "Mechanical, Precision", [
    ["Worn catch",4,{"agility":3},"A small part snaps with an audible crack."],
    ["Concealed spring",5,{"wits":3,"might":7},"A hidden part shifts out of reach."],
    ["Familiar pattern",4,{"lore":2},"The obvious method leaves a telltale mark."],
    ["Telltale seal",5,{"shadow":3},"Someone will know the object was disturbed."],
    ["Slipping grip",5,{"might":4,"agility":4},"You need a brace or a second pair of hands."],
    ["Last adjustment",6,{"agility":4,"lore":5},"Your tool jams and must be freed."]
  ]),
  deck("Hazard", "falling", "Physical, Environment", [
    ["Rising water",5,{"might":4},"Leave gear behind or lose the return route."],
    ["Narrow footing",5,{"agility":3},"The group is separated by a gap."],
    ["Warning signs",4,{"wits":2},"The safe route is closing."],
    ["Sudden panic",5,{"presence":3},"Someone freezes in an exposed place."],
    ["Unstable ground",6,{"lore":4,"wits":4},"The path behind you collapses."],
    ["Brief opening",4,{"agility":3,"might":3},"You reach cover but drop something useful."]
  ]),
  deck("Vigilance", "spy", "Stealth, Observation", [
    ["Changing watch",4,{"agility":3,"wits":3},"A fresh patrol blocks the way back."],
    ["Distracted guard",4,{"shadow":2},"The guard looks up and starts listening."],
    ["Familiar faces",5,{"presence":3,"shadow":7},"Someone asks who invited you."],
    ["Inspection",5,{"lore":3},"The watch wants to examine your pack."],
    ["Bright light",6,{"wits":4,"shadow":7},"A witness sees something out of place."],
    ["Crowded passage",5,{"shadow":3,"presence":4},"A bystander starts following you."]
  ]),
  deck("Distrust", "scales", "Social, Suspicion", [
    ["Missing detail",4,{"wits":3},"They ask for a name you did not expect to give."],
    ["Formal objection",5,{"lore":3},"They insist on a written record."],
    ["Bad reputation",6,{"presence":4},"They name a rival who has warned them."],
    ["A private doubt",5,{"shadow":3,"wits":4},"They want to speak to one of you alone."],
    ["Contradiction",5,{"wits":3,"shadow":6},"They want a witness to confirm the story."],
    ["A little goodwill",4,{"presence":2},"They ask for a small favour in return."]
  ]),
  deck("Workshop", "lock-spy", "Mechanical", [
    ["Corroded pins",5,{"might":3,"lore":4},"A pin breaks off inside the lock.","Decay, Obstruction"],
    ["Hair trigger",6,{"wits":4,"agility":4},"A warning bell sounds nearby.","Trap, Precision"]
  ]),
  deck("Manuscript", "lock-spy", "Writing, Precision", [
    ["Faded ink",4,{wits:3},"Comparing the faint letters costs another hour."],
    ["Interlocking lines",5,{agility:3},"A second sheet is spoiled."],
    ["Old notation",5,{lore:3},"A conspicuous correction betrays the scribe."],
    ["Repeated refrain",4,{wits:3,lore:3},"The work runs an hour late."],
    ["Mirror script",5,{agility:4,lore:4},"A discarded draft reveals a passage."],
    ["Broken margin",6,{wits:4,agility:4},"The owner recognises traces of the copying."]
  ]),
  deck("Captain Aldric", "scales", "Social, Authority", [
    ["Orders from above",6,{"lore":3},"He sends for confirmation."],
    ["A father's worry",4,{"presence":3},"He demands your personal guarantee."],
    ["Duty to the watch",5,{"wits":4},"He assigns an escort."],
    ["A written record",5,{"lore":4},"Your names go into the register."]
  ])
];

export function samples(reference) {
  const stage = (goal, deck, modifier = 0) => ({ goal, deck: reference(deck), modifier });
  return [
    { name: "Escape the Flooded Prison", allowed: 1, consequence: "The watch closes the gate.",
      stages: [stage("Open the cell", "Delicacy"), stage("Pass the watch", "Vigilance"),
        stage("Cross the spillway", "Hazard")] },
    { name: "Convince Captain Aldric", allowed: 2, consequence: "Aldric summons his superior.",
      notes: "Duty 3, family 2. His daughter needs treatment. He will never sacrifice his soldiers.",
      stages: [stage("Establish your identity", "Distrust"), stage("Justify entry before curfew", "Captain Aldric", 1),
        stage("Settle responsibility for the risk", "Captain Aldric")] },
    { name: "The Third Landing • Rescue", allowed: 2, consequence: "The rising water cuts off the inspection stair.",
      stages: [stage("Locate the inspection stair", "Hazard"), stage("Rig the line", "Delicacy"),
        stage("Persuade Iven to open the service hatch", "Distrust"), stage("Bring both survivors across", "Hazard")] },
    { name: "Copy Recipe", allowed: 0, recipe:recipeData("Copy Recipe",[{}]),
      notes: "One complete recipe per copy, including learned texts and translations. Understand the source and output languages. Spend a folio and ink. One hour per original stage. Invoke Copy Recipe for advantage. A Partial produces a reliable copy. Use an ordinary Twist.",
      consequence: "The copy is unusable. Lose the time, ink and folio. The source survives.",
      stages: [stage("Reproduce one complete recipe and verify every line (Lore, Wits or Agility)", "Manuscript")] },
    ...ritualRecipes(stage)
  ].map(({ name, ...def }) => ({ name, type: "challenge", img: "systems/cardrpg/icons/challenge.svg",
    system: { objective: name, unlimited: false, notes: "", ...def } }));
}
