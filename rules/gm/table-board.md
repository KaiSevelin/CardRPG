# Running checks and saves in Foundry

## Start with the outcome

If success is certain or failure would change nothing, describe what happens. When noticing something matters, tell the player what their character can see and ask how they investigate. A guard might automatically see the open gate. Finding out who opened it could take Wits or Lore.

Each player has a **board**, the card window their sheet's Board button opens. Yours is the **Table Board**, the window for calling checks and saves.

Select the participants’ tokens on the canvas and click **Table Board** (the d20) in the Tokens controls on the left. The question mark on a token’s HUD opens the same window. The top row shows who takes part. It ticks the selected tokens and follows the selection while the board is open. Click a name to tick or untick it, or use **Add…** for a character who is not on the scene.

| Situation | Table Board tab | What to do |
|---|---|---|
| A problem with several stages | Challenge | Find the challenge or ritual and click ▶. Use **Improvise from a deck** for an objective, a deck, a number of stages and an allowance |
| A single risky action | Check | Click ▶ beside a ready-made check, such as *Climb* or *Read a person*. Under **Make your own**, enter the objective, tick two or three approaches with a difficulty each, and start |
| A danger that affects several people | Save | Click ▶ beside a ready-made save, such as *Falling rocks* or *Poison*. Under **Make your own**, enter the danger, tick the approaches that can save, and say what failing costs and what one token avoids. Creatures’ tokens can be ticked too |

The Challenge tab sorts the library onto three shelves. Click a shelf or a folder to open it, or type in the search box to open every folder with a match.

- **Prepared** holds your own challenges, such as *Convince Captain Aldric* for your campaign. They are grouped by the folders you give them in the Items tab, so make a folder per adventure or location there. The system’s worked examples come last, under *Card RPG examples*.
- **Common** holds generic challenges for situations that come up in any campaign. They are sorted into *Locks and Traps*, *Persuasion*, *Stealth*, *Chases*, *Wilderness*, *Hazards*, *Knowledge and Craft* and *Endurance*. Examples are *Pick a Mechanical Lock*, *Convince a Guard*, *Sneak Past a Sentry*, *Find the Way* and *Repair Damaged Gear*. Each one is a kind of check rather than a level of difficulty. *Pick a Mechanical Lock*, *Force a Lock* and *Crack a Code Lock* call for different skills, and each row starts with the approaches it tests. Set how hard it is on the challenge’s card once it is running.
- **Rituals** holds every ritual recipe, yours and the system’s.

The **Challenges** compendium uses the same folders. To adapt a common challenge, import it into the world, edit it and file it in one of your folders. It then appears under Prepared.

The ready-made checks and saves are listed by what they test. None has a difficulty of its own. They are priced from the base difficulty in the system’s rules settings, 5 unless you change it: the first approach is 3, the second 4 and a third 5. Click the pencil to copy one into **Make your own** and change it before you call it.

Challenges and checks run on the active scene. The board warns you when you are looking at another one. Saves work on any scene. You can call a check or a save at any time, even while a challenge runs. A check called then pauses the challenge, and closing the check’s card returns the table to the challenge. **Recent** keeps your last six saves, so a trap can be called again in one click. **End scene**, beside who takes part, ends the scene for the ticked characters: held Doubt clears, potions drunk for the scene end and anyone stabilized wakes with 1 Health. Everything else is under **More GM actions**: building and copying decks, saved challenges, treating a Wound, ending a scene, resolving Doubt, a found grimoire and the ritual workshop. A ritual working needs nothing from that list: a participant who loses Health makes the concentration save automatically, a ward is spent by the Twist it cancels, and after a Partial the challenge card offers **Draw a Ritual Twist** once.

The stage allowance is how many failures the party can absorb. With one allowed failure, a second failure ends the attempt. A paid Partial advances the stage. You may introduce a complication, or click **Draw a Twist** on the challenge card to draw one [twist](twists.md) from the scene deck. It is whispered to you, once per Partial. A Twist whose cost the engine can apply carries an **Apply** button under it: Hurt takes two Health from the lead, Doubt gives the lead a Doubt, Gear breaks one of the items the lead used, and on a ritual Backlash, Residue, Deeper, Not Alone and a final-stage Spoiled do what they print. Nothing happens unless you click it. A **Time** twist lowers the failure allowance by one, never below the failures already counted. The **Failures allowed** minus and plus on your challenge card change the allowance on the fly within the same limit. A ritual offers **Draw a Ritual Twist** instead. Preserve the success. Treat opponents as part of the situation. When several characters work together, one leads and one may offer an approach card to help.

