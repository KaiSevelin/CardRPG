# Conditions — the complete list (Draft 0.1)

Every condition in the game, in one place: what it does, what the engine actually enforces, and what
in the content applies it.

**This is a reference, not the rule.** [core-rules.md](core-rules.md) §7 is the rule — how a
condition is applied, how a saving throw resolves, how the duration clock works. This document is
what you look at while writing a card or a sheet, and it is **checked against the engine**:
`test/validate.mjs` fails if a condition exists in
[../foundry/cardrpg/module/config.mjs](../foundry/cardrpg/module/config.mjs) and not here, or the
other way round.

A condition is a **token with a number** (its duration) that remembers **who created it** and the
**round it landed in**. The duration ticks at the **end** of the creator's turn and never on the
turn it was applied, so **`duration: 1` means *through the creator's next turn***
([core-rules.md](core-rules.md) §7).

> **[CHANGED 2026-11-09] It used to tick at the start of the creator's turn**, which made a
> duration-1 condition cost the victim exactly one of their own turns and cost the creator its whole
> point: the condition expired *before* the creature that set it could act on it. A brute played
> *Prise It Open*, left a target Exposed, and the armour was back up by the time the brute swung
> again &mdash; so the setup was only ever collectable by somebody else, and of the 24 creatures
> with `brute` exactly **2** run in packs. The clock starts when the creator's turn ends and stops
> when their next one does, which is what makes setup and payoff a thing one creature can do.

**Fire, ice and poison carry a second number.** A `valued` condition has an **intensity** as well
as a duration, printed before it: **Burning 3 (2)** is three damage a turn for two turns. That is the
whole policy — §2 says why.

---

## 1. The conditions

Six kinds, and the kind is what tells you how to write for it.

### 1.1 Timed conditions

Most of these take something away, and they are the fighter's vocabulary. Some give instead:
**Imbued**, **Rallied**, **Unbowed** and **Anchored** are what a god, a banner and a priest put on
you, and they are timed and written the same way. **Graven**, the tattoo's, is not timed: it is in
§1.5, with the conditions that last.

| Condition | Key | Icon | Effect |
|---|---|---|---|
| **Dazed** | `dazed` | surprised | You can't play a secondary. |
| **Slowed** | `slowed` | tortoise | All Move values are halved, rounding down. Two halvings are one. |
| **Stunned** | `stunned` | brain-freeze | You can't play reactions. |
| **Imbued** | `imbued` | electric | **A minor god's power, on loan.** It carries the bonus the named god lends, and it ends when the god's time does &mdash; and then the god takes its price. |
| **Halted** | `halted` | hourglass | **Your turn does not happen.** Not interrupted &mdash; it never took place, and the round moves on without you. |
| **Heckled** | `heckled` | thumb-down | You draw Fate with **disadvantage**. |
| **Prone** | `prone` | falling | Melee Strikes against you have advantage. Ends when its duration runs out, or sooner when you stand up: the first Move you play while Prone spends one of its squares on standing, and Foundry takes Prone off. |
| **Grappled** | `grappled` | luchador | Blocks 👣 Move, and the ⚡ Sidestep reaction. |
| **Silenced** | `silenced` | silenced | Blocks ✦ Cast — casting needs speech. |
| **Disarmed** | `disarmed` | drop-weapon | Blocks ⇄ Ready, and ⚔ with the item it knocked away. You can still fight with what is left in your other hand, or with your fists. A natural weapon is never knocked away, so a figure holding nothing else is not Disarmed. |
| **Burning** | `burning` | fire-silhouette | **Burning N**: N damage at the start of your turn. Meets neither armour nor Block. **Cancels with Wet and Frozen** (§6). |
| **Exposed** | `exposed` | target-prize | Your **armour counts 0**. Block is untouched &mdash; that is Off-Balance's half. |
| **Frozen** | `frozen` | frozen-body | **Frozen N**: your Move values are **reduced by N** after any halving, floor 0; the highest Frozen counts. You still play both halves and keep your reactions. **Cancels with Burning** (§6). |
| **Poisoned** | `poisoned` | vomiting | **Poisoned N**: you are **Dazed**, and take N damage at the start of your turn, past armour and Block. **N may be 0** — the sickness with nothing behind it. Water does nothing for it. |
| **Invisible** | `invisible` | invisible | **Enemies cannot target you.** An **area** still reaches you. **Advantage on 🌑 Shadow** checks and saves. Ends early if you Strike or Cast at an enemy. |
| **Compelled** | `compelled` | puppet | Your **primary** must Strike or Cast at whoever compelled you; if you cannot reach them, it must move you toward them, and if no primary can do either, you may still play a secondary. |
| **Rallied** | `rallied` | rank-2 | **The rally's source**: you carry the bonus it grants while you stay within its reach, renewed at the start of each of your turns. |
| **Unbowed** | `unbowed` | griffin-shield | **Health cannot fall below 1** while it lasts. It adds a floor rather than taking something away. |
| **Anchored** | `anchored` | anvil | **Forced movement never moves you**, and you are **Immune to Prone and Compelled** while it lasts. |

**Invisible is the odd one** — it works by taking something from everybody *else*.

> **[RULED 2026-11-28] It stops targeting, and it stopped handing out advantage.** For as long
> as there have been conditions this row read *Enemies can't target you*, and the engine did
> something else entirely: it gave the invisible figure **advantage on its own attacks**, and
> nothing anywhere prevented one being targeted. It was the only condition in the game whose
> written effect and implemented effect were different things.
>
> **The clause beside it settled which was right.** *Ends early if you Strike or Cast* only
> makes sense for a condition you are hiding behind: an Invisible that is purely an attack
> bonus and expires the moment you attack spends itself on the very attack it was buying. So
> the written effect won, and the advantage went with the ruling rather than being kept beside
> it — nothing has ever printed *and you swing better while unseen*.
>
> **The area is the exception, and it is this document's own**: *Invisible needs an area, not a
> target, because there is no other way to reach it.* A Blast still finds whoever is standing
> in it, which is what keeps the condition answerable.
>
> It still helps a **Shadow** check, which is a sentence about sneaking past a guard rather
> than about swinging, and `advantageOn` is what narrows it to that one approach.

**Poisoned is the scale that starts at 0**, and the only one. *Poisoned 0* is Dazed and nothing else;
each rung above adds that much damage a turn on top of it. **Poisoned N is Burning N plus Dazed** —
which is what keeps it from being a fire with a different icon, and it costs a rung more than Burning
for the same number. Water puts out a fire and does nothing for a poison, and that one absence is the
other half of the difference.

**Burning is fire *and* acid**, and the water rule is why: washing is how an acid burn is treated,
so *cancels with Wet* reads correctly for both. Acid needs no condition of its own — what makes it
acid is **Corrode**, which eats armour rather than people (core-rules §8).

**Burning and Frozen are the mirror pair**, and they mirror in shape as well as fiction: **Burning
spends its value on Health, Frozen spends its value on Move.** Frozen *reduces* where Slowed
*halves*, which is what earns it a place beside Slowed — and at a value at or above your Move you are
not going anywhere, while still playing both halves and keeping your reactions. That is also what
separates it from **Grappled**, which blocks the Move half outright: a Frozen character may still play
*Move 2, then Strike* and get the Strike.

