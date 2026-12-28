# Foundry implementation plan for Skill Challenges v0.5

**Planning document · 14 December 2026**
Target the existing CardRPG system on Foundry v14. The [playtest rules](../rules/archive/skill-challenges-v0.5.md) define the new mode. Keep ordinary checks, saves, combat, existing Progress/Pressure challenges and recipe rituals working while it is tested.

## First playable result

A GM opens **Escape the Flooded Prison** and starts it from the Table Board. Two players see the current objective, remaining stages, failures and their own available actions. They open the cell, evade the watch and cross the spillway. The GM can resolve a consequence directly or draw a Twist. A reload restores the same stage and pending choice.

Ship this scene for playtesting before building the general deck editor. It exercises every rule that can change the outcome of an encounter.

## Data ownership

| Record | Foundry representation | What belongs there |
|---|---|---|
| Challenge card | Embedded `Card` of new type `challenge` | Name, base resistance, optional replacement resistances by approach, suggested trouble, searchable tags, optional art. |
| Challenge deck | Native `Cards` document of type `deck` containing Challenge cards | One or more cards, duplicates allowed. A shared card library can itself be a deck. |
| Prepared challenge | New `Item` subtype `challenge` | Objective, ordered stages with objectives, deck UUIDs and signed modifiers, failure allowance, announced consequence. Represent unlimited separately from zero. |
| NPC references | New UUID lists on the NPC actor | Links to one or more decks and prepared challenges. Keep separate from combat deck slots. |
| Running challenge | Versioned staged mode under the existing scene obstacle | Run ID, stage, cast, round, actions, failures, pending test and outcome. Keep unrevealed order, motives and private notes in GM-only storage. |
| Personal resources | Existing character hand, deck, discard, Fate and `system.rest` fields | Tokens, spent cards and current hand persist on the character. |

**Link, combine, play.** Attaching a deck creates a reference. Combining decks copies cards with fresh identities, preserving duplicates. Starting a challenge reads the definition and works from a snapshot. Draws and discards never alter a saved deck or a compendium. Validate all references before the first card is spent. A missing deck should identify the stage and offer the GM a way to relink it.

## Rules to settle before release