## Put a check in a journal

Write `@Check[might 4|lore 2]{Test the hinges}` in a Foundry journal. Click the link as GM to choose the participants. The selected tokens are already ticked. The player's board offers Might 4 or Lore 2 on the same check. Only what is on the table counts: Mastery, features and items add only to an approach that a card played in this attempt shows.

Use `@Staged[Item.UUID]{Escape the prison}` with the actual UUID of a prepared challenge for distinct stages. For repeated checks, `@Challenge[3|2|wits 3|shadow 4]{Cross the courtyard}` requires three successful steps. The second number is the failure allowance, the failures the party can absorb, as the challenge card shows it: here a second failure ends it. Adding `|advantage` or `|disadvantage` inside the brackets applies that circumstance to the check.

Write `@Save[agility 5|might 3|failure: Take 2 damage]{Falling masonry}` for a save. Add `|partial: …` to change what one token avoids. The approach parts work as they do in `@Check`. Give each approach its own number, as in `@Save[agility 4|might 3]`. Words such as easy or hard are not read.

Clicking a `@Staged` or `@Save` link opens the Table Board with that challenge or save filled in and the selected tokens ticked. Shift-click runs it straight away for the selected tokens.

You do not need to type the links. The system’s **Macros** compendium has **Insert challenge link** and **Insert save link**. Drag them to the hotbar. Each asks for the challenge or the save and inserts the link where you were last typing in a journal page. If no editor is open, it adds a paragraph to the page showing in the open journal. The link buttons on the Table Board’s Challenge and Save tabs do the same.

## Build a deck

Under **More GM actions**, use **Build a new deck** to add whole decks, individual cards, extra copies or new faces. Give the deck a name and edit the faces. Each face needs a GM hint and a difficulty for two or three approaches; only those approaches can meet it. Any nonempty deck of challenge cards can supply a stage.

**Repair Damaged Gear**, on the Common shelf, asks which participant's damaged item it mends as it starts. The item's owner leads, and a win mends one point, two on a Critical. A player can also start a repair from the **Repair** button on their sheet.

## On the player's board

A running stage shows as a card in the column on the right, where a creature’s intent card sits in a fight. You see the opposition’s hint and its difficulties from the start; the players see the difficulties after the first attempt reveals them. **Bypass solved stage** is on the same card. Under the difficulties, **Modifier** has a minus and a plus. Each click moves every difficulty by one for the rest of the challenge. The X in the card’s corner closes it. If a stage has been won or a failure counted, it asks first. Your board shows the running challenge whichever character it is showing, on either side, so the X is always within reach. With no board open, the Challenge tab names the running challenge, and **Show card** opens a participant’s board. A check from the Check tab plays the same way. A save’s card has the same modifier while the save waits to be played, and its X calls the save off: the danger passes and nothing is spent. A player plays a half off one card and the other half off another into the two stacks, and their features, worn gear and conditions join by themselves. The draw takes the stage’s advantage, the halves’ own benefits and conditions, and any advantage the player claimed on their board. Rule on the claim before they click **Attempt**. A Steadfast half removes every disadvantage, and the result card then tells you that disadvantage was unexpected on that play. You can play cards or answer a save for any character, even while their player is online. Their board still opens for them, and whichever answer comes first counts.

## Resolve a save

For falling stonework, try Might 3 or Agility 4. For a magical alarm, try Lore 3 or Wits 2. Choose numbers to fit the fiction. On an attack, set a resist and fill in the step’s **Save difficulties by approach**: each approach the target can save with gets its own number. Blank entries are unavailable. A conditional increase applies to all listed alternatives.

An automated attack turns the active owner’s board to the save, where they play halves into the stacks as they would in a fight. You answer for an offline player: their board opens on your screen, and after each answer it moves to the next character still waiting. A numbered Fate card counts double. A kept Miss is final. A token adds two, and is offered for the save’s stated relief only when that two reaches a difficulty. A player with no card still draws Fate: only a Critical saves them, and no token can help. A scene save reports the chosen outcome in chat. Apply its narrative or mechanical consequences yourself. An attack applies its configured effect automatically.