**Compelled is the caster's shape**, and the distinction is the one worth holding onto: a fighter's
condition takes away what you may **do**, a caster's takes away what you may **choose**
([way-cards.md](way-cards.md) §1.7). It subtracts nothing — a full turn, both halves, all reactions,
and no choice of target. That is the compulsion §7 permits: turn removal is limited to **Halted**, one
turn at most.

**Unconscious is never applied by an effect.** It means 0 Health and nothing else, and the engine
refuses to set it any other way.

### 1.2 Openings

These take **nothing**. They exist to be read by other cards, and all the rules for a combo live on
the card that reads it, never here ([core-rules.md](core-rules.md) §7,
[way-cards.md](way-cards.md) §1.6).

| Condition | Key | Icon | Effect | Set most easily by |
|---|---|---|---|---|
| **Wet** | `wet` | droplets | Nothing by itself. **Cancels with Burning** (§6). | Mind — Elemental |
| **Off-Balance** | `offBalance` | foot-trip | Your **Block counts 0**. | Strength |
| **Marked** | `marked` | crosshair | Nothing by itself. | Shade |
| **Judged** | `judged` | scales | Nothing by itself. | Faith |

> **Why these two rather than more cards that ignore armour.**  **[BUILT 2026-11-08]**
>
> A card that pierces is a flag on one step: it fires or it does not, it is invisible until the
> damage is totalled, and on the NPC side it cannot be sized at all. An intent is drawn once per
> **type** (core-rules §3), so `ignoresArmour` on a swarm's card is five attackers at full damage
> in one round &mdash; measured at 99.9% to **94.4%** against Plate &mdash; while `ignores 2` is
> almost nothing, 99.9% to 99.5%. There is no number in between.
>
> A condition has what the flag lacks. It is **visible**, and the figure on the sheet goes to 0.
> It is **setup and payoff**, so the big hit costs two rounds and the second **must** be somebody
> else's &mdash; a flag on a step was one action by one creature. It can be **Shaken Off**, which
> means it is answerable, where a flag never was. And it is **proportional**: worth 4 against Plate
> and 1 against Leather, which is the whole of the argument below.
>
> It does **override** armour rather than composing with it, now that it zeroes. An earlier draft
> of this section claimed composition as the fourth virtue; that was true of *Exposed 2* and is not
> true of this, so it is struck rather than quietly kept. The other three stand, and proportion is
> the better fourth.
>
> **[MEASURED 2026-11-08] And the shape is the argument.** One intent in a five-goblin deck, 1500
> fights a cell, by the hero's armour:
>
> | the intent | armour 1 | armour 3 | armour 4 |
> |---|---|---|---|
> | *today* | 64.4 | 99.5 | 100.0 |
> | `ignores 2` | **60.5** | 95.3 | 100.0 |
> | `ignoresArmour` | **60.5** | 91.5 | 95.5 |
> | **Exposed** (armour &rarr; 0) | **63.1** | 96.8 | 99.0 |
>
> **Look at the first column.** A piercing flag costs the character in Leather **5.0 points** --
> as much as it costs anybody -- because the flag fires whether there was armour to defeat or not.
> Exposed costs them **0.3**, which is noise. It is the only candidate measured in this project
> that is **proportional to what the target was relying on**, and that is what a price for armour
> should be. The Sidestep ban and a Move penalty were free exactly where armour was strong; a
> piercing flag is flat; this one is none of those.
>
> **[MEASURED 2026-11-08] Taking armour to 0 rather than down by 2 keeps that proportion and buys
> the thing the depth dial could not.** The figures above are the zeroing version. At rung 4 it
> costs 0.7 points of win rate where *Exposed 2* cost nothing measurable, drops Health left on a
> win from 10.9 to 10.7, and takes the Wounds a plated character suffers from **0.01 to 0.03** --
> the published encounters finally costing a plated hero something. And it stays free at rung 1,
> which is the property that mattered.
>
> `valued` is gone with it. There was no depth left to write: a defence is either across you or it
> is not, and the duration is the whole dial. That also retires the question of whether two
> sources add, since they cannot add past nothing.
>
> **[DECIDED 2026-11-08] No player card applies Exposed, and none is going to.** A player's route
> to it is *The Weak Spot* out of the critical deck: two cards in twelve, on a Critical, and the deck
> is drawn by whichever side scored one. The Way most obviously owed a card was Strength --
> levering a harness open is weight rather than finesse, and Shade already has the three that go
> through and around armour without needing it opened first -- and that is exactly the card not to
> print. **An applier on a card is a schedule.** A condition that takes a whole defence to nothing
> should be a turn of the deck, not a play you can plan around, and Off-Balance is what the other
> answer looks like after a while: the same size of effect with a dozen appliers, several of them
> consumables under 20 gold, every one of them priced when it was worth a single point of Block.
>
> The standing exception is the NPC intent *Prise It Open*, which keeps it. **The applier list is
> pinned from both ends** -- the cards that apply it, and the deck face that does -- so a new card
> cannot quietly join and the deck cannot quietly lose the only face there is.
>
> **[MEASURED 2026-11-09] And that exception is what the condition clock was changed for.** It
> used to be worth almost nothing: durations ticked at the **start** of the creator's turn, so an
> Exposed set by a brute was gone before that brute acted again and the second attacker had to be
> a creature of another type. Against five attackers all acting on one intent card nobody attacked
> during the window at all, and the card cost the hero **0.3 / 1.1 / 0.6** points of win rate at
> armour 1 / 3 / 4. Its own comment claimed the two-round play *belongs to the big single enemies*;
> a big single enemy was the one creature that could not collect it.
>
> With the clock running to the end of the creator's next turn, the same card measures **2.1 / 4.6
> / 2.5** &mdash; four times what it was, with nothing about the card changed. &sect;1 has the rule
> and why it moved.
>
> So armour has **Exposed** and Block has **Off-Balance**, which already existed and did nothing
> by itself. A condition whose own name says a defence should be worse is the right place to put
> that, and it needed no new key.

**An opening is never resisted** and **never gates a primary** — both are §7 rules, and the second is
machine-checked. Wet and Off-Balance are *states* the world can hand out free; Marked and Judged are
*calls* with no source but a character. Why there are four and no fifth is argued in
[way-cards.md](way-cards.md) §1.6.

### 1.3 Fate conditions

No duration: they last until the card they put in the deck is drawn
([core-rules.md](core-rules.md) §6).

| Condition | Key | Icon | Effect |
|---|---|---|---|
| **Blessed** | `blessed` | aura | Shuffles a temporary **Critical** into the Fate deck. Removed when drawn, or **Lifted** (§9.3). |
| **Cursed** | `cursed` | imprisoned | Shuffles a temporary **Miss** into the Fate deck. Removed when drawn, or **Lifted** (§9.3). |

**NPC fate decks are per *type***, so these are worth inversely what there are of the thing: a Miss
in a deck five goblins share is four-fifths wasted, and a Miss in a lone ogre's twenty is coming for
*it*. That makes Cursed the game's only anti-boss effect, and nothing was designed to make it one.

