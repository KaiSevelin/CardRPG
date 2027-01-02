# Art list

**1035 pieces**, of which **1035** are drawn and **0** still to shoot. Generated from the game's own content by `test/art-list.mjs` — regenerate it rather than editing it, or it will disagree with the game the first time somebody adds a card. **Drawn means the file is on the disk**, not that the game knows where it would go: every piece in content knows that, so the older count was always the total.

## What to supply

| | |
|---|---|
| Ratio | **2:3** |
| Size | **640 × 960** (2×, for a 150px card on a retina display) |
| Format | **`.webp` at quality 80**, and nothing else: the generated original is transcoded and dropped. No transparency needed: the art is a full bleed |
| Crop | **Cover, never letterbox.** Art is supplied at the card's own ratio, so a crop is a rounding error |
| Safe area | Keep the subject off the **top 17%** and **bottom 32%**: the name sits on one and the halves on the other |

**Nothing is cropped.** The card is 2:3 as well, so art supplied at 2:3 fills it exactly. A file at some other shape still works &mdash; it is cover-cropped rather than letterboxed &mdash; but it will lose whichever dimension is long, so compose at 2:3 and nothing is lost.

**The art goes behind the face, not instead of it.** A face is rendered from data so that a condition can switch an individual icon off at runtime, so every card still draws its own name, halves and reaction row over the picture. A wash of the paper colour at 60% sits between the two, so **count on four tenths of what you draw reaching the eye** and compose for a subject that survives it: a drawing that depends on fine low-contrast detail will not. That is also why there is no deadline: a card with no art looks exactly as it did before there were pictures, and the catalogue improves one file at a time.

**Where files go.** Anywhere in the world's files; the path is what matters. The suggested paths below keep a group together, and `cardrpg/art/` is as good a root as any:

```
cardrpg/art/cards/starter/strike.webp
cardrpg/art/signatures/shade/the-opening.webp
```

**How a path reaches the game.** Add `art: "..."` to the piece's definition in `module/content.mjs`. No schema change is needed, because Foundry already has a slot for every one of these and this system used none of them: **a Card face's `img`** for a card, **an Item's `img`** for an item, feature, weapon or piece of gear, and **an Actor's `img` plus its prototype token's texture** for a creature — one file in those last two, which is why a creature is one piece and not two.

> **This was true of cards and false of everything else until today.** An item's `art` fell into the rest of its definition and settled in `system.art`, which nothing reads, so 176 of the pieces in this brief had a path in content that no document ever wore. The levelling graph reads `art` straight out of content and draws it on a node, which is why a feature's picture appeared there and nowhere else, and why nobody noticed.

Anything under `icons/svg/` is ignored on purpose: that is Foundry's own placeholder set, and a generic bag icon stretched across a card is worse than no art at all.

## What to supply — tokens

**A token is a different shape from a card**, and the groups below marked *token* follow this table instead of the one above. A card is a landscape you look at; a token is a creature seen from the table, sitting on a square of map with other tokens beside it.

| | |
|---|---|
| Ratio | **1:1** |
| Size | **512 × 512** |
| Format | **`.webp` at quality 80**, and **transparency is required**: a token sits on the map, not in a frame, so a background is a square of the wrong colour around the creature |
| Framing | **The creature fills the square**, head to foot or nose to tail. Nothing is printed over a token, so there is no safe area — but Foundry draws a health bar under it and a nameplate below that, and both sit outside the image |
| Facing | **Top-down or three-quarter, consistently.** Whichever the table picks, every creature wants to match: one top-down dragon among forty portraits reads as a mistake |

**One picture, both slots.** Foundry keeps a portrait on the actor and a token on the map, and a creature wants the same file in each — the same argument a deck back makes. A separate portrait is a field to add the day somebody wants one, not a field to leave empty until then.

## What does not need art

- **Wounds and Taint.** Two faces, fixed, and both are meant to read as damage rather than as content. One picture each at most.
- **The levelling graph's nodes.** A node wears the art of what it hands over, so drawing a Signature draws its node too. Nothing needs art of its own.
- **The 0 tagged creatures.** Elves, trolls, dragons and the rest are in the content as a name and a list of capabilities, with no numbers and no actor — so there is nothing yet for a picture to be of. They arrive in the brief when they arrive in the game.

## Deck backs — draw these first

**A back is one picture per deck, not one per card**, and it does one job: it says which deck a face-down card came from. 11 pictures against 1024 faces — and these are what a table looks at all evening, since a deck is face down from the first second of play.

**11 pieces**, 11 wired up. Same 2:3 and 640 × 960 as a face, and **no safe area**: nothing is printed over a back, so the whole card is yours.

| | Deck | What it is for | File |
|---|---|---|---|
| ✓ | **The action deck** | Face down in front of every player, all game. Cards from the common pool and all four Ways mix in one deck, so this is NOT a Way's back -- the deck is yours, not Shade's. | `backs/action.webp` |
| ✓ | **The Fate deck** | The back players see most: it is shuffled and face down by design, and that is what makes a thin deck a risk rather than a lookup. Twenty cards, drawn from constantly. | `backs/fate.webp` |
| ✓ | **The ritual twist deck** | Drawn when a ritual goes wrong, and a ritual is days of work on something that does not want to be undone. Where the twist back is a fork branching outward, this is a line that has been drawn back on itself: a single stroke that leaves the bottom edge, rises, and returns to the same edge a little to one side -- a loop that does not close, with open paper inside it and around it. The subject is that it comes BACK. No knot, no spiral, no star, no candle, no circle of runes and nothing that could be read as a summoning diagram; the price of a ritual is never a monster arriving. One stroke, and the gap where it fails to close is the whole of it. | `backs/ritual.webp` |
| ✓ | **The approach deck** | What you do when you are NOT fighting: climbing, listening, lifting, picking a lock, talking someone round. **No weapon of any kind on this one** -- no blade, no point, no hilt, no arrowhead. A hand, a key, an eye, a knot, a lens: the tools of a scene. It has to read as clearly NOT the action deck at a glance, since both are face down in front of the same player. | `backs/skill.webp` |
| ✓ | **The item deck** | Your gear, face down. **A strap through a plain square buckle, seen flat and from the front**, the tongue centred and the strap running off both top and bottom edges. A buckle is the one thing every carried object in this game has in common and it is bilaterally symmetrical by construction. **No weapon, no blade, no pack, no pile of loot** -- one fastening, drawn large, with bare paper either side of it. | `backs/item.webp` |
| ✓ | **The feature deck** | What is permanently true about you. **A keystone at the top of a shallow arch**: the wedge-shaped stone dead centre, two or three voussoirs falling away to left and right, and nothing above it. A feature is always on and load-bearing, and a keystone is the stone that holds the rest up while doing nothing at all. **Not a laurel, not a crest, not a shield shape** -- masonry, with the joints drawn. | `backs/feature.webp` |
| ✓ | **The condition deck** | What has been put on you, and what will wear off. **A plain open iron band -- a collar or a manacle -- hinged at the bottom centre and standing open**, the two halves rising symmetrically and not quite meeting at the top. Open, because a condition ends. **No chain, no lock, no key, no wrist and no neck in it** -- the band alone, and the gap at the top is the subject. | `backs/condition.webp` |
| ✓ | **The spell deck** | A caster's book, and the few pages of it ready today. **A closed book seen square from the fore-edge, spine away, so the picture is the page block itself** -- the stacked edges of the leaves drawn as fine horizontal lines, with three ribbon markers hanging from the middle of the block, the centre one longest. Symmetrical about the middle ribbon. **No cover decoration, no clasp, no strap, no buckle** (that is the item deck's device), and **no star, no pentagram, no rune, no candle and no hand** -- paper, thread and nothing else, with bare paper either side of the block. | `backs/spell.webp` |
| ✓ | **The twist deck** | The GM's deck, and the only one on their side of the table. Drawn when something goes partly wrong, so the back is a promise of a complication rather than a threat: **a fork** -- one line arriving and leaving as two, mirrored left to right, with open paper around it. No knot, no spiral, no coil: nothing that fills its own space or turns rather than mirrors. Not a weapon and not a monster -- the price of a Partial is never an attack. | `backs/twist.webp` |
| ✓ | **The Wild Magic deck** | Drawn only when a Wild comes out of a Fate deck, so its back is a promise that something strange is about to happen. | `backs/wild.webp` |
| ✓ | **Intent, any creature** | The back on every creature's intent deck in the game. A face-down intent says *this thing is about to act*, and which thing it is is already on the table in front of you -- so the back carries the threat rather than the species. | `backs/npc.webp` |

**Wound and Taint have no back of their own, deliberately.** Both go *into* the action deck, and a Wound you could see coming would not be a Wound — they wear the action back like everything else in there, which is the whole threat.

**Hands, discards and Spent piles have no back either.** A hand is face up to its owner and a discard is face up to the table, so a back on one would be art nobody ever sees.

**One intent back serves all 119 creatures**, and no kind has one of its own. The argument for a goblin back — that a goblin's intents should be recognisable across the table as a goblin's — is a good one, and it loses to arithmetic. **Every creature in the roster is its own kind**, variants included: a Goblin Warrior is not a goblin as far as this lookup is concerned. So a back per kind is 119 pieces of art, bought to tell a player which creature a deck sitting in front of that creature belongs to. The builder still asks for a kind's own back before falling back to the common one, so a future exception costs one entry and no code.

## The starter Warrior's deck

What a first session plays with. Draw these first: ten cards is a playable game.

**10 pieces**, 10 wired up. Suggested path: `cardrpg/art/cards/starter/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Advance** | Move 3 · / Move 2 | `cards/starter/advance.webp` |
| ✓ | **Draw Steel** | Strike · / Ready | `cards/starter/draw-steel.webp` |
| ✓ | **Heavy Swing** | Strike +1 ignores 2 armour · / Move 1 | `cards/starter/heavy-swing.webp` |
| ✓ | **Lunge** | Move 2, Strike · / Move 1 | `cards/starter/lunge.webp` |
| ✓ | **Quick Hands** | Use · / Ready | `cards/starter/quick-hands.webp` |
| ✓ | **Second Wind** | Heal 2 · / Use | `cards/starter/second-wind.webp` |
| ✓ | **Shield Up** | Defend · / Move 1 | `cards/starter/shield-up.webp` |
| ✓ | **Strike** | Strike · / Move 1 | `cards/starter/strike.webp` |
| ✓ | **Taunt** | range 3 Compelled (1) · / Move 1 | `cards/starter/taunt.webp` |
| ✓ | **Weapon Swap** | Ready · / Strike -1 | `cards/starter/weapon-swap.webp` |

## The starter Shade's deck

The other half of a first session, and the half that was on no shelf at all until a reader noticed ten blank rows in the handbook. Same brief as the Warrior's: ten cards, and the pair of them is a playable game for two people.

**10 pieces**, 10 wired up. Suggested path: `cardrpg/art/cards/shade-starter/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Bind the Wound** | Heal 2 · / Use | `cards/shade-starter/bind-the-wound.webp` |
| ✓ | **Draw the Knife** | Strike · / Ready | `cards/shade-starter/draw-the-knife.webp` |
| ✓ | **Jeer** | range 3 Dazed (1) · / Move 1 | `cards/shade-starter/jeer.webp` |
| ✓ | **Knife Work** | Strike · / Move 1 | `cards/shade-starter/knife-work.webp` |
| ✓ | **Off Hand** | Ready · / Strike -1 | `cards/shade-starter/off-hand.webp` |
| ✓ | **Open Vein** | Strike +1 · / Move 1 | `cards/shade-starter/open-vein.webp` |
| ✓ | **Palm It** | Use · / Ready | `cards/shade-starter/palm-it.webp` |
| ✓ | **Quick Step** | Move 3 · / Move 2 | `cards/shade-starter/quick-step.webp` |
| ✓ | **Shed the Blow** | Block 2 · / Move 2 | `cards/shade-starter/shed-the-blow.webp` |
| ✓ | **Slip In** | Move 2, Strike · / Move 1 | `cards/shade-starter/slip-in.webp` |

## The starter caster's deck

The third half of a first session: a wand, a book and a word said under pressure. Same brief as the other two starters. Ten cards, and **much of the deck still plays when the caster is Silenced**, so many of these pictures are of the hands and feet rather than the mouth.

**10 pieces**, 10 wired up. Suggested path: `cardrpg/art/cards/caster-starter/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Back Away** | Move 3 · / Move 2 | `cards/caster-starter/back-away.webp` |
| ✓ | **Hand and Word** | Cast · / Ready the wand out, or away so both hands are free | `cards/caster-starter/hand-and-word.webp` |
| ✓ | **Open the Book** | Cast · / Move 1 | `cards/caster-starter/open-the-book.webp` |
| ✓ | **Step and Word** | Move 2, Cast · / Move 1 | `cards/caster-starter/step-and-word.webp` |
| ✓ | **The Crooked Word** | range 3 Off Balance (1) · / Ready | `cards/caster-starter/the-crooked-word.webp` |
| ✓ | **The Long Word** | Cast +2 · / Move 1 | `cards/caster-starter/the-long-word.webp` |
| ✓ | **The Second Breath** | Heal 2 · / Use | `cards/caster-starter/the-second-breath.webp` |
| ✓ | **The Sharp Word** | Cast +1 · / Move 1 | `cards/caster-starter/the-sharp-word.webp` |
| ✓ | **Turn the Blow** | Block 2 · / Move 1 | `cards/caster-starter/turn-the-blow.webp` |
| ✓ | **Wand Work** | Use · / Ready | `cards/caster-starter/wand-work.webp` |

## The common pool

Six cards every Way draws on, so each one is seen by every character in the game.

**9 pieces**, 9 wired up. Suggested path: `cardrpg/art/cards/common/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Blade and Word** | Strike · / Cast -1 · The blade in one hand and the words in the other. The hand that gestures must be empty. | `cards/common/blade-and-word.webp` |
| ✓ | **Both Hands** | Ready, Strike · / Ready | `cards/common/both-hands.webp` |
| ✓ | **Dig In** | Heal 2 · / Move 1 | `cards/common/dig-in.webp` |
| ✓ | **Follow the Verdict** | Strike · / Move 1 | `cards/common/follow-the-verdict.webp` |
| ✓ | **Hold the Line** | Defend · / Strike -1 | `cards/common/hold-the-line.webp` |
| ✓ | **Measure** | Strike +1 ignores Block · / Move 1 | `cards/common/measure.webp` |
| ✓ | **Off-Hand Blow** | Strike · / Strike -1 | `cards/common/off-hand-blow.webp` |
| ✓ | **Press** | Strike, Move 1 · / Move 2 | `cards/common/press.webp` |
| ✓ | **Say the Words** | Cast · / Move 1 · Speech and a free hand, or the item in it. Silenced stops both. | `cards/common/say-the-words.webp` |

## NPC intent cards

Face-up on the table during a fight, which makes them the art players stare at longest. **One pool, and every creature in the world draws the subset it has earned** (core-rules 9) — so a picture here is seen behind a goblin, a troll and a dragon, and wants to be the SHAPE of the move rather than a portrait of whoever is making it. *Close In* is a thing closing in.

**56 pieces**, 56 wired up. Suggested path: `cardrpg/art/cards/npc/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Accuse** | Strike, range 6 Judged (1) · Strike, and name the target before the Church: it is Judged, hit or miss. | `cards/npc/accuse.webp` |
| ✓ | **Bear It Down** | Grappled (2) · No blow: it simply has you. Resist or be Grappled. | `cards/npc/bear-it-down.webp` |
| ✓ | **Bring It Down** | Strike ignores armour · Strike a door, a wall or a held position, ignoring its armour entirely. | `cards/npc/bring-it-down.webp` |
| ✓ | **Bull Through** | Move, Strike · Move your speed through a figure in the way, pushing it aside, then Strike. | `cards/npc/bull-through.webp` |
| ✓ | **Call More** | Something arrives at the edge of the scene. The GM says what and how much. | `cards/npc/call-more.webp` |
| ✓ | **Call the Storm** | Cast · Cast; against a Wet target, 2 more. | `cards/npc/call-the-storm.webp` |
| ✓ | **Carry** | Move · A willing ally rides: it moves with you, and may still act when you stop. | `cards/npc/carry.webp` |
| ✓ | **Carry It Off** | Move · Move your speed, take hold of a figure already down, and leave with it. The Horde eats what it wins. | `cards/npc/carry-it-off.webp` |
| ✓ | **Charge** | Move, Strike +1 · Move double your speed in a straight line, then Strike at +1. | `cards/npc/charge.webp` |
| ✓ | **Close In** | Move, Strike · Move your speed, then Strike. | `cards/npc/close-in.webp` |
| ✓ | **Close on the Mark** | Move, Strike · Move your speed and Strike; against a Marked target, with advantage. | `cards/npc/close-on-the-mark.webp` |
| ✓ | **Drag Down** | Strike Grappled (1) · Strike; on a hit the target is Grappled and goes nowhere. | `cards/npc/drag-down.webp` |
| ✓ | **Drag Under** | Strike Wet (1) · Strike; on a hit the target is Wet. A Grappled target is pulled under: +2. | `cards/npc/drag-under.webp` |
| ✓ | **Envenom** | Strike · Strike; on a hit it carries whatever you carry. | `cards/npc/envenom.webp` |
| ✓ | **Fade** | Move, Invisible (1) · Move your speed and become Invisible until the end of your next turn. | `cards/npc/fade.webp` |
| ✓ | **Feed** | Strike, Heal · Strike an adjacent figure and heal what you took out of it. | `cards/npc/feed.webp` |
| ✓ | **Find the Joint** | Strike ignores 2 armour · Strike where the harness is buckled rather than where it is thickest: ignores 2 armour. | `cards/npc/find-the-joint.webp` |
| ✓ | **Foul the Air** | No blow. Everything you can reach breathes what you breathe, and resists it or carries it. | `cards/npc/foul-the-air.webp` |
| ✓ | **Give Ground** | Move · Move your speed away from the nearest enemy. A hurt thing that can leave, does. | `cards/npc/give-ground.webp` |
| ✓ | **Go Under** | Move · Leave the map. Next round you arrive anywhere you could have walked to. | `cards/npc/go-under.webp` |
| ✓ | **Goad** | Strike · Strike, and the target gains Rage 1 in their discard. | `cards/npc/goad.webp` |
| ✓ | **Gorge** | Strike, Shake 1 · Strike, and eat what comes away: shake one condition off yourself. | `cards/npc/gorge.webp` |
| ✓ | **Hold the Line** | Defend, Block 1 area 1 · Defend, and each ally adjacent to you gains Block 1. | `cards/npc/hold-the-line.webp` |
| ✓ | **Knock It Down** | Strike Prone (1) · Strike with the whole weight of you; on a hit the target is Prone. | `cards/npc/knock-it-down.webp` |
| ✓ | **Lash Out** | Strike blast 1 · Strike every figure adjacent to you, friend or not. | `cards/npc/lash-out.webp` |
| ✓ | **Lay It On** | range 6 · No blow: what you carry, laid on one figure within 6, who saves with Presence 3 or Wits 4. | `cards/npc/lay-it-on.webp` |
| ✓ | **Lie Still** | Nothing at all, and the next Strike you make cannot be answered by a reaction. | `cards/npc/lie-still.webp` |
| ✓ | **Long Arm** | Strike · Strike at reach without closing, and stay where you are. | `cards/npc/long-arm.webp` |
| ✓ | **Loose** | Strike · Strike at your weapon's range. | `cards/npc/loose.webp` |
| ✓ | **Open the Hold** | The belly splits along the seam: whatever it was carrying is on the ground beside it, and may act this round. | `cards/npc/open-the-hold.webp` |
| ✓ | **Order** | An ally within sight acts again, or moves its speed. You do nothing yourself. | `cards/npc/order.webp` |
| ✓ | **Pick the Soft One** | Move, Strike ignores Block · Move your speed and Strike whoever is least ready for it, round the shield rather than through it: Block does not answ... | `cards/npc/pick-the-soft-one.webp` |
| ✓ | **Pile On** | Strike · Strike; against a Grappled target, +1. | `cards/npc/pile-on.webp` |
| ✓ | **Press** | Strike, Strike -1 · Strike, and Strike again at −1. Nothing clever, twice. | `cards/npc/press.webp` |
| ✓ | **Prise It Open** | Strike Exposed (1) · Get into the harness and lever. Exposed: their armour counts 0 for a turn. | `cards/npc/prise-it-open.webp` |
| ✓ | **Rattle** | Strike · Strike, and the target discards one card out of their hand — their choice. | `cards/npc/rattle.webp` |
| ✓ | **Round the Guard** | Strike ignores Block · Strike before the shield comes across. Block does not answer this. | `cards/npc/round-the-guard.webp` |
| ✓ | **Scourge the Accused** | Strike · Strike; against a Judged target, with advantage. | `cards/npc/scourge-the-accused.webp` |
| ✓ | **Set and Wait** | Defend · Defend, and keep a reaction for whoever comes. | `cards/npc/set-and-wait.webp` |
| ✓ | **Shelter** | Defend · Allies within 1 cannot be targeted at range while you stand. | `cards/npc/shelter.webp` |
| ✓ | **Single It Out** | Strike, range 6 Marked (1) · Strike, and point the target out to the rest: it is Marked, hit or miss. | `cards/npc/single-it-out.webp` |
| ✓ | **Spoil the Ground** | Ready · Nothing at anybody: one square within reach is a trap now, and stays one. | `cards/npc/spoil-the-ground.webp` |
| ✓ | **Spray** | Strike · Strike everything in the area, at range. Whatever you breathe, you breathe it on your own kind too. | `cards/npc/spray.webp` |
| ✓ | **Stoop** | Move, Strike · Arrive from above: move twice your speed, then Strike. | `cards/npc/stoop.webp` |
| ✓ | **Strike and Step** | Strike, Move · Strike, then move your speed away. | `cards/npc/strike-and-step.webp` |
| ✓ | **Strike the Sick** | Strike · Strike; against a Poisoned target, with advantage. | `cards/npc/strike-the-sick.webp` |
| ✓ | **Submerge** | Move · Go under the water. Next round you surface anywhere along it. | `cards/npc/submerge.webp` |
| ✓ | **Swarm** | Move, Strike · Move, then Strike at +1 for each ally already adjacent to your target. | `cards/npc/swarm.webp` |
| ✓ | **Take Stock** | Shake 1 · Nothing this round, and shake one condition off. | `cards/npc/take-stock.webp` |
| ✓ | **Take the Legs** | Move, Strike Off Balance (1) · Move and Strike low; on a hit the target is Off Balance. | `cards/npc/take-the-legs.webp` |
| ✓ | **The Hive Obeys** | Three allies within sight each move their speed, or one of them acts twice. She does nothing herself but decide. | `cards/npc/the-hive-obeys.webp` |
| ✓ | **Thrash** | Strike blast 1, Move · Strike every figure adjacent to you, then move your speed away from all of them. | `cards/npc/thrash.webp` |
| ✓ | **Trample** | Move, Strike · Move your speed and Strike; against a Prone target, +2. | `cards/npc/trample.webp` |
| ✓ | **Where It Is Held** | Strike ignores armour · A hand already on the strap. Armour does not apply: it is not holding anything on. | `cards/npc/where-it-is-held.webp` |
| ✓ | **Work the Weave** | Cast · Cast one from your own short list. | `cards/npc/work-the-weave.webp` |
| ✓ | **Worry It** | Strike ignores armour vs Off Balance · Tear at a target already off balance, and armour does not come into it. | `cards/npc/worry-it.webp` |

## Way of Shade — pool

The minor-node cards of a built Way.

**25 pieces**, 25 wired up. Suggested path: `cardrpg/art/cards/shade/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **At Full Draw** | Ready · / Move 1 · A bow or a crossbow. The first enemy to walk into the ground you are watching takes the shot, at the bow's own value, out to its... | `cards/shade/at-full-draw.webp` |
| ✓ | **Between the Plates** | Strike ignores armour vs Marked · / Move 1 | `cards/shade/between-the-plates.webp` |
| ✓ | **Call the Shot** | Strike · / range 99 Marked (1) · Marked on any enemy you can see, at any range. | `cards/shade/call-the-shot.webp` |
| ✓ | **Count the Odds** | Strike · / Sift 2 | `cards/shade/count-the-odds.webp` |
| ✓ | **Covering Shot** | Strike · / Move 1 | `cards/shade/covering-shot.webp` |
| ✓ | **Cut and Run** | Strike, Move 2 · / Move 1 | `cards/shade/cut-and-run.webp` |
| ✓ | **Find the Seam** | Strike -1 ignores armour · / Move 1 · Armour does not apply. A point weaker than a plain Strike. | `cards/shade/find-the-seam.webp` |
| ✓ | **Half-Hilt** | Strike ignores 2 armour · / Move 1 · Reversed grip, straight into the gap. | `cards/shade/half-hilt.webp` |
| ✓ | **Held for the Knife** | Strike · / Move 1 | `cards/shade/held-for-the-knife.webp` |
| ✓ | **Inside the Guard** | Move 2 · / Strike -2 ignores Block · Secondary only, after a Strike with the same light blade. Answers no raised shield. | `cards/shade/inside-the-guard.webp` |
| ✓ | **Light Feet** | Move 3 · / Move 2 · Ignoring difficult ground. | `cards/shade/light-feet.webp` |
| ✓ | **Mock** | range 3 Dazed (1) · / Move 1 | `cards/shade/mock.webp` |
| ✓ | **Pass the Kit** | Move 2 · / PassItem range 1 | `cards/shade/pass-the-kit.webp` |
| ✓ | **Pin the Shadow** | Strike Slowed (1) · / Move 1 | `cards/shade/pin-the-shadow.webp` |
| ✓ | **Round the Shield** | Strike -1 range 3 ignores Block · / Move 1 · A thrown knife that answers neither a raised shield nor cover. | `cards/shade/round-the-shield.webp` |
| ✓ | **Scout Ahead** | Move 3 · / Sift 3 · One card deeper than most: you looked where you were going. | `cards/shade/scout-ahead.webp` |
| ✓ | **Second Knife** | Strike range 3 · / Strike -1 | `cards/shade/second-knife.webp` |
| ✓ | **Sleight** | Use, Strike · / Ready | `cards/shade/sleight.webp` |
| ✓ | **Slip Past** | Move 2 · / Ready | `cards/shade/slip-past.webp` |
| ✓ | **Slip the Knot** | Move 2 · / Shake 1 | `cards/shade/slip-the-knot.webp` |
| ✓ | **Smoke and Go** | Invisible (1), Move 2 · / Use | `cards/shade/smoke-and-go.webp` |
| ✓ | **Take the Shot** | Strike +1 · / Move 2 | `cards/shade/take-the-shot.webp` |
| ✓ | **The Held Knife** | Ready · / Move 1 · A weapon you can throw. The first enemy to walk into the ground you are watching takes it, at the blade's own value and no furth... | `cards/shade/the-held-knife.webp` |
| ✓ | **Vanish** | Invisible (1) · / Move 2 | `cards/shade/vanish.webp` |
| ✓ | **Watch the Mark** | Ready · / Move 1 | `cards/shade/watch-the-mark.webp` |

