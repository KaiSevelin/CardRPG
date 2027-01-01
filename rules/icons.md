# Icon set

Every icon the rules need: the placeholder glyph used in the rules text, and the chosen
[game-icons.net](https://game-icons.net) source icon.

**Icons are data, not decoration.** *Blocked icons* (core-rules §10) lets conditions and features
switch off any card half that shows a given icon, so each icon is a value the engine tests against.
Card faces therefore have to be **rendered from card data**, not stored as finished images.

That means what you're sourcing is a **symbol set**, not card art: one flat silhouette per entry,
readable at about 16 px, single-colour so it can be recoloured and greyed out when blocked.

---

## Tier 1 — needed before the first card exists (30)

These appear on card faces. Nothing can be laid out until they're chosen.

### Card anatomy (3)

| Placeholder | Name | Shown on | game-icons.net |
|---|---|---|---|
| ▲ | **Primary** | The strong half of every action card | Rank 3 |
| ▼ | **Secondary** | The weak half | Rank 2 |
| ⚡ | **Reaction** | The reaction line | Electric |

### Verbs (6)

| Placeholder | Name | Needs an item? | game-icons.net |
|---|---|---|---|
| ⚔ | **Strike** | Yes | Sword wound |
| ✦ | **Cast** | Yes | Magic swirl |
| 🛡 | **Defend** | Yes | Shield reflect |
| 🧪 | **Use** | Yes | Potion ball |
| 👣 | **Move** (+ number) | No | Boot prints |
| ⇄ | **Ready** | No | School bag |

### Effects and targeting (11)

| Placeholder | Name | Notes | game-icons.net |
|---|---|---|---|
| ✚ | **Heal** (+ number) | An effect, not a verb — it comes off an item's Cast line or a card | Healing |
| ⛓ | **Shake Off** (+ number) | Takes that much off one condition's duration (core-rules §7) | Breaking chain |
| ☣ | **Tainting** (+ number) | That many Taint cards into a deck — disease and corruption, not poison (core-rules §8). Reuses the body-taint face | Virus |
| ⚗ | **Corrode** (+ number) | That much off the target's armour, until repaired — how acid works (core-rules §8) | Melting metal |
| ✋ | **Lift** | Removes a condition with no duration to spend — Blessed, Cursed (core-rules §7) | Magic palm |
| – | **Sift** (+ number) | Look at that many cards of your own draw pile and you may discard any of them (core-rules §8). No glyph: the rules write it as *Sift 1* | Card pick |
| ◎ | **Range** (+ number) | | Bullseye |
| ✸ | **Blast** (+ number) | Area that hits everyone in it, allies included | Mushroom cloud |
| ✵ | **Aimed** (+ number) | Area that hits only your enemies | Laser sparks |
| ⊕ | **Advantage** | For cards and features that grant it | Thumb up |
| ⊖ | **Disadvantage** | | Thumb down |

Modifiers (`+1`, `−1` beside an icon) are typography, not icons.

### Costs (2)

What a half costs to play, printed on the half it prices (core-rules §8).

| Placeholder | Name | Shown on | game-icons.net |
|---|---|---|---|
| 🔥 | **Spent** | A half whose card does not come back this fight | Card burn |
| ⤵ | **Burn** (+ number) | A half that costs N other cards out of your hand | Card discard |

**Flame against discard is the whole distinction.** A card paid as Burn goes to the discard and comes
back when the deck reshuffles; a Spent one does not come back until a rest. Two card-shaped icons, and the
flame is what tells them apart — which is exactly the rule they encode.

Burn takes a **bare number**, so it reads as a parameter like *Move 3*, not a modifier (§1.3 of
[../foundry/card-layout.md](../foundry/card-layout.md)). Spent takes none: a card is spent or it is not.

These are **not blocked icons.** The *Blocked icons* mechanic tests what a half *does*, and a cost is
not something it does — a condition switching off every card showing Burn is a rule nobody wrote.
They live in their own `CARDRPG.costIcons` map, out of the test's reach, so a future *Winded* has to
name them deliberately.


### Slate markers (1)

| Placeholder | Name | Shown on | game-icons.net |
|---|---|---|---|
| ⟳ | **Charging** | Every slate with an active ability, beside its recharge | Charging |

The icon carries the recharge — a number of turns, or a boundary. A **tooltip** gives the prose:
*"Recharges after 2 of your turns"*, *"Recharges when the combat ends"*. Icon for the face, words on
hover, per the information tiers in [../foundry/card-layout.md](../foundry/card-layout.md).

### Bonus groups (7)  **[BUILT 2026-12-27]**

A card in a bonus group (core-rules §5) wears the group's colour all the way round its rim and the
group's icon in its bottom-right corner. The rim alone left a grey *Tool* card looking like a card
with no group at all; the icon is a shape, so it reads whatever the colour. The tooltip gives the
group's number and the rule.

| Group | Where the bonus comes from | game-icons.net |
|---|---|---|
| **Body** (1) | Your flesh | Muscle up |
| **Training** (2) | Your practice | Teacher |
| **Tool** (3) | The implement in your hands | Toolbox |
| **Make** (4) | How well it was made or enchanted | Anvil impact |
| **Power** (5) | A force you channel | Rolling energy |
| **Station** (6) | How the world sees you | Crown |
| **Wonder** (7) | Nothing else — it is singular | Star swirl |

### Approaches — skill cards (7)

| Placeholder | Name | game-icons.net |
|---|---|---|
| ✊ | **Might** | Mighty force |
| 🌀 | **Agility** | Run |
| 🌑 | **Shadow** | Spy |
| 👁 | **Wits** | All seeing eye |
| 📜 | **Lore** | Book cover |
| 👑 | **Presence** | Embrassed energy |
| ✶ | **Any** — the wild approach on Inspiration cards | Misdirection |

---

## Tier 2 — needed for a playable combat (27)

### Conditions (21)

These double as Foundry status effects, so they need to read clearly as small overlays on a token,
with room for a duration number.

| Condition | game-icons.net |
|---|---|
| **Dazed** | Surprised |
| **Slowed** | Tortoise |
| **Stunned** | Brain freeze |
| **Invisible** | Invisible |
| **Burning** | Fire silhouette |
| **Frozen** | Frozen body |
| **Poisoned** | Vomiting |
| **Prone** | Falling |
| **Unconscious** | Knockout |
| **Grappled** | Luchador |
| **Silenced** | Silenced |
| **Disarmed** | Drop weapon |
| **Compelled** | Puppet |
| **Blessed** | Aura |
| **Cursed** | Imprisoned |
| **Burdened** | Weight crush |
| **Overloaded** | Weight |
| **Wet** | Droplets |
| **Off-Balance** | Foot trip |
| **Marked** | Crosshair |
| **Judged** | Scales |

The last four are the **openings** (core-rules §7) — conditions that do nothing by themselves and
exist to be read by other cards. They need icons for the same reason as the rest: a player decides
whether to spend a secondary setting one up by looking at the token.

**Vomiting moved.** It was the body-Taint card face while Taint covered poison; poison is its own
condition now, nausea is the thing the icon actually draws, and body Taint — disease and corruption —
took **Virus** instead.

Blessed and Cursed are **condition markers only**. The temporary card they shuffle into your fate
deck is an ordinary Critical or Miss and uses those faces, so all four icons are independent.

### Fate deck (2)

| Name | Notes | game-icons.net |
|---|---|---|
| **Miss** | Lowest card | Blindfold |
| **Critical** | Highest card | Punch blast |

The −2 … +2 cards are numerals and need no symbol.

### Lingering damage (5)

| Placeholder | Name | Notes | game-icons.net |
|---|---|---|---|
| ✖ | **Wound** | A card in your action deck that can't be played | Knee bandage |
| ☣ | **Taint (body)** | Disease and bodily corruption — goes in the **action** deck | Virus |
| ☣ | **Taint (mind)** | Dark magic and horrors — goes in the **skill** deck | Squid head |
| ✖ | **Fear** | Spent when drawn: one square away from the nearest enemy. Action deck only | Terror |
| – | **Injury** | Permanent — a *slate* on the sheet, not a card in a deck (core-rules §8) | Severed hand |

> **[CHANGED 2026-11-08] The intruders have card faces now, not only icons.**
> The art brief filed them under *what does not need art* &mdash; *"two faces, fixed... one picture
> each at most"* &mdash; which was written when there were two of them, and the argument did not
> survive the fifth. **They are the cards a player stares at**: a Wound is dead weight in a hand of
> five, a Fear moves you, a Compulsion forbids the one thing that refills your deck. Eight faces
> are in the brief (Taint keeps its two, body and mind), drawn to read as **wrong** at thumbnail
> size under the interface's dark red wash &mdash; so strong shapes, no fine detail, and no weapon,
> no attacker and no blood. The harm has already happened; the picture is what is left of it.
>
> The icons below stay: an icon is what the rules print and a face is what the card wears.

### Injury categories (5)  **[BUILT 2026-11-08]**

A category names the ritual that lifts it (core-rules §8), so each needs a face on the sheet.
**All five are chosen.**  **[RULED 2026-12-13]** Three of them were placeholders pointing at icons
already in the set (`oppression`, `bottled-bolt`, `lock-spy`, which keep their other jobs), because
the config requires a file that exists. Breaking, Curse and Obligation now have their own.

| Category | Placeholder in use | Why that one | game-icons.net |
|---|---|---|---|
| **Maiming** | `severed-hand` | it is literally the thing | **keep** — Severed hand |
| **Breaking** | `broken-bone` | it is literally the thing, as the severed hand is for Maiming | Broken bone |
| **Curse** | `voodoo-doll` | a curse laid on a person, needle and all | Voodoo doll |
| **Corruption** | `virus` | **deliberate reuse** — this category *is* Taint made permanent | **keep** — Virus |
| **Obligation** | `manacles` | bound to something until whoever holds the key lifts it | Manacles |

And the keyword that makes an injury draw worse, **Maiming**, uses `knee-bandage` — the Wound's
own face, reused on purpose: making a Wound worse is the whole of what the keyword does.

Taint has two faces because core-rules §8 already splits it by which deck it goes into. For the data
model that's one card type with a `flavour` field (`body` / `mind`) selecting the icon, not two types.

**Fear's icon is `terror`**  **[RULED 2026-12-13]**, a figure frozen by fear. Nothing in the system
reads an intruder's icon yet: `WoundCardData` declares none either, and the cards wear their art
faces. The file is downloaded so the rules can print the symbol, which is what this table is for.

---

## Tier 3 — HUD and sheet chrome (16)

Nothing blocks on these; Font Awesome ships with Foundry and covers most of them.

| Group | Entry | game-icons.net |
|---|---|---|
| **Equipment slots** | Hands | Hand |
| | Body | Person |
| | Belt | Belt |
| | Pack | Knapsack |
| | Back — what is stowed rather than held | Scabbard |
| | Cloak | Cloak |
| | Head | Light helm |
| | Neck | Gem pendant |
| | Fingers (two) | Diamond ring |
| | Feet | Fur boot |
| **Deck state** | Exhausted | Oppression |
| | Fate deck | Card random |
| | Rest token | Night sleep |
| **Challenge tracks** | Progress | Target prize |
| | Pressure | Hourglass |
| **Secrets** | Secret slate | Lock spy |

The Discard and Spent counters in the HUD reuse the two **cost** icons from tier 1: a Burn cost
and the Discard counter mean the same pile, and so do a Spent cost and the Spent counter.

### Optional — item tags (9)

Text labels are fine on an item's own face; icons only pay off if tags need to be scannable in a
crowded inventory.

| Tag | game-icons.net |
|---|---|
| Heavy | Anvil |
| Light | Feather |
| Melee | Crossed swords |
| Ranged | Bowman |
| Thrown | Thrown spear |
| Arcane | Spell book |
| Shield | Griffin shield |
| Armour | Lamellar |
| Consumable | Bottled bolt |

---

## Challenge card back

| Use | File stem (game-icons.net or original) | Source |
|---|---|---|
| Challenge deck | challenge | Original Card RPG artwork |

## Status: complete — 93 icons **[2026-12-27]**

The count is **icons first named in that tier**, so the column sums to the folder:

| Tier | Count | Blocks |
|---|---|---|
| 1 | 30 | Card layout and the card schema |
| Bonus groups | 7 | Nothing: the rim already carried the group, the icon makes it legible |
| 2 | 30 | Playable combat |
| 3 | 16 | Polish |
| Challenge back | 1 | Staged challenges |
| *optional tags* | *9* | *nothing* |

Tier 2 **names** 31 and 30 are new, because `virus` is spent twice on purpose: once as the
Tainting effect in tier 1 and again as the Taint card's own face. It is the only icon in the set
doing two jobs, and the Injury categories reuse theirs for the reason written above them.

**93 icons**, including the optional tags, in
[../foundry/cardrpg/icons/](../foundry/cardrpg/icons/) with per-icon credits in
[ATTRIBUTION.md](../foundry/cardrpg/icons/ATTRIBUTION.md). Nothing in the rules or the system is
waiting on an icon decision.

> **[FOUND 2026-11-16] This block read *complete — 63 of 63 chosen* and ***72 icons***, against 81
> files in the folder.** Seven were in the system and had never been written down here: the six
> worn and stowed **equipment slots** the sheet grew after this spec was finished — back, cloak,
> head, neck, fingers, feet, every one of them a `CARDRPG.slots` entry with an icon — and
> **Sift**, an effect built on 2026-11-07, used by four cards and written up in core-rules §8.
>
> Nothing was broken by it: the suite has checked *every icon the config names is a file* for a
> long time, and ATTRIBUTION.md had kept exact pace at 81 of 81. What had no reader was **this
> file**. The difference is that attribution ships with the build and a spec does not, so one was
> maintained and the other was trusted. The suite reads it now, and the three questions it asks are
> the three that were never asked: does the folder hold an icon this file does not list, does this
> file name an icon that is not in the folder, and is every icon credited.

> The Presence icon is spelled **Embrassed energy** upstream, with a double s. That is
> game-icons.net's own spelling, and the filename has to match it.

---

## Licensing and sourcing

- **[game-icons.net](https://game-icons.net)** — mostly **CC BY 3.0**, a few CC0, and the licence and
  author are **per icon**. Record the author for each one as you download, in an `ATTRIBUTION.md`
  that ships with the system. Doing it at download time costs minutes; doing it afterwards means
  re-finding 62 pages.
- Download as **SVG** with a single fill colour, so one CSS rule can grey out a blocked icon.
- Filenames on the site are kebab-case (`sword-wound.svg`, `all-seeing-eye.svg`), which is also a
  reasonable key convention for the icon enum in the system data model.
- **Font Awesome** ships with Foundry — use it for any Tier 3 chrome you'd rather not vendor.

## Still open

The **layout** of a card face — where the three halves sit, how a modifier attaches to its icon, how
a blocked icon is shown as blocked. That's a design pass on the rendered template, and it can wait
until the schema exists.