### 1.4 Derived

Nobody applies these. They are computed from carried weight and last until you drop some
([core-rules.md](core-rules.md) §4). No duration, and they cannot be removed by a cure.

| Condition | Key | Icon | Effect |
|---|---|---|---|
| **Burdened** | `burdened` | weight-crush | Over your carry limit: Slowed, and disadvantage on 🌀 Agility and 🌑 Shadow checks. |
| **Overloaded** | `overloaded` | weight | Over half again your limit: Burdened, and 2 off your maximum Stamina while it lasts. |

**These are the openings nobody has to set.** They are permanent properties of a build rather than
something arranged in a fight, so a card that is brutal against an **Overloaded** target needs no
setter at all and cannot be played around mid-combat. That makes them **counter-build** material
rather than combo material ([way-cards.md](way-cards.md) §1.6).

### 1.5 Lasting  **[2026-12-25]**

No duration. Each lasts until one named thing ends it: a full Cleansing, a long rest, the
controller's concentration, Health above 0, or taking your secondary back. Graven is the exception, because nothing ends it
(§9.1). They used to sit in the timed table, which said something false about each of them.

| Condition | Key | Icon | Effect |
|---|---|---|---|
| **Signs of Corruption** | `signsOfCorruption` | aura | A persistent sign of accumulated Taint. No Health penalty. |
| **Controlling** | `controlling` | aura | Direct one creature in combat. Damage can call for a concentration save. Losing concentration returns it to the GM. |
| **Toxicity** | `toxicity` | vomiting | **Toxicity 1–3** tracks doses of Borrowed Dawn. A completed long rest clears it. See [rituals](rituals-v0.4.md). |
| **Unconscious** | `unconscious` | knockout | At 0 Health. Prone, unable to act or react. Characters keep their initiative place for dying draws (§8). |
| **Graven** | `graven` | aura | **Ink in your skin.** It carries the bonus the tattoo grants, and nothing takes it off. |
| **Upkeep** | `upkeep` | misdirection | **A miracle of The Yellow held up by your secondary.** From your next turn you **cannot play a secondary**; remove it to play one, and the miracle ends. The turn you cast it keeps its secondary. The fight's end takes it. |

### 1.6 From an item  **[RULED 2026-12-25]**

An item puts these on you while it is in use — worn, held or on the belt — and they end when the
item does: take it off or lose it and the condition is gone. They are derived from the item, never
stored, so there is nothing to clean up.

| Condition | Key | Icon | Effect |
|---|---|---|---|
| **Immune** | `immune` | lamellar | Names one condition that an item, a potion, a Tactic, a feature, a prepared spell or Anchored keeps off you. That condition is **refused** when something tries to put it on you, and a condition that carries it loses that half and keeps the rest: Immune to Dazed means Poisoned still hurts and no longer costs your secondary. |

---

## 2. Intensity, and why only three have it

> **A condition carries an intensity only when the fiction has a reading between "a candle" and
> "a dragon". Three do: fire, ice and poison. Everything else is binary.**

**Dazed 3 means nothing.** Nor does Prone 2, Grappled 4 or Marked 2 — you are either holding a
secondary or you are not, either on the floor or not, either the one they are aiming at or not. And a
second number is a cost **every** condition pays: two figures to read on a token the size of a
thumbnail and a player asking which is which. Paying that for every entry that cannot use it
is the whole of the argument against a general scale.

Fire, ice and poison have the thing the others do not: a continuum nobody can round off. A candle, a
torch, a burning building and dragonfire are not *longer* fires, they are **fiercer** ones — and the
duration-only version could not tell them apart, because it priced fire entirely by how long it
lasted:

| Before | Meant |
|---|---|
| Burning (1) | 1 damage |
| Burning (5) | 5 damage, one a turn, for five turns |

**That second row is not only a fiction problem.** Duration past the length of the fight is worth
nothing, so a Burning (5) on a 5-Health goblin kills it on a round that never arrives. Fire's whole
dial ran out at about four and dragonfire had nowhere left to go. Intensity is the dial that was
missing, and with it the two numbers divide cleanly:

> **Duration says how long. Intensity says how hard. Burning spends its value on Health and Frozen
> spends its value on Move.**

### 2.1 Bands

Burning meets **neither armour nor Block** — it is non-action damage
([core-rules.md](core-rules.md) §5), so nothing in the game reduces it. That keeps the band tight:

| Burning | Belongs to |
|---|---|
| **1** | a card, or a torch |
| **2** | a strength-1 or -2 formula |
| **3** | a strength-3 formula — a starter Strike every turn, and unblockable |
| **4–5** | **monsters only**, and dragonfire is the 5 |

Frozen is easier to price, because it spends nothing anyone needs to survive:

| Frozen | Means |
|---|---|
| **1–2** | the ordinary card and formula range |
| **3+** | nobody is going anywhere — which is fine, they still get a whole turn |

**Poisoned costs about half a rung more than Burning at the same number**, because the Dazed rides
along at every value — and that figure is **measured** over five seeds
([../sim/analysis-2026-10-30.md](../sim/analysis-2026-10-30.md) §9):

| Poisoned | Belongs to | Against Burning, measured |
|---|---|---|
| **0** | a card, or strength 1 | costs **less** than a Burning 1 |
| **1** | a strength-2 formula | a Burning 1 **and 3.9 points** |
| **2** | a strength-3 formula | a Burning 2 **and 4.4 points** |
| **3+** | **monsters only** | |

> **A damage rung is 7.4 points of win rate and Dazed is 4.0** — so Dazed is **0.54** of a rung. The
> rungs above were right and the reason was wrong twice over: Poisoned 1 belongs at strength 2 because
> it **exceeds** a Burning 1, not because it equals a Burning 2.

**The gap is flat, and that is the whole of it.** About 4 points at every value, which is just the
price of Dazed — because Poisoned N **is** Burning N plus Dazed, and the Dazed costs the same whatever
the burn. An earlier draft of this table reported the gap *shrinking* and explained why; the
explanation was invented for a single-seed difference that was not there (§9 of the analysis).

### 2.2 Two rules the second number needs, and no more

**A Partial shortens a burn; it does not cool one.** Intensity rides through the saving throw
untouched and only the duration halves. One save still covers both numbers.

**A second application adds the durations, up to 3, and keeps the fiercer intensity.**
**[CHANGED 2026-12-11]** It was the max of each number; the rules review (B6) let a repeated
condition grow without letting it run forever. A fresh application that prints more than 3 keeps its
own length, and ground or an aura that renews a condition each round keeps the longer duration and
never adds. A candle thrown after a dragon still leaves the dragon's fire burning.

---

## 3. What is deliberately *not* here

Three things that a scale invites and that this list refuses:

| | Why not |
|---|---|
| **A ladder of named steps** — Warm, Burning, Immolated | three icons, three entries and three sets of rules for one continuous thing. The number is strictly better |
| **Intensity on everything** | eighteen of twenty cannot use it, and they would all pay the reading cost |
| **Stacking intensity** — two Burnings making a hotter one | an effect whose value grows by being applied again has no ceiling. Intensity takes the higher; only the duration adds, and it stops at 3 |