On an NPC sheet choose the deck profile, Focus and hand size. A typical creature has seven Focus, draws to three and has no tokens. Use tokens only for exceptional creatures. A creature without a player automatically chooses the strongest margin in its hand. A player controlling a summoned creature makes that choice. Elite creatures gain a save bonus, normally one.

## Tune a creature

To make a fight harder or easier, tune the creatures in it. Open a creature's sheet and click **Tune…**.

1. Tick the tunings you want. **Elite**, **Boss** and **Weak** fit every creature. Below them are the creature's own variants and tunings. Every creature has at least one of each kind, a boost and a weakening, such as the Town Guard's *Veteran* and *Green Recruit* or the Alp's *Nightmare-Rider* and *Capless*. Tunings stack in the order listed.
2. Read the line under the list. It says what the creature is worth in goblins before and after, how much that changed and why, for example that it lasts longer or deals more a turn. Anything the reading does not price, such as flight, a tactic or a stronger condition, is named instead. A change of a few percent reads *about the same*, because the reading is not finer than that. It also says when armour goes past what a starting hero can get through, and when a creature deals nothing itself, such as a Skaah, which carries others. It is a quick guide, measured against a starting hero, not a verdict.

A warning appears if your tunings take away a creature's last weapon or the last thing it casts through, since its Strike or Cast cards would then do nothing. You can still go ahead.
3. Name the result and click **Create tuned kind**. The name must be new: no other creature, yours or the system's, may have it.

The tuned kind appears next to the original in the Actors sidebar. It has its own intent deck and intent card, and shares its base's Fate deck. Untuned creatures are unchanged, so both can fight side by side. Open **Tune…** on a tuned kind to change its tunings in place.

**Make your own tuning** with **New tuning…** in the same dialog. Give it a name the creature does not already have, say whether it is a boost or a weakening, and change Health, armour or speed, capabilities, tactics, gear or the creature's own condition. Each list offers what fits the creature first. Everything else is still there under **Outside its nature**: a guard can have wings if you want one to. The tuned creature's sheet then shows you what is outside its nature, as a reminder that it was a choice. Players never see it. Your own tunings are kept in the world, and **Forget** removes one.

**Rebuild world content** rebuilds every tuned kind from its base and its tunings, so a correction to a base reaches every kind tuned from it.

## Existing worlds

Back up a campaign before updating the system. Fresh characters start with twelve Focus and one token. Levelling adds tokens. Adjust the base under the system’s rules settings if needed.

- Characters made before this version may carry an old base of three or four tokens. **More GM actions → Review existing characters’ tokens** lists them and sets the base to the current one. A token already spent stays spent. Tokens from levelling are added on top and are not touched.
- **Repair characters** reconciles missing rewards. Inspect its report. A historical card rating that somebody already increased stays on that card. Review such cards before combining them with new Mastery rewards.
- For an old character already carrying three or more Taint cards, check for Signs of Corruption. Add it on the sheet if absent. Gaining Taint now checks for the sign. Full cleansing heals it.
- Recheck custom attacks and traps. Set their numbers explicitly if the converted difficulties do not suit the encounter.

## Card stacks

Every character has ten card stacks and every creature kind has five. They live in folders in the Cards sidebar: **Characters**, with a folder for each character, **Creatures**, with a folder for each kind, **Table decks** for Twists, Criticals, traps and Wild Magic, and **Challenge decks** for decks you build. The first time an existing world loads this version, its stacks are filed into these folders. You can rename the folders.

Deleting a character deletes its stacks a second later, and then its folder if nothing else is in it. A stack that another actor still uses, such as a copy of the character, stays. Creature stacks are shared by every creature of the kind, so they stay when one creature is deleted. Renaming a character renames its folder and stacks.

## Running people

For persuading, Secrets and preparation, see [Running the people of Firma](npcs.md).

## Editing the books

Edit [players-handbook.md](../players-handbook.md) directly. Run `npm run book` and `npm run plain` from `foundry/cardrpg`. The plain copy protects text edited there separately. Reconcile any warning with the editable source first. The game content supplies the type catalogues through `npm run handbook`. The example fight, tactics and setting files in `rules/reference` remain hand edited.
