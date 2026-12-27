/**
 * **What each title's build is FOR**: one sentence of strategy per specialization.
 *
 * Chapter 20 of the handbook named every title's Signature and printed its Tactic, and a reader
 * holding both still had to work out what the pair was supposed to *do*. The Signature was a bare
 * name -- *Shoulder to Shoulder*, *Cleave to the Bone* -- whose effect lived two hundred lines away
 * in chapter 21, 24 or 25 depending on whether it happened to be a card, a feature or a spell. And
 * nothing anywhere said what the build was good at, which is the only question somebody choosing
 * one is asking.
 *
 * So the generator prints two things per title now. **What the Signature does is derived** from the
 * content, exactly as chapters 21 and 25 derive it, so it cannot drift from the card. **What the
 * build is for is written**, and this is where it is written.
 *
 * **Why it is not in `TITLE_BLURBS`.** That list is the one chapter of the book written from inside
 * the world, and it says so: *no rule is stated here and none should be, because a rule stated
 * twice is a rule that can disagree with itself*. These are nothing but rules -- which half does
 * what, which Tactic it combines with, what the `spends` column costs you in play. Two lists, two
 * voices, one per question: `TITLE_BLURBS` answers *who are these people*, this answers *why would
 * I take it*.
 *
 * **The house rule for an entry.** A bolded lead of a few words that names the shape of the build,
 * then the strength, then the weakness -- and the weakness is not editorial, it is the title's own
 * `spends` column, which the chapter already defines as *the resource it pays in, and therefore the
 * thing it is bad at*. An entry that praises a build without naming what it gives up is half an
 * answer, and the validator cannot check prose, so this paragraph is the standard.
 *
 * Keyed one per title and checked in both directions: a title with no note fails, and a note
 * naming no title fails.
 */
