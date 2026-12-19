# The Third Landing

A playtest for two characters, about 35–45 minutes per run. The Cracked Road's sealed side tunnels are part of the [setting](../rules/Core-en.md#the-cracked-road). This landing, its people, and the signal bell are additions for this encounter.

## The breach

> Water has pushed a limestone plug out of a side tunnel on the Cracked Road. On the third landing below the breach, two lamps hang above the floodline. Someone is calling for help. Farther in, a bronze bell hangs beside a passage into the dark.

Iven, a road warden, and Nella, a surveyor, are trapped on the inspection shelf. A Scrip Watcher and a Flat Bug are investigating from below. The Watcher will run for the bell when it spots the intruders. The characters can rescue the stranded pair, learn where the new passage leads, and stop the signal.

Iven heard the same bell ring just before cart traffic vanished last week. Nella has copied old survey marks from the exposed wall. The marks show a haulage passage running beneath the road's tollhouse, with a branch that the tollkeepers have scratched off their own map.

## The rescue

Run the rescue as a [staged challenge](skill-challenges-playtest.md) with both characters. In Foundry, open **Table Board → Staged challenges**, choose **The Third Landing • Rescue**, select **Start prepared challenge**, select the party and click **Begin challenge**. The party can fail two checks. A third failure ends the rescue, because the rising water cuts off the inspection stair.

Each stage draws a card from its opposition deck. The card lists the approaches that work and their difficulties, and any other approach needs a Critical. Use the card's hint and this table to tell the players which approaches the scene supports.

| Stage | Deck | Clues to give |
|---|---|---|
| Locate the inspection stair | Hazard | The water has risen past the older brace marks. Wits or Lore reads the flood marks. Might or Agility gets through the water. |
| Rig the line | Delicacy | The anchor ring is slick and half rusted through. Agility or Might sets and holds the line. Wits or Lore finds a sound fixing. |
| Persuade Iven to open the service hatch | Distrust | Iven fears another collapse under loaded wagons. Presence or Wits wins him over. An offer to shore up the breach or close the lane to traffic earns advantage if it answers that fear. |
| Bring both survivors across | Hazard | Nella will not leave her survey copies behind. Might or Agility carries a person across. Wits or Lore picks the safe moment. |

If a check falls short by 1 or 2, the lead can spend a token for +2 and take a Partial. Give a consequence for every Partial, or use **Draw Twist** from the Table Board.

On a win, including one built from Partials, Iven and Nella reach the road. Iven points out the service hatch, so one character may start the bell scene on the ledge at **G2**. Consequences from Partials still apply. If the rescue fails, the stair collapses after the pair retreat into a dry niche. Start both characters at the breach. They can come back with a rope after dealing with the bell. The rescue is one of the three encounters in `npm run staged-balance`.

## The bell

Draw this grid with one character per square. In Foundry, use a square grid with Equidistant diagonals. Use the existing difficult ground and elevation rules.

```text
   ABCDEFGHIJKLMN
1  ##############
2  ###..LX..P..##
3  .A.S.F..=....!
4  ..B...##...###
5  ##############
```

`#` wall · `.` normal floor · `L` high ground at F2 · `X` high ground and hatch at G2 · `P` brake pin at J2 · `=` difficult rubble at I3 · `!` bell at N3. The characters start at **A** B3 and **B** C4. The **S** Scrip Watcher starts at D3. The **F** Flat Bug starts at F3. Use their stock creature entries. The ledge on row 2 is the firing line and bypass. A taut rope runs from the bell to the brake pin. From the breach, the characters can see both ends.