---

## 4. What is not a condition — the test

The question comes up for anything persistent (**mounted**, flying, hidden, prepared), so it is worth
one line rather than a ruling each time:

> **A condition is something done *to* you that will stop.** No creator means it is not a condition
> — unless it is computed from a number you can change, which is the one exception and covers
> exactly three entries: **Burdened** and **Overloaded** from carried weight, and **Unconscious** from
> Health.

That test accepts all twenty above and rejects the usual candidates. Worked through for the two that
have actually come up:

### 4.1 Poison is a condition — and disease is not

These two were one thing and are now two, and the line between them is worth stating on its own:

> **Taint outlives the fight. A condition does not.** A venom is a condition; a plague is Taint.

So **poison is the `poisoned` condition** (§1.1) — Dazed plus N damage a turn, running out when its
duration does — and **Taint is disease, rot and corruption**, cards in a deck you play from that
survive a rest and need a cure. A poison still with you next week was never a poison.

**That split is cleaner than the one it replaced.** core-rules §8 used to list poison alongside
disease and cursed places, so a venom took effect by putting a card in your discard that bit at a
moment nobody chose — which is exactly right for a plague and exactly wrong for a snake. Nothing
happened when you were bitten. Now something does.

**Body Taint keeps the mechanic and loses the name:** the action deck is for **disease and bodily
corruption**, the skill deck for dark magic and horrors, and the body face moved from *Vomiting* to
*Virus* because nausea is what the Poisoned condition draws.

**The fast/slow dial stayed with Taint**, where it still earns its place: a curse that strikes you
down in the temple puts the card in your **hand**, a rot that takes a month puts it in your
**discard**. It was built for poison and turned out to describe corruption just as well.

And where a poison wants something *Poisoned N* cannot say, it borrows a condition that exists: a
**paralytic** is *Frozen*, a **soporific** is *Dazed* on its own. Neither is a new entry.

### 4.2 Mounted is not a condition

| Test | Mounted |
|---|---|
| **A creator?** | no — you got on the horse |
| **A duration?** | no — it lasts until you get off |
| **Computed from a number?** | no — it is a relationship to another creature |

**And the design had already classified it.** [leveling.md](leveling.md) §5a.1 lists **gear you can
lose** as a resource and names *a mount* first — *"ordinary without it, and the GM can take it"* — and
[specializations.md](specializations.md) hands that resource to the **Knight**. A mount is gear, and
the Knight's price is that it can be taken away.

**Its only mechanical job today is making a card playable.** The Knight's *The Lance* says *"needs the
mount"*, which is the same requirement as *"needs both hands"* or *"needs a Light item"* — and the
game already has machinery for whether a half can be played, which is where this belongs. **Mounted
is a requirement, not a condition.**

**The one wrinkle, and the shape that answers it:** a mount can be attacked and killed, which no
slate can, so it is an **actor** rather than purely gear — and what sits on the rider's sheet is a
*link* to it. The precedent is already in the condition list: **Compelled** stores *who* compelled
you in `creatorId` and needs no field for it. A rider's link is the same shape, in the other
direction.

**And being unhorsed needs no new condition either:** a rider knocked off is **Prone** and no longer
linked, which is two things the game already has.

> **[RULED 2026-12-13] Mounts as a whole**, built in `mounts.mjs` on the shape this section set: a
> horse is a creature, the rider holds a link to it, and being thrown is **Prone** plus the link
> gone. The horse never takes a turn of its own; the rider's Move half moves it the card's number and
> what the horse carries on top of it (ruled after the simulation; equipment.md §10).
> Getting on or off is the rider's Move half. A rider is thrown when the horse drops to 0, when the
> rider is pushed or pulled, when the rider is made Prone, or when the horse is Stunned and the rider
> fails an Agility 5 save. The numbers and prices are in [equipment.md](equipment.md) §10.

---

## 5. Flags — the machine-readable shape

What `CARDRPG.conditions` carries. Anything not listed is absent on that entry.

| Key | `blocks` | other flags |
|---|---|---|
| `dazed` | | `blocksSecondary` |
| `slowed` | | `halvesMove` |
| `stunned` | | `blocksReactions` |
| `halted` | | `blocksTurn`, `blocksSecondary`, `blocksReactions` |
| `invisible` | | |
| `burning` | | `valued`, `damagePerTurn`, `cancels` → `wet`, `frozen` |
| `frozen` | | `valued`, `reducesMove`, `cancels` → `burning` |
| `toxicity` | | `valued`, `noDuration`, `clearsOnLongRest` |
| `poisoned` | | `valued`, `damagePerTurn`, `blocksSecondary`, `carries` → `dazed` |
| `prone` | | |
| `unconscious` | | `blocksTurn`, `blocksReactions` |
| `grappled` | `boot-prints` | |
| `silenced` | `magic-swirl` | |
| `disarmed` | `school-bag` | |
| `compelled` | | |
| `heckled` | | `drawsWithDisadvantage` |
| `graven` | | `noDuration`, `permanent` |
| `imbued` | | |
| `rallied` | | |
| `unbowed` | | `floorsHealth` → 1 |
| `blessed` | | `noDuration` |
| `cursed` | | `noDuration` |
| `burdened` | | `noDuration`, `derived`, `halvesMove` |
| `overloaded` | | `noDuration`, `derived`, `halvesMove` |
| `wet` | | `opening`, `cancels` → `burning` |
| `exposed` | | `zeroesArmour` |
| `offBalance` | | `opening`, `zeroesBlock` |
| `marked` | | `opening` |
| `judged` | | `opening` |
| `immune` | | `noDuration`, `fromItem` |

**`blocks` names icon keys, not verbs**, because that is how *Blocked icons* works
([core-rules.md](core-rules.md) §10): a condition switches off any card half showing the icon, and the
other half of the same card stays playable. A blocked icon never takes the card's printed reaction.

---

## 6. Conditions that interact

One relation, and **fire is on both ends of it** — which is why there is no table.

> **Fire cancels water in either of its states.** Neither **Burning** nor **Wet**, and neither
> **Burning** nor **Frozen**, lands on a target already carrying the other: whichever arrives second
> ends the first **without itself landing**. A wet target steams, a frozen one thaws.

`cancels` is symmetric data — both entries carry it — so nothing has to search backwards. The rules
sentence lives on **Burning** rather than on Wet, which keeps the promise that an opening carries no
rules of its own.

Conditions from cards, ground and auras all follow this cancellation rule. If ground or an aura
cancels a condition, it can apply its own effect on a later renewal.

A second application of the same condition keeps the **longer** duration and, for a valued
condition, the **fiercer** intensity, independently. It takes any new bonus as a whole and
restarts the duration clock from the latest application. A ground or aura condition uses the
affected figure's clock.

### 6.1 Why there is no counter table

Only cancellation is defined on the condition. Cards define the other interactions they use.