1. **Fate ownership.** The draft says shared Fate. [The handbook](../rules/players-handbook-no-html.md#11-the-fate-deck) and [the draw code](cardrpg/module/decks/fate.mjs) give each character their own deck. Use the lead’s existing deck, shared across that character’s checks and combat. This preserves personal Wilds, temporary cards and other Fate effects. Clarify the draft before publishing.
2. **Challenge deck lifetime.** The sample instructions carry a discard across challenges. The Foundry design discussed independent runs. Recommended default for Foundry is one working pile per distinct deck per run, reused whenever a stage repeats that UUID. Reshuffle only when empty within that run. If continuity between runs is wanted, persist a GM-owned pile across runs instead. Test the chosen behaviour explicitly.
3. **Failure overrides.** A kept Fate Miss is final. Check it before any spending or failure-changing reaction. The existing *Hold to the Bargain* reaction and *The Clean Hand* text conflict with a token-only Partial. For the pilot, apply the new outcome rules in staged tests and leave ordinary uses alone. Reconcile those abilities’ wording before release.
4. **Tokens.** Use three as the playtest starting value, configurable by the GM. Keep the existing stored keys and advancement grants. Preserve world overrides, custom maxima and current spending. Offer a preview before changing existing characters. More tokens can also mean more short rests, so measure both uses over an adventuring day.

## Run order

### 1. Lock down the outcomes

Add a small, testable staged challenge module. Reuse the arithmetic and Fate draw from [resolve.mjs](cardrpg/module/resolve.mjs) and [decks/fate.mjs](cardrpg/module/decks/fate.mjs). Keep the existing `checkOutcome` and `TRACK_MOVES` for their current callers. A staged draw must expose the kept special and total before any legacy Partial, reaction, twist debt or track update.

| Kept card or result | Stage | Failures | Token cost |
|---|---|---|---|
| Critical | Complete with a benefit | Unchanged | 0 |
| Total meets or beats resistance | Complete | Unchanged | 0 |
| Total falls short and lead pays | Complete with a GM-decided consequence | Unchanged | 1 |
| Total falls short and lead declines or cannot pay | Remain | +1 | 0 |
| Kept Fate Miss | Remain, no payment offered | +1 | 0 |

Check the exception for the chosen approach before adding the stage modifier. Only a Miss that exceeds a finite allowance ends the attempt in failure. A paid final stage wins even at the limit. Preparation earns its agreed benefit without advancing the main stage.

**Done when** automated cases cover ties, every shortfall, zero and unlimited allowances, retries, consecutive paid wins, a discarded versus kept Fate Miss, and ordinary checks still producing their existing results.

### 2. Create the documents and sample content

Register card and item schemas in [system.json](cardrpg/system.json), [cardrpg.mjs](cardrpg/cardrpg.mjs) and [module/data](cardrpg/module/data). Extend [card configuration](cardrpg/templates/card-config.hbs) and the existing [slate sheet](cardrpg/module/sheets.mjs). Give the challenge sheet a minimal stage list and Start action.

Author the four six-card decks from v0.5 in the existing content tables. Add **Corroded pins** and **Hair trigger** to the card library as separate examples. Store stable references to the decks in the prison challenge. Use [the catalogue](cardrpg/module/catalogue.mjs) and [pack builder](cardrpg/test/build-packs.mjs) to produce source JSON and compiled packs. Reuse the current Decks pack for deck definitions. Use an Item pack for prepared challenges. Check visibility of GM material before shipping.

**Done when** the GM can open the four decks and the prison challenge from a fresh world. Copying a challenge retains usable references. Rebuilding packs or rerunning setup leaves GM-authored copies intact.

### 3. Run the prison encounter from the Table Board

Extend [table.mjs](cardrpg/module/table.mjs), [checks.mjs](cardrpg/module/checks.mjs) and [tray.mjs](cardrpg/module/tray.mjs). Support one active challenge per scene for the pilot. Keep the old start flow for recipes, legacy links and existing scenes. Use the existing GM queue and participant selection. Replace the two track bars only in staged mode with the current objective, stage count, failure count, allowance and action availability.

For each test, validate the lead, helper, approaches, modifiers, cards and current stage. Commit cards and Secrets once, reveal resistance, draw Fate once, then offer the lead **Spend 1 token** or **Accept Miss** only when eligible. Record the outcome after the choice. Show the GM a separate optional **Draw Twist** control. Keep the stage won regardless of the Twist, including Time. Suppress the old required Twist queue and Pressure effect for staged results.

Use the existing single-approach cards for this first run. Include the prison example’s Assist, Refresh, token payment and round changes here. Set the pilot characters to three tokens in the test world. Leave the broader progression and upgrade work for the next step.

Give each test an ID tied to the run, stage and round. The active GM verifies ownership and resolves once. A duplicate click, an old help reply or an unrelated check must not spend resources or advance a stage. Persist enough information to resume a pending payment after reconnecting without redrawing. Keep the next card private.

**Done when** two clients can finish the worked prison scene and reload mid-choice. The saved challenge and its source decks stay unchanged.

### 4. Finish player actions and progression

Reuse [hand and rest operations](cardrpg/module/decks/play.mjs) and [world number settings](cardrpg/module/rules-numbers.mjs). Keep existing single-approach and wild cards valid. Add optional extra ratings to [SkillCardData](cardrpg/module/data/cards.mjs) and route checks, filtering and Expertise through one approach lookup. Regression-test passive scores, saves and the existing starter decks.

Allow one action per character per round. Lead, Assist, Refresh, Prepare and pass must respect the same round. Push uses one extra matching card. Reuse the existing helper request and consent flow, substituting the chosen printed rating for the old +1/+2 in staged tests. Display the lead’s and helper’s edges once. Refill participants without triggering a scene change. Refresh exchanges only the selected cards and costs one token. Preserve Doubt, Taint, Inspiration and reserved-card behaviour. Return unplayed cards at the end, leaving spent cards out until rest.

**Done when** a helper cannot act twice, a new stage does not reset actions, and spending tokens on challenges leaves the correct balance for rests.

### 5. Add GM authoring, NPCs and journals

Build a searchable Challenge card picker. Accept whole decks and individual cards, edit copy counts and save a new deck. Let the GM reorder stages, bypass a solved obstacle and start an improvised challenge. Add a Challenges section to [the NPC sheet](cardrpg/templates/actor-npc.hbs) with separate deck and challenge links. Dropping a challenge should link it without creating an inventory item. Removing a reference should leave the source document intact.

Use ordinary UUID links to open documents in journals. Extend [the existing journal buttons](cardrpg/module/enrichers.mjs) for a GM-only start action without changing existing numeric `@Challenge` links. Give **Captain Aldric** a sample personal deck and prepared request. Reuse Secret slates and Know-how. Add signed motivation adjustments and private notes for boundaries. A shared Secret must be spent once even if two characters know it.

**Done when** the GM can build the 9-card Prison Lock and 15-card Guarded Vault, link the same deck from two NPCs, launch from a journal and repair a missing link.

### 6. Verify, playtest and release

- Run `npm test` from `foundry/cardrpg`. Add the staged tests to the package script. Keep [scene-obstacle](cardrpg/test/scene-obstacle.mjs), [check-fate](cardrpg/test/check-fate.mjs) and relay coverage green.
- Run `npm run packs` and verify stable UUIDs and pack imports. Exercise the existing [live harness](cardrpg/test/live.mjs) in its scratch world. Verify GM and player permissions, help refusal, reloads, double submissions, a cancelled run and an exhausted deck.
- Replay [The Third Landing](third-landing-playtest.md) with its original tracks as a regression case. Add a separate staged version for comparison. Check the original recipe ritual, Twist and check links still work.
- Track tokens used on Partials, Refreshes and rests, how often parties fail, helper participation and remaining Skill cards. Include a party that starts with few tokens. Update the handbook, quick reference, manual test plan and release notes after the pilot.

**Baseline on review.** The existing validator and all 104 automated tests passed before implementation. This baseline does not cover v0.5 or a live multiplayer session.

## Asset inventory

| Existing asset | Reuse | New work |
|---|---|---|
| Skill Cards pack, existing Way and occupation cards, 10 starter Skill illustrations | Existing ratings, names, edges, hands and advancement | Multi-approach picker and rating upgrades |
| 20-card Fate deck and 8 Fate illustrations | Current draw, advantage, reshuffle, special cards and reveal | Branch on the kept special before offering payment |
| 30-card Twist deck and 8 illustrations | GM draw, discard and private display | Optional use without debt or Pressure. Keep the 24-card ritual deck separate |
| Six approach icons, card templates, backs and tray styling | Build readable card faces using the existing icon set and typography | One distinct Challenge back and a resistance layout. No new illustration needed to test |
| [Existing art](cardrpg/art/cards) and [icons](cardrpg/icons) | Use lock-spy for Delicacy, falling for Hazard, spy for Vigilance and scales for Distrust as temporary markers | Review individual artwork after the mechanics settle |
| [Playtest rules](../rules/archive/skill-challenges-v0.5.md) | 24 deck entries, two additional example cards, worked prison and captain encounters | Structured content, tags, saved documents and compendium links |
| [Current card and deck tooling](cardrpg/module/decks) | Factory, movement, setup and permission patterns | Challenge-specific fields, saved compositions and isolated live piles |