1. **Show the threat.** The Watcher checks the bell and turns east. The Flat Bug lowers its shell across the passage. Tell the players that the bell calls a patrol, that the brake pin can jam it, and that the Bug will make for the bell if the Watcher falls. With an open route and a Move each turn, the Watcher can ring on its second turn. The Bug needs three Moves from F3.
2. **Run the race.** The Watcher heads for the bell on its intent's Move steps. The Flat Bug follows its usual intent until the Watcher drops, then uses its first available Move step to take over. A runner at M3 rings on its turn if it can still act after arrival reactions and traps. Immobilizing it before M3 buys time. In Foundry, the GM moves the runners and the scene records **Rung** when the current runner qualifies. To jam the mechanism, stage a Use half, move into reach if needed, and click **Use Patrol bell** beside **Play**. It spends the normal card and Stamina and marks the bell **Jammed** for the whole table.
3. **Carry the outcome forward.** Jamming the mechanism or dropping both creatures stops the signal. Beyond the bell, fresh wheel ruts turn into the erased branch. A broken toll seal lies in the lower rut. If the bell rings, a patrol claims the far junction, and the characters can only see the ruts from the landing. End the test at the bell outcome or when the players withdraw.

The players can race along the ledge, line up a ranged shot, or control the main passage. A Snare Line catches the first figure to enter on a failed trap save. In Foundry, stop on the first trap square to resolve the save before continuing the move. Choose the trap's facing before committing the Use. [Ground rules](../rules/core-rules.md#forced-movement) · [Trap equipment](../rules/equipment.md)

## Pair tactics on the same map

Give either duo a single **Snare Line** and let the players choose who carries it. For the first comparison, put the setup character at B3 and the payoff character at C4. The setup character goes first, followed by the payoff character, the Watcher, and the Flat Bug. Keep that order for the comparison. Use a Move intent such as **Close In** every round for the active runner. The other creature draws its intent normally. For the replay, start with rested characters and fresh equipment, shuffle and draw initiative normally, and use the hatch if the rescue opened it.

| Duo | Setup and payoff |
|---|---|
| **Faith and Strength** | Faith prepares **Name the Guilty** and plays **Open the Book** with a free hand. Use the 12-card Caster deck below. Strength equips a Longsword and replaces one **Strike** in the 16-card Warrior starter with **Follow the Verdict**. The Watcher starts adjacent to Strength, who can Strike with advantage while it is Judged. |
| **Mind and Shade** | Mind uses the Caster starter, prepares **The Mark of Things to Come**, and plays **Open the Book** with a free hand to Mark an enemy and Read 1 from its Fate deck. Shade equips a Shortbow and replaces one **Knife Work** in the 16-card Shade starter with **Take the Shot**, a ranged Strike +1 with advantage against Marked. Include a second **Knife Work** in Shade's comparison hand. Its Move 1 half lets Shade step back to B4 before shooting. From C4, the adjacent Watcher imposes disadvantage on the shot. |

For Faith, set aside both **The Sharp Word** cards, **The Long Word**, and one **Hand and Word** from the Caster starter to meet the Eternal God's 12-card cap. Keep at least one Use half in play for the clapper.

| Character | Five-card comparison hand |
|---|---|
| Faith or Mind | Open the Book, Back Away ×2, The Second Breath, Wand Work |
| Strength | Follow the Verdict, Strike, Advance ×2, Second Wind |
| Shade | Take the Shot, Knife Work, Quick Step ×2, Bind the Wound |

For the **covering** trial, Mind starts at H2, Shade at D2, and the Watcher at H3. Mind
Marks the Watcher with **The Mark of Things to Come**. Shade uses **Covering Shot** from D2
before the Watcher moves. On a hit, Mind can immediately take the granted Move 1 to I2.
Mind's player moves their own token. On Mind's next turn, **Wand Work** can jam the brake via
**Use Patrol bell**. The granted step costs Mind no card or Stamina.

On a miss, or if the Watcher leaves H3 before Shade fires, Mind can use a movement half to reach
I2 and a separate Use half to jam. Record which half the free square freed up and whether Shade
would have preferred the extra damage or advantage of **Take the Shot**.