| Relation | Example | Where it lives |
|---|---|---|
| **cancels** | fire against water | **data** — symmetric, and one relation covers both pairs |
| **raises the save** | Wet makes Frost harder to resist: Agility 7 or Shadow 8 instead of 3 or 4 | **the card** — *Frost* |
| **doubles the printed effect** | Frozen doubles Frost's intensity or Gust's push. Burning doubles Scorch's intensity | **the card** — *Frost*, *Frost-dipped Bolt*, *Gust*, *Scorch* |
| **harder to resist** | Burning raises the save from Might 3 or Agility 4 to Might 5 or Agility 6 | **the card** — *Smoke in the Lungs* |
| **trade control for damage** | A hit against a Frozen target adds 4 damage and ends Frozen | **the card** — *Shatter* |
| **removes** | shedding Slowed or Prone | **the card** — *Walk It Off*, a cure, standing up |
| **suppresses** | A on you means B cannot land | **nowhere**; nothing has ever wanted it |

The test is the one the openings already pass, and it is the only thing standing between this list and
the interaction matrix that kills systems built this way:

> **Put the relation on the card. Move it onto the condition only when every table would rule it the
> same way whatever card was played.**

Exactly one relation clears that bar. Everyone already knows what happens when water meets fire, and
they know it before reading the card — so `cancels` is data, and it is the only entry. Nobody has a
prior opinion about whether being Dazed ought to protect you from being Compelled, so a card that
wants that says so itself, and the next card is free to disagree. **A relation in data is a rule in
every future card whether its author wanted it or not**, which is the cost a matrix hides.

What the idea *does* earn is a **reference column** rather than a mechanic — §9.1: for each condition,
what in the content takes it off. Pure lookup, nothing behind it, and writing it out is what turned up
the finding worth having.

---

## 7. How each one lands

From [core-rules.md](core-rules.md) §7, and it is a two-way split with one exception:

| How | When | Resolution |
|---|---|---|
| **Rides an attack** | the condition is printed beside a Strike or Cast that connected | no separate check — the attack already drew fate |
| **Is the action** | the condition is the whole of the half | the target makes a **saving throw**: it plays approach cards and draws Fate against the number the card prints for each approach |
| **Derived** | Burdened, Overloaded | computed from weight; no check exists |

A **Partial** comes only from a token whose +2 reaches. It gives **half the duration, rounded
down** — so a short condition is shrugged off and a long one still bites — or the `lesser`
condition if the half prints one. A **Miss** is a fail and a
**Critical** a clean success.

**This is why a spell's conditions may be stronger than a card's.** A fighter's condition usually
rides a Strike and is never saved against; a spell's condition usually *is* the spell, so it is. The
save is what casters pay ([way-cards.md](way-cards.md) §1.7).

### Which approaches a save offers

The author's choice, and it should follow what the thing actually does. **[RULED 2026-12-25]** A
save always offers two, each with its own number, the second usually one harder: Grappled is
*Might 3 or Agility 4*. The first approach is the one in this table:

| | Resists |
|---|---|
| ✊ **Might** | being held, moved or worn down — Grappled, Burning |
| 🌀 **Agility** | anything you could get out of the way of — Prone, areas |
| 👁 **Wits** | being fooled or caught out |
| 👑 **Presence** | being cowed or compelled — **Compelled** |
| 📜 **Lore** | magic you understand well enough to shed |
| 🌑 **Shadow** | not being the one it finds |

---

## 8. What the engine enforces

The engine's posture everywhere is **advise, don't enforce** — it shows you what is legal and lets
the table play. This column says which half of that each condition gets.

**The three conditions that take a whole category away are the exception, and they are enforced.**
Dazed costs you a half, Stunned your reactions, Halted the turn; none of those is a choice the table
is making, and a greyed-out button is not a rule. Each has a getter on the actor — `noSecondary`,
`noReactions`, `noTurn` — and `cannotAct` (can-act.mjs) reads them for every road that asks whether a figure may act; `refusesAction` in the resolver says its answer out loud before an action resolves,
naming the condition in the refusal so a player knows why rather than suspecting a bug. **It refuses
a cast before the cast is paid for**, which is the reason the guard is in the engine and not only in
the tray: the price and the effect are two separate steps.

| Condition | Enforced | How |
|---|---|---|
| **Dazed** | **yes** | the tray allows a primary only, and says so. **On a creature it is the second step of its intent** ([core-rules.md](core-rules.md) §9) &mdash; every NPC step was resolved as a *primary* until 2026-11-28, so three of Dazed's four appliers were player cards and all three did nothing to a monster |
| **Stunned** | **yes** | `reactionsFor` returns nothing at all while `noReactions` is true, so there is no reaction to offer — this row said "advisory, reactions have no legality gate" long after that gate was written |
| **Graven** | advisory | the bonus it carries is read by `collectBonuses`, grouped under `graven` so two tattoos on the same verb cap each other |
| **Imbued** | advisory | the same reader, grouped under `imbued`: the bonus rides on the condition instance, because what a god lends is the bargain's business and not the word's |
| **Halted** | **yes** | `refusesAction` refuses every Strike, Cast, Defend, heal, Use and check, in the resolver rather than the tray. **It does not skip the turn in initiative** — whose turn it is stays the GM's to run; it makes the turn do nothing, which is what the condition says |
| **Heckled** | **yes** | the Fate draw reads it, the same way Invisible is read &mdash; **both** fate draws since 2026-11-15. This row was true of attacks and false of skill checks for as long as it had been written: the flag was read inside `advantageFor`, which only `resolveAttack` calls, so the one check a heckle exists to spoil never noticed it. `conditionSway` is the reader now and `resolveCheck` asks it too |
| **Slowed** | **yes, on the face** | the printed Move is halved — Move itself is never resolved, figures are moved by hand |
| **Grappled** / **Silenced** / **Disarmed** | **yes** | via `blocks` → blocked icons; since 2026-12-27 Disarmed records the item it knocked away (`item` on the condition) and the tray and `resolveAttack` refuse a Strike with it |
| **Exposed**, **Off-Balance** | **yes, on the sheet** | the derived `armor` and `blockNow` read **0**, so the number a player reads is the number the attack meets &mdash; the same decision Slowed makes about a printed Move |
| **Burning**, **Poisoned** | **yes** | their value in damage at the start of the victim's turn, off the `damagePerTurn` flag, and they add |
| **Poisoned**'s Dazed | **yes** | the same `blocksSecondary` flag Dazed uses, so it cost no code |
| **Immune** | **yes** | derived from the items in use, the potions drunk, the Tactic, the features, the prepared spells whose state holds and the conditions that keep one off (`immunities` on the character); `resolveCondition` refuses the named condition with a line in chat, and `noSecondary` waives it and what `carries` it |
| **Prone** | **yes** | melee advantage, and standing up: the first Move played while Prone is charged one square and takes Prone off **[BUILT 2026-12-31]** |
| **Invisible** | **yes** | a reaction shot holds as well **[2026-12-27]**: an Overwatch or a Counter (a set spear) at an Invisible enemy is not fired, the chat says so, and nothing is spent. `resolveAttack` refuses a single target that carries it, naming the condition, **before the Fate draw and before anything is paid**; an **area** is exempt, which is the rule's own exception. The *Silvered Head*'s `seesInvisible` is read at the same line and is the one thing that buys past it. Until 2026-11-28 this row read *partial* and described the opposite behaviour &mdash; advantage to the attacker, targeting untouched. On a **check** it still reaches **Shadow only** (`advantageOn`), and a list narrows an **attack** to nothing as well: being unseen does nothing for recalling a genealogy, forcing a door, or swinging a sword. **Disadvantage is not narrowed this way**, because Heckled does not say where it hurts |
| **Compelled** | **yes, for a character** **[2026-12-27]** | the tray refuses a primary that neither Strikes or Casts at the compeller nor moves; a creature's tray tells the GM whom its attack goes at |
| **Blessed** / **Cursed** | **yes** | applying one shuffles a temporary Critical or Miss into the target's Fate deck, off the `temporaryFate` flag; `drawFate` has always removed it when drawn |
| **Burdened** / **Overloaded** | **yes** | derived from weight every time the sheet recomputes; since 2026-12-27 `disadvantageOn` gives Agility and Shadow checks disadvantage (`conditionSway`) |
| the four **openings** | **yes** | a combo clause reads them in the damage line, the fate draw and the saving throw |

