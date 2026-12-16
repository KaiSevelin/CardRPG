# Running checks and saves in Foundry

## Start with the outcome

If success is certain or failure would change nothing, describe what happens. When noticing something matters, tell the player what their character can see and ask how they investigate. A guard might automatically see the open gate. Finding out who opened it could take Wits or Lore.

Select the participants on the canvas. Open a token’s HUD and use the question mark to open the **Table Board**. Review the selected names before starting.

| Situation | Table Board action | What to enter |
|---|---|---|
| A single risky action | One-step check | Objective, failure consequence and one difficulty per permitted approach |
| A problem with several stages | Start prepared challenge or Improvise a challenge | One goal, opposition deck and modifier per stage, plus an allowance for the whole attempt |
| A danger that affects several people | Call for saves | A description, the eligible difficulties and what happens on failure or payment |

The stage allowance is how many failures the party can absorb. With one allowed failure, a second failure ends the attempt. A paid Partial advances the stage. You may introduce a complication or draw a [twist](twists.md). Preserve the success. Treat opponents as part of the situation. When several characters work together, one leads and one may offer an approach card to help.

## Put a check in a journal

Write `@Check[might 4|lore 2]{Test the hinges}` in a Foundry journal. Click the link as GM to choose the participants. The tray offers Might 4 or Lore 2 on the same check. A character can commit a card with a zero in one approach and still benefit from Mastery.

Use `@Staged[Item.UUID]{Escape the prison}` with the actual UUID of a prepared challenge for distinct stages. For repeated checks, `@Challenge[3|2|wits 3|shadow 4]{Cross the courtyard}` requires three successful steps. The second failure ends the attempt. Adding `|advantage` or `|disadvantage` inside the brackets applies that circumstance to the check.

## Build a deck

Use **Build a new deck** to add whole decks, individual cards, extra copies or new faces. Give the deck a name and edit the faces. Each face has a base resistance, optional numeric overrides and an optional list of permitted approaches. Leaving the list empty allows all six. Any nonempty deck of challenge cards can supply a stage.

## Resolve a save

For falling stonework, try Might 3 or Agility 4. For a magical alarm, try Lore 3 or Wits 2. Choose numbers to fit the fiction. On an attack, open the step’s **Save difficulties by approach** fields. Blank entries are unavailable when any difficulty is set. The older resist field supplies defaults for attacks without a list. A conditional increase applies to all listed alternatives.

An automated attack asks the active owner to play a card. You handle an offline player. A numbered Fate card counts double. A kept Miss is final. A player with no card takes an automatic failure and can still spend a token for the save’s stated relief. A scene save reports the chosen outcome in chat. Apply its narrative or mechanical consequences yourself. An attack applies its configured effect automatically.

On an NPC sheet choose the deck profile, Focus and hand size. A typical creature has seven Focus, draws to three and has no tokens. Use tokens only for exceptional creatures. A creature without a player automatically chooses the strongest margin in its hand. A player controlling a summoned creature makes that choice. Elite creatures gain a save bonus, normally one.

## Existing worlds

Back up a campaign before updating the system. Fresh characters start with twelve Focus and four tokens. Adjust them under the system’s rules settings if needed.

- On the Table Board, **Review existing characters’ tokens** previews actors with the previous base of one or three. Select the characters to update. The adjustment preserves spent tokens.
- **Repair characters** reconciles missing rewards and recognises the six earlier feature names. Inspect its report. A historical card rating that somebody already increased stays on that card. Review such cards before combining them with new Mastery rewards.
- For an old character already carrying three or more Taint cards, check for Signs of Corruption. Add it on the sheet if absent. Gaining Taint now checks for the sign. Full cleansing heals it.
- Recheck custom attacks and traps. Set their numbers explicitly if the converted difficulties do not suit the encounter.

## Editing the books

Edit [players-handbook.md](../players-handbook.md) directly. Run `npm run book` and `npm run plain` from `foundry/cardrpg`. The plain copy protects text edited there separately. Reconcile any warning with the editable source first. The game content supplies the type catalogues through `npm run handbook`. The example fight, tactics and setting files in `rules/reference` remain hand edited.
