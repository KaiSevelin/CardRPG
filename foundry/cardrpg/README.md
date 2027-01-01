# Card RPG — Foundry VTT system

Playtest build with combat, ordinary checks, Progress and Pressure challenges, recipe rituals
and [staged skill challenges](../skill-challenges-playtest.md).

Target: **Foundry VTT 14**. Design docs are in [../](../) (system specs) and [../../rules/](../../rules/) (the game).

## Install for testing

The system lives in this repo and is linked into Foundry's data directory, so edits are version
controlled. From an **elevated** prompt (a junction needs no admin, a symlink does):

```cmd
mklink /J "C:\Users\kaise\AppData\Local\FoundryVTT\Data\systems\cardrpg" "C:\Users\kaise\source\repos\CardRPG\CardRPG\foundry\cardrpg"
```

Then restart Foundry and create a world with the **Card RPG** system.

## Staged skill challenges · December 2026

Select the party’s tokens, click **Table Board** in the Tokens controls and click ▶ beside
**Escape the Flooded Prison**. Use the Skill side of the tray to play. The GM can also open a prepared
challenge from its pack, an NPC link or a journal. Entering a staged challenge keeps the
characters' current resources. To update older characters, use **More GM actions → Review
existing characters’ tokens** before starting. The [playtest guide](../skill-challenges-playtest.md) covers the
deck builder, recovery and the differences from the tabletop draft.

## The compendium

**Everything the system knows ships as compendium packs**, so a GM can browse and drag without
running anything. Eleven packs, 645 documents, in a **Card RPG** folder in the compendium sidebar:

| Pack | | |
|---|---|---|
| **Creatures** | 119 | every creature in the roster, bases and variants, with gear embedded |
| **Pregenerated Characters** | 1 | the starter Warrior |
| **Items** | 227 | the catalogue, NPC gear and the natural weapons |
| **Features** | 33 | character abilities and school features |
| **Injuries** | 14 | injury effects |
| **Formulas and Miracles** | 153 | the school spells the setup routine never created |
| **Signatures** | 31 | features, items and spells granted by titles |
| **Decks** | 18 | the action pools, skills, Wild Magic, fate, twists and the intent pool |
| **Challenge Decks** | 17 | GM opposition decks, including Manuscript, Workshop, Captain Aldric, Wilderness, Pursuit and Bargaining |
| **Challenges** | 64 | in folders: *Prepared* (prison, captain, staged rescue), *Common* (23 generic challenges such as Pick a Simple Lock and Convince a Guard, in eight folders) and *Rituals* (Copy Recipe and 37 [ritual recipes](../../rules/ritual-recipes-v0.4.md)) |
| **Macros** | 4 | The Third Landing, Table Board, Insert challenge link, Insert save link |

See [Rituals and conjuration](../../rules/rituals-v0.4.md) for the player rules and [implementation and verification](../rituals-implementation-plan.md) for existing worlds.

Signatures that are **cards** are in the *Signature Cards* deck rather than the Signatures
pack: a Card is a different document class, and a pack holds one class.

### A pack is built, not kept

**The content tables are the single source of truth and the packs are generated from them.**

```
npm run packs
```

That writes `packs/_source/<pack>/*.json`, one readable file per document, and compiles each into
the LevelDB under `packs/<pack>/` with Foundry's own packer. Both are committed, because a system
that ships only the sources ships no compendium at all. `npm test` then compares the committed
sources against what the generator would write today, so a table that moves without a rebuild is a
failure rather than a surprise.

> **Editing a pack inside Foundry edits a build artefact.** The next `npm run packs` overwrites it.
> Change `module/content.mjs` and rebuild.

**A document's id is a hash of its name and its pack**, not a random string, because an id is a
promise: a world that imports a creature keeps it, and so does every link. Regenerating with fresh
ids would break all of them silently -- the link resolves to nothing and the sheet goes blank.
Running the build twice produces the same pack twice, which `npm test` also checks.

**The packs are a library; the setup routine is still the starter world.** The routine below builds
from the same tables rather than importing from a pack. That is deliberate for now: it is what a
first session runs, it works, and rewiring it is a behaviour change nothing offline can test.

### Create the playtest content

**Settings → Card RPG → World content → Rebuild world content.** It is also the macro **Card RPG:
Create starter content** (left in your macro directory on first load) and, from the console:

```js
game.cardrpg.createStarterContent();      // the routine
game.cardrpg.rebuildWorldContent();       // the same thing, with the button's two dialogs
```

That builds the starter Warrior, **the goblin line** — the spearman, the Warrior, the Archer, the
Shaman and the Chief — their decks, and every slate. It is safe to run twice: anything it already
made is reused rather than duplicated.

**Run it after every system update**, which is why it is a button. A world does not reread the
content when the system changes, so this is how a deck that gained a card, a back that got drawn or
a picture that landed reaches a world somebody is already playing in.