> Three config flags — `blocksSecondary`, `blocksReactions` and `halvesMove` — were declared and read
> **nowhere** until this document was written. Dazed and Stunned worked anyway because the tray
> hardcoded their keys; **Slowed did nothing at all**, and neither did the Move-halving half of
> Burdened and Overloaded. The flags are now the source of truth, so a new condition that costs a
> secondary needs a config entry and no code.

---

## 9. What applies each one

Every source in the content as it stands, generated from the content by `npm run handbook`, so it
cannot fall behind it. A step that Shakes a condition off is not a source of it.

<!-- generated: condition-sources -->

| Condition | Applied by |
|---|---|
| **Dazed** | *Backlash* (Wild Magic) · *Drowsing Oil* (item) · *Grave Chill* (Necromancy) · *Jeer* (starter) · *Mock* (Shade) · *Screaming Shaft* (item) · *Smoke in the Lungs* (Elemental Magic) · *The Land Jelly* (minor god) · *The Second Thought* (Fagar) · *The Silent Hour* (The Grey) · *Wrong Face* (Glamour) |
| **Slowed** | *Bear It Down* (creature intent) · *Fouled in the Line* (trap deck) · *Pin the Shadow* (Shade) · *Set* (Trapmaker) · *The Cat God* (minor god) · *Wolf Peak Censer* (item) |
| **Stunned** | *Lightning* (Elemental Magic) |
| **Halted** | *Stopped Cold* (critical deck) · *The Grey Hour* (The Grey) |
| **Invisible** | *Fade* (creature intent) · *Not Here* (Glamour) · *Open Door* (Wild Magic) · *Smoke and Go* (Shade) · *Smoke Bomb* (item) · *Vanish* (Shade) · *Veil* (Wild Magic) |
| **Heckled** | every **Heckle** reaction, on an enemy that arrives next to you · *Needle* (Bard) |
| **Burning** | *Armoured Slug* (creature) · *Baal Fagor* (creature) · *Boil* (Blood Magic) · *Djinn* (creature) · *Dragon* (creature) · *Firepot* (item) · *Flesh of the Earth* (Elemental Magic) · *Lindworm* (creature) · *Oil-wrapped Shaft* (item) · *Scorch* (Elemental Magic) · *Striker Pot* (item) · *Terror Fly* (creature) · *The Quenched Blade* (item) |
| **Poisoned** | *Assassin's Tincture* (item) · *Black Lotus* (item) · *Blade Venom* (item) · *Choke Jar* (item) · *Grave-cap Extract* (item) · *Grey Assassin* (creature) · *Keres* (creature) · *Serpent's Milk* (item) · *Slitherer* (creature) · *Something on the Teeth* (trap deck) · *Stinger* (creature) · *The Cat God* (creature) · *The Kingmaker's Draught* (Poison) · *The Long Dose* (Poison) · *The Quick Dose* (Poison) · *The Second Dose* (The Purple) · *The Shared Cup* (Poison) · *Wither* (Poison) · *Wyvern* (creature) |
| **Exposed** | *A Strap Gone* (trap deck) · *Prise It Open* (creature intent) · *The Weak Spot* (critical deck) |
| **Frozen** | *Frost* (Elemental Magic) · *Frost-dipped Bolt* (item) · *The Winter Lady* (creature) |
| **Prone** | *Knock It Down* (creature intent) · *Sweep the Leg* (Strength) · *The Long Step* (Wild Magic) |
| **Unconscious** | 0 Health |
| **Grappled** | *Bear It Down* (creature intent) · *Bear Trap* (item) · *Caught by the Ankle* (trap deck) · *Drag Down* (creature intent) · *Get a Grip* (Street Fighter) · *Mother Longhand* (minor god) · *Net* (item) · *Net Bolt* (item) · *Overbear* (Strength) · *Snare Line* (item) · *The Binding Circle* (Demonology) |
| **Silenced** | *Hush Stone* (item) · *The Shut Mouth* (Ward Magic) · *The Winter Lady* (minor god) |
| **Disarmed** | *Beat the Blade* (Strength) · *It Keeps the Blade* (trap deck) |
| **Compelled** | *Play to the Crowd* (Gladiator) · *Roar* (Strength) · *Taunt* (starter) · *The Driven Out* (Vulpet) · *The Lesser Name* (Demonology) · *The Outcast's Due* (Vulpet) · *The True Name* (Demonology) · *Whistling Shaft* (item) |
| **Graven** | *Graven Strength* (Tattoo Magic) · *The Whole Skin* (Tattoo Magic) |
| **Imbued** | *The Great Bargain* (Spiritualism) |
| **Rallied** | *Company Standard* (item) · *The Marshal's Line* (feature) |
| **Unbowed** | *Stand Where I Stand* (Vax) |
| **Anchored** | *The Line Holds* (Vax) |
| **Upkeep** | *The Lie That Held* (The Yellow) · *The Planted Word* (The Yellow) · *The Rumour* (The Yellow) · *The Whole Cloth* (The Yellow) |
| **Immune** | *Helm of the Watchful* (item) · *Mantle of the Unburdened* (item) · *Nothing to Carry* (Asceticism) · *The Whole Skin* (Tattoo Magic) |
| **Blessed** | *A Word for You* (The Eternal Spirit) · *Aecht's Obol* (item) · *Second Sight* (Wild Magic) · *The Long Prayer* (Faith) |
| **Cursed** | *Residue* (Wild Magic) · *The Evil Eye* (Glamour) · *The Mourning Blade* (item) |
| **Signs of Corruption** | three Taint cards across your decks |
| **Controlling** | battle control or a vessel release |
| **Toxicity** | drinking Draughts of Borrowed Dawn |
| **Burdened** | carried weight |
| **Overloaded** | carried weight |
| **Wet** | *Burst Skin* (item) · *Drag Under* (creature intent) · *Frost* (Elemental Magic) · *Rain* (Elemental Magic) · *Steam Veil* (Elemental Magic) · *The Standing Flood* (Elemental Magic) · *Undertow* (Sessyfyn) |
| **Off-Balance** | *Beat the Blade* (Strength) · *Blunt Head* (item) · *Cloak of Nettles* (item) · *Flask of Oil* (item) · *Lightning* (Elemental Magic) · *Off the Lip* (trap deck) · *Off Their Feet* (Strength) · *Shoulder Check* (Strength) · *Slick* (Poison) · *Sweep the Leg* (Strength) · *Take the Legs* (creature intent) · *Taste of the Rot* (The Purple) · *The Crooked Word* (starter) · *Thrown Off* (critical deck) · *Wand of the Open Guard* (item) |
| **Marked** | *A Hand on the Shoulder* (The Grey) · *Call the Shot* (Shade) · *Chalked Shaft* (item) · *Jeer* (starter) · *Marked Arrowhead* (item) · *Mock* (Shade) · *Named* (Duellist) · *Open Door* (Wild Magic) · *Pin the Shadow* (Shade) · *Single It Out* (creature intent) · *Taunt* (starter) · *The Club of Vax* (item) · *The Mark of Things to Come* (Divination) · *The Second Thought* (Fagar) |
| **Judged** | *Accuse* (creature intent) · *Accuser's Ring* (item) · *Name the Guilty* (The Eternal God) · *The Writ* (Inquisitor) |

