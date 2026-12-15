# Rituals in Foundry · implementation and verification

The [v0.4 rules](../rules/rituals-v0.4.md) describe play. The [recipe catalogue](../rules/ritual-recipes-v0.4.md) comes from the same data as the compendium. The [manual checks](manual-test-plan.md#2g10-spellbook-rituals-and-recharge) cover a table session.

## Implementation

| Area | Where to change it | What to verify |
|---|---|---|
| Prepared rituals | `module/content/ritual-recipes.mjs`, `module/challenges/recipe-rules.mjs` | Effect, text, materials, cost per step, recovery and challenge allowance agree. |
| Found grimoires | `module/challenges/manuscripts.mjs` | Select pages under Give a found grimoire. Copies retain their edition after removal of the source. Only the scribe can lead. |
| Challenge and book UI | `module/challenges/gm.mjs`, `player.mjs`, sheets and tray | A player can request a working. The GM verifies language, method, eligibility, timing and supplies. |
| Commit and settlement | `module/challenges/runtime.mjs`, `working.mjs`, `module/checks.mjs` | Check costs before reveal. Interruptions retain spent resources. Wards cover one attempt. Copied pages preserve the recipe. |
| Levelling | `module/content/nodes.mjs`, `module/graph.mjs`, actor grants | Separate tag, language, feature and recipe grants. Keep the three treasure spells out of school choices. |
| Battle | `module/challenges/bonds.mjs`, `control.mjs`, combat tray | The active GM places one creature. Give the player temporary rights on its private stacks and a dedicated actor. Restore the original actor, permissions and token state on release. |
| Content | `module/content/bestiary.mjs`, `gear.mjs`, `way-mind.mjs`, `harm.mjs` | Verify matching vessel grades and forms, ward coverage and named spell effects. |

## Existing worlds

1. Back up the world. Check the system in a copy first. Use the GM's **Review existing characters’ tokens** for characters still using the one-token starting maximum.
2. Keep custom documents. The pack build updates the shipped library. Compare any previously imported spells, creatures, recipes and Ritual Twist decks to the current pack before replacing them. For custom NPCs, set the family, binding grade and required vessel form as needed. Default grade None prevents storage.
3. For old world decks ensure Ritual Twists use the revised effects. The resolver can match a missing ward by card name. Old descriptions still need updating.
4. Use the staged board for ongoing work. Interrupt a working there before retiring its participants. The GM settles narrative effects, elapsed time and agreements. A completed working can receive its final Twist before closing the board.

## Verification

From `foundry/cardrpg`, run `npm test` for catalogue checks and unit tests. Use `npm run ritual-balance` to compare mandatory costs, paid Partials and the chance of an independent arrival after a failed call. `npm run recipes` updates the published tables. Use `npm run live -- --only="ritual,staged prison,the Table Board,a recipe puts,the monster HUD,a rest brings back,lifting an injury"` for the targeted Foundry world. The live harness uses a scratch world and writes to linked pack directories. Stop it before running `npm run build` and `npm run plain`. Run `npm test` again after building.

Use `npm run art` for new subjects. Inspect the failed set with `npm run art -- --failed --dry-run` and retry those subjects with `--failed`. Leave gate failures marked until they pass. Rebuild the art lists after a batch.

## Playtest priorities

Track extra turns gained per summon, how often a controller with high Presence loses concentration, and whether a second dose is worth its risk. The [balance table](../rules/ritual-recipes-v0.4.md#balance-checks) gives fresh-deck probabilities. Compare each alternative recipe's calendar cost, party size and access requirements. In particular, The Trial of the Empty Chair saves two missed sleeps and requires witnesses and a perfect failure record.