## Way of Strength — pool

The minor-node cards of a built Way.

**24 pieces**, 24 wired up. Suggested path: `cardrpg/art/cards/strength/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Armoured Advance** | Move 3 · / Move 1 · Your armour counts +1 until your next turn. | `cards/strength/armoured-advance.webp` |
| ✓ | **Beat the Blade** | Strike Disarmed (1) · / Move 1 | `cards/strength/beat-the-blade.webp` |
| ✓ | **Call It** | Strike · / Forestall 1 · The secondary names one NPC type. | `cards/strength/call-it.webp` |
| ✓ | **Follow Through** | Move 1 · / Strike -1 · Secondary only, after a Strike: the same weapon, again. | `cards/strength/follow-through.webp` |
| ✓ | **Get Them Clear** | Defend · / Move 1 range 1 | `cards/strength/get-them-clear.webp` |
| ✓ | **Hammerblow** | Strike · / Move 1 | `cards/strength/hammerblow.webp` |
| ✓ | **Lock Shields** | Defend · / Defend, Block 1 area 1 | `cards/strength/lock-shields.webp` |
| ✓ | **Nothing Held Back** | Strike · Burn your hand but one, and that card must be played this turn. Strike +1 per card burned. | `cards/strength/nothing-held-back.webp` |
| ✓ | **Off Their Feet** | Strike · / Strike -2 Off Balance (1) · Secondary only, after a Strike: the same weapon again, and they are Off-Balance. | `cards/strength/off-their-feet.webp` |
| ✓ | **On the Rest** | Ready · / Move 1 · A firearm, levelled on its rest. The first enemy to walk into the ground you are watching takes it, armour and all, out to the b... | `cards/strength/on-the-rest.webp` |
| ✓ | **Overbear** | Grappled (2) · / Move 1 | `cards/strength/overbear.webp` |
| ✓ | **Pull Them Down** | Strike · / Strike -1 | `cards/strength/pull-them-down.webp` |
| ✓ | **Put Them Down** | Strike · / Move 1 | `cards/strength/put-them-down.webp` |
| ✓ | **Roar** | range 1 Compelled (1) · / Move 1 | `cards/strength/roar.webp` |
| ✓ | **Shatter** | Strike · / Ready | `cards/strength/shatter.webp` |
| ✓ | **Shield Bash** | Strike · / Move 1 · No damage. On contact, push 2. Use a separate Move to take the vacated square. | `cards/strength/shield-bash.webp` |
| ✓ | **Shoulder Check** | Strike · / Off Balance (1) | `cards/strength/shoulder-check.webp` |
| ✓ | **Shoulder the Load** | Move 2 · / Ready · Your load does not halve this Move. | `cards/strength/shoulder-the-load.webp` |
| ✓ | **Steady Your Partner** | Move 2 · / Shake 1 range 1 Dazed | `cards/strength/steady-your-partner.webp` |
| ✓ | **Sweep the Leg** | Strike Prone (1) · / Move 1 | `cards/strength/sweep-the-leg.webp` |
| ✓ | **Take the Blow** | Move 2 · / Ready | `cards/strength/take-the-blow.webp` |
| ✓ | **The Whole Arc** | Ready · / Strike · Secondary only, after a Strike: the same weapon at full value. | `cards/strength/the-whole-arc.webp` |
| ✓ | **Two-Hand It** | Strike +2 · / Ready | `cards/strength/two-hand-it.webp` |
| ✓ | **Walk It Off** | Heal 2, Shake 2 · / Move 1 · On yourself. | `cards/strength/walk-it-off.webp` |

## Way of Mind — pool

The minor-node cards of a built Way, and every one is a formula being **said**: how far, how long, past what. Draw the saying and where it lands, never the caster's face.

**6 pieces**, 6 wired up. Suggested path: `cardrpg/art/cards/mind/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Across the Room** | Cast range 6 · / Move 1 · Further than the formula's own reach, and never shorter. | `cards/mind/across-the-room.webp` |
| ✓ | **Past the Shield** | Cast -1 ignores Block · / Move 1 · No shield was ever raised against a word. Answers no Block. | `cards/mind/past-the-shield.webp` |
| ✓ | **Step and Speak** | Move 2, Cast -1 · / Move 1 · Two squares first, and the words from where you end up. | `cards/mind/step-and-speak.webp` |
| ✓ | **The Last Word** | Cast +3 · / Move 2 · Spent. Everything the formula had, and the card does not come back this fight. | `cards/mind/the-last-word.webp` |
| ✓ | **The Long Formula** | Cast +2 · / Move 1 · The longer saying of the same formula, and it costs you the next card. | `cards/mind/the-long-formula.webp` |
| ✓ | **The Prepared Word** | Cast +1 · / Ready · What was decided this morning, said well. | `cards/mind/the-prepared-word.webp` |

## Way of Faith — pool

The minor-node cards of a built Way: the office kept, the vow spoken, the arm put across a friend. The god is never in the frame, and the light comes from outside it.

**6 pieces**, 6 wired up. Suggested path: `cardrpg/art/cards/faith/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Answer the Call** | Cast · / Ready · Somebody is owed, and the Way is what they ask. | `cards/faith/answer-the-call.webp` |
| ✓ | **Nothing Between** | Cast -1 · / Move 1 · Cover is a fact about the field, not about the god. Answers none of it. | `cards/faith/nothing-between.webp` |
| ✓ | **The Arm Across** | Cast, Block 1 area 1 · / Move 1 · The Block goes to each adjacent ally. You are busy. | `cards/faith/the-arm-across.webp` |
| ✓ | **The Long Prayer** | Cast, range 2 Blessed (1) · / Move 1 · One ally within 2 is Blessed: a Critical in their Fate deck until it is drawn. No save: nobody resists being... | `cards/faith/the-long-prayer.webp` |
| ✓ | **The Office** | Cast +1 · / Defend · The hours are kept whether or not anything is asked of them. | `cards/faith/the-office.webp` |
| ✓ | **The Vow Spoken** | Cast +2 · / Heal 2 · Burn 1 on the vow, or spend the card on the mending. Not both. | `cards/faith/the-vow-spoken.webp` |

## Way cards

Written for the reach weapons and shared between Ways.

**2 pieces**, 2 wired up. Suggested path: `cardrpg/art/cards/way/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Roll With It** | Move 3 · / Move 2 · Sidestep 2, and you may end next to a different enemy | `cards/way/roll-with-it.webp` |
| ✓ | **Set Spear** | Defend · / Move 1 · an enemy that arrives next to you takes your Strike | `cards/way/set-spear.webp` |

## Item cards

The card a worn item puts in your deck while you wear it: the item's own answer, played from the hand.

**1 piece**, 1 wired up. Suggested path: `cardrpg/art/cards/item/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **The Turned Blade** | Move 1 · / Ready · Block 3 as a reaction, shield or not. | `cards/item/the-turned-blade.webp` |

## Skill cards

The scene tray's hand: four of these are face up whenever nobody is fighting.

**13 pieces**, 13 wired up. Suggested path: `cardrpg/art/cards/skill/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **A Borrowed Name** | presence 1 | `cards/skill/a-borrowed-name.webp` |
| ✓ | **Break It** | wits 2 | `cards/skill/break-it.webp` |
| ✓ | **Heave** | might 1 | `cards/skill/heave.webp` |
| ✓ | **Inspiration** | — | `cards/skill/inspiration.webp` |
| ✓ | **Keep Your Footing** | agility 1 | `cards/skill/keep-your-footing.webp` |
| ✓ | **Nimble Fingers** | agility 2 | `cards/skill/nimble-fingers.webp` |
| ✓ | **Out of the Light** | shadow 2 | `cards/skill/out-of-the-light.webp` |
| ✓ | **Read the Signs** | wits 1 | `cards/skill/read-the-signs.webp` |
| ✓ | **Set Your Feet** | might 2 | `cards/skill/set-your-feet.webp` |
| ✓ | **Sharp Eyes** | shadow 1 | `cards/skill/sharp-eyes.webp` |
| ✓ | **Soldier's Learning** | lore 1 | `cards/skill/soldiers-learning.webp` |
| ✓ | **The Loud Voice** | presence 2 | `cards/skill/the-loud-voice.webp` |
| ✓ | **The Mender's Hand** | lore 2 | `cards/skill/the-menders-hand.webp` |

## Wild Magic

Drawn on a Wild, so each one is a surprise and wants to look like one.

**10 pieces**, 10 wired up. Suggested path: `cardrpg/art/cards/wild/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Backlash** | Dazed (1) | `cards/wild/backlash.webp` |
| ✓ | **Blink** | Move 3 ignoring figures and difficult ground | `cards/wild/blink.webp` |
| ✓ | **Echo** | The action resolves a second time, for the same result, against the same target. | `cards/wild/echo.webp` |
| ✓ | **Glare** | The action becomes a Blast 2 around its target, whoever is standing in it. | `cards/wild/glare.webp` |
| ✓ | **Misfire** | The action resolves against the nearest creature instead, ally or not. | `cards/wild/misfire.webp` |
| ✓ | **Open Door** | Invisible (1), Marked (2) | `cards/wild/open-door.webp` |
| ✓ | **Residue** | Cursed | `cards/wild/residue.webp` |
| ✓ | **Second Sight** | Blessed | `cards/wild/second-sight.webp` |
| ✓ | **The Long Step** | Move 3 ignoring figures and difficult ground, Prone (1) | `cards/wild/the-long-step.webp` |
| ✓ | **Veil** | Invisible (1) | `cards/wild/veil.webp` |

## The twist deck

**The GM is somebody at the table**, and this is the deck they draw from more often than any player draws from anything. One person seeing all thirty in a session is a reason to draw them, not a reason to skip them, which is the argument this list used to get backwards. A twist is a complication rather than an attack: show the cost arriving, not a weapon.

**8 pieces**, 8 wired up. Suggested path: `cardrpg/art/cards/twist/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Arrival** | Someone new. A third party walks into the scene. | `cards/twist/arrival.webp` |
| ✓ | **Doubt** | Nerve. The lead takes a Doubt. | `cards/twist/doubt.webp` |
| ✓ | **Gear** | An item. It breaks or is lost: no bonus from it until repaired or replaced. | `cards/twist/gear.webp` |
| ✓ | **Hurt** | Health. Lose 2 Health, or gain a condition that fits. | `cards/twist/hurt.webp` |
| ✓ | **Noise** | Attention. The opposition now knows something is wrong. | `cards/twist/noise.webp` |
| ✓ | **Opening** | Nothing — this one gives. The complication also creates an opportunity. | `cards/twist/opening.webp` |
| ✓ | **Secret** | Information, in either direction. You learn something unwelcome, or they learn something about you. | `cards/twist/secret.webp` |
| ✓ | **Time** | The clock. One fewer failure is allowed in this challenge. | `cards/twist/time.webp` |

## The ritual twist deck

Turned face up in front of four people who have been working toward this for a session, so it is the one GM card with a real audience. Every one of them is the thing the party is trying to undo pushing back: the injury, the curse or the rot answering.

**8 pieces**, 8 wired up. Suggested path: `cardrpg/art/cards/ritual/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Backlash** | The subject takes 2 damage, ignoring armour. If the subject cannot take damage, the lead takes it. | `cards/ritual/backlash.webp` |
| ✓ | **Deeper** | The lead suffers disadvantage on their next check, even if it takes place after the ritual. Remove this effect after that check. | `cards/ritual/deeper.webp` |
| ✓ | **It Answers** | An unwanted power learns who called and where. It can act on that knowledge. The intended visitor still answers a successful call, and on a failed ... | `cards/ritual/it-answers.webp` |
| ✓ | **It Sets** | The site is bound against further rituals until the party completes a task named by the GM. The current working and its result stand. | `cards/ritual/it-sets.webp` |
| ✓ | **Not Alone** | Another participant takes a Doubt. If the lead works alone, they take it. On a failed invocation a different visitor arrives, free and unbound, bes... | `cards/ritual/not-alone.webp` |
| ✓ | **Residue** | The subject gains 1 Mind Taint. If the subject has no approach deck, the lead gains it. | `cards/ritual/residue.webp` |
| ✓ | **Spoiled** | Spend a spare ingredient or replenish it before the next stage. An outsider may fetch it while the group keeps working. On the final stage or witho... | `cards/ritual/spoiled.webp` |
| ✓ | **The Long Way** | Use a different method on the next ritual check. If none is possible, take disadvantage instead. When the rite ends, an hour of cleanup replaces an... | `cards/ritual/the-long-way.webp` |

## The critical deck

**The one card in the game that is only ever seen face up.** It is turned over the instant a Critical lands and read out to the table, which is the loudest moment a fight has — and it is why this deck has no **back** and never will, since nobody ever looks at it wondering. Seven faces over twelve cards.

**Draw the damage, not the blow.** Every one of these is what a hit DID: a gap found in armour, feet gone from under somebody, a breastplate stove in, an edge turned. The strike itself is on a hundred other cards in this book and none of them is the aftermath, which is the whole of what a Critical is. Close, physical, and on the thing that was broken rather than on whoever broke it.

**7 pieces**, 7 wired up. Suggested path: `cardrpg/art/cards/crit/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Full Force** | Double the damage. | `cards/crit/full-force.webp` |
| ✓ | **Stopped Cold** | Halted (1) · Halted: their next turn does not happen. Not doubled. | `cards/crit/stopped-cold.webp` |
| ✓ | **The Armour Gives** | Corrode 1 · Their armour is 1 worse until it is repaired. Permanent, and not doubled. | `cards/crit/the-armour-gives.webp` |
| ✓ | **The Weak Spot** | Exposed (1) · Exposed: their armour counts 0 until the end of your next turn. Not this hit, and not doubled. | `cards/crit/the-weak-spot.webp` |
| ✓ | **The Weapon Gives** | Blunt 1 · Their weapon strikes for 1 less until it is repaired. Permanent, and not doubled. | `cards/crit/the-weapon-gives.webp` |
| ✓ | **Thrown Off** | Off Balance (1) · Off Balance: their Block counts 0 until the end of your next turn, and it is an opening. Not this hit, and not doubled. | `cards/crit/thrown-off.webp` |
| ✓ | **Twice Over** | Draw two others and take both. | `cards/crit/twice-over.webp` |

## The trap deck

**The second card in the game that is only ever seen face up**, and the argument is the critical deck's about a quieter moment: it is turned over the instant somebody walks into something, read out, and never looked at from behind — so there is no **back** here either. Seven faces over twelve cards.

**Draw the mechanism and the boot, not the room.** Every one of these is what a trap DID to somebody: a loop closed on an ankle, a strap gone, a dropped blade lying in the leaves where the hand let go of it. Four of the twelve are *Clean Through*, which is the plain fact of the damage and wants the plainest picture of the set.

**And nothing here says what KIND of trap it was.** A face has to read as true of a snare, a pit and a gap in a stair at once, because one deck serves every trap in the world — so draw the result close in and leave the device out of frame.

**7 pieces**, 7 wired up. Suggested path: `cardrpg/art/cards/trap/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **A Strap Gone** | Exposed (1) · Exposed: your armour counts 0 until the end of your next turn. It went through a buckle. | `cards/trap/a-strap-gone.webp` |
| ✓ | **Caught by the Ankle** | Grappled (2) · Grappled (2): you are held where you stand and cannot move until you are out of it. | `cards/trap/caught-by-the-ankle.webp` |
| ✓ | **Clean Through** | Only the damage. | `cards/trap/clean-through.webp` |
| ✓ | **Fouled in the Line** | Slowed (1) · Slowed (1): you walk out of it, but not quickly. | `cards/trap/fouled-in-the-line.webp` |
| ✓ | **It Keeps the Blade** | Disarmed (1) · Disarmed (1): you got your hands free and left something behind. | `cards/trap/it-keeps-the-blade.webp` |
| ✓ | **Off the Lip** | Off Balance (1) · Off Balance: your Block counts 0 until the end of your next turn, and it is an opening. | `cards/trap/off-the-lip.webp` |
| ✓ | **Something on the Teeth** | Poisoned 1 (1) · Poisoned 1 (1): whoever set it did not trust the drop to be enough. | `cards/trap/something-on-the-teeth.webp` |

## The fate deck

**The deck every outcome in the game goes through**, and the only one drawn from on somebody else's turn as well as your own. It was argued off this list once, on the grounds that twenty cards which are a number want a design rather than twenty pictures — and it is not twenty. It is **eight faces**, the same ratio the twist deck is drawn at.

**The number is the information and the picture must not compete with it.** A fate card is read in a row at tiny size and the player has to see `+1` the instant it lands, so these are a **ground with weight** rather than eight scenes.

**Draw them in order, because the shelf is a gradient.** How much ink a card carries says how much the card does: *Zero* is nearly bare paper and is the commonest card in the deck, the ones and twos are a stroke and a stroke gone wrong, and **Miss and Critical are the only two that are really pictures** — which they have earned, because they are the two that reshuffle the deck and decide the fight. No other shelf here reads in an order.

**8 pieces**, 8 wired up. Suggested path: `cardrpg/art/cards/fate/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Critical** | All of it going through at once: ink at its darkest in one place, bare cream paper hard against it, no gradient and no cold light. | `cards/fate/critical.webp` |
| ✓ | **Minus One** | One confident stroke with the brush lifted halfway: a clean start, a gap, and a thinner finish that does not match it. | `cards/fate/minus-one.webp` |
| ✓ | **Minus Two** | A wash that has run where it was not wanted -- a heavy bloom spreading off the edge of its own stroke, the shape lost under it. | `cards/fate/minus-two.webp` |
| ✓ | **Miss** | A blade's arc drawn through empty air and nothing in it: the stroke complete, the thing it was aimed at not there. No figure and no target. | `cards/fate/miss.webp` |
| ✓ | **Plus One** | One stroke rising from the lower edge and stopping well short of the top, with open paper all round it. Nothing crosses it. | `cards/fate/plus-one.webp` |
| ✓ | **Plus Two** | Two strokes crossing above the middle and clear of the top edge, the ink pooling dark and deliberate where they meet. | `cards/fate/plus-two.webp` |
| ✓ | **Wild** | Ink let into water: a bloom going somewhere nobody chose, the edge still moving and the shape not settled. No symmetry and no centre. | `cards/fate/wild.webp` |
| ✓ | **Zero** | The quietest card in the game, and it is the one seen most. A single flat tide-line of wash across the frame and almost nothing above or below it. | `cards/fate/zero.webp` |

## Origins — where a character is from

**Ten places, and every one of them is in the world file.** A player picks one at character creation, for nothing, and it is the first picture they will ever see in this game — the level-up pane shows it beside the description while they are deciding who they are.

**Draw the place, not a person from it.** An origin is shared by every character who takes it, so a figure in the frame is somebody else's character. A harbour at a particular hour, a mesa seen from the plain below, a sealed quarter's gate: somewhere a person could be standing, with nobody standing in it.

**15 pieces**, 15 wired up. Suggested path: `cardrpg/art/nodes/origin/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Echterhof-born** | You were born in a city in the middle of Horde territory, held by Strigoi princes. | `nodes/origin/echterhof-born.webp` |
| ✓ | **Furnace Stock** | You were not born in the Furnace District: nobody has been for a generation. | `nodes/origin/furnace-stock.webp` |
| ✓ | **Hyrlock** | You were born under the Red Tower, fifty metres of it at the top of Mander Cliff, over a terraced city on an island a week's sailing from anywhere. | `nodes/origin/hyrlock.webp` |
| ✓ | **Kelp Bay** | You grew up in cobbled alleys under standing fog, hung with blue lanterns for the bars, red for the brothels and green for the business nobody name... | `nodes/origin/kelp-bay.webp` |
| ✓ | **Regensburg** | You grew up behind three concentric walls ten metres high, in a valley of the Spear Mountains, each ring cut again into sections by more walls: a c... | `nodes/origin/regensburg.webp` |
| ✓ | **Saag et Haar** | You come from what is left of Seetch, the realm of the necromancer kings, south of the Hyena Desert. The greatest of them, Fahlas, still rules it a... | `nodes/origin/saag-et-haar.webp` |
| ✓ | **Solemn** | You were born on a white limestone island south-east of the Ruby, under a walled city of towers and spires at the top of it: Sonebra, where the sis... | `nodes/origin/solemn.webp` |
| ✓ | **The Amber** | You were born in the far east, in the second largest district and the one that was never entirely tamed. Dragons turn up. Trolls live in the forests. | `nodes/origin/the-amber.webp` |
| ✓ | **The Core** | You were born on the mesa, or in one of the satellite cities under it: Geistburg, a dozen corrupt noble houses and a powerless man still titled emp... | `nodes/origin/the-core.webp` |
| ✓ | **The Fiord** | You grew up in Black Harbour, in a fishing village, or on one of the islands close enough in to count. The sea cuts so deep inland that the ring ru... | `nodes/origin/the-fiord.webp` |
| ✓ | **The Iron** | You grew up in the northern half of the Hyena Desert, or in the mineral mountains above it. | `nodes/origin/the-iron.webp` |
| ✓ | **The Ruby** | You were born in the warm hills of the south-east, among wine, fruit and winter palaces the rich no longer visit. A voted council governs from Tant... | `nodes/origin/the-ruby.webp` |
| ✓ | **The Triple Enclave** | You were born in one of three walled towns on the western slopes of the Spear Mountains, each ringed around its own castle, with a waterfall fallin... | `nodes/origin/the-triple-enclave.webp` |
| ✓ | **Wolf Peak** | You were raised in a monastery cut into the steep flank of a dormant volcano north of the Amber: terraces, stairs and bell towers stepped up the bl... | `nodes/origin/wolf-peak.webp` |
| ✓ | **Xtchaargh** | You grew up in the Summer Village: a quarter of ordinary houses and a square, walled into the middle of a hive's chaotic tunnels and chambers of ch... | `nodes/origin/xtchaargh.webp` |

## Backgrounds — what a character did before

**Twelve trades**, taken at creation beside an origin and for nothing. Where an origin is a place, a background is work.

**Draw the work, not the worker.** Same reason as the origins: the picture is shared by everybody who was ever a Soldier, so it is the kit, the bench, the deck of a boat at the hour the job is done — hands at most, and a face never. The trained tool each one issues is a good place to start and a dull place to stop.

**12 pieces**, 12 wired up. Suggested path: `cardrpg/art/nodes/background/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Acolyte** | You were raised in a temple, or given to one: the Eternal God in the Core, the Five in the Fiord, the Fire on Wolf Peak, Aecht in Saag et Haar. | `nodes/background/acolyte.webp` |
| ✓ | **Caravan Guard** | You guarded caravans. Everything between the districts moves by road or does not move: the West Road is a tunnel with cities in it, the Cracked Roa... | `nodes/background/caravan-guard.webp` |
| ✓ | **Card Sharp** | You played cards for a living: in Sol, where everything is permitted, or at the back of any inn on any road. A deck is honest; the hands holding it... | `nodes/background/card-sharp.webp` |
| ✓ | **Forester** | You worked the woods. The Amber is wet conifer forest broken by lakes and bog, and most of it is nobody's. | `nodes/background/forester.webp` |
| ✓ | **Guild Apprentice** | You were apprenticed to a guild. The Furnace's refugees founded engineering guilds in every surviving district, and a guild takes children: seven y... | `nodes/background/guild-apprentice.webp` |
| ✓ | **Hedge Healer** | Most of Firma has no physician and never will. What it has is somebody in the village who knows which leaf, who has set bones before, and who is se... | `nodes/background/hedge-healer.webp` |
| ✓ | **Miner** | You dug: in the Mouse Mountains above the Hyena Desert, in the Spear Mountains, or on one of the roads being cut between districts. | `nodes/background/miner.webp` |
| ✓ | **Porter** | You carried things. Somebody has to: on the mesa it goes up by cable car and at both ends of that it goes on a back; in Sammel it crosses between s... | `nodes/background/porter.webp` |
| ✓ | **Sailor** | You worked the water. The Fiord lands most of the continent's fish and the Ruby's coast feeds its cities, so there is work for anybody who can keep... | `nodes/background/sailor.webp` |
| ✓ | **Soldier** | Somebody drilled you until it stopped being a decision. Every district hires soldiers and the Amber sells nothing else, so where you served says as... | `nodes/background/soldier.webp` |
| ✓ | **Street Urchin** | You grew up in the parts of a city that are on no map the city admits to: the slums over the rock under Geistburg, the back of Black Harbour, the R... | `nodes/background/street-urchin.webp` |
| ✓ | **Vintner** | You sold wine. The Ruby's hills are warm and its wine is what the district is known for, and selling it meant a season on the roads with something ... | `nodes/background/vintner.webp` |

## Titles — who a character becomes

**Fifty-six, and the only shelf in this book whose subject is a PERSON.** Everything else here is an object, a gesture or a place, for the same reason every time: one picture has to serve a goblin, a dragon and the player. A title does not — it is one character's own standing, read in a panel while they decide whether to spend a level on becoming it.

**So draw the figure, and draw them doing the thing the title is about.** The axis and the resource in each brief are the distinguishing pair: a Thief spends a slot kept free and a Duellist spends halves, and the pictures should differ the way those two sentences do. The four Ways are in here too — Shade, Warrior, Scholar and Sworn are titles, and they are the four a level-0 character chooses between.