<!-- /generated: condition-sources -->

**Every condition can now be created and every condition has an answer**, which was not true until
this was checked: *Silenced* and *Disarmed* were fully specified, had icons, were wired into blocked
icons — and **nothing in the game could cause either.** They were the two conditions a character could
suffer and nobody could inflict. *The Shut Mouth* and *Beat the Blade* close that, and the schools
they went to are the ones that should have had them: Ward decides whether magic happens, and knocking
a sword out of a hand is a fighter's trick.

`test/validate.mjs` now fails if any condition's cell in either table is the bare word **nothing**, so
the next one cannot be added without a source and an answer. The three kinds of answer it accepts are
all answers:

| | Counts as an answer |
|---|---|
| **a card** | Shake Off, a cure, a targeted counter, water on a fire |
| **a fact** | Health above 0 for Unconscious; dropping weight for Burdened; attacking, for Invisible |
| **the clock, stated** | the four openings, whose duration is the answer *by design* — they are cheap to set and worth little, and making them shakeable would let an enemy trade one secondary for the party's whole combo |

The check is deliberately loose about *what* the answer is and strict about there **being** one. A
reference that says "nothing" is a hole somebody will fall into; a reference that says "the clock, and
here is why" is a decision.

### 9.1 What takes each one off

> **Graven is the one with no answer, and that is the point of it.** The five ways a condition ends
> are Health, weight, the clock, a Lift and a Shake, and a tattoo is none of them. It declares
> `permanent: true` so that saying so is a decision rather than an oversight &mdash; a condition
> recognised by having no flags would be indistinguishable from one that forgot them.
>
> So its row below reads **nothing**, the one place in this document where that word is an answer
> instead of a hole, and the suite holds the pair together in both directions: a condition config
> calls permanent must say nothing here, and every other condition must say something.

§6.1's answer to *which conditions counter which*: a reference column rather than a mechanic. Every
removal in the content, and the gaps are the point.

| Condition | Taken off by |
|---|---|
| **Burning** | **Wet or Frozen** (they cancel) · **Shake Off** · the duration |
| **Frozen** | **Burning** (it thaws) · **Shake Off** · the duration |
| **Wet** | **Burning** (it steams) · the duration. Not shakeable — an opening, *by design* |
| **Exposed** | **Shake Off** · the duration. All of your armour back at once, which is what makes it answerable where a card that ignored armour never was |
| **Slowed**, **Prone**, **Poisoned** | **Shake Off** · the duration. An **antidote** is the item form of a Shake Off on Poisoned |
| **Off-Balance** | **the duration**, and only the duration — an opening cannot be shaken off, *by design* |
| **Prone** | also standing up, for Move 1 |
| **Burdened**, **Overloaded** | dropping weight, and nothing else — no cure touches them |
| **Invisible** | attacking, which ends it early · the duration. A boon, so not shakeable |
| **Blessed**, **Cursed** | drawing the card they put in the deck · **Lift** (§9.3) |
| **Unconscious** | Health above 0, and nothing else — it has no duration to spend |
| **Dazed**, **Stunned**, **Grappled**, **Silenced**, **Disarmed**, **Compelled**, **Halted** | **Shake Off** (§9.2) · the duration |
| **Heckled** | **Shake Off** · the duration, which is the heckler's next turn |
| **Marked**, **Judged** | **the duration**, and only the duration — an opening cannot be shaken off, *by design* |
| **Signs of Corruption** | Full cleansing. Stays if only a single card is removed. |
| **Controlling** | Loss of concentration, release, expiry or combat ending |
| **Toxicity** | **Long rest** |
| **Graven** | **nothing** |
| **Immune** | **Taking the item off**, or losing it · for a feature, nothing · for a spell, emptying its state or its slot · for Anchored, the round running out |
| **Anchored** | **the clock** — one round. A boon, so not shakeable |
| **Upkeep** | **removing it**, which is playing the secondary again, and the miracle ends with it · the fight ending |
| **Imbued** | **the duration** — three rounds, which is the length of the loan |
| **Rallied** | **walking out of reach** stops the renewal and lets the duration expire. A boon, so not shakeable: a man who would rather not be led walks away |
| **Unbowed** | **the clock** — one round, and the god's protection is not something anybody is in a hurry to be rid of. A boon, so not shakeable **[RULED 2026-12-27]**: a Shake Off reaches past every boon to the hindrance under it |

That table is the state **before** a dispel existed, and eight conditions had no answer at all
beyond waiting a turn. Six cards in the content print a duration of **(2)**, so waiting could mean
two turns of blocked feet or a lost secondary — which is what argued for **Shake Off**.

**`rallied` is the first condition whose answer is distance**, and it is worth saying how, because
it is a shape this document did not have. It is applied by an **aura** rather than by a card, and an
aura is a zone with the anchor moved from a square to a figure: the condition carries a duration of
one round and renews at the start of every turn you spend in reach. Ground also applies on arrival
(§11 of [core-rules.md](core-rules.md)). After you leave reach, the aura stops renewing and this
one-round condition expires at the end of your next turn after the round it last renewed. The same
clock applies when the bearer dies, drops the item, or moves out of reach.

The **Shake Off** in its row is there for honesty rather than for use. The five ways a condition ends
are Health, weight, the clock, a Lift and a Shake, and *renewed while you stand there* is none of
them — so rather than invent a sixth bucket for one condition, it falls in the one it genuinely
belongs to: a man may refuse to be led. It will be back at the start of his next turn if he is still
standing in the colours' shadow, which is the correct outcome and costs him a card to learn.

**What an aura is worth rides on the condition instance, not on the word.** That is how Graven and
Imbued are built and for their reason: a standard is Defend +1 to the men around it and the next
aura will be something else, so "Rallied" is not a number the way Burning is. Two of them do not
stack — a bonus group caps bonuses to one action (§5 of [core-rules.md](core-rules.md)) and the group
is the condition's own key — so a second standard in the same square of ground buys nothing.

### 9.2 Shake Off, and why it spends duration

The keyword is in [core-rules.md](core-rules.md) §7. The design decision is one line:

