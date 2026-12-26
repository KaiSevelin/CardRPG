import { MIND_POOL, MIND_SIGNATURES } from "./way-mind.mjs";
import { FAITH_POOL } from "./way-faith.mjs";
import { recipeData } from "../challenges/recipe-rules.mjs";
const workings = [...MIND_POOL,...MIND_SIGNATURES,...FAITH_POOL].filter(s=>s.effect?.timing==="ritual");
const recipeDecks = {
  "A Face Kept": [
    "Craftsmanship",
    "Performance"
  ],
  "The Ashen Skin": [
    "Containment"
  ],
  "Binding of the Name": [
    "Containment",
    "Invocation"
  ],
  "Binding to a Vessel": [
    "Containment",
    "Invocation"
  ],
  "The Blessed Furrow": [
    "Invocation"
  ],
  "Call a Visitor": [
    "Invocation",
    "Communion"
  ],
  "Circle of Containment": [
    "Containment"
  ],
  "The Clean Pot": [
    "Craftsmanship"
  ],
  "Cleansing": [
    "Healing",
    "Healing"
  ],
  "Closing the Uninvited Door": [
    "Communion",
    "Containment"
  ],
  "The Door Home": [
    "Craftsmanship",
    "Communion",
    "Containment"
  ],
  "Hearth and Home": [
    "Containment"
  ],
  "The House That Was": [
    "Craftsmanship"
  ],
  "The Hushed Bell": [
    "Performance"
  ],
  "The Last Knot": [
    "Containment"
  ],
  "The Long Calling": [
    "Craftsmanship",
    "Performance",
    "Communion"
  ],
  "The Long Table": [
    "Endurance"
  ],
  "The Mended Seam": [
    "Craftsmanship"
  ],
  "Mending": [
    "Healing"
  ],
  "The Night Chart": [
    "Manuscript",
    "Endurance"
  ],
  "One Command": [
    "Invocation"
  ],
  "The Outcast's Road": [
    "Invocation",
    "Endurance"
  ],
  "The Quiet Ground": [
    "Containment"
  ],
  "Quiet Night": [
    "Healing"
  ],
  "Quieting": [
    "Communion",
    "Endurance"
  ],
  "Regrowth": [
    "Craftsmanship",
    "Healing"
  ],
  "Release from Servitude": [
    "Manuscript",
    "Containment"
  ],
  "The Seal of Mutual Terms": [
    "Manuscript"
  ],
  "The Silver Sieve": [
    "Craftsmanship"
  ],
  "The Standing Offer": [
    "Communion"
  ],
  "The Threshold": [
    "Containment"
  ],
  "The Trial of the Empty Chair": [
    "Manuscript",
    "Performance"
  ],
  "Unbinding": [
    "Communion",
    "Craftsmanship",
    "Invocation"
  ],
  "Unknotting": [
    "Craftsmanship"
  ],
  "The Unlatched Door": [
    "Delicacy"
  ],
  "The Unnamed Grave": [
    "Containment"
  ],
  "The Washing of the Dead": [
    "Invocation"
  ]
};
// The book describes the effect. Each step gives the reader a concrete task.
const vigils = {
  "The Standing Offer": ["Leave a place for one of the Nine and wait for an answer to your invitation."],
  "The Quiet Ground": ["Walk the burial ground’s boundary and close the last gap in the ward."],
  "A Face Kept": ["Shape the borrowed face, down to its smallest scar.", "Speak and move as its owner until the face follows your expression."],
  "The Clean Pot": ["Scour the pot and work the signs of plenty around its rim."],
  "The Mended Seam": ["Find the break and work the damaged edges back together."],
  "The Unlatched Door": ["Follow the marks left on the latch by someone who lived here."],
  "The House That Was": ["Fit the surviving stones back into the pattern of the ruined house."],
  "The Long Table": ["Serve the invited guests through the night. Keep every place set until dawn."],
  "The Door Home": ["Trace the two doorframes together, matching hinge to hinge.", "Call through the first door and listen for the echo from the second.", "Hold the passage steady while the two thresholds meet."],
  "The Threshold": ["Seal the lintel and sill so each footfall reaches the warder in sleep."],
  "The Night Chart": ["Chart the paths of the stars around your written question.", "Watch through the night and mark the last change before dawn."],
  "Hearth and Home": ["Trace the edge of the camp and close it behind the last traveller."],
  "The Washing of the Dead": ["Wash the body and speak the words that put the dead to rest."],
  "The Outcast's Road": ["Speak the names of the travellers into the wind.", "Keep walking until the road forgets your tracks."],
  "The Blessed Furrow": ["Call the crop by name as you open the first furrow."],
  "The Unnamed Grave": ["Seal the grave and erase the last sign of the burial."]
};