**58 pieces**, 58 wired up. Suggested path: `cardrpg/art/nodes/title/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Acrobat** | Acrobat · Position / weight — Vertical. Over a table, off a wall, through the gap two people left between them -- an acrobat treats a room as a sur... | `nodes/title/acrobat.webp` |
| ✓ | **Anchorite** | Anchorite · Deck shape / approach cards — Walled in, on purpose. An anchorite's cell is a room with a window onto a church and no door, and the pra... | `nodes/title/anchorite.webp` |
| ✓ | **Archer** | Archer · Position / range — A Shade title that wants open ground. An archer's problem is never the shot -- it is being the thing on the hill that e... | `nodes/title/archer.webp` |
| ✓ | **Artillerist** | Artillerist · Position / ground — Engines. Bombards, swivel guns and the Furnace's leftovers -- an artillerist thinks in arcs and in the ground the... | `nodes/title/artillerist.webp` |
| ✓ | **Asceticism** | Asceticism · Deck shape / an empty hand — The school that gives things up. An ascetic's power is in what they are not carrying, not holding and not... | `nodes/title/asceticism.webp` |
| ✓ | **Assassin** | Assassin · Tempo / Spent — The last thing learned on this road, and the trade with the shortest working day. An assassin's fight is already decided... | `nodes/title/assassin.webp` |
| ✓ | **Bard** | Bard · Reactions / someone else's turn — A fighter who talks. The Bard is the one title here that works on the other side's attention, and the heck... | `nodes/title/bard.webp` |
| ✓ | **Berserker** | Berserker · Deck shape / Spent — Forward only. The Berserker is not angry for effect; the anger is the mechanism and it does not have a reverse gear. | `nodes/title/berserker.webp` |
| ✓ | **Blood Magic** | Blood Magic · Tempo / your own Health — The oldest arrangement on the continent and the one the rings run on. A blood mage pays in the only currenc... | `nodes/title/blood-magic.webp` |
| ✓ | **Bodyguard** | Bodyguard · Reactions / ground — A person, not a door. The Bodyguard's entire subject is somebody else's body being between them and the thing comi... | `nodes/title/bodyguard.webp` |
| ✓ | **Brendan** | Brendan · Support / a turn spent early — Growing things, in the least promising ground available. Brendan is the Five's quiet one and the only god ... | `nodes/title/brendan.webp` |
| ✓ | **Burglar** | Burglar · Preparation / weight — Doors, locks, windows, roofs and the half-hour before any of it that nobody sees. A burglar's skill is logistics; ... | `nodes/title/burglar.webp` |
| ✓ | **Cutpurse** | Cutpurse · Position / a slot kept free — A crowd specialist. The Cutpurse works in markets, processions and the press at a city gate, and the whole... | `nodes/title/cutpurse.webp` |
| ✓ | **Demonology** | Demonology · Control / a compounding debt — The Third Side had no school, which is the strangest gap in the Way: Glamour answers the Second and Spi... | `nodes/title/demonology.webp` |
| ✓ | **Divination** | Divination · Support / someone else's turn — Reading. A diviner's work is other people's turns -- what is about to happen, said just early enough t... | `nodes/title/divination.webp` |
| ✓ | **Duellist** | Duellist · Reactions / halves — A formal fighter in a Way full of informal ones. The Duellist names an opponent and fights that opponent, and the c... | `nodes/title/duellist.webp` |
| ✓ | **Elemental Magic** | Elemental Magic · Position / reagents — The physical school. Fire, water, stone and air, worked by formula rather than by bargain, and the most rel... | `nodes/title/elemental-magic.webp` |
| ✓ | **Engineer** | Engineer · Support / weight — The Furnace burned and its engineers walked out carrying what they knew. | `nodes/title/engineer.webp` |
| ✓ | **Executioner** | Executioner · Tempo / halves — One blow, delivered correctly, to something that is already finished. The Executioner is the most unpleasant title o... | `nodes/title/executioner.webp` |
| ✓ | **Fagar** | Fagar · Control / Spent — The borrowed face. Fagar is the Five's god of the ones who are not noticed, and the priesthood is deliberately difficult ... | `nodes/title/fagar.webp` |
| ✓ | **Flagellant** | Flagellant · Tempo / a permanent Wild — Past caring. The Flagellant is the order the others are embarrassed by and the one that arrives when a town... | `nodes/title/flagellant.webp` |
| ✓ | **Gambler** | Gambler · Deck shape / the Fate deck — The player who has read the Fate deck and knows what is left in it. A gambler is not reckless -- reckless is... | `nodes/title/gambler.webp` |
| ✓ | **Gladiator** | Gladiator · Reactions / Health — A fighter whose job is to be watched. The Gladiator plays to a crowd that may be an actual crowd or may be two peo... | `nodes/title/gladiator.webp` |
| ✓ | **Glamour** | Glamour · Control / an elven debt — Elven work, done by somebody who is not one. Glamour is not illusion exactly -- it is the question of whether y... | `nodes/title/glamour.webp` |
| ✓ | **Guardian** | Guardian · Reactions / a slot kept free — Standing in a doorway. The Guardian is not a defender of people but of a *place*, and the difference is t... | `nodes/title/guardian.webp` |
| ✓ | **Half-mage** | Half-mage · Preparation / spell slots — One trick, learned properly, in a Way that has no magic. The Half-mage is what happens when a Shade goes an... | `nodes/title/half-mage.webp` |
| ✓ | **Household Magic** | Household Magic · Support / a place you know — Small magic, done where you live. Bread, locks, hinges, the fire catching first time -- the least re... | `nodes/title/household-magic.webp` |
| ✓ | **Infantry** | Infantry · Position / an ally — The line. Not a hero -- a person standing next to another person, which is the whole of what makes infantry work an... | `nodes/title/infantry.webp` |
| ✓ | **Inquisitor** | Inquisitor · Control / a secret — An order rather than a god: the Circle's writ, carried by somebody with the authority to ask and the standing to ... | `nodes/title/inquisitor.webp` |
| ✓ | **Ironclad** | Ironclad · Deck shape / weight — Armour as an identity. The Ironclad is slower than everything else on the board and does not care, because the pla... | `nodes/title/ironclad.webp` |
| ✓ | **Knight** | Knight · Position / gear you can lose — A charge, a lance and about four hundred pounds of trained animal. The Knight is the Core District's own id... | `nodes/title/knight.webp` |
| ✓ | **Musketeer** | Musketeer · Preparation / range — Powder and a long reload. The best firearms on the continent come off Wolf Peak, and a musketeer's whole discipli... | `nodes/title/musketeer.webp` |
| ✓ | **Necromancy** | Necromancy · Preparation / a bound Taint — Saag et Haar's export. Raising the dead is cheaper than the alternative in sacrifices, which is the near... | `nodes/title/necromancy.webp` |
| ✓ | **Poison** | Poison · Control / Focus — Patience, chemistry and somebody else's timetable. A poisoner is not in the fight; a poisoner arranged the fight three d... | `nodes/title/poison.webp` |
| ✓ | **Scout** | Scout · Support / being alone — The one who is already a mile ahead and has been since dawn. A scout is not a sneak: the job is to see and come bac... | `nodes/title/scout.webp` |
| ✓ | **Sessyfyn** | Sessyfyn · Support / the Fate deck — One of the Five, strongest in the Fiord where the old faith never gave way. Sessyfyn is tide, catch and the se... | `nodes/title/sessyfyn.webp` |
| ✓ | **Shadow Magic** | Shadow Magic · Position / a Wild until you sleep — Stepping through. Shadow magic is the school that moves you, and it pays in your own luck. | `nodes/title/shadow-magic.webp` |
| ✓ | **Shieldsworn** | Shieldsworn · Support / ground — The order that stands in front. The Shieldsworn are hired by districts that cannot field soldiers and trusted by p... | `nodes/title/shieldsworn.webp` |
| ✓ | **Spiritualism** | Spiritualism · Preparation / a pact — Asking something. Spiritualism is not a technique but a negotiation, and the thing on the other end has its o... | `nodes/title/spiritualism.webp` |
| ✓ | **Street Fighter** | Street Fighter · Control / a weapon's value — No lance, no line, no crowd. The Street Fighter wins in an alley against somebody better equipped, wh... | `nodes/title/street-fighter.webp` |
| ✓ | **Tactician** | Tactician · Support / halves — The one giving orders, which in this game means spending your own turn on someone else's. A tactician's contribution... | `nodes/title/tactician.webp` |
| ✓ | **Tattoo Magic** | Tattoo Magic · Deck shape / a secret — Magic worked into skin. Wolf Peak's priesthood is covered in it and will not discuss it, and what a tattoo m... | `nodes/title/tattoo-magic.webp` |
| ✓ | **The Eternal God** | The Eternal God · Control / deck size — The Church of the Eternal God: the Core's official faith, a cathedral grown into a town of its own, and the... | `nodes/title/the-eternal-god.webp` |
| ✓ | **The Eternal Spirit** | The Eternal Spirit · Reactions / weight — The same god from the other side, and the half the Fiord calls blasphemy. The Spirit is breath, movement ... | `nodes/title/the-eternal-spirit.webp` |
| ✓ | **The First** | The First · Deck shape / spell slots — The first vampire, worshipped in Echterhof where the Strigoi princes rule and the mayor chooses who is eaten. | `nodes/title/the-first.webp` |
| ✓ | **The Grey** | The Grey · Reactions / range — Worshipped across the Iron District, where the emirs rule and the old assassin state holds the central Rote. The Gre... | `nodes/title/the-grey.webp` |
| ✓ | **The Purple** | The Purple · Control / Taint — The Grey's sibling, and the one that drinks first. The Purple takes what is in the cup so that somebody else does no... | `nodes/title/the-purple.webp` |
| ✓ | **The Yellow** | The Yellow · Preparation / halves — Rumour as a sacrament. The Yellow is the third of the Grey's siblings and the one the other two do not discuss. | `nodes/title/the-yellow.webp` |
| ✓ | **Thief** | Thief · Control / a slot kept free — Not a burglar and not a cutpurse -- the one who is in the room and should not be, and whose whole art is that ... | `nodes/title/thief.webp` |
| ✓ | **Trapmaker** | Trapmaker · Preparation / a turn spent early — Patience as a weapon. A trapmaker does not win the fight they are in; they win the one they arranged... | `nodes/title/trapmaker.webp` |
| ✓ | **Valtor** | Valtor · Tempo / Burn — The drum. Valtor is the Five's war god and the only one whose worship is audible from the next valley. | `nodes/title/valtor.webp` |
| ✓ | **Vax** | Vax · Position / Health — A war god with followers in every town in the Amber, where nobody minds what you believe because there is too much else t... | `nodes/title/vax.webp` |
| ✓ | **Vulpet** | Vulpet · Preparation / an ally — The outcast's god. Vulpet is owed by the people nobody else is obliged to, and the priesthood goes where the rest ... | `nodes/title/vulpet.webp` |
| ✓ | **Ward Magic** | Ward Magic · Reactions / Spent — Unmaking. A warder's craft is the opposite of every other school's: not doing a thing, but ensuring a thing does n... | `nodes/title/ward-magic.webp` |
| ✓ | **Way of Faith** | Sworn · Support / an obligation — Faith stands for something that is not you. It spends an obligation: somebody is owed, and the Way is what they ask. | `nodes/title/way-of-faith.webp` |
| ✓ | **Way of Mind** | Scholar · Preparation / spell slots — Mind wins by what was decided before it mattered. It spends preparation, the spell slots and the formulae you... | `nodes/title/way-of-mind.webp` |
| ✓ | **Way of Shade** | Shade · Position / halves — Shade chooses the ground before anybody swings. Its cards spend halves, the second action in a turn, and buy back posit... | `nodes/title/way-of-shade.webp` |
| ✓ | **Way of Strength** | Warrior · Position / weight — Strength takes mass that is already moving and makes it somebody else's problem. | `nodes/title/way-of-strength.webp` |

## Wounds and Taint

The only cards in the game a player does not want, which makes them the ones a player looks at hardest. They arrive in a deck that was theirs and stay there, so they have to read as an intrusion at a glance, from across the table, in somebody else's hand.

**8 pieces**, 8 wired up. Suggested path: `cardrpg/art/cards/harm/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Compulsion** | — | `cards/harm/compulsion.webp` |
| ✓ | **Confusion** | — | `cards/harm/confusion.webp` |
| ✓ | **Doubt** | — | `cards/harm/doubt.webp` |
| ✓ | **Fear** | — | `cards/harm/fear.webp` |
| ✓ | **Rage** | — | `cards/harm/rage.webp` |
| ✓ | **Taint (body)** | — | `cards/harm/taint-body.webp` |
| ✓ | **Taint (mind)** | — | `cards/harm/taint-mind.webp` |
| ✓ | **Wound** | — | `cards/harm/wound.webp` |

## Signatures — Way of Shade

A title's own piece of content, and what its node wears in the levelling graph.

**12 pieces**, 12 wired up. Suggested path: `cardrpg/art/signatures/shade/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Double or Nothing** | Strike · / Move 1 · Draw two Fate cards -- both apply, added together. Variance, not advantage. | `signatures/shade/double-or-nothing.webp` |
| ✓ | **Loose and Step** | Strike, Move 1 · / Move 1 | `signatures/shade/loose-and-step.webp` |
| ✓ | **Named** | Strike · / Marked (1) · Against a Marked enemy, your Parry also Strikes for 1. | `signatures/shade/named.webp` |
| ✓ | **Needle** | range 3 Heckled (1) · / Move 1 · Heckled: the target draws Fate with disadvantage. | `signatures/shade/needle.webp` |
| ✓ | **One Opening** | Strike · / Move 1 · Against a target that carries an opening or has not acted yet this fight, the damage is doubled. | `signatures/shade/one-opening.webp` |
| ✓ | **One Trick** | Your formulas come from more than one school: a blade-fighter's handful, each learned where it worked. | `signatures/shade/one-trick.webp` |
| ✓ | **Over and Past** | Move 3 · / Move 1 · You may move through enemy squares. | `signatures/shade/over-and-past.webp` |
| ✓ | **Point Man** | Foresee · / Move 1 · While no ally is nearer the nearest enemy than you, Foresee one extra type. | `signatures/shade/point-man.webp` |
| ✓ | **Set** | Ready Slowed (2) an adjacent square; the first enemy to enter takes your Strike value · / Ready · Place a trap on an adjacent square. | `signatures/shade/set.webp` |
| ✓ | **The Kit** | item · You may never put it down. Gain +2 Shadow on physical obstacles. | `signatures/shade/the-kit.webp` |
| ✓ | **The Opening** | Advantage against anyone carrying an opening -- whoever set it. | `signatures/shade/the-opening.webp` |
| ✓ | **Up the Sleeve** | Strike · / Move 1 · On a hit, take one item the target carries and is not wearing. It is yours now. | `signatures/shade/up-the-sleeve.webp` |

## Signatures — Way of Strength

A title's own piece of content, and what its node wears in the levelling graph.

**12 pieces**, 12 wired up. Suggested path: `cardrpg/art/signatures/strength/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Cleave to the Bone** | When a blow of yours Wounds a creature, one Confusion goes into its kind's deck. It leaves the deck once drawn. | `signatures/strength/cleave-to-the-bone.webp` |
| ✓ | **Get a Grip** | Grappled (2) · / Move 1 · No save at all if both your hands are empty. | `signatures/strength/get-a-grip.webp` |
| ✓ | **Interpose** | Defend · / Move 1 · Take a hit meant for an adjacent ally. | `signatures/strength/interpose.webp` |
| ✓ | **Loaded Before the Bell** | Your first Strike of each fight with a reload weapon is +2. | `signatures/strength/loaded-before-the-bell.webp` |
| ✓ | **Nothing Gets Through** | While you are Overloaded, your armour counts 2 more. | `signatures/strength/nothing-gets-through.webp` |
| ✓ | **On My Call** | Ready · / Move 1 · On an ally's turn you may spend this card from your hand: they may play one card with its halves swapped, its secondary as a pri... | `signatures/strength/on-my-call.webp` |
| ✓ | **Play to the Crowd** | Compelled (1) · / Move 1 · When this Block fires, the attacker is Compelled with no save: the blow has already landed. | `signatures/strength/play-to-the-crowd.webp` |
| ✓ | **Ranging Shot** | Strike blast 1 · / Ready | `signatures/strength/ranging-shot.webp` |
| ✓ | **Red Mist** | Strike · / Move 1 | `signatures/strength/red-mist.webp` |
| ✓ | **Shoulder to Shoulder** | Strike, Block 1 area 1 · / Move 1 | `signatures/strength/shoulder-to-shoulder.webp` |
| ✓ | **The Lance** | Move 3, Strike · / Move 1 | `signatures/strength/the-lance.webp` |
| ✓ | **The Wall** | Every Block your own actions raise on you holds against every attack until the start of your next turn: a Defend secondary lasts as long as a prima... | `signatures/strength/the-wall.webp` |

## Signatures — Way of Mind

Eleven, not twelve: *Step Through* is in the Shadow formulas below.

**13 pieces**, 13 wired up. Suggested path: `cardrpg/art/signatures/mind/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Blood Price** | strength 2 · Cast +4 range 3 ignores armour · costs 2 Health | `signatures/mind/blood-price.webp` |
| ✓ | **Call the Unquiet** | strength 3 · Conjure range 2 a corpse rises and fights for you | `signatures/mind/call-the-unquiet.webp` |
| ✓ | **Graven Strength** | strength 1 · Graven · Your Strikes with a heavy weapon hit harder. It is in the Body group, so it does not add to Strong. | `signatures/mind/graven-strength.webp` |
| ✓ | **Hearth and Home** | a camp nobody unfriendly can find, through the night after the working | `signatures/mind/hearth-and-home.webp` |
| ✓ | **Not Here** | strength 2 · Invisible (1) until you Strike or Cast at someone | `signatures/mind/not-here.webp` |
| ✓ | **Nothing Left to Take** | strength 1 · you cannot be reduced below 1 Health | `signatures/mind/nothing-left-to-take.webp` |
| ✓ | **Shim and Wedge** | Use range 1 · / Ready · Use an item on an adjacent ally instead of on yourself. The item is yours and is spent as normal. | `signatures/mind/shim-and-wedge.webp` |
| ✓ | **The Bargain** | strength 3 · a minor god acts once, and the GM decides how | `signatures/mind/the-bargain.webp` |
| ✓ | **The Reading** | strength 2 | `signatures/mind/the-reading.webp` |
| ✓ | **The True Name** | strength 3 · range 4 Compelled (3) | `signatures/mind/the-true-name.webp` |
| ✓ | **Unmake** | strength 2 · a Cast you have survived before does not resolve | `signatures/mind/unmake.webp` |
| ✓ | **Wall of the Sphere** | strength 2 · range 3 area 3 whoever enters it or starts a turn in it takes your element's condition | `signatures/mind/wall-of-the-sphere.webp` |
| ✓ | **Wither** | strength 2 · Cast Poisoned 1 (2) | `signatures/mind/wither.webp` |

## Signatures — Way of Faith

A god's first and defining miracle.

**16 pieces**, 16 wired up. Suggested path: `cardrpg/art/signatures/faith/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Breath of the Spirit** | strength 2 · Heal 3 range 99 | `signatures/faith/breath-of-the-spirit.webp` |
| ✓ | **Out of Barren Ground** | strength 3 · Heal 4 range 2 | `signatures/faith/out-of-barren-ground.webp` |
| ✓ | **The Borrowed Face** | strength 3 · range 3 one enemy spends this round attacking its own ally | `signatures/faith/the-borrowed-face.webp` |
| ✓ | **The Clean Hand** | strength 2 · range 3 an ordinary failure on the ally's next check becomes a Partial. A kept Fate Miss on a check still fails. On an attack, count a... | `signatures/faith/the-clean-hand.webp` |
| ✓ | **The Club and the Line** | strength 2 · Cast blast 1 with the weapon in hand · costs 2 Health | `signatures/faith/the-club-and-the-line.webp` |
| ✓ | **The Drum** | strength 1 · your next Strike this turn is +3 | `signatures/faith/the-drum.webp` |
| ✓ | **The First Taste** | strength 2 · Tainting 2 range 1 · costs 1 Taint | `signatures/faith/the-first-taste.webp` |
| ✓ | **The Long Night** | strength 3 · Cast +3 range 1 | `signatures/faith/the-long-night.webp` |
| ✓ | **The Long Silence** | Ready 2 · / Shake 1 | `signatures/faith/the-long-silence.webp` |
| ✓ | **The Order's Shield** | Block 2 area 1 · / Block 1 area 1 · The Block goes to each adjacent ally and never to you. The order does not defend itself. | `signatures/faith/the-orders-shield.webp` |
| ✓ | **The Outcast's Due** | strength 3 · Cast blast 1 Compelled (2) | `signatures/faith/the-outcasts-due.webp` |
| ✓ | **The Rumour** | strength 2 · one enemy type acts as though a named lie were true, for as long as you spend a secondary each round on it | `signatures/faith/the-rumour.webp` |
| ✓ | **The Scourge** | Strike +2 · / Move 2 · Burn 1, paid before the blow lands. The drums, the dance and the whip make the same argument: pay first, strike harder. | `signatures/faith/the-scourge.webp` |
| ✓ | **The Silent Hour** | strength 2 · range 1 Dazed (1) | `signatures/faith/the-silent-hour.webp` |
| ✓ | **The Tide Knows** | strength 2 · range 3 the ally draws Fate twice on their next action: both cards' values add together, and a Miss or a Critical on either counts | `signatures/faith/the-tide-knows.webp` |
| ✓ | **The Writ** | range 6 Judged (2) · / Move 1 · No save, at range 6. Being named is not something you resist, and the whole field may act on it. | `signatures/faith/the-writ.webp` |

## Formulas — Elemental

The combo pair and its two readers: the oldest spells in the game.

**7 pieces**, 7 wired up. Suggested path: `cardrpg/art/spells/elemental/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Frost** | strength 1 · range 3 Frozen 1 (1) | `spells/elemental/frost.webp` |
| ✓ | **Gust** | strength 1 · Cast range 3 | `spells/elemental/gust.webp` |
| ✓ | **Lightning** | strength 2 · Cast range 4 Stunned (1) | `spells/elemental/lightning.webp` |
| ✓ | **Rain** | strength 2 · range 4 blast 3 Wet (1) no damage | `spells/elemental/rain.webp` |
| ✓ | **Scorch** | strength 1 · Cast range 4 Burning 1 (1) | `spells/elemental/scorch.webp` |
| ✓ | **Smoke in the Lungs** | strength 1 · range 3 Dazed (1) | `spells/elemental/smoke-in-the-lungs.webp` |
| ✓ | **Steam Veil** | strength 1 · range 3 Wet (1) | `spells/elemental/steam-veil.webp` |

## Formulas — Shadow

Pays in a Wild card until you sleep.

**2 pieces**, 2 wired up. Suggested path: `cardrpg/art/spells/shadow/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Step Through** | strength 2 · teleport to any shadowed square you can see | `spells/shadow/step-through.webp` |
| ✓ | **Trade Places** | strength 2 · SwapPlaces range 4 | `spells/shadow/trade-places.webp` |

## Formulas — Way of Mind pool

Blood Magic and Spiritualism, handed over by minor nodes.