- **Every printed card already in the world is overwritten** with what the system prints now —
  action, skill, twist, critical and trap cards, wherever they are: a deck, a hand, a discard, a
  character's own stacks. Where a card is and whether it is turned sideways stay as they are.

Two things it will not do, both named in the dialog before it runs:

- **A deck that gained or lost a card keeps its count while cards are out** in a hand, a discard or
  a pile, and is listed afterwards. Adding or removing cards means rebuilding the stack, which is
  safe only while all of them are still in it. End the combat and run it again.
- **An item, feature or spell that already exists keeps its text.** Only its picture is repaired,
  because a picture is derived from the name and the shelf and so there is no edit of anybody's to
  lose. Wording, grants and tags are authored, and a world may have changed them.

**The other 114 creatures arrive one at a time**, because a starter world with 119 monsters in it is a
world nobody can find anything in:

```js
game.cardrpg.buildMonster("Mole Beast");
```

Each gets the intent deck its capabilities earn. Or drag one out of the **Creatures** compendium,
which holds all 119 ready-made.

**Place creatures as unlinked tokens.** Each *kind* owns its own intent deck and intent pile, and
the goblin line shares one fate deck — so five Flat Bugs on the table draw one intent between them,
which is the rule (core-rules 3). Unlinked tokens keep their own health while sharing those; linked
tokens would share health too, which they must not.

Set the scene's **diagonal rule to Equidistant** — distances are Chebyshev, so a diagonal step
costs the same as a straight one (core-rules §11). The system warns in the console if it isn't.

## Status

| Built | |
|---|---|
| Manifest, declaring Actor, Item and Card subtypes | `system.json` |
| Config: icon keys, conditions, groups, verbs, tactics, defaults | `module/config.mjs` |
| Actor models, with the stored/derived split | `module/data/actors.mjs` |
| Slate models: items and features | `module/data/items.mjs` |
| Card models: action, fate, npc, wound, taint | `module/data/cards.mjs` |
| Settings for every tuning value | `cardrpg.mjs` |
| Styles: tokens, card faces, group borders, tray | `styles/cardrpg.css` |
| Sheets for characters, NPCs, slates and cards | `module/sheets.mjs`, `templates/` |
| Playtest content as data, and the routine that builds it | `module/content.mjs`, `module/setup.mjs` |
| Offline validation | `test/validate.mjs` |

| Deck engine: refill, fate draws, Catch Breath, Overloaded, rests | `module/decks.mjs` |
| Resolution with the bonus-group cap | `module/resolve.mjs` |
| Combat: drawn initiative, intent cards, condition ticking | `module/combat.mjs` |
| The tray | `module/tray.mjs`, `templates/tray.hbs` |

| 62 icons from game-icons.net, with credits | `icons/`, `icons/ATTRIBUTION.md` |

| Not built yet | |
|---|---|
| Reaction prompts | the timer and the two-step redirect/reduce flow |
| Out-of-combat play, character creation, levelling | later slices |

## Icons

