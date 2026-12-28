# Staged skill challenges in Foundry

**December 2026 playtest** · [Rules v0.5](../rules/archive/skill-challenges-v0.5.md) · [Player handbook](../rules/players-handbook.md#staged-challenges)

## Start a session

1. Reload the Card RPG system in Foundry v14. Use the active GM account and an active scene.
   Characters need their normal Skill and Fate stacks. The new packs are available directly.
2. Click **Table Board** (the d20) in the Tokens controls. For an older world, choose **More GM
   actions → Review existing characters’ tokens**. Only selected characters with a base maximum of 1 change. A character
   who already spent their only token goes to 2 of 3. Other characters keep their values.
   The world's starting number takes precedence over the default of 3.
3. Select the party’s tokens. The board ticks them. Click ▶ beside **Escape the Flooded
   Prison**. The first Miss is allowed. A second closes the gate.
4. Players open the **Skill** side of the tray. Anyone still able to act can go first.
   One player can **Assist** by choosing a lead, a card and an explanation. The lead opens
   **Attempt** after the offer, chooses a printed rating and can accept one offer. An offer
   can be withdrawn before commitment. A Push adds a second matching rating.
5. The GM approves the method, circumstances and net motivation. Refusing by closing the
   approval leaves the cards unspent. For risky preparation, choose a deck and agree on
   the benefit before committing. For simple preparation, describe the action in the tray.
6. When a token's +2 would reach the difficulty, the lead chooses **Spend 1 token · +2 ·
   Partial** or **Accept Miss**. A larger shortfall is a Miss, and no token is offered. Leave
   the prompt outstanding and reload the player client to check that the choice persists.
   A kept Fate Miss goes straight to failure. A kept Critical earns a benefit from the GM.
7. For a Partial, grant the success and describe a consequence. The GM can click **Manage** on the **Table Board**
   to read suggested trouble or **Draw Twist**. A Time result can bring the watch closer.
   It leaves the stage won and the failure count intact. Use **Bypass stage** if play has
   already solved the obstacle.
8. **End challenge** clears the scene and removes its private working copy. Unplayed Skill cards
   return on victory, defeat or withdrawal. Played cards and tokens stay spent. Resolve
   consequences before ending, then use an ordinary rest when the party is safe.

## Build a deck or encounter

- **Build a new deck** lets you add whole decks, search individual cards by name or tag,
  drop documents, duplicate a row or remove it. Select **New card** for a blank entry.
  Save the deck and open a card's configuration to edit its name, base, optional replacement
  resistances, suggested trouble and tags. A deck can have any positive number of cards.
- Try **Prison Lock** with Delicacy, two copies of Corroded pins and one Hair trigger.
  Save the nine cards. Start another deck with Prison Lock and Vigilance to make a
  15-card **Guarded Vault**. Each copy is independent of the source.
- **Create a saved challenge** sets the objective, consequence, allowance, GM notes and
  ordered stages. Choose a deck and signed modifier per stage. Zero failures allowed ends the
  attempt on the first Miss. Unlimited leaves failures uncounted. To repair a deleted deck,
  open the prepared challenge and edit the affected stage. **Copy and edit** creates a world
  copy from a pack. **Improvise** runs a definition without saving a reusable challenge.
- Drop a deck or prepared challenge into an NPC's **Challenges** section. Try the **Captain
  Aldric** deck and **Convince Captain Aldric** encounter on the same NPC. Unlinking leaves
  the document intact. Use an ordinary Foundry UUID link to open either document from a
  journal. Copy the launch link from the challenge sheet for a GM start button, for example
  `@Staged[Compendium.cardrpg.challenges.Item.EQcyUW6qVmTIGr4V]{Ask Aldric}`.
- Keep private notes on GM-owned documents. Mark a character's Secret **Share for staged
  challenges** to let another participant use that same slate. One use spends it for everyone.
  Knowledge and a Secret together grant one advantage. Net the strongest supporting and
  opposing motives before approval. The GM decides when a boundary rules out an attempt.

## Foundry choices for this pilot

The lead draws from their own Fate deck, shared with their other checks and combat. Repeated
stages using one deck UUID share one pile within a run. A new run starts fresh. A saved deck
or encounter can be edited without changing a running copy. Each scene holds one challenge.
Leave the GM-only **In play** item in place until the GM ends the run.

Staged tests use token-only Partials. Hold to the Bargain and The Clean Hand cannot overturn
a staged Miss. Ordinary checks, legacy journal buttons and Progress and Pressure challenges keep their existing resolution. [Ritual recipes](../rules/rituals-v0.4.md) now use staged challenges, with their own costs and Twist deck. Run **The Third Landing • Rescue** as the opening of
[The Third Landing](third-landing-playtest.md#the-rescue).

## Repeatable balance check

From `foundry/cardrpg`, run `npm run staged-balance`. Each scenario simulates 5,000 days
with two characters running the prison, the captain and the rescue in order. Each character has
the Warrior's approach cards plus three more, a hand of four and 12 Focus. Leads alternate and
commit their highest half. A second half, their own or the helper's, is added if possible, and a
half with the same approach is preferred. A lead whose best half is 1 and who has two tokens spends
one to exchange two cards. A token is spent after a failed draw only where its +2 reaches the
difficulty. A character below 3 Focus spends a token to rest before the next encounter.

| Starting tokens each | Help | Encounters lost | Partials | Refreshes | Rests | Assists | Checks | Focus left |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 3 | None | 84.6% | 1.27 | 0 | 0.07 | 0 | 11.09 | 2.49 |
| 3 | Available | 85.1% | 1.14 | 0 | 0 | 10.98 | 10.98 | 2.04 |
| 4 | None | 84.6% | 1.28 | 0 | 0.07 | 0 | 11.10 | 2.50 |
| 4 | Available | 85.1% | 1.15 | 0 | 0 | 10.98 | 10.98 | 2.04 |

Counts are party averages per day. The leads never see the opposition card and get no clues from
the GM, so they often commit an approach the card does not list. That needs a Critical, and no
token can help it. This makes the table a worst case. The fourth token changes almost nothing,
because it is rarely in reach. At the table, record how often a clued approach matched the card,
and how many failures came from a shortfall of 1 or 2.

The model omits occupation cards, tools, training, Push, narrative consequences and GM rulings.

Run `npm test` for the validator and automated rules tests. With the local smoke world
configured, run `npm run live -- --only="staged prison,the Table Board,a recipe puts"`
for the targeted Foundry tests.