**96 pieces**, 96 wired up. Suggested path: `cardrpg/art/spells/mind/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **A Clear Head** | strength 1 · Shake 1 range 3 Dazed and they may play a secondary this turn even if they already have | `spells/mind/a-clear-head.webp` |
| ✓ | **A Face Kept** | one borrowed face, held until you take it off | `spells/mind/a-face-kept.webp` |
| ✓ | **Animate Object** | strength 3 · range 3 An unattended object within 3 unfolds into a walking figure under your control until the fight ends. | `spells/mind/animate-object.webp` |
| ✓ | **Ask the Dead** | strength 1 · a corpse answers three questions, as truthfully as it knew | `spells/mind/ask-the-dead.webp` |
| ✓ | **Banish** | strength 4 · range 4 Force one conjured visitor within 4 back to its home plane on a failed save with Presence 5 or Wits 6. Its vessel stays empty. | `spells/mind/banish.webp` |
| ✓ | **Become the Shadow** | strength 5 · for three rounds you are in every shadow at once: Strike from any shadowed square, and nothing can target you | `spells/mind/become-the-shadow.webp` |
| ✓ | **Boil** | strength 3 · Cast Burning 3 (2) · costs 2 Health | `spells/mind/boil.webp` |
| ✓ | **Cast No Shadow** | strength 2 · until your next turn nothing further than 1 square away can target you | `spells/mind/cast-no-shadow.webp` |
| ✓ | **Command Undead** | strength 3 · range 3 Choose one undead creature within 3. A failed save with Lore 3 or Presence 4 puts it under your direction for three rounds. | `spells/mind/command-undead.webp` |
| ✓ | **Control Demon** | strength 5 · range 3 Choose a demon within 3. It falls under your control for three rounds if it fails a save with Presence 5 or Wits 6. | `spells/mind/control-demon.webp` |
| ✓ | **Dominate Beast** | strength 2 · range 3 Choose a beast within 3. If it fails a save with Presence 3 or Wits 4, it obeys for three rounds. | `spells/mind/dominate-beast.webp` |
| ✓ | **Elemental Servant** | strength 4 · range 3 A whorl of earth or water within 3 becomes a controlled elemental until the fight ends. | `spells/mind/elemental-servant.webp` |
| ✓ | **Empty Hand** | strength 1 · you may Strike with no item, at your own Might | `spells/mind/empty-hand.webp` |
| ✓ | **Flesh of the Earth** | strength 2 · Cast range 3 Burning 1 (2) and Corrode 1: it eats the armour as well as the man | `spells/mind/flesh-of-the-earth.webp` |
| ✓ | **Grave Chill** | strength 2 · Cast aimed 2 Dazed (1) | `spells/mind/grave-chill.webp` |
| ✓ | **Graven Armour** | strength 4 · you count as Burdened always, whatever you carry · Your skin is armour. Ink and worn body armour do not add: the higher counts. | `spells/mind/graven-armour.webp` |
| ✓ | **Graven Eye** | strength 1 · you are never surprised | `spells/mind/graven-eye.webp` |
| ✓ | **Graven Heart** | strength 3 · Your maximum Health is higher. | `spells/mind/graven-heart.webp` |
| ✓ | **Graven Road** | strength 1 · your Move is never halved | `spells/mind/graven-road.webp` |
| ✓ | **Graven Shield** | strength 2 · Your skin is armour, and nothing takes it off. Ink and worn body armour do not add: the higher counts. | `spells/mind/graven-shield.webp` |
| ✓ | **Graven Sight** | strength 1 · Sift 2 | `spells/mind/graven-sight.webp` |
| ✓ | **Hold to the Bargain** | strength 2 · range 99 an ordinary failed check becomes a Partial without spending a token. A kept Fate Miss still fails | `spells/mind/hold-to-the-bargain.webp` |
| ✓ | **Illusory Servant** | strength 2 · range 2 A pale duplicate steps out of your shadow within 2. It has 1 Health and lasts three rounds. | `spells/mind/illusory-servant.webp` |
| ✓ | **Ink Spray** | strength 1 · Blast area 2 end Invisible in the area, and nothing in it may become Invisible until your next turn | `spells/mind/ink-spray.webp` |
| ✓ | **It Does Not Take** | strength 3 · one condition that would land on you does not | `spells/mind/it-does-not-take.webp` |
| ✓ | **Longer Shadow** | strength 1 | `spells/mind/longer-shadow.webp` |
| ✓ | **Nothing At All** | strength 5 · costs a hand. Forget action cards until four are left, below the floor; every turn you are dealt all four | `spells/mind/nothing-at-all.webp` |
| ✓ | **Nothing to Carry** | strength 1 · +2 to all Casts | `spells/mind/nothing-to-carry.webp` |
| ✓ | **One Less Thing** | strength 1 · Sift 1 once a fight | `spells/mind/one-less-thing.webp` |
| ✓ | **Open the Vein** | strength 1 · Cast +3 range 2 ignores Block · costs 1 Health | `spells/mind/open-the-vein.webp` |
| ✓ | **Possession** | strength 5 · range 3 On a failed save with Presence 5 or Wits 6, control an NPC within 3 for three rounds. Your own body cannot act while you posse... | `spells/mind/possession.webp` |
| ✓ | **Rupture** | strength 2 · Cast range 3 | `spells/mind/rupture.webp` |
| ✓ | **Sever the Bond** | strength 3 · range 4 Target a controller within 4. On a failed save with Presence 5 or Wits 6, remove Controlling. The creature remains independent. | `spells/mind/sever-the-bond.webp` |
| ✓ | **Shake It Off** | strength 2 · Shake 3 range 3 | `spells/mind/shake-it-off.webp` |
| ✓ | **Slick** | strength 1 · range 3 Off Balance (1) | `spells/mind/slick.webp` |
| ✓ | **Slippery** | strength 1 · Shake 1 range 2 Grappled until your next turn they cannot be Grappled again | `spells/mind/slippery.webp` |
| ✓ | **Terms** | strength 1 · one honest answer about what it wants from you | `spells/mind/terms.webp` |
| ✓ | **The Binding Circle** | strength 2 · range 3 Grappled (2) | `spells/mind/the-binding-circle.webp` |
| ✓ | **The Borrowed Body** | strength 3 · Shape | `spells/mind/the-borrowed-body.webp` |
| ✓ | **The Borrowed Dark** | strength 3 | `spells/mind/the-borrowed-dark.webp` |
| ✓ | **The Borrowed Hand** | strength 2 · Cast +4 range 4 ignores Block · costs 1 Taint | `spells/mind/the-borrowed-hand.webp` |
| ✓ | **The Broken Word** | strength 5 · one spell or miracle is unlearned by its caster for the rest of the day | `spells/mind/the-broken-word.webp` |
| ✓ | **The Clean Pot** | one day's rations for the party | `spells/mind/the-clean-pot.webp` |
| ✓ | **The Cold Word** | strength 1 · a Burning that would land on you does not | `spells/mind/the-cold-word.webp` |
| ✓ | **The Crowded Room** | strength 4 · until your next turn every enemy attacks a random figure in reach, chosen by a Fate draw | `spells/mind/the-crowded-room.webp` |
| ✓ | **The Door Home** | Open a passage between two doors you have opened before. Recover after three long rests. | `spells/mind/the-door-home.webp` |
| ✓ | **The Empty Deck** | strength 4 · you cannot be harmed at all | `spells/mind/the-empty-deck.webp` |
| ✓ | **The Evil Eye** | strength 2 · range 3 Cursed | `spells/mind/the-evil-eye.webp` |
| ✓ | **The Face of a Friend** | strength 3 · range 3 one enemy treats you as an ally -- it will not attack you and will take a hit for you -- until you attack it | `spells/mind/the-face-of-a-friend.webp` |
| ✓ | **The Gathered Pact** | strength 4 · every god you are pacted with grants its written favour, this turn | `spells/mind/the-gathered-pact.webp` |
| ✓ | **The Grave's Bargain** | strength 5 · Conjure A dead ally returns on 1 Health and acts for themselves until battle ends. The caster takes 1 Mind Taint now and at the start ... | `spells/mind/the-graves-bargain.webp` |
| ✓ | **The Great Bargain** | strength 5 · Imbued (3) the god you name lends its bonus, and takes its price when it leaves | `spells/mind/the-great-bargain.webp` |
| ✓ | **The Grey Sickness** | strength 2 · Tainting 1 slow: a disease, not a poison | `spells/mind/the-grey-sickness.webp` |
| ✓ | **The Hand Given** | strength 3 · and it costs a hand: your bare Strike is a Heavy weapon at Strike 4 | `spells/mind/the-hand-given.webp` |
| ✓ | **The House That Was** | overnight a ruin becomes a warm, defensible house that stands until the party leaves it, and they can take their long rests there | `spells/mind/the-house-that-was.webp` |
| ✓ | **The Kingmaker's Draught** | strength 5 · Poisoned 3 (3) recover up to 5 Focus once if the victim dies while this casting lasts | `spells/mind/the-kingmakers-draught.webp` |
| ✓ | **The Last Card** | strength 2 · you may play that card for both halves | `spells/mind/the-last-card.webp` |
| ✓ | **The Last Drop** | strength 5 · take your whole turn again, now · costs 2 Health | `spells/mind/the-last-drop.webp` |
| ✓ | **The Lesser Name** | strength 1 · range 3 Compelled (1) | `spells/mind/the-lesser-name.webp` |
| ✓ | **The Long Calling** | one greater name attends and will bargain | `spells/mind/the-long-calling.webp` |
| ✓ | **The Long Dose** | strength 1 · Cast range 2 Poisoned (3) | `spells/mind/the-long-dose.webp` |
| ✓ | **The Long Look** | strength 3 · one true answer about the next scene, and the GM writes a prophecy | `spells/mind/the-long-look.webp` |
| ✓ | **The Long Masquerade** | strength 5 · you and your whole party appear to be other people for a day | `spells/mind/the-long-masquerade.webp` |
| ✓ | **The Long Preparation** | strength 1 · name one enemy type: your Casts against it are +2 all fight | `spells/mind/the-long-preparation.webp` |
| ✓ | **The Long Step** | strength 1 · Move +4 through anything, if you begin and end in shadow | `spells/mind/the-long-step.webp` |
| ✓ | **The Long Table** | Invited guests shed every Wound and recover all tokens. Participants cannot benefit. | `spells/mind/the-long-table.webp` |
| ✓ | **The Mark of Things to Come** | strength 2 · range 99 Marked (1) | `spells/mind/the-mark-of-things-to-come.webp` |
| ✓ | **The Mended Seam** | Repair 1 repair one item overnight, including corroded armour | `spells/mind/the-mended-seam.webp` |
| ✓ | **The Mirror** | strength 3 · a Cast aimed at you resolves against its own caster | `spells/mind/the-mirror.webp` |
| ✓ | **The Night Chart** | one question about the days ahead, answered as far as it is settled | `spells/mind/the-night-chart.webp` |
| ✓ | **The Nine Names** | strength 1 · a minor god names who here it is angry with | `spells/mind/the-nine-names.webp` |
| ✓ | **The Open Book** | strength 4 · every ally draws Fate with advantage | `spells/mind/the-open-book.webp` |
| ✓ | **The Open Door** | strength 4 · Cast range 2 area 2 | `spells/mind/the-open-door.webp` |
| ✓ | **The Quick Dose** | strength 3 · Cast range 1 Poisoned 2 (2) | `spells/mind/the-quick-dose.webp` |
| ✓ | **The Quiet Ground** | one burial ground: nothing in it rises or answers | `spells/mind/the-quiet-ground.webp` |
| ✓ | **The Reckoning** | strength 5 · Cast +6 range 6 ignores armour ignores Block and the GM then collects the whole ledger | `spells/mind/the-reckoning.webp` |
| ✓ | **The Red Hour** | strength 4 · range 2 every ally within 2 may play a second secondary on their next turn · costs 1 Health | `spells/mind/the-red-hour.webp` |
| ✓ | **The Risen Rank** | strength 4 · Conjure range 3 one formation of corpses rises, and falls again when the round ends | `spells/mind/the-risen-rank.webp` |
| ✓ | **The Second Heartbeat** | strength 3 · play a second primary this turn · costs 4 Health | `spells/mind/the-second-heartbeat.webp` |
| ✓ | **The Shadow Road** | strength 4 · area 1 you and every ally within 1 teleport to any shadowed square on the map | `spells/mind/the-shadow-road.webp` |
| ✓ | **The Shared Cup** | strength 4 · Cast aimed 3 Poisoned 1 (3) | `spells/mind/the-shared-cup.webp` |
| ✓ | **The Shut Mouth** | strength 2 · Cast range 3 Silenced (2) | `spells/mind/the-shut-mouth.webp` |
| ✓ | **The Small Pact** | strength 1 · the god grants the favour written on your pact | `spells/mind/the-small-pact.webp` |
| ✓ | **The Sphere Entire** | strength 4 · range 3 area 5 whoever enters it or starts a turn in it takes your element's condition | `spells/mind/the-sphere-entire.webp` |
| ✓ | **The Standing Flood** | strength 3 · range 3 area 3 Wet (2) deep water: and its Move is halved | `spells/mind/the-standing-flood.webp` |
| ✓ | **The Standing Offer** | one of the Nine attends the party while they stay | `spells/mind/the-standing-offer.webp` |
| ✓ | **The Standing Ward** | strength 4 · until your next turn no Cast resolves at all, anywhere -- yours too | `spells/mind/the-standing-ward.webp` |
| ✓ | **The Threshold** | one threshold, through the night after the working: nothing hostile crosses it unfelt, and the warder wakes | `spells/mind/the-threshold.webp` |
| ✓ | **The Unbound Tongue** | strength 1 · Shake 1 range 3 Silenced | `spells/mind/the-unbound-tongue.webp` |
| ✓ | **The Unlatched Door** | a door ever opened by one who lived there opens for you | `spells/mind/the-unlatched-door.webp` |
| ✓ | **The Whole Skin** | strength 5 · Graven You may never prepare another spell | `spells/mind/the-whole-skin.webp` |
| ✓ | **The Whole Thread** | strength 5 | `spells/mind/the-whole-thread.webp` |
| ✓ | **Turn Aside** | strength 2 · range 3 one ally's Block counts double against this attack | `spells/mind/turn-aside.webp` |
| ✓ | **Unmake the Ground** | strength 5 · area 99 | `spells/mind/unmake-the-ground.webp` |
| ✓ | **Where It Will Land** | strength 1 | `spells/mind/where-it-will-land.webp` |
| ✓ | **Wrong Face** | strength 2 · Cast Dazed (2) | `spells/mind/wrong-face.webp` |

## Miracles — Way of Faith pool

Twelve gods' lesser miracles, handed over by minor nodes.

**57 pieces**, 57 wired up. Suggested path: `cardrpg/art/spells/faith/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **A Hand on the Shoulder** | strength 1 · range 1 Marked (2) | `spells/faith/a-hand-on-the-shoulder.webp` |
| ✓ | **A Word for You** | strength 1 · range 3 Blessed | `spells/faith/a-word-for-you.webp` |
| ✓ | **A Word Withdrawn** | strength 1 · Lift range 3 Blessed or Cursed | `spells/faith/a-word-withdrawn.webp` |
| ✓ | **All at Once** | strength 2 · area 2 every ally within 2 may Move their full value, at once, now · costs 2 Burn | `spells/faith/all-at-once.webp` |
| ✓ | **Alone on the Road** | strength 1 · Heal 1 | `spells/faith/alone-on-the-road.webp` |
| ✓ | **Bear It for Them** | strength 2 · range 3 move one condition off an ally and onto yourself | `spells/faith/bear-it-for-them.webp` |
| ✓ | **Breath for the Dying** | strength 5 · every ally at 0 Health stands at half Health. You may carry nothing for the rest of the day | `spells/faith/breath-for-the-dying.webp` |
| ✓ | **Everyone Wears His Face** | strength 5 · range 3 until your next turn each attack they make targets another enemy | `spells/faith/everyone-wears-his-face.webp` |
| ✓ | **Full Belly** | strength 1 · the party's next rest returns one extra token | `spells/faith/full-belly.webp` |
| ✓ | **Grey Judgement** | strength 2 · range 1 a Judged adjacent enemy acts last this round | `spells/faith/grey-judgement.webp` |
| ✓ | **Half a Truth** | strength 2 · until your next turn enemies act as though one ally you name were not there | `spells/faith/half-a-truth.webp` |
| ✓ | **Lay On** | strength 1 · Heal 2 range 3 | `spells/faith/lay-on.webp` |
| ✓ | **Measure of the Debt** | strength 2 · a Judged enemy that dies this round: you gain 3 Health | `spells/faith/measure-of-the-debt.webp` |
| ✓ | **Name the Guilty** | strength 1 · range 6 Judged (1) | `spells/faith/name-the-guilty.webp` |
| ✓ | **No Step Back** | strength 2 · Block 2 area 2 | `spells/faith/no-step-back.webp` |
| ✓ | **Nobody's Friend** | strength 2 · range 3 until your next turn none of its allies may Heal it, take a hit for it, or redirect a hit from it | `spells/faith/nobodys-friend.webp` |
| ✓ | **Stand Where I Stand** | strength 1 · range 1 Unbowed (1) adjacent allies cannot be reduced below 1 Health · costs 2 Health | `spells/faith/stand-where-i-stand.webp` |
| ✓ | **Steady the Hand** | strength 1 · Lift range 3 Compelled | `spells/faith/steady-the-hand.webp` |
| ✓ | **Taste of the Rot** | strength 1 · Cast +1 range 1 Off Balance (1) · costs 1 Taint | `spells/faith/taste-of-the-rot.webp` |
| ✓ | **The Air Between** | strength 4 · until your next turn, each ally's first reaction costs no Stamina | `spells/faith/the-air-between.webp` |
| ✓ | **The Amber District** | strength 5 · until the fight ends every adjacent ally shares your armour and Block, and damage dealt to them is dealt to you instead | `spells/faith/the-amber-district.webp` |
| ✓ | **The Blessed Furrow** | one barren field carries one crop | `spells/faith/the-blessed-furrow.webp` |
| ✓ | **The Body Made Clean** | strength 5 · every ally is healed to full and every condition is Lifted and Shaken off. Your action deck is 6 cards for the rest of the day | `spells/faith/the-body-made-clean.webp` |
| ✓ | **The Brewer's Tithe** | strength 2 · Tainting 2 slow: a disease, not a poison | `spells/faith/the-brewers-tithe.webp` |
| ✓ | **The Clean Field** | strength 4 · until your next turn no enemy may play a secondary | `spells/faith/the-clean-field.webp` |
| ✓ | **The Close Work** | strength 2 · adjacent: an enemy's Strike hits the nearest other enemy instead | `spells/faith/the-close-work.webp` |
| ✓ | **The Driven Out** | strength 4 · range 3 Compelled (1) and you gain Block 3 for each enemy Compelled | `spells/faith/the-driven-out.webp` |
| ✓ | **The Grey Hour** | strength 4 · range 1 Halted (1) | `spells/faith/the-grey-hour.webp` |
| ✓ | **The Land Beneath** | strength 5 · area 2 every enemy within 2 is gone until then. You are Prone | `spells/faith/the-land-beneath.webp` |
| ✓ | **The Lie That Held** | strength 5 · a lie named before the fight is true, for as long as you spend a secondary each round | `spells/faith/the-lie-that-held.webp` |
| ✓ | **The Line Holds** | strength 4 · range 1 Anchored (1) · costs 2 Health | `spells/faith/the-line-holds.webp` |
| ✓ | **The Mask of the Captain** | strength 4 · range 3 on a failed save with Presence 5 or Wits 6, the enemy obeys you for a round -- you play its turn | `spells/faith/the-mask-of-the-captain.webp` |
| ✓ | **The Narrow Path** | strength 1 · your miracles cost 1 slot less (min 1) | `spells/faith/the-narrow-path.webp` |
| ✓ | **The Orchard** | strength 4 · Heal 4 and sheds one condition | `spells/faith/the-orchard.webp` |
| ✓ | **The Outcast's Road** | the party cannot be tracked or asked after while they keep walking | `spells/faith/the-outcasts-road.webp` |
| ✓ | **The Planted Word** | strength 1 · one enemy type cannot play reactions, for as long as you spend a secondary each round | `spells/faith/the-planted-word.webp` |
| ✓ | **The Poisoned Well** | strength 4 · Tainting 1 blast 3 fast | `spells/faith/the-poisoned-well.webp` |
| ✓ | **The Sea Decides** | strength 5 · shuffle every Fate deck on the field into one; everyone draws from it | `spells/faith/the-sea-decides.webp` |
| ✓ | **The Sea Takes Back** | strength 1 · Cast +1 range 3 | `spells/faith/the-sea-takes-back.webp` |
| ✓ | **The Second Dose** | strength 1 · range 1 Poisoned 1 (2) | `spells/faith/the-second-dose.webp` |
| ✓ | **The Second Face** | strength 1 · read one enemy's intent card for this round before anyone acts | `spells/faith/the-second-face.webp` |
| ✓ | **The Second Thought** | strength 1 · range 3 Dazed (1) | `spells/faith/the-second-thought.webp` |
| ✓ | **The Shield Line** | strength 2 · range 1 adjacent allies gain your armour as Block · costs 1 Health | `spells/faith/the-shield-line.webp` |
| ✓ | **The Silent Knife** | strength 5 · range 1 an enemy unaware of you, one that has not yet acted this fight, is dead on a failed save. No Fate draw. An Elite or a boss is ... | `spells/faith/the-silent-knife.webp` |
| ✓ | **The Slow Failure** | strength 5 · Tainting 3 · costs 2 Taint | `spells/faith/the-slow-failure.webp` |
| ✓ | **The Slow Mercy** | strength 3 · range 3 healed to full | `spells/faith/the-slow-mercy.webp` |
| ✓ | **The Spring Tide** | strength 4 · until your next turn every ally draws Fate twice on each action: both cards' values add together, and a Miss or a Critical on either c... | `spells/faith/the-spring-tide.webp` |
| ✓ | **The Turning Tide** | strength 2 · range 3 an ally redraws a Fate card and keeps the second. The Cursed is yours | `spells/faith/the-turning-tide.webp` |
| ✓ | **The Unnamed Grave** | one burial nobody can find, name or ask after | `spells/faith/the-unnamed-grave.webp` |
| ✓ | **The War Drum** | strength 4 · area 2 every ally within 2 plays one extra primary, now · costs 3 Burn | `spells/faith/the-war-drum.webp` |
| ✓ | **The Washing of the Dead** | one body laid properly: nothing of them walks or answers | `spells/faith/the-washing-of-the-dead.webp` |
| ✓ | **The Weight of It** | strength 2 · range 6 a Judged enemy's armour counts 0 against everyone until your next turn | `spells/faith/the-weight-of-it.webp` |
| ✓ | **The Whole Cloth** | strength 4 · one enemy type believes the party are its own, for as long as you spend a secondary each round | `spells/faith/the-whole-cloth.webp` |
| ✓ | **Undertow** | strength 2 · Cast range 3 blast 2 Wet (1) every target is moved 1 square you choose | `spells/faith/undertow.webp` |
| ✓ | **Valtor's Own** | strength 5 · for the rest of the fight you play a primary and two secondaries each turn · costs 1 Burn | `spells/faith/valtors-own.webp` |
| ✓ | **What Does Not Die** | strength 3 · drop to 1 instead of 0, and lose a spell slot for good | `spells/faith/what-does-not-die.webp` |
| ✓ | **What Grows Out of Us** | strength 5 · every ally stands at full Health, and an ally who died in this fight stands with them | `spells/faith/what-grows-out-of-us.webp` |

## Conditions

**A condition looks like a deck to a player and each one looks like a card**, which is the whole of the case: the pile sits face down beside the action deck wearing a back of its own, and until today every card in it was blank paper with a word on it. They were on no shelf, so the brief reported the game fully drawn while twenty-five cards a player reads every fight had nothing on them.

**Draw the condition and never the sufferer.** One picture serves a goblin, a dragon and the player, so a figure in the frame is the wrong figure for three quarters of the table — the same constraint the intent deck works under. Each of these is one object or one gesture, close, with the body kept out or cropped to a limb. It is also the only way twenty-five of them do not arrive as twenty-five people pulling faces.

**34 pieces**, 34 wired up. Suggested path: `cardrpg/art/conditions/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Anchored** | A ship's anchor sunk to its crown in a flagstone floor, the stones heaved and cracked in a ring around it and a severed rope lying slack beside it.... | `conditions/anchored.webp` |
| ✓ | **Blessed** | A thin shaft of outside light falling across a worn stone floor: one bright edge, and no source anywhere in the frame. | `conditions/blessed.webp` |
| ✓ | **Burdened** | A pack strap biting into a dropped shoulder, the cloth bunched where it has pulled. No face and no pack -- strap, shoulder, and the dent. | `conditions/burdened.webp` |
| ✓ | **Burning** | Heavy cloth catching: one corner curling black, the flame eating inward along a line. No figure, no torch, no pyre -- fabric and the edge of the burn. | `conditions/burning.webp` |
| ✓ | **Compelled** | A line of footprints in dust turning hard mid-stride: the last two face a way the first three were not going. No figure, no cord, no hand. | `conditions/compelled.webp` |
| ✓ | **Controlling** | A hand suspended above a tiny dancing shadow, joined by a single taut strand. | `conditions/controlling.webp` |
| ✓ | **Cursed** | A hairline crack running the full height of a plain stone, fine at the top and open at the bottom. Nothing else on the stone. | `conditions/cursed.webp` |
| ✓ | **Dazed** | A struck bell still moving, seen side-on, the ring drawn as doubled edges around the rim. No head, no face, no stars. | `conditions/dazed.webp` |
| ✓ | **Disarmed** | A sword hilt-down in the dirt where it fell and still rocking, with the open hand that dropped it at the top edge of the frame. | `conditions/disarmed.webp` |
| ✓ | **Exposed** | A breastplate strap cut through, the ends hanging apart, the plate swinging away from what it covered. The body only as the shape it is leaving. | `conditions/exposed.webp` |
| ✓ | **Frozen** | A boot taken into a sheet of grey ice, the ice risen past the ankle and holding it. Cut off at the shin; nothing above. | `conditions/frozen.webp` |
| ✓ | **Grappled** | Two hands locked around one forearm from opposite sides, gripping hard enough to mark it. Hands and arm only; no faces and no bodies. | `conditions/grappled.webp` |
| ✓ | **Graven** | Fresh ink worked into a forearm, the lines raised and the skin still angry around them. Close enough that it is skin and ink and nothing else. | `conditions/graven.webp` |
| ✓ | **Halted** | An hourglass lying on its side on bare ground, both bulbs half full and nothing moving between them. No sand falling, no hand, no table. | `conditions/halted.webp` |
| ✓ | **Heckled** | A thumb turned down at the end of a bare arm thrust in from the lower edge, drawn large and crude. Whoever it belongs to is not in the picture. | `conditions/heckled.webp` |
| ✓ | **Imbued** | A pair of open hands held low, lit from inside the skin rather than from the room, the glow strongest at the knuckles and dying at the wrists. No f... | `conditions/imbued.webp` |
| ✓ | **Immune** | A fine plate of polished steel with a spent arrowhead lying flat at its foot, the plate unmarked where the point struck and a faint ring of light s... | `conditions/immune.webp` |
| ✓ | **Invisible** | A doorway with wet footprints coming through it and stopping, the last pair only half printed. Nobody in the frame. | `conditions/invisible.webp` |
| ✓ | **Judged** | A pair of hand-scales hanging still with one pan lower than the other, against bare paper. Nothing in either pan. | `conditions/judged.webp` |
| ✓ | **Marked** | A chalk cross on a plain wooden door, drawn fast and recently, the dust still on the boards beneath it. | `conditions/marked.webp` |
| ✓ | **Off-Balance** | One foot caught on a raised root, the heel already lifting and the weight gone past where it can be recovered. Below the knee only. | `conditions/off-balance.webp` |
| ✓ | **Overloaded** | A pack that has given way: the bottom seam split, its contents going into the dirt. From behind and below, nothing identifiable in what falls. | `conditions/overloaded.webp` |
| ✓ | **Poisoned** | A shallow bowl tipped over on the ground, a dark residue running out of it in one slow line. Nothing drinking, nobody holding it. | `conditions/poisoned.webp` |
| ✓ | **Prone** | Ground seen from very low down: a scatter of grit at eye height and the horizon near the top edge. The viewer is the one who is down. | `conditions/prone.webp` |
| ✓ | **Rallied** | Three boot-heels planted in one line on packed earth, every toe facing the same way and the dust between them unbroken. Below the ankle only -- no ... | `conditions/rallied.webp` |
| ✓ | **Signs of Corruption** | A human hand emerging from a dark wool sleeve. Fine branching veins of amber catch the candlelight in warm sepia ink, an unmistakable trace of othe... | `conditions/signs-of-corruption.webp` |
| ✓ | **Silenced** | A mouth closed in the middle of a word -- nothing but lips and jaw, with a single stroke sealing the line of them. No gag, no hand, no cross. | `conditions/silenced.webp` |
| ✓ | **Slowed** | Thick mud closing over the print of one boot, the print already losing its shape. The foot has gone; the hole it made is what is left. | `conditions/slowed.webp` |
| ✓ | **Stunned** | An open hand falling away from a grip it has lost, fingers still curled to the shape of what they held. The thing itself is out of frame below. | `conditions/stunned.webp` |
| ✓ | **Toxicity** | Three drops cling to the rim of an amber glass vial at dawn. | `conditions/toxicity.webp` |
| ✓ | **Unbowed** | A mooring post driven into wet ground with the earth scoured away all round it, the post itself unmoved and the scour marks running off in every di... | `conditions/unbowed.webp` |
| ✓ | **Unconscious** | An open hand lying palm-up on the ground, fingers slack and apart, the arm running out of frame. Still, and not dead. | `conditions/unconscious.webp` |
| ✓ | **Upkeep** | A single hand raised palm-up in candlelight, holding a heavy yellow curtain off the floor by one corner, the cloth draped so that it suggests a sha... | `conditions/upkeep.webp` |
| ✓ | **Wet** | Water running off a flat surface in one sheet, the last of it beading along the lower edge. No rain, no vessel, no figure. | `conditions/wet.webp` |

## Injuries

**Fourteen slates a character carries for the rest of their life**, and they were on no shelf — so the brief reported the game drawn while the one kind of card a player cannot get rid of had nothing on it.

**Draw what is left behind, never the harm.** Two reasons and they point the same way. One: a figure in the frame is somebody else's character, permanently — the constraint every shelf here works under but the titles, and sharper for an injury than for anything else. Two: a brief that asks for a wound is a brief that comes back refused, and the fix recorded in `ART_REFUSED` is not to soften the wording until it slips through but to draw the right subject.

So each of these is **the thing that compensates, the thing that no longer works, or the record of it**: the eye-patch rather than the eye, the stick rather than the leg, the ledger rather than the debtor. No bodies, no blood, no faces.

**14 pieces**, 14 wired up. Suggested path: `cardrpg/art/injuries/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Bad Leg** | One boot worn through along its outer edge, and a walking stick polished smooth at the grip leaning against it. No feet in frame. | `injuries/bad-leg.webp` |
| ✓ | **Compelled Step** | A single line of muddy footprints crossing a bare stone floor dead straight, passing an open door without turning toward it. The prints alone -- no... | `injuries/compelled-step.webp` |
| ✓ | **Hexed Blood** | A stoppered glass vial of something dark on a slate, and one spilt drop beside it that has eaten a pale ring into the stone. | `injuries/hexed-blood.webp` |
| ✓ | **Hollow Eyes** | A plain wooden mask face-up on a table, its eye-holes cut clean through to the dark grain beneath. Nobody behind it. | `injuries/hollow-eyes.webp` |
| ✓ | **Lost Eye** | A plain cloth eye-patch hooked over the corner of a shaving mirror, the mirror showing only the wall behind. Nobody reflected. | `injuries/lost-eye.webp` |
| ✓ | **Lost Fingers** | A roll of fine engraver's tools in tan leather on cream cloth, the two smallest out of their loops and set apart. Brass and boxwood. | `injuries/lost-fingers.webp` |
| ✓ | **Lost Hand** | A pair of gauntlets on a workbench: the left worn soft and shaped by use, the right still bright and unmarked. Nobody wearing either. | `injuries/lost-hand.webp` |
| ✓ | **Night Fears** | A candle guttering beside a cot nobody is in, the blanket thrown back and the bed empty, the dark of the room pressing on a small ring of light. No... | `injuries/night-fears.webp` |
| ✓ | **Rotted** | A cut loaf low on a scrubbed pale board, the crumb gone dark amber and brown-black right through to the crust. The top bare. | `injuries/rotted.webp` |
| ✓ | **Scarred Face** | A hand-mirror turned face-down on folded linen, a jar of salve open beside it and a clean strip half unrolled. Nothing reflected. | `injuries/scarred-face.webp` |
| ✓ | **Shaken Faith** | A holy symbol on a snapped cord in the bottom of an open satchel, half under a folded prayer sheet. Nobody wearing it. | `injuries/shaken-faith.webp` |
| ✓ | **Shattered Nerves** | A full cup of pale tea alone on a sunlit pine table, low in frame, its surface ringed with fine tremors. Honey and cream, the top bare. Nobody at t... | `injuries/shattered-nerves.webp` |
| ✓ | **The Debt** | An open ledger alone low in frame, pages bright bare cream, one line written in brown ink and the sum column empty. A red wax seal. No hand, no qui... | `injuries/the-debt.webp` |
| ✓ | **The Eager Hand** | An empty scabbard buckled shut on a belt, and across bare boards the sword that belongs in it, point sunk into a plank. | `injuries/the-eager-hand.webp` |