`icons/` holds 62 SVGs from [game-icons.net](https://game-icons.net) named by their keys, so the
filename *is* the enum value. They are **CC BY 3.0** and the credit in
[icons/ATTRIBUTION.md](icons/ATTRIBUTION.md) ships with the system because the licence requires it.

Each file is modified: the full-canvas background path is stripped and the white fill dropped.
Upstream they are a black square with a white shape on top, and masking that to `currentColor` would
render a solid block. `npm test` checks no background path has crept back in.

## Validation

```
npm install   # once, for the template check
npm test
```

Checks what can be checked without Foundry: every module parses, the JSON is valid, every file the
manifest promises exists, every static i18n key and `TYPES` label resolves, and the content still
matches the numbers in [../../rules/starter-cards.md](../../rules/starter-cards.md) — deck sizes,
the fate distribution, that every slate an actor references exists, that NPC gear is flagged so it
can't leak into player pickers, and that goblin weapons stay at least 2 above hero armour.

Templates are precompiled with real Handlebars, so a broken one fails the run.

It cannot tell you the system *loads*. Only Foundry can do that -- so ask Foundry, which
`npm run live` below now does for you:

```bash
node "$FOUNDRY/resources/app/main.mjs" --dataPath=<your data dir> --port=30001 --noupnp --world=<world>
```

The server is the same entry point the desktop app runs, it needs no browser, and it prints what it
thinks of every pack record. **A clean load is `0` warnings and `0` lines saying `Migrated`** --
anything it migrates is something it had to repair to use. The first time it was ever run against
this system it found one fault in 394 documents and rewrote all 48 Actors; both are checks now, and
a run today reads:

```
Launching World | Complete
Server started and listening on port 30001
```

with nothing between. A clean server boot proves the documents are well formed and the packs index. The data models and
the sheets are client-side, so it says nothing about them -- for that, drive a browser.

### Driving a client

```
npm run live
```

`test/live.mjs` does all of the above and then asks questions. It boots the server headlessly on a
spare port, drives the Edge already installed through `playwright-core` -- so it downloads no
browser -- joins, waits for `game.ready`, and puts about fifty checks to the live objects.
`game.cardrpg` is the whole API and `await import(...)` reaches any module, so the engine is
exercised directly rather than described:

```js
const r = resolve.collectBonuses(actor, "strike", longsword);   //  +3 [Graven +2, Strong +1]
```

**It works on a copy of the world and deletes it afterwards.** The probes are destructive on
purpose -- one of them prunes a card out of a deck for ever -- so every run starts from the same
state and the world you play in is never opened.

```
npm run live -- --keep       leave the scratch world behind to look at
npm run live -- --show       a visible browser, for watching it go wrong
npm run live -- --app=<dir>  where Foundry is, if it is somewhere unusual
```

**It is the half `npm test` cannot reach**, and the three defects of 12 November are why it exists:
a button whose handler inverted its own condition, a dialog comparing an escaped name against a raw
one, and `cap ?? 1`, which quietly turns the `null` that means *uncapped* into a cap of one. All
three **read correctly** -- no grep over the source can tell them from working code, because the
difference is what they do. On its first run this found a fourth of the same kind: `#itemCard`
referred to a bare `actor`, a local belonging to another method, so every render of the HUD threw
and the playtest interface had been dead for days behind a green suite.

**That found five faults in an hour that 1736 offline checks did not.** Three modules used `CARDRPG`
as a free variable, which is invisible to `node --check` and to importing them -- the tray simply
never opened. Eight intent cards named a capability the Card schema refused, and a Card whose
`needs` is refused does not load at all, so every monster in the game was missing every way of
closing distance. And the level-up graph drew nothing, for the reason below.

What a client confirms, once those are fixed: all 394 pack documents build with 0 invalid, every
sheet renders, the tray renders its panels, `buildMonster` deals the right intents, and the law of
§2.4 holds in the game -- a tattoo arrives as a `feature` with no gate, its condition is derived
rather than granted, and its +2 reaches a heavy weapon and not a light one.

## The vendored cytoscape is patched

`lib/cytoscape.esm.min.mjs` carries **one edit** and will not work without it.

Foundry defines `equals` on `Array.prototype` as non-writable *and non-configurable*
(`common/primitives/array.mjs`). Cytoscape derives its collection prototype from `Array.prototype`
and then assigns `elesfn.equal = elesfn.equals = elesfn.same`, which in a module throws
`Cannot assign to read only property 'equals'` -- and the whole library fails to evaluate, so the
level-up dialog opens with no graph in it.

It cannot be fixed from outside: the descriptor is non-configurable, so redefining
`Array.prototype.equals` is refused too. The edit gives the collection prototype its own writable
`equals` at creation, so the assignment has somewhere to land:

```js
Object.create(Array.prototype, { equals: { value: void 0, writable: !0, configurable: !0, enumerable: !1 } })
```

Upstream 3.34.4 has the same line, so there is no release to wait for. **`npm i cytoscape` and a
copy into `lib/` would undo this silently**, so `npm test` checks the patch is present and the
unpatched line is gone.

## Playing a round

1. Open a character and press **Open tray**.
2. **Create a Combat** and roll initiative — it is drawn from each combatant's fate deck, not
   rolled, and ties redraw. Starting the combat refills hands and draws one intent card per NPC
   type, face down.
3. On your turn, click a **primary** and a **secondary** from two different cards. The order you
   click is the order they resolve, which is how the rules' "either order" is expressed.
4. **Target a token** before playing a Strike. Fate is drawn once per action, not per target.
5. **Play**. The chat card shows the whole chain: item base, card modifier, each feature bonus, the
   fate card, then armour and Block — including any bonus that was *not* applied because its group
   was already used.

An NPC's intent card flips automatically when the first NPC of its type acts, since from that
moment it is public knowledge anyway.

## Notes for whoever picks this up

**Icons are data, not images.** A condition can switch off any card half showing a given icon
(core-rules §10), so faces render from icon keys and there is no image field on an action card. The
keys are the kebab-case game-icons filenames, which is why the filename doubles as the enum key.

**Nearly every actor stat is derived.** Carried weight, encumbrance, max health, armour, hand size,
deck size and exhaustion are computed in `prepareDerivedData` from the cards and slates. Store any
of them and they go stale the moment a slate moves.

**Encumbrance is the one field with a transition hook.** Crossing into Overloaded sets aside 2 random
cards as Spent, so it mutates card state rather than just redisplaying. Fire on the transition, not
on every recompute.

**An NPC's decks belong to its type, not the actor.** Five goblins reference one action deck, one
fate deck and one intent card. Unlinked tokens of one prototype get their own health while sharing
those ids, which is exactly what the rules want — linked tokens would share health too, which they
must not.

**Tuning values are settings, not constants.** The out-of-combat half of the game has never been
validated and the combat numbers have moved four times, so anything a playtest might change lives in
`game.settings` or compendium data.