The [Foundry trial setup](#foundry-setup) deals these hands into the characters' personal stacks when `fixedHand` is `true`.

Let each pair decide who runs for the pin and who deals with the creatures. The payoff character can spend Move 3 and Move 1 to go from C4 via D4, E3 and F2 to G2. On their second turn, another Move 3 can get them beside the brake at I2, leaving their Use secondary available. The caster can take the same approach from B3 via C3 and D2 to F2, then head to I2 on their second turn. Either route depends on the ledge staying open. Starting at the hatch puts a character two squares from I2, so the rescue can buy them a first-turn jam.

For a separate control trial, replace one **Heavy Swing** with **Shield Bash** in the Warrior deck and deal it in place of **Strike**. Start Faith at C4 and Strength at D2. Faith can use **Wand Work** to set the Snare Line facing east across D4–F4. Strength targets the Watcher and plays Shield Bash as the primary. A hit pushes it from D3 into the line at D4 without dealing damage. The wall at D5 stops the push. See whether the trap buys the partner time to reach the pin.

For a follow-up to the control trial, swap **Pull Them Down** for **Follow the Verdict**. Use its secondary Strike −1 if the target is still Grappled or Prone when that half resolves. If the trap save succeeds, use another secondary. Move into reach and use another weapon if the primary already used the first one.

For the **fire** trial, Mind starts at B4 facing east and Strength starts at D2. Mind uses **Wand Work**
to throw the **Striker Pot** onto D4. Strength uses **Shield Bash** on the Watcher at D3. A hit
shoves it into D4, where the wall stops it and the pot bursts across C3–E5. Both starting squares
are outside the blast. Keep them clear of that area until the pot goes off. The fire burns for two
rounds, so running around it and crossing it are different choices.

The stock Watcher can die to the burst. To demonstrate both fire follow-ups, give it 6 Health
before the fight and keep Mind in range. While the Watcher is still Burning, choose
**Scorch** for Burning 2 or **Smoke in the Lungs** to try to deny its secondary at Might 7.
Replay with the other payoff and see which one buys more time to jam the bell. If the Watcher dies
to the pot, the Flat Bug can still make the run.

The **steam** trial uses the same starting squares and Striker Pot. Mind prepares **Scorch** and
**Steam Veil**. To try the defensive payoff, have Strength leave the burning ground after catching
fire. Mind casts Steam Veil on Strength within 3 squares. Wet cancels Burning, and the square
provides cover until Mind's next turn. To try the same spell on an enemy, use a Watcher that
survives the burst or apply Scorch first. The steam remains in the square, so the enemy can use
that cover while it holds the position. Compare that benefit with letting Burning tick.

For the **guard** trial, Strength replaces two **Strike** cards with **Follow the Verdict** and **Take the Blow**. For a fixed-hand demonstration, move Faith to C3, set Faith to 2 Health, keep Strength at C4, and give the Watcher a Strike against Faith before it runs for the bell. Faith can Judge the Watcher. Strength can leave **Take the Blow** upright to catch a hit that would drop the adjacent ally. A Judged attacker deals 1 less damage to the guard after armor and Block. Replay with a shuffled hand and both characters at full Health to see how often the choice arises during the bell race.

For the **steady** trial, Faith starts within reach of the brake at I2 and Strength starts at H2.
Have the GM apply **Dazed (1)** to Faith before Strength acts. Strength targets Faith and plays the
secondary of **Steady Your Partner**, spending one round of Dazed. On Faith's turn, stage the Use
secondary of **The Second Breath** and click **Use Patrol bell** to jam it. This frees Faith's
primary for another action. Faith can also spend **Wand Work** as their primary Use if the support
card has not come up in a shuffled hand.

### Support at the brake pin

The **support** trial puts Shade at **H2** with a **Smoke Bomb** on their belt and Strength
adjacent at **H3** with room to take it. Use the initiative order **Shade, Strength, Scrip Watcher,
Flat Bug**. The Watcher starts at D3 as usual and makes for the bell.

1. **Shade hands over the kit.** Target Strength and stage **Pass the Kit** as the secondary.
   **Quick Step** can fill the primary while Shade stays at H2. Strength receives the Smoke Bomb
   on their belt.
2. **Strength gives Shade the step.** Target Shade. Stage **Quick Hands** as the primary and
   **Get Them Clear** as the secondary. The bomb makes **Strength** Invisible (1), and Shade
   takes the granted **Move 1** from H2 to I2 by moving their own token. For the fixed
   demonstration, bring the Watcher to G2 on its first turn. From there it can still reach the
   bell on its second turn if the route stays open.
3. **Shade jams the bell.** On round two, stage **Bind the Wound** as the Use secondary and click
   **Use Patrol bell**. The granted step lets Shade spend the primary on something else while
   keeping the Use half for the brake.

For the shuffled replay, try spending Shade's own Move if the support card is missing. Compare
who gets the Smoke Bomb, who keeps a primary for another action, and whether the bell is stopped
before the Watcher's second turn. If the Watcher ends a move adjacent to Shade, an armed
**Sidestep** may move Shade out of reach of the brake.

### Watch the marked runner

The **overwatch** trial starts Strength at **G2** with the **Marked Arrowhead** and Shade at
**H2**, facing east with a Shortbow. The Scrip Watcher starts below the ledge at **G3** and the
Flat Bug starts at **K4**. Set initiative to **Strength, Shade, Flat Bug, Scrip Watcher**.

1. **Mark the Watcher.** From Strength's Items tray, target the Scrip Watcher and **Drain**
   the equipped Marked Arrowhead. Applying **Marked (1)** costs no card half or Stamina.
2. **Let the decoy through.** Keep Shade's **Watch the Mark** upright. If Shade played both
   halves and the tray turned the hand sideways, turn **Watch the Mark** upright again.
   Move the unmarked Flat Bug via K3 to **L2** on its turn. The Bug enters the watched
   ground and the card stays armed.
3. **Stop the runner at the signal.** Move the Watcher along row 3 to **M3**. The rubble
   at I3 brings the six-square route to seven Move. When it enters the lane, the Shortbow
   automatically deals 2 damage to the stock Watcher before it rings. The shot spends the
   card and 1 Stamina.
4. **Beat the backup.** The Flat Bug is still alive and can take over on its next turn.
   Have one character reach the brake access and spend a Use half to jam the bell first.

For a fixed comparison, select `overwatch-ordinary`. It swaps **Watch the Mark** for
**At Full Draw**. Keep the same initiative and movement, and still mark the Watcher.
Let both enemies run before anyone jams the brake.

| Trial | Flat Bug enters at L2 | Scrip Watcher reaches M3 |
|---|---|---|
| `overwatch` | The shot stays armed | Shade drops the Watcher before it rings |
| `overwatch-ordinary` | Shade spends the shot and deals 1 damage after armour | The Watcher reaches the signal unharmed and rings |

Both shots cost one card and 1 Stamina. On a free replay, check whether the ordinary shot
is worth arming when the Bug arrives first, or whether the pair should race for the brake.

Record one row for each opportunity and compare each pair's results with a shuffled run on the same map where they play their best ordinary actions.
When comparing damage and control, try a foe with armor, a foe using Block, and a runner near the brake pin. A combo can save the attempt by stopping movement even when it deals little damage.

| Record | What to note |
|---|---|
| Available | Round, target, setup and payoff available in time, and whether both characters could reach the target or ally |
| Chosen | Which halves or reaction the pair used, and which movement, defence, attack, or card in hand they gave up |
| Changed the outcome | Extra damage that dropped an enemy, a harder save that stopped a runner, or a redirected hit that kept an ally standing |
| Outcome | Signal stopped or rung, round, and who reached the clapper |
| Fallback | What each player did on a turn when their named piece was unavailable |
| Cost | Stamina before ending combat, plus consumables and any injury |

### Shuffled hand benchmark

These are exact draw odds for the [built-in trial decks](cardrpg/module/third-landing.mjs).
The first column checks both five-card opening hands. The second checks the first seven cards
seen by each player, as when both refill after playing two halves and spending no reactions.
It assumes players can keep a needed card. A spell setup counts a Cast that needs neither an
arcane item nor Strain, and Snare Line counts either Use half. The odds measure card access before
initiative, positioning, enemy saves, and reaction triggers.

| Trial requirement | Opening hands | First seven cards each |
|---|---:|---:|
| Cast **Name the Guilty** and draw **Follow the Verdict** | 30.4% | 43.7% |
| Cast **The Mark of Things to Come** and draw the preset's shot (**Take the Shot** or **Covering Shot**) | 29.4% | 43.3% |
| Cast **Name the Guilty** and draw **Take the Blow** | 30.4% | 43.7% |
| Cast **Name the Guilty** and draw either Judged payoff in the guard trial | 52.7% | 69.9% |
| Cast **Name the Guilty** and draw both Judged payoffs in the guard trial | 8.1% | 17.5% |
| Draw a Use for **Snare Line** and draw **Shield Bash** | 21.3% | 37.1% |
| Draw a Use for **Striker Pot** and draw **Shield Bash** | 21.3% | 37.1% |
| Draw **Pass the Kit** for Shade and both **Quick Hands** and **Get Them Clear** for Strength | 2.6% | 7.7% |
| Draw **Watch the Mark** for Shade, with the Marked Arrowhead already equipped by Strength | 31.3% | 43.8% |

On the ledge route from B3, a caster who intends to jam the bell on turn two needs to move at least
four squares in the first turn and then Move 3 and Use on the second. **Step and Word** plus
**Back Away** lets the caster make that first move while casting. The chance of opening with this
hand and the partner's named offensive payoff is **8.0%** for Faith–Strength and **4.7%** for
Mind–Shade. A caster who spends the primary on setup may need their partner to take the pin or
another way to delay the runner.

Use the **2-Health, 0-armor Watcher** as the damage benchmark. With a fresh Fate deck and no
Block or other modifiers, a plain Longsword Strike drops it **90%** of the time and a Judged
**Follow the Verdict** drops it **99.5%**. **Take the Shot** also goes from **90%** to **99.5%** from
a clear square when the Watcher is Marked. If an enemy stays adjacent to the archer, the Mark
cancels the disadvantage instead and the marked shot drops the Watcher **90%** of the time.
These are odds for a single attack. The Flat Bug can still take over the run.

In the replay, check whether securing that extra chance was worth the caster's primary. Record
whether the Judged reduction from **Take the Blow** prevents a Wound or keeps the guard standing,
and whether the snare buys a round at the bell.

### Read the Save

In the **read-save** trial, Mind starts at G2, Shade at H2, and the Watcher at E3. The trial's
Watcher has 8 Health so it can keep running after an ordinary hit. Start combat with Mind
first, then Shade, the Watcher, and the Flat Bug. Shade's fixed hand contains **Pin the Shadow**,
**Take the Shot**, **Quick Step** twice, and **Bind the Wound**.

1. Mind plays **Open the Book** to cast **The Mark of Things to Come** on the Watcher.
   The spell applies Marked and lets Mind privately see the top of the Watcher's Fate deck.
   If the GM resolves the plays from the character trays, relay the card privately to Mind.
   Mind can share the result with Shade before the Watcher draws.
2. With a weak card showing, try **Pin the Shadow**. On a Marked target the save is
   Hard (Agility 7). The Watcher has Agility 3, so **−2** fails and applies Slowed for
   one round. **±0** gives a Partial and leaves it Marked. **+2** succeeds. These
   examples assume a single Fate draw and no reaction.
3. With a strong card showing, use **Take the Shot** for advantage against the Marked
   Watcher, or go straight for the brake. To jam the bell this turn, stage **Quick Step**'s
   Move primary and **Bind the Wound**'s Use secondary, move Shade from H2 to I2, then click
   **Use Patrol bell**. With either shot, Shade can use a separate Move secondary to set up
   a later jam.

The read leaves the deck in order. Another draw or a reshuffle can make the read stale.
Use **Close In** for the Watcher's opening intent and compare how far it gets after each
shot. Fate follows its usual draw order in the fixed-hand trial. Use `fixedHand: false` to
replay with shuffled action hands.

To try **Trade Places** on this layout, give Mind the spell and enough slots to prepare it.
From G2, the GM can cast from Mind's tray to swap with a willing Shade at H2 or contest the
Watcher's position at E3. Marking the Watcher first raises its Might save from 5 to 7.
Both figures arrive together, so place a Snare Line at an arrival square if you want to test
the landing. Remove the spell's Wild manually when the caster sleeps.

## Foundry setup

The quickest way is the **The Third Landing** macro in the system's **Macros** compendium. As GM, import it to the hotbar or run it straight from the compendium. It opens a dialog with two options. You can build two trial characters, choosing the trial and the setup and payoff players. Or you can place characters already in the world. Either way it builds the map and opens it for you alone. Leave both players as **Nobody** for a GM dry run. Errors appear as a notification and leave nothing half-built.

The scripts below do the same thing by hand.

Run the trial macro as GM. It creates fresh characters with their personal stacks, paired loadouts, and a new scene with the runners and bell ready. Activate the scene when the players are ready to enter. If you also run the rescue, build the world content first using the [manual test plan](manual-test-plan.md#setting-up). The rescue then appears under **Table Board → Staged challenges**.

```js
const scene = await game.cardrpg.buildThirdLandingTrial({
  trial: "faith-strength",
  players: [game.users.getName("Setup player"), game.users.getName("Payoff player")],
  fixedHand: false
});
await scene.view();
```

Use the two account names in setup and payoff order. Omit `players` for a GM-only dry run. Choose `faith-strength`, `mind-shade`, `read-save`, `control`, `guard`, `fire`, `covering`, `steam`, `steady`, `support`, `overwatch`, or `overwatch-ordinary`. Set `fixedHand` to `true` for a demonstration with the prepared hand. The caster carries a Striker Pot in the fire and steam trials and a Snare Line in the other caster trials. Pass the Shade player first in `support` and the Strength player first in either Overwatch trial. If the rescue opened the hatch, use the starting positions listed for your trial or place a character at G2 for a free-placement run.

<details>
<summary>Build the map using characters you already prepared</summary>

```js
const scene = await game.cardrpg.buildThirdLanding({
  characters: [game.actors.getName("Setup character"), game.actors.getName("Payoff character")],
  control: false
});
await scene.view();
```

Use the two prepared actors' names. Set `control` to `true` for the Shield Bash and Snare Line trial, or omit `characters` to place the party yourself. The macro creates a new open tactical map with the walls, ledge, rubble, starting markers, stock creature tokens, and bell. Equidistant diagonals come from the world's Foundry settings. If the rescue opened the hatch, place the chosen character at G2 when the party enters.

</details>

<details>
<summary>Configure or reset the bell on an existing scene</summary>

For a hand-drawn map or replacement runner tokens, put the Watcher at D3 and the Flat Bug at F3 before running this script.

```js
const scene = canvas.scene;
if (!game.user.isGM || !scene || canvas.grid.isGridless) {
  throw new Error("Open the gridded encounter scene as GM.");
}
const existing = scene.regions.find(r => r.getFlag("cardrpg", "thirdLandingBell"));

const { sceneX, sceneY } = canvas.dimensions; // Map square A1 is at the scene's top-left corner.
const width = canvas.grid.size;
const squareAt = square => ({
  x: sceneX + (square.charCodeAt(0) - 65) * width,
  y: sceneY + (Number(square[1]) - 1) * width
});
function runnerAt(kind, square) {
  const { x, y } = squareAt(square);
  const token = scene.tokens.find(t => t.actor?.system.kind === kind && t.x === x && t.y === y);
  if (!token) throw new Error(`Place the ${kind} token at ${square} and run setup again.`);
  return token.id;
}
const tokens = [runnerAt("scrip-watcher", "D3"), runnerAt("flat-bug", "F3")];
const shapes = ["I2", "J2", "K2", "I3", "J3", "K3", "M3"].map(square => ({
  type: "rectangle", ...squareAt(square), width, height: width
}));
const bell = existing ?? (await scene.createEmbeddedDocuments("Region", [{
  name: "Patrol bell", shapes, flags: { cardrpg: { thirdLandingBell: true } }
}]))[0];
const configured = await game.cardrpg.sceneUse.configure(bell, {
  used: "Jammed", closed: "Rung", runner: { tokens, square: squareAt("M3") }
});
if (!configured) ui.notifications.info("This bell already has an outcome. Reset it before the next run.");
```

Use the following GM override if the fiction calls for a signal outside the runner's turn. A jammed bell stays jammed.

```js
const bell = canvas.scene.regions.find(r => r.getFlag("cardrpg", "thirdLandingBell"));
if (bell) await game.cardrpg.sceneUse.close(bell);
```

For a replay, find the bell the same way and call `await game.cardrpg.sceneUse.reset(bell)` before placing the characters. Run setup again if you replace a runner token or upgrade an older setup that used manual ringing.

</details>