## Features

Always on, so a feature's picture is on the sheet for the character's whole life.

**36 pieces**, 36 wired up. Suggested path: `cardrpg/art/features/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **A Knife in Each Hand** | Two knives, one in each fist. When both weapons in your Strike are Light, the second adds its own Strike line, stabbed or thrown. Nothing Medium or... | `features/a-knife-in-each-hand.webp` |
| ✓ | **Agility Mastery** | +1 on Agility checks and saves. Where to put a foot, decided before you need it. | `features/light-step.webp` |
| ✓ | **Alert** | You draw with advantage on initiative. | `features/alert.webp` |
| ✓ | **Arcane Focus** | +1 to all Cast values. | `features/arcane-focus.webp` |
| ✓ | **Bare-Knuckle** | Your bare-handed Strike is 1 rather than 0. You have done this in the street before. | `features/bare-knuckle.webp` |
| ✓ | **Bulwark** | A second shield in your other hand joins your Defend and your Block, adding its own Defend line. Neither shield may be Heavy, and a weapon never jo... | `features/bulwark.webp` |
| ✓ | **Dressed for It** | Good cloth, a ring on the hand, and the bearing to wear them. On a Presence check two marks of station speak for you together, and both are counted. | `features/dressed-for-it.webp` |
| ✓ | **Empty Hands** | While one of your hands is empty, gain +2 Shadow on obstacles that are people: a mark, a watcher, a crowd. | `features/empty-hands.webp` |
| ✓ | **Good Aim** | +2 range on Ranged and Thrown items. | `features/good-aim.webp` |
| ✓ | **Good Name** | +1 on Presence checks and saves. People have heard of you, and most of it was good. | `features/good-name.webp` |
| ✓ | **Heavy Bones** | +1 on Might checks and saves. Not practice -- there is simply more of you than of other people. | `features/heavy-bones.webp` |
| ✓ | **Light Fingers** | Picks in the fingers, the kit at the belt. On an Agility or Shadow attempt a second tool counts beside the first: the kit with a cloak, or picks on... | `features/light-fingers.webp` |
| ✓ | **Loose Joints** | +1 on Agility checks and saves. You bend where other people brace. | `features/loose-joints.webp` |
| ✓ | **Lore Mastery** | +1 on Lore checks and saves. Somebody has written this down, and you have read them. | `features/well-read.webp` |
| ✓ | **Master's Bench** | Your bench is laid out before the work begins. On a Lore or Wits check a second tool lies ready beside the first, and its bonus counts as well. | `features/masters-bench.webp` |
| ✓ | **Might Mastery** | +1 on Might checks and saves. Lifting, breaking, and not letting go. | `features/hard-hands.webp` |
| ✓ | **No Worse Than That** | Your −2 Fate card reads as ±0. Your luck has a floor, and that is where it is. | `features/no-worse-than-that.webp` |
| ✓ | **Packhorse** | +20 kg carry allowance. | `features/packhorse.webp` |
| ✓ | **Pilgrim's Bundle** | A token on a cord and a symbol in the fist, carried down the same road. On a Lore check the two are held up together, and the second's blessing cou... | `features/pilgrims-bundle.webp` |
| ✓ | **Presence Mastery** | +1 on Presence checks and saves. You have said this before, to a worse room. | `features/well-spoken.webp` |
| ✓ | **Quick** | Action hand size +1, max Stamina -1. | `features/quick.webp` |
| ✓ | **Riding** | You fight from the saddle as well as on foot. Without this feature, attacks you make while mounted draw Fate with disadvantage. | `features/riding.webp` |
| ✓ | **Ritual Magic** | +1 to every ritual check you lead, including mundane stages. | `features/ritual-magic.webp` |
| ✓ | **Seen Worse** | Every dose of Fear you take is one card smaller. Whatever this is, you have stood in front of worse. | `features/seen-worse.webp` |
| ✓ | **Shadow Mastery** | +1 on Shadow checks and saves. Slowly is quietly, and you have the patience for it. | `features/quiet-worker.webp` |
| ✓ | **Sharp Ears** | +1 on Wits checks and saves. You heard it through a door, and you were not listening. | `features/sharp-ears.webp` |
| ✓ | **Small Hands** | +1 on Shadow checks and saves. Narrow fingers, and a wrist that goes where it is pointed. | `features/small-hands.webp` |
| ✓ | **Steady** | Once per fight, the next time you would become Dazed, you don't -- even the Dazed that comes with Poisoned, which still lands and still hurts. · Dr... | `features/steady.webp` |
| ✓ | **Strong** | +1 damage on Strike with Heavy items, but not with a firearm. | `features/strong.webp` |
| ✓ | **The Cold Is Kept** | The Taint your formulas bind does not count towards Signs of Corruption. | `features/the-cold-is-kept.webp` |
| ✓ | **The Marshal's Line** | You and every ally within 1 are Rallied: Defend +1. A Marshal stands in the line. | `features/the-marshals-line.webp` |
| ✓ | **The Slow Measure** | Poisoned that you inflict lasts one round longer. | `features/the-slow-measure.webp` |
| ✓ | **Tough** | +4 max Health. | `features/tough.webp` |
| ✓ | **Two Blades** | A Light weapon in your other hand joins your Strike and adds its own Strike line, and joins your Parry with its Defend line if it has one, as a Par... | `features/two-blades.webp` |
| ✓ | **Two Rooms Ago** | When a fight starts and you are not surprised, you may place one trap, as Set does, on a square next to you before the first round. | `features/two-rooms-ago.webp` |
| ✓ | **Wits Mastery** | +1 on Wits checks and saves. You notice the thing that is about to happen. | `features/quick-eye.webp` |

## Obediences and gifts

**Every vow is a slate on the sheet** (ruled 2026-12-27), so what a god asks and what a lone god gives back is something the player can see and the chat can name. Draw what the vow costs or gives, never the god: one object, one place or one mark.

**20 pieces**, 20 wired up. Suggested path: `cardrpg/art/features/vows/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Anchorite's Obedience** | At each long rest, three approach cards chosen at random are set aside until the next one. The cloister keeps them. · A narrow cell window onto a c... | `features/vows/anchorites-obedience.webp` |
| ✓ | **Brendan's Obedience** | Nothing he gives arrives on the turn you ask for it: every miracle resolves at the start of your next turn at the earliest. · A sealed letter propp... | `features/vows/brendans-obedience.webp` |
| ✓ | **Fagar's Obedience** | Each miracle may be cast once per fight. A trick works once. · A carnival mask left on a stone ledge after the show, the ribbon cut, a scatter of t... | `features/vows/fagars-obedience.webp` |
| ✓ | **Flagellant's Obedience** | One Wild stays in your Fate deck for good. An ecstasy is not a thing you put down. · A knotted scourge hanging from a peg, and below it one fate ca... | `features/vows/flagellants-obedience.webp` |
| ✓ | **Inquisitor's Obedience** | You hold one thing about every ally that the others do not know, and the order may ask you for it. · A small locked iron box with a closed ledger b... | `features/vows/inquisitors-obedience.webp` |
| ✓ | **Sessyfyn's Obedience** | A permanent Miss AND a permanent Critical in your Fate deck. Not one or the other. · A gambler's tray holding exactly two cards turned face down, o... | `features/vows/sessyfyns-obedience.webp` |
| ✓ | **Shieldsworn's Obedience** | You may not give ground: while an ally is nearer the nearest enemy than you are, you may not end a move farther from that enemy. · A round shield p... | `features/vows/shieldsworns-obedience.webp` |
| ✓ | **Solidarity** | His miracles cast on a brother or sister in faith, another who holds Solidarity, keep their preparation: the miracle is not spent. · Two plain clay... | `features/vows/solidarity.webp` |
| ✓ | **The Eternal God's Obedience** | Your action deck holds no more than 12 cards. Swearing forgets action cards until 12 remain, and each new action card afterwards replaces one. · A ... | `features/vows/the-eternal-gods-obedience.webp` |
| ✓ | **The Eternal Spirit's Gift** | The spirit drifts through all the air: his miracles ignore range and cover. · Breath on cold air drifting through an arrow-slit and over a wall, go... | `features/vows/the-eternal-spirits-gift.webp` |
| ✓ | **The Eternal Spirit's Obedience** | You must stay Unburdened, and wear only light body armour. · A suit of plate armour left standing empty in a doorway, and beyond it a light linen s... | `features/vows/the-eternal-spirits-obedience.webp` |
| ✓ | **The First's Gift** | His miracles return what they take: Health drained from a living target comes back to you, Health you take rather than buy. · A shallow bronze bowl... | `features/vows/the-firsts-gift.webp` |
| ✓ | **The First's Obedience** | Your spell slots are capped at 3, for ever. · Three iron rings on a peg and a fourth peg beside them, empty and worn smooth. | `features/vows/the-firsts-obedience.webp` |
| ✓ | **The Grey's Obedience** | Adjacent only. Every miracle of The Grey reaches one square and no further. · A short knife laid in an open palm-sized box lined with grey felt, a ... | `features/vows/the-greys-obedience.webp` |
| ✓ | **The Purple's Obedience** | The first miracle you cast each fight gives you 1 Body Taint. You are the first to taste it, always. · A shallow cup of dark purple wine with one s... | `features/vows/the-purples-obedience.webp` |
| ✓ | **The Yellow's Obedience** | A lie must be kept up: every miracle you cast that lasts past your turn, whichever of the three gods gave it, takes your secondary half on each of ... | `features/vows/the-yellows-obedience.webp` |
| ✓ | **Valtor's Obedience** | Every miracle you cast costs Burn 1 more than it prints. · A taper burning at both ends on an iron stand, the wax dripping from each end into a dis... | `features/vows/valtors-obedience.webp` |
| ✓ | **Vax's Gift** | His miracles need no free hand: the spiked club is the holy symbol. · A spiked club with a wrapped, worn grip, propped upright like an icon in a ni... | `features/vows/vaxs-gift.webp` |
| ✓ | **Vax's Obedience** | Every miracle costs at least 1 Health, and the card may ask more. · A heavy spiked club laid across a wooden bowl, one bright red drop on the rim o... | `features/vows/vaxs-obedience.webp` |
| ✓ | **Vulpet's Obedience** | You may not accept help: no ally may Heal you, take a hit for you, or Shake a condition off you. · A single bedroll unrolled by a small fire at the... | `features/vows/vulpets-obedience.webp` |

## Tactics

**Every title's Tactic is a slate on the sheet** (ruled 2026-12-27, 2026-12-31), kept with its title. How a title stands in a fight, drawn as one moment.