export function ritualRecipes(stage) {
  function recipe(name, allowed, notes, consequence, ...stages) {
    stages = stages.map(({goal,modifier},i)=>stage(goal.replace(/ *\([^()]*\b(?:Lore|Wits|Might|Shadow|Agility|Presence)\b[^()]*\)/gi,""),recipeDecks[name][i],modifier));
    return { name, ritual: true, allowed, notes, consequence, stages, recipe:recipeData(name,stages,workings.find(s=>s.name===name)) };
  }
  const remedy = (name, effect, materials, goal, deck, modifier) =>
    recipe(name, 1, "The Household Physic · Imperial · 1 hour. " + materials + " " + effect
      + " Each patient once between long rests.",
      "The ailment remains. Spent ingredients are lost.", stage(goal, deck, modifier));
  const ward = (name, supply, goal, deck, covers, whole = "") =>
    recipe(name, 0, "The Warder's Primer · Imperial · 15 minutes. Spend " + supply
      + ". Name the attempt at this site. No protection during preparation. Cancel the first "
      + covers + "." + whole + " Expires at the maker's next long rest before starting or when the attempt ends.",
      "The supply is spent and no ward forms.", stage(goal, deck));
  const infirmary = "The Infirmary of Last Resort · Imperial · ";
  const gate = "The Book of the Shut Gate · Demonic · ";
  const court = "Depositions of the Unseen Court · Imperial · ";
  const call = " Know the true name and speak the invocation in Demonic. The named power attends, "
    + "cannot touch the callers and will bargain. Agree any service separately. Either party can "
    + "end the audience early. It lasts at most one hour. Recharge The Long Calling for three long rests.";
  return [
    ...workings.filter(s=>s.name!=="The Long Calling").map(s=>recipe(s.name,1,
      s.source+" · "+s.nights+" missed sleep(s). Keep the spell's printed prerequisites. "+s.effect.text,
      "The working fails. No effect or rest.",
      ...vigils[s.name].map((goal,i)=>stage("Night "+(i+1)+" · "+goal,recipeDecks[s.name][i])))),
    recipe("Call a Visitor",1,gate+"Require a true name, bell and circle of chalk and salt. The named visitor manifests independently for negotiation. One night.",
      "The power learns where the callers are. Draw a Ritual Twist.",
      stage("Trace the sign and speak the true name","Delicacy"),stage("Everyone pays 1. Invite the visitor across","Distrust")),
    recipe("Binding to a Vessel",0,gate+"One hour. Require a present visitor and an empty compatible vessel. Negotiate terms or use a prepared Circle. Spend silver thread.",
      "The visitor remains independent.",
      stage("Match the vessel seal to the visitor","Delicacy"),stage("Lead pays 1. Seal the terms","Distrust",1)),
    recipe("Release from Servitude",0,gate+"One hour. Name the bond and bring the occupied vessel or agreement. Spend salt. A captive is freed as an independent visitor.",
      "The binding remains.",
      stage("Read the release clause","Manuscript"),stage("Lead pays 1. Undo the seal","Distrust",1)),
    remedy("Mending", "Remove all Wounds from one patient.", "Bring a basin and spend a bandage.",
      "Draw the wounds into the cloth (Lore or Agility)", "Delicacy"),
    remedy("Quiet Night", "Resolve the remaining days of one lasting injury without resting.",
      "Bring a chime and spend a candle.", "Recreate a night of peaceful sleep (Presence or Wits)", "Workshop"),
    remedy("Unknotting", "Lift one condition that can be Lifted, such as Cursed.",
      "Bring a shuttle and spend thread.", "Untie the binding strand (Lore or Agility)", "Delicacy", 1),
    recipe("Regrowth", 1, infirmary + "Two days. Bring the lost part or a likeness. Lift one Maiming.",
      "The Maiming remains.",
      stage("Day 1 · everyone pays 1. Spend wax and model the part (Agility or Lore)", "Workshop"),
      stage("Day 2 · everyone pays 1, lead pays 1 extra. Spend linen and sustain regrowth (Might or Lore)", "Hazard", 1)),
    recipe("Quieting", 1, infirmary + "Overnight. Bring a keepsake and someone who knew the patient before. Spend incense. Lift one Breaking.",
      "The Breaking remains.",
      stage("Recover a shared memory (Presence or Wits)", "Distrust"),
      stage("Everyone pays 1. Keep the memory intact until dawn (Presence or Lore)", "Vigilance")),
    recipe("Unbinding", 0, infirmary + "Overnight. Name the curser. Bring a mirror and spend black thread. Surrender a silver coin on success. Lift one Curse.",
      "The Curse remains. Keep the silver coin.",
      stage("Match the name to its reflection (Wits or Lore)", "Vigilance"),
      stage("Lead pays 1. Trace the curse back through its knots (Agility or Lore)", "Delicacy", 1),
      stage("Everyone pays 1. Speak the name without accepting the curse (Presence or Lore)", "Distrust", 1)),
    recipe("Cleansing", 1, infirmary + "Four hours. Require a healer or temple. Bring a bowl and spend water and salt. Choose unbound Taint or one Corruption to remove.",
      "The chosen affliction remains.",
      stage("Separate what can be removed (Wits or Lore)", "Delicacy"),
      stage("Draw it into the water or steady the patient (Lore or Presence)", "Hazard")),
    ward("The Ashen Skin", "an Iron Stake", "Pattern the workers' hands (Agility or Lore)", "Delicacy", "Backlash or Deeper"),
    ward("The Hushed Bell", "a Ring of Salt", "End the refrain in silence (Presence or Wits)", "Vigilance", "It Answers or Not Alone"),
    ward("The Silver Sieve", "a Clay Sump or Doubled Components", "Form a filter around the supplies (Agility or Lore)", "Workshop", "Residue or Spoiled",
      " With Doubled Components, cancel every Residue or Spoiled in the attempt instead."),
    ward("The Last Knot", "a Knotted Thread", "Tie the closure and recite backwards (Wits or Lore)", "Delicacy", "The Long Way or It Sets"),
    recipe("Circle of Containment", 0, gate + "One hour. Bring cord and spend chalk and salt. Name one visitor and call. "
      + "Start before your next long rest. Only speech crosses the line. Ends on failed call, broken line, departure or one hour after arrival.",
      "The boundary offers no protection.", stage("Close the line without gaps (Agility or Lore)", "Delicacy", 1)),
    recipe("The Long Calling", 1, gate + "Three days and nights. Bring a brass face, engraving tool, empty chair and clapperless bell. Spend chalk and salt." + call,
      "The power learns the callers' location and owes no audience.",
      stage("Day 1 · everyone pays 1. Give the brass face its expression (Agility or Wits)", "Delicacy"),
      stage("Day 2 · everyone pays 1, lead pays 1 extra. Keep the shadow dancing (Agility or Might)", "Hazard"),
      stage("Day 3 · everyone pays 1. Identify the voice (Lore or Presence)", "Distrust")),
    recipe("The Trial of the Empty Chair", 0, court + "Overnight. Bring three witnesses with different names for the visitor, an empty chair and register. Spend wax. Surrender signed testimonies on success." + call,
      "The power learns the witnesses' identities and owes no audience.",
      stage("Reconcile three testimonies (Wits or Lore)", "Workshop"),
      stage("Everyone pays 1. Perform the verdict (Presence or Lore)", "Distrust", 1)),
    recipe("The Seal of Mutual Terms", 0, court + "15 minutes. Require both parties' consent, written terms and signets. Spend wax. Enforce only the agreed penalty once on proof of breach. Fulfilment, mutual release or the penalty ends the seal.",
      "No magical enforcement. Any prior promise stands.",
      stage("Match the declarations before the visitor leaves (Lore or Presence)", "Distrust", 1)),
    recipe("Binding of the Name", 0, gate + "Treasure · 15 minutes. At the start of an audience, name a susceptible visitor inside an intact Circle. Require its true name and a Demonic speaker. Spend a silver thread. Bind it for one command or until the audience or Circle ends. One attempt per audience. No service yet.",
      "The visitor departs safely knowing the binder's name. Prior debts survive.",
      stage("Trace the true name inside the boundary (Lore or Agility)", "Delicacy"),
      stage("Lead pays 1. Hold the visitor to its name (Lore or Presence)", "Distrust", 1)),
    recipe("One Command", 0, gate + "Treasure · 5 minutes. Require Binding of the Name, an intact Circle and the same speaker. Speak one feasible, immediate instruction in Demonic. Agree the exact result before committing. No self-destruction, transfers of power, further orders or overriding a pact. The bond ends after this one attempt.",
      "No service. The visitor learns the speaker's name and departs. Apply existing obligations.",
      stage("Lead pays 1. Enforce one agreed act or truthful answer (Presence or Lore)", "Distrust", 2)),
    recipe("Closing the Uninvited Door", 1, "The Warder's Primer · sealed appendix · Imperial · 30 minutes. At the entry site with the intruder, require its name or token, bring a bell and spend salt. Return it to its side. Debts survive.",
      "The visitor remains free and knows who attempted dismissal.",
      stage("Reconstruct the path of entry (Wits or Lore)", "Vigilance"),
      stage("Lead pays 1. Hold the threshold until the last echo dies (Might or Presence)", "Hazard", 1))
  ];
}
