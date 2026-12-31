# Approach cards in Foundry

**Consistency review and execution plan · 17 December 2026**

The [rules proposal](approach-cards-v0.1.md) records 142 decisions. This plan orders the work against the existing game at `82e1da1`. Its phase numbers are separate from the [18 groups of acceptance tests](approach-cards-v0.1.md#foundry-implementation-outline).

**First playable milestone** — Run the [flooded gate](approach-cards-v0.1.md#a-gate-beneath-firma) in Foundry with a GM and two players. A player offers a secondary half, the lead commits, each contributor spends one Focus and the party sees one Fate result. Repeat with a personal save. This tests the main change before rewriting all the opposition cards.

## What the review established

| Area | Checked against the game | Implication |
|---|---|---|
| Player cards | All 25 existing titles are retained. The draft adds 3. All 4 Way and 11 later card grants match their nodes. | Keep the existing art and advancement links. Verify each half independently. |
| Character creation | All 48 occupation and first Way combinations produce 16 cards. Five occupation pairs change. | Update Acolyte, Card Sharp, Guild Apprentice, Hedge Healer and Vintner. Check the starting tag on all twelve occupations. |
| Opposition | 20 of the 36 existing cards have only one explicit difficulty. The rest have two. All currently have a base difficulty. | Removing the fallback alone would leave 20 invalid cards. Write the missing options and GM clues before switching the library over. |
| Rituals | All 37 recipes match the proposed 55 steps and modifiers. The suggested deck changes on 53 steps. | Review each step against its narrative instructions, including spoken language, ingredients and clues. Leave costs and modifiers intact. |
| Existing tests | All 122 Node tests passed when run directly. The separate static validator reported one failure, detailed below. | This is a baseline for the current game. Several tests deliberately enforce rules that the proposal replaces. |

### Baseline validation issue

The [static validator](../foundry/cardrpg/test/validate.mjs) reads every top-level rules Markdown file except the handbook variants. It expects exactly 11 skill cards to go unnamed. The proposal names all 25 current cards, so the count falls to zero and `npm test` stops before the Node suites. Repeating the count without this plan still gives zero. Excluding the proposal as well reproduces 11.

At the start of phase 1, separate drafts from the published rules used for the coverage check. Compare the remaining omissions with the known list so documenting a missing card passes and a new omission fails. Verify the same result with and without local drafts. When the catalogue ships, verify all 28 titles and both halves against the generated reference independently.

### Rules that need special care

- **A mismatch still gets Fate.** The current best-approach calculation expects a candidate. A committed pair with no matching difficulty can still draw a Critical or obtain a Partial. An actor unable to commit draws nothing. Only a save offers token relief in that case. Voluntarily accepting the full effect also skips Fate and waives relief.
- **Keep the order of payment clear.** Validate all cards, Focus, offers and fixed costs before charging anyone. Apply the first attempt’s sleep and strain costs before offering a Partial. Resolve an eligible pact before the token choice, then apply Decisive. A kept Miss bypasses all three. Finish the attempt once before processing a queued save for either contributor.
- **Keep private information out of player data.** The current scene update can include later stages and the failure consequence. A grimoire page stores a snapshot of the recipe system. Hiding fields on a sheet alone leaves them available to the player. Keep full editions and hidden opposition with the GM. Send readable instructions and an edition reference to the owner.
- **Separate three ritual events.** Begin Ritual creates the risk of interruption. Starting each step spends ingredients. Committing its first attempt spends the fixed tokens. Today the payment routine combines the last two and sets the start flag. Keep the final Partial available to the GM for a ward ruling even after the ritual succeeds.
- **Follow every way a card can enter play.** Player refills, monster hands and monster intents use different code. A summoned creature can also draw an intent as it arrives. Apply Taint once per physical copy per refill. A screen refresh or reconnect must never count as a new draw.

## Implementation order

File paths below start in [the Foundry module](../foundry/cardrpg/module/). Each phase ends with an observable test. Build and test on new characters. Leave existing characters and their decks untouched.

### 1. Card definitions and resolution

**Checklist 1, 4, 6 and 15.** Start in `data/cards.mjs`, `content/cards.mjs`, `challenges/rules.mjs`, `resolve.mjs` and `decks/fate.mjs`. Give each half an approach, value and optional benefit. Pass the selected halves, owners, approved modifiers and eligible difficulties to one calculation shared by the preview and the final result. Keep the Fate draw separate so a preview cannot spend it.

**Verify** the same physical card cannot fill both positions. Either half can stand alone. Two owners can each contribute Mastery. A numerical +1 adds two to both eligible scores. Test Wild against a softened zero in either order. Preserve combat damage calculations.

### 2. Decks, creation and advancement

**Checklist 1, 3, 7, 14 and 15.** Update `decks/play.mjs`, `data/actors.mjs`, `content/nodes.mjs` and `graph.mjs`. Separate drawing from Focus payment. Add the starting grants, predefined tags, free GM tags, Refresh, Doubt and Taint. Keep the two Mastery grants on nodes that already award both. Enforce the 12-card minimum independently for each player deck.

**Verify** all 48 starting decks, hand sizes of four through six, short and long rests, and a full refill at zero Focus. Test a hand blocked by Doubt and a deck containing only Taint. Check that temporary cards, cards set aside by an obligation and duplicate titles cannot produce a free permanent prune or a duplicate reward.

### 3. One complete check and one personal save

**Checklist 2–6 and 8–11.** Use the runtime, player, GM and save modules in [challenges](../foundry/cardrpg/module/challenges/) and the existing tray. Start with one improvised obstacle. Reuse the private GM session, send players only the fields they may see, and identify each request by attempt and revision. Replace rounds, Push, Prepare, numeric motivation and spent Secrets. Keep the existing combat End turn control.

**Verify the milestone** with an assisted check and a visible save. Repeat with a withdrawn offer, a pending token choice and a reconnect. A stale Commit must leave all resources and the hidden obstacle intact. Closing a save currently selects a card or accepts an outcome. Preserve the pending decision instead. Issue multi-target prompts together and allow replies in either order. A GM and player answering at once must produce one effect.

### 4. Opposition, equipment and creatures

**Checklist 3, 5, 8, 12 and 13.** Update `challenges/models.mjs`, `content/challenges.mjs`, `content/gear.mjs`, `challenges/approaches.mjs` and `combat.mjs`. Author 42 new cards and revise the 36 existing ones. Preserve custom deck composition and arbitrary deck size. Route treatment, repair and other checks through the check rules even where the current code calls the save prompt. Preserve personal saves for attacks and creature control.

**Verify** 78 cards across 14 supplied decks, plus a custom one-card deck. Exercise a retry with the old card and a new hidden card. Test the two equipment groups per contributor and the treatment limit per patient. Give one of two identical monsters Taint. Only that creature takes damage. Confirm controlled creatures save automatically and only participating monsters reset after combat.

### 5. Rituals, copying and Poison

**Checklist 2, 4–6, 16 and 17.** Update `challenges/working.mjs`, `recipe-rules.mjs`, `manuscripts.mjs`, `toxicity.mjs`, the recipe catalogue and spell preparation. Preserve each grimoire edition through copying. Keep Poison preparation separate from the Anchorite’s existing obligation to set cards aside.

**Verify** Regrowth with a retry and a change of lead. Interrupt a conjuration before its first check. Complete a final Partial with a ward available. Translate a four-step text in one check. Test a pending concentration save, a second-dose Wild, one spent and one unused Poison preparation, and a single capped refund when a poisoned target dies.

### 6. Balance, art and release checks

**Checklist 6 and 18.** Adapt `test/staged-balance.mjs`, `test/ritual-balance.mjs` and [the hand simulator](../sim/skill_hand.py) to the two halves and Focus costs. Use the same scenarios and random seeds for comparisons. Have the simulated player choose before seeing hidden opposition. Keep balance results in design notes.

From `foundry/cardrpg`, run `npm test`, `npm run staged-balance` and `npm run ritual-balance`. Exercise the multiplayer cases with a GM and two player clients. Generate the three new illustrations through `npm run art` and review the gate results. Rejected images remain failed until replaced and validated.

Update the editable [Player’s Handbook](../players-handbook.md) using the tested Foundry controls. Keep the catalogue in [the separate reference](reference/skills.md) and GM information out of both. Run `npm run build`, inspect the generated packs, references and HTML, then rebuild and check for unexpected changes. Check the published entry page locally before release.

## First playtest

The draft allows matching halves for strength and mixed halves for coverage. With one shared Fate draw, a weaker second route adds no numerical advantage once both difficulties are known. Its benefit may still help. Hidden checks and visible saves should therefore be evaluated separately.

An exact count across the 48 starting builds found **5,790 opening hands with no possible matching pair** among 148,512 hands. This counts physical copies separately, uses the starting hand size for each Way and allows either Versatile half to match. It excludes bonuses, helpers, Fate and later advancement. Five-card builds contribute more possible hands, so the count cannot predict how often a typical player will encounter this situation.

For the first expedition, record single cards, matching pairs, mixed pairs, accepted offers, Refresh uses and remaining Focus and tokens before each rest. Compare four-card and five-card hands separately. Repeat with one long ritual and an unexpected save. Revisit the card mix if players routinely have no useful choice, or the costs if they consistently avoid helping to preserve Focus.