**50 pieces**, 50 wired up. Suggested path: `cardrpg/art/features/tactics/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Alone and Unafraid** | While no ally is within 2, you cannot be Compelled and enemies have disadvantage against you. · The Tactic of Vulpet. A lone priest standing on a w... | `features/tactics/alone-and-unafraid.webp` |
| ✓ | **Already Seen** | You are never surprised, and at the start of any round you may swap your place in the initiative order with a willing ally's. · The Tactic of Divin... | `features/tactics/already-seen.webp` |
| ✓ | **At Home in the Dark** | While you stand in a shadowed square, enemies more than 2 squares away cannot target you at all. · The Tactic of Shadow Magic. A shadow mage half m... | `features/tactics/at-home-in-the-dark.webp` |
| ✓ | **Close Enough to Touch** | Moving into a square adjacent to an enemy ignores difficult ground, and a Strike your arrival sets off deals half damage, rounded down. · The Tacti... | `features/tactics/close-enough-to-touch.webp` |
| ✓ | **Forward Only** | Your Strikes draw Fate with advantage, and so does every attack against you. · The Tactic of Berserker. A berserker wading forward between two enem... | `features/tactics/forward-only.webp` |
| ✓ | **From Behind** | You have advantage against an enemy while one of your allies stands adjacent to it, on its far side from you. · The Tactic of Assassin. A hand on a... | `features/tactics/from-behind.webp` |
| ✓ | **Furthest Forward** | In a fight's first round you act before every enemy. If the fight opens with a surprise round, you act first in that round instead, whichever side ... | `features/tactics/furthest-forward.webp` |
| ✓ | **Immovable** | Forced movement never moves you. · The Tactic of Ironclad. An armoured figure with heels dug into the ground, a charging beast's horns broken again... | `features/tactics/immovable.webp` |
| ✓ | **Never Cornered** | Once a round, when you are attacked, you may Move 1 as a reaction before damage is worked out, paid like any reaction: one upright card from your h... | `features/tactics/never-cornered.webp` |
| ✓ | **Never Leave Them** | When an ally adjacent to you moves away, you may Move 1 as a reaction to follow, paid like any reaction: one upright card from your hand and one St... | `features/tactics/never-leave-them.webp` |
| ✓ | **Never Quite There** | Ranged attacks against you from more than 3 squares have disadvantage. · The Tactic of Glamour. A glamoured figure blurring into three faint copies... | `features/tactics/never-quite-there.webp` |
| ✓ | **Never Where You Looked** | When an enemy's attack on you draws a Miss or deals you no damage, that enemy is Off-Balance until the end of your next turn. · The Tactic of Thief... | `features/tactics/never-where-you-looked.webp` |
| ✓ | **No Second Thought** | When an enemy drops to 0 Health from your Strike, Move 1 at once. · The Tactic of Executioner. An executioner already stepping over a fallen foe, a... | `features/tactics/no-second-thought.webp` |
| ✓ | **No Shelter for the Guilty** | Enemies get no cover against your Casts. · The Tactic of The Eternal God. A priest's pointing finger, and a bright shaft of light falling straight ... | `features/tactics/no-shelter-for-the-guilty.webp` |
| ✓ | **Nobody Falls Beside You** | Forced movement never moves an ally adjacent to you, and an enemy adjacent to you has disadvantage against that ally. · The Tactic of Shieldsworn. ... | `features/tactics/nobody-falls-beside-you.webp` |
| ✓ | **Nobody Knows Where You Are** | Ranged attacks and Casts against you have disadvantage if you have moved since the round began. · The Tactic of The Yellow. A yellow-scarfed figure... | `features/tactics/nobody-knows-where-you-are.webp` |
| ✓ | **Nobody Lies Twice** | When an enemy carrying an opening you put there answers your attack with a reaction, its reduction is halved, rounded down. · The Tactic of Inquisi... | `features/tactics/nobody-lies-twice.webp` |
| ✓ | **Nobody Remembers Your Face** | The first enemy attack on you each fight draws Fate with disadvantage. · The Tactic of Fagar. A cloaked figure turning away under a hood in a crowd... | `features/tactics/nobody-remembers-your-face.webp` |
| ✓ | **Nothing Is Scrap** | Corrode on your armour and Blunt on your weapons, and on those of an ally adjacent to you, are repaired at the end of a fight with no check and no ... | `features/tactics/nothing-is-scrap.webp` |
| ✓ | **Nothing to Prepare** | Silenced does not stop you -- your spells are on your skin, not in your mouth. · The Tactic of Tattoo Magic. A tattooed mage with both hands grippi... | `features/tactics/nothing-to-prepare.webp` |
| ✓ | **One at a Time** | While exactly one enemy is adjacent to you, you have advantage against it. · The Tactic of Duellist. A duellist side-on in a narrow passage, sword ... | `features/tactics/one-at-a-time.webp` |
| ✓ | **One Hand Free** | Casting never needs a hand free. · The Tactic of Half-mage. A half-mage with a sword in one hand and a shield in the other, sparks of a spell flari... | `features/tactics/one-hand-free.webp` |
| ✓ | **Overwatch** | Any upright card in your hand can fire as Overwatch: an enemy that walks into the ground you are watching takes a Strike as a reaction, paid like a... | `features/tactics/overwatch.webp` |
| ✓ | **Past Caring** | While your Health is half or less you cannot be Compelled or Heckled, and your Strikes have advantage. · The Tactic of Flagellant. A bloodied flage... | `features/tactics/past-caring.webp` |
| ✓ | **Ranging** | If you did not Move this turn, your ranged attacks ignore cover. · The Tactic of Artillerist. An artillerist sighting down a long barrel from behin... | `features/tactics/ranging.webp` |
| ✓ | **Roots** | A square you have stood in for a whole round is difficult ground for your enemies, and forced movement never moves you off it. · The Tactic of Bren... | `features/tactics/roots.webp` |
| ✓ | **Something Is Always Listening** | An enemy within 6 of you is never Invisible to you. · The Tactic of Spiritualism. A spiritualist with eyes closed and head tilted, faint pale wisps... | `features/tactics/something-is-always-listening.webp` |
| ✓ | **The Alley** | While both your hands are empty, an enemy adjacent to you may not leave the squares adjacent to you except by forced movement. · The Tactic of Stre... | `features/tactics/the-alley.webp` |
| ✓ | **The Call** | At the start of a round, name a square. The first ally to end a move there draws Fate with advantage on their next attack. · The Tactic of Tacticia... | `features/tactics/the-call.webp` |
| ✓ | **The Charge** | If you moved 3 or more squares in a straight line this turn, the reductions of reactions that answer your Strike are halved, rounded down. · The Ta... | `features/tactics/the-charge.webp` |
| ✓ | **The Crowd Wants Blood** | Your Parry and Block fire on every hit an adjacent enemy lands on you, serious or not. · The Tactic of Gladiator. A gladiator in the sand with arms... | `features/tactics/the-crowd-wants-blood.webp` |
| ✓ | **The Cup Passes** | Taint another figure would put on an ally adjacent to you comes to you instead. · The Tactic of The Purple. A priest drinking from a dark cup while... | `features/tactics/the-cup-passes.webp` |
| ✓ | **The Door** | An enemy that begins its move adjacent to you ends that move as soon as it enters another square adjacent to you. You do not pin them; you stop the... | `features/tactics/the-door.webp` |
| ✓ | **The Drum Does Not Stop** | The reductions of reactions that answer a hit on you are halved, rounded down -- and so are those of reactions that answer your Strike against an e... | `features/tactics/the-drum-does-not-stop.webp` |
| ✓ | **The Empty Cell** | You cannot be Heckled or Compelled, and every dose of Fear, Doubt, Rage, Compulsion or Confusion another figure deals you is one card smaller. · Th... | `features/tactics/the-empty-cell.webp` |
| ✓ | **The Firing Step** | Your ranged attacks never take the ranged-in-melee penalty. · The Tactic of Musketeer. A musketeer stepping back from a lunging blade to put a barr... | `features/tactics/the-firing-step.webp` |
| ✓ | **The House Helps** | Indoors you ignore difficult ground, and you know where every door is before you see it. · The Tactic of Household Magic. A household mage striding... | `features/tactics/the-house-helps.webp` |
| ✓ | **The Line** | While an ally is adjacent to you, forced movement never moves either of you. · The Tactic of Infantry. Two soldiers shoulder to shoulder with shiel... | `features/tactics/the-line.webp` |
| ✓ | **The Line of Vax** | While two or more allies are adjacent to you, each of you is in cover against ranged attacks. · The Tactic of Vax. Three warriors back to back arou... | `features/tactics/the-line-of-vax.webp` |
| ✓ | **The Long Odds** | While two or more enemies are adjacent to you, you draw Fate with advantage. · The Tactic of Gambler. A gambler grinning between two closing enemie... | `features/tactics/the-long-odds.webp` |
| ✓ | **The Running Commentary** | An enemy within 3 of you that would draw Fate with advantage draws normally instead. · The Tactic of Bard. A bard leaning on a post with a lute, mo... | `features/tactics/the-running-commentary.webp` |
| ✓ | **The Sphere Holds** | Your own Blast spares you alone, whatever the card says. · The Tactic of Elemental Magic. A mage standing untouched in the eye of their own blast, ... | `features/tactics/the-sphere-holds.webp` |
| ✓ | **The Standing Guard** | Once a round, a ward that answers a Cast costs no card and no Stamina. It still spends its preparation. · The Tactic of Ward Magic. A ward mage hol... | `features/tactics/the-standing-guard.webp` |
| ✓ | **The Still Point** | If you have not Moved since your last turn began, forced movement never moves you and melee attacks against you have disadvantage. · The Tactic of ... | `features/tactics/the-still-point.webp` |
| ✓ | **The Terms Are Binding** | A condition you have put on an enemy cannot be removed by that enemy's own action. · The Tactic of Demonology. A demonologist's hand pressing a glo... | `features/tactics/the-terms-are-binding.webp` |
| ✓ | **The Tide Comes In** | At the start of each round, move any one willing ally 1 square. · The Tactic of Sessyfyn. A priest with an open hand sweeping sideways like a wave,... | `features/tactics/the-tide-comes-in.webp` |
| ✓ | **Through the Window** | You ignore difficult ground, and no enemy blocks your movement in a square that holds an obstacle. · The Tactic of Burglar. A burglar going feet-fi... | `features/tactics/through-the-window.webp` |
| ✓ | **What Is Left** | At 0 Health you take your Wound as you fall, then keep acting as though at 1 until the end of that round: you are not unconscious, you make no dyin... | `features/tactics/what-is-left.webp` |
| ✓ | **Where the Air Goes** | An item or a card you use to heal or help reaches any ally you can see, ignoring cover and range. · The Tactic of The Eternal Spirit. A priest brea... | `features/tactics/where-the-air-goes.webp` |
| ✓ | **Your Own Blood Is Nearest** | You never take disadvantage for casting with an enemy adjacent. · The Tactic of Blood Magic. A blood mage pressing a palm to their own chest, a fai... | `features/tactics/your-own-blood-is-nearest.webp` |

## Items

The largest group and the least urgent: an item is named on a sheet far more often than it is looked at. A generic picture per KIND would serve until there is art per item.

**191 pieces**, 191 wired up. Suggested path: `cardrpg/art/items/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Accuser's Ring** | Wonder · It is cold on the finger that points. · One enemy within 3 is Judged (1). | `items/accusers-ring.webp` |
| ✓ | **Aecht's Obol** | Power · When you go down, you are Blessed. Once per long rest. · A silver coin worn smooth, with a skull on both faces and no denomination. | `items/aechts-obol.webp` |
| ✓ | **Amulet of the Mended Thread** | Wonder · A knotted thread in amber. The knot is tied, not drawn. · When you would drop to 0 Health, drop to 1 instead. | `items/amulet-of-the-mended-thread.webp` |
| ✓ | **Antidote** | Consumable · Charcoal, milk thistle and something the brewer will not name. | `items/antidote.webp` |
| ✓ | **Arming Sword** | Weapon · A plain single-handed blade. Every town has a smith who makes them. | `items/arming-sword.webp` |
| ✓ | **Arquebus** | Weapon · Loud, slow, and it does not care what you are wearing. | `items/arquebus.webp` |
| ✓ | **Assassin's Tincture** | Poison · Apply with a Ready. Next Strike that hits: Poisoned 1 (2), beginning at the start of their next turn. No save. · They finish the sentence ... | `items/assassins-tincture.webp` |
| ✓ | **Balanced Dagger** | Make · Weighted at the tang. It goes where you looked. | `items/balanced-dagger.webp` |
| ✓ | **Bear Trap** | Consumable · Sprung steel, two rows of teeth and a plate between them. It weighs what it does for a reason. | `items/bear-trap.webp` |
| ✓ | **Beggar's Bowl** | Wonder · Whatever is dropped in it stops being anybody's. · Lift Blessed or Cursed from anyone adjacent. | `items/beggars-bowl.webp` |
| ✓ | **Black Lotus** | Poison · Apply with a Ready. Next Strike that hits: Poisoned 3 (2), save with Might 7 or Agility 8. · Illegal in every district, which is how you k... | `items/black-lotus.webp` |
| ✓ | **Blade of the Eager Hand** | Wonder · It wants to be swung and it is not fussy about at what. | `items/blade-of-the-eager-hand.webp` |
| ✓ | **Blade Venom** | Poison · Apply with a Ready. Next Strike that hits: Poisoned 1 (2), save with Might 3 or Agility 4. · Brewed from something that was already unplea... | `items/blade-venom.webp` |
| ✓ | **Blood-Tax Seal** | Wonder · Cast +1. The first Cast of each fight puts 1 Taint in your deck. · Red wax over a thumbprint that is not yours, set in a ring of plain iron. | `items/blood-tax-seal.webp` |
| ✓ | **Blunt Head** | Ammunition · Bow or crossbow. The target is Off-Balance (1). No save. · No point at all, which is the point. | `items/blunt-head.webp` |
| ✓ | **Bodkin Points** | Ammunition · Bow or crossbow. Ignores 2 armour. · A square spike, hardened. It is looking for a gap and will make one. | `items/bodkin-points.webp` |
| ✓ | **Boots of the Long Step** | Wonder · The soles are never quite worn in the same places twice. · Teleport to any square you can see within 6. | `items/boots-of-the-long-step.webp` |
| ✓ | **Bottle of Borrowed Pain** | Potion · It does not heal you. It postpones you. | `items/bottle-of-borrowed-pain.webp` |
| ✓ | **Brewer's Reserve** | Potion · The brewer keeps a cask of it back and will not say what is in it. | `items/brewers-reserve.webp` |
| ✓ | **Brigandine** | Armour · Blocks Sidestep reactions. · Plates riveted between canvas. Heavy enough that you stop dodging. | `items/brigandine.webp` |
| ✓ | **Buckler** | Shield · A fist-sized iron plate. Better than the hand behind it. | `items/buckler.webp` |
| ✓ | **Burst Skin** | Consumable · A seam-split waterskin, kept full. Cheap, heavy, and worth a great deal once. | `items/burst-skin.webp` |
| ✓ | **Cairn Stone** | Wonder · Set it down and the ground agrees to be taller. | `items/cairn-stone.webp` |
| ✓ | **Caltrops** | Consumable · A handful of iron, however it lands. | `items/caltrops.webp` |
| ✓ | **Chalked Shaft** | Ammunition · Bow or crossbow. The target is Marked (1). No save. · It leaves a smear that everyone can see and nobody can wipe off. | `items/chalked-shaft.webp` |
| ✓ | **Chitin Gorget** | Wonder · When somebody attacks you, their weapon strikes for 1 less until it is repaired. Twice a fight. · A beetle's shoulder plate, cut down and ... | `items/chitin-gorget.webp` |
| ✓ | **Choke Jar** | Consumable · Sealed with wax, with a pin on a thread. The Purple's recipe, three copies down. | `items/choke-jar.webp` |
| ✓ | **Clay Sump** | Ward · Spend during The Silver Sieve to guard one attempt against Residue or Spoiled. · An unglazed bowl, thrown badly on purpose. Good clay does n... | `items/clay-sump.webp` |
| ✓ | **Cleansing Draught** | Consumable · A temple brews it and does not sell it gladly. | `items/cleansing-draught.webp` |
| ✓ | **Climbing Rope** | Tool · Fifty feet of hemp. Nobody falls alone. | `items/climbing-rope.webp` |
| ✓ | **Cloak of Nettles** | Wonder · When somebody attacks you, they are Off-Balance (1), no save. Twice a fight. · Green-grey and perfectly ordinary until somebody reaches th... | `items/cloak-of-nettles.webp` |
| ✓ | **Cloak of the Grey** | Wonder · It is the colour of whatever is behind it. · Become Invisible (1). | `items/cloak-of-the-grey.webp` |
| ✓ | **Company Standard** | Standard · A pole, a crossbar, and somebody's colours. It has never hurt anybody. | `items/company-standard.webp` |
| ✓ | **Courier's Boots** | Wonder · While worn, Light Feet is in your deck. · Thin soles, and no dust on them however far you have come. | `items/couriers-boots.webp` |
| ✓ | **Cracked Spyglass** | Wonder · At the start of a fight, you Foresee the enemy type nearest you: its intent card for the first round. · The crack does not matter. What yo... | `items/cracked-spyglass.webp` |
| ✓ | **Crossbow** | Weapon · Anyone can be taught one in a week, which is why lords dislike them. | `items/crossbow.webp` |
| ✓ | **Crown of the Quiet Mind** | Wonder · Thin gold. Nothing in your head hurries while it is on. | `items/crown-of-the-quiet-mind.webp` |
| ✓ | **Culverin** | Weapon · Emplaced: it does not count toward your carry, and your Move is 0 while it is in your hands. Two Readies to reload. · A long bronze gun on... | `items/culverin.webp` |
| ✓ | **Dagger** | Weapon · Short, quick, and easy to hide. | `items/dagger.webp` |
| ✓ | **Deep Pockets** | Wonder · More in them than went in, and never what you wanted. | `items/deep-pockets.webp` |
| ✓ | **Discriminating Wand** | Wonder · Your Blasts count as Aimed. · It knows whose side everyone is on, which is more than most people do. | `items/discriminating-wand.webp` |
| ✓ | **Doubled Components** | Ward · Spend in place of a Clay Sump during The Silver Sieve to guard the whole attempt against Residue or Spoiled, not only one card. · Everything... | `items/doubled-components.webp` |
| ✓ | **Draught of Borrowed Dawn** | Potion · For a moment you remember how it felt to wake up rested. | `items/draught-of-borrowed-dawn.webp` |
| ✓ | **Draught of Lead** | Potion · Heavier than it looks, and so are you now. | `items/draught-of-lead.webp` |
| ✓ | **Draught of Second Breath** | Potion · One swallow and your lungs believe the fight has just started. | `items/draught-of-second-breath.webp` |
| ✓ | **Draught of the Hollow** | Potion · It empties something you were not keeping track of. | `items/draught-of-the-hollow.webp` |
| ✓ | **Dreamwort Tin** | Wonder · Wits +1 on what the dream showed you. The first check after each rest puts 1 Taint in your deck. · A flat tin of brown seeds that smell of... | `items/dreamwort-tin.webp` |
| ✓ | **Drowned Bell** | Wonder · It rings wet. There is no water in it. · Everything within 2 is Wet (1). | `items/drowned-bell.webp` |
| ✓ | **Drowsing Oil** | Poison · Apply with a Ready. Next Strike that hits: Dazed (2), save with Might 3 or Agility 4. · It does not kill. It makes a man slow about object... | `items/drowsing-oil.webp` |
| ✓ | **Elixir of the Long Night** | Potion · It lends. It is very clear about lending. | `items/elixir-of-the-long-night.webp` |
| ✓ | **Exalted Vessel** | Vessel · An ornate brass lamp closed with three wax seals. | `items/exalted-vessel.webp` |
| ✓ | **Far-sight Monocle** | Wonder · Your Ranged items' range is doubled. · Ground by somebody who had opinions about distance. | `items/far-sight-monocle.webp` |
| ✓ | **Fine Clothes** | Station · Cut well enough that nobody asks who you are. | `items/fine-clothes.webp` |
| ✓ | **Fine Longsword** | Make · A smith's mark near the hilt, and worth asking after. | `items/fine-longsword.webp` |
| ✓ | **Fire Wand** | Implement · Blackened at the tip, and warm even unused. | `items/fire-wand.webp` |
| ✓ | **Firepot** | Consumable · Pitch and naphtha in a clay shell. It keeps burning. | `items/firepot.webp` |
| ✓ | **Flask of Ink** | Consumable · Cuttlefish black. It finds what is not there to be seen. | `items/flask-of-ink.webp` |
| ✓ | **Flask of Oil** | Consumable · Lamp oil, thrown low. | `items/flask-of-oil.webp` |
| ✓ | **Focus Pendant** | Power · Jeweller's work. The stone is not the point; the setting is. | `items/focus-pendant.webp` |
| ✓ | **Frost-dipped Bolt** | Ammunition · Crossbow. Frozen 1 (1) on a hit, or Frozen 2 (1) if the target is already Frozen. · Cold enough that the quiver frosts around it. | `items/frost-dipped-bolt.webp` |
| ✓ | **Gag of the Nine** | Wonder · Nine knots in a cord. Somebody counted them out loud, once. · One enemy within 3 is Silenced (1), save with Lore 3 or Presence 4. | `items/gag-of-the-nine.webp` |
| ✓ | **Gambler's Coin** | Wonder · It lands how you need it to, which is not the same as how you want it to. · Read 3 on your own Fate deck. | `items/gamblers-coin.webp` |
| ✓ | **Gaming Set** | Station · Dice, a board and a cup. Soldiers will tell a stranger anything over it. | `items/gaming-set.webp` |
| ✓ | **Gauntlet of the Open Palm** | Wonder · Beautifully made, and it will not close. | `items/gauntlet-of-the-open-palm.webp` |
| ✓ | **Gorget of the Turned Blade** | Wonder · While worn, The Turned Blade, a Block 3 reaction card, is in your deck. · Three old cuts in it, none of them deep. | `items/gorget-of-the-turned-blade.webp` |
| ✓ | **Grapnel Bolt** | Ammunition · Crossbow. YOU are pulled to a square adjacent to the target. · Barbed, with fifty feet of silk line. A bolt for closing. | `items/grapnel-bolt.webp` |
| ✓ | **Grave-cap Extract** | Poison · Apply with a Ready. Next Strike that hits: Poisoned 2 (2), save with Might 5 or Agility 6. · The cap grows on what is under the cairn, not... | `items/grave-cap-extract.webp` |
| ✓ | **Great Axe** | Weapon · Cheaper than a greatsword and it does not care. | `items/great-axe.webp` |
| ✓ | **Great Helm** | Armour · Disadvantage on Wits checks and saves while worn. · Safe, and you cannot hear a thing through it. | `items/great-helm.webp` |
| ✓ | **Greater Healing Potion** | Potion · Twice the price of the ordinary sort and rather more than twice the work. | `items/greater-healing-potion.webp` |
| ✓ | **Greater Vessel** | Vessel · A silvered mirror bound by a double braid. | `items/greater-vessel.webp` |
| ✓ | **Greatsword** | Weapon · Four feet of edge. Both hands, and nothing held back. | `items/greatsword.webp` |
| ✓ | **Grey Water** | Potion · Somebody corked it carefully, which is the cruellest part. | `items/grey-water.webp` |
| ✓ | **Guest Token of Echterhof** | Station · Take it off and you are Cursed: the Law stops knowing you. · A sun cross in cheap tin, stamped with a number and a date. | `items/guest-token-of-echterhof.webp` |
| ✓ | **Halberd** | Weapon · Axe, spike and hook on a six-foot shaft. Reaches over the man in front of you. | `items/halberd.webp` |
| ✓ | **Healer's Kit** | Tool · Needle, gut, lint and spirit. | `items/healers-kit.webp` |
| ✓ | **Healing Potion** | Consumable · Thick, red, and tastes of iron. | `items/healing-potion.webp` |
| ✓ | **Heavy Crossbow** | Weapon · Cranked with a windlass. It goes through mail and the man inside it. | `items/heavy-crossbow.webp` |
| ✓ | **Helm of the Watchful** | Wonder · You are never surprised, and you are Immune to Dazed while you wear it: Poisoned does not Daze you either. · Nothing comes at you from a s... | `items/helm-of-the-watchful.webp` |
| ✓ | **Hollow Bolt** | Ammunition · Crossbow. Carries one potion; whatever you hit drinks it. An enemy spits it out with Might 3 or Agility 4. · The shaft unscrews. A fid... | `items/hollow-bolt.webp` |
| ✓ | **Hollow Boots** | Wonder · They sound like a far larger man coming. · Shove an adjacent enemy 2 squares. | `items/hollow-boots.webp` |
| ✓ | **Holy Symbol** | Power · Whose, and how openly, is the only question that matters in Firma. | `items/holy-symbol.webp` |
| ✓ | **Hooked Gauntlet** | Wonder · Three hooks along the knuckle, set the wrong way round. · An adjacent enemy is Disarmed (1), save with Might 3 or Agility 4. | `items/hooked-gauntlet.webp` |
| ✓ | **Hourglass Charm** | Wonder · The sand has not moved since you found it. · Swap your place in the initiative order with a willing ally. | `items/hourglass-charm.webp` |
| ✓ | **Hunting Traps** | Tool · Jaws and a stake. Patience, mostly. | `items/hunting-traps.webp` |
| ✓ | **Hush Stone** | Consumable · A palm of grey stone with a prayer cut into the underside, face down. | `items/hush-stone.webp` |
| ✓ | **Iron Stake** | Ward · Spend during The Ashen Skin to guard one attempt against Backlash or Deeper. · Cold-forged, a foot long, and driven through whatever floor y... | `items/iron-stake.webp` |
| ✓ | **Jeweller's Loupe** | Tool · A glass, a set of fine pliers and a burnisher, in a case the size of a hand. | `items/jewellers-loupe.webp` |
| ✓ | **Kite Shield** | Shield · Long enough to cover the leg a horseman cannot move. | `items/kite-shield.webp` |
| ✓ | **Knotted Thread** | Ward · Spend during The Last Knot to guard one attempt against The Long Way or It Sets. · Red thread, knotted every finger's width, wound on a peg.... | `items/knotted-thread.webp` |
| ✓ | **Lance** | Weapon · A couched lance is a horse's weight arriving at one point. Needs the horse. | `items/lance.webp` |
| ✓ | **Lantern** | Tool · Horn panes and a tallow dip. The squares it lights are not shadowed. | `items/lantern.webp` |
| ✓ | **Leather Armour** | Armour · Boiled and riveted, and it still smells of the tannery. | `items/leather-armour.webp` |
| ✓ | **Lesser Vessel** | Vessel · A small bronze casket with a single seal. | `items/lesser-vessel.webp` |
| ✓ | **Light Helm** | Armour · An open kettle. You can still hear and still see. | `items/light-helm.webp` |
| ✓ | **Locked Casket** | Wonder · Holds one secret. Nobody but you may learn it, by any means. · No hinge, no seam, and a keyhole that is not for a key. | `items/locked-casket.webp` |
| ✓ | **Lockpicks** | Tool · A roll of picks and a torsion wrench, in oiled cloth. | `items/lockpicks.webp` |
| ✓ | **Longbow** | Weapon · A yew stave taller than the archer. No reload -- that is what you are buying. | `items/longbow.webp` |
| ✓ | **Longsword** | Weapon · A plain cruciform blade, kept sharp. | `items/longsword.webp` |
| ✓ | **Loose Cobble** | Wonder · Set it down. The first enemy to enter its square is Off-Balance (1). · It was part of a street once and has not forgiven anyone. | `items/loose-cobble.webp` |
| ✓ | **Mace** | Weapon · Flanged. It does not cut, which is the point against a man in mail. | `items/mace.webp` |
| ✓ | **Mail Shirt** | Armour · Riveted rings to the hip. The soldier's compromise for eight hundred years. | `items/mail-shirt.webp` |
| ✓ | **Mantle of the Unburdened** | Wonder · You are never Burdened or Overloaded, whatever you carry. · Everything you carry belongs to the cloak while you wear it. | `items/mantle-of-the-unburdened.webp` |
| ✓ | **Marching Boots** | Make · Difficult ground costs you no more than open ground. · Nailed soles. Rubble and mud stop being a decision. | `items/marching-boots.webp` |
| ✓ | **Marked Arrowhead** | Wonder · It has not been fired. It does not need to be. · One enemy you can see is Marked (1). | `items/marked-arrowhead.webp` |
| ✓ | **Marshal's Field Colours** | Standard · While held, you have The Marshal's Line: you and every ally within 1 are Rallied. · Regensburg's three walls in silver on black, on a sh... | `items/marshals-field-colours.webp` |
| ✓ | **Masterwork Crossbow** | Make · A steel prod and a goat's-foot lever. It reloads in the hand. | `items/masterwork-crossbow.webp` |
| ✓ | **Matchlock Musket** | Weapon · A rest to fire it from and a minute to load it. Worth both. | `items/matchlock-musket.webp` |
| ✓ | **Matchlock Pistol** | Weapon · One hand, so it goes beside a sword. A brace of them is two shots before a reload. | `items/matchlock-pistol.webp` |
| ✓ | **Mnemonic Stone** | Wonder · While you wear it, your approach deck holds a copy of one approach card you choose as you put it on. · Worn smooth by a thumb that was try... | `items/mnemonic-stone.webp` |
| ✓ | **Moth-wing Fletching** | Ammunition · Bow. This shot ignores cover entirely. · It does not fly straight. It arrives anyway. | `items/moth-wing-fletching.webp` |
| ✓ | **Net** | Weapon · Weighted at the edges. The other half of a trident. | `items/net.webp` |
| ✓ | **Net Bolt** | Ammunition · Crossbow. Grappled (1), save with Might 3 or Agility 4. · A folded net on a blunt head. It opens in the air. | `items/net-bolt.webp` |
| ✓ | **Oil of Mislaid Courage** | Potion · Whatever was going to make you flinch has been taken out. | `items/oil-of-mislaid-courage.webp` |
| ✓ | **Oil-wrapped Shaft** | Ammunition · Bow or crossbow. Burning 1 (2). · Tow and pitch below the head. Lit from the match in your teeth. | `items/oil-wrapped-shaft.webp` |
| ✓ | **Pact Iron** | Wonder · Cold iron takes a debt and holds it for a while. · One Taint card is set aside for the rest of the fight. | `items/pact-iron.webp` |
| ✓ | **Parrying Dagger** | Weapon · A long guard and a notched spine, made to catch a blade rather than find a gap. | `items/parrying-dagger.webp` |
| ✓ | **Philtre of Borrowed Courage** | Potion · Somebody else's nerve, and they are not getting it back. | `items/philtre-of-borrowed-courage.webp` |
| ✓ | **Philtre of the Loose Tongue** | Potion · You will mean to stop talking. | `items/philtre-of-the-loose-tongue.webp` |
| ✓ | **Pike** | Weapon · Eighteen feet. Magnificent in a line and worthless on your own. | `items/pike.webp` |
| ✓ | **Pilgrim's Shoes** | Wonder · While you wear them, you hold one more rest token, and a long rest restores it with the others. · Worn by somebody who got where they were... | `items/pilgrims-shoes.webp` |
| ✓ | **Pilgrim's Token** | Power · Tin, stamped at a shrine. Worth nothing and proof of everything. | `items/pilgrims-token.webp` |
| ✓ | **Plate** | Armour · Blocks Sidestep reactions. · Steel from the neck to the knee, and nothing short of a ball goes through it. | `items/plate.webp` |
| ✓ | **Potion of Iron Skin** | Potion · It goes down like filings and sits there like a breastplate. | `items/potion-of-iron-skin.webp` |
| ✓ | **Potion of Stone** | Potion · Grit in the bottom of the flask, and it settles in you the same way. | `items/potion-of-stone.webp` |
| ✓ | **Potion of the Bear** | Potion · Thick as honey. You will want both hands to lift the bottle. | `items/potion-of-the-bear.webp` |
| ✓ | **Potion of the Hare** | Potion · It tastes of running, which is not a taste anyone can describe. | `items/potion-of-the-hare.webp` |
| ✓ | **Potion of the Owl** | Potion · Your eyes do not change. What they are willing to see does. | `items/potion-of-the-owl.webp` |
| ✓ | **Potion of the Quick Hand** | Potion · You will have put the bottle down before you remember drinking it. | `items/potion-of-the-quick-hand.webp` |
| ✓ | **Proofed Mail** | Make · Tested against a bodkin at ten paces and dented, not pierced. | `items/proofed-mail.webp` |
| ✓ | **Quartermaster's Belt** | Wonder · Everything hangs lighter on it. Nobody knows why and nobody asks twice. | `items/quartermasters-belt.webp` |
| ✓ | **Reaver's Edge** | Wonder · It eats what it meets, slowly, and starts with the armour. | `items/reavers-edge.webp` |
| ✓ | **Reliquary Band** | Power · A splinter of someone's finger under glass. | `items/reliquary-band.webp` |
| ✓ | **Repair Kit** | Tool · Files, rivets, pitch and wire. What acid leaves behind is work, not loss. | `items/repair-kit.webp` |
| ✓ | **Ring of Salt** | Ward · Spend during The Hushed Bell to guard one attempt against It Answers or Not Alone. · A sack of grey sea salt. Poured, not scattered: the lin... | `items/ring-of-salt.webp` |
| ✓ | **Ring of the Open Hand** | Power · You may Cast without a free hand. · Plain silver, worn thin. The gesture is already in it. | `items/ring-of-the-open-hand.webp` |
| ✓ | **Ring of the Ox** | Wonder · While worn, you are Strong. If you are already Strong it lends nothing, and takes nothing when it comes off. · Black iron, far too heavy f... | `items/ring-of-the-ox.webp` |
| ✓ | **Ritual Supplies** | Supplies · Spent when a ritual or working begins. It stands in for every implement and ingredient the group lacks for that working, except a ward. ... | `items/ritual-supplies.webp` |
| ✓ | **Screaming Shaft** | Ammunition · Bow. Dazed (1), save with Presence 3 or Wits 4. · Bored through so the air goes through it wrong. | `items/screaming-shaft.webp` |
| ✓ | **Serpent's Milk** | Poison · Apply with a Ready. Next Strike that hits: Poisoned 0 (2) -- no damage, two rounds without a secondary. · Milked, strained and kept cold. ... | `items/serpents-milk.webp` |
| ✓ | **Serpent's Tooth Ring** | Wonder · A fang set as a stone, still wet at the root. · One adjacent enemy is Poisoned 1 (2). | `items/serpents-tooth-ring.webp` |
| ✓ | **Sessyfyn's Tear** | Relic · Obligation: a permanent Miss AND a permanent Critical in your Fate deck. · Seawater that has not dried in four hundred years. · Any one Fat... | `items/sessyfyns-tear.webp` |
| ✓ | **Shortbow** | Weapon · Horn and sinew, strung short for close country. | `items/shortbow.webp` |
| ✓ | **Signet Ring** | Station · A house, a seal, and somebody who will answer for you. | `items/signet-ring.webp` |
| ✓ | **Silvered Head** | Ammunition · Bow or crossbow. You may target an Invisible enemy you have seen this fight. · Silver remembers what it was aimed at. | `items/silvered-head.webp` |
| ✓ | **Smith-forged Plate** | Make · Blocks Sidestep reactions. · Plate fitted to one body, and every plate a little thinner where the body never needed it. | `items/smith-forged-plate.webp` |
| ✓ | **Smith's Hammer** | Tool · A cross-pein and a sense of what metal wants. | `items/smiths-hammer.webp` |
| ✓ | **Smith's Tools** | Tool · Hammers, tongs, files and a travelling anvil block. The forge is wherever you find one. | `items/smiths-tools.webp` |
| ✓ | **Smoke Bomb** | Consumable · A waxed clay ball, heavier than it looks. | `items/smoke-bomb.webp` |
| ✓ | **Snare Line** | Consumable · Waxed cord, a bent sapling and a toggle. Hunters set a dozen before breakfast. | `items/snare-line.webp` |
| ✓ | **Spear** | Weapon · The cheapest thing that keeps a man at arm's length. | `items/spear.webp` |
| ✓ | **Spike Board** | Consumable · A plank, and the nails driven through it from the other side. | `items/spike-board.webp` |
| ✓ | **Staff of Healing** | Implement · Pale wood, warm to the touch. | `items/staff-of-healing.webp` |
| ✓ | **Staff of the Spoken Word** | Wonder · While held: Scorch is in your book, unprepared, and The Long Formula is in your deck. Put the staff down and both go. · Ash, iron-shod, an... | `items/staff-of-the-spoken-word.webp` |
| ✓ | **Striker Pot** | Consumable · Naphtha, a flint wheel and a spring. Furnace work, and some of the last of it. | `items/striker-pot.webp` |
| ✓ | **Surgeon's Pin** | Wonder · Silver, and it has closed worse than this. · Remove one Wound from an ally. | `items/surgeons-pin.webp` |
| ✓ | **Surveyor's Chain** | Wonder · In a challenge, once a scene, you may reveal a stage's difficulties before anyone commits. · Sixty-six feet of brass links that measure wh... | `items/surveyors-chain.webp` |
| ✓ | **Sword of the Closed Hand** | Wonder · The wrapping is somebody else's hand, and it has been there a long time. | `items/sword-of-the-closed-hand.webp` |
| ✓ | **Sword of the Crowned** | Wonder · Equip it and the Crown of the Quiet Mind is on your head, displacing whatever was there. Sheathe the sword and the crown goes with it. · A... | `items/sword-of-the-crowned.webp` |
| ✓ | **The Black Lantern** | Relic · Every square within 3 is shadowed, your enemies' included. Obligation: you may never carry any other light. · It is lit. You can tell becau... | `items/the-black-lantern.webp` |
| ✓ | **The Bog-Iron Edge** | Relic · Strike 3. Every Strike that lands eats 1 armour off what it hit. Obligation: it is rusting too, and it will not be mended — the GM lowers i... | `items/the-bog-iron-edge.webp` |
| ✓ | **The Club of Vax** | Wonder · Strike 3. Each swing Marks what you swung at, hit or miss. Twice a fight. · Oak and iron, and the spikes are set in the pattern of his sign. | `items/the-club-of-vax.webp` |
| ✓ | **The Hungry Blade** | Relic · Obligation: a bound Body Taint at the end of every fight in which it killed nothing. · It is not sharp. It does not need to be sharp. | `items/the-hungry-blade.webp` |
| ✓ | **The Kit** | Tool · A burglar's whole trade in a roll of canvas, and they never put it down. | `items/the-kit.webp` |
| ✓ | **The Mourning Blade** | Relic · Strike 3, Defend 1. Obligation: it is owed a death it has not had, and it is patient. · Somebody carried this at a funeral and did not put ... | `items/the-mourning-blade.webp` |
| ✓ | **The Pale Crown** | Relic · Obligation: you may never wear armour, and nobody but you may heal you. · Bone, and lighter than bone should be. | `items/the-pale-crown.webp` |
| ✓ | **The Purple's Alembic** | Tool · Every long rest it brews one dose of Blade Venom, if you are not already carrying one. · Glass, lead and a very small fire. The residue at t... | `items/the-purples-alembic.webp` |
| ✓ | **The Quenched Blade** | Wonder · Quenched in something that is still angry about it. | `items/the-quenched-blade.webp` |
| ✓ | **The Questioning Sword** | Wonder · While held, The Long Study is in your approach deck. It asks, and you find you knew. · It has a name etched the length of the fuller, in a... | `items/the-questioning-sword.webp` |
| ✓ | **The Rotted Edge** | Relic · Every Strike that lands puts 1 Taint into what it hit. Obligation: the rot does not tell friend from foe — 1 Taint into your own deck at th... | `items/the-rotted-edge.webp` |
| ✓ | **The Scrivener's Knife** | Wonder · For cutting out what should not have been written. · Prune one card from your action deck for the rest of the day. | `items/the-scriveners-knife.webp` |
| ✓ | **The Sword of Saag et Haar** | Relic · Strike 4. Obligation: the necromancer king knows where it is, and has always known. · The notches are not kills. Somebody has been counting... | `items/the-sword-of-saag-et-haar.webp` |
| ✓ | **The Unquiet Quiver** | Relic · Every arrow and bolt of magical ammunition you carry is within reach, and every one you fire returns to it when the fight ends. Obligation:... | `items/the-unquiet-quiver.webp` |
| ✓ | **Thunder-shot** | Ammunition · Firearm only. The shot is Blast 1 on the target's square. · A paper cartridge of scrap. Nothing else gives a non-caster an area. | `items/thunder-shot.webp` |
| ✓ | **Thunderstone** | Wonder · Throw it down hard. Do not be holding it. · One enemy within 3 is Stunned (1), save with Might 5 or Agility 6. | `items/thunderstone.webp` |
| ✓ | **Tincture of the Clear Eye** | Potion · Cloudy, and it stings going down. | `items/tincture-of-the-clear-eye.webp` |
| ✓ | **Tinker's Thimble** | Wonder · Once a fight or scene, a Burn costs you one card fewer, so a Burn 1 costs nothing. · Brass, and far too small for whoever made it. | `items/tinkers-thimble.webp` |
| ✓ | **Token of the Soot Club** | Wonder · Might +1. · Cooled in a hurry. Whatever was in the mould left the shape of a hand in it. | `items/token-of-the-soot-club.webp` |
| ✓ | **Tower Shield** | Shield · A wall for a man who has decided not to go anywhere. | `items/tower-shield.webp` |
| ✓ | **Travelling Cloak** | Tool · Oiled wool. The difference between a wet night and an unbearable one. | `items/travelling-cloak.webp` |
| ✓ | **Trident** | Weapon · Arena work. The crowd likes the shape of it. | `items/trident.webp` |
| ✓ | **Vagrant's Charm** | Wonder · Catching your breath gives you one more Stamina. · A knot of road-dust and hair. Its owner never sat down. | `items/vagrants-charm.webp` |
| ✓ | **Wand of the Open Guard** | Wonder · Use: one target at range 3 is Off-Balance (1), no save. Three charges, back on a long rest. · Hazel, and worn where a thumb has rubbed it ... | `items/wand-of-the-open-guard.webp` |
| ✓ | **Warden's Seal** | Power · A tower in relief, worn smooth by thumbs that are not yours. | `items/wardens-seal.webp` |
| ✓ | **Warhammer** | Weapon · A beak on one side for the plate and a hammer on the other for the man in it. | `items/warhammer.webp` |
| ✓ | **Weeping Resin** | Poison · Apply with a Ready. Next Strike that hits: the target cannot be healed for 2 rounds. No save. · The wound will not close while it is in th... | `items/weeping-resin.webp` |
| ✓ | **Whetstone of the Last Edge** | Wonder · It takes something back out of a blade that has given everything. · One Spent card returns to your discard. | `items/whetstone-of-the-last-edge.webp` |
| ✓ | **Whistling Shaft** | Ammunition · Bow. The target is Compelled (1) -- at you. · Whoever it passes becomes very interested in who sent it. | `items/whistling-shaft.webp` |
| ✓ | **Winter Cloak** | Wonder · The hem is always a little frozen, in any season. · Everything adjacent to you is Slowed (1). | `items/winter-cloak.webp` |
| ✓ | **Wolf Peak Censer** | Wonder · Every enemy within 1 is Slowed while you hold it. · Pierced iron on a short chain, and the coals in it have never gone out. | `items/wolf-peak-censer.webp` |
| ✓ | **Wooden Shield** | Shield · Banded oak, scarred across the face. | `items/wooden-shield.webp` |