> **A dispel spends a condition's duration rather than removing the condition.**

Removing is binary, and binary removal makes conditions not matter. **Conditions are where the Ways
live** ([way-cards.md](way-cards.md) §1.2) — half the content applies one — so a cheap *remove any
condition* would be an attack on half the game, and every condition written afterwards would have to
be priced against somebody holding the answer. Spending duration scales instead: a **(1)** goes to the
cheapest card, a **(3)** needs three efforts or one real spell, and the trade is always about a half
for a turn however fierce the condition.

**The exclusions are one rule, not a list.** You can shake off what is being *done* to you, never
what is simply *true* of you — and everything on the excluded side already carried `noDuration` or
`opening` before the keyword existed, so `CARDRPG.shakeable` is derived from flags rather than being
a fifth flag that could drift (§5).

### 9.3 Lift, and the five ways out

> **Shake Off spends a duration. Lift removes one named condition, whatever its duration.**
> (It was *what has no duration to spend* until the rules review, B13; Shake Off now always takes
> the **last** shakeable condition, with nothing carried over.)

Blessed and Cursed had **no** way out but the draw, which is the gap the question *"can everything be
dispelled?"* actually finds. A curse is about **sixteen fate draws** long on average — the temporary
card is one of three that reshuffle the deck, so it comes up about a third of the time — which is
roughly a fight, with a tail of three. Lifting a curse is the oldest job a priest has, and nothing
could do it.

Lift takes the marker off the character **and** the temporary card out of the fate deck. Doing only
the first would leave a Miss in there that nothing would ever account for.

**The complete picture, and it is exhaustive:**

| How it ends | How many | Which |
|---|---|---|
| **Shake Off** | **18** | the timed conditions, Graven aside |
| **Lift** | **2** | Blessed, Cursed |
| **Drop weight** — free, any time, never an action | **2** | Burdened, Overloaded |
| **The clock**, *by design* | **4** | the four openings |
| **Health above 0** | **1** | Unconscious |
| **Full cleansing** | **1** | Signs of Corruption |
| **Concentration** | **1** | Controlling |
| **Long rest** | **1** | Toxicity |
| **Nothing**, by design | **1** | Graven: ink does not wash off |

`test/validate.mjs` checks each bucket's size and that they add to the whole list, so a condition in
no bucket — or in two — fails. That is a stronger check than the one in §9.1: that one asks whether an
answer is *written down*, this one asks whether the rules actually provide one.

**Twenty of twenty-eight come off to a card.** The eight that do not each answer to something that
is not a card, or to nothing at all in Graven's case, and only the openings have nothing that will
hurry them. That is deliberate: an
opening is cheap to set and worth little alone, and letting an enemy spend one secondary to undo the
party's whole combo would make combos unplayable. **Marked and Judged are the purest case** — they
are *calls*, not states (§1.2), and you cannot wash off somebody's opinion of you.

### 9.4 One shape per Way

A single generic dispel card would fail the swap test ([leveling.md](leveling.md) §5a.2) four times
over, so each Way sheds differently — and the differences are the Ways' own:

| Way | Card | How it sheds |
|---|---|---|
| **Strength** | *Walk It Off* | **by force, on yourself.** Spent, heals, and sheds hard — the big one, once a fight |
| **Shade** | *Slip the Knot* | **by escaping, on yourself, cheaply.** The only Shake Off on a secondary, and it moves you |
| **Mind** | *Shake It Off* (Ward) | **by unmaking, on anyone, at range.** The precise one, and the only one that does not care what the condition is |
| **Faith** | *Bear It for Them* (The Eternal Spirit) | **by taking it instead.** Not a dispel — a transfer, and the priest pays in carrying it |

**Faith's is the interesting one**, and it is not a Shake Off at all. Core-rules §3 already has a
redirection step for *Interpose*, so moving a condition from an ally onto yourself needs no new
machinery — and it keeps the condition in the fight, which is the difference between a priest and an
eraser. A party with a priest does not stop caring about conditions; it changes who is carrying
them.

**Ward Magic owns the generic answer**, which is the right home for it. Its Signature *Unmake*
**prevents** a Cast from resolving, and *Shake It Off* **removes** what already landed — prevention
and removal, the same school, two different spells. Nothing else in the game gets to ignore what the
condition is.

---

## 10. Open

- **Settled: Blessed and Cursed work.** Applying one shuffles the temporary card in, named by a
  `temporaryFate` flag so the mechanism is data rather than two cases in the resolver. The plumbing
  for removing it on the draw had been there all along; nothing had ever created one. For an NPC it
  goes into the **type's** deck, which is what makes Cursed worth inversely what there are of the
  thing (§1.3).
- **Settled: Silenced and Disarmed have sources** — *The Shut Mouth* (Ward) and *Beat the Blade*
  (Strength), and a **Venomous X** / **Tainting X** pair exists on the monster side
  ([core-rules.md](core-rules.md) §9). Monsters should still get their own versions when the monster
  list is written; what is closed is that nothing at all could cause them.
- **[RULED 2026-12-12]** **Silenced can empty a turn**, which §7 forbids for everything but Halted (whose whole effect is a lost turn), so
  the caster deck carries a floor ([core-rules.md](core-rules.md) §7): **seven** of its sixteen
  cards have a primary that Silenced does not block, and a Silenced turn is playable 97.1% of the
  time. The deck already met it. The validator pins it, so a starter deck that drops below seven
  fails the build.
- **[RULED 2026-12-13] No Frightened, for good.** Fear cards are how this game frightens, and a
  *may not attack* condition would be a second word for the same thing. It replaces the ruling
  below, which held the door open for a second card.
- **[RULED 2026-12-12]** **No Frightened until a second card needs it.** It would be the mirror of
  Compelled, and §7's resist table anticipates it (*"cowed or compelled"*), but exactly one card
  ever wanted it, and Fear cards already drive a figure back. One entry, one icon and no new fields
  the day a second card asks.
- **[RULED 2026-12-12]** **Killing the creator does not end its conditions.** The rule stays as
  §7 has it: a curse does not lift because the curser fell. The note as it stood: whether **killing
  the creator** should end its conditions. §7 of the core rules
  deliberately says it should not — a creator who leaves combat hands the clock to the victim instead
  — and that was a decision rather than an oversight, so it is left alone. But it is the one lever
  nobody has pulled, and it would make focusing a caster down worth doing for a reason other than
  damage.
- **[CLOSED 2026-12-11]** Whether a **consumable** should ever shake off. **One does, narrowly**: the
  **Antidote** (35 gold) is *Shake Off 2, Poisoned only*. Gold buys an answer to one condition and
  not to half the content, which was the worry, and a party with no Ward mage and no priest has
  something against the commonest sickness.
- **[CLOSED 2026-11-28]** Whether **Invisible** should stop targeting rather than hand out
  advantage. **It stops targeting**, which is what §1.1 had always printed; the advantage went
  with it, and an **area** is the exception. That also collected the thing waiting on it: the
  **Silvered Head** ([equipment.md](equipment.md) §8.3) is 90 gold for permission to target an
  Invisible enemy, and `seesInvisible` is read at the line that makes the refusal — so no
  shot effect in the game is inert any more.