export const TITLE_PLAY = [
  /* --- Way of Strength --------------------------------------------------- */
  { title: "Infantry",
    text: "**A wall with a friend in it.** One half swings and covers every ally at your elbow at "
      + "the same time, and *The Line* means neither of you can be shoved apart -- so the "
      + "strength is a second body that cannot be separated from you. It spends **an ally**, "
      + "which is the whole of its weakness: alone, the Signature is a Strike with a wasted "
      + "rider." },
  { title: "Executioner",
    text: "**A finisher, and a mover.** *Cleave to the Bone* puts a Confusion into a creature's "
      + "kind's deck each time your blow Wounds one, so the whole kind stumbles over what you "
      + "did, and *No Second Thought* turns every kill into a free step toward the next body, "
      + "so a line of hurt enemies collapses in one turn. It spends **halves**, and until a "
      + "blow Wounds, the Signature adds nothing." },
  { title: "Gladiator",
    text: "**A lightning rod that bites.** The Signature wants you hit: its Block fires as you "
      + "are struck and Compels the one who struck you with no save, and *The Crowd Wants "
      + "Blood* lets your reactions answer every blow rather than only the dangerous ones. It "
      + "spends **Health**, which is exactly what standing in front of people costs." },
  { title: "Guardian",
    text: "**A door, in one square.** *The Wall* makes your Defends add instead of the highest "
      + "one winning, so two defensive halves are worth their sum, and *The Door* stops an "
      + "adjacent enemy sliding past you. It spends **a slot kept free** and prints no damage "
      + "of its own: the title holds a corridor and leaves the killing to the deck you brought "
      + "into it." },
  { title: "Ironclad",
    text: "**A build that wants to be over the limit.** *Nothing Gets Through* counts your armour "
      + "double while you are Overloaded and *Immovable* ignores forced movement and difficult "
      + "ground, so a state other characters avoid is your best one. It spends **weight**: "
      + "Overloaded is Burdened, which is Slowed, and it charges you for the load every round "
      + "it is on your back." },
  { title: "Artillerist",
    text: "**A gun emplacement.** Both halves of the build pay you for not moving -- the "
      + "Signature's Blast is Aimed when you have not moved and *Ranging* ignores cover -- so "
      + "it reaches a target behind a wall without catching your own side. It spends "
      + "**ground**: the turn you have to reposition, you are a worse archer than an archer." },
  { title: "Tactician",
    text: "**Plays other people's turns.** *On My Call* lets an ally play a card with its halves "
      + "swapped, which turns their secondary into a primary for one card out of your hand, and "
      + "*The Call* hands advantage to whoever reaches the square you named. It spends "
      + "**halves**, and every point of it lands on somebody else: solo it is nothing." },
  { title: "Knight",
    text: "**One charge, unanswerable.** A run and a Strike on the same half, advantage for the "
      + "run-up, and *The Charge* means no reaction may answer the blow at the end of a "
      + "straight run. It spends **gear you can lose**: the lance and the horse are both items, "
      + "the Signature needs the mount, and a straight line is not always available." },
  { title: "Berserker",
    text: "**A deck that burns itself for cards.** *Red Mist* Spends the card and refills your "
      + "hand to full at once, so you trade deck size for tempo in the middle of a fight, and "
      + "*Forward Only* means you cannot be Dazed or Compelled while more than one enemy is on "
      + "you. It spends **Spent**, and you may never move away from the nearest enemy." },
  { title: "Musketeer",
    text: "**The first shot of the fight.** Your first shot of each fight with a reload weapon "
      + "hits harder, and *The Firing Step* removes the penalty other shooters take with an "
      + "enemy in their face. It spends **range**, with a hard clause: you may not Strike an "
      + "adjacent enemy **at all**, so anything that closes has to be walked away from." },
  { title: "Street Fighter",
    text: "**Bare hands on purpose.** With both hands empty the Signature Grapples with **no "
      + "save** and *The Alley* forbids the enemy to walk away, which together hold one target "
      + "still for as long as you want it held. It spends **a weapon's value**, and that is the "
      + "whole of it: with nothing in your hands you strike bare-handed, which the title's own "
      + "*Bare-Knuckle* lifts only a little, so a Street Fighter playing to their own Tactic "
      + "hits well below what a sword would." },
  { title: "Bodyguard",
    text: "**One other person's survival.** *Interpose* takes a hit meant for an adjacent ally "
      + "and *Never Leave Them* lets you follow them as a reaction, through figures, so the "
      + "pair never comes apart. It spends **ground**: your position is decided by whoever you "
      + "are guarding, and that is the whole cost of the build." },
  /* --- Way of Shade ------------------------------------------------------ */
  { title: "Thief",
    text: "**Cashes other people's setups.** *The Opening* gives you advantage against anything "
      + "carrying an opening **whoever set it**, which makes every condition your party lands "
      + "into your own bonus, and *Never Where You Looked* leaves Off-Balance an enemy whose "
      + "attack on you missed or did nothing, which is an opening of your own to cash. It spends **a slot kept free**, and it needs somebody to make "
      + "the opening." },
  { title: "Scout",
    text: "**Information bought with exposure.** Foresee reads what the enemy intends, an extra "
      + "type while you are furthest forward, and *Furthest Forward* puts you in cover "
      + "against ranged attacks while you are the one out in front. It spends **being alone**: the moment an "
      + "ally gets ahead of you, both halves of the build switch off." },
  { title: "Duellist",
    text: "**One enemy at a time, and favoured twice.** *Named* makes your Parry hit back against "
      + "the enemy you Marked, and *One at a Time* gives you advantage and them disadvantage "
      + "while a single enemy is adjacent. It spends **halves**, and a second enemy stepping in "
      + "turns the Tactic off: this is a build that loses to numbers rather than to strength. "
      + "And **no shield, ever**: the free hand is what *Off-Hand Blow* swings with." },
  { title: "Assassin",
    text: "**One blow, and then it is gone.** Doubled damage against a target that is unaware or "
      + "carrying an opening is a burst few builds can match, and *From Behind* gives you "
      + "advantage against any enemy standing next to one of your allies. It spends **Spent**: "
      + "the card leaves your hand for the rest of the fight, so the whole build is one turn." },
  { title: "Cutpurse",
    text: "**Takes things, and keeps them.** *Up the Sleeve* takes an item the target carries "
      + "when it hits, and *Light Fingers* takes another off an enemy's belt once a fight, so a "
      + "Cutpurse ends a fight richer than they started. It spends **a slot kept free**: what "
      + "you lift has to go somewhere, and a hand or a belt that is already full has no room "
      + "for it." },
  { title: "Burglar",
    text: "**Through the window.** *The Kit* adds to Shadow on physical obstacles, and *Through "
      + "the Window* takes difficult ground and blocking figures out of your way, so no "
      + "building keeps you out and no terrain slows you. It spends **weight** -- the kit may "
      + "never be put down -- and none of it is damage." },
  { title: "Archer",
    text: "**Shoot, then step.** The Signature fires and moves on the same half, and *Overwatch* "
      + "gives you a Strike each round against anybody walking into the ground you watch, paid "
      + "like any reaction. It spends **range**: a bow is two hands, and anything adjacent "
      + "spoils every shot you take." },
  { title: "Trapmaker",
    text: "**Spend the first turn to own the floor.** *Set* puts a trap on an adjacent square "
      + "that Slows whoever walks into it and deals your Strike value, and *The Ground You "
      + "Chose* makes every square you have stood in since your turn began difficult for the enemy. It spends **a "
      + "turn spent early**, which is a turn in which you did nothing to anybody." },
  { title: "Acrobat",
    text: "**Never where the blow lands.** *Over and Past* moves you through enemy squares, and "
      + "*Never Cornered* steps you aside as a reaction before damage is worked out, once a round, so a blow "
      + "that can no longer reach you misses. It spends **weight**: this is all Move, which "
      + "means no armour worth the name." },
  { title: "Bard",
    text: "**Takes the enemy's luck away.** The Signature Heckles a target in range, so it draws "
      + "fate with disadvantage, and *The Running Commentary* strips advantage from every enemy "
      + "near you, so no enemy near you ever draws well. It spends **someone else's turn**, and "
      + "the build deals no damage at all: it changes what other people's draws do." },
  { title: "Gambler",
    text: "**Variance, chosen deliberately.** *Double or Nothing* draws two fate cards and adds "
      + "**both**, which is a wider spread rather than a better one, and *The Long Odds* gives "
      + "you advantage precisely while more than one enemy is on you. It spends **the fate "
      + "deck**: the card that can double a blow can halve it, and it will." },
  { title: "Half-mage",
    text: "**A sword that casts.** *One Trick* brings formulas from more than one school, picked "
      + "up where each one worked, and *One Hand Free* removes the empty-hand requirement, so "
      + "you keep a weapon and a spell list at the same time. It spends **spell slots**, bought "
      + "out of a Shade's budget rather than a Scholar's, so there are very few of them." },
  /* --- Way of Mind ------------------------------------------------------- */
  { title: "Engineer",
    text: "**Keeps the party's gear alive.** *Shim and Wedge* uses one of your own consumables on "
      + "an adjacent ally, and *Nothing Is Scrap* repairs Corrode and Blunt on you and the ally "
      + "beside you after every fight with no check and no kit -- the two things that "
      + "permanently eat equipment. It spends **weight**, and it is a Mind title with no magic "
      + "in it." },
  { title: "Blood Magic",
    text: "**Damage that armour does not stop.** *Blood Price* is damage at range that **ignores "
      + "armour**, which answers the problem armour sets every other caster, and *Your Own "
      + "Blood Is Nearest* lets you cast with an enemy beside you at no disadvantage. It spends "
      + "**your own Health**, which no slot or token pays back." },
  { title: "Elemental Magic",
    text: "**Terrain, made on the spot.** *Wall of the Sphere* lays a line of cover and difficult "
      + "ground where there was none, and *The Sphere Holds* means your own Blast spares you. "
      + "It spends **reagents**, and the wall does not stay up for long." },
  { title: "Spiritualism",
    text: "**Asks for help with the thing no card covers.** *The Bargain* has a minor god act "
      + "once and the GM decides how, which is the point rather than a hole, and *Something Is "
      + "Always Listening* finds every Invisible enemy near you. It spends **a pact**, and what "
      + "arrives is the GM's answer and not your plan." },
  { title: "Necromancy",
    text: "**A second body, out of a dead one.** *Call the Unquiet* raises a corpse that fights "
      + "until the fight ends, and *The Dead Are Furniture* makes every body on the floor cover "
      + "for you and difficult ground for them, so the battlefield improves as it fills. It "
      + "spends **a bound Taint**, and bound means no cure lifts it." },
  { title: "Asceticism",
    text: "**Nothing, held on purpose.** *Nothing Left to Take* means damage cannot take your "
      + "last point of Health while your hand is empty, and *The Still Point* makes a stretch in "
      + "which you have not moved since your turn began one where forced movement never moves you and attacks against you have "
      + "disadvantage. It spends **an empty hand**: no cards is no actions, so the build is "
      + "strongest when it can do least." },
  { title: "Demonology",
    text: "**Takes an enemy off the board and points it the other way.** *The True Name* Compels "
      + "for several rounds at long range, through cover, and *The Terms Are Binding* means the "
      + "creature cannot shake it off by its own action -- long, sure control. It spends **a "
      + "compounding debt**, which doubles every time you use it." },
  { title: "Poison",
    text: "**Slow, and certain.** *Wither* Poisons: damage every turn that armour does not stop, "
      + "and the target is Dazed while it lasts. *The Patient Hand* gives every enemy you have "
      + "already put a condition on this fight disadvantage against you. Preparing a dose "
      + "spends **Focus**, so every dose makes the rest of the day's checks harder." },
  { title: "Shadow Magic",
    text: "**Arrives, and cannot be shot.** *Step Through* crosses to any shadowed square you can "
      + "see, and *At Home in the Dark* means enemies who are not close cannot target you while "
      + "you stand in shadow. It spends **a Wild until you sleep**, one for each cast, and a "
      + "Wild is not a Miss: the action resolves at its plain value and the table draws Wild "
      + "Magic instead." },
  { title: "Ward Magic",
    text: "**The answer to other casters.** *Unmake* stops a single Cast on its own, and *The "
      + "Standing Guard* makes the first ward against a Cast each round free of card and "
      + "stamina -- so you answer a caster without giving up your hand. It spends **Spent**, "
      + "and against an enemy that does not cast it is worth nothing at all." },
  { title: "Household Magic",
    text: "**The day between the fights.** *Hearth and Home* is a camp nobody unfriendly can "
      + "find, and *The House Helps* means indoors you ignore difficult ground and know where "
      + "every door is before you see it. It spends **a place you know**, and its Signature and "
      + "Tactic are both useless in a fight." },
  { title: "Glamour",
    text: "**Not being there.** *Not Here* is Invisible on demand, and *Never Quite There* gives "
      + "ranged attacks from a distance disadvantage against you whether you are hidden or not. "
      + "It spends **an elven debt**, and the Signature ends the moment you Strike or Cast at "
      + "someone: it buys a turn of safety, not a turn of work." },
  { title: "Tattoo Magic",
    text: "**Magic you never prepare.** *Graven Strength* makes your Strikes with heavy weapons "
      + "hit harder, permanently and without a slot being renewed, and *Nothing to Prepare* "
      + "lets you Cast with both hands full and through Silenced. It spends **a secret**, and "
      + "the slot is gone for good: nothing on your skin can be changed once it is there." },
  { title: "Divination",
    text: "**Knows what is coming.** *The Reading* looks down somebody else's deck and *Already "
      + "Seen* means you are never surprised and may trade places in the initiative order with "
      + "a willing ally. It spends **someone else's turn**, and never your own deck -- a "
      + "diviner who could stack their own luck would be a damage school in a robe." },
  /* --- Way of Faith ------------------------------------------------------ */
  { title: "The Eternal God",
    text: "**A promise to an ally.** *The Clean Hand* can soften a failed check or protect an "
      + "attack. A Fate Miss still fails a check. *No Shelter for the Guilty* denies every "
      + "enemy cover against your ranged attacks and Casts. It spends **deck size**, and the gift is never "
      + "yours: this is a title that decides which of your party's rolls is the important one." },
  { title: "The Eternal Spirit",
    text: "**Healing with no range on it.** The Mend reaction answers a blow as it lands, and "
      + "*Where the Air Goes* carries the items and cards you heal with to any ally you can see, "
      + "as his miracles already go. It spends **weight** and it spends reactions, so "
      + "your own turn does very little: the build happens on other people's." },
  { title: "Vax",
    text: "**A shield wall that hits.** *The Club and the Line* Blasts every adjacent enemy with "
      + "the weapon already in your hand -- no free hand needed, because the club is the holy "
      + "symbol -- and *The Line of Vax* makes you and the allies beside you immovable and in "
      + "cover while you stand shoulder to shoulder. It spends **Health**, and it wants friends "
      + "beside it: alone, half the title is off." },
  { title: "The First",
    text: "**Lives off other people.** *The Long Night* drains Health from an adjacent living "
      + "target and gives it to you, Health you take rather than buy, and *What Is Left* lets "
      + "you keep acting after you fall, until the round ends. It spends **spell slots**, and it only "
      + "works with something alive within reach." },
  { title: "Sessyfyn",
    text: "**Other people's luck, and other people's feet.** *The Tide Knows* has an ally draw "
      + "fate twice and keep both, and *The Tide Comes In* moves a willing ally a square at the "
      + "start of every round for free. It spends **the fate deck**: the sea is not fair, and "
      + "what you hand out comes off your own draws." },
  { title: "Valtor",
    text: "**Forward, and nothing else.** *The Drum* puts a large bonus on your next Strike this "
      + "turn, and *The Drum Does Not Stop* makes a Strike after a step toward the enemy "
      + "unanswerable by any reaction. It spends **Burn**, and the Tactic forbids you to "
      + "**Defend at all**: there is no version of this build that holds ground." },
  { title: "Fagar",
    text: "**One turn, stolen.** *The Borrowed Face* spends the card to make an enemy use its "
      + "whole round attacking its own ally, and *Nobody Remembers Your Face* gives the first "
      + "enemy to attack you each fight disadvantage. It spends **Spent**: it works once, which "
      + "is the god rather than a limitation of the spell." },
  { title: "Vulpet",
    text: "**The taunt that actually works.** *The Outcast's Due* Compels every adjacent enemy "
      + "onto you, and *Alone and Unafraid* makes you un-Compellable and hard to hit precisely "
      + "while no ally is near you. It spends **an ally** -- the build is strongest with nobody "
      + "near you, and everything on the field is hitting you." },
  { title: "Brendan",
    text: "**Patience, paid in advance.** *Out of Barren Ground* is planted now and heals every "
      + "ally around you at the start of a later turn, a large heal for the whole party, and "
      + "*Roots* turns a square you have held for a round into high ground. It spends **a turn "
      + "spent early**: nothing he gives arrives when you ask for it." },
  { title: "The Grey",
    text: "**A knife at arm's length.** *The Silent Hour* is a reaction that Dazes an adjacent "
      + "enemy and cancels its secondary unless it saves, and *Close Enough to Touch* makes "
      + "stepping next to an enemy ignore difficult ground and set off no reaction. It spends "
      + "**range**: every part of the title happens at arm's length, which is where the danger "
      + "is." },
  { title: "The Purple",
    text: "**Rot, and you taste it first.** *The First Taste* puts Tainting into one adjacent "
      + "enemy's own deck, and *The Cup Passes* Dazes an enemy that ends its own movement "
      + "beside you. It spends **Taint**: Body Taint into you on the first miracle of every "
      + "fight, and enough of it shows as Signs of Corruption." },
  { title: "The Yellow",
    text: "**A lie, maintained.** *The Rumour* names something untrue before the fight and one "
      + "enemy type acts as though it were, and *Nobody Knows Where You Are* gives ranged "
      + "attacks and Casts against you disadvantage once you have moved this round. It spends "
      + "**halves**: the lie lasts exactly as long as you keep paying a secondary into it, "
      + "every round." },
  { title: "Inquisitor",
    text: "**Marks a target for the whole field.** *The Writ* is Judged at long range with **no "
      + "save** -- being named is not something you resist -- and *Nobody Lies Twice* stops an "
      + "enemy carrying an opening you made from reacting to you. It spends **a secret**, and "
      + "Judged does nothing by itself: it is worth what your party does with it." },
  { title: "Shieldsworn",
    text: "**Somebody else's armour.** *The Order's Shield* hands Block to each "
      + "adjacent ally and **never to you**, and *Nobody Falls Beside You* keeps forced "
      + "movement off them and removes cover between you. It spends **ground**, and the order does "
      + "not defend itself: every point of this title lands on the person next to you." },
  { title: "Anchorite",
    text: "**Stillness as a resource.** *The Long Silence* gets items Ready and sheds a condition "
      + "on the same card, but only if you did not move, and *The Empty Cell* makes you immune "
      + "to Burdened, Overloaded and anything that takes a card from your decks against your "
      + "will. It spends **approach cards**, and the Signature is worth nothing on a turn you "
      + "had to walk." },
  { title: "Flagellant",
    text: "**Pays first, strikes harder.** *The Scourge* makes you Burn before the blow lands and "
      + "hits harder and moves further for it, and *Past Caring* makes you immune to Compelled "
      + "and Heckled and gives your Strikes advantage once you are at half Health or less. It spends **a permanent Wild**, which is not a Miss: the "
      + "action it lands on resolves at its plain value, no bonus and no penalty, and then the "
      + "table draws Wild Magic. It is Shadow Magic's price paid for the opposite reason -- "
      + "nothing a Flagellant does to themselves comes back." }
];