**4 more items are on this shelf and are not commissions.** Each is a cursed forgery of one honest item, and being impossible to tell from it is the whole of what it is: the picture it wears is that item's picture, and it is not drawn twice. `COUNTERFEIT` in `module/content.mjs` is where the pairing is declared.

| Counterfeit | Found as | Wears the picture of | File |
|---|---|---|---|
| **Ring of Open Hands** | a plain silver ring | Ring of the Open Hand | `items/ring-of-the-open-hand.webp` |
| **Cloak of the Grey Road** | a grey travelling cloak | Cloak of the Grey | `items/cloak-of-the-grey.webp` |
| **Boots of the Longer Step** | good boots, barely worn | Boots of the Long Step | `items/boots-of-the-long-step.webp` |
| **Amulet of the Fed Thread** | a knotted thread in amber | Amulet of the Mended Thread | `items/amulet-of-the-mended-thread.webp` |

## NPC gear

Tuned separately from player gear and never offered in a player's picker.

**11 pieces**, 11 wired up. Suggested path: `cardrpg/art/items/npc/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Carved Idol** | Focus | `items/npc/carved-idol.webp` |
| ✓ | **Dark Lantern** | Focus | `items/npc/dark-lantern.webp` |
| ✓ | **Demon's Sigil** | Focus | `items/npc/demons-sigil.webp` |
| ✓ | **Goblin Fetish** | Focus | `items/npc/goblin-fetish.webp` |
| ✓ | **Goblin Shield** | Shield | `items/npc/goblin-shield.webp` |
| ✓ | **Goblin Shortbow** | Weapon | `items/npc/goblin-shortbow.webp` |
| ✓ | **Goblin Spear** | Weapon | `items/npc/goblin-spear.webp` |
| ✓ | **Grave Candle** | Focus | `items/npc/grave-candle.webp` |
| ✓ | **Mole Pick** | Weapon | `items/npc/mole-pick.webp` |
| ✓ | **Tarnkappe** | Wonder · A small grey cap, greasy with age. The Alp will want it back. · Become Invisible (1). | `items/npc/tarnkappe.webp` |
| ✓ | **Troll Club** | Weapon | `items/npc/troll-club.webp` |

## Natural weapons

A mandible, a sting, a tail club and a breath are items like any other — grown rather than carried, which is what the `natural` tag means and why none of them can be disarmed or looted. They sit on a creature's sheet, so they want the same picture an item wants.

**20 pieces**, 20 wired up. Suggested path: `cardrpg/art/items/natural/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Acid Spray** | Natural | `items/natural/acid-spray.webp` |
| ✓ | **Burning Grasp** | Natural | `items/natural/burning-grasp.webp` |
| ✓ | **Claws** | Natural | `items/natural/claws.webp` |
| ✓ | **Crushing Coils** | Natural | `items/natural/crushing-coils.webp` |
| ✓ | **Dragon Jaws** | Natural | `items/natural/dragon-jaws.webp` |
| ✓ | **Draining Bite** | Natural | `items/natural/draining-bite.webp` |
| ✓ | **Elf-Bolt** | Focus | `items/natural/elf-bolt.webp` |
| ✓ | **Fire Spray** | Natural | `items/natural/fire-spray.webp` |
| ✓ | **Grasping Claws** | Natural | `items/natural/grasping-claws.webp` |
| ✓ | **Grave-Cold Hands** | Natural | `items/natural/grave-cold-hands.webp` |
| ✓ | **Heavy Mandibles** | Natural | `items/natural/heavy-mandibles.webp` |
| ✓ | **Killing Frost** | Natural | `items/natural/killing-frost.webp` |
| ✓ | **Mandibles** | Natural | `items/natural/mandibles.webp` |
| ✓ | **Nip** | Natural | `items/natural/nip.webp` |
| ✓ | **Sting** | Natural | `items/natural/sting.webp` |
| ✓ | **Tail Club** | Natural | `items/natural/tail-club.webp` |
| ✓ | **Thrown Stone** | Natural | `items/natural/thrown-stone.webp` |
| ✓ | **Troll Fists** | Natural | `items/natural/troll-fists.webp` |
| ✓ | **Tusks** | Natural | `items/natural/tusks.webp` |
| ✓ | **Uncanny Touch** | Natural | `items/natural/uncanny-touch.webp` |

## Creature tokens

**The one piece of art per creature**, and the only group here that is not a card. It goes in both of Foundry's slots — the portrait on the sheet and the token on the map — because they are the same creature and two files is one to forget. Health, armour, speed and gear are given so the picture can be the right size and carry the right weapon; the line after the dash is the creature's own description, written when it was.

**119 pieces**, 119 wired up. **1:1, 512 × 512, transparent.** Suggested path: `cardrpg/art/tokens/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Alp** | Health 12 · speed 4 · Draining Bite, Tarnkappe — a small hunched night-thing wearing a shabby grey cap pulled low -- the Tarnkappe, and it is the o... | `tokens/alp.webp` |
| ✓ | **Animated Object** | Health 8 · armour 1 · speed 3 · Claws — a carved oak stool with four crooked feet, caught in mid-stride | `tokens/animated-object.webp` |
| ✓ | **Armoured Slug** | Health 16 · armour 4 · speed 1 · Acid Spray — slow, armoured, and it does not need to reach you | `tokens/armoured-slug.webp` |
| ✓ | **Armoured Slug Spitter** | Health 12 · armour 3 · speed 2 · Acid Spray — A Armoured Slug: slow, armoured, and it does not need to reach you This one thinner shell, longer rea... | `tokens/armoured-slug-spitter.webp` |
| ✓ | **Artillerist** | Health 14 · armour 1 · speed 2 · Matchlock Musket, Brigandine — A Guild Engineer: an engineer caught at the work rather than at the gun: sleeves ro... | `tokens/artillerist.webp` |
| ✓ | **Baal Fagor** | Health 68 · armour 5 · speed 5 · Burning Grasp, Fire Spray, Demon's Sigil — a demon that became a god: enormous, horned, cracked black hide with fi... | `tokens/baal-fagor.webp` |
| ✓ | **Bandit** | Health 8 · speed 4 · Arming Sword, Leather Armour — one roadside robber in mismatched gear: a good sword, a bad coat, a hood or a scarf across the ... | `tokens/bandit.webp` |
| ✓ | **Berserker** | Health 14 · speed 5 · Great Axe — bare-armed and unarmoured, a great axe in both hands, hair matted and the pupils wrong. Pelts at the shoulder rat... | `tokens/berserker.webp` |
| ✓ | **Black Circle** | Health 14 · armour 1 · speed 3 · Arming Sword, Mail Shirt — a plain dark coat over mail, gloves, a flat wide hat, a sheaf of papers in one hand. Re... | `tokens/black-circle.webp` |
| ✓ | **Blind Worm** | Health 14 · armour 2 · speed 3 · Heavy Mandibles — a thick blind tube of segmented muscle, heavy mandibles at the head end and no eyes anywhere on ... | `tokens/blind-worm.webp` |
| ✓ | **Blind Worm Elder** | Health 24 · armour 3 · speed 3 · Heavy Mandibles — A Blind Worm: a thick blind tube of segmented muscle, heavy mandibles at the head end and no eye... | `tokens/blind-worm-elder.webp` |
| ✓ | **Burrower** | Health 18 · armour 2 · speed 5 · Mandibles — one great pale ringed worm, as thick as a barrel, blind, with a ring of rasping plates where a face wo... | `tokens/burrower.webp` |
| ✓ | **Burrower Brood Mother** | Health 30 · armour 3 · speed 3 · Mandibles — A Burrower: one great pale ringed worm, as thick as a barrel, blind, with a ring of rasping plates whe... | `tokens/burrower-brood-mother.webp` |
| ✓ | **Changeling** | Health 8 · speed 4 · Nip — a byting: child-sized and child-shaped and not a child -- the proportions a little off, the head a little large, the han... | `tokens/changeling.webp` |
| ✓ | **Chupacabra** | Health 10 · armour 1 · speed 7 · Draining Bite — a lean hairless quadruped, grey and leathery, with a ridge of stiff spines down the back, a long m... | `tokens/chupacabra.webp` |
| ✓ | **Cult Priest** | Health 14 · armour 1 · speed 4 · Carved Idol, Mace — A Cultist: one worshipper of something local and unofficial: plain robes over ordinary clothes... | `tokens/cult-priest.webp` |
| ✓ | **Cultist** | Health 8 · speed 4 · Carved Idol, Dagger — one worshipper of something local and unofficial: plain robes over ordinary clothes, a crude carved figu... | `tokens/cultist.webp` |
| ✓ | **Dhampir** | Health 14 · armour 1 · speed 5 · Draining Bite — a living person, which is the point: a lean traveller in worn coat and boots, nothing undead about... | `tokens/dhampir.webp` |
| ✓ | **Div** | Health 38 · armour 3 · speed 3 · Burning Grasp — a giant of the Persian stories: horned, tusked, skin like cracked basalt with heat in the splits, ... | `tokens/div.webp` |
| ✓ | **Djinn** | Health 24 · armour 1 · speed 6 · Demon's Sigil, Fire Spray — a person, and a whole one: two legs, two feet, two hands, a face that holds still. Fin... | `tokens/djinn.webp` |
| ✓ | **Doomfly** | Health 12 · armour 1 · speed 7 · Nip — transport: it is how everything else arrived | `tokens/doomfly.webp` |
| ✓ | **Dragon** | Health 50 · armour 5 · speed 6 · Dragon Jaws, Fire Spray — the biggest thing in the bestiary: a long-bodied winged worm, more serpent than lizard, ... | `tokens/dragon.webp` |
| ✓ | **Draugr** | Health 30 · armour 3 · speed 3 · Grave-Cold Hands — a barrow-dweller: a corpse swollen far past the size it was alive, hel-bla -- the blue-black of... | `tokens/draugr.webp` |
| ✓ | **Ecstatic** | Health 14 · speed 5 · Warhammer — A Flagellant: stripped to the shoulders under a rough habit, back and shoulders a mess of old and new scourging, ... | `tokens/ecstatic.webp` |
| ✓ | **Elemental Servant** | Health 12 · armour 1 · speed 4 · Claws — a twisting figure of river water and round stones, foam at its shoulders | `tokens/elemental-servant.webp` |
| ✓ | **Elf** | Health 16 · armour 1 · speed 5 · Elf-Bolt, Uncanny Touch — an alva of the Nordic kind, not a tall archer: slight, pale and barefoot in a thin shift... | `tokens/elf.webp` |
| ✓ | **Estrie** | Health 16 · armour 1 · speed 6 · Draining Bite — a woman at a glance and not on a second look: hair unbound and far too long, moving as though in w... | `tokens/estrie.webp` |
| ✓ | **Fahlas** | Health 60 · armour 4 · speed 4 · Grave Candle, Arming Sword — a human king who did not stop: court dress four centuries out of fashion and perfectl... | `tokens/fahlas.webp` |
| ✓ | **Familiar** | Health 6 · speed 5 · Nip — a hare, and anatomically exactly a hare: **four legs, no more and no fewer**, every limb and joint where a hare's belong... | `tokens/familiar.webp` |
| ✓ | **Five Legs** | Health 15 · armour 2 · speed 4 · Claws — FIVE-FOLD RADIAL: five identical limbs spaced evenly around a domed carapace, no head and no front or back... | `tokens/five-legs.webp` |
| ✓ | **Five Legs Adjutant** | Health 12 · armour 2 · speed 4 · Claws — A Five Legs: FIVE-FOLD RADIAL: five identical limbs spaced evenly around a domed carapace, no head and no ... | `tokens/five-legs-adjutant.webp` |
| ✓ | **Flagellant** | Health 10 · speed 4 · Mace — stripped to the shoulders under a rough habit, back and shoulders a mess of old and new scourging, a knotted cord at t... | `tokens/flagellant.webp` |
| ✓ | **Flat Bug** | Health 5 · armour 1 · speed 3 · Mandibles — a low broad arachnid plated front to back, EIGHT legs splayed under a flat shell. No goblin and no huma... | `tokens/flat-bug.webp` |
| ✓ | **Flat Bug Runner** | Health 4 · speed 5 · Mandibles — A Flat Bug: a low broad arachnid plated front to back, EIGHT legs splayed under a flat shell. No goblin and no hum... | `tokens/flat-bug-runner.webp` |
| ✓ | **Flat Bug Shieldline** | Health 7 · armour 2 · speed 2 · Mandibles — A Flat Bug: a low broad arachnid plated front to back, EIGHT legs splayed under a flat shell. No goblin... | `tokens/flat-bug-shieldline.webp` |
| ✓ | **Forest Troll** | Health 20 · armour 2 · speed 4 · Troll Fists — a skogstroll: long-limbed and hunched, hide like wet bark with lichen in the seams, a cow's tail it ... | `tokens/forest-troll.webp` |
| ✓ | **Gheul** | Health 14 · armour 1 · speed 5 · Draining Bite — a graveyard demon: man-high and man-shaped and wrong in every joint, grey skin drawn tight over th... | `tokens/gheul.webp` |
| ✓ | **Gnome** | Health 14 · armour 1 · speed 3 · Elf-Bolt, Uncanny Touch — a tomte: knee-high, old-man-faced, grey homespun and a red knitted cap, with a beard far... | `tokens/gnome.webp` |
| ✓ | **Goblin** | Health 5 · speed 3 · Goblin Spear | `tokens/goblin.webp` |
| ✓ | **Goblin Archer** | Health 5 · speed 3 · Goblin Shortbow — A Goblin:  This one it earns Loose by being able to shoot, which the spearman cannot | `tokens/goblin-archer.webp` |
| ✓ | **Goblin Chief** | Health 11 · armour 1 · speed 3 · Goblin Spear, Goblin Shield — A Goblin:  This one kill it and the Cower comes back to everybody else | `tokens/goblin-chief.webp` |
| ✓ | **Goblin Shaman** | Health 6 · speed 2 · Goblin Spear, Goblin Fetish — A Goblin:  This one the elves taught it enough glamour to be dangerous and not enough to be free | `tokens/goblin-shaman.webp` |
| ✓ | **Goblin Warrior** | Health 8 · armour 1 · speed 3 · Goblin Spear, Goblin Shield — A Goblin:  This one the one that does not run: a shield, a shell of discipline, and n... | `tokens/goblin-warrior.webp` |
| ✓ | **God's Spirit** | Health 14 · armour 1 · speed 4 · Balanced Dagger, Leather Armour — A Black Circle: a plain dark coat over mail, gloves, a flat wide hat, a sheaf of... | `tokens/gods-spirit.webp` |
| ✓ | **Grey Assassin** | Health 10 · armour 1 · speed 6 · Balanced Dagger, Blade Venom — a city killer in plain western dress: dark wool coat to the knee, close hood, glove... | `tokens/grey-assassin.webp` |
| ✓ | **Guild Engineer** | Health 12 · speed 3 · Arquebus, Brigandine — an engineer caught at the work rather than at the gun: sleeves rolled over a leather apron, a cloth ca... | `tokens/guild-engineer.webp` |
| ✓ | **Highwayman** | Health 10 · speed 6 · Matchlock Pistol, Arming Sword, Brigandine — A Bandit: one roadside robber in mismatched gear: a good sword, a bad coat, a ho... | `tokens/highwayman.webp` |
| ✓ | **Holy Shield** | Health 18 · speed 3 · Longsword, Kite Shield, Plate, Great Helm — a knight of the order in full plate and a great helm, kite shield up, the faith's... | `tokens/holy-shield.webp` |
| ✓ | **Holy Sword** | Health 18 · armour 1 · speed 4 · Longsword, Mail Shirt, Great Helm — A Holy Shield: a knight of the order in full plate and a great helm, kite shie... | `tokens/holy-sword.webp` |
| ✓ | **Illusory Servant** | Health 1 · speed 4 · Nip — a translucent figure in a long cloak with a second offset outline and empty hood | `tokens/illusory-servant.webp` |
| ✓ | **Imp** | Health 6 · speed 7 · Nip — cat-sized, leathery, bat-winged, all elbows and grin, perched on something it has no business perching on. Drawn small i... | `tokens/imp.webp` |
| ✓ | **Incubus** | Health 18 · armour 1 · speed 5 · Demon's Sigil, Draining Bite — beautiful and subtly over-designed -- the proportions a shade too even, the hair to... | `tokens/incubus.webp` |
| ✓ | **Keres** | Health 8 · speed 6 · Claws — one Greek death-spirit: a dark ragged woman, gaunt, bloodied to the elbow, teeth bared, stooping low over the ground t... | `tokens/keres.webp` |
| ✓ | **Lindworm** | Health 34 · armour 3 · speed 4 · Dragon Jaws, Acid Spray — a wingless serpent-dragon of the Nordic kind: a long heavy body with ONE pair of foreleg... | `tokens/lindworm.webp` |
| ✓ | **Little Folk** | Health 10 · armour 1 · speed 4 · Elf-Bolt, Uncanny Touch — one of the vattar, the underground people: small, grey and earthen, dressed like a poor ... | `tokens/little-folk.webp` |
| ✓ | **Lugat** | Health 22 · armour 2 · speed 3 · Draining Bite — the Albanian kind: bloated and tight-skinned, still wound in its shroud with the wrapping split, m... | `tokens/lugat.webp` |
| ✓ | **Mantiss** | Health 12 · armour 2 · speed 4 · Grasping Claws — EIGHT legs, the front pair long and folded like a mantis's and the other six walking. Upright ove... | `tokens/mantiss.webp` |
| ✓ | **Mantiss Veteran** | Health 18 · armour 3 · speed 4 · Grasping Claws — A Mantiss: EIGHT legs, the front pair long and folded like a mantis's and the other six walking. ... | `tokens/mantiss-veteran.webp` |
| ✓ | **Mega Beetle** | Health 30 · armour 4 · speed 2 · Heavy Mandibles — a wall that walks: the Scrips under its wings are the point of it | `tokens/mega-beetle.webp` |
| ✓ | **Mercenary** | Health 12 · armour 1 · speed 4 · Halberd, Brigandine — a hardened soldier out of the eastern forests: brigandine over travelling clothes, a halberd... | `tokens/mercenary.webp` |
| ✓ | **Mercenary Captain** | Health 18 · speed 4 · Greatsword, Brigandine, Great Helm — A Mercenary: a hardened soldier out of the eastern forests: brigandine over travelling c... | `tokens/mercenary-captain.webp` |
| ✓ | **Mob** | Health 8 · speed 4 · Spear — A Townsfolk, and this one the same working people, no longer leaving: faces front, hands full of whatever was to hand ... | `tokens/mob.webp` |
| ✓ | **Mole Beast** | Health 22 · armour 2 · speed 3 · Tusks — a true mole, enlarged: a barrel of muscle with a pink snout, tiny buried eyes and huge outward-turned digg... | `tokens/mole-beast.webp` |
| ✓ | **Mole Beast Tusker** | Health 30 · armour 3 · speed 3 · Tusks — A Mole Beast: a true mole, enlarged: a barrel of muscle with a pink snout, tiny buried eyes and huge outwa... | `tokens/mole-beast-tusker.webp` |
| ✓ | **Mole Man** | Health 8 · armour 1 · speed 3 · Mole Pick — followers of the Queen of the Dark, and the only burrower that carries a tool | `tokens/mole-man.webp` |
| ✓ | **Mole Man Digger** | Health 8 · armour 1 · speed 3 · Mole Pick — A Mole Man: followers of the Queen of the Dark, and the only burrower that carries a tool This one carr... | `tokens/mole-man-digger.webp` |
| ✓ | **Mole Man Priest** | Health 10 · armour 1 · speed 2 · Mole Pick, Dark Lantern — A Mole Man: followers of the Queen of the Dark, and the only burrower that carries a too... | `tokens/mole-man-priest.webp` |
| ✓ | **Mother Longhand** | Health 72 · armour 4 · speed 5 · Grasping Claws, Elf-Bolt — a ra grown enormous and wrong: the bark-and-moss body of a skogsra on a frame three tim... | `tokens/mother-longhand.webp` |
| ✓ | **Mountain Troll** | Health 34 · armour 4 · speed 2 · Troll Fists, Thrown Stone — a bergtroll: a hunched mass of grey stone-hide with lichen and moss growing on its bac... | `tokens/mountain-troll.webp` |
| ✓ | **Mummer** | Health 8 · speed 5 · Dagger — one reveller in a carved animal mask -- a goat, horns and all -- over ordinary festival clothes, with ribbons at the ... | `tokens/mummer.webp` |
| ✓ | **Naga** | Health 30 · armour 3 · speed 4 · Crushing Coils, Demon's Sigil — serpent from the waist down and something close to human above, with a hood of sca... | `tokens/naga.webp` |
| ✓ | **Nature Spirit** | Health 20 · armour 1 · speed 5 · Elf-Bolt, Uncanny Touch — a skogsra: from the front a tall woman made of the wood -- bark-grained skin, moss in th... | `tokens/nature-spirit.webp` |
| ✓ | **Pincer** | Health 25 · armour 3 · speed 4 · Grasping Claws — generals, intelligent, armoured: it takes somebody out of the fight rather than down | `tokens/pincer.webp` |
| ✓ | **Pincer Marshal** | Health 35 · armour 4 · speed 4 · Grasping Claws — A Pincer: generals, intelligent, armoured: it takes somebody out of the fight rather than down Th... | `tokens/pincer-marshal.webp` |
| ✓ | **Processor** | Health 4 · armour 1 · speed 3 · Nip — a single worker, unarmoured and unarmed, built for carrying rather than fighting: a low six-legged body with ... | `tokens/processor.webp` |
| ✓ | **Processor Driller** | Health 6 · armour 1 · speed 3 · Mandibles — A Processor: a single worker, unarmoured and unarmed, built for carrying rather than fighting: a low si... | `tokens/processor-driller.webp` |
| ✓ | **Queen of the Dark** | Health 70 · armour 5 · speed 3 · Dark Lantern, Grave-Cold Hands — an immense seated figure in the dark, more cave formation than body, with a crown... | `tokens/queen-of-the-dark.webp` |
| ✓ | **Revenant** | Health 24 · armour 2 · speed 4 · Grave-Cold Hands — a body walking with a purpose and nothing else: dried rather than rotted, the clothes it was bu... | `tokens/revenant.webp` |
| ✓ | **Riding Horse** | Health 16 · speed 8 — a lean bay saddle horse, travel-dusty, reins hanging, one ear turned back | `tokens/riding-horse.webp` |
| ✓ | **Risen Corpse** | Health 6 · speed 3 · Claws — a body that was lying on the field a minute ago, standing up badly: the clothes it fell in, the wound that dropped it,... | `tokens/risen-corpse.webp` |
| ✓ | **Risen Rank** | Health 14 · armour 2 · speed 3 · Claws — a tight rank of pallid soldiers in torn coats marching as a single indistinct shape in the fog | `tokens/risen-rank.webp` |
| ✓ | **Rush Spider** | Health 10 · armour 1 · speed 8 · Mandibles — cavalry: it arrives before you have finished deciding | `tokens/rush-spider.webp` |
| ✓ | **Rush Spider Rider** | Health 14 · armour 1 · speed 8 · Mandibles — A Rush Spider: cavalry: it arrives before you have finished deciding This one carrying a Mole Man, whi... | `tokens/rush-spider-rider.webp` |
| ✓ | **Salt Baron** | Health 16 · armour 2 · speed 4 · Matchlock Pistol, Arming Sword, Fine Clothes — A Smuggler: a north-coast sailor turned quiet trader: oilskin, a kn... | `tokens/salt-baron.webp` |
| ✓ | **Scrip** | Health 2 · speed 6 · Nip — small and quick on EIGHT thin legs, more eye than body -- a cluster of eyes over a trunk barely bigger than a fist. One ... | `tokens/scrip.webp` |
| ✓ | **Scrip Watcher** | Health 2 · speed 7 · Nip — A Scrip: small and quick on EIGHT thin legs, more eye than body -- a cluster of eyes over a trunk barely bigger than a f... | `tokens/scrip-watcher.webp` |
| ✓ | **Sea Serpent** | Health 40 · armour 3 · speed 6 · Crushing Coils, Dragon Jaws — a vast limbless water-worm, drawn as a series of humps breaking a flat surface with ... | `tokens/sea-serpent.webp` |
| ✓ | **Shade** | Health 10 · speed 5 · Grave Candle, Uncanny Touch — barely there: the shape of a person in thin grey wash, the edges losing themselves into the pap... | `tokens/shade.webp` |
| ✓ | **Skaah** | Health 40 · armour 2 · speed 4 · Nip — a drop ship: balloon-like, gigantic, and full of something worse | `tokens/skaah.webp` |
| ✓ | **Skaah Bloated** | Health 60 · armour 1 · speed 3 · Acid Spray — A Skaah: a drop ship: balloon-like, gigantic, and full of something worse This one full, low and leak... | `tokens/skaah-bloated.webp` |
| ✓ | **Slitherer** | Health 7 · armour 1 · speed 4 · Mandibles — a long low body dragging between EIGHT short legs set wide along its sides -- it slithers because the b... | `tokens/slitherer.webp` |
| ✓ | **Slitherer Brood** | Health 4 · armour 1 · speed 5 · Mandibles — A Slitherer: a long low body dragging between EIGHT short legs set wide along its sides -- it slithers ... | `tokens/slitherer-brood.webp` |
| ✓ | **Smash Beetle** | Health 20 · armour 3 · speed 2 · Tail Club — it is here for the wall, and you are in the way of the wall | `tokens/smash-beetle.webp` |
| ✓ | **Smash Beetle Breaker** | Health 28 · armour 4 · speed 1 · Tail Club — A Smash Beetle: it is here for the wall, and you are in the way of the wall This one bred bigger for t... | `tokens/smash-beetle-breaker.webp` |
| ✓ | **Smuggler** | Health 10 · speed 4 · Crossbow, Leather Armour — a north-coast sailor turned quiet trader: oilskin, a knitted cap, salt-stained boots, a crossbow h... | `tokens/smuggler.webp` |
| ✓ | **Stinger** | Health 6 · speed 6 · Sting — it goes for whoever is concentrating | `tokens/stinger.webp` |
| ✓ | **Stinger Drone** | Health 10 · speed 6 · Acid Spray — A Stinger: it goes for whoever is concentrating This one the sting became a nozzle somewhere in the hive's history | `tokens/stinger-drone.webp` |
| ✓ | **Strigoi** | Health 28 · armour 2 · speed 4 · Draining Bite, Grave Candle — the troubled dead of the Romanian stories: gaunt and upright and almost presentable,... | `tokens/strigoi.webp` |
| ✓ | **Sweeper** | Health 8 · armour 1 · speed 7 · Claws — EIGHT legs folded tight under four wings. Not a bird and not a bat: the wings are thin and veined off a seg... | `tokens/sweeper.webp` |
| ✓ | **Sweeper Carrier** | Health 12 · armour 1 · speed 6 · Nip — A Sweeper: EIGHT legs folded tight under four wings. Not a bird and not a bat: the wings are thin and veined... | `tokens/sweeper-carrier.webp` |
| ✓ | **Sweeper Diver** | Health 6 · armour 1 · speed 9 · Claws — A Sweeper: EIGHT legs folded tight under four wings. Not a bird and not a bat: the wings are thin and veine... | `tokens/sweeper-diver.webp` |
| ✓ | **Tempter** | Health 20 · armour 1 · speed 4 · Demon's Sigil, Dagger — immaculate and entirely at ease: good clothes a century out of date, hands open and empty,... | `tokens/tempter.webp` |
| ✓ | **Terror Fly** | Health 18 · armour 2 · speed 6 · Fire Spray — captains, and the first thing in the roster that burns ground | `tokens/terror-fly.webp` |
| ✓ | **Terror Fly Torch** | Health 14 · armour 2 · speed 6 · Fire Spray — A Terror Fly: captains, and the first thing in the roster that burns ground This one all the fire and... | `tokens/terror-fly-torch.webp` |
| ✓ | **The Cat God** | Health 55 · armour 4 · speed 9 · Grasping Claws — a cat the size of a cart horse and in no way a lion: the exact proportions and indifference of a ... | `tokens/the-cat-god.webp` |
| ✓ | **The Land Jelly** | Health 90 · armour 3 · speed 1 · Crushing Coils — a vast translucent mass filling the whole frame, with things suspended inside it that are clearly... | `tokens/the-land-jelly.webp` |
| ✓ | **The Purple** | Health 12 · armour 1 · speed 5 · Crossbow, Blade Venom, Serpent's Milk — A Grey Assassin: a city killer in plain western dress: dark wool coat to t... | `tokens/the-purple.webp` |
| ✓ | **The Queen** | Health 65 · armour 4 · speed 0 · Heavy Mandibles — enormous and rooted to the floor, armoured in overlapping plate like a siege engine, heavy jaws ... | `tokens/the-queen.webp` |
| ✓ | **The Troll King** | Health 85 · armour 6 · speed 4 · Troll Fists, Thrown Stone — a bergtroll grown past any scale a troll should reach -- a moving ridge of stone-hide ... | `tokens/the-troll-king.webp` |
| ✓ | **The Unseen** | Health 12 · armour 1 · speed 6 · Balanced Dagger, Leather Armour — A Grey Assassin: a city killer in plain western dress: dark wool coat to the kne... | `tokens/the-unseen.webp` |
| ✓ | **The Winter Lady** | Health 65 · armour 4 · speed 5 · Killing Frost, Elf-Bolt — a tall elven woman made of winter: skin the white of old ice with the grey of it underne... | `tokens/the-winter-lady.webp` |
| ✓ | **Town Guard** | Health 10 · speed 3 · Spear, Wooden Shield, Leather Armour, Light Helm — a watchman in a padded coat and an open kettle helm with a spear and a rou... | `tokens/town-guard.webp` |
| ✓ | **Townsfolk** | Health 4 · speed 3 · Dagger — one ordinary working person of no particular century: apron, patched wool, boots worn down on one side, a basket or a... | `tokens/townsfolk.webp` |
| ✓ | **Trollkin** | Health 10 · armour 1 · speed 4 · Troll Club — knee-high to a person and broad, grey-brown and leathery, with a troll's nose and a troll's ears on a... | `tokens/trollkin.webp` |
| ✓ | **Wanderer** | Health 18 · armour 1 · speed 7 · Dagger — a traveller that does not resolve: layered road clothes, a staff, a pack -- and the parts of it furthest ... | `tokens/wanderer.webp` |
| ✓ | **Warhorse** | Health 24 · armour 1 · speed 6 — a heavy grey destrier in a quilted caparison, feathered hooves planted, head high | `tokens/warhorse.webp` |
| ✓ | **Watch Sergeant** | Health 14 · armour 1 · speed 3 · Halberd, Mail Shirt, Light Helm — A Town Guard: a watchman in a padded coat and an open kettle helm with a spear a... | `tokens/watch-sergeant.webp` |
| ✓ | **Watcher** | Health 26 · armour 2 · speed 5 · Demon's Sigil, Uncanny Touch — tall, still and frontal, with far too many eyes -- down the arms, across the chest,... | `tokens/watcher.webp` |
| ✓ | **Wyvern** | Health 22 · armour 2 · speed 8 · Claws — a two-legged winged worm, hawk-sized rather than dragon-sized: wings and hind legs and nothing else, built... | `tokens/wyvern.webp` |

## The starter Warrior

The pregenerated character a first session plays. One token, same shape as a creature's, and the only player-side one in the brief: a real party arrives with its own.

**1 piece**, 1 wired up. **1:1, 512 × 512, transparent.** Suggested path: `cardrpg/art/tokens/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Starter Warrior** | Health 12 · Longsword, Wooden Shield, Leather Armour, Healing Potion | `tokens/starter-warrior.webp` |

