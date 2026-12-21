# Running checks and saves in Foundry

## Start with the outcome

If success is certain or failure would change nothing, describe what happens. When noticing something matters, tell the player what their character can see and ask how they investigate. A guard might automatically see the open gate. Finding out who opened it could take Wits or Lore.

Select the participants’ tokens on the canvas and click **Table Board** (the d20) in the Tokens controls on the left. The question mark on a token’s HUD opens the same window. The top row shows who takes part. It ticks the selected tokens and follows the selection while the board is open. Click a name to tick or untick it, or use **Add…** for a character who is not on the scene.

| Situation | Table Board tab | What to do |
|---|---|---|
| A problem with several stages | Challenge | Find the challenge or ritual and click ▶. Use **Improvise from a deck** for an objective, a deck, a number of stages and an allowance |
| A single risky action | Check | Enter the objective, tick two or three approaches with a difficulty each, and start |
| A danger that affects several people | Save | Enter the danger, tick the approaches that can save, and say what failing costs and what one token avoids. Creatures’ tokens can be ticked too |

The Challenge tab sorts the library onto three shelves. Click a shelf or a folder to open it, or type in the search box to open every folder with a match.

- **Prepared** holds your own challenges, such as *Convince Captain Aldric* for your campaign. They are grouped by the folders you give them in the Items tab, so make a folder per adventure or location there. The system’s worked examples come last, under *Card RPG examples*.
- **Common** holds generic challenges for situations that come up in any campaign. They are sorted into *Locks and Traps*, *Persuasion*, *Stealth*, *Chases*, *Wilderness*, *Hazards*, *Knowledge and Craft* and *Endurance*. Examples are *Pick a Simple Lock*, *Convince a Guard*, *Sneak Past a Sentry*, *Find the Way* and *Treat a Serious Wound*.
- **Rituals** holds every ritual recipe, yours and the system’s.

The **Challenges** compendium uses the same folders. To adapt a common challenge, import it into the world, edit it and file it in one of your folders. It then appears under Prepared.

Challenges and checks run on the active scene. The board warns you when you are looking at another one. Saves work on any scene. **Recent** keeps your last six saves, so a trap can be called again in one click. Everything else is under **More GM actions**: building and copying decks, saved challenges, treating a Wound, ending a scene, resolving Doubt, a found grimoire, the ritual workshop and the token review. While a challenge runs, **Manage** opens its controls.

The stage allowance is how many failures the party can absorb. With one allowed failure, a second failure ends the attempt. A paid Partial advances the stage. You may introduce a complication or draw a [twist](twists.md). Preserve the success. Treat opponents as part of the situation. When several characters work together, one leads and one may offer an approach card to help.

## Put a check in a journal

Write `@Check[might 4|lore 2]{Test the hinges}` in a Foundry journal. Click the link as GM to choose the participants. The selected tokens are already ticked. The tray offers Might 4 or Lore 2 on the same check. A character can commit a card with a zero in one approach and still benefit from Mastery.

Use `@Staged[Item.UUID]{Escape the prison}` with the actual UUID of a prepared challenge for distinct stages. For repeated checks, `@Challenge[3|2|wits 3|shadow 4]{Cross the courtyard}` requires three successful steps. The second failure ends the attempt. Adding `|advantage` or `|disadvantage` inside the brackets applies that circumstance to the check.

Write `@Save[agility 5|might 3|failure: Take 2 damage]{Falling masonry}` for a save. Add `|partial: …` to change what one token avoids. The approach parts work as they do in `@Check`, so `@Save[agility|might|hard]` is Agility 7 or Might 7.

Clicking a `@Staged` or `@Save` link opens the Table Board with that challenge or save filled in and the selected tokens ticked. Shift-click runs it straight away for the selected tokens.

You do not need to type the links. The system’s **Macros** compendium has **Insert challenge link** and **Insert save link**. Drag them to the hotbar. Each asks for the challenge or the save and inserts the link where you were last typing in a journal page. If no editor is open, it adds a paragraph to the page showing in the open journal. The link buttons on the Table Board’s Challenge and Save tabs do the same.

## Build a deck

Under **More GM actions**, use **Build a new deck** to add whole decks, individual cards, extra copies or new faces. Give the deck a name and edit the faces. Each face has a base resistance, optional numeric overrides and an optional list of permitted approaches. Leaving the list empty allows all six. Any nonempty deck of challenge cards can supply a stage.

## Resolve a save

For falling stonework, try Might 3 or Agility 4. For a magical alarm, try Lore 3 or Wits 2. Choose numbers to fit the fiction. On an attack, open the step’s **Save difficulties by approach** fields. Blank entries are unavailable when any difficulty is set. The older resist field supplies defaults for attacks without a list. A conditional increase applies to all listed alternatives.

An automated attack asks the active owner to play a card. You handle an offline player. A numbered Fate card counts double. A kept Miss is final. A player with no card takes an automatic failure and can still spend a token for the save’s stated relief. A scene save reports the chosen outcome in chat. Apply its narrative or mechanical consequences yourself. An attack applies its configured effect automatically.

On an NPC sheet choose the deck profile, Focus and hand size. A typical creature has seven Focus, draws to three and has no tokens. Use tokens only for exceptional creatures. A creature without a player automatically chooses the strongest margin in its hand. A player controlling a summoned creature makes that choice. Elite creatures gain a save bonus, normally one.

## Existing worlds

Back up a campaign before updating the system. Fresh characters start with twelve Focus and four tokens. Adjust them under the system’s rules settings if needed.

- On the Table Board, **More GM actions → Review existing characters’ tokens** previews actors with the previous base of one or three. Select the characters to update. The adjustment preserves spent tokens.
- **Repair characters** reconciles missing rewards and recognises the six earlier feature names. Inspect its report. A historical card rating that somebody already increased stays on that card. Review such cards before combining them with new Mastery rewards.
- For an old character already carrying three or more Taint cards, check for Signs of Corruption. Add it on the sheet if absent. Gaining Taint now checks for the sign. Full cleansing heals it.
- Recheck custom attacks and traps. Set their numbers explicitly if the converted difficulties do not suit the encounter.

## Card stacks

Every character has ten card stacks and every creature kind has five. They live in folders in the Cards sidebar: **Characters**, with a folder for each character, **Creatures**, with a folder for each kind, **Table decks** for Twists, Criticals, traps and Wild Magic, and **Challenge decks** for decks you build. The first time an existing world loads this version, its stacks are filed into these folders. You can rename the folders.

Deleting a character deletes its stacks a second later, and then its folder if nothing else is in it. A stack that another actor still uses, such as a copy of the character, stays. Creature stacks are shared by every creature of the kind, so they stay when one creature is deleted. Renaming a character renames its folder and stacks.

## Editing the books

Edit [players-handbook.md](../players-handbook.md) directly. Run `npm run book` and `npm run plain` from `foundry/cardrpg`. The plain copy protects text edited there separately. Reconcile any warning with the editable source first. The game content supplies the type catalogues through `npm run handbook`. The example fight, tactics and setting files in `rules/reference` remain hand edited.