## Document plates

**70 plates**, 70 drawn, for the player's handbook and the world guide. Each is placed by a marker in its page and shows there once its file exists.

### Handbook scenes

One scene, followed all the way through the player's handbook: a caravan comes out of the tunnels at a river whose bridge has fallen, and a girl is stranded on the far bank as the alarm bell rings. Each chapter opens on the next moment of it.

**12 plates**. **3:2, 1536 × 1024.** Path: `cardrpg/art/scenes/handbook/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Out of the Dark** | Looking out from inside a tunnel mouth into daylight: the dark shapes of travellers shading their eyes, one still holding up a lit lantern, and bey... | `scenes/handbook/out-of-the-dark.webp` |
| ✓ | **The Last Night in the Workshop** | A young apprentice with a broad nose, tired eyes and a smudge of soot packs lockpicks into a satchel by lantern light. Gears, files and half-mended... | `scenes/handbook/the-last-night-in-the-workshop.webp` |
| ✓ | **The Rope Across** | From beside the thrower on the near bank: a figure braced on wet rocks swings a weighted line out over the gap where the bridge has fallen, and on ... | `scenes/handbook/the-rope-across.webp` |
| ✓ | **The Bell Tower Falls** | On the far bank the old bell tower comes down: beams and stones in mid-fall, the bell swinging loose, dust rising, and in the foreground one travel... | `scenes/handbook/the-bell-tower-falls.webp` |
| ✓ | **The Guard at the Landing** | Two people on the wet stone steps of a ferry landing. A hired guard charges down with a spear and a traveller raises a sword to parry him at the wa... | `scenes/handbook/the-guard-at-the-landing.webp` |
| ✓ | **Turned Aside** | Close on the instant a spear thrust meets a raised wooden shield: splinters flying, the defender's boots skidding on wet stone, and a second attack... | `scenes/handbook/turned-aside.webp` |
| ✓ | **Mending by Lantern** | A shallow cave under a cliff at night, a small fire: one traveller stitching a gash on a companion's forearm by lantern light, a healer's kit open ... | `scenes/handbook/mending-by-lantern.webp` |
| ✓ | **The Ritual at the Ferry House** | The ruined ferry house by night: a chalk circle on its floor, candles round it, a carved wooden mask on a stool, three figures kneeling at the edge... | `scenes/handbook/the-ritual-at-the-ferry-house.webp` |
| ✓ | **Four Ways** | Four travellers on the riverbank at dawn, each told apart by how they stand: a big one leaning on a long sword, a slight one in a hood half in shad... | `scenes/handbook/four-ways.webp` |
| ✓ | **Holding the Landing** | A high view of the ferry landing. An archer kneels on a rock above a shield-bearer and the girl crouched behind him. Across the river three insecto... | `scenes/handbook/holding-the-landing.webp` |
| ✓ | **The Ferryman** | A flat ferry raft on the wide river, a weathered ferryman poling it, the travellers aboard with their packs, and the girl at the front pointing at ... | `scenes/handbook/the-ferryman.webp` |
| ✓ | **The Road Through the Gap** | The company seen from behind, walking up a track into a narrow gap between two hills at evening, the girl leading, the river far below them and a l... | `scenes/handbook/the-road-through-the-gap.webp` |

### World plates — places and buildings

The world guide's places, drawn as somebody arriving would see them. Where a district or an enclave already has its origin picture, the plate is of a particular building or road in it rather than the place again.

**31 plates**. **3:2, 1536 × 1024.** Path: `cardrpg/art/scenes/world/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **The Airships Come** | Year zero: enormous living airships, ribbed and segmented like the bodies of insects, coming down through cloud over a walled city at dusk, and fro... | `scenes/world/the-airships-come.webp` |
| ✓ | **The Ring Is Lit** | Red-robed blood mages raise their arms by standing stones on a rocky hillside. A vast dome of light rises over the fields and city. The ground outs... | `scenes/world/the-ring-is-lit.webp` |
| ✓ | **Geistburg on Its Mesa** | A huge flat-topped mesa rising out of a farmed plain, a decayed palace city crowded along its rim, slums spilling down its flanks, cable cars hangi... | `scenes/world/geistburg-on-its-mesa.webp` |
| ✓ | **The Academy and the Cathedral** | A broad, tall academy tower rises above a village on the left. Across the fields a single cathedral dominates the skyline on the right. A farmer ga... | `scenes/world/the-academy-and-the-cathedral.webp` |
| ✓ | **Black Harbour** | A harbour town of near-black, tarred timber houses with narrow alleys climbing the slope of a deep fiord. Fishing boats lie at the quays below a gr... | `scenes/world/black-harbour.webp` |
| ✓ | **The Ruby's Palaces** | Neglected white marble winter palaces with crumbling parapets, peeling ornament and broken arches overlook vineyard terraces and a shallow bay at l... | `scenes/world/the-rubys-palaces.webp` |
| ✓ | **The Ziggurat of Sammel** | A desert city of separately walled quarters with canals of oasis water drawn through them, and in the central quarter a great stepped pyramid, the ... | `scenes/world/the-ziggurat-of-sammel.webp` |
| ✓ | **The Necropolis at Lempak** | A small desert oasis surrounded by a city of the dead. Rows of plain rectangular stone tombs with blank flat lids stand under palms. Pyramids and c... | `scenes/world/the-necropolis-at-lempak.webp` |
| ✓ | **The Tithe at Karmat** | An officer draws lots from an iron pot in a forest academy yard. Grimy young recruits in stained padded jackets shrink back, visibly anxious and un... | `scenes/world/the-tithe-at-karmat.webp` |
| ✓ | **Farsee on Its Hill** | Farsee stands on a steep coastal hill in driving rain. Storm waves break against the cliffs below its pale walls and tiny harbour. Wind bends the c... | `scenes/world/farsee-on-its-hill.webp` |
| ✓ | **Weder in the Grey Bog** | A grey bog where a forest stood, burnt bare trunks still upright in it, and in the distance the broken towers and sunken levels of a vast ruined la... | `scenes/world/weder-in-the-grey-bog.webp` |
| ✓ | **The Red Tower** | A menacing dark red keep looms above a cliff fortress under heavy storm clouds. A single stair climbs the granite face from a tiny harbour in the s... | `scenes/world/the-red-tower.webp` |
| ✓ | **Kelp Bay** | A thin strip of beach under towering cliffs, its houses stacked five storeys high on one another, the cliff face honeycombed with lit caves of ware... | `scenes/world/kelp-bay.webp` |
| ✓ | **Sonebra** | A white limestone island plateau in a rough sea, crowned by a walled city of slender towers and spires, more elvish than human, warm and sunlit. | `scenes/world/sonebra.webp` |
| ✓ | **Regensburg over Spear Pass** | A huge fortress city wedged onto a cliff above a mountain pass, three concentric high walls dividing it into rings, and cavalry riding out through ... | `scenes/world/regensburg-over-spear-pass.webp` |
| ✓ | **Wolf Peak** | A lone tattooed monk stands in the left foreground beside a monastery on a smoking volcano. Fire beacons line the empty stone stairs all the way to... | `scenes/world/wolf-peak.webp` |
| ✓ | **Echterhof under Smoke** | A single low bank of dark smoke hangs over tiered marble palaces, its source unseen. The rooftops are free of chimneys. Field hands work in bright ... | `scenes/world/echterhof-under-smoke.webp` |
| ✓ | **Velderon** | A chalk-white palace with one restored corner, standing among the vast overgrown ruins of an ancient elven city, and in its heart a tall arch holdi... | `scenes/world/velderon.webp` |
| ✓ | **The Skull Road** | A dusty track across a hellish desert under a burning sky, its edges marked by tall poles topped with skulls, a small caravan keeping carefully bet... | `scenes/world/the-skull-road.webp` |
| ✓ | **Highfall** | A walled mountain town built into a cliff, a waterfall pouring over its walls, a castle at its top and high bogs in the valley below. | `scenes/world/highfall.webp` |
| ✓ | **Desert Stream** | A small oasis with open water and palms among dunes. Mud houses cluster around the pool under open sky. The red-robed blood mages live apart in a w... | `scenes/world/desert-stream.webp` |
| ✓ | **The Pillars** | An underground road town inside a vast tunnel held up by carved stone pillars, inns and bonded warehouses built between them, lanterns everywhere, ... | `scenes/world/the-pillars.webp` |
| ✓ | **Sol** | A medieval luxury steam train of carved oak and gilded iron, with pointed arches, spoked wheels and a lantern set into its prow, draws in beneath a... | `scenes/world/sol.webp` |
| ✓ | **The Night Express** | An armoured steam train built like a medieval siege tower thunders down rails in a black tunnel. Iron straps bind its oak hull, a great lamp lights... | `scenes/world/the-night-express.webp` |
| ✓ | **The Lost Inn** | A rough inn blasted out of the rock midway along a narrow walking tunnel, porters with huge back-loads crammed at the tables beside strange travell... | `scenes/world/the-lost-inn.webp` |
| ✓ | **The Deep** | A great underground lake in a cavern, a rowing boat with lanterns crossing it, and the walled harbour village on the far shore lit like a few sparks. | `scenes/world/the-deep.webp` |
| ✓ | **The Vault Door at Erleng** | The end of a twin-railed tunnel, bricked up behind a massive round vault door carved with protective patterns, two guards with lanterns before it a... | `scenes/world/the-vault-door-at-erleng.webp` |
| ✓ | **The Summer Village** | An unnervingly quiet village of white-trimmed houses and giant mushrooms in an earthen cavern. A shaft of light falls across two travellers. Long d... | `scenes/world/the-summer-village.webp` |
| ✓ | **Chguuth** | A colossal deserted-looking anthill of earth and chitin rises from the dry salt bed of Lost Lake. Bare eroded spires stand against an empty sky in ... | `scenes/world/chguuth.webp` |
| ✓ | **The Mummers of the Five** | A procession through a fishing village street: people in animal masks -- a fish, a shark, a conch shell -- singing and pressing drink on the onlook... | `scenes/world/the-mummers-of-the-five.webp` |
| ✓ | **The Three Books** | Three books on a dark table, one bound in grey, one stained wine-dark, one yellowed, with a thin knife, a stoppered vial and a carnival half-mask b... | `scenes/world/the-three-books.webp` |

### World plates — people and rulers

The rulers the world guide names, one portrait each, beside the paragraph that introduces them, and a few of the ordinary people a character will meet on the roads.

**27 plates**. **2:3, 1024 × 1536.** Path: `cardrpg/art/scenes/people/`

| | Name | What it is | File |
|---|---|---|---|
| ✓ | **Artebus XII** | The emperor of the Core: a sharp-eyed man in his forties in a heavy embroidered coat and a thin crown, one hand flat on a map, and behind him two i... | `scenes/people/artebus-xii.webp` |
| ✓ | **The Patriarch** | The nameless head of the Church of the Eternal God: an old man whose face is hidden by a plain veil under a tall mitre, in white and gold vestments... | `scenes/people/the-patriarch.webp` |
| ✓ | **The Worm** | The leader of the Weasels, never seen clearly: a figure in beggar's rags sitting in a cellar's shadow so that only a pale hand and a chin show, a r... | `scenes/people/the-worm.webp` |
| ✓ | **The Ruby Council** | Three councillors side by side: an elegant woman with piled pink-dyed hair and a fan, a lean grey financier with ledgers under his arm, and a heavy... | `scenes/people/the-ruby-council.webp` |
| ✓ | **Sarnak III** | The emir of Sammel: a heavy-lidded tyrant on a cushioned throne in silk, wearing too much jewellery, and in the shadow of the pillar behind him a g... | `scenes/people/sarnak-iii.webp` |
| ✓ | **Stanislav Smythe** | The lord of Karmat: a gaunt man in a worn, fur-collared officer's coat at a window over a training yard, a ledger of names in his hand. | `scenes/people/stanislav-smythe.webp` |
| ✓ | **Archibald Hohenheim** | A ten-year-old baron on a chair too big for him in a stone hall, solemn and small in a velvet coat, two adults in rich dark clothes leaning in from... | `scenes/people/archibald-hohenheim.webp` |
| ✓ | **The Red Lady** | The elderly ruler of Hyrlock's blood mages, stern and silver-haired, sits on a granite throne in deep red robes. A thin scar crosses each open palm... | `scenes/people/the-red-lady.webp` |
| ✓ | **Samuel Longhorn** | The harbour captain of Kelp Bay: a weathered old sea veteran with a grey beard and a captain's coat, laughing, a mug in his hand, fog and cliff beh... | `scenes/people/samuel-longhorn.webp` |
| ✓ | **The White Witch** | The legendary ruler of Solemn: a tall woman in white whose age cannot be told, pale hair loose, at a balustrade among white spires, her shadow fall... | `scenes/people/the-white-witch.webp` |
| ✓ | **Erich Hoffstadt** | Erich Hoffstadt, the grey-haired Marshal of Regensburg, stands straight in plain armour and a heavy cloak. His son Hans, young and eager with a bro... | `scenes/people/erich-hoffstadt.webp` |
| ✓ | **Zarabar** | The high priest of Wolf Peak: an old man tattooed over every inch of skin, head shaven, lit by firelight from below, a hard and wise face, a beacon... | `scenes/people/zarabar.webp` |
| ✓ | **Bartholomew Fern** | The thin human mayor of Echterhof in a clerk's coat clutches a list. A low brow, direct stare and barely perceptible smile suggest a threat. Smoke ... | `scenes/people/bartholomew-fern.webp` |
| ✓ | **A Strigoi Prince** | A vampire prince of Echterhof with pale, deeply lined skin, dark hair and firmly closed lips turns in his high-collared coat. A crypt door opens be... | `scenes/people/a-strigoi-prince.webp` |
| ✓ | **Finn Chaem** | The elven ambassador at Velderon holds a sealed scroll. He raises his chin and looks down his nose with haughty disdain. Pale robes catch the light... | `scenes/people/finn-chaem.webp` |
| ✓ | **Fahlas** | The god-king of Saag et Haar: an impossibly old necromancer king, skin like parchment over a strong skull, on a throne of bone and gold under a cro... | `scenes/people/fahlas.webp` |
| ✓ | **Cardinaless Verbona** | The duchess of Farsight, who is also a cardinal: a stern woman in cardinal's robes over ducal finery, holding a sceptre that is also a holy symbol,... | `scenes/people/cardinaless-verbona.webp` |
| ✓ | **Guilo Vermetti** | The head of the Dream Guild, an old diagonal scar on one cheek, rests his chin on his hand and smiles faintly. Seed pods hang above him and a bodyg... | `scenes/people/guilo-vermetti.webp` |
| ✓ | **Samora** | The elderly matriarch of Desert Stream's blood mages stands alone in a red veil and a necklace of gold discs. Palms shade the desert behind her. | `scenes/people/samora.webp` |
| ✓ | **Frank Wester** | The ruler of Sol, who has lost both legs, sits in an extravagantly gilded wheeled chair, smiling beneath great heaps of gold chains, bracelets, rin... | `scenes/people/frank-wester.webp` |
| ✓ | **Bo Yort** | The mayor of the Summer Village, his dark hair wildly tousled and his expression serious, spreads his arms in a formal old-fashioned suit. White-tr... | `scenes/people/bo-yort.webp` |
| ✓ | **A Furnace Engineer** | An older refugee engineer of the Furnace adjusts a brass mechanism. Soot streaks her lined face, hands and rolled sleeves. Goggles sit on her greyi... | `scenes/people/a-furnace-engineer.webp` |
| ✓ | **A Fiord Clansman** | An ageing Fiord clansman hunches against the freezing wind on a timber quay. He grips his heavy cloak at the family brooch. Frost rims the fur coll... | `scenes/people/a-fiord-clansman.webp` |
| ✓ | **A Tithe Soldier** | A newly sold young woman of the Tithe from Karmat looks nervously over her shoulder. She has a blunt nose, wind-chapped cheeks and untidy hair. She... | `scenes/people/a-tithe-soldier.webp` |
| ✓ | **A Coast Road Porter** | A porter on the Coast Road, bent under a huge back-frame load lashed with rope, a lantern hung from a pole, sweating in a narrow tunnel. | `scenes/people/a-coast-road-porter.webp` |
| ✓ | **A Weasel** | A street informant of the Core: a ragged beggar with sharp eyes in a doorway, a small weasel pin hidden under the collar, passing a folded note to ... | `scenes/people/a-weasel.webp` |
| ✓ | **A Blood Mage on the Road** | A blood mage of Hyrlock sent to renew an enclave's ward: a young woman in travelling red robes, a ritual knife at her belt, bandaged hands, escorte... | `scenes/people/a-blood-mage-on-the-road.webp` |

